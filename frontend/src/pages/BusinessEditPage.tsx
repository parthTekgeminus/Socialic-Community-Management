import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, CircleCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { BusinessForm } from "../components/BusinessForm";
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
  const queryClient = useQueryClient();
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
    ((Boolean(business?.ownerUid) && user?.uid === business?.ownerUid) ||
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
    await queryClient.invalidateQueries({ queryKey: ["businesses"] });
    setBusiness(updated);
    setSavedBusiness(updated);
  };

  if (savedBusiness) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Card className="p-6 sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success">
              <CircleCheck aria-hidden="true" className="size-6" />
            </span>
            <p className="mt-4 text-xs font-bold tracking-[0.14em] text-success uppercase">
              Changes saved
            </p>
            <h1 className="mt-2 text-3xl text-ink">Listing updated</h1>
            <p className="mt-2 font-semibold text-ink">
              {savedBusiness.businessName}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {savedBusiness.publicationStatus === "pending_review"
                ? "Your updates were saved. This listing is pending community admin review."
                : "Your updates were saved and are live in the community directory."}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
              <Link
                to="/profile"
                className={cn(buttonVariants({ size: "lg" }))}
              >
                My profile
              </Link>
              <Link
                to="/businesses"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                )}
              >
                Browse directory
              </Link>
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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        to="/profile"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> My profile
      </Link>
      <div className="mt-4 max-w-2xl">
        <p className="text-xs font-bold tracking-[0.14em] text-link uppercase">
          Manage listing
        </p>
        <h1 className="mt-1 text-3xl text-ink">
          {business ? `Edit ${business.businessName}` : "Edit business listing"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Update your business details, primary address, or privacy settings.
        </p>
      </div>

      <Card className="mt-5">
        <CardContent className="p-5 sm:p-7">
          {!businessId ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Missing business ID</AlertTitle>
              <AlertDescription>
                We could not identify which business listing to edit.
              </AlertDescription>
            </Alert>
          ) : loading ? (
            <p className="flex items-center gap-3 py-8 text-sm text-ink-muted">
              <Spinner label="Loading business listing" />
              Loading your listing details…
            </p>
          ) : loadError ? (
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Listing unavailable</AlertTitle>
                <AlertDescription>{loadError}</AlertDescription>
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
                <Link
                  to="/profile"
                  className={cn(buttonVariants({ variant: "ghost" }))}
                >
                  Back to profile
                </Link>
              </div>
            </div>
          ) : !business || !canManage ? (
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Permission required</AlertTitle>
                <AlertDescription>
                  You can only edit business listings that you own.
                </AlertDescription>
              </Alert>
              <Link
                to="/profile"
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                Back to profile
              </Link>
            </div>
          ) : (
            <BusinessForm
              key={`${business.businessId}:${business.businessName}`}
              initialValues={businessToFormValues(business)}
              submitLabel="Save changes"
              savingLabel="Saving changes"
              errorTitle="We couldn't save these changes"
              onSubmit={handleUpdate}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
