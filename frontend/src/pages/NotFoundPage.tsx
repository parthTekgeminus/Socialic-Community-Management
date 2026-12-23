import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-4xl text-ink">Page not found</h1>
      <p className="mt-3 text-ink-muted">
        The link may be old or mistyped. Go back to the home page and try again.
      </p>
      <div className="mt-8 flex justify-center">
        <Link to="/" className={cn(buttonVariants({ size: "lg" }))}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
