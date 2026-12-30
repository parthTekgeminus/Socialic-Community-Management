import { useEffect, useMemo, type CSSProperties } from "react";
import { Search } from "lucide-react";
import { loadFont } from "../../theme/fonts";
import { resolveTheme } from "../../theme/resolveTheme";
import {
  communityHost,
  draftSlug,
  type CommunityDraft,
} from "../../utils/communityDraft";
import { initialsOf } from "../../utils/formatters";
import { BusinessCard } from "../BusinessCard";

/** A small picture of the new community. Changes as they type. */
export function CommunityPreview({
  draft,
  caption = "How your community will look",
}: {
  draft: Pick<CommunityDraft, "name" | "slug" | "tagline" | "themeId">;
  caption?: string | null;
}) {
  const theme = useMemo(
    () => resolveTheme(null, draft.themeId),
    [draft.themeId],
  );
  const name = draft.name.trim() || "Your community";

  useEffect(() => theme.fonts.forEach(loadFont), [theme]);

  return (
    <figure>
      <div
        aria-hidden="true"
        style={{ ...theme.vars, colorScheme: theme.scheme } as CSSProperties}
        className="overflow-hidden rounded-2xl border border-line bg-page font-body text-ink shadow-2xl transition-colors duration-500 **:transition-colors **:duration-500"
      >
        <p className="truncate border-b border-line bg-surface-alt px-4 py-2 text-xs text-ink-muted">
          {communityHost(draftSlug(draft) || "your-community")}
        </p>
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary">
            {initialsOf(name)}
          </span>
          <span className="truncate font-heading text-lg font-bold">
            {name}
          </span>
        </div>
        <div className="mx-4 rounded-card bg-primary p-4 text-on-primary">
          <p className="line-clamp-2 min-h-10 text-sm">
            {draft.tagline.trim() || "What do you need today?"}
          </p>
          <p className="mt-3 flex items-center gap-2 rounded-btn bg-surface px-3 py-2 text-sm text-ink-muted">
            <Search className="size-4" /> Wooden boxes
          </p>
        </div>
        <div className="p-4">
          <BusinessCard
            name="Your first member"
            category="Textiles & Apparel"
            verified
          />
        </div>
      </div>
      {caption && (
        <figcaption className="mt-4 text-center text-sm text-ink-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
