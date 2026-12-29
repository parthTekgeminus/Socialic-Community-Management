import {
  THEME_PRESET_IDS,
  type ThemePreset,
  type ThemePresetId,
} from "./types";

export const DEFAULT_PRESET_ID: ThemePresetId = "peacock";

/** Map removed legacy preset IDs to the clean flat default so existing communities keep working. */
export const LEGACY_PRESET_ALIASES: Record<string, ThemePresetId> = {
  "warm-linen": "modern-minimal",
  blueprint: "modern-minimal",
};

/**
 * Six flat, solid-color, non-gradient presets converted verbatim from
 * https://tweakcn.com/r/themes/<slug>.json (modern-minimal, graphite, vercel, supabase).
 */
export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  peacock: {
    id: "peacock",
    name: "Peacock",
    description: "Deep teal with marigold highlights. The Socialic default.",
    scheme: "light",
    palette: {
      primary: "#0B5D5E",
      accent: "#FFB81C",
      bg: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceAlt: "#EAF4F1",
      ink: "#10201F",
      inkMuted: "#4B605E",
      line: "#D3E1DE",
      info: "#1F5FA8",
      success: "#1B7A3D",
      danger: "#C0322B",
    },
    headingFont: "anek",
    bodyFont: "mukta",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 14,
    cardShadow: "0 1px 2px rgba(16,32,31,0.08), 0 8px 24px rgba(16,32,31,0.08)",
  },
  "modern-minimal": {
    id: "modern-minimal",
    name: "Modern Minimal",
    description:
      "Crisp pure-white surfaces with flat cobalt accents, subtle neutral borders, and Inter typography.",
    scheme: "light",
    palette: {
      primary: "#3B82F6",
      accent: "#6B7280",
      bg: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceAlt: "#F3F4F6",
      ink: "#333333",
      inkMuted: "#6B7280",
      line: "#E5E7EB",
      info: "#0369A1",
      success: "#15803D",
      danger: "#DC2626",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 6,
    cardShadow: "0 1px 3px 0 rgba(0,0,0,0.08), 0 1px 2px -1px rgba(0,0,0,0.06)",
  },
  graphite: {
    id: "graphite",
    name: "Graphite",
    description:
      "Neutral architectural gray paper with flat slate controls and crisp hairline dividers.",
    scheme: "light",
    palette: {
      primary: "#606060",
      accent: "#333333",
      bg: "#F0F0F0",
      surface: "#F5F5F5",
      surfaceAlt: "#E0E0E0",
      ink: "#333333",
      inkMuted: "#666666",
      line: "#D0D0D0",
      info: "#0369A1",
      success: "#15803D",
      danger: "#CC3333",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 6,
    cardShadow:
      "0 2px 0 0 rgba(51,51,51,0.10), 0 1px 2px -1px rgba(51,51,51,0.10)",
  },
  "vercel-light": {
    id: "vercel-light",
    name: "Vercel Light",
    description:
      "High-contrast monochrome light canvas with pure black actions and sharp neutral borders.",
    scheme: "light",
    palette: {
      primary: "#000000",
      accent: "#525252",
      bg: "#FCFCFC",
      surface: "#FFFFFF",
      surfaceAlt: "#EBEBEB",
      ink: "#000000",
      inkMuted: "#525252",
      line: "#E4E4E4",
      info: "#0369A1",
      success: "#15803D",
      danger: "#DC2626",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 8,
    cardShadow: "0 1px 2px 0 rgba(0,0,0,0.06)",
  },
  "modern-minimal-dark": {
    id: "modern-minimal-dark",
    name: "Minimal Dark",
    description:
      "Flat charcoal surfaces with clean neutral contrast and solid blue highlights.",
    scheme: "dark",
    palette: {
      primary: "#3B82F6",
      accent: "#93C5FD",
      bg: "#171717",
      surface: "#262626",
      surfaceAlt: "#1F1F1F",
      ink: "#E5E5E5",
      inkMuted: "#A3A3A3",
      line: "#404040",
      info: "#7DD3FC",
      success: "#4ADE80",
      danger: "#F87171",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 6,
    cardShadow: "0 1px 2px 0 rgba(0,0,0,0.35)",
  },
  "supabase-dark": {
    id: "supabase-dark",
    name: "Supabase Dark",
    description:
      "Deep neutral obsidian canvas paired with flat emerald green controls and Outfit headings.",
    scheme: "dark",
    palette: {
      primary: "#006239",
      accent: "#4ADE80",
      bg: "#121212",
      surface: "#171717",
      surfaceAlt: "#1F1F1F",
      ink: "#E2E8F0",
      inkMuted: "#A2A2A2",
      line: "#292929",
      info: "#7DD3FC",
      success: "#4ADE80",
      danger: "#F87171",
    },
    headingFont: "outfit",
    bodyFont: "inter",
    headingWeight: 600,
    buttonShape: "rounded",
    cardRadiusPx: 8,
    cardShadow: "0 1px 3px 0 rgba(0,0,0,0.40)",
  },
  "vercel-dark": {
    id: "vercel-dark",
    name: "Vercel Dark",
    description:
      "Pure black architectural dark mode with crisp white actions and muted gray lines.",
    scheme: "dark",
    palette: {
      primary: "#FFFFFF",
      accent: "#A4A4A4",
      bg: "#000000",
      surface: "#090909",
      surfaceAlt: "#1D1D1D",
      ink: "#FFFFFF",
      inkMuted: "#A4A4A4",
      line: "#242424",
      info: "#7DD3FC",
      success: "#4ADE80",
      danger: "#FF5B5B",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 8,
    cardShadow: "none",
  },
};

export const THEME_PRESET_LIST: readonly ThemePreset[] = THEME_PRESET_IDS.map(
  (id) => THEME_PRESETS[id],
);

export function isPresetId(value: unknown): value is ThemePresetId {
  return (
    typeof value === "string" &&
    (THEME_PRESET_IDS as readonly string[]).includes(value)
  );
}

export function resolvePresetId(value: unknown): ThemePresetId | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  if (isPresetId(normalized)) return normalized;
  return LEGACY_PRESET_ALIASES[normalized] ?? null;
}
