import type { ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Handshake,
  LogIn,
  MapPin,
  ScanLine,
  Search,
  ShoppingBag,
  Users,
} from "lucide-react";
import { BRAND } from "../brand";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

const rise: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

function Feature({
  icon,
  title,
  children,
  i,
  soon,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  i: number;
  soon?: boolean;
}) {
  return (
    <motion.article
      variants={rise}
      custom={i}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      whileHover={{ y: -6 }}
      className="group relative overflow-hidden rounded-card border border-line bg-surface p-6 shadow-card"
    >
      <div
        aria-hidden="true"
        className="absolute -top-16 -right-16 size-40 rounded-full bg-primary-soft opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
      />
      <span className="relative inline-flex size-12 items-center justify-center rounded-2xl bg-brand-gradient text-on-primary shadow-card">
        {icon}
      </span>
      <h3 className="relative mt-5 text-xl text-ink">{title}</h3>
      <p className="relative mt-2 text-ink-muted">{children}</p>
      {soon && (
        <span className="relative mt-4 inline-block rounded-full bg-surface-alt px-2.5 py-1 text-xs font-semibold text-ink-muted">
          Coming soon
        </span>
      )}
    </motion.article>
  );
}

const RESULTS = [
  {
    name: "Narmada Timber & Crates",
    meta: "Packaging & Wood · Surat",
    verified: true,
  },
  {
    name: "Shah Crafts & Interiors",
    meta: "Interiors · Bhopal",
    verified: true,
  },
  {
    name: "Mehta Hardware Mart",
    meta: "Hardware · Pune",
    verified: false,
  },
];

export function LandingPage() {
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);
  const tenant = useTenantStore((s) => s.tenant);
  const name = BRAND.name;
  const deps = tenant?.dependencies;
  const featured = tenant?.feedConfig?.featuredCategories ?? [];

  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 bg-hero-glow" />
        <div aria-hidden="true" className="absolute inset-0 bg-grid-faint" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
          <div>
            <motion.h1
              variants={rise}
              custom={1}
              initial="hidden"
              animate="show"
              className="text-4xl leading-[1.05] text-ink sm:text-6xl"
            >
              Do business with people{" "}
              <span className="text-gradient-brand">
                your community already trusts.
              </span>
            </motion.h1>
            <motion.p
              variants={rise}
              custom={2}
              initial="hidden"
              animate="show"
              className="mt-6 max-w-xl text-lg text-ink-muted"
            >
              Find verified member businesses, keep the visiting cards you
              collect, and pool small orders into bulk buys — all in one place.
            </motion.p>
            <motion.div
              variants={rise}
              custom={3}
              initial="hidden"
              animate="show"
              className="mt-9 flex flex-wrap gap-3"
            >
              {user ? (
                <>
                  <Link
                    to="/businesses"
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "shadow-card",
                    )}
                  >
                    <Search aria-hidden="true" /> Explore the directory
                  </Link>
                  <Link
                    to="/profile"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                    )}
                  >
                    My Profile <ArrowRight aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <>
                  {!initializing && (
                    <Link
                      to="/sign-in"
                      className={cn(
                        buttonVariants({ size: "lg" }),
                        "shadow-card",
                      )}
                    >
                      <LogIn aria-hidden="true" /> Sign in with WhatsApp
                    </Link>
                  )}
                  <Link
                    to="/get-started"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                    )}
                  >
                    Create or switch community <ArrowRight aria-hidden="true" />
                  </Link>
                </>
              )}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94, rotate: 1.5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <div
              className="rounded-[calc(var(--r-card)+8px)] border border-line bg-surface/90 p-5 shadow-card backdrop-blur"
              aria-label="Example search"
            >
              <div className="flex items-center gap-2 rounded-field border border-line bg-page px-3.5 py-3 text-ink">
                <Search
                  aria-hidden="true"
                  className="size-4 shrink-0 text-link"
                />
                <span className="flex-1 truncate">
                  teak wood supplier in Surat
                </span>
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-link">
                  AI
                </span>
              </div>
              <p className="mt-5 text-xs font-bold tracking-[0.14em] text-ink-muted uppercase">
                Matching members
              </p>
              <ul className="mt-3 space-y-2.5">
                {RESULTS.map((r, i) => (
                  <motion.li
                    key={r.name}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + i * 0.12 }}
                    className="flex items-center gap-3 rounded-field border border-line/80 bg-surface p-3"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
                      <Building2 aria-hidden="true" className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">
                        {r.name}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin aria-hidden="true" className="size-3" /> {r.meta}
                      </span>
                    </span>
                    {r.verified && (
                      <BadgeCheck
                        aria-label="Verified"
                        className="size-5 shrink-0 text-success"
                      />
                    )}
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </section>

      {featured.length > 0 && (
        <section
          aria-label="Popular categories"
          className="border-y border-line bg-surface/70 py-5"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3 px-4 sm:px-6">
            <span className="text-sm font-semibold text-ink-muted">
              Popular right now:
            </span>
            {featured.map((c, i) => (
              <motion.span
                key={c}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
              >
                {user ? (
                  <Link
                    to={`/businesses?category=${encodeURIComponent(c)}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "bg-page",
                    )}
                  >
                    {c}
                  </Link>
                ) : (
                  <span className="inline-flex h-9 items-center rounded-btn border border-line bg-page px-4 text-sm font-semibold text-ink">
                    {c}
                  </span>
                )}
              </motion.span>
            ))}
          </div>
        </section>
      )}

      <section
        id="features"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6"
      >
        <motion.div
          variants={rise}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="max-w-2xl"
        >
          <p className="text-sm font-bold tracking-[0.16em] text-link uppercase">
            Why {name}
          </p>
          <h2 className="mt-3 text-3xl text-ink sm:text-4xl">
            Everything your business network needs
          </h2>
          <p className="mt-3 text-lg text-ink-muted">
            Built for communities where trust matters more than ads.
          </p>
        </motion.div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Feature
            i={0}
            icon={<Building2 aria-hidden="true" />}
            title="Verified directory"
          >
            Every listing belongs to a real member, grouped by category and
            city.
          </Feature>
          <Feature
            i={1}
            icon={<Search aria-hidden="true" />}
            title="Ask in plain words"
            soon
          >
            Ask “who supplies wooden boxes in Surat” — answers come only from
            listings here.
          </Feature>
          {(deps?.bizscanEnabled ?? true) && (
            <Feature
              i={2}
              icon={<ScanLine aria-hidden="true" />}
              title="Scan visiting cards"
              soon
            >
              Turn the cards you collect into private, searchable contacts.
            </Feature>
          )}
          <Feature
            i={3}
            icon={<ShoppingBag aria-hidden="true" />}
            title="Buy together"
            soon
          >
            Pool small orders with other members to unlock bulk prices.
          </Feature>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          variants={rise}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid gap-8 rounded-card border border-line bg-surface p-8 shadow-card md:grid-cols-3 md:p-12"
        >
          {[
            {
              icon: Users,
              step: "01",
              title: "Join your community",
              text: "Sign in with your WhatsApp number — no password to remember.",
            },
            {
              icon: Building2,
              step: "02",
              title: "List your business",
              text: "Add what you sell, where you are and how to reach you.",
            },
            {
              icon: Handshake,
              step: "03",
              title: "Trade with trust",
              text: "Get found by members who are already part of your network.",
            },
          ].map((s) => (
            <div key={s.step}>
              <div className="flex items-center gap-3">
                <span className="font-heading text-3xl font-bold text-gradient-brand">
                  {s.step}
                </span>
                <s.icon aria-hidden="true" className="size-5 text-link" />
              </div>
              <h3 className="mt-3 text-lg text-ink">{s.title}</h3>
              <p className="mt-1 text-ink-muted">{s.text}</p>
            </div>
          ))}
        </motion.div>
      </section>
    </>
  );
}
