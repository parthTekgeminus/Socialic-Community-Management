import { useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Building2,
  Globe,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useBusinessesQuery } from "../hooks/useBusinessesQuery";
import { getApiErrorMessage } from "../services/apiClient";
import {
  deleteBusiness,
  type BusinessDirectoryItem,
} from "../services/businessApi";
import { useAuthStore } from "../stores/useAuthStore";
import { initialsOf, safeHttpUrl } from "../utils/formatters";
import { BusinessDetailDialog } from "./BusinessDetailDialog";

/** Lists the signed-in member's own business listings using shadcn Cards. */
export function MyBusinessesSection({
  hideWhenEmpty = false,
  title = "Your businesses",
  compact = false,
}: {
  hideWhenEmpty?: boolean;
  title?: string;
  compact?: boolean;
}) {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const syncUser = useAuthStore((s) => s.syncUser);
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<BusinessDirectoryItem | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const myBusinessesQuery = useBusinessesQuery({
    mine: true,
    limit: 20,
    accessToken,
  });

  const items = myBusinessesQuery.data?.items ?? [];
  const loading = myBusinessesQuery.isPending;
  const loadError = myBusinessesQuery.error
    ? getApiErrorMessage(
        myBusinessesQuery.error,
        "Could not load your listings.",
      )
    : null;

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
    setActionError(null);
    try {
      const res = await deleteBusiness(accessToken, b.businessId);
      await queryClient.invalidateQueries({ queryKey: ["businesses"] });
      if (user && res.remainingCount === 0) {
        syncUser({ ...user, isBusinessSubmitted: false });
      }
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Could not remove this listing."),
      );
    } finally {
      setRemoving(null);
    }
  };

  if (!user) return null;
  if (hideWhenEmpty && !loading && items.length === 0 && !loadError) return null;

  return (
    <section aria-labelledby="my-businesses-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="my-businesses-heading" className="text-lg font-bold text-ink">
            {title}
          </h2>
          <p className="text-xs text-ink-muted">
            {!loading && items.length > 0
              ? `${items.length} listing${items.length === 1 ? "" : "s"} managed under your account`
              : "Listings you own appear here."}
          </p>
        </div>
        <Link
          to="/businesses/new"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "shrink-0",
          )}
        >
          <Plus aria-hidden="true" /> Add listing
        </Link>
      </div>

      {actionError && (
        <Alert variant="destructive">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div
          aria-busy="true"
          className={cn("grid gap-4", compact ? "grid-cols-1" : "sm:grid-cols-2")}
        >
          {[0, 1].map((i) => (
            <Card key={i} className="p-5">
              <div className="flex items-start gap-3">
                <Skeleton className="size-11 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="mt-4 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
            </Card>
          ))}
        </div>
      ) : loadError ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <p className="text-sm text-ink-muted">{loadError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void myBusinessesQuery.refetch()}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed shadow-none">
          <CardContent className="grid place-items-center px-6 py-10 text-center">
            <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-link">
              <Building2 aria-hidden="true" className="size-5" />
            </span>
            <p className="mt-3 font-heading text-base font-bold text-ink">
              No listings yet
            </p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Add your company so members can discover your products, location,
              and contacts.
            </p>
            <Link
              to="/businesses/new"
              className={cn(buttonVariants({ size: "sm" }), "mt-4")}
            >
              List your first business
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div
          className={cn("grid gap-4", compact ? "grid-cols-1" : "sm:grid-cols-2")}
        >
          {items.map((b) => {
            const logo = safeHttpUrl(b.logoUrl);
            const site = safeHttpUrl(b.websiteUrl);
            const addr = b.addresses[0];
            const city = addr
              ? [addr.city, addr.state].filter(Boolean).join(", ")
              : undefined;

            return (
              <Card
                key={b.businessId}
                className="transition-[border-color,box-shadow] hover:border-primary/40"
              >
                <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-3">
                  <Avatar className="size-11 rounded-xl">
                    {logo && <AvatarImage src={logo} />}
                    <AvatarFallback>
                      {initialsOf(b.businessName, "B")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="truncate">{b.businessName}</CardTitle>
                    <CardDescription className="truncate text-xs">
                      {b.category}
                      {b.subCategory ? ` · ${b.subCategory}` : ""}
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      b.publicationStatus === "pending_review"
                        ? "info"
                        : "success"
                    }
                  >
                    {b.publicationStatus === "pending_review"
                      ? "In review"
                      : "Live"}
                  </Badge>
                </CardHeader>

                {b.tagline && (
                  <CardContent className="pb-3">
                    <p className="line-clamp-2 text-xs text-ink-muted">
                      {b.tagline}
                    </p>
                  </CardContent>
                )}

                <CardFooter className="flex items-center justify-between gap-2 border-t border-line/70 py-3 text-xs text-ink-muted">
                  <span className="flex min-w-0 items-center gap-3">
                    {city && (
                      <span className="flex min-w-0 items-center gap-1">
                        <MapPin
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-link"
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
                        Site
                      </a>
                    )}
                  </span>

                  <span className="flex shrink-0 items-center gap-1">
                    <Link
                      to={`/businesses/${encodeURIComponent(b.businessId)}/edit`}
                      aria-label={`Edit ${b.businessName}`}
                      title="Edit listing"
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "icon-sm" }),
                      )}
                    >
                      <Pencil aria-hidden="true" />
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void remove(b)}
                      disabled={removing === b.businessId}
                      aria-label={`Remove ${b.businessName}`}
                      title="Remove listing"
                      className="text-ink-muted hover:text-danger"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                    <Button
                      variant="soft"
                      size="xs"
                      onClick={() => setSelected(b)}
                      aria-label={`Open ${b.businessName} details`}
                    >
                      Open
                      <ArrowUpRight aria-hidden="true" />
                    </Button>
                  </span>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <BusinessDetailDialog
        business={selected}
        onClose={() => setSelected(null)}
        onBusinessClaimed={(updated) => {
          setSelected(updated);
          void queryClient.invalidateQueries({ queryKey: ["businesses"] });
        }}
      />
    </section>
  );
}
