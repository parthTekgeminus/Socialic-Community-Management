import { Link } from "react-router";
import { motion } from "framer-motion";
import { ArrowRight, Check, MessageCircle, Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { BusinessCard } from "../components/BusinessCard";
import { BusinessCardGrid } from "../components/BusinessCardGrid";
import { CategoryTiles } from "../components/CategoryTiles";
import { EmptyCard } from "@/components/EmptyCard";
import { SearchBox } from "../components/SearchBox";
import { Reveal } from "../components/motion/Reveal";
import { Tilt } from "../components/motion/Tilt";
import { TradePattern } from "../components/TradePattern";
import { useBusinessesQuery } from "../hooks/useBusinessesQuery";
import { useContactsQuery } from "../hooks/useContactsQuery";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { useReviewQueue } from "../hooks/useReview";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

/** The member's own visiting card, ready to share. */
function MyCard() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const query = useBusinessesQuery({ mine: true, limit: 20, accessToken });
  const total = query.data?.total ?? 0;
  const business = query.data?.items[0];

  if (query.isPending) {
    return <Skeleton className="aspect-5/3 w-full max-w-lg rounded-card" />;
  }

  if (query.isError) {
    return (
      <p role="alert" className="text-ink-muted">
        Couldn't load your card.{" "}
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="font-semibold text-link hover:underline"
        >
          Try again
        </button>
      </p>
    );
  }

  if (!business) return <EmptyCard />;

  const path = `/businesses/${encodeURIComponent(business.businessId)}`;
  const shareText = `${business.businessName}\n${window.location.origin}${path}`;

  return (
    <div className="max-w-lg">
      <Tilt>
        <BusinessCard
          name={business.businessName}
          category={business.category}
          tagline={business.tagline}
          city={business.addresses[0]?.city}
          verified={business.isVerified}
          to={path}
        />
      </Tilt>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {business.publicationStatus === "published" ? (
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ size: "lg" }))}
          >
            <MessageCircle aria-hidden="true" /> Share on WhatsApp
          </a>
        ) : (
          <p className="text-sm text-info">
            Waiting for approval. You can share it once it's live.
          </p>
        )}
        <Link
          to={`${path}/edit`}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          <Pencil aria-hidden="true" /> Edit
        </Link>
        {total > 1 && (
          <Link
            to="/profile"
            className="ml-1 text-sm font-semibold text-link hover:underline"
          >
            See all {total} of your cards
          </Link>
        )}
      </div>
    </div>
  );
}

/** Setup steps first. Once they're all done, handy shortcuts instead. */
function NextSteps() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const mine = useBusinessesQuery({ mine: true, limit: 20, accessToken });
  const contacts = useContactsQuery({ limit: 1, accessToken });

  if (!user || !mine.isSuccess || !contacts.isSuccess) return null;

  const isAdmin =
    user.role === "community_admin" || user.role === "super_admin";
  const contactCount = contacts.data.total;
  const setup = [
    {
      label: "Complete your profile",
      to: "/profile/details",
      done: user.isProfileSubmitted,
    },
    {
      label: "Make your business card",
      to: "/businesses/new",
      done: mine.data.total > 0,
    },
    {
      label: "Bring in your contacts",
      to: "/contacts",
      done: contactCount > 0,
    },
  ];
  const shortcuts = [
    {
      label: `Open your contacts (${contactCount})`,
      to: "/contacts",
      done: false,
    },
    { label: "Add another business", to: "/businesses/new", done: false },
    ...(isAdmin
      ? [
          {
            label: "Add a business for a member",
            to: "/businesses/new?mode=on-behalf",
            done: false,
          },
        ]
      : []),
  ];

  const doneCount = setup.filter((step) => step.done).length;
  const settingUp = doneCount < setup.length;

  return (
    <section>
      <h2 className="mb-4 text-2xl text-ink">
        {settingUp ? "Finish setting up" : "Shortcuts"}
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {(settingUp ? setup : shortcuts).map((step) => (
          <li key={step.label}>
            {step.done ? (
              <p className="flex items-center gap-3 p-4 text-ink-muted">
                {step.label}
                <Check
                  aria-label="Done"
                  className="ml-auto size-5 text-success"
                />
              </p>
            ) : (
              <Link
                to={step.to}
                className="flex items-center gap-3 p-4 font-semibold text-ink transition-colors hover:bg-primary-soft"
              >
                {step.label}
                <ArrowRight
                  aria-hidden="true"
                  className="ml-auto size-5 text-link"
                />
              </Link>
            )}
          </li>
        ))}
      </ul>
      {settingUp && (
        <div className="mt-4 flex items-center gap-3 text-sm text-ink-muted">
          <span
            aria-hidden="true"
            className="h-2 flex-1 overflow-hidden rounded-full bg-line"
          >
            <motion.span
              initial={{ x: "-100%" }}
              animate={{ x: `${(doneCount / setup.length - 1) * 100}%` }}
              transition={{ type: "spring", stiffness: 60, damping: 16 }}
              className="block h-full rounded-full bg-primary"
            />
          </span>
          {doneCount} of {setup.length} done
        </div>
      )}
    </section>
  );
}

/** What members see first after signing in. */
export function MemberHome() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const tenant = useTenantStore((s) => s.tenant);
  const directory = useBusinessesQuery({ limit: 12, accessToken });
  const toCheck = useReviewQueue().data?.total ?? 0;

  if (!user || !tenant) return null;

  const announcement = tenant.feedConfig?.announcementText;
  const others = (directory.data?.items ?? [])
    .filter((item) => item.ownerUid !== user.uid)
    .slice(0, 6)
    .map((item) => ({ ...item, city: item.addresses[0]?.city }));

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6 sm:px-6">
      <section className="relative isolate overflow-hidden rounded-3xl bg-primary px-5 py-8 text-on-primary sm:px-10 sm:py-14">
        <TradePattern />
        <h1 className="text-3xl sm:text-4xl">
          {greeting()}
          {user.firstName && `, ${user.firstName}`}
        </h1>
        <p className="mt-2 mb-6 text-lg">
          What do you need from {tenant.branding.name} today?
        </p>
        <div className="max-w-2xl">
          <SearchBox />
        </div>
      </section>

      {toCheck > 0 && (
        <Link
          to="/review"
          className="flex items-center gap-3 rounded-card border-2 border-link bg-surface p-4 font-semibold text-ink transition-colors hover:bg-primary-soft"
        >
          {toCheck === 1
            ? "1 card is waiting for you to check"
            : `${toCheck} cards are waiting for you to check`}
          <ArrowRight aria-hidden="true" className="ml-auto size-5 text-link" />
        </Link>
      )}

      {announcement && (
        <p className="rounded-card bg-info-soft p-4 break-words whitespace-pre-line text-info">
          {announcement}
        </p>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-2xl text-ink">Your card</h2>
          <MyCard />
        </section>
        <NextSteps />
      </div>

      <CategoryTiles title="Browse by trade" />

      {others.length > 0 && (
        <Reveal>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-2xl text-ink">
              Businesses in {tenant.branding.name}
            </h2>
            <span className="flex flex-wrap gap-x-6 gap-y-1">
              <Link
                to="/businesses"
                className="font-semibold text-link hover:underline"
              >
                See all businesses
              </Link>
              <Link
                to="/members"
                className="font-semibold text-link hover:underline"
              >
                See all members
              </Link>
            </span>
          </div>
          <BusinessCardGrid items={others} />
        </Reveal>
      )}
    </div>
  );
}
