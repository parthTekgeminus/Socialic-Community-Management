export const FONT_IDS = [
  "cabin",
  "inter",
  "plus-jakarta-sans",
  "space-grotesk",
  "outfit",
  "dm-sans",
  "fraunces",
] as const;
export type FontId = (typeof FONT_IDS)[number];

export const BUTTON_SHAPES = ["pill", "rounded", "square"] as const;
export type ButtonShape = (typeof BUTTON_SHAPES)[number];

export const COLOR_SCHEMES = ["light", "dark"] as const;
export type ColorScheme = (typeof COLOR_SCHEMES)[number];

export const THEME_PRESET_IDS = [
  "saffron-ember",
  "nordic-cobalt",
  "botanical-jade",
  "midnight-cyan",
  "velvet-amethyst",
  "pacific-lagoon",
  "jaipur-terracotta",
  "carbon-amber",
  "aurora-nebula",
  "espresso-brass",
  "kyoto-matcha",
  "studio-crimson",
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
  /** Applies to both heading and body unless `headingFont` or `bodyFont` is also provided. */
  fontId?: FontId;
  headingFont?: FontId;
  bodyFont?: FontId;
  buttonShape?: ButtonShape;
}

export interface ResolvedTheme {
  presetId: ThemePresetId;
  presetName: string;
  scheme: ColorScheme;
  /** CSS custom properties written to :root. */
  vars: Record<string, string>;
  fonts: FontId[];
}
