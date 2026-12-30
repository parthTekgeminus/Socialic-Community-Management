import { useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, Pencil, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "../services/apiClient";
import {
  deleteBusiness,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { BusinessCard } from "./BusinessCard";
import { ShareButtons } from "./ShareButtons";

/** What's still empty on the card, in the order that helps most. */
function missingParts(business: BusinessDirectoryItem) {
  return [
    {
      field: "tagline",
      label: "Say what you do in one line",
      done: Boolean(business.tagline),
    },
    {
      field: "specialities",
      label: "List your products or services",
      done: business.specialities.length > 0,
    },
    {
      field: "description",
      label: "Describe your business",
      done: Boolean(business.description),
    },
    {
      field: "websiteUrl",
      label: "Add your website",
      done: Boolean(business.websiteUrl),
    },
  ].filter((part) => !part.done);
}

/** One of the member's own cards, with everything they can do to it. */
export function OwnedCard({ business }: { business: BusinessDirectoryItem }) {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const syncUser = useAuthStore((s) => s.syncUser);
  const isPublic = useTenantStore(
    (s) => s.tenant?.dependencies.publicDirectory ?? true,
  );
  const queryClient = useQueryClient();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = business.businessName;
  const path = `/businesses/${encodeURIComponent(business.businessId)}`;
  const missing = missingParts(business);

  const remove = async () => {
    if (!accessToken) return;
    if (!window.confirm(`Remove ${name}? This can't be undone.`)) return;

    setRemoving(true);
    setError(null);
    try {
      const result = await deleteBusiness(accessToken, business.businessId);
      if (user && result.remainingCount === 0) {
        syncUser({ ...user, isBusinessSubmitted: false });
      }
      await queryClient.invalidateQueries({ queryKey: ["businesses"] });
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't remove it. Try again."));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <article
      aria-label={name}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] lg:gap-10"
    >
      <BusinessCard
        name={name}
        category={business.category}
        tagline={business.tagline}
        city={business.addresses[0]?.city}
        verified={business.isVerified}
        to={path}
      />

      <div className="max-w-lg space-y-6">
        {business.publicationStatus === "published" ? (
          <div>
            <ShareButtons
              businessId={business.businessId}
              name={name}
              primary
            />
            <p className="mt-2 text-sm text-ink-muted">
              {isPublic
                ? "Anyone with the link can open it. Your phone number and email are only shown to members."
                : "Only members can open the link, after they sign in."}
            </p>
          </div>
        ) : (
          <p className="rounded-card bg-info-soft p-4 text-sm text-info">
            Waiting for an admin to approve it. You can share it once it's live.
          </p>
        )}

        {business.verifiedName && (
          <p className="rounded-card bg-info-soft p-4 text-sm text-info">
            You changed the name from {business.verifiedName}, so the verified
            tick is off until an admin checks it.
          </p>
        )}

        {missing.length > 0 && (
          <div>
            <h3 className="text-lg text-ink">Help people choose you</h3>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {missing.map((part) => (
                <li key={part.field}>
                  <Link
                    to={`${path}/edit#${part.field}`}
                    className="flex items-center gap-3 py-3 font-semibold text-ink hover:text-link"
                  >
                    {part.label}
                    <ArrowRight
                      aria-hidden="true"
                      className="ml-auto size-4 text-link"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Link
            to={`${path}/edit`}
            aria-label={`Edit ${name}`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <Pencil aria-hidden="true" /> Edit
          </Link>
          <Link
            to={path}
            aria-label={`Open ${name}`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <Eye aria-hidden="true" /> Open
          </Link>
          <Button
            variant="ghost"
            disabled={removing}
            onClick={() => void remove()}
            aria-label={`Remove ${name}`}
            className="text-danger hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 aria-hidden="true" /> {removing ? "Removing…" : "Remove"}
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
