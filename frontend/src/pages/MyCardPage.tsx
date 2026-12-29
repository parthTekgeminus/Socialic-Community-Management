import { Link } from "react-router";
import { Plus } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EmptyCard } from "../components/EmptyCard";
import { OwnedCard } from "../components/OwnedCard";
import { useBusinessesQuery } from "../hooks/useBusinessesQuery";
import { useAuthStore } from "../stores/useAuthStore";

/** The member's own business cards: see them, share them, change them. */
export function MyCardPage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const query = useBusinessesQuery({ mine: true, limit: 20, accessToken });
  const cards = query.data?.items ?? [];

  if (!user) return null;

  const work = [user.designation, user.employer].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl text-ink sm:text-4xl">
          {cards.length > 1 ? "My cards" : "My card"}
        </h1>
        {cards.length > 0 && (
          <Link
            to="/businesses/new"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <Plus aria-hidden="true" /> Add another
          </Link>
        )}
      </div>

      {query.isPending ? (
        <Skeleton
          aria-busy="true"
          className="aspect-5/3 w-full max-w-lg rounded-card"
        />
      ) : query.isError ? (
        <div role="alert" className="space-y-3 text-ink-muted">
          <p>Couldn't load your card. Check your connection.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : cards.length === 0 ? (
        <EmptyCard />
      ) : (
        <div className="space-y-12">
          {cards.map((business) => (
            <OwnedCard key={business.businessId} business={business} />
          ))}
        </div>
      )}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-5">
        <div className="min-w-0">
          <h2 className="text-lg text-ink">
            {[user.firstName, user.lastName].filter(Boolean).join(" ") ||
              "Your details"}
          </h2>
          <p className="text-sm break-words text-ink-muted">
            {[work, user.phone, user.email].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Link
          to="/profile/details"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Edit my details
        </Link>
      </section>
    </div>
  );
}