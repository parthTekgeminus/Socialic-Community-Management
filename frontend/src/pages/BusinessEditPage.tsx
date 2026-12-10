import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { CircleCheck } from "lucide-react";
import { BusinessForm } from "../components/BusinessForm";
import { Alert } from "../components/ui/Alert";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Spinner } from "../components/ui/Spinner";
import { getApiErrorMessage } from "../services/apiClient";
import {
  getBusinessById,
  updateBusiness,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import {
  businessToFormValues,
  toUpdateBusinessInput,
  type BusinessFormValues,
} from "../utils/businessForm";

export function BusinessEditPage() {
  const { businessId } = useParams<{ businessId: string }>();
  const user = useAuthStore((store) => store.user);
  const accessToken = useAuthStore((store) => store.accessToken);
  const tenant = useTenantStore((store) => store.tenant);
  const businessFields = tenant?.dataSchemas.businessFields ?? [];

  const [business, setBusiness] = useState<BusinessDirectoryItem | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [savedBusiness, setSavedBusiness] =
    useState<BusinessDirectoryItem | null>(null);

  const fetchKey =
    businessId && accessToken
      ? `${businessId}:${user?.uid ?? ""}:${retryCount}`
      : null;
  const loading = fetchKey !== null && completedKey !== fetchKey;

  useEffect(() => {
    if (!fetchKey || !businessId || !accessToken) {
      return;
    }

    const controller = new AbortController();
    void getBusinessById(businessId, accessToken, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setBusiness(loaded);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setBusiness(null);
          setLoadError(
            getApiErrorMessage(err, "Could not load this business listing."),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCompletedKey(fetchKey);
      });

    return () => controller.abort();
  }, [fetchKey, businessId, accessToken]);

  const canManage =
    Boolean(user && business) &&
    (user?.uid === business?.ownerUid ||
      user?.role === "community_admin" ||
      user?.role === "super_admin");

  const handleUpdate = async (values: BusinessFormValues) => {
    if (!accessToken || !business) {
      throw new Error(
        "Your session has expired. Sign in again before saving changes.",
      );
    }

    const updated = await updateBusiness(
      accessToken,
      business.businessId,
      toUpdateBusinessInput(values, business, businessFields),
    );
    setBusiness(updated);
    setSavedBusiness(updated);
  };

  if (savedBusiness) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <Card className="p-6 sm:p-9">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success">
              <CircleCheck aria-hidden="true" className="size-6" />
            </span>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.12em] text-success">
              Changes saved
            </p>
            <h1 className="mt-2 text-3xl text-ink">Listing updated</h1>
            <p className="mt-2 font-semibold text-ink">
              {savedBusiness.businessName}
            </p>
            <p className="mt-3 text-ink-muted">
              {savedBusiness.publicationStatus === "pending_review"
                ? "Your updates were saved. This listing is pending community admin review."
                : "Your updates were saved and are live in the community directory."}
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink to="/dashboard" size="lg">
                Back to dashboard
              </ButtonLink>
              <ButtonLink to="/businesses" variant="outline" size="lg">
                Browse directory
              </ButtonLink>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => setSavedBusiness(null)}
              >
                Continue editing
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/dashboard"
        className="text-sm font-semibold text-link hover:underline"
      >
        ← Dashboard
      </Link>
      <div className="mt-5 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-link">
          Manage listing
        </p>
        <h1 className="mt-2 text-3xl text-ink sm:text-4xl">
          {business ? `Edit ${business.businessName}` : "Edit business listing"}
        </h1>
        <p className="mt-3 text-ink-muted">
          Update your business details, primary address, or privacy settings.
        </p>
      </div>

      <Card className="mt-8 p-5 sm:p-8">
        {!businessId ? (
          <Alert tone="error" title="Missing business ID">
            We could not identify which business listing to edit.
          </Alert>
        ) : loading ? (
          <p className="flex items-center gap-3 py-8 text-ink-muted">
            <Spinner label="Loading business listing" />
            Loading your listing details…
          </p>
        ) : loadError ? (
          <div className="space-y-4">
            <Alert tone="error" title="Listing unavailable">
              {loadError}
            </Alert>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setLoadError(null);
                  setRetryCount((value) => value + 1);
                }}
              >
                Retry
              </Button>
              <ButtonLink to="/dashboard" variant="ghost">
                Back to dashboard
              </ButtonLink>
            </div>
          </div>
        ) : !business || !canManage ? (
          <div className="space-y-4">
            <Alert tone="error" title="Permission required">
              You can only edit business listings that you own.
            </Alert>
            <ButtonLink to="/dashboard" variant="outline">
              Back to dashboard
            </ButtonLink>
          </div>
        ) : (
          <BusinessForm
            key={`${business.businessId}:${business.businessName}`}
            initialValues={businessToFormValues(business)}
            submitLabel="Save changes"
            savingLabel="Saving changes"
            errorTitle="We couldn’t save these changes"
            onSubmit={handleUpdate}
          />
        )}
      </Card>
    </div>
  );
}
