import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { BusinessCard } from "../components/BusinessCard";
import { BusinessClaimDialog } from "../components/BusinessClaimDialog";
import { ApiRequestError, getApiErrorMessage } from "../services/apiClient";
import {
  getBusinessById,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { formatHostname, safeHttpUrl, whatsappUrl } from "../utils/formatters";

const PANEL = "rounded-card border border-line bg-surface p-5";

function SignInLink({ children }: { children: string }) {
  const { pathname } = useLocation();
  return (
    <Link
      to="/sign-in"
      state={{ from: pathname }}
      className={cn(buttonVariants({ size: "lg" }), "w-full")}
    >
      {children}
    </Link>
  );
}

function ContactPanel({ business }: { business: BusinessDirectoryItem }) {
  const user = useAuthStore((s) => s.user);
  const owner = business.ownerContact;
  const website = safeHttpUrl(business.websiteUrl);

  if (!user) {
    return (
      <section className={cn(PANEL, "space-y-3")}>
        <h2 className="text-lg text-ink">Contact</h2>
        <p className="flex items-start gap-2 text-sm text-ink-muted">
          <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Phone numbers and email addresses are only shown to members.
        </p>
        <SignInLink>Sign in to contact</SignInLink>
      </section>
    );
  }

  const chatNumber =
    business.phones.find((p) => p.type === "whatsapp")?.number ??
    business.phones.find((p) => p.type === "mobile")?.number ??
    owner?.phone;
  const callNumber = business.phones[0]?.number ?? owner?.phone;
  const emails = [
    ...new Set([...business.emails, ...(owner?.email ? [owner.email] : [])]),
  ];

  return (
    <section className={cn(PANEL, "space-y-3")}>
      <h2 className="text-lg text-ink">Contact</h2>

      {owner && <p className="text-sm text-ink-muted">Ask for {owner.name}</p>}

      {chatNumber && (
        <a
          href={whatsappUrl(
            chatNumber,
            `Hello, I found ${business.businessName} on Socialic.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ size: "lg" }), "w-full")}
        >
          <MessageCircle aria-hidden="true" /> Message on WhatsApp
        </a>
      )}
      {callNumber && (
        <a
          href={`tel:${callNumber}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "w-full",
          )}
        >
          <Phone aria-hidden="true" /> Call {callNumber}
        </a>
      )}

      {(emails.length > 0 || website) && (
        <ul className="space-y-2 pt-1 text-sm">
          {emails.map((email) => (
            <li key={email}>
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-2 break-all text-link hover:underline"
              >
                <Mail aria-hidden="true" className="size-4 shrink-0" /> {email}
              </a>
            </li>
          ))}
          {website && (
            <li>
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 break-all text-link hover:underline"
              >
                <Globe aria-hidden="true" className="size-4 shrink-0" />
                {formatHostname(website)}
              </a>
            </li>
          )}
        </ul>
      )}

      {!chatNumber && !callNumber && emails.length === 0 && (
        <p className="text-sm text-ink-muted">
          {business.claimStatus === "unclaimed"
            ? "Contact details stay hidden until the owner claims this listing."
            : "The owner has chosen to keep their contact details private."}
        </p>
      )}
    </section>
  );
}

function SharePanel({ business }: { business: BusinessDirectoryItem }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const url = `${window.location.origin}/businesses/${encodeURIComponent(business.businessId)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  return (
    <section className={cn(PANEL, "space-y-3")}>
      <h2 className="text-lg text-ink">Share</h2>
      <div className="grid grid-cols-2 gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${business.businessName}\n${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on WhatsApp"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          <MessageCircle aria-hidden="true" /> WhatsApp
        </a>
        <Button variant="outline" onClick={() => void copy()}>
          {copyState === "copied" ? (
            <Check aria-hidden="true" />
          ) : (
            <Copy aria-hidden="true" />
          )}
          {copyState === "copied" ? "Copied" : "Copy link"}
        </Button>
      </div>
      {copyState === "failed" && (
        <p role="alert" className="text-sm text-danger">
          Couldn't copy the link. Copy it from the address bar instead.
        </p>
      )}
    </section>
  );
}

/** One business, with its own link that members can share. */
export function BusinessPage() {
  const { businessId = "" } = useParams();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const initializing = useAuthStore((s) => s.initializing);
  const communityName =
    useTenantStore((s) => s.tenant?.branding.name) ?? "this community";
  const [claimOpen, setClaimOpen] = useState(false);

  const query = useQuery({
    queryKey: ["businesses", "detail", businessId, user?.uid ?? "guest"],
    queryFn: ({ signal }) => getBusinessById(businessId, accessToken, signal),
    enabled: !initializing,
  });
  const business = query.data;
  const name = business?.businessName;

  useEffect(() => {
    if (!name) return;
    const previous = document.title;
    document.title = `${name} — Socialic`;
    return () => {
      document.title = previous;
    };
  }, [name]);

  if (query.isPending) {
    return (
      <div
        aria-busy="true"
        className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
      >
        <Skeleton className="aspect-5/3 max-w-xl rounded-card" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  if (!business) {
    const status =
      query.error instanceof ApiRequestError ? query.error.status : 0;
    const needsSignIn = status === 401 && !user;
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-20 text-center">
        <h1 className="text-2xl text-ink">
          {needsSignIn
            ? "Sign in to see this business"
            : status === 404
              ? "This listing isn't available"
              : "Couldn't open this listing"}
        </h1>
        <p className="text-ink-muted">
          {needsSignIn
            ? `${communityName} shares its directory with members only.`
            : status === 404
              ? "It may have been removed, or it's still waiting for approval."
              : getApiErrorMessage(query.error, "Check your connection.")}
        </p>
        {needsSignIn ? (
          <SignInLink>Sign in</SignInLink>
        ) : status === 404 ? (
          <Link
            to="/businesses"
            className={cn(buttonVariants({ size: "lg" }), "w-full")}
          >
            See all businesses
          </Link>
        ) : (
          <Button size="lg" onClick={() => void query.refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const isUnclaimed = business.claimStatus === "unclaimed";
  const canEdit =
    Boolean(user) &&
    ((Boolean(business.ownerUid) && user?.uid === business.ownerUid) ||
      user?.role === "community_admin" ||
      user?.role === "super_admin");

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {user && (
        <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
          <Link
            to="/businesses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> All businesses
          </Link>
          {canEdit && (
            <Link
              to={`/businesses/${encodeURIComponent(business.businessId)}/edit`}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <Pencil aria-hidden="true" /> Edit listing
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="max-w-xl">
          <BusinessCard
            heading="h1"
            name={business.businessName}
            category={business.category}
            tagline={business.tagline}
            city={business.addresses[0]?.city}
            verified={business.isVerified}
            unclaimed={isUnclaimed}
          />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:row-span-2 lg:self-start">
          <ContactPanel business={business} />
          <SharePanel business={business} />
        </aside>

        <div className="space-y-8">
          {business.publicationStatus === "pending_review" && (
            <p className="rounded-card bg-info-soft p-4 text-sm text-info">
              This listing is waiting for approval. Only you and the community
              admins can see it.
            </p>
          )}

          {isUnclaimed && (
            <section className="flex flex-col gap-4 rounded-card bg-primary-soft p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-link"
                />
                <div>
                  <h2 className="text-lg text-ink">Is this your business?</h2>
                  <p className="text-sm text-ink-muted">
                    {communityName} added this listing. Claim it to edit the
                    details and choose who sees them.
                  </p>
                </div>
              </div>
              <Button className="shrink-0" onClick={() => setClaimOpen(true)}>
                Claim it
              </Button>
            </section>
          )}

          <section>
            <h2 className="text-xl text-ink">About</h2>
            <p className="mt-2 max-w-prose leading-relaxed whitespace-pre-line text-ink">
              {business.description ||
                "This business hasn't added a description yet."}
            </p>
            <p className="mt-3 text-sm text-ink-muted">
              {[business.subCategory, business.entityType]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </section>

          {business.specialities.length > 0 && (
            <section>
              <h2 className="text-xl text-ink">Specialities</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {business.specialities.map((item) => (
                  <li key={item}>
                    <Badge variant="soft">{item}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {business.addresses.length > 0 && (
            <section>
              <h2 className="text-xl text-ink">Locations</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {business.addresses.map((address, index) => {
                  const lines = [
                    address.addressLine1,
                    address.addressLine2,
                    address.city,
                    `${address.state} ${address.pin}`,
                  ]
                    .filter((line) => line?.trim())
                    .join(", ");
                  return (
                    <li key={index} className={cn(PANEL, "text-sm")}>
                      <p className="flex items-center gap-1.5 font-semibold text-ink">
                        <MapPin
                          aria-hidden="true"
                          className="size-4 text-link"
                        />
                        {address.label}
                      </p>
                      <p className="mt-1 text-ink-muted">{lines}</p>
                      <a
                        href={
                          safeHttpUrl(address.googleMapsUrl) ??
                          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.businessName}, ${lines}`)}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-link hover:underline"
                      >
                        Open in Google Maps
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>

      <BusinessClaimDialog
        open={claimOpen}
        business={business}
        onOpenChange={setClaimOpen}
        onClaimed={(updated) => {
          const uid = useAuthStore.getState().user?.uid ?? "guest";
          queryClient.setQueryData(
            ["businesses", "detail", businessId, uid],
            updated,
          );
          void queryClient.invalidateQueries({ queryKey: ["businesses"] });
          void queryClient.invalidateQueries({ queryKey: ["ai-search"] });
        }}
      />
    </div>
  );
}