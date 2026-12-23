import {
  THEME_PRESET_IDS,
  type ThemePreset,
  type ThemePresetId,
} from "./types";

export const DEFAULT_PRESET_ID: ThemePresetId = "warm-linen";

/** Optional alias map for renamed preset slugs (unknown ids fall back to default). */
export const LEGACY_PRESET_ALIASES: Record<string, ThemePresetId> = {};

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  "warm-linen": {
    id: "warm-linen",
    name: "Warm Linen",
    description:
      "Warm linen backdrop with muted terracotta accents, Fraunces headings, Inter body copy, and crisp 8px cards.",
    scheme: "light",
    palette: {
      primary: "#C96442",
      accent: "#B05730",
      bg: "#FAF9F5",
      surface: "#FFFFFF",
      surfaceAlt: "#E9E6DC",
      ink: "#3D3929",
      inkMuted: "#66645D",
      line: "#DAD9D4",
      info: "#0369A1",
      success: "#2E6F4E",
      danger: "#B42318",
    },
    headingFont: "fraunces",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 8,
    cardShadow:
      "0 1px 3px 0 rgba(0,0,0,0.10), 0 1px 2px -1px rgba(0,0,0,0.10)",
  },
  "charcoal-clay": {
    id: "charcoal-clay",
    name: "Charcoal Clay",
    description:
      "Warm charcoal surfaces with soft clay-orange highlights, Fraunces headings, Inter body copy, and 8px cards.",
    scheme: "dark",
    palette: {
      primary: "#D97757",
      accent: "#C96442",
      bg: "#262624",
      surface: "#30302E",
      surfaceAlt: "#1F1E1D",
      ink: "#E5E2D9",
      inkMuted: "#B7B5A9",
      line: "#3E3E38",
      info: "#7DD3FC",
      success: "#6EE7B7",
      danger: "#F87171",
    },
    headingFont: "fraunces",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 8,
    cardShadow:
      "0 1px 3px 0 rgba(0,0,0,0.28), 0 1px 2px -1px rgba(0,0,0,0.20)",
  },
  "golden-slate": {
    id: "golden-slate",
    name: "Golden Slate",
    description:
      "Clean white canvas with vivid golden amber highlights, Inter typography, and subtle crisp elevation.",
    scheme: "light",
    palette: {
      primary: "#F59E0B",
      accent: "#B45309",
      bg: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceAlt: "#F3F4F6",
      ink: "#262626",
      inkMuted: "#6B7280",
      line: "#E5E7EB",
      info: "#0369A1",
      success: "#15803D",
      danger: "#B91C1C",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 6,
    cardShadow:
      "0 4px 8px -1px rgba(0,0,0,0.10), 0 1px 2px -2px rgba(0,0,0,0.10)",
  },
  "cotton-rose": {
    id: "cotton-rose",
    name: "Cotton Rose",
    description:
      "Soft rose backdrop with buttercream cards, berry borders, cool aqua accents, and bold offset shadows.",
    scheme: "light",
    palette: {
      primary: "#D04F99",
      accent: "#8ACFD1",
      bg: "#F6E6EE",
      surface: "#FDEDC9",
      surfaceAlt: "#B2E1EB",
      ink: "#333333",
      inkMuted: "#595959",
      line: "#D04F99",
      info: "#0369A1",
      success: "#15803D",
      danger: "#B42318",
    },
    headingFont: "outfit",
    bodyFont: "dm-sans",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 6,
    cardShadow: "3px 3px 0px 0px rgba(208,79,153,0.85)",
  },
  "soft-stone": {
    id: "soft-stone",
    name: "Soft Stone",
    description:
      "Warm stone surfaces with calm indigo highlights, soft lilac accents, Plus Jakarta Sans type, and generous 20px cards.",
    scheme: "light",
    palette: {
      primary: "#6366F1",
      accent: "#A78BFA",
      bg: "#E7E5E4",
      surface: "#F5F5F4",
      surfaceAlt: "#D6D3D1",
      ink: "#1E293B",
      inkMuted: "#4B5563",
      line: "#D6D3D1",
      info: "#0369A1",
      success: "#15803D",
      danger: "#B91C1C",
    },
    headingFont: "plus-jakarta-sans",
    bodyFont: "plus-jakarta-sans",
    headingWeight: 700,
    buttonShape: "pill",
    cardRadiusPx: 20,
    cardShadow:
      "2px 2px 10px 4px rgba(149,149,157,0.18), 2px 1px 2px 3px rgba(149,149,157,0.18)",
  },
  "obsidian-copper": {
    id: "obsidian-copper",
    name: "Obsidian Copper",
    description:
      "Deep matte obsidian with burnished copper highlights, slate-teal accents, Space Grotesk & Inter type, and 12px cards.",
    scheme: "dark",
    palette: {
      primary: "#E78A53",
      accent: "#5F8787",
      bg: "#121113",
      surface: "#19191B",
      surfaceAlt: "#222222",
      ink: "#C1C1C1",
      inkMuted: "#888888",
      line: "#2E2E32",
      info: "#7DD3FC",
      success: "#6EE7B7",
      danger: "#F87171",
    },
    headingFont: "space-grotesk",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 12,
    cardShadow:
      "0 1px 4px 0 rgba(0,0,0,0.35), 0 1px 2px -1px rgba(0,0,0,0.25)",
  },
  "alpine-blue": {
    id: "alpine-blue",
    name: "Alpine Blue",
    description:
      "Pure white canvas with bright alpine blue highlights, understated hairline borders, and clean Inter typography.",
    scheme: "light",
    palette: {
      primary: "#3B82F6",
      accent: "#1D4ED8",
      bg: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceAlt: "#F3F4F6",
      ink: "#333333",
      inkMuted: "#6B7280",
      line: "#E5E7EB",
      info: "#0369A1",
      success: "#15803D",
      danger: "#B91C1C",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 6,
    cardShadow:
      "0 1px 3px 0 rgba(0,0,0,0.10), 0 1px 2px -1px rgba(0,0,0,0.10)",
  },
  "cedar-grove": {
    id: "cedar-grove",
    name: "Cedar Grove",
    description:
      "Natural cream paper with deep forest green highlights, espresso ink, and Fraunces paired with Cabin typography.",
    scheme: "light",
    palette: {
      primary: "#2E7D32",
      accent: "#4CAF50",
      bg: "#F8F5F0",
      surface: "#FCFBF8",
      surfaceAlt: "#F0E9E0",
      ink: "#3E2723",
      inkMuted: "#6D4C41",
      line: "#E0D6C9",
      info: "#0369A1",
      success: "#2E7D32",
      danger: "#C62828",
    },
    headingFont: "fraunces",
    bodyFont: "cabin",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 8,
    cardShadow:
      "0 1px 3px 0 rgba(0,0,0,0.10), 0 1px 2px -1px rgba(0,0,0,0.10)",
  },
  "boreal-pine": {
    id: "boreal-pine",
    name: "Boreal Pine",
    description:
      "Deep night slate with evergreen and sky-blue accents, crisp contrast, and Plus Jakarta Sans typography.",
    scheme: "dark",
    palette: {
      primary: "#34A85A",
      accent: "#6495ED",
      bg: "#1A1D23",
      surface: "#2F3436",
      surfaceAlt: "#444444",
      ink: "#E5E5E5",
      inkMuted: "#A3A3A3",
      line: "#444444",
      info: "#66D9EF",
      success: "#6EE7B7",
      danger: "#F87171",
    },
    headingFont: "plus-jakarta-sans",
    bodyFont: "plus-jakarta-sans",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 8,
    cardShadow:
      "0 1px 3px 0 rgba(0,0,0,0.28), 0 1px 2px -1px rgba(0,0,0,0.20)",
  },
  "citrus-mist": {
    id: "citrus-mist",
    name: "Citrus Mist",
    description:
      "Cool mist gray backdrop with crisp white cards, warm citrus orange primary, steel-blue accent, and Inter typography.",
    scheme: "light",
    palette: {
      primary: "#E05D38",
      accent: "#5A7CA6",
      bg: "#E8EBED",
      surface: "#FFFFFF",
      surfaceAlt: "#F3F4F6",
      ink: "#333333",
      inkMuted: "#4B5563",
      line: "#DCDFE2",
      info: "#0369A1",
      success: "#15803D",
      danger: "#B91C1C",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 12,
    cardShadow:
      "0 1px 3px 0 rgba(0,0,0,0.10), 0 1px 2px -1px rgba(0,0,0,0.10)",
  },
};

export function isPresetId(value: unknown): value is ThemePresetId {
  return (
    typeof value === "string" &&
    (THEME_PRESET_IDS as readonly string[]).includes(value)
  );
}

/** Resolves either a current preset id or a legacy slug alias. */
export function resolvePresetId(value: unknown): ThemePresetId | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (isPresetId(normalized)) return normalized;
  return LEGACY_PRESET_ALIASES[normalized] ?? null;
}
