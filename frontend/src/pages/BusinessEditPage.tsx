import { useEffect, useState, type ReactNode, type SubmitEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  CardPreview,
  ContactFields,
  NameFields,
  NoTrades,
  OfferFields,
  PlaceFields,
  TradeField,
} from "../components/CardFields";
import { CustomFieldsEditor } from "../components/CustomFieldsEditor";
import { useIsAdmin } from "../hooks/useReview";
import { useTaxonomiesQuery } from "../hooks/useTaxonomiesQuery";
import { getApiErrorMessage } from "../services/apiClient";
import {
  getBusinessById,
  updateBusiness,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import type { TenantTaxonomies } from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import {
  businessToFormValues,
  findOfferProblem,
  normalizeWebsite,
  toUpdateBusinessInput,
  type BusinessFormValues,
} from "../utils/businessForm";
import { validateCustomFields } from "../utils/customFields";

const REQUIRED = [
  "businessName",
  "category",
  "entityType",
  "addressLine1",
  "city",
  "state",
  "pin",
  "country",
  "ownerName",
  "ownerPhone",
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5 border-t border-line pt-8">
      <h2 className="text-2xl text-ink">{title}</h2>
      {children}
    </section>
  );
}

function EditForm({
  business,
  taxonomies,
  accessToken,
}: {
  business: BusinessDirectoryItem;
  taxonomies: TenantTaxonomies;
  accessToken: string;
}) {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const queryClient = useQueryClient();
  const uid = useAuthStore((s) => s.user?.uid);
  const isAdmin = useIsAdmin();
  const tenant = useTenantStore((s) => s.tenant);
  const customSpecs = tenant?.dataSchemas.businessFields ?? [];

  const [values, setValues] = useState(() => businessToFormValues(business));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isUnclaimed = business.claimStatus === "unclaimed";
  const owner = isUnclaimed
    ? "unclaimed"
    : business.ownerUid === uid
      ? "me"
      : "member";
  const path = `/businesses/${encodeURIComponent(business.businessId)}`;
  // The tick belongs to the name an admin checked.
  const checkedName =
    business.verifiedName ??
    (business.isVerified ? business.businessName : undefined);
  const keepsTick =
    values.businessName.trim() === checkedName ||
    (isAdmin && business.isVerified);

  // My card links straight to an empty box, such as /edit#websiteUrl.
  useEffect(() => {
    if (!hash) return;
    const input = document.getElementById(`card-${hash.slice(1)}`);
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "center" });
  }, [hash]);

  const update = (patch: Partial<BusinessFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setError(null);
  };

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    const problem = REQUIRED.some((key) => !values[key].trim())
      ? "Fill in every box that isn't marked optional."
      : (findOfferProblem(values) ??
        validateCustomFields(customSpecs, values.customFields));
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await updateBusiness(
        accessToken,
        business.businessId,
        toUpdateBusinessInput(
          {
            ...values,
            websiteUrl: normalizeWebsite(values.websiteUrl) ?? "",
            // Until it's claimed, the owner hasn't agreed to show their number.
            hideOwnerInfo: isUnclaimed || values.hideOwnerInfo,
          },
          business,
          customSpecs,
        ),
      );
      queryClient.setQueryData(
        ["businesses", "detail", business.businessId, uid],
        updated,
      );
      void queryClient.invalidateQueries({ queryKey: ["businesses"] });
      void queryClient.invalidateQueries({ queryKey: ["ai-search"] });
      navigate(path, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't save the card. Try again."));
      setSaving(false);
    }
  };

  const shared = { values, update };

  return (
    <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="mx-auto w-full max-w-sm lg:sticky lg:top-24 lg:order-last lg:self-start">
        <CardPreview
          values={values}
          caption="How the card will look"
          verified={keepsTick}
          unclaimed={isUnclaimed}
        />
      </div>

      <form
        onSubmit={(event) => void save(event)}
        className="min-w-0 space-y-8"
      >
        <section className="space-y-5">
          <h2 className="text-2xl text-ink">On the card</h2>
          <TradeField {...shared} categories={taxonomies.categories} />
          <NameFields
            {...shared}
            countries={taxonomies.entityTypes}
            nameHint={
              business.isVerified && !isAdmin
                ? "Changing the name removes the verified tick until an admin checks it."
                : undefined
            }
          />
        </section>
        <Section title={owner === "me" ? "What you offer" : "What they offer"}>
          <OfferFields
            {...shared}
            categories={taxonomies.categories}
            showKeywords
          />
        </Section>
        <Section title="Address">
          <PlaceFields {...shared} />
        </Section>
        {customSpecs.length > 0 && (
          <div className="border-t border-line pt-8">
            <CustomFieldsEditor
              fields={customSpecs}
              values={values.customFields}
              onChange={(customFields) => update({ customFields })}
              title={`For ${tenant?.branding.name ?? "your community"}`}
              description="Your community asks every business for these."
            />
          </div>
        )}
        <Section title="Contact">
          <ContactFields {...shared} owner={owner} />
        </Section>

        {/* Stays in view, so changing one thing doesn't mean a long scroll. */}
        <div className="sticky bottom-20 z-10 space-y-3 rounded-card border border-line bg-surface p-3 shadow-card md:bottom-4">
          {error && (
            <p role="alert" className="px-1 text-sm font-semibold text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <Button
              type="submit"
              disabled={saving}
              className="h-12 flex-1 text-base sm:flex-none sm:px-8"
            >
              {saving && <Spinner label="Saving" />}
              Save changes
            </Button>
            <Link
              to={path}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "h-12 text-base",
              )}
            >
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Change a card that already exists. Everything is on one page. */
export function BusinessEditPage() {
  const { businessId = "" } = useParams();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const taxonomies = useTaxonomiesQuery();
  // Always start from the saved card, never from an older copy in memory.
  const query = useQuery({
    queryKey: ["business-edit", businessId, user?.uid ?? ""],
    queryFn: ({ signal }) => getBusinessById(businessId, accessToken, signal),
    enabled: Boolean(accessToken),
    gcTime: 0,
  });

  const business = query.data;
  const isMine =
    Boolean(business?.ownerUid) && business?.ownerUid === user?.uid;
  const canEdit =
    isMine || user?.role === "community_admin" || user?.role === "super_admin";
  const isOthers = Boolean(business) && canEdit && !isMine;
  const path = `/businesses/${encodeURIComponent(businessId)}`;
  const hasTrades =
    taxonomies.data &&
    taxonomies.data.categories.length > 0 &&
    taxonomies.data.entityTypes.length > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        to={isOthers ? path : "/profile"}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {isOthers ? "Back to the card" : "My card"}
      </Link>
      <h1 className="mt-4 text-3xl break-words text-ink sm:text-4xl">
        {isOthers ? `Edit ${business?.businessName}` : "Edit your card"}
      </h1>

      {query.isError && !business ? (
        <div role="alert" className="mt-6 space-y-3 text-ink-muted">
          <p>
            {getApiErrorMessage(
              query.error,
              "Couldn't open this card. Check your connection.",
            )}
          </p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : !business || taxonomies.isPending ? (
        <div aria-busy="true" className="mt-6 space-y-4">
          <Skeleton className="h-12 rounded-field" />
          <Skeleton className="h-12 rounded-field" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      ) : !canEdit || !accessToken ? (
        <div role="alert" className="mt-6 space-y-3 text-ink-muted">
          <p>Only the owner can change this card.</p>
          <Link
            to={path}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            See the card
          </Link>
        </div>
      ) : !hasTrades ? (
        <div className="mt-6">
          <NoTrades
            failed={taxonomies.isError}
            onRetry={() => void taxonomies.refetch()}
          />
        </div>
      ) : (
        <EditForm
          key={business.businessId}
          business={business}
          taxonomies={taxonomies.data}
          accessToken={accessToken}
        />
      )}
    </div>
  );
}
