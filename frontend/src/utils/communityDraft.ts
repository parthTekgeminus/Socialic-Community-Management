import type { CommunityKind } from "../types/tenant";

/** Everything someone fills in while starting a community. */
export interface CommunityDraft {
  kind: CommunityKind;
  name: string;
  /** Null until they change it, so it follows the name. */
  slug: string | null;
  tagline: string;
  themeId: string;
  publicDirectory: boolean;
  requireAdminApproval: boolean;
  hasChapters: boolean;
  chapterLabel: string;
  firstName: string;
  lastName: string;
  phone: string;
}

/** Keeps a hyphen at the end, so people can type "pune-founders". */
export function cleanSlugInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, 50);
}

/** The web address that will be saved. */
export function draftSlug(draft: Pick<CommunityDraft, "name" | "slug">): string {
  return cleanSlugInput(draft.slug ?? draft.name).replace(/-$/, "");
}

export function communityHost(slug: string): string {
  return `${slug}.${import.meta.env.DEV ? "localhost:5173" : "socialic.com"}`;
}