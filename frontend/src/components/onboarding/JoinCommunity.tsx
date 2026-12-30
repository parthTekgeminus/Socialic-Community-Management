import { useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCommunitiesQuery } from "../../hooks/useCommunitiesQuery";
import { useTenantStore } from "../../stores/useTenantStore";
import { resolveTheme } from "../../theme/resolveTheme";
import { initialsOf } from "../../utils/formatters";
import { RevealItem } from "../motion/Reveal";
import { TradePattern } from "../TradePattern";

const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

/** Every community on Socialic, each in its own colour. */
export function JoinCommunity() {
  const currentSlug = useTenantStore((s) => s.tenant?.slug);
  const { data, isPending, isError, refetch } = useCommunitiesQuery();
  const [filter, setFilter] = useState("");

  if (isPending) {
    return (
      <div aria-busy="true" className={GRID}>
        <Skeleton className="h-52 rounded-2xl" />
        <Skeleton className="h-52 rounded-2xl" />
        <Skeleton className="h-52 rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="space-y-3 text-ink-muted">
        <p>Couldn't load the communities. Check your connection.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <p className="text-lg text-ink-muted">
        There are no communities yet. Yours can be the first.
      </p>
    );
  }

  const needle = filter.trim().toLowerCase();
  const matches = data.filter((community) =>
    `${community.name} ${community.tagline}`.toLowerCase().includes(needle),
  );

  return (
    <div className="space-y-6">
      {data.length > 5 && (
        <Input
          type="search"
          aria-label="Find a community"
          placeholder="Find a community"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="h-14 max-w-xl border-2 text-lg"
        />
      )}
      {matches.length === 0 && (
        <p className="text-ink-muted">No community matches “{filter}”.</p>
      )}
      <ul className={GRID}>
        {matches.map((community, index) => (
          <RevealItem key={community.communityId} index={index}>
            <a
              href={
                community.slug === currentSlug
                  ? "/sign-in"
                  : community.signInUrl
              }
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-transform duration-300 hover:-translate-y-1.5"
            >
              <span
                aria-hidden="true"
                style={
                  resolveTheme(null, community.themeId).vars as CSSProperties
                }
                className="relative isolate flex h-24 items-end overflow-hidden bg-primary px-5 pb-2 text-on-primary"
              >
                <TradePattern className="opacity-20 transition-transform duration-700 group-hover:scale-110" />
                <span className="font-heading text-4xl font-bold">
                  {initialsOf(community.name)}
                </span>
              </span>
              <span className="flex flex-1 items-end gap-3 p-5">
                <span className="min-w-0 flex-1 self-start">
                  <span className="block font-heading text-xl font-bold break-words text-ink">
                    {community.name}
                  </span>
                  {community.tagline && (
                    <span className="mt-1 line-clamp-2 text-ink-muted">
                      {community.tagline}
                    </span>
                  )}
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-6 shrink-0 text-link transition-transform group-hover:translate-x-1"
                />
              </span>
            </a>
          </RevealItem>
        ))}
      </ul>
    </div>
  );
}
