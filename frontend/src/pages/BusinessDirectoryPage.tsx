import { useId, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ExternalLink,
  Layers,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { BusinessDetailDialog } from "../components/BusinessDetailDialog";
import { useBusinessesQuery } from "../hooks/useBusinessesQuery";
import { ApiRequestError, getApiErrorMessage } from "../services/apiClient";
import type { BusinessDirectoryItem } from "../services/businessApi";
import { fetchTenantTaxonomies } from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { initialsOf, safeHttpUrl } from "../utils/formatters";

const PAGE_SIZE = 12;

function DirectorySkeletonGrid() {
  return (
    <div
      aria-busy="true"
      aria-hidden="true"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="p-5">
          <div className="flex items-start gap-3">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2 pt-1">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
          <Skeleton className="mt-4 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-4/5" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-line/60 pt-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20 rounded-full" />
          </div>
        </Card>
      ))}
    </div>
  );
}

function DirectorySearchForm({
  initialQ,
  initialCity,
  hasAnyActiveFilter,
  onSubmitSearch,
  onClearAll,
}: {
  initialQ: string;
  initialCity: string;
  hasAnyActiveFilter: boolean;
  onSubmitSearch: (nextQ: string, nextCity: string) => void;
  onClearAll: () => void;
}) {
  const qInputId = useId();
  const cityInputId = useId();
  const [qInput, setQInput] = useState(initialQ);
  const [cityInput, setCityInput] = useState(initialCity);

  const showClear =
    hasAnyActiveFilter ||
    qInput.trim().length > 0 ||
    cityInput.trim().length > 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmitSearch(qInput.trim(), cityInput.trim());
  }

  return (
    <search>
      <form
        onSubmit={handleSubmit}
        className="grid items-end gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_auto]"
      >
        <div className="space-y-1.5">
          <Label htmlFor={qInputId}>Search businesses</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
            />
            <Input
              id={qInputId}
              name="q"
              type="search"
              placeholder="Name, product, speciality…"
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              className="bg-page pl-10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={cityInputId}>City</Label>
          <div className="relative">
            <MapPin
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
            />
            <Input
              id={cityInputId}
              name="city"
              type="text"
              placeholder="e.g. Surat"
              value={cityInput}
              onChange={(event) => setCityInput(event.target.value)}
              className="bg-page pl-10"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button type="submit" className="h-10 px-5">
            <Search aria-hidden="true" />
            Search
          </Button>
          {showClear && (
            <Button
              type="button"
              variant="ghost"
              className="h-10"
              onClick={onClearAll}
            >
              <X aria-hidden="true" />
              Clear
            </Button>
          )}
        </div>
      </form>
    </search>
  );
}

export function BusinessDirectoryPage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const tenant = useTenantStore((s) => s.tenant);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [resetVersion, setResetVersion] = useState(0);
  const [selectedBusiness, setSelectedBusiness] =
    useState<BusinessDirectoryItem | null>(null);

  const isAdmin =
    user?.role === "community_admin" || user?.role === "super_admin";
  const communityName = tenant?.branding.name ?? "community";

  const appliedQ = searchParams.get("q")?.trim() ?? "";
  const appliedCategory = searchParams.get("category")?.trim() ?? "";
  const appliedCity = searchParams.get("city")?.trim() ?? "";
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const taxonomiesQuery = useQuery({
    queryKey: ["taxonomies"],
    queryFn: ({ signal }) => fetchTenantTaxonomies(signal),
    staleTime: 5 * 60_000,
  });
  const categories = taxonomiesQuery.data?.categories ?? [];

  const businessesQuery = useBusinessesQuery({
    q: appliedQ || undefined,
    category: appliedCategory || undefined,
    city: appliedCity || undefined,
    page,
    limit: PAGE_SIZE,
    accessToken,
  });

  const items = businessesQuery.data?.items ?? [];
  const total = businessesQuery.data?.total ?? 0;
  const loading = businessesQuery.isPending;
  const error = businessesQuery.error
    ? {
        needsAuth:
          businessesQuery.error instanceof ApiRequestError &&
          businessesQuery.error.status === 401,
        message: getApiErrorMessage(
          businessesQuery.error,
          "Could not load the business directory.",
        ),
      }
    : null;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilterCount = [appliedQ, appliedCategory, appliedCity].filter(
    Boolean,
  ).length;
  const hasFilters = activeFilterCount > 0;

  function updateFilters(next: {
    q?: string;
    category?: string;
    city?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.category) params.set("category", next.category);
    if (next.city) params.set("city", next.city);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    setSearchParams(params);
  }

  function handleClearAll() {
    setResetVersion((v) => v + 1);
    setSearchParams({});
  }

  const liveStatusText = loading
    ? "Loading business directory"
    : error
      ? error.message
      : `Showing ${items.length} of ${total} business ${total === 1 ? "listing" : "listings"}`;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Compact Hero + Live Stats Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-card border border-line/80 bg-surface p-5 shadow-card sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-hero-glow opacity-70"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <Badge variant="soft" className="mb-2.5">
              <Building2 aria-hidden="true" />
              {communityName} directory
            </Badge>
            <h1 className="text-2xl text-ink sm:text-4xl">
              Find trusted member businesses.
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
              Browse suppliers, manufacturers, and service providers across your
              community by name, category, or city.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-field border border-line bg-page px-3.5 py-2.5 text-center">
                <p className="font-heading text-lg font-bold text-ink">
                  {loading ? "—" : total}
                </p>
                <p className="text-[11px] font-medium text-ink-muted">
                  Listings
                </p>
              </div>
              <div className="rounded-field border border-line bg-page px-3.5 py-2.5 text-center">
                <p className="font-heading text-lg font-bold text-ink">
                  {categories.length}
                </p>
                <p className="text-[11px] font-medium text-ink-muted">
                  Categories
                </p>
              </div>
              <div className="rounded-field border border-line bg-page px-3.5 py-2.5 text-center">
                <p className="font-heading text-lg font-bold text-link">
                  {activeFilterCount}
                </p>
                <p className="text-[11px] font-medium text-ink-muted">
                  Filters
                </p>
              </div>
            </div>

            {isAdmin && (
              <Link
                to="/businesses/new?mode=on-behalf"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-10 shrink-0",
                )}
              >
                <Building2 aria-hidden="true" />
                Add member business
              </Link>
            )}
          </div>
        </div>
      </motion.section>

      {/* Search & Category Filters */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <DirectorySearchForm
            key={`${appliedQ}|${appliedCity}|${resetVersion}`}
            initialQ={appliedQ}
            initialCity={appliedCity}
            hasAnyActiveFilter={hasFilters}
            onSubmitSearch={(nextQ, nextCity) =>
              updateFilters({
                q: nextQ,
                category: appliedCategory,
                city: nextCity,
                page: 1,
              })
            }
            onClearAll={handleClearAll}
          />

          {categories.length > 0 && (
            <>
              <Separator />
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-ink-muted">
                  <Layers aria-hidden="true" className="size-3.5" />
                  Category
                </span>
                <div
                  role="group"
                  aria-label="Filter by category"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <Button
                    type="button"
                    size="sm"
                    variant={!appliedCategory ? "default" : "outline"}
                    aria-pressed={!appliedCategory}
                    onClick={() =>
                      updateFilters({
                        q: appliedQ,
                        category: "",
                        city: appliedCity,
                        page: 1,
                      })
                    }
                    className="rounded-full"
                  >
                    All
                  </Button>
                  {categories.map((cat) => {
                    const selected = appliedCategory === cat.name;
                    return (
                      <Button
                        key={cat.categoryId}
                        type="button"
                        size="sm"
                        variant={selected ? "default" : "outline"}
                        aria-pressed={selected}
                        onClick={() =>
                          updateFilters({
                            q: appliedQ,
                            category: selected ? "" : cat.name,
                            city: appliedCity,
                            page: 1,
                          })
                        }
                        className="rounded-full"
                      >
                        {cat.name}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <p role="status" className="sr-only">
        {liveStatusText}
      </p>

      {/* Results Area */}
      {loading ? (
        <DirectorySkeletonGrid />
      ) : error ? (
        <Card>
          <CardContent className="space-y-4 p-6">
            <Alert variant={error.needsAuth ? "info" : "destructive"}>
              <AlertCircle aria-hidden="true" />
              <AlertTitle>
                {error.needsAuth
                  ? "Members-only directory"
                  : "Could not load businesses"}
              </AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
            <div>
              {error.needsAuth ? (
                <Link to="/sign-in" className={cn(buttonVariants())}>
                  Sign in to browse
                </Link>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => void businessesQuery.refetch()}
                >
                  Retry
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed shadow-none">
          <CardContent className="grid place-items-center p-10 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-link">
              <SlidersHorizontal aria-hidden="true" className="size-5" />
            </span>
            <h2 className="mt-4 text-xl text-ink">No businesses found</h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-muted">
              {hasFilters
                ? "Try clearing a search term, category, or city filter to broaden your results."
                : "Be the first member to list a business in this community."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {hasFilters && (
                <Button variant="outline" onClick={handleClearAll}>
                  Clear filters
                </Button>
              )}
              <Link to="/businesses/new" className={cn(buttonVariants())}>
                List your business
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
            <p>
              Showing{" "}
              <span className="font-semibold text-ink">{items.length}</span> of{" "}
              <span className="font-semibold text-ink">{total}</span> listing
              {total === 1 ? "" : "s"}
              {appliedCategory ? ` in ${appliedCategory}` : ""}
              {appliedCity ? ` · ${appliedCity}` : ""}
            </p>
            {hasFilters && (
              <Button
                variant="link"
                size="xs"
                onClick={handleClearAll}
                className="px-0"
              >
                Reset all filters
              </Button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((business, index) => {
              const primaryAddress = business.addresses[0];
              const locationText = primaryAddress
                ? [primaryAddress.city, primaryAddress.state]
                    .filter(Boolean)
                    .join(", ")
                : undefined;
              const website = safeHttpUrl(business.websiteUrl);
              const logo = safeHttpUrl(business.logoUrl);
              const primaryPhone =
                business.phones[0]?.number ?? business.ownerContact?.phone;
              const shownSpecialities = business.specialities.slice(0, 3);
              const extraSpecialities =
                business.specialities.length - shownSpecialities.length;

              return (
                <motion.div
                  key={business.businessId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: Math.min(index, 8) * 0.03,
                    duration: 0.3,
                  }}
                  className="flex"
                >
                  <Card className="group relative flex w-full flex-col overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40">
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-brand-gradient transition-transform duration-300 group-hover:scale-x-100"
                    />
                    <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-3">
                      <Avatar className="size-11 rounded-xl">
                        {logo && <AvatarImage src={logo} />}
                        <AvatarFallback>
                          {initialsOf(business.businessName, "B")}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <CardTitle className="leading-snug">
                          <button
                            type="button"
                            onClick={() => setSelectedBusiness(business)}
                            className="text-left transition-colors group-hover:text-link hover:underline"
                          >
                            {business.businessName}
                          </button>
                        </CardTitle>
                        <CardDescription className="mt-0.5 truncate text-xs">
                          {business.category}
                          {business.subCategory
                            ? ` · ${business.subCategory}`
                            : ""}
                        </CardDescription>
                      </div>
                    </CardHeader>

                    <CardContent className="flex-1 space-y-2.5 pb-4">
                      {(business.isVerified ||
                        business.claimStatus === "unclaimed") && (
                        <div className="flex flex-wrap gap-1.5">
                          {business.isVerified && (
                            <Badge variant="success">
                              <BadgeCheck aria-hidden="true" />
                              Verified
                            </Badge>
                          )}
                          {business.claimStatus === "unclaimed" && (
                            <Badge variant="soft">
                              Listed by {communityName}
                            </Badge>
                          )}
                        </div>
                      )}

                      {business.tagline && (
                        <p className="line-clamp-2 text-sm text-ink-muted">
                          {business.tagline}
                        </p>
                      )}

                      {shownSpecialities.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {shownSpecialities.map((spec) => (
                            <Badge key={spec} variant="outline">
                              {spec}
                            </Badge>
                          ))}
                          {extraSpecialities > 0 && (
                            <Badge variant="secondary">
                              +{extraSpecialities}
                            </Badge>
                          )}
                        </div>
                      )}
                    </CardContent>

                    <CardFooter className="flex items-center justify-between gap-2 border-t border-line/70 py-3 text-xs text-ink-muted">
                      <div className="min-w-0 space-y-0.5">
                        {locationText && (
                          <p className="flex items-center gap-1 truncate">
                            <MapPin
                              aria-hidden="true"
                              className="size-3.5 shrink-0 text-link"
                            />
                            <span className="truncate">{locationText}</span>
                          </p>
                        )}
                        <p className="truncate text-[11px]">
                          {business.entityType}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {primaryPhone && (
                          <a
                            href={`tel:${primaryPhone}`}
                            aria-label={`Call ${business.businessName}`}
                            title={`Call ${primaryPhone}`}
                            className={cn(
                              buttonVariants({
                                variant: "outline",
                                size: "icon-sm",
                              }),
                              "rounded-full",
                            )}
                          >
                            <Phone aria-hidden="true" />
                          </a>
                        )}
                        {website && (
                          <a
                            href={website}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Visit ${business.businessName} website`}
                            title="Visit website"
                            className={cn(
                              buttonVariants({
                                variant: "outline",
                                size: "icon-sm",
                              }),
                              "rounded-full",
                            )}
                          >
                            <ExternalLink aria-hidden="true" />
                          </a>
                        )}
                        <Button
                          variant="soft"
                          size="sm"
                          onClick={() => setSelectedBusiness(business)}
                          aria-label={`Details for ${business.businessName}`}
                          className="rounded-full"
                        >
                          Details
                          <ArrowUpRight aria-hidden="true" />
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Directory pagination"
              className="flex items-center justify-between rounded-card border border-line bg-surface px-5 py-3 text-sm shadow-card"
            >
              <span className="text-ink-muted">
                Page <strong className="text-ink">{page}</strong> of{" "}
                <strong className="text-ink">{totalPages}</strong>
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() =>
                    updateFilters({
                      q: appliedQ,
                      category: appliedCategory,
                      city: appliedCity,
                      page: Math.max(1, page - 1),
                    })
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() =>
                    updateFilters({
                      q: appliedQ,
                      category: appliedCategory,
                      city: appliedCity,
                      page: Math.min(totalPages, page + 1),
                    })
                  }
                >
                  Next
                </Button>
              </div>
            </nav>
          )}
        </div>
      )}

      <BusinessDetailDialog
        business={selectedBusiness}
        onClose={() => setSelectedBusiness(null)}
        onBusinessClaimed={(updated) => {
          setSelectedBusiness(updated);
          void queryClient.invalidateQueries({ queryKey: ["businesses"] });
        }}
      />
    </div>
  );
}
