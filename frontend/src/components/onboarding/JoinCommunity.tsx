import { useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCommunitiesQuery } from "../../hooks/useCommunitiesQuery";
import { useTenantStore } from "../../stores/useTenantStore";
import { resolveTheme } from "../../theme/resolveTheme";
import { initialsOf } from "../../utils/formatters";

/** Every community on Socialic, each in its own colour. */
export function JoinCommunity() {
  const currentSlug = useTenantStore((s) => s.tenant?.slug);
  const { data, isPending, isError, refetch } = useCommunitiesQuery();
  const [filter, setFilter] = useState("");

  if (isPending) {
    return (
      <div aria-busy="true" className="space-y-3">
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-20 rounded-card" />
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
      <p className="text-ink-muted">
        There are no communities yet. Yours can be the first.
      </p>
    );
  }

  const needle = filter.trim().toLowerCase();
  const matches = data.filter((community) =>
    `${community.name} ${community.tagline}`.toLowerCase().includes(needle),
  );

  return (
    <div className="space-y-4">
      {data.length > 5 && (
        <Input
          type="search"
          aria-label="Find a community"
          placeholder="Find a community"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="h-12 text-base"
        />
      )}
      {matches.length === 0 && (
        <p className="text-ink-muted">No community matches "{filter}".</p>
      )}
      <ul className="space-y-3">
        {matches.map((community) => (
          <li key={community.communityId}>
            <a
              href={
                community.slug === currentSlug
                  ? "/sign-in"
                  : community.signInUrl
              }
              className="flex items-center gap-4 rounded-card border border-line bg-surface p-4 transition-colors hover:border-link hover:bg-primary-soft"
            >
              <span
                aria-hidden="true"
                style={
                  resolveTheme(null, community.themeId).vars as CSSProperties
                }
                className="grid size-12 shrink-0 place-items-center rounded-full border border-ink-muted/30 bg-primary font-bold text-on-primary"
              >
                {initialsOf(community.name)}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-ink">
                  {community.name}
                </span>
                {community.tagline && (
                  <span className="line-clamp-2 text-sm text-ink-muted">
                    {community.tagline}
                  </span>
                )}
              </span>
              <ArrowRight
                aria-hidden="true"
                className="ml-auto size-5 shrink-0 text-link"
              />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}