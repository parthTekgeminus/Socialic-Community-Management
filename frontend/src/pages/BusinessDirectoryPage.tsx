import { useEffect, useState, type FormEvent } from "react";
import { BadgeCheck, MapPin, Search, Store } from "lucide-react";
import { Alert } from "../components/ui/Alert";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Spinner } from "../components/ui/Spinner";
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

const PAGE_SIZE = 12;

export function BusinessDirectoryPage() {
  const tenant = useTenantStore((s) => s.tenant);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [categoryInput, setCategoryInput] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [appliedCategory, setAppliedCategory] = useState("");
  const [appliedCity, setAppliedCity] = useState("");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);

  const [categories, setCategories] = useState<TenantCategory[]>([]);
  const [items, setItems] = useState<BusinessDirectoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [error, setError] = useState<{
    message: string;
    needsAuth: boolean;
  } | null>(null);

  const fetchKey = `${appliedCategory}|${appliedCity}|${page}|${accessToken ?? "anon"}|${retry}`;
  const loading = completedKey !== fetchKey;

  useEffect(() => {
    const controller = new AbortController();
    void fetchTenantTaxonomies(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setCategories(res.categories);
      })
      .catch(() => {
        // Taxonomies are optional for browsing unfiltered results.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void listBusinesses({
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
  }, [accessToken, appliedCategory, appliedCity, fetchKey, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(appliedCategory || appliedCity);

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setPage(1);
    setAppliedCategory(categoryInput);
    setAppliedCity(cityInput.trim());
  };

  const handleClearFilters = () => {
    setCategoryInput("");
    setCityInput("");
    setError(null);
    setPage(1);
    setAppliedCategory("");
    setAppliedCity("");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-link">
            {tenant?.branding.name ?? "Community"} Directory
          </p>
          <h1 className="mt-2 text-3xl text-ink sm:text-4xl">
            Business directory
          </h1>
          <p className="mt-2 text-ink-muted">
            Browse verified businesses and member services in your community.
          </p>
        </div>
        <ButtonLink to="/businesses/new" size="sm" variant="outline">
          <Store aria-hidden="true" className="size-4" />
          List your business
        </ButtonLink>
      </div>

      <Card className="mt-7 p-4 sm:p-5">
        <search>
          <form
            onSubmit={handleFilterSubmit}
            className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]"
          >
            <div>
              <label
                htmlFor="directory-category"
                className="block text-sm font-semibold text-ink"
              >
                Category
              </label>
              <select
                id="directory-category"
                name="category"
                value={categoryInput}
                onChange={(event) => setCategoryInput(event.target.value)}
                className="mt-1.5 w-full rounded-field border border-line bg-surface px-3.5 py-2.5 text-base text-ink"
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat.categoryId} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="directory-city"
                className="block text-sm font-semibold text-ink"
              >
                City
              </label>
              <input
                id="directory-city"
                name="city"
                type="text"
                placeholder="e.g. Surat"
                value={cityInput}
                onChange={(event) => setCityInput(event.target.value)}
                className="mt-1.5 w-full rounded-field border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70"
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit">
                <Search aria-hidden="true" className="size-4" />
                Filter
              </Button>
              {(hasFilters || categoryInput || cityInput) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleClearFilters}
                >
                  Clear
                </Button>
              )}
            </div>
          </form>
        </search>
      </Card>

      <div className="mt-6">
        {loading ? (
          <p className="flex items-center gap-3 py-12 text-ink-muted">
            <Spinner label="Loading directory" />
            Loading business directory…
          </p>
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
                ? "Try clearing your category or city filter."
                : "Be the first member to list a business in this community."}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {hasFilters && (
                <Button variant="outline" onClick={handleClearFilters}>
                  Clear filters
                </Button>
              )}
              <ButtonLink to="/businesses/new">List your business</ButtonLink>
            </div>
          </Card>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-muted">
              Showing {items.length} of {total} listing
              {total === 1 ? "" : "s"}
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((business) => {
                const primaryAddress = business.addresses[0];
                const locationText = primaryAddress
                  ? [primaryAddress.city, primaryAddress.state]
                      .filter(Boolean)
                      .join(", ")
                  : undefined;

                return (
                  <Card
                    key={business.businessId}
                    className="flex flex-col gap-3 p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-ink">
                          {business.businessName}
                        </h2>
                        <p className="text-xs font-medium text-link">
                          {business.category}
                          {business.subCategory
                            ? ` · ${business.subCategory}`
                            : ""}
                        </p>
                      </div>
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

                    {business.tagline && (
                      <p className="text-sm text-ink-muted">
                        {business.tagline}
                      </p>
                    )}

                    <div className="mt-auto space-y-1.5 border-t border-line pt-3 text-xs text-ink-muted">
                      {locationText && (
                        <p className="flex items-center gap-1.5">
                          <MapPin aria-hidden="true" className="size-3.5" />
                          {locationText}
                        </p>
                      )}
                      <p>{business.entityType}</p>
                    </div>
                  </Card>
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
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}