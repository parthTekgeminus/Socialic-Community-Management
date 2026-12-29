import { useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { categoryStyle } from "@/theme/categoryStyle";
import { useTaxonomiesQuery } from "../hooks/useTaxonomiesQuery";
import { getApiErrorMessage } from "../services/apiClient";
import { useTenantStore } from "../stores/useTenantStore";
import {
  findOfferProblem,
  normalizeWebsite,
  type BusinessFormValues,
} from "../utils/businessForm";
import { validateCustomFields } from "../utils/customFields";
import {
  CardPreview,
  ContactFields,
  NameFields,
  NoTrades,
  OfferFields,
  PlaceFields,
} from "./CardFields";
import { CustomFieldsEditor } from "./CustomFieldsEditor";
import { StepForm } from "./StepForm";

type Step = "trade" | "name" | "offer" | "place" | "more" | "contact";

const TITLES: Record<Step, string> = {
  trade: "What do you do?",
  name: "What's your business called?",
  offer: "What do you offer?",
  place: "Where are you?",
  more: "A few more things",
  contact: "How can people reach you?",
};

const MEMBER_TITLES: Record<Step, string> = {
  trade: "What do they do?",
  name: "What's the business called?",
  offer: "What do they offer?",
  place: "Where are they?",
  more: "A few more things",
  contact: "Who owns it?",
};

/** Makes a business card, one question at a time, with a live preview. */
export function CreateCard({
  initialValues,
  forMember,
  backTo,
  aboveFirstStep,
  onSave,
}: {
  initialValues: BusinessFormValues;
  /** An admin is adding a business that belongs to someone else. */
  forMember: boolean;
  /** Where Back goes from the first step. */
  backTo: string;
  aboveFirstStep?: ReactNode;
  onSave: (values: BusinessFormValues) => Promise<void>;
}) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tenant = useTenantStore((s) => s.tenant);
  const customSpecs = tenant?.dataSchemas.businessFields ?? [];
  const taxonomies = useTaxonomiesQuery();

  const [values, setValues] = useState(initialValues);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (taxonomies.isPending) {
    return (
      <div aria-busy="true" className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-2/3 rounded-field" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  const categories = taxonomies.data?.categories ?? [];
  const countries = taxonomies.data?.entityTypes ?? [];

  if (categories.length === 0 || countries.length === 0) {
    return (
      <NoTrades
        failed={taxonomies.isError}
        onRetry={() => void taxonomies.refetch()}
      />
    );
  }

  const category = categories.find((item) => item.name === values.category);

  const steps: Step[] = [
    "trade",
    "name",
    "offer",
    "place",
    ...(customSpecs.length > 0 ? (["more"] as const) : []),
    "contact",
  ];
  const isFilled: Record<Step, boolean> = {
    trade: Boolean(category),
    name:
      values.businessName.trim().length >= 2 && Boolean(values.entityType),
    offer: normalizeWebsite(values.websiteUrl) !== null,
    place: [
      values.addressLine1,
      values.city,
      values.state,
      values.pin,
      values.country,
    ].every((value) => value.trim()),
    more: validateCustomFields(customSpecs, values.customFields) === null,
    contact: Boolean(values.ownerName.trim() && values.ownerPhone.trim()),
  };

  // The step is in the URL, so the browser's Back button works. After a
  // reload the answers are gone, so go to the first one that's missing.
  const askedIndex = Math.max(
    steps.findIndex((name) => name === params.get("step")),
    0,
  );
  const missingIndex = steps.findIndex((name) => !isFilled[name]);
  const index =
    missingIndex === -1 ? askedIndex : Math.min(askedIndex, missingIndex);
  const step = steps[index];

  const update = (patch: Partial<BusinessFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setError(null);
  };

  const goTo = (next: Step, replace = false) => {
    setError(null);
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        copy.set("step", next);
        return copy;
      },
      { replace },
    );
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSave({
        ...values,
        websiteUrl: normalizeWebsite(values.websiteUrl) ?? "",
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't save the card. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (step === "more") {
      const problem = validateCustomFields(customSpecs, values.customFields);
      if (problem) {
        setError(problem);
        return;
      }
    }
    if (step === "offer") {
      const problem = findOfferProblem(values);
      if (problem) {
        setError(problem);
        return;
      }
    }
    if (!isFilled[step]) {
      setError("Fill in every box that isn't marked optional.");
      return;
    }
    if (step === "contact") void save();
    else goTo(steps[index + 1]);
  };

  const nextLabel =
    step === "contact"
      ? forMember
        ? "Add business"
        : tenant?.dependencies.requireAdminApproval
          ? "Send for approval"
          : "Publish my card"
      : step === "trade" && !category
        ? undefined
        : "Continue";

  return (
    <>
      {index === 0 && aboveFirstStep}
      <StepForm
        index={index}
        total={steps.length}
        title={(forMember ? MEMBER_TITLES : TITLES)[step]}
        error={error}
        busy={busy}
        nextLabel={nextLabel}
        onBack={() => {
          if (index === 0) navigate(backTo);
          else goTo(steps[index - 1], true);
        }}
        onSubmit={next}
        previewOnPhone={step === "name"}
        preview={
          step !== "trade" && (
            <CardPreview
              values={values}
              caption={forMember ? "The card so far" : "Your card so far"}
              unclaimed={forMember}
            />
          )
        }
      >
        {step === "trade" && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {categories.map(({ categoryId, name }) => {
              const style = categoryStyle(name);
              const chosen = name === values.category;
              return (
                <button
                  key={categoryId}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => {
                    if (!chosen) update({ category: name, subCategory: "" });
                    goTo("name");
                  }}
                  style={{ backgroundColor: style.fill, color: style.text }}
                  className={cn(
                    "flex min-h-24 items-end rounded-card p-3 text-left leading-tight font-semibold transition-transform hover:-translate-y-0.5",
                    chosen && "outline-3 outline-offset-2 outline-link",
                  )}
                >
                  {name}
                </button>
              );
            })}
          </div>
        )}

        {step === "name" && (
          <NameFields values={values} update={update} countries={countries} />
        )}
        {step === "offer" && (
          <OfferFields
            values={values}
            update={update}
            categories={categories}
          />
        )}
        {step === "place" && <PlaceFields values={values} update={update} />}
        {step === "more" && (
          <CustomFieldsEditor
            fields={customSpecs}
            values={values.customFields}
            onChange={(customFields) => update({ customFields })}
            title={`For ${tenant?.branding.name ?? "your community"}`}
            description="Your community asks every business for these."
          />
        )}
        {step === "contact" && (
          <ContactFields
            values={values}
            update={update}
            owner={forMember ? "unclaimed" : "me"}
          />
        )}
      </StepForm>
    </>
  );
}