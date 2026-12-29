import { useState, type SubmitEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Building2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { BusinessDetailDialog } from "../components/BusinessDetailDialog";
import { getApiErrorMessage } from "../services/apiClient";
import {
  getBusinessById,
  listBusinesses,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { runAiSearch } from "../services/searchApi";
import { fetchTenantTaxonomies } from "../services/taxonomiesApi";
import { useAuthStore } from "../stores/useAuthStore";
import { useTenantStore } from "../stores/useTenantStore";

function IdleSearchBar({
  communityName,
  categories,
  isAdmin,
  totalCount,
  countLoading,
  onSearch,
}: {
  communityName: string;
  categories: { categoryId: number; name: string }[];
  isAdmin: boolean;
  totalCount: number;
  countLoading: boolean;
  onSearch: (next: { q?: string; category?: string }) => void;
}) {
  const [draft, setDraft] = useState("");

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSearch({ q: trimmed });
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-2xl flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
      <h1 className="font-heading text-4xl font-bold tracking-tight text-ink sm:text-5xl">
        {communityName}
      </h1>
      <p className="mt-2.5 text-sm text-ink-muted sm:text-base">
        Search verified community businesses in plain words.
      </p>

      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label={`Search ${communityName}`}
        className="mt-8 w-full space-y-4"
      >
        <div className="flex items-center gap-2 rounded-full border border-input bg-surface px-4 shadow-xs transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
          <Search
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-muted"
          />
          <Input
            aria-label="Search businesses"
            placeholder="Ask e.g. eco-friendly shipping boxes in Pune"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-12 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
          />
          {draft && (
            <button
              type="button"
              onClick={() => setDraft("")}
              aria-label="Clear search text"
              className="rounded-full p-1 text-ink-muted hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button type="submit" size="lg" disabled={!draft.trim()}>
            <Sparkles aria-hidden="true" />
            Search
          </Button>
          <Link
            to="/businesses/new"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            <Plus aria-hidden="true" />
            List your business
          </Link>
          {isAdmin && (
            <Link
              to="/businesses/new?mode=on-behalf"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              <Building2 aria-hidden="true" />
              Add member business
            </Link>
          )}
        </div>
      </form>

      {categories.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
          {categories.slice(0, 8).map((cat) => (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() => onSearch({ q: draft, category: cat.name })}
              className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted transition hover:border-primary/50 hover:text-ink"
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      <p className="mt-8 text-xs text-ink-muted">
        {countLoading
          ? "Loading index…"
          : `${totalCount} published ${totalCount === 1 ? "business" : "businesses"} indexed`}
      </p>
    </div>
  );
}

function ResultsSearchBar({
  communityName,
  initialQuery,
  initialCity,
  activeCategory,
  categories,
  onApply,
  onClear,
}: {
  communityName: string;
  initialQuery: string;
  initialCity: string;
  activeCategory: string;
  categories: { categoryId: number; name: string }[];
  onApply: (next: { q?: string; category?: string; city?: string }) => void;
  onClear: () => void;
}) {
  const [draftQuery, setDraftQuery] = useState(initialQuery);
  const [draftCity, setDraftCity] = useState(initialCity);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draftQuery.trim();
    if (!trimmed && !activeCategory && !draftCity.trim()) return;
    onApply({ q: trimmed, category: activeCategory, city: draftCity.trim() });
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label={`Search ${communityName}`}
      className="space-y-3"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-input bg-surface px-4 shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
          <Search
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-muted"
          />
          <Input
            aria-label="Search query"
            placeholder="Ask in plain words or search by service, product, or city"
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            className="h-11 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
          />
          {draftQuery && (
            <button
              type="button"
              onClick={() => setDraftQuery("")}
              aria-label="Clear search text"
              className="rounded-full p-1 text-ink-muted hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <Input
            aria-label="City filter"
            placeholder="City"
            value={draftCity}
            onChange={(e) => setDraftCity(e.target.value)}
            className="h-11 w-full rounded-full sm:w-36"
          />
          <Button type="submit" className="h-11 rounded-full px-5">
            Search
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onClear}
            aria-label="Reset search"
            className="h-11 rounded-full"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onApply({ q: initialQuery, category: "", city: initialCity })
            }
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition",
              !activeCategory
                ? "border-primary bg-primary text-on-primary"
                : "border-line bg-surface text-ink-muted hover:text-ink",
            )}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() =>
                onApply({
                  q: initialQuery,
                  category: cat.name === activeCategory ? "" : cat.name,
                  city: initialCity,
                })
              }
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition",
                activeCategory === cat.name
                  ? "border-primary bg-primary text-on-primary"
                  : "border-line bg-surface text-ink-muted hover:text-ink",
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}

export function BusinessDirectoryPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const accessToken = useAuthStore((s) => s.accessToken);
  const role = useAuthStore((s) => s.user?.role);
  const tenant = useTenantStore((s) => s.tenant);

  const isAdmin = role === "community_admin" || role === "super_admin";
  const communityName = tenant?.branding.name ?? "Community";

  const activeQuery = (searchParams.get("q") ?? "").trim();
  const activeCategory = (searchParams.get("category") ?? "").trim();
  const activeCity = (searchParams.get("city") ?? "").trim();
  const hasSearch = Boolean(activeQuery || activeCategory || activeCity);
  const effectiveQuery =
    activeQuery || [activeCategory, activeCity].filter(Boolean).join(" ");

  const [selectedBusiness, setSelectedBusiness] =
    useState<BusinessDirectoryItem | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const taxonomiesQuery = useQuery({
    queryKey: ["taxonomies", tenant?.communityId ?? ""],
    queryFn: ({ signal }) => fetchTenantTaxonomies(signal),
    enabled: Boolean(tenant),
    staleTime: 5 * 60_000,
  });

  // Fetch only the total count for the idle screen (no listings rendered).
  const countQuery = useQuery({
    queryKey: ["businesses-count", tenant?.communityId ?? ""],
    queryFn: ({ signal }) =>
      listBusinesses({ page: 1, limit: 1, accessToken, signal }),
    enabled: Boolean(tenant),
    staleTime: 60_000,
  });

  const aiSearchQuery = useQuery({
    queryKey: [
      "ai-search",
      tenant?.communityId ?? "",
      effectiveQuery,
      activeCategory,
      activeCity,
      accessToken ? "auth" : "anon",
    ],
    queryFn: ({ signal }) =>
      runAiSearch({
        query: effectiveQuery,
        category: activeCategory || undefined,
        city: activeCity || undefined,
        topK: 12,
        accessToken,
        signal,
      }),
    enabled: Boolean(tenant) && hasSearch,
    staleTime: 60_000,
    retry: 1,
  });

  const categories = taxonomiesQuery.data?.categories ?? [];
  const totalCount = countQuery.data?.total ?? 0;

  const applySearch = (next: {
    q?: string;
    category?: string;
    city?: string;
  }) => {
    const params = new URLSearchParams();
    const q = (next.q ?? "").trim();
    const cat = (next.category ?? "").trim();
    const city = (next.city ?? "").trim();
    if (q) params.set("q", q);
    if (cat) params.set("category", cat);
    if (city) params.set("city", city);
    setSearchParams(params);
  };

  const handleOpenBusiness = (businessId: string) => {
    setDetailError(null);
    void getBusinessById(businessId, accessToken)
      .then(setSelectedBusiness)
      .catch((err) => {
        setDetailError(
          getApiErrorMessage(err, "Could not load business details."),
        );
      });
  };

  if (!hasSearch) {
    return (
      <IdleSearchBar
        communityName={communityName}
        categories={categories}
        isAdmin={isAdmin}
        totalCount={totalCount}
        countLoading={countQuery.isLoading}
        onSearch={applySearch}
      />
    );
  }

  const aiResponse = aiSearchQuery.data;
  const results = aiResponse?.results ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <ResultsSearchBar
        key={`${activeQuery}|${activeCategory}|${activeCity}`}
        communityName={communityName}
        initialQuery={activeQuery}
        initialCity={activeCity}
        activeCategory={activeCategory}
        categories={categories}
        onApply={applySearch}
        onClear={() => setSearchParams(new URLSearchParams())}
      />

      <Separator />

      {detailError && (
        <Alert variant="destructive">
          <AlertDescription>{detailError}</AlertDescription>
        </Alert>
      )}

      {aiSearchQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {getApiErrorMessage(
              aiSearchQuery.error,
              "Search is unavailable right now.",
            )}
          </AlertDescription>
        </Alert>
      )}

      {aiSearchQuery.isFetching ? (
        <div className="space-y-6" aria-busy="true">
          <div className="space-y-2.5 rounded-card border border-line bg-surface-alt/40 p-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-44" />
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-4 w-full max-w-xl" />
            </div>
          ))}
        </div>
      ) : aiResponse ? (
        <div className="space-y-7">
          <section
            aria-label="AI Overview"
            className="space-y-2.5 rounded-card border border-line bg-surface-alt/40 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink uppercase">
                <Sparkles aria-hidden="true" className="size-3.5 text-link" />
                AI Overview
              </p>
              <Badge variant="outline">
                {aiResponse.meta.fallbackUsed ? "Summary fallback" : "Live AI"}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-ink">
              {aiResponse.overview}
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span>
              About {results.length}{" "}
              {results.length === 1 ? "result" : "results"}
              {activeQuery ? ` for “${activeQuery}”` : ""}
              {activeCategory ? ` in ${activeCategory}` : ""}
              {activeCity ? ` · ${activeCity}` : ""}
            </span>
            {aiResponse.meta.filtersApplied?.city && !activeCity && (
              <Badge variant="outline" className="text-[10px]">
                City: {aiResponse.meta.filtersApplied.city}
              </Badge>
            )}
            {aiResponse.meta.filtersApplied?.category && !activeCategory && (
              <Badge variant="outline" className="text-[10px]">
                Category: {aiResponse.meta.filtersApplied.category}
              </Badge>
            )}
          </div>

          {results.length === 0 ? (
            <div className="rounded-card border border-dashed border-line p-8 text-center text-sm text-ink-muted">
              No matching businesses found. Try broader words or clear your
              filters.
            </div>
          ) : (
            <ol className="space-y-6">
              {results.map((item, idx) => (
                <li key={item.businessId} className="max-w-2xl space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span>[{idx + 1}]</span>
                    <span>{item.category}</span>
                    {item.subCategory && (
                      <>
                        <span>·</span>
                        <span>{item.subCategory}</span>
                      </>
                    )}
                    {item.city && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin aria-hidden="true" className="size-3" />
                          {item.city}
                        </span>
                      </>
                    )}
                    {item.claimStatus === "unclaimed" && (
                      <Badge variant="outline" className="text-[10px]">
                        Unclaimed
                      </Badge>
                    )}
                  </div>

                  <h2 className="font-heading text-lg font-semibold leading-snug">
                    <button
                      type="button"
                      onClick={() => handleOpenBusiness(item.businessId)}
                      className="inline-flex items-center gap-1.5 text-left text-link hover:underline"
                    >
                      <span>{item.businessName}</span>
                      {item.isVerified && (
                        <BadgeCheck
                          aria-label="Verified"
                          className="size-4 shrink-0 text-success"
                        />
                      )}
                    </button>
                  </h2>

                  <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">
                    {item.tagline || item.description}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}

      <BusinessDetailDialog
        business={selectedBusiness}
        onClose={() => setSelectedBusiness(null)}
        onBusinessClaimed={(updated) => {
          setSelectedBusiness(updated);
          void queryClient.invalidateQueries({ queryKey: ["businesses"] });
          void queryClient.invalidateQueries({
            queryKey: ["businesses-count"],
          });
          void queryClient.invalidateQueries({ queryKey: ["ai-search"] });
        }}
      />
    </div>
  );
}
