import { FONT_IDS, type FontId } from "./types";

export interface FontDefinition {
  label: string;
  stack: string;
  category: "sans" | "serif";
}

export const FONT_DEFINITIONS: Record<FontId, FontDefinition> = {
  cabin: {
    label: "Cabin",
    stack: '"Cabin", Helvetica, Arial, sans-serif',
    category: "sans",
  },
  inter: {
    label: "Inter",
    stack: '"Inter", Helvetica, Arial, sans-serif',
    category: "sans",
  },
  "plus-jakarta-sans": {
    label: "Plus Jakarta Sans",
    stack: '"Plus Jakarta Sans", "Inter", Helvetica, Arial, sans-serif',
    category: "sans",
  },
  "space-grotesk": {
    label: "Space Grotesk",
    stack: '"Space Grotesk", "Inter", Helvetica, Arial, sans-serif',
    category: "sans",
  },
  outfit: {
    label: "Outfit",
    stack: '"Outfit", "Inter", Helvetica, Arial, sans-serif',
    category: "sans",
  },
  "dm-sans": {
    label: "DM Sans",
    stack: '"DM Sans", "Inter", Helvetica, Arial, sans-serif',
    category: "sans",
  },
  fraunces: {
    label: "Fraunces",
    stack: '"Fraunces", Georgia, "Times New Roman", serif',
    category: "serif",
  },
  anek: {
    label: "Anek",
    stack:
      '"Anek Latin Variable", "Anek Devanagari Variable", "Anek Gujarati Variable", system-ui, sans-serif',
    category: "sans",
  },
  mukta: {
    label: "Mukta",
    stack: '"Mukta", "Mukta Vaani", system-ui, sans-serif',
    category: "sans",
  },
};

export const FONT_STACKS: Record<FontId, string> = {
  cabin: FONT_DEFINITIONS.cabin.stack,
  inter: FONT_DEFINITIONS.inter.stack,
  "plus-jakarta-sans": FONT_DEFINITIONS["plus-jakarta-sans"].stack,
  "space-grotesk": FONT_DEFINITIONS["space-grotesk"].stack,
  outfit: FONT_DEFINITIONS.outfit.stack,
  "dm-sans": FONT_DEFINITIONS["dm-sans"].stack,
  fraunces: FONT_DEFINITIONS.fraunces.stack,
  anek: FONT_DEFINITIONS.anek.stack,
  mukta: FONT_DEFINITIONS.mukta.stack,
};

// Each font splits into its own Vite chunk so communities only download the fonts they activate.
const LOADERS: Record<FontId, () => Promise<unknown>> = {
  cabin: () =>
    Promise.all([
      import("@fontsource/cabin/latin-400.css"),
      import("@fontsource/cabin/latin-500.css"),
      import("@fontsource/cabin/latin-600.css"),
      import("@fontsource/cabin/latin-700.css"),
    ]),
  inter: () =>
    Promise.all([
      import("@fontsource/inter/latin-400.css"),
      import("@fontsource/inter/latin-500.css"),
      import("@fontsource/inter/latin-600.css"),
      import("@fontsource/inter/latin-700.css"),
      import("@fontsource/inter/latin-800.css"),
    ]),
  "plus-jakarta-sans": () =>
    Promise.all([
      import("@fontsource/plus-jakarta-sans/latin-400.css"),
      import("@fontsource/plus-jakarta-sans/latin-500.css"),
      import("@fontsource/plus-jakarta-sans/latin-600.css"),
      import("@fontsource/plus-jakarta-sans/latin-700.css"),
      import("@fontsource/plus-jakarta-sans/latin-800.css"),
    ]),
  "space-grotesk": () =>
    Promise.all([
      import("@fontsource/space-grotesk/latin-400.css"),
      import("@fontsource/space-grotesk/latin-500.css"),
      import("@fontsource/space-grotesk/latin-600.css"),
      import("@fontsource/space-grotesk/latin-700.css"),
    ]),
  outfit: () =>
    Promise.all([
      import("@fontsource/outfit/latin-400.css"),
      import("@fontsource/outfit/latin-500.css"),
      import("@fontsource/outfit/latin-600.css"),
      import("@fontsource/outfit/latin-700.css"),
      import("@fontsource/outfit/latin-800.css"),
    ]),
  "dm-sans": () =>
    Promise.all([
      import("@fontsource/dm-sans/latin-400.css"),
      import("@fontsource/dm-sans/latin-500.css"),
      import("@fontsource/dm-sans/latin-600.css"),
      import("@fontsource/dm-sans/latin-700.css"),
      import("@fontsource/dm-sans/latin-800.css"),
    ]),
  fraunces: () =>
    Promise.all([
      import("@fontsource/fraunces/latin-400.css"),
      import("@fontsource/fraunces/latin-500.css"),
      import("@fontsource/fraunces/latin-600.css"),
      import("@fontsource/fraunces/latin-700.css"),
      import("@fontsource/fraunces/latin-800.css"),
    ]),
  anek: () =>
    Promise.all([
      import("@fontsource-variable/anek-latin/wdth.css"),
      import("@fontsource-variable/anek-devanagari/wdth.css"),
      import("@fontsource-variable/anek-gujarati/wdth.css"),
    ]),
  mukta: () =>
    Promise.all([
      import("@fontsource/mukta/latin-400.css"),
      import("@fontsource/mukta/latin-600.css"),
      import("@fontsource/mukta/latin-700.css"),
      import("@fontsource/mukta/devanagari-400.css"),
      import("@fontsource/mukta/devanagari-600.css"),
      import("@fontsource/mukta-vaani/gujarati-400.css"),
      import("@fontsource/mukta-vaani/gujarati-600.css"),
    ]),
};

const requested = new Set<FontId>();

export function isFontId(value: unknown): value is FontId {
  return (
    typeof value === "string" && (FONT_IDS as readonly string[]).includes(value)
  );
}

/** Matches either a `FontId` slug or a legacy display name (e.g. `"Plus Jakarta Sans"`). */
export function resolveFontId(value: unknown): FontId | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  if (isFontId(trimmed)) return trimmed;

  const slugified = trimmed.replace(/\s+/g, "-");
  return isFontId(slugified) ? slugified : null;
}

export function loadFont(id: FontId): void {
  if (requested.has(id)) return;
  requested.add(id);
  LOADERS[id]().catch(() => {
    // Fall back to the system stack and allow a retry on the next theme change.
    requested.delete(id);
  });
}

export function preloadFonts(ids: readonly FontId[]): void {
  for (const id of ids) {
    loadFont(id);
  }
}
