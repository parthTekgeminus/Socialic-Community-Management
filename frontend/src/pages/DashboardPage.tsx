import { useEffect, useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Check,
  Phone,
  ScanLine,
  Search,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { MyBusinessesSection } from "../components/MyBusinessesSection";
import {
  fetchTenantTaxonomies,
  type TenantCategory,
} from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Step({
  icon: Icon,
  done,
  title,
  text,
  to,
  action,
}: {
  icon: LucideIcon;
  done: boolean;
  title: string;
  text: string;
  to?: string;
  action?: string;
}) {
  return (
    <li className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-full ${
          done
            ? "bg-success text-on-primary"
            : "border border-line bg-page text-ink-muted"
        }`}
      >
        {done ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          <Icon aria-hidden="true" className="size-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`font-semibold ${
            done ? "text-ink-muted line-through decoration-line" : "text-ink"
          }`}
        >
          {title}
        </p>
        <p className="mt-0.5 text-sm text-ink-muted">{text}</p>
      </div>
      {!done && to && action && (
        <Link
          to={to}
          className="inline-flex shrink-0 items-center gap-1 self-center text-sm font-semibold text-link"
        >
          {action} <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      )}
    </li>
  );
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const tenant = useTenantStore((s) => s.tenant);
  const [categories, setCategories] = useState<TenantCategory[]>([]);

  useEffect(() => {
    const c = new AbortController();
    void fetchTenantTaxonomies(c.signal)
      .then((r) => {
        if (!c.signal.aborted) setCategories(r.categories);
      })
      .catch(() => {});
    return () => c.abort();
  }, []);

  if (!user || !tenant) return null;

  const done =
    1 + Number(user.isProfileSubmitted) + Number(user.isBusinessSubmitted);
  const pct = Math.round((done / 3) * 100);
  const featured = tenant.feedConfig?.featuredCategories?.length
    ? tenant.feedConfig.featuredCategories
    : categories.slice(0, 8).map((c) => c.name);
  const role = [user.designation, user.employer].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative overflow-hidden rounded-card bg-brand-gradient p-7 text-on-primary sm:p-10"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-grid-faint opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-16 size-72 rounded-full bg-on-primary/10 blur-3xl"
        />
        <div className="relative grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <p className="text-sm opacity-80">{greeting()},</p>
            <h1 className="mt-1 text-3xl sm:text-4xl">
              {user.firstName || "Member"} {user.lastName}
            </h1>
            {role && <p className="mt-2 opacity-85">{role}</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/businesses"
              className="inline-flex h-11 items-center gap-2 rounded-btn bg-surface px-6 font-semibold text-link shadow-card transition hover:-translate-y-px"
            >
              <Search aria-hidden="true" className="size-4" /> Search directory
            </Link>
            <Link
              to="/profile"
              className="inline-flex h-11 items-center gap-2 rounded-btn border border-on-primary/30 px-6 font-semibold text-on-primary transition hover:bg-on-primary/10"
            >
              <UserRound aria-hidden="true" className="size-4" /> Edit profile
            </Link>
          </div>
        </div>
      </motion.section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-8">
          <MyBusinessesSection />
        </div>

        <aside className="space-y-6">
          {done < 3 && (
            <motion.div
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-card border border-line bg-surface p-6"
            >
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg text-ink">Get set up</h2>
                <span className="text-sm font-semibold text-ink-muted">
                  {pct}%
                </span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-alt">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
              <ol className="mt-5 divide-y divide-line">
                <Step
                  icon={Phone}
                  done
                  title="Phone confirmed"
                  text={user.phone}
                />
                <Step
                  icon={UserRound}
                  done={user.isProfileSubmitted}
                  title="Complete your profile"
                  text="Name, role and company."
                  to="/profile"
                  action="Finish"
                />
                <Step
                  icon={Building2}
                  done={user.isBusinessSubmitted}
                  title="List your business"
                  text="Products, location and contacts."
                  to="/businesses/new"
                  action="Start"
                />
              </ol>
            </motion.div>
          )}

          <div className="rounded-card border border-line bg-surface p-6">
            <h2 className="text-lg text-ink">Browse by category</h2>
            <ul className="mt-4 divide-y divide-line">
              {featured.map((c) => (
                <li key={c}>
                  <Link
                    to={`/businesses?category=${encodeURIComponent(c)}`}
                    className="group flex items-center justify-between py-2.5 text-sm text-ink transition hover:text-link"
                  >
                    {c}
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-link"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-card border border-line bg-surface-alt/60 p-6">
            <h2 className="text-lg text-ink">On the way</h2>
            <ul className="mt-4 space-y-4 text-sm">
              <li className="flex gap-3">
                <ScanLine
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-link"
                />
                <span>
                  <b className="block text-ink">Card scanner</b>
                  <span className="text-ink-muted">
                    Turn visiting cards into saved contacts.
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <ShoppingBag
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-link"
                />
                <span>
                  <b className="block text-ink">Group buying</b>
                  <span className="text-ink-muted">
                    Pool orders with other members for better rates.
                  </span>
                </span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
