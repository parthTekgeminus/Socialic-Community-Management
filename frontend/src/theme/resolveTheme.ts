import type { TenantBranding } from "../types/tenant";
import { derivePrimaryRoles, normalizeHex } from "./color";
import { FONT_STACKS } from "./fonts";
import { DEFAULT_PRESET_ID, THEME_PRESETS, isPresetId } from "./presets";
import type {
  ButtonShape,
  FontId,
  ResolvedTheme,
  ThemeOverrides,
} from "./types";

const BUTTON_RADIUS: Record<ButtonShape, string> = {
  pill: "9999px",
  rounded: "10px",
  square: "4px",
};
const FIELD_RADIUS: Record<ButtonShape, string> = {
  pill: "12px",
  rounded: "8px",
  square: "4px",
};

function isFontId(value: unknown): value is FontId {
  return value === "cabin" || value === "inter";
}

function isButtonShape(value: unknown): value is ButtonShape {
  return value === "pill" || value === "rounded" || value === "square";
}

/**
 * Turns a community's branding into CSS variables.
 *
 * - `branding.themeId` picks a preset; `branding.themeOverrides` tweaks it.
 * - Communities saved before presets existed have no `themeId`. They get the
 *   default preset with their stored primary/accent colours applied on top.
 * - `previewId` (theme gallery) wins over everything and ignores overrides.
 */
export function resolveTheme(
  branding: TenantBranding | null,
  previewId?: string | null,
): ResolvedTheme {
  const preview = isPresetId(previewId) ? previewId : null;
  const declared = isPresetId(branding?.themeId) ? branding.themeId : null;
  const preset = THEME_PRESETS[preview ?? declared ?? DEFAULT_PRESET_ID];

  let overrides: ThemeOverrides = {};
  if (!preview) {
    overrides =
      declared === null
        ? {
            primaryColor: branding?.primaryColor,
            accentColor: branding?.accentColor,
          }
        : { ...branding?.themeOverrides };
  }

  const p = preset.palette;
  const primary = normalizeHex(overrides.primaryColor) ?? p.primary;
  const accent = normalizeHex(overrides.accentColor) ?? p.accent;
  const shape = isButtonShape(overrides.buttonShape)
    ? overrides.buttonShape
    : preset.buttonShape;
  const headingFont = isFontId(overrides.fontId)
    ? overrides.fontId
    : preset.headingFont;
  const bodyFont = isFontId(overrides.fontId)
    ? overrides.fontId
    : preset.bodyFont;

  const roles = derivePrimaryRoles(primary, {
    darkLabel: preset.scheme === "dark" ? p.bg : p.ink,
    surface: p.surface,
    bg: p.bg,
    scheme: preset.scheme,
  });

  return {
    presetId: preset.id,
    scheme: preset.scheme,
    fonts: Array.from(new Set([headingFont, bodyFont])),
    vars: {
      "--c-primary": primary,
      "--c-primary-fill": roles.fill,
      "--c-on-primary": roles.onFill,
      "--c-link": roles.text,
      "--c-brand-text": roles.largeText,
      "--c-accent": accent,
      "--c-bg": p.bg,
      "--c-surface": p.surface,
      "--c-surface-alt": p.surfaceAlt,
      "--c-ink": p.ink,
      "--c-ink-muted": p.inkMuted,
      "--c-line": p.line,
      "--c-info": p.info,
      "--c-success": p.success,
      "--c-danger": p.danger,
      "--f-heading": FONT_STACKS[headingFont],
      "--f-body": FONT_STACKS[bodyFont],
      "--w-heading": String(preset.headingWeight),
      "--r-button": BUTTON_RADIUS[shape],
      "--r-field": FIELD_RADIUS[shape],
      "--r-card": `${preset.cardRadiusPx}px`,
      "--sh-card": preset.cardShadow,
    },
  };
}
