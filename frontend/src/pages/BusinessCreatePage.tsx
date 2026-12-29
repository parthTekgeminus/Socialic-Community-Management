import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { BusinessCard } from "../components/BusinessCard";
import { CreateCard } from "../components/CreateCard";
import { ShareButtons } from "../components/ShareButtons";
import { createBusiness, createBusinessOnBehalf } from "../services/businessApi";
import { getContactById } from "../services/contactsApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import {
  contactToBusinessFormValues,
  createEmptyBusinessFormValues,
  toCreateBusinessInput,
  type BusinessFormValues,
} from "../utils/businessForm";
import { whatsappUrl } from "../utils/formatters";

interface SavedCard {
  businessId: string;
  values: BusinessFormValues;
  isLive: boolean;
  forMember: boolean;
  ownerWasTold: boolean;
}

/** Shown once the card is saved. Sharing it is the natural next step. */
function CardSaved({
  card,
  onAddAnother,
}: {
  card: SavedCard;
  onAddAnother: () => void;
}) {
  const communityName =
    useTenantStore((s) => s.tenant?.branding.name) ?? "our community";
  const { values, forMember, isLive } = card;
  const path = `/businesses/${encodeURIComponent(card.businessId)}`;
  const invite = `Hello, I've added ${values.businessName.trim()} to ${communityName} on Socialic. Open this link to check it and claim it as yours:\n${window.location.origin}${path}`;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-3xl text-ink sm:text-4xl">
          {forMember
            ? "The business is listed"
            : isLive
              ? "Your card is live"
              : "Your card is waiting for approval"}
        </h1>
        <p className="mt-2 text-ink-muted">
          {forMember
            ? card.ownerWasTold
              ? "We've told the owner. Their contact details stay hidden unless they choose to show them."
              : "Send the owner the link so they can claim it. Their contact details stay hidden unless they choose to show them."
            : isLive
              ? "Members can find it now. Share it with your customers too."
              : "An admin will check it first. You can share it once it's live."}
        </p>
      </div>

      <BusinessCard
        name={values.businessName.trim()}
        category={values.category}
        tagline={values.tagline.trim()}
        city={values.city.trim()}
        unclaimed={forMember}
        to={path}
      />

      {forMember ? (
        <a
          href={whatsappUrl(values.ownerPhone, invite)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ size: "lg" }), "w-full")}
        >
          <MessageCircle aria-hidden="true" /> Send the owner the link
        </a>
      ) : (
        isLive && (
          <ShareButtons
            businessId={card.businessId}
            name={values.businessName.trim()}
            primary
          />
        )
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-6">
        <Link
          to={forMember ? "/businesses" : "/profile"}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          {forMember ? "All businesses" : "My card"}
        </Link>
        <Button variant="ghost" onClick={onAddAnother}>
          Add another business
        </Button>
      </div>
    </div>
  );
}

/** Members make their own card. Admins can also add one for a member. */
export function BusinessCreatePage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const syncUser = useAuthStore((s) => s.syncUser);
  const businessFields =
    useTenantStore((s) => s.tenant?.dataSchemas.businessFields) ?? [];
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState<SavedCard | null>(null);

  const isAdmin =
    user?.role === "community_admin" || user?.role === "super_admin";
  const forMember = isAdmin && params.get("mode") === "on-behalf";
  const contactId = forMember ? (params.get("contactId")?.trim() ?? "") : "";

  const contact = useQuery({
    queryKey: ["contacts", "detail", contactId],
    queryFn: ({ signal }) =>
      getContactById(accessToken ?? "", contactId, signal),
    enabled: Boolean(contactId && accessToken),
  });

  if (user && !user.isProfileSubmitted && !forMember) {
    return (
      <Navigate
        to="/profile/details"
        replace
        state={{ from: "/businesses/new" }}
      />
    );
  }

  const startAgain = (member: boolean) => {
    setSaved(null);
    setAttempt((count) => count + 1);
    setParams(member ? { mode: "on-behalf" } : {});
  };

  const save = async (values: BusinessFormValues) => {
    if (!user || !accessToken) {
      throw new Error("You've been signed out. Sign in and try again.");
    }
    const input = toCreateBusinessInput(
      // The owner decides whether to show their number after claiming the card.
      { ...values, hideOwnerInfo: forMember || values.hideOwnerInfo },
      businessFields,
    );

    if (forMember) {
      const { business, consentNotice } = await createBusinessOnBehalf(
        accessToken,
        {
          ...input,
          listedVia: contactId ? "phonebook_import" : "community_admin",
          ...(contactId ? { linkedContactId: contactId } : {}),
        },
      );
      void queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setSaved({
        businessId: business.businessId,
        values,
        isLive: true,
        forMember: true,
        ownerWasTold: consentNotice.sent,
      });
    } else {
      const business = await createBusiness(accessToken, input);
      syncUser({ ...user, isBusinessSubmitted: true });
      setSaved({
        businessId: business.businessId,
        values,
        isLive: business.publicationStatus === "published",
        forMember: false,
        ownerWasTold: false,
      });
    }
    void queryClient.invalidateQueries({ queryKey: ["businesses"] });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {saved ? (
        <CardSaved
          card={saved}
          onAddAnother={() => startAgain(saved.forMember)}
        />
      ) : contactId && contact.isPending ? (
        <Skeleton
          aria-busy="true"
          className="mx-auto h-72 max-w-3xl rounded-card"
        />
      ) : contactId && contact.isError ? (
        <div role="alert" className="mx-auto max-w-3xl space-y-3 text-ink-muted">
          <p>Couldn't open that contact. It may have been removed.</p>
          <Link
            to="/contacts"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Back to contacts
          </Link>
        </div>
      ) : (
        <CreateCard
          key={`${String(forMember)}-${contactId}-${attempt}`}
          forMember={forMember}
          backTo={
            contactId ? "/contacts" : forMember ? "/businesses" : "/profile"
          }
          initialValues={
            contact.data
              ? contactToBusinessFormValues(contact.data)
              : createEmptyBusinessFormValues(forMember ? null : user)
          }
          aboveFirstStep={
            isAdmin &&
            !contactId && (
              <div
                role="group"
                aria-label="Whose business is it?"
                className="mx-auto mb-8 flex max-w-3xl gap-2"
              >
                {[false, true].map((member) => (
                  <Button
                    key={String(member)}
                    variant={member === forMember ? "default" : "outline"}
                    aria-pressed={member === forMember}
                    onClick={() => startAgain(member)}
                  >
                    {member ? "A member's business" : "My business"}
                  </Button>
                ))}
              </div>
            )
          }
          onSave={save}
        />
      )}
    </div>
  );
}