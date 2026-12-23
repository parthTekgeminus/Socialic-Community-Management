import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookUser,
  Building2,
  Check,
  CheckCircle2,
  Phone,
  Plus,
  ScanLine,
  Search,
  ShoppingBag,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { MyBusinessesSection } from "../components/MyBusinessesSection";
import { useBusinessesQuery } from "../hooks/useBusinessesQuery";
import { useContactsQuery } from "../hooks/useContactsQuery";
import { fetchTenantTaxonomies } from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { initialsOf } from "../utils/formatters";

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
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full",
          done
            ? "bg-success text-on-primary"
            : "border border-line bg-page text-ink-muted",
        )}
      >
        {done ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          <Icon aria-hidden="true" className="size-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm font-semibold",
            done ? "text-ink-muted line-through decoration-line" : "text-ink",
          )}
        >
          {title}
        </p>
        <p className="truncate text-xs text-ink-muted">{text}</p>
      </div>
      {!done && to && action && (
        <Link
          to={to}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-link hover:underline"
        >
          {action} <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
      )}
    </li>
  );
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const tenant = useTenantStore((s) => s.tenant);

  const taxonomiesQuery = useQuery({
    queryKey: ["taxonomies"],
    queryFn: ({ signal }) => fetchTenantTaxonomies(signal),
    staleTime: 5 * 60_000,
  });

  const myBusinessesQuery = useBusinessesQuery({
    mine: true,
    limit: 20,
    accessToken,
  });

  const contactsQuery = useContactsQuery({
    accessToken,
    limit: 1,
  });

  if (!user || !tenant) return null;

  const isAdmin =
    user.role === "community_admin" || user.role === "super_admin";
  const done =
    1 + Number(user.isProfileSubmitted) + Number(user.isBusinessSubmitted);
  const pct = Math.round((done / 3) * 100);
  const categories = taxonomiesQuery.data?.categories ?? [];
  const featured = tenant.feedConfig?.featuredCategories?.length
    ? tenant.feedConfig.featuredCategories
    : categories.slice(0, 8).map((c) => c.name);
  const roleLabel = [user.designation, user.employer].filter(Boolean).join(", ");
  const myBusinessCount = myBusinessesQuery.data?.total ?? 0;
  const contactsCount = contactsQuery.data?.total ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Compact Welcome Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-card bg-brand-gradient p-6 text-on-primary shadow-card sm:p-7"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-grid-faint opacity-25"
        />
        <div
          aria-hidden="true"
          className="absolute -top-20 -right-12 size-64 rounded-full bg-on-primary/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="size-14 rounded-2xl border-2 border-on-primary/30 bg-on-primary/15">
              <AvatarFallback className="bg-none text-lg text-on-primary">
                {initialsOf(`${user.firstName} ${user.lastName}`, "M")}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-xs font-medium opacity-85">{greeting()},</p>
              <h1 className="truncate text-2xl sm:text-3xl">
                {user.firstName || "Member"} {user.lastName}
              </h1>
              {roleLabel && (
                <p className="mt-0.5 truncate text-sm opacity-85">
                  {roleLabel}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/businesses"
              className="inline-flex h-10 items-center gap-2 rounded-btn bg-surface px-4 text-sm font-semibold text-link shadow-card transition hover:-translate-y-px"
            >
              <Search aria-hidden="true" className="size-4" /> Directory
            </Link>
            <Link
              to="/contacts"
              className="inline-flex h-10 items-center gap-2 rounded-btn border border-on-primary/30 px-4 text-sm font-semibold text-on-primary transition hover:bg-on-primary/10"
            >
              <BookUser aria-hidden="true" className="size-4" /> Phonebook
            </Link>
            <Link
              to="/profile"
              className="inline-flex h-10 items-center gap-2 rounded-btn border border-on-primary/30 px-4 text-sm font-semibold text-on-primary transition hover:bg-on-primary/10"
            >
              <UserRound aria-hidden="true" className="size-4" /> Profile
            </Link>
          </div>
        </div>
      </motion.section>

      {/* 4-Column KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
              <Building2 aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-heading text-xl font-bold text-ink">
                {myBusinessesQuery.isPending ? "—" : myBusinessCount}
              </p>
              <p className="text-xs text-ink-muted">Your listings</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-info-soft text-info">
              <BookUser aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-heading text-xl font-bold text-ink">
                {contactsQuery.isPending ? "—" : contactsCount}
              </p>
              <p className="text-xs text-ink-muted">Saved contacts</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
              <CheckCircle2 aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-heading text-base font-bold text-ink">
                {user.isProfileSubmitted ? "Complete" : "Needs details"}
              </p>
              <p className="text-xs text-ink-muted">Profile status</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-muted">
                Setup progress
              </span>
              <span className="font-heading text-sm font-bold text-link">
                {pct}%
              </span>
            </div>
            <Progress value={pct} label="Setup progress" />
          </CardContent>
        </Card>
      </div>

      {/* Main Balanced 12-Col Bento Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 lg:col-span-8">
          <MyBusinessesSection />

          {/* Quick Actions Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Quick actions</CardTitle>
              <CardDescription className="text-xs">
                Jump straight to your most common tasks.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <Link
                to="/businesses/new"
                className="group flex items-start gap-3 rounded-field border border-line bg-page p-3.5 transition hover:border-primary/40 hover:bg-primary-soft/40"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
                  <Plus aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink group-hover:text-link">
                    Add business
                  </p>
                  <p className="text-xs text-ink-muted">Create a listing</p>
                </div>
              </Link>

              <Link
                to="/contacts"
                className="group flex items-start gap-3 rounded-field border border-line bg-page p-3.5 transition hover:border-primary/40 hover:bg-primary-soft/40"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-info-soft text-info">
                  <BookUser aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink group-hover:text-link">
                    Open phonebook
                  </p>
                  <p className="text-xs text-ink-muted">Import .vcf or .csv</p>
                </div>
              </Link>

              <Link
                to={isAdmin ? "/businesses/new?mode=on-behalf" : "/businesses"}
                className="group flex items-start gap-3 rounded-field border border-line bg-page p-3.5 transition hover:border-primary/40 hover:bg-primary-soft/40"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
                  <Search aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink group-hover:text-link">
                    {isAdmin ? "List for member" : "Search directory"}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {isAdmin ? "Add unclaimed listing" : "Find trusted suppliers"}
                  </p>
                </div>
              </Link>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5 lg:col-span-4">
          {done < 3 && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Get set up</CardTitle>
                  <Badge variant="soft">{pct}%</Badge>
                </div>
                <Progress value={pct} label="Onboarding progress" className="mt-2" />
              </CardHeader>
              <CardContent>
                <ol className="divide-y divide-line">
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
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Browse by category</CardTitle>
              <CardDescription className="text-xs">
                Filter directory listings in one click.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {featured.map((c) => (
                <Link
                  key={c}
                  to={`/businesses?category=${encodeURIComponent(c)}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "xs" }),
                    "rounded-full bg-page",
                  )}
                >
                  {c}
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-surface-alt/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Sparkles aria-hidden="true" className="size-4 text-link" />
                Coming next
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-link shadow-xs">
                  <ScanLine aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-ink">Card scanner</p>
                  <p className="text-xs text-ink-muted">
                    Turn visiting cards into saved contacts.
                  </p>
                </div>
              </div>
              <Separator />
              <div className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-link shadow-xs">
                  <ShoppingBag aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-ink">Group buying</p>
                  <p className="text-xs text-ink-muted">
                    Pool orders with members for better rates.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
