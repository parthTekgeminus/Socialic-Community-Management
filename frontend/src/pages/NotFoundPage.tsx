import { ButtonLink } from "../components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <h1 className="text-4xl text-ink">Page not found</h1>
      <p className="mt-3 text-ink-muted">
        The link may be old or mistyped. Go back to the home page and try again.
      </p>
      <div className="mt-8 flex justify-center">
        <ButtonLink to="/" size="lg">
          Back to home
        </ButtonLink>
      </div>
    </div>
  );
}
