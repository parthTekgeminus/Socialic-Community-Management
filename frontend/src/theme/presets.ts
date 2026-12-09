import {
  THEME_PRESET_IDS,
  type ThemePreset,
  type ThemePresetId,
} from "./types";

export const DEFAULT_PRESET_ID: ThemePresetId = "agorapulse";

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  agorapulse: {
    id: "agorapulse",
    name: "Agorapulse",
    description:
      "Navy and orange on cream, rounded Cabin type, pill buttons. The reference style.",
    scheme: "light",
    palette: {
      primary: "#F7550C",
      accent: "#F49349",
      bg: "#F4F5E6",
      surface: "#FFFFFF",
      surfaceAlt: "#E9EBD3",
      ink: "#132B4F",
      inkMuted: "#4B5C78",
      line: "#D3D6BF",
      info: "#32ADC7",
      success: "#1F7A52",
      danger: "#C2362A",
    },
    headingFont: "cabin",
    bodyFont: "cabin",
    headingWeight: 700,
    buttonShape: "pill",
    cardRadiusPx: 16,
    cardShadow:
      "0 1px 2px rgba(19,43,79,0.06), 0 10px 28px rgba(19,43,79,0.08)",
  },
  classic: {
    id: "classic",
    name: "Classic",
    description: "Blue and amber on cool grey, Inter type, softly rounded corners.",
    scheme: "light",
    palette: {
      primary: "#1E3A8A",
      accent: "#F59E0B",
      bg: "#F8FAFC",
      surface: "#FFFFFF",
      surfaceAlt: "#EEF2F7",
      ink: "#0F172A",
      inkMuted: "#475569",
      line: "#E2E8F0",
      info: "#0EA5E9",
      success: "#15803D",
      danger: "#B91C1C",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 700,
    buttonShape: "rounded",
    cardRadiusPx: 12,
    cardShadow: "0 1px 2px rgba(15,23,42,0.06), 0 4px 14px rgba(15,23,42,0.06)",
  },
  evergreen: {
    id: "evergreen",
    name: "Evergreen",
    description: "Deep green with a yellow accent, heavy headings, square-cut buttons.",
    scheme: "light",
    palette: {
      primary: "#0F766E",
      accent: "#EAB308",
      bg: "#F1F6F3",
      surface: "#FFFFFF",
      surfaceAlt: "#E2ECE7",
      ink: "#0B2B26",
      inkMuted: "#44605A",
      line: "#CFDCD6",
      info: "#0284C7",
      success: "#166534",
      danger: "#B42318",
    },
    headingFont: "inter",
    bodyFont: "inter",
    headingWeight: 800,
    buttonShape: "square",
    cardRadiusPx: 6,
    cardShadow: "0 1px 0 rgba(11,43,38,0.10)",
  },
  midnight: {
    id: "midnight",
    name: "Midnight",
    description: "Dark navy surfaces with a bright teal primary, Cabin type, pill buttons.",
    scheme: "dark",
    palette: {
      primary: "#4CC9E0",
      accent: "#F49349",
      bg: "#0C1424",
      surface: "#15203A",
      surfaceAlt: "#1D2B4A",
      ink: "#E8EEF8",
      inkMuted: "#A5B3CC",
      line: "#2A3A5E",
      info: "#4CC9E0",
      success: "#4ADE9A",
      danger: "#FF8A7A",
    },
    headingFont: "cabin",
    bodyFont: "cabin",
    headingWeight: 700,
    buttonShape: "pill",
    cardRadiusPx: 16,
    cardShadow: "0 1px 2px rgba(0,0,0,0.4), 0 10px 28px rgba(0,0,0,0.35)",
  },
};

export function isPresetId(value: unknown): value is ThemePresetId {
  return (
    typeof value === "string" &&
    (THEME_PRESET_IDS as readonly string[]).includes(value)
  );
}
