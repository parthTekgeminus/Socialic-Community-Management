import type { TenantBranding } from "../types/tenant";
import { derivePrimaryRoles, normalizeHex } from "./color";
import { FONT_STACKS, isFontId, resolveFontId } from "./fonts";
import {
  DEFAULT_PRESET_ID,
  THEME_PRESETS,
  resolvePresetId,
} from "./presets";
import {
  BUTTON_SHAPES,
  type ButtonShape,
  type ResolvedTheme,
  type ThemeOverrides,
} from "./types";

const RADIUS_BY_SHAPE: Record<
  ButtonShape,
  { button: string; field: string }
> = {
  pill: { button: "9999px", field: "12px" },
  rounded: { button: "10px", field: "8px" },
  square: { button: "4px", field: "4px" },
};

function isButtonShape(value: unknown): value is ButtonShape {
  return (
    typeof value === "string" &&
    (BUTTON_SHAPES as readonly string[]).includes(value)
  );
}

/**
 * Turns a community's branding into CSS variables.
 *
 * - `branding.themeId` picks a preset (supporting both current and legacy ids);
 *   `branding.themeOverrides` tweaks colors, fonts, or button shape.
 * - Communities created before presets existed have no `themeId` and inherit the
 *   default preset with their stored primary/accent colours and typography.
 * - `previewId` (theme menu or `?theme=...`) overrides tenant choices and
 *   ignores overrides so each preset renders cleanly as designed.
 */
export function resolveTheme(
  branding: TenantBranding | null,
  previewId?: string | null,
): ResolvedTheme {
  const preview = resolvePresetId(previewId);
  const declared = resolvePresetId(branding?.themeId);
  const preset = THEME_PRESETS[preview ?? declared ?? DEFAULT_PRESET_ID];

  let overrides: ThemeOverrides = {};
  if (!preview) {
    if (declared === null) {
      const legacyFont = resolveFontId(branding?.typography);
      overrides = {
        primaryColor: branding?.primaryColor,
        accentColor: branding?.accentColor,
        ...(legacyFont ? { fontId: legacyFont } : {}),
      };
    } else {
      overrides = { ...branding?.themeOverrides };
    }
  }

  const p = preset.palette;
  const primary = normalizeHex(overrides.primaryColor) ?? p.primary;
  const accent = normalizeHex(overrides.accentColor) ?? p.accent;
  const shape = isButtonShape(overrides.buttonShape)
    ? overrides.buttonShape
    : preset.buttonShape;

  const sharedFontOverride = isFontId(overrides.fontId)
    ? overrides.fontId
    : null;
  const headingFont = isFontId(overrides.headingFont)
    ? overrides.headingFont
    : (sharedFontOverride ?? preset.headingFont);
  const bodyFont = isFontId(overrides.bodyFont)
    ? overrides.bodyFont
    : (sharedFontOverride ?? preset.bodyFont);

  const roles = derivePrimaryRoles(primary, {
    darkLabel: preset.scheme === "dark" ? p.bg : p.ink,
    surface: p.surface,
    bg: p.bg,
    scheme: preset.scheme,
  });

  const radii = RADIUS_BY_SHAPE[shape];

  return {
    presetId: preset.id,
    presetName: preset.name,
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
      "--r-button": radii.button,
      "--r-field": radii.field,
      "--r-card": `${preset.cardRadiusPx}px`,
      "--sh-card": preset.cardShadow,
    },
  };
}
