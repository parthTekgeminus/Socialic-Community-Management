import { useState, type ComponentProps, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { categoryStyle } from "@/theme/categoryStyle";
import { getApiErrorMessage } from "../services/apiClient";
import { fetchTenantTaxonomies } from "../services/taxonomiesApi";
import { useTenantStore } from "../stores/useTenantStore";
import {
  normalizeWebsite,
  splitCommaList,
  type BusinessFormValues,
} from "../utils/businessForm";
import { validateCustomFields } from "../utils/customFields";
import { BusinessCard } from "./BusinessCard";
import { CustomFieldsEditor } from "./CustomFieldsEditor";
import { Field, Option, StepForm } from "./StepForm";

type Step = "trade" | "name" | "offer" | "place" | "more" | "contact";
type TextKey = Exclude<
  keyof BusinessFormValues,
  "hideOwnerInfo" | "customFields"
>;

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
  const taxonomies = useQuery({
    queryKey: ["taxonomies", tenant?.communityId ?? ""],
    queryFn: ({ signal }) => fetchTenantTaxonomies(signal),
    staleTime: 5 * 60_000,
  });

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
      <div role="alert" className="mx-auto max-w-3xl space-y-3 text-ink-muted">
        <p>
          {taxonomies.isError
            ? "Couldn't load the list of trades. Check your connection."
            : "This community hasn't set up its trades yet. Ask an admin to add them."}
        </p>
        <Button variant="outline" onClick={() => void taxonomies.refetch()}>
          Try again
        </Button>
      </div>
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

  const chooseEntityType = (entityType: string) => {
    // The registration also tells us the country, so they don't type it.
    const group = countries.find((item) => item.types.includes(entityType));
    update({ entityType, country: values.country || group?.country || "" });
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
      if (!isFilled.offer) {
        setError("Check the website address. It should look like example.com.");
        return;
      }
      if (splitCommaList(values.specialities).length > 30) {
        setError("List up to 30 products or services.");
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

  const text = (
    key: TextKey,
    label: string,
    props: ComponentProps<"input"> & { hint?: string } = {},
  ) => {
    const { hint, ...inputProps } = props;
    return (
      <Field id={`card-${key}`} label={label} hint={hint}>
        <Input
          id={`card-${key}`}
          name={key}
          aria-describedby={hint ? `card-${key}-hint` : undefined}
          value={values[key]}
          onChange={(event) => update({ [key]: event.target.value })}
          className="h-12 text-base"
          {...inputProps}
        />
      </Field>
    );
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
            <figure>
              <BusinessCard
                name={values.businessName.trim() || "Your business"}
                category={values.category}
                tagline={values.tagline.trim()}
                city={values.city.trim()}
                unclaimed={forMember}
              />
              <figcaption className="mt-3 text-center text-sm text-ink-muted">
                {forMember ? "The card so far" : "Your card so far"}
              </figcaption>
            </figure>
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
          <>
            {text("businessName", "Business name", {
              required: true,
              minLength: 2,
              maxLength: 160,
              autoComplete: "organization",
            })}
            {text("tagline", "What it does, in one line (optional)", {
              maxLength: 200,
              placeholder: "Export-quality wooden crates since 1994",
            })}
            <Field id="card-entityType" label="Registered as">
              <select
                id="card-entityType"
                name="entityType"
                required
                value={values.entityType}
                onChange={(event) => chooseEntityType(event.target.value)}
                className="flex h-12 w-full rounded-field border border-input bg-surface px-3.5 text-base text-ink shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              >
                <option value="">Choose one</option>
                {countries.map((group) => (
                  <optgroup key={group.country} label={group.country}>
                    {group.types.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
          </>
        )}

        {step === "offer" && (
          <>
            {category && category.subCategories.length > 0 && (
              <fieldset>
                <legend className="text-sm font-semibold text-ink">
                  Which is closest? (optional)
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {category.subCategories.map((name) => {
                    const chosen = name === values.subCategory;
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={chosen}
                        onClick={() =>
                          update({ subCategory: chosen ? "" : name })
                        }
                        className={cn(
                          "min-h-11 rounded-btn border px-4 py-2 text-sm font-semibold transition-colors",
                          chosen
                            ? "border-primary bg-primary text-on-primary"
                            : "border-line bg-surface text-ink hover:border-link",
                        )}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}
            {text("specialities", "Products or services (optional)", {
              placeholder: "Teak crates, export pallets",
              hint: "Put a comma between each one. Members search for these words.",
            })}
            <Field id="card-description" label="Tell people more (optional)">
              <Textarea
                id="card-description"
                name="description"
                rows={4}
                maxLength={2000}
                value={values.description}
                onChange={(event) => update({ description: event.target.value })}
                className="text-base"
              />
            </Field>
            {text("websiteUrl", "Website (optional)", {
              inputMode: "url",
              autoCapitalize: "none",
              autoComplete: "url",
              placeholder: "example.com",
            })}
          </>
        )}

        {step === "place" && (
          <>
            <p className="text-ink-muted">
              The address is shown on the card's page, so use one that customers
              can visit or write to.
            </p>
            {text("addressLine1", "Building and street", {
              required: true,
              maxLength: 200,
              autoComplete: "address-line1",
            })}
            {text("addressLine2", "Area or landmark (optional)", {
              maxLength: 200,
              autoComplete: "address-line2",
            })}
            <div className="grid gap-5 sm:grid-cols-2">
              {text("city", "City", {
                required: true,
                maxLength: 80,
                autoComplete: "address-level2",
              })}
              {text("pin", "PIN code", {
                required: true,
                minLength: 2,
                maxLength: 20,
                autoComplete: "postal-code",
              })}
              {text("state", "State", {
                required: true,
                maxLength: 80,
                autoComplete: "address-level1",
              })}
              {text("country", "Country", {
                required: true,
                maxLength: 80,
                autoComplete: "country-name",
              })}
            </div>
          </>
        )}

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
          <>
            {forMember && (
              <p className="text-ink-muted">
                Only the owner and the admins can see these. The phone number is
                how they prove it's theirs.
              </p>
            )}
            {text("ownerName", forMember ? "Owner's name" : "Person to ask for", {
              required: true,
              maxLength: 120,
              autoComplete: forMember ? "off" : "name",
            })}
            <div className="grid gap-5 sm:grid-cols-2">
              {text("ownerPhone", "WhatsApp number", {
                type: "tel",
                required: true,
                minLength: 5,
                maxLength: 24,
                autoComplete: forMember ? "off" : "tel",
              })}
              {text("ownerEmail", "Email (optional)", {
                type: "email",
                maxLength: 254,
                autoComplete: forMember ? "off" : "email",
              })}
            </div>
            {!forMember && (
              <fieldset className="space-y-3">
                <legend className="mb-3 font-heading text-xl font-bold text-ink">
                  Who can see these?
                </legend>
                <Option
                  type="radio"
                  title="Members"
                  text="Anyone signed in to this community can call or message you."
                  checked={!values.hideOwnerInfo}
                  onChange={() => update({ hideOwnerInfo: false })}
                />
                <Option
                  type="radio"
                  title="Only me and the admins"
                  text="Members can see your card, but not how to reach you."
                  checked={values.hideOwnerInfo}
                  onChange={() => update({ hideOwnerInfo: true })}
                />
              </fieldset>
            )}
          </>
        )}
      </StepForm>
    </>
  );
}