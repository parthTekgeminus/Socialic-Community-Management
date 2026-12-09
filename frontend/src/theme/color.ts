/** Small WCAG colour helpers. Hex in, hex out; no dependencies. */

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export function normalizeHex(value: string | undefined | null): string | null {
  if (!value) return null;
  const match = HEX_RE.exec(value.trim());
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  return `#${hex.slice(0, 6).toUpperCase()}`;
}

function toRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: [number, number, number]): string {
  const part = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

function luminance(hex: string): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = toRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Share `t` (0..1) of `towards` mixed into `base`. */
export function mixHex(base: string, towards: string, t: number): string {
  const a = toRgb(base);
  const b = toRgb(towards);
  return toHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
}

/**
 * Moves `color` towards `towards` in small steps until it reaches `min`
 * contrast against `against`. Returns null if `maxShift` is not enough.
 */
export function shadeToContrast(
  color: string,
  against: string,
  min: number,
  towards: string,
  maxShift = 1,
): string | null {
  for (let t = 0; t <= maxShift + 1e-9; t += 0.02) {
    const candidate = mixHex(color, towards, t);
    if (contrastRatio(candidate, against) >= min) return candidate;
  }
  return null;
}

export interface PrimaryRoles {
  /** Button background. */
  fill: string;
  /** Label colour on the fill. */
  onFill: string;
  /** Primary-coloured text or outlines on the surface colour. */
  text: string;
  /** Primary-coloured large headings on the page background (3:1 is enough). */
  largeText: string;
}

const AA = 4.5;

/**
 * Turns one brand colour into roles that stay readable: white labels on a
 * slightly deeper fill when that works, dark labels otherwise.
 */
export function derivePrimaryRoles(
  primary: string,
  opts: {
    darkLabel: string;
    surface: string;
    bg: string;
    scheme: "light" | "dark";
  },
): PrimaryRoles {
  const white = "#FFFFFF";
  const black = "#000000";

  const deeper = shadeToContrast(primary, white, AA, black, 0.35);
  let fill: string;
  let onFill: string;
  if (deeper) {
    fill = deeper;
    onFill = white;
  } else {
    onFill = opts.darkLabel;
    fill = shadeToContrast(primary, onFill, AA, white, 0.6) ?? primary;
  }

  const text =
    shadeToContrast(
      primary,
      opts.surface,
      AA,
      opts.scheme === "dark" ? white : black,
    ) ?? primary;

  const largeText =
    shadeToContrast(
      primary,
      opts.bg,
      3,
      opts.scheme === "dark" ? white : black,
    ) ?? primary;

  return { fill, onFill, text, largeText };
}
