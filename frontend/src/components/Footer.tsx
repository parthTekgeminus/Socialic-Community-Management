import { useId } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Building2,
  MapPin,
  ScanLine,
  ShoppingBag,
} from "lucide-react";
import { BRAND } from "../brand";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { CommunityLogo } from "./CommunityLogo";

const AUTH_PLATFORM = [
  { to: "/businesses", label: "Business directory" },
  { to: "/businesses/new", label: "List a business" },
  { to: "/profile?tab=contacts", label: "Contacts" },
  { to: "/profile", label: "My profile" },
];

const PUBLIC_PLATFORM = [
  { to: "/", label: "Home" },
  { to: "/sign-in", label: "Sign in" },
];

const ROADMAP = [
  { icon: ScanLine, label: "Visiting-card scanner" },
  { icon: ShoppingBag, label: "Group buying" },
];

export function Footer() {
  const platformHeadingId = useId();
  const categoriesHeadingId = useId();

  const user = useAuthStore((s) => s.user);
  const tenant = useTenantStore((s) => s.tenant);
  const name = BRAND.name;
  const tagline = BRAND.tagline;
  const featured = tenant?.feedConfig?.featuredCategories ?? [];
  const platformLinks = user ? AUTH_PLATFORM : PUBLIC_PLATFORM;
  const year = new Date().getFullYear();

  const toTop = () => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <footer className="relative mt-10 overflow-hidden border-t border-line bg-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-hero-glow opacity-50"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.45 }}
          className="-mt-px grid gap-5 rounded-b-card bg-brand-gradient px-6 py-6 text-on-primary sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-8"
        >
          <div className="min-w-0">
            <h2 className="text-2xl sm:text-3xl">
              Grow with people who already trust you.
            </h2>
            <p className="mt-2 opacity-90">
              Put your business in front of every member of the network.
            </p>
          </div>
          <Link
            to={user ? "/businesses/new" : "/sign-in"}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-surface px-6 font-semibold text-link shadow-card transition hover:-translate-y-0.5"
          >
            {user ? "List your business" : "Sign in to get started"}{" "}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </motion.div>

        <div className="grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-3">
              <CommunityLogo size={40} />
              <span className="font-heading text-xl font-bold text-ink">
                {name}
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-ink-muted">{tagline}</p>
          </div>

          <nav aria-labelledby={platformHeadingId}>
            <h3
              id={platformHeadingId}
              className="text-xs font-bold tracking-[0.16em] text-ink-muted uppercase"
            >
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5">
              {platformLinks.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="group inline-flex items-center gap-1.5 text-ink transition hover:text-link"
                  >
                    <ArrowRight
                      aria-hidden="true"
                      className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
                    />
                    <span className="-ml-5 transition-all group-hover:ml-0">
                      {l.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="text-xs font-bold tracking-[0.16em] text-ink-muted uppercase">
              Coming next
            </h3>
            <ul className="mt-4 space-y-2.5">
              {ROADMAP.map((r) => (
                <li key={r.label} className="flex items-center gap-2 text-ink">
                  <r.icon aria-hidden="true" className="size-4 text-link" />{" "}
                  {r.label}
                </li>
              ))}
            </ul>
          </div>
          {featured.length > 0 && (
            <nav aria-labelledby={categoriesHeadingId}>
              <h3
                id={categoriesHeadingId}
                className="text-xs font-bold tracking-[0.16em] text-ink-muted uppercase"
              >
                Popular categories
              </h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {featured.map((c) => (
                  <li key={c}>
                    {user ? (
                      <Link
                        to={`/businesses?category=${encodeURIComponent(c)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-primary hover:text-link"
                      >
                        <Building2 aria-hidden="true" className="size-3" /> {c}
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1.5 text-xs font-semibold text-ink">
                        <Building2 aria-hidden="true" className="size-3" /> {c}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© {year} Socialic. All rights reserved.</span>
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-3.5" /> Made in India
            </span>
          </p>
          <motion.button
            type="button"
            onClick={toTop}
            whileHover={{ y: -2 }}
            className="inline-flex items-center gap-1.5 self-start rounded-full border border-line bg-page px-3 py-1.5 font-semibold text-ink"
          >
            <ArrowUp aria-hidden="true" className="size-3.5" /> Back to top
          </motion.button>
        </div>
      </div>
    </footer>
  );
}
