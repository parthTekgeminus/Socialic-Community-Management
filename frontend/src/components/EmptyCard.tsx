import { Link } from "react-router";
import { Plus } from "lucide-react";

/** A blank card that invites the member to make theirs. */
export function EmptyCard() {
  return (
    <Link
      to="/businesses/new"
      className="flex aspect-5/3 w-full max-w-lg flex-col justify-between rounded-card border-2 border-dashed border-ink-muted/50 p-5 text-ink transition-colors hover:border-link hover:bg-primary-soft"
    >
      <Plus aria-hidden="true" className="size-8 text-link" />
      <span>
        <span className="block font-heading text-2xl font-bold">
          Make your business card
        </span>
        <span className="mt-1 block text-ink-muted">
          Members can then find you, call you and share you.
        </span>
      </span>
    </Link>
  );
}