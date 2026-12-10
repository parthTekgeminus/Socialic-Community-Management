import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Phone,
  Plus,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { BusinessDetailDialog } from "../components/BusinessDetailDialog";
import { Alert } from "../components/ui/Alert";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { getApiErrorMessage } from "../services/apiClient";
import {
  listBusinesses,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import {
  fetchTenantTaxonomies,
  type TenantCategory,
  type TenantChapter,
} from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { initialsOf, safeHttpUrl } from "../utils/formatters";

function SetupStepCard({
  stepNumber,
  icon: Icon,
  done,
  title,
  description,
  to,
  state,
  action,
}: {
  stepNumber: number;
  icon: LucideIcon;
  done: boolean;
  title: string;
  description: string;
  to?: string;
  state?: unknown;
  action?: string;
}) {
  return (
    <li
      className={
        "flex flex-col rounded-field border p-4 transition " +
        (done
          ? "border-line/70 bg-page/70"
          : "border-primary/35 bg-page shadow-xs")
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-ink-muted">
          <span className="grid size-6 place-items-center rounded-full bg-primary-soft text-link">
            <Icon aria-hidden="true" className="size-3.5" />
          </span>
          Step {stepNumber}
        </span>
        {done ? (
          <Badge tone="success">
            <CheckCircle2 aria-hidden="true" className="mr-1 size-3" />
            Done
          </Badge>
        ) : (
          <Badge tone="primary">Next up</Badge>
        )}
      </div>

      <p className="mt-3 font-heading text-base font-bold text-ink">{title}</p>
      <p className="mt-1 flex-1 text-sm text-ink-muted">{description}</p>

      {to && action && (
        <div className="mt-4">
          <ButtonLink
            to={to}
            state={state}
            variant={done ? "ghost" : "outline"}
            size="sm"
          >
            {action}
            <ArrowRight aria-hidden="true" className="size-4" />
          </ButtonLink>
        </div>
      )}
    </li>
  );
}

function MyBusinessesSkeleton() {
  return (
    <div aria-busy="true" aria-hidden="true" className="space-y-3">
      {Array.from({ length: 2 }, (_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-3.5 rounded-field border border-line/70 bg-page p-4 motion-reduce:animate-none"
        >
          <span className="size-11 shrink-0 rounded-xl bg-surface-alt" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/5 rounded-full bg-surface-alt" />
            <div className="h-3 w-3/5 rounded-full bg-surface-alt" />
          </div>
          <div className="h-8 w-20 rounded-full bg-surface-alt" />
        </div>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const tenant = useTenantStore((s) => s.tenant);

  const [retry, setRetry] = useState(0);
  const [myBusinesses, setMyBusinesses] = useState<BusinessDirectoryItem[]>([]);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chapters, setChapters] = useState<TenantChapter[]>([]);
  const [taxonomyCategories, setTaxonomyCategories] = useState<
    TenantCategory[]
  >([]);
  const [selectedBusiness, setSelectedBusiness] =
    useState<BusinessDirectoryItem | null>(null);

  const fetchKey =
    user && accessToken ? `${user.uid}|${accessToken}|${retry}` : null;
  const loadingMine = Boolean(fetchKey) && completedKey !== fetchKey;

  useEffect(() => {
    if (!fetchKey || !accessToken) return;
    const controller = new AbortController();

    void listBusinesses({
      mine: true,
      limit: 20,
      accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setMyBusinesses(res.items);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          getApiErrorMessage(err, "Could not load your business listings."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setCompletedKey(fetchKey);
      });

    return () => controller.abort();
  }, [accessToken, fetchKey]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchTenantTaxonomies(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setChapters(res.chapters);
        setTaxonomyCategories(res.categories);
      })
      .catch(() => {
        // Optional enrichment; featuredCategories fallback still renders.
      });
    return () => controller.abort();
  }, []);

  if (!user || !tenant) return null;

  const { dependencies: deps, feedConfig } = tenant;
  const setupStepsDone =
    1 + (user.isProfileSubmitted ? 1 : 0) + (user.isBusinessSubmitted ? 1 : 0);
  const setupComplete = user.isProfileSubmitted && user.isBusinessSubmitted;

  const fullName = [user.firstName, user.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const roleSubtitle = [user.designation, user.employer]
    .filter(Boolean)
    .join(" · ");

  const matchedChapter = user.chapterId
    ? chapters.find((ch) => ch.chapterId === user.chapterId)
    : undefined;

  const quickCategories =
    feedConfig?.featuredCategories && feedConfig.featuredCategories.length > 0
      ? feedConfig.featuredCategories
      : taxonomyCategories.slice(0, 6).map((c) => c.name);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Member Command Header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-link">
              {tenant.branding.name} workspace
            </p>
            <h1 className="mt-1.5 text-3xl text-ink sm:text-4xl">
              {user.isProfileSubmitted
                ? `Hello, ${user.firstName || fullName}`
                : `Welcome to ${tenant.branding.name}`}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-ink-muted sm:text-base">
              {roleSubtitle
                ? `${roleSubtitle} — manage your member identity, track listings, and explore trusted businesses.`
                : "Build your member profile and showcase your business to trusted members nearby."}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1 text-xs font-medium text-ink-muted">
                <ShieldCheck
                  aria-hidden="true"
                  className="size-3.5 text-success"
                />
                {user.phone}
              </span>

              {deps.hasChapters && matchedChapter && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1 text-xs font-medium text-ink-muted">
                  <Layers aria-hidden="true" className="size-3.5 text-link" />
                  {deps.chapterLabel ?? "Chapter"}: {matchedChapter.chapterName}
                </span>
              )}

              {setupComplete && (
                <Badge tone="success">
                  <CheckCircle2 aria-hidden="true" className="mr-1 size-3" />
                  Member active
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ButtonLink to="/businesses/new" size="md">
              <Plus aria-hidden="true" className="size-4" />
              List a business
            </ButtonLink>
            <ButtonLink to="/businesses" variant="outline" size="md">
              <Store aria-hidden="true" className="size-4" />
              Directory
            </ButtonLink>
            <ButtonLink to="/profile" variant="ghost" size="md">
              <UserRound aria-hidden="true" className="size-4" />
              Edit profile
            </ButtonLink>
          </div>
        </div>
      </Card>

      {/* Onboarding Checklist (shown only until setup finishes) */}
      {!setupComplete && (
        <Card className="mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl text-ink">Finish your setup</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Complete these quick steps so community members can discover and
                contact you.
              </p>
            </div>
            <Badge tone="primary">{setupStepsDone} of 3 complete</Badge>
          </div>

          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            <SetupStepCard
              stepNumber={1}
              icon={Phone}
              done
              title="Verify your phone"
              description={`Signed in via WhatsApp as ${user.phone}.`}
            />
            <SetupStepCard
              stepNumber={2}
              icon={UserRound}
              done={user.isProfileSubmitted}
              title="Complete your profile"
              description={
                user.isProfileSubmitted
                  ? "Your member details are visible to the network."
                  : "Add your name, role, and community details."
              }
              to="/profile"
              action={
                user.isProfileSubmitted ? "Edit profile" : "Complete profile"
              }
            />
            <SetupStepCard
              stepNumber={3}
              icon={Building2}
              done={user.isBusinessSubmitted}
              title="List your business"
              description={
                user.isProfileSubmitted
                  ? "Publish your products, location, and contact details."
                  : "Finish your member profile first, then add a listing."
              }
              to={user.isProfileSubmitted ? "/businesses/new" : "/profile"}
              state={
                user.isProfileSubmitted
                  ? undefined
                  : { from: "/businesses/new" }
              }
              action={
                user.isProfileSubmitted
                  ? "List a business"
                  : "Finish profile first"
              }
            />
          </ol>
        </Card>
      )}

      {/* Main Workspace Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        {/* Left: User's Submitted Businesses */}
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl text-ink">Your businesses</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Listings you manage inside {tenant.branding.name}.
              </p>
            </div>
            <ButtonLink to="/businesses/new" variant="outline" size="sm">
              <Plus aria-hidden="true" className="size-4" />
              Add listing
            </ButtonLink>
          </div>

          <div className="mt-5">
            {loadingMine ? (
              <MyBusinessesSkeleton />
            ) : loadError ? (
              <div className="space-y-3">
                <Alert tone="error" title="Could not load your listings">
                  {loadError}
                </Alert>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLoadError(null);
                    setRetry((r) => r + 1);
                  }}
                >
                  Retry
                </Button>
              </div>
            ) : myBusinesses.length === 0 ? (
              <div className="rounded-field border border-dashed border-line bg-page/70 p-6 text-center">
                <span className="mx-auto grid size-11 place-items-center rounded-xl bg-primary-soft text-link">
                  <Building2 aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-3 text-base font-bold text-ink">
                  No business listings yet
                </h3>
                <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">
                  Put your company in front of verified buyers and partners
                  across the directory.
                </p>
                <div className="mt-4">
                  <ButtonLink
                    to={user.isProfileSubmitted ? "/businesses/new" : "/profile"}
                    state={
                      user.isProfileSubmitted
                        ? undefined
                        : { from: "/businesses/new" }
                    }
                    size="sm"
                  >
                    {user.isProfileSubmitted
                      ? "List your first business"
                      : "Complete profile to list"}
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <ul className="space-y-3">
                {myBusinesses.map((business) => {
                  const primaryAddress = business.addresses[0];
                  const cityLabel = primaryAddress
                    ? [primaryAddress.city, primaryAddress.state]
                        .filter(Boolean)
                        .join(", ")
                    : undefined;
                  const logo = safeHttpUrl(business.logoUrl);

                  return (
                    <li
                      key={business.businessId}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-field border border-line/80 bg-page p-4 transition hover:border-primary/40"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        {logo ? (
                          <img
                            src={logo}
                            alt=""
                            className="size-11 shrink-0 rounded-xl border border-line object-cover"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft font-heading text-sm font-bold text-link"
                          >
                            {initialsOf(business.businessName, "B")}
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate font-heading text-base font-bold text-ink">
                              {business.businessName}
                            </h3>
                            {business.publicationStatus === "pending_review" ? (
                              <Badge tone="primary">
                                <Clock
                                  aria-hidden="true"
                                  className="mr-1 size-3"
                                />
                                Pending review
                              </Badge>
                            ) : (
                              <Badge tone="success">Published</Badge>
                            )}
                            {business.isVerified && (
                              <Badge tone="success">
                                <BadgeCheck
                                  aria-hidden="true"
                                  className="mr-1 size-3"
                                />
                                Verified
                              </Badge>
                            )}
                          </div>

                          <p className="mt-0.5 text-xs font-medium text-link">
                            {business.category}
                            {business.subCategory
                              ? ` · ${business.subCategory}`
                              : ""}
                          </p>

                          {cityLabel && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                              <MapPin aria-hidden="true" className="size-3" />
                              <span>{cityLabel}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedBusiness(business)}
                        aria-label={`Details for ${business.businessName}`}
                        className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink transition hover:border-primary/50 hover:bg-primary-soft hover:text-link"
                      >
                        Details
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3.5"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        {/* Right: Quick Categories & Community Toolkit */}
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl text-ink">Explore categories</h2>
              <Link
                to="/businesses"
                className="inline-flex min-h-7 items-center gap-1 text-xs font-semibold text-link hover:underline"
              >
                Directory
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Jump straight into verified listings by industry.
            </p>

            {quickCategories.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {quickCategories.map((category) => (
                  <li key={category}>
                    <Link
                      to={`/businesses?category=${encodeURIComponent(category)}`}
                      className="inline-flex min-h-8 items-center rounded-full border border-line bg-page px-3.5 py-1 text-xs font-semibold text-ink transition hover:border-primary/50 hover:bg-primary-soft hover:text-link"
                    >
                      {category}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <ButtonLink to="/businesses" variant="outline" size="sm">
                  Directory
                </ButtonLink>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Sparkles aria-hidden="true" className="size-5 text-link" />
              <h2 className="text-xl text-ink">Community tools</h2>
            </div>

            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start justify-between gap-3 rounded-field border border-line/70 bg-page p-3.5">
                <div className="flex items-start gap-2.5">
                  <Store
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-link"
                  />
                  <div>
                    <p className="font-semibold text-ink">Business Directory</p>
                    <p className="text-xs text-ink-muted">
                      {deps.publicDirectory
                        ? "Publicly discoverable with verified member badges."
                        : "Members-only verified business directory."}
                    </p>
                  </div>
                </div>
                <Badge tone="success">Active</Badge>
              </li>

              {deps.bizscanEnabled && (
                <li className="flex items-start justify-between gap-3 rounded-field border border-line/70 bg-page p-3.5">
                  <div className="flex items-start gap-2.5">
                    <ScanLine
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-ink-muted"
                    />
                    <div>
                      <p className="font-semibold text-ink">
                        Visiting-Card Scanner
                      </p>
                      <p className="text-xs text-ink-muted">
                        Scan and organize private trade contacts.
                      </p>
                    </div>
                  </div>
                  <Badge>Soon</Badge>
                </li>
              )}

              <li className="flex items-start justify-between gap-3 rounded-field border border-line/70 bg-page p-3.5">
                <div className="flex items-start gap-2.5">
                  <Users
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-ink-muted"
                  />
                  <div>
                    <p className="font-semibold text-ink">Group Buys</p>
                    <p className="text-xs text-ink-muted">
                      Pool bulk orders with fellow community members.
                    </p>
                  </div>
                </div>
                <Badge>Soon</Badge>
              </li>
            </ul>
          </Card>
        </div>
      </div>

      <BusinessDetailDialog
        business={selectedBusiness}
        onClose={() => setSelectedBusiness(null)}
      />
    </div>
  );
}
