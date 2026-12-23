import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CircleCheck,
  Info,
  ShieldCheck,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { BusinessForm } from "../components/BusinessForm";
import { getApiErrorMessage } from "../services/apiClient";
import {
  createBusiness,
  createBusinessOnBehalf,
  type ConsentNoticeResult,
  type PublicationStatus,
} from "../services/businessApi";
import { getContactById, type ContactItem } from "../services/contactsApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import {
  contactToBusinessFormValues,
  createEmptyBusinessFormValues,
  toCreateBusinessInput,
  type BusinessFormValues,
} from "../utils/businessForm";

export function BusinessCreatePage() {
  const user = useAuthStore((store) => store.user);
  const accessToken = useAuthStore((store) => store.accessToken);
  const syncUser = useAuthStore((store) => store.syncUser);
  const tenant = useTenantStore((store) => store.tenant);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const businessFields = tenant?.dataSchemas.businessFields ?? [];
  const isAdmin =
    user?.role === "community_admin" || user?.role === "super_admin";
  const requestedMode = searchParams.get("mode");
  const contactId = searchParams.get("contactId")?.trim() || "";
  const isOnBehalf = isAdmin && requestedMode === "on-behalf";
  const communityName = tenant?.branding.name ?? "community";

  const [formKey, setFormKey] = useState(0);
  const [contact, setContact] = useState<ContactItem | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);
  const [loadedContactKey, setLoadedContactKey] = useState<string | null>(null);

  const [createdBusiness, setCreatedBusiness] = useState<{
    name: string;
    publicationStatus: PublicationStatus;
    onBehalf: boolean;
    promotedFromContact: boolean;
    consentNotice?: ConsentNoticeResult;
  } | null>(null);

  const contactFetchKey =
    isOnBehalf && contactId && accessToken ? `${contactId}|${accessToken}` : null;
  const loadingContact =
    contactFetchKey !== null && loadedContactKey !== contactFetchKey;

  useEffect(() => {
    if (!contactFetchKey || !contactId || !accessToken) return;
    const controller = new AbortController();

    void getContactById(accessToken, contactId, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) {
          setContact(loaded);
          setContactError(null);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setContact(null);
          setContactError(
            getApiErrorMessage(err, "Could not load the selected contact."),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadedContactKey(contactFetchKey);
        }
      });

    return () => controller.abort();
  }, [accessToken, contactFetchKey, contactId]);

  if (user && !user.isProfileSubmitted && !isOnBehalf) {
    return (
      <Navigate to="/profile" replace state={{ from: "/businesses/new" }} />
    );
  }

  const handleModeChange = (nextMode: "self" | "on-behalf") => {
    setCreatedBusiness(null);
    setContact(null);
    setContactError(null);
    if (nextMode === "on-behalf") {
      setSearchParams({ mode: "on-behalf" });
    } else {
      setSearchParams({});
    }
    setFormKey((value) => value + 1);
  };

  const handleCreate = async (values: BusinessFormValues) => {
    if (!user || !accessToken) {
      throw new Error(
        "Your session has expired. Sign in again before listing a business.",
      );
    }

    const baseInput = toCreateBusinessInput(values, businessFields);

    if (isOnBehalf) {
      const response = await createBusinessOnBehalf(accessToken, {
        ...baseInput,
        listedVia: contactId ? "phonebook_import" : "community_admin",
        ...(contactId ? { linkedContactId: contactId } : {}),
      });
      void queryClient.invalidateQueries({ queryKey: ["businesses"] });
      void queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setCreatedBusiness({
        name: response.business.businessName,
        publicationStatus: response.business.publicationStatus,
        onBehalf: true,
        promotedFromContact: Boolean(contactId),
        consentNotice: response.consentNotice,
      });
      return;
    }

    const created = await createBusiness(accessToken, baseInput);
    syncUser({ ...user, isBusinessSubmitted: true });
    void queryClient.invalidateQueries({ queryKey: ["businesses"] });
    setCreatedBusiness({
      name: created.businessName,
      publicationStatus: created.publicationStatus,
      onBehalf: false,
      promotedFromContact: false,
    });
  };

  if (createdBusiness) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Card className="p-6 sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success">
              <CircleCheck aria-hidden="true" className="size-6" />
            </span>
            <p className="mt-4 text-xs font-bold tracking-[0.14em] text-success uppercase">
              {createdBusiness.onBehalf
                ? "Unclaimed listing published"
                : "Listing submitted"}
            </p>
            <h1 className="mt-2 text-3xl text-ink">
              {createdBusiness.onBehalf
                ? "Member business added"
                : "Your listing was submitted"}
            </h1>
            <p className="mt-2 font-semibold text-ink">
              {createdBusiness.name}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {createdBusiness.onBehalf
                ? `Published as Listed by ${communityName}. Personal contact details remain hidden until the owner claims this listing with OTP verification.`
                : createdBusiness.publicationStatus === "pending_review"
                  ? "Your listing was submitted and is pending community admin review."
                  : "Your listing was submitted and is now published in the community directory."}
            </p>
            {createdBusiness.onBehalf && createdBusiness.consentNotice && (
              <div className="mt-5 text-left">
                <Alert
                  variant={
                    createdBusiness.consentNotice.sent ? "success" : "info"
                  }
                >
                  {createdBusiness.consentNotice.sent ? (
                    <CircleCheck aria-hidden="true" />
                  ) : (
                    <Info aria-hidden="true" />
                  )}
                  <AlertTitle>Owner consent notice</AlertTitle>
                  <AlertDescription>
                    {createdBusiness.consentNotice.sent
                      ? `Consent notice dispatched (${createdBusiness.consentNotice.provider}).`
                      : "WhatsApp consent template is not configured yet — send the owner a claim link manually."}
                  </AlertDescription>
                </Alert>
              </div>
            )}
            <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
              {createdBusiness.promotedFromContact ? (
                <>
                  <Link
                    to="/profile?tab=contacts"
                    className={cn(buttonVariants({ size: "lg" }))}
                  >
                    Back to contacts
                  </Link>
                  <Link
                    to="/businesses"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                    )}
                  >
                    View directory
                  </Link>
                </>
              ) : (
                <>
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
                </>
              )}
              <Button
                variant="ghost"
                size="lg"
                onClick={() => {
                  setCreatedBusiness(null);
                  setContact(null);
                  if (contactId) {
                    setSearchParams({ mode: "on-behalf" });
                  }
                  setFormKey((value) => value + 1);
                }}
              >
                {createdBusiness.onBehalf
                  ? "Add another member business"
                  : "Add another business"}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const initialValues =
    isOnBehalf && contact
      ? contactToBusinessFormValues(contact)
      : isOnBehalf
        ? createEmptyBusinessFormValues(null)
        : createEmptyBusinessFormValues(user);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        to={isOnBehalf && contactId ? "/profile?tab=contacts" : "/businesses"}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {isOnBehalf && contactId ? "Contacts" : "Directory"}
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.14em] text-link uppercase">
            {isOnBehalf ? "Community admin" : "Member setup · 2 of 2"}
          </p>
          <h1 className="mt-1 text-3xl text-ink">
            {isOnBehalf ? "Add member business" : "List your business"}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            {isOnBehalf
              ? "Publish an unclaimed listing on behalf of a member. Personal contact details stay hidden until the owner claims it."
              : "Add the details members need to find and contact your business."}
          </p>
        </div>

        {isAdmin && (
          <div
            role="group"
            aria-label="Listing mode"
            className="inline-flex shrink-0 rounded-full border border-line bg-surface p-1 text-xs font-semibold"
          >
            <Button
              size="sm"
              variant={!isOnBehalf ? "default" : "ghost"}
              aria-pressed={!isOnBehalf}
              onClick={() => handleModeChange("self")}
              className="rounded-full"
            >
              My business
            </Button>
            <Button
              size="sm"
              variant={isOnBehalf ? "default" : "ghost"}
              aria-pressed={isOnBehalf}
              onClick={() => handleModeChange("on-behalf")}
              className="rounded-full"
            >
              Member business
            </Button>
          </div>
        )}
      </div>

      {isOnBehalf && (
        <Alert variant="info" className="mt-5">
          <ShieldCheck aria-hidden="true" />
          <AlertTitle>DPDP privacy protection</AlertTitle>
          <AlertDescription>
            The owner phone number is used only for consent notice and OTP
            verification when they claim this listing. Guests and regular
            members won&apos;t see direct phone or email details until it is
            claimed.
          </AlertDescription>
        </Alert>
      )}

      <Card className="mt-5">
        <CardContent className="p-5 sm:p-7">
          {loadingContact ? (
            <p className="flex items-center gap-3 py-8 text-sm text-ink-muted">
              <Spinner label="Loading contact details" />
              Loading phonebook contact…
            </p>
          ) : contactError ? (
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Could not load contact</AlertTitle>
                <AlertDescription>{contactError}</AlertDescription>
              </Alert>
              <Link
                to="/profile?tab=contacts"
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                Back to contacts
              </Link>
            </div>
          ) : (
            <BusinessForm
              key={`${isOnBehalf ? "behalf" : "self"}-${contact?.contactId ?? user?.uid ?? "anon"}-${formKey}`}
              initialValues={initialValues}
              cancelTo={
                isOnBehalf && contactId ? "/profile?tab=contacts" : "/businesses"
              }
              cancelLabel={
                isOnBehalf && contactId
                  ? "Back to contacts"
                  : "Back to directory"
              }
              submitLabel={
                isOnBehalf
                  ? "Publish unclaimed listing"
                  : "Submit business listing"
              }
              savingLabel={
                isOnBehalf ? "Publishing listing" : "Submitting listing"
              }
              errorTitle="We couldn’t submit this listing"
              onSubmit={handleCreate}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
