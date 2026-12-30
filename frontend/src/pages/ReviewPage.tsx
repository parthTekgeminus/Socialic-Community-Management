import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router";
import { MessageCircle, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AdminCheck } from "../components/AdminCheck";
import { BusinessCard } from "../components/BusinessCard";
import {
  useIsAdmin,
  useRemoveMutation,
  useReviewQueue,
} from "../hooks/useReview";
import { getApiErrorMessage } from "../services/apiClient";
import type { BusinessDirectoryItem } from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { formatHostname, safeHttpUrl, whatsappUrl } from "../utils/formatters";

interface Done {
  business: BusinessDirectoryItem;
  action: "approve" | "give_tick" | "remove_tick" | "remove";
}

const RESULTS: Record<Done["action"], string> = {
  approve: "is live",
  give_tick: "has the verified tick",
  remove_tick: "stays live without the tick",
  remove: "was removed",
};

function OwnerLink({
  business,
  text,
  label,
}: {
  business: BusinessDirectoryItem;
  text: string;
  label: string;
}) {
  const uid = useAuthStore((s) => s.user?.uid);
  if (!business.ownerContact?.phone || business.ownerUid === uid) return null;
  return (
    <a
      href={whatsappUrl(business.ownerContact.phone, text)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
    >
      <MessageCircle aria-hidden="true" /> {label}
    </a>
  );
}

function RemoveButton({
  business,
  onRemoved,
}: {
  business: BusinessDirectoryItem;
  onRemoved: () => void;
}) {
  const remove = useRemoveMutation();

  const ask = () => {
    if (
      !window.confirm(
        `Remove ${business.businessName}? The owner loses this card. This can't be undone.`,
      )
    ) {
      return;
    }
    remove
      .mutateAsync(business.businessId)
      .then(onRemoved)
      .catch(() => undefined); // Shown below as remove.error.
  };

  return (
    <>
      <Button
        variant="ghost"
        size="lg"
        disabled={remove.isPending}
        onClick={ask}
        className="text-danger hover:bg-danger-soft hover:text-danger"
      >
        <Trash2 aria-hidden="true" />
        {remove.isPending ? "Removing…" : "Remove"}
      </Button>
      {remove.isError && (
        <p role="alert" className="w-full text-sm font-semibold text-danger">
          {getApiErrorMessage(remove.error, "Couldn't remove it. Try again.")}
        </p>
      )}
    </>
  );
}

/** One card with enough detail to decide without opening it. */
function CardToCheck({
  business,
  onDone,
}: {
  business: BusinessDirectoryItem;
  onDone: (done: Done) => void;
}) {
  const community = useTenantStore((s) => s.tenant?.branding.name);
  const path = `/businesses/${encodeURIComponent(business.businessId)}`;
  const address = business.addresses[0];
  const website = safeHttpUrl(business.websiteUrl);
  const facts = [
    ["Registered as", business.entityType],
    [
      "Contact",
      [business.ownerContact?.name, business.ownerContact?.phone]
        .filter(Boolean)
        .join(", "),
    ],
    [
      "Address",
      [address?.addressLine1, address?.addressLine2, address?.city]
        .filter(Boolean)
        .join(", "),
    ],
    ["Website", website ? formatHostname(website) : ""],
    ["Offers", business.specialities.join(", ")],
  ].filter(([, value]) => value);

  return (
    <article
      aria-label={business.businessName}
      className="grid items-start gap-6 py-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-10"
    >
      <BusinessCard
        name={business.businessName}
        category={business.category}
        tagline={business.tagline}
        city={address?.city}
        verified={business.isVerified}
        to={path}
        className="w-full max-w-sm"
      />
      <div className="min-w-0 space-y-5">
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
          {facts.map(([label, value]) => (
            <div key={label} className="sm:contents">
              <dt className="text-sm text-ink-muted">{label}</dt>
              <dd className="break-words text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {business.description && (
          <p className="line-clamp-3 max-w-prose text-ink">
            {business.description}
          </p>
        )}
        <AdminCheck
          business={business}
          onDone={(action) => onDone({ action, business })}
        />
        <div className="flex flex-wrap gap-2">
          <OwnerLink
            business={business}
            label="Ask the owner"
            text={`Hello, I'm checking your ${business.businessName} card for ${community ?? "our community"} on Socialic.`}
          />
          {business.publicationStatus === "pending_review" && (
            <RemoveButton
              business={business}
              onRemoved={() => onDone({ action: "remove", business })}
            />
          )}
        </div>
      </div>
    </article>
  );
}

function CardList({
  title,
  text,
  items,
  onDone,
}: {
  title: string;
  text: string;
  items: BusinessDirectoryItem[];
  onDone: (done: Done) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="text-2xl text-ink">{title}</h2>
      <p className="mt-1 text-ink-muted">{text}</p>
      <ul className="mt-2 divide-y divide-line">
        {items.map((business) => (
          <li key={business.businessId}>
            <CardToCheck business={business} onDone={onDone} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Admins approve new cards and check changed names here. */
export function ReviewPage() {
  const isAdmin = useIsAdmin();
  const needsApproval = useTenantStore(
    (s) => s.tenant?.dependencies.requireAdminApproval ?? false,
  );
  const queue = useReviewQueue();
  const [done, setDone] = useState<Done | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  // The card that was decided disappears, so move focus to what happened.
  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  if (!isAdmin) return <Navigate to="/" replace />;

  const isGoodNews = done?.action === "approve" || done?.action === "give_tick";
  const result =
    done && `${done.business.businessName} ${RESULTS[done.action]}.`;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <h1 className="text-3xl text-ink sm:text-4xl">Cards to check</h1>

      {done && (
        <div
          ref={doneRef}
          tabIndex={-1}
          role="status"
          className="flex scroll-mt-24 flex-wrap items-center justify-between gap-4 rounded-card bg-success-soft p-4 outline-none"
        >
          <p className="font-semibold text-success">{result}</p>
          {isGoodNews && (
            <OwnerLink
              business={done.business}
              label="Tell the owner"
              text={`Hello, ${result}\n${window.location.origin}/businesses/${encodeURIComponent(done.business.businessId)}`}
            />
          )}
        </div>
      )}

      {queue.data ? (
        queue.data.total === 0 ? (
          <p className="text-lg text-ink-muted">
            Nothing to check right now.{" "}
            {needsApproval
              ? "New cards show up here before they go live."
              : "Your community doesn't ask for approval, so new cards go live straight away."}
          </p>
        ) : (
          <>
            <CardList
              title="New cards"
              text="Members can't see these until you approve them."
              items={queue.data.pending}
              onDone={setDone}
            />
            <CardList
              title="Changed names"
              text="These are live, but lost their verified tick when the owner changed the name."
              items={queue.data.renamed}
              onDone={setDone}
            />
          </>
        )
      ) : queue.isError ? (
        <div role="alert" className="space-y-3 text-ink-muted">
          <p>Couldn't load the cards. Check your connection.</p>
          <Button variant="outline" onClick={() => void queue.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div aria-busy="true" className="space-y-4">
          <Skeleton className="h-56 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
        </div>
      )}
    </div>
  );
}