import { useEffect, useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  Globe,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { BusinessDetailDialog } from "./BusinessDetailDialog";
import { Button, ButtonLink } from "./ui/Button";
import { getApiErrorMessage } from "../services/apiClient";
import {
  deleteBusiness,
  listBusinesses,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { initialsOf, safeHttpUrl } from "../utils/formatters";

function StatusDot({ pending }: { pending: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${pending ? "bg-info" : "bg-success"}`}
      />
      {pending ? "In review" : "Live"}
    </span>
  );
}

/** Lists the signed-in member's own listings. Renders nothing on `hideWhenEmpty` when there are none. */
export function MyBusinessesSection({
  hideWhenEmpty = false,
  title = "Your businesses",
}: {
  hideWhenEmpty?: boolean;
  title?: string;
}) {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const syncUser = useAuthStore((s) => s.syncUser);

  const [items, setItems] = useState<BusinessDirectoryItem[]>([]);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<BusinessDirectoryItem | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const fetchKey =
    user && accessToken ? `${user.uid}|${accessToken}|${retry}` : null;
  const loading = fetchKey !== null && completedKey !== fetchKey;

  useEffect(() => {
    if (!fetchKey || !user || !accessToken) return;
    const controller = new AbortController();

    void listBusinesses({
      mine: true,
      limit: 20,
      accessToken,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setItems(res.items);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(getApiErrorMessage(err, "Could not load your listings."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCompletedKey(fetchKey);
      });

    return () => controller.abort();
  }, [accessToken, fetchKey, user]);

  const remove = async (b: BusinessDirectoryItem) => {
    if (!accessToken) return;
    if (
      !window.confirm(
        `Remove "${b.businessName}" from the directory? This can't be undone.`,
      )
    ) {
      return;
    }

    setRemoving(b.businessId);
    setError(null);
    try {
      const res = await deleteBusiness(accessToken, b.businessId);
      setItems((cur) => cur.filter((x) => x.businessId !== b.businessId));
      if (user && res.remainingCount === 0) {
        syncUser({ ...user, isBusinessSubmitted: false });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not remove this listing."));
    } finally {
      setRemoving(null);
    }
  };

  if (!user) return null;
  if (hideWhenEmpty && !loading && items.length === 0 && !error) return null;

  return (
    <section aria-labelledby="my-businesses-heading">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id="my-businesses-heading" className="text-xl text-ink">
            {title}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {!loading && items.length > 0
              ? `${items.length} listing${items.length === 1 ? "" : "s"} under your name`
              : "Listings you own appear here."}
          </p>
        </div>
        <ButtonLink
          to="/businesses/new"
          variant="outline"
          size="sm"
          className="shrink-0"
        >
          <Plus aria-hidden="true" className="size-4" /> Add listing
        </ButtonLink>
      </div>

      <div className="mt-5">
        {loading ? (
          <div aria-busy="true" className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-card bg-surface-alt motion-reduce:animate-none"
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex items-center justify-between gap-4 rounded-card border border-line bg-surface p-5 text-sm">
            <p className="text-ink-muted">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRetry((r) => r + 1)}
            >
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="grid place-items-center rounded-card border border-dashed border-line bg-surface px-6 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-link">
              <Building2 aria-hidden="true" className="size-6" />
            </span>
            <p className="mt-4 font-heading text-lg font-bold text-ink">
              No listings yet
            </p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Add your company so members can find your products, location and
              contact details.
            </p>
            <ButtonLink to="/businesses/new" size="sm" className="mt-5">
              List your first business
            </ButtonLink>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {items.map((b, i) => {
              const logo = safeHttpUrl(b.logoUrl);
              const site = safeHttpUrl(b.websiteUrl);
              const addr = b.addresses[0];
              const city = addr
                ? [addr.city, addr.state].filter(Boolean).join(", ")
                : undefined;

              return (
                <motion.li
                  key={b.businessId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.3 }}
                  className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-surface p-5 transition hover:border-primary/40 hover:shadow-card"
                >
                  <div className="flex items-start gap-3.5">
                    {logo ? (
                      <img
                        src={logo}
                        alt=""
                        className="size-12 shrink-0 rounded-xl border border-line object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-gradient font-heading text-sm font-bold text-on-primary"
                      >
                        {initialsOf(b.businessName, "B")}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-heading text-base font-bold text-ink">
                        {b.businessName}
                      </h3>
                      <p className="mt-0.5 truncate text-sm text-ink-muted">
                        {b.category}
                        {b.subCategory ? ` / ${b.subCategory}` : ""}
                      </p>
                    </div>
                    <StatusDot pending={b.publicationStatus === "pending_review"} />
                  </div>

                  {b.tagline && (
                    <p className="mt-3 line-clamp-2 text-sm text-ink-muted">
                      {b.tagline}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-ink-muted">
                    <span className="flex min-w-0 items-center gap-3">
                      {city && (
                        <span className="flex min-w-0 items-center gap-1">
                          <MapPin
                            aria-hidden="true"
                            className="size-3.5 shrink-0"
                          />
                          <span className="truncate">{city}</span>
                        </span>
                      )}
                      {site && (
                        <a
                          href={site}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 hover:text-link"
                        >
                          <Globe aria-hidden="true" className="size-3.5" />
                          Website
                        </a>
                      )}
                    </span>

                    <span className="flex shrink-0 items-center gap-3">
                      <Link
                        to={`/businesses/${encodeURIComponent(b.businessId)}/edit`}
                        aria-label={`Edit ${b.businessName}`}
                        title="Edit listing"
                        className="text-ink-muted transition hover:text-link"
                      >
                        <Pencil aria-hidden="true" className="size-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => void remove(b)}
                        disabled={removing === b.businessId}
                        aria-label={`Remove ${b.businessName}`}
                        title="Remove listing"
                        className="text-ink-muted transition hover:text-danger disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelected(b)}
                        aria-label={`Open ${b.businessName} details`}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-link"
                      >
                        Open{" "}
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </button>
                    </span>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>

      <BusinessDetailDialog
        business={selected}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}
