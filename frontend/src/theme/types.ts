export type FontId = "cabin" | "inter";
export type ButtonShape = "pill" | "rounded" | "square";
export type ColorScheme = "light" | "dark";

export const THEME_PRESET_IDS = [
  "agorapulse",
  "classic",
  "evergreen",
  "midnight",
  "royal",
  "ocean",
  "sunset",
  "graphite",
  "aurora",
] as const;
export type ThemePresetId = (typeof THEME_PRESET_IDS)[number];

export interface ThemePalette {
  /** Brand colour. Decorative use; buttons and links get contrast-safe variants. */
  primary: string;
  accent: string;
  /** Page background. */
  bg: string;
  /** Cards, header, inputs. */
  surface: string;
  /** Alternate sections, hover fills. */
  surfaceAlt: string;
  ink: string;
  inkMuted: string;
  line: string;
  info: string;
  success: string;
  danger: string;
}

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  description: string;
  scheme: ColorScheme;
  palette: ThemePalette;
  headingFont: FontId;
  bodyFont: FontId;
  headingWeight: 600 | 700 | 800;
  buttonShape: ButtonShape;
  cardRadiusPx: number;
  cardShadow: string;
}

/** What a community may change on top of its preset. Validated before use. */
export interface ThemeOverrides {
  primaryColor?: string;
  accentColor?: string;
  fontId?: FontId;
  buttonShape?: ButtonShape;
}

export interface ResolvedTheme {
  presetId: ThemePresetId;
  scheme: ColorScheme;
  /** CSS custom properties written to :root. */
  vars: Record<string, string>;
  fonts: FontId[];
}
