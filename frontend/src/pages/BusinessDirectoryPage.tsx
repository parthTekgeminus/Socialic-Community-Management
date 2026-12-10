import { useEffect, useId, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import {
  ArrowUpRight,
  BadgeCheck,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  Store,
  X,
} from "lucide-react";
import { BusinessDetailDialog } from "../components/BusinessDetailDialog";
import { Alert } from "../components/ui/Alert";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ApiRequestError, getApiErrorMessage } from "../services/apiClient";
import {
  listBusinesses,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import {
  fetchTenantTaxonomies,
  type TenantCategory,
} from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";
import { initialsOf, safeHttpUrl } from "../utils/formatters";

const PAGE_SIZE = 12;

function DirectorySkeletonGrid() {
  return (
    <div
      aria-busy="true"
      aria-hidden="true"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <article
          key={index}
          className="flex animate-pulse flex-col rounded-card border border-line/70 bg-surface p-5 shadow-card motion-reduce:animate-none"
        >
          <div className="flex items-start gap-3">
            <span className="size-11 shrink-0 rounded-xl bg-surface-alt" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-4 w-3/4 rounded-full bg-surface-alt" />
              <div className="h-3 w-1/2 rounded-full bg-surface-alt" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-3 w-full rounded-full bg-surface-alt" />
            <div className="h-3 w-4/5 rounded-full bg-surface-alt" />
          </div>
          <div className="mt-4 flex gap-2">
            <span className="h-6 w-20 rounded-full bg-surface-alt" />
            <span className="h-6 w-16 rounded-full bg-surface-alt" />
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-line/60 pt-3.5">
            <div className="h-3 w-24 rounded-full bg-surface-alt" />
            <div className="h-7 w-20 rounded-full bg-surface-alt" />
          </div>
        </article>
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
    hasAnyActiveFilter || qInput.trim().length > 0 || cityInput.trim().length > 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmitSearch(qInput.trim(), cityInput.trim());
  }

  return (
    <search>
      <form
        onSubmit={handleSubmit}
        className="grid items-end gap-3 md:grid-cols-[1.4fr_0.9fr_auto]"
      >
        <div>
          <label
            htmlFor={qInputId}
            className="block text-sm font-semibold text-ink"
          >
            Search businesses
          </label>
          <div className="relative mt-1.5">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              id={qInputId}
              name="q"
              type="search"
              placeholder="Name, product, speciality…"
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              className="w-full rounded-field border border-line bg-page py-2.5 pr-3.5 pl-10 text-base text-ink placeholder:text-ink-muted/70"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={cityInputId}
            className="block text-sm font-semibold text-ink"
          >
            City
          </label>
          <div className="relative mt-1.5">
            <MapPin
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              id={cityInputId}
              name="city"
              type="text"
              placeholder="e.g. Surat"
              value={cityInput}
              onChange={(event) => setCityInput(event.target.value)}
              className="w-full rounded-field border border-line bg-page py-2.5 pr-3.5 pl-10 text-base text-ink placeholder:text-ink-muted/70"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button type="submit">
            <Search aria-hidden="true" className="size-4" />
            Search
          </Button>
          {showClear && (
            <Button type="button" variant="ghost" onClick={onClearAll}>
              <X aria-hidden="true" className="size-4" />
              Clear
            </Button>
          )}
        </div>
      </form>
    </search>
  );
}

export function BusinessDirectoryPage() {
  const tenant = useTenantStore((s) => s.tenant);
  const accessToken = useAuthStore((s) => s.accessToken);
  const [searchParams, setSearchParams] = useSearchParams();

  const [resetVersion, setResetVersion] = useState(0);
  const [retry, setRetry] = useState(0);
  const [selectedBusiness, setSelectedBusiness] =
    useState<BusinessDirectoryItem | null>(null);

  const [categories, setCategories] = useState<TenantCategory[]>([]);
  const [items, setItems] = useState<BusinessDirectoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [error, setError] = useState<{
    message: string;
    needsAuth: boolean;
  } | null>(null);

  const appliedQ = searchParams.get("q")?.trim() ?? "";
  const appliedCategory = searchParams.get("category")?.trim() ?? "";
  const appliedCity = searchParams.get("city")?.trim() ?? "";
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const fetchKey = `${appliedQ}|${appliedCategory}|${appliedCity}|${page}|${accessToken ?? "anon"}|${retry}`;
  const loading = completedKey !== fetchKey;

  useEffect(() => {
    const controller = new AbortController();
    void fetchTenantTaxonomies(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setCategories(res.categories);
      })
      .catch(() => {
        // Taxonomies are optional; unfiltered results still render cleanly.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void listBusinesses({
      q: appliedQ || undefined,
      category: appliedCategory || undefined,
      city: appliedCity || undefined,
      page,
      limit: PAGE_SIZE,
      accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return;
        const needsAuth =
          loadError instanceof ApiRequestError && loadError.status === 401;
        setError({
          needsAuth,
          message: getApiErrorMessage(
            loadError,
            "Could not load the business directory.",
          ),
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setCompletedKey(fetchKey);
      });

    return () => controller.abort();
  }, [accessToken, appliedCategory, appliedCity, appliedQ, fetchKey, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(appliedQ || appliedCategory || appliedCity);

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
    setError(null);
    setSearchParams(params);
  }

  function handleClearAll() {
    setError(null);
    setResetVersion((v) => v + 1);
    setSearchParams({});
  }

  const liveStatusText = loading
    ? "Loading business directory"
    : error
      ? error.message
      : `Showing ${items.length} of ${total} business ${total === 1 ? "listing" : "listings"}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-link">
            {tenant?.branding.name ?? "Socialic"} Directory
          </p>
          <h1 className="mt-2 text-3xl text-ink sm:text-4xl">
            Business directory
          </h1>
          <p className="mt-2 text-ink-muted">
            Discover verified suppliers, service providers, and community-owned
            businesses.
          </p>
        </div>

        <ButtonLink to="/businesses/new" size="md">
          <Store aria-hidden="true" className="size-4" />
          List your business
        </ButtonLink>
      </div>

      <Card className="mt-7 p-4 sm:p-5">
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
          <div className="mt-4 border-t border-line/70 pt-4">
            <div
              role="group"
              aria-label="Filter by category"
              className="flex flex-wrap items-center gap-2"
            >
              <button
                type="button"
                aria-pressed={!appliedCategory}
                onClick={() =>
                  updateFilters({
                    q: appliedQ,
                    category: "",
                    city: appliedCity,
                    page: 1,
                  })
                }
                className={
                  "inline-flex min-h-8 items-center rounded-full border px-3.5 py-1 text-xs font-semibold transition " +
                  (!appliedCategory
                    ? "border-primary bg-primary text-on-primary"
                    : "border-line bg-page text-ink-muted hover:border-primary/40 hover:bg-surface-alt hover:text-ink")
                }
              >
                All categories
              </button>

              {categories.map((cat) => {
                const selected = appliedCategory === cat.name;
                return (
                  <button
                    key={cat.categoryId}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      updateFilters({
                        q: appliedQ,
                        category: selected ? "" : cat.name,
                        city: appliedCity,
                        page: 1,
                      })
                    }
                    className={
                      "inline-flex min-h-8 items-center rounded-full border px-3.5 py-1 text-xs font-semibold transition " +
                      (selected
                        ? "border-primary bg-primary text-on-primary"
                        : "border-line bg-page text-ink-muted hover:border-primary/40 hover:bg-surface-alt hover:text-ink")
                    }
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      <p role="status" className="sr-only">
        {liveStatusText}
      </p>

      <div className="mt-6">
        {loading ? (
          <DirectorySkeletonGrid />
        ) : error ? (
          <Card className="p-6">
            <Alert
              tone={error.needsAuth ? "info" : "error"}
              title={
                error.needsAuth
                  ? "Members-only directory"
                  : "Could not load businesses"
              }
            >
              {error.message}
            </Alert>
            <div className="mt-4 flex gap-3">
              {error.needsAuth ? (
                <ButtonLink to="/sign-in">Sign in to browse</ButtonLink>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setRetry((value) => value + 1);
                  }}
                >
                  Retry
                </Button>
              )}
            </div>
          </Card>
        ) : items.length === 0 ? (
          <Card className="p-8 text-center">
            <h2 className="text-xl text-ink">No businesses found</h2>
            <p className="mt-2 text-sm text-ink-muted">
              {hasFilters
                ? "Try clearing a search term, category, or city filter."
                : "Be the first member to list a business in this community."}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {hasFilters && (
                <Button variant="outline" onClick={handleClearAll}>
                  Clear filters
                </Button>
              )}
              <ButtonLink to="/businesses/new">List your business</ButtonLink>
            </div>
          </Card>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
              <p>
                Showing{" "}
                <span className="font-semibold text-ink">{items.length}</span> of{" "}
                <span className="font-semibold text-ink">{total}</span> listing
                {total === 1 ? "" : "s"}
                {appliedCategory ? ` in ${appliedCategory}` : ""}
                {appliedCity ? ` · ${appliedCity}` : ""}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex min-h-6 items-center text-xs font-semibold text-link hover:underline"
                >
                  Reset all filters
                </button>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((business) => {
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
                  <article
                    key={business.businessId}
                    className="group flex flex-col rounded-card border border-line/80 bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 motion-reduce:hover:translate-y-0"
                  >
                    <header className="flex items-start gap-3">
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
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-lg font-semibold leading-snug text-ink">
                            <button
                              type="button"
                              onClick={() => setSelectedBusiness(business)}
                              className="text-left transition-colors group-hover:text-link hover:underline"
                            >
                              {business.businessName}
                            </button>
                          </h2>
                          {business.isVerified && (
                            <Badge tone="success">
                              <BadgeCheck
                                aria-hidden="true"
                                className="mr-1 size-3.5"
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
                      </div>
                    </header>

                    <div className="mt-3.5 space-y-3">
                      {business.tagline && (
                        <p className="line-clamp-2 text-sm text-ink-muted">
                          {business.tagline}
                        </p>
                      )}

                      {shownSpecialities.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5">
                          {shownSpecialities.map((spec) => (
                            <li
                              key={spec}
                              className="rounded-full border border-line/80 bg-page px-2.5 py-0.5 text-xs font-medium text-ink-muted"
                            >
                              {spec}
                            </li>
                          ))}
                          {extraSpecialities > 0 && (
                            <li className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                              +{extraSpecialities}
                            </li>
                          )}
                        </ul>
                      )}
                    </div>

                    <footer className="mt-auto pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3.5 text-xs text-ink-muted">
                        <div className="min-w-0 space-y-0.5">
                          {locationText && (
                            <p className="flex items-center gap-1.5 truncate">
                              <MapPin
                                aria-hidden="true"
                                className="size-3.5 shrink-0 text-link"
                              />
                              <span className="truncate">{locationText}</span>
                            </p>
                          )}
                          <p className="truncate">{business.entityType}</p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {primaryPhone && (
                            <a
                              href={`tel:${primaryPhone}`}
                              aria-label={`Call ${business.businessName}`}
                              title={`Call ${primaryPhone}`}
                              className="grid size-8 place-items-center rounded-full border border-line bg-page text-ink-muted transition hover:border-primary/40 hover:bg-primary-soft hover:text-link"
                            >
                              <Phone aria-hidden="true" className="size-3.5" />
                            </a>
                          )}
                          {website && (
                            <a
                              href={website}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Visit ${business.businessName} website`}
                              title="Visit website"
                              className="grid size-8 place-items-center rounded-full border border-line bg-page text-ink-muted transition hover:border-primary/40 hover:bg-primary-soft hover:text-link"
                            >
                              <ExternalLink
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedBusiness(business)}
                            aria-label={`Details for ${business.businessName}`}
                            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line bg-page px-3 py-1 font-semibold text-ink transition hover:border-primary/50 hover:bg-primary-soft hover:text-link"
                          >
                            Details
                            <ArrowUpRight
                              aria-hidden="true"
                              className="size-3.5"
                            />
                          </button>
                        </div>
                      </div>
                    </footer>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Directory pagination"
                className="mt-8 flex items-center justify-between border-t border-line pt-5 text-sm"
              >
                <span className="text-ink-muted">
                  Page {page} of {totalPages}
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
          </>
        )}
      </div>

      <BusinessDetailDialog
        business={selectedBusiness}
        onClose={() => setSelectedBusiness(null)}
      />
    </div>
  );
}