import { useState } from "react";
import { Link, Navigate } from "react-router";
import { CircleCheck } from "lucide-react";
import { BusinessForm } from "../components/BusinessForm";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import {
  createBusiness,
  type PublicationStatus,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import {
  createEmptyBusinessFormValues,
  toCreateBusinessInput,
  type BusinessFormValues,
} from "../utils/businessForm";

export function BusinessCreatePage() {
  const user = useAuthStore((store) => store.user);
  const accessToken = useAuthStore((store) => store.accessToken);
  const syncUser = useAuthStore((store) => store.syncUser);
  const tenant = useTenantStore((store) => store.tenant);
  const businessFields = tenant?.dataSchemas.businessFields ?? [];

  const [formKey, setFormKey] = useState(0);
  const [createdBusiness, setCreatedBusiness] = useState<{
    name: string;
    publicationStatus: PublicationStatus;
  } | null>(null);

  if (user && !user.isProfileSubmitted) {
    return (
      <Navigate to="/profile" replace state={{ from: "/businesses/new" }} />
    );
  }

  const handleCreate = async (values: BusinessFormValues) => {
    if (!user || !accessToken) {
      throw new Error(
        "Your session has expired. Sign in again before listing a business.",
      );
    }

    const created = await createBusiness(
      accessToken,
      toCreateBusinessInput(values, businessFields),
    );
    syncUser({ ...user, isBusinessSubmitted: true });
    setCreatedBusiness({
      name: created.businessName,
      publicationStatus: created.publicationStatus,
    });
  };

  if (createdBusiness) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <Card className="p-6 sm:p-9">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success">
              <CircleCheck aria-hidden="true" className="size-6" />
            </span>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.12em] text-success">
              Listing submitted
            </p>
            <h1 className="mt-2 text-3xl text-ink">
              Your listing was submitted
            </h1>
            <p className="mt-2 font-semibold text-ink">
              {createdBusiness.name}
            </p>
            <p className="mt-3 text-ink-muted">
              {createdBusiness.publicationStatus === "pending_review"
                ? "Your listing was submitted and is pending community admin review."
                : "Your listing was submitted and is now published in the community directory."}
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink to="/dashboard" size="lg">
                Back to dashboard
              </ButtonLink>
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  setCreatedBusiness(null);
                  setFormKey((value) => value + 1);
                }}
              >
                Add another business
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
          Member setup · 2 of 2
        </p>
        <h1 className="mt-2 text-3xl text-ink sm:text-4xl">
          List your business
        </h1>
        <p className="mt-3 text-ink-muted">
          Add the details members need to find and contact your business.
        </p>
      </div>

      <Card className="mt-8 p-5 sm:p-8">
        <BusinessForm
          key={`${user?.uid ?? "anon"}-${formKey}`}
          initialValues={createEmptyBusinessFormValues(user)}
          submitLabel="Submit business listing"
          savingLabel="Submitting listing"
          errorTitle="We couldn’t submit this listing"
          onSubmit={handleCreate}
        />
      </Card>
    </div>
  );
}
