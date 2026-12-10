import { useId } from "react";
import { Link } from "react-router";
import { ArrowRight, ArrowUp, Layers, ShieldCheck } from "lucide-react";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { CommunityLogo } from "./CommunityLogo";

interface FooterLink {
  to: string;
  label: string;
}

/**
 * Multi-column community footer displaying branding, contextual navigation links,
 * featured category shortcuts, and a reduced-motion-safe scroll-to-top action.
 */
export function Footer() {
  const exploreHeadingId = useId();
  const categoriesHeadingId = useId();

  const tenant = useTenantStore((s) => s.tenant);
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);

  const name = tenant?.branding.name ?? "Socialic";
  const tagline =
    tenant?.branding.tagline ??
    "Trusted B2B networking, verified listings, and community commerce.";
  const deps = tenant?.dependencies;
  const featuredCategories = tenant?.feedConfig?.featuredCategories ?? [];

  const exploreLinks: FooterLink[] = [
    { to: "/", label: "Home" },
    { to: "/businesses", label: "Directory" },
  ];

  if (user) {
    exploreLinks.push(
      { to: "/dashboard", label: "Dashboard" },
      { to: "/businesses/new", label: "List a business" },
      { to: "/profile", label: "My profile" },
    );
  } else if (!initializing) {
    exploreLinks.push({ to: "/sign-in", label: "Sign in" });
  }

  function handleBackToTop() {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid gap-10 md:grid-cols-[1.5fr_0.9fr_1.2fr]">
          <div className="min-w-0">
            <Link
              to="/"
              className="inline-flex min-h-9 items-center gap-3 rounded-lg pr-2 transition hover:opacity-85"
            >
              <CommunityLogo size={34} />
              <span className="font-heading text-lg font-bold text-ink">
                {name}
              </span>
            </Link>

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              {tagline}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-alt/70 px-3 py-1 text-xs font-medium text-ink-muted">
                <ShieldCheck
                  aria-hidden="true"
                  className="size-3.5 text-success"
                />
                WhatsApp-verified network
              </span>

              {deps?.hasChapters && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-alt/70 px-3 py-1 text-xs font-medium text-ink-muted">
                  <Layers aria-hidden="true" className="size-3.5 text-link" />
                  Grouped by {deps.chapterLabel ?? "Chapter"}
                </span>
              )}
            </div>
          </div>

          <nav aria-labelledby={exploreHeadingId} className="min-w-0">
            <h2
              id={exploreHeadingId}
              className="font-heading text-xs font-bold uppercase tracking-[0.12em] text-ink-muted"
            >
              Explore
            </h2>
            <ul className="mt-3.5 space-y-1.5 text-sm">
              {exploreLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="-mx-1 inline-flex min-h-7 items-center rounded-md px-1 font-medium text-ink-muted transition-colors hover:text-link"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0">
            {featuredCategories.length > 0 ? (
              <nav aria-labelledby={categoriesHeadingId}>
                <h2
                  id={categoriesHeadingId}
                  className="font-heading text-xs font-bold uppercase tracking-[0.12em] text-ink-muted"
                >
                  Popular categories
                </h2>
                <ul className="mt-3.5 flex flex-wrap gap-2">
                  {featuredCategories.map((category) => (
                    <li key={category}>
                      <Link
                        to={`/businesses?category=${encodeURIComponent(category)}`}
                        className="inline-flex min-h-8 items-center rounded-full border border-line bg-page px-3 py-1 text-xs font-semibold text-ink transition hover:border-primary/50 hover:bg-primary-soft hover:text-link"
                      >
                        {category}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : (
              <div className="rounded-field border border-line bg-page p-4">
                <h2 className="font-heading text-sm font-bold text-ink">
                  Grow within {name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Discover verified member businesses or list your own in
                  minutes.
                </p>
                <Link
                  to={user ? "/businesses/new" : "/businesses"}
                  className="mt-3 inline-flex min-h-7 items-center gap-1.5 rounded-md text-xs font-semibold text-link transition hover:underline"
                >
                  {user ? "List a business" : "Directory"}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line/80 pt-6 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              &copy; {year} {name}.
            </span>
            {name !== "Socialic" ? (
              <span>Powered by Socialic</span>
            ) : (
              <span>Trusted B2B Community Platform</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleBackToTop}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1 font-semibold text-ink-muted transition hover:border-primary/40 hover:bg-surface-alt hover:text-ink"
          >
            <ArrowUp aria-hidden="true" className="size-3.5" />
            Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}