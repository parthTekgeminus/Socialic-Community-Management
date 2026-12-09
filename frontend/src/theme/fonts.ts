import type { FontId } from "./types";

export const FONT_STACKS: Record<FontId, string> = {
  cabin: '"Cabin", Helvetica, Arial, sans-serif',
  inter: '"Inter", Helvetica, Arial, sans-serif',
};

// Each font is a separate chunk, so a community only downloads the one it uses.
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
};

const requested = new Set<FontId>();

export function loadFont(id: FontId): void {
  if (requested.has(id)) return;
  requested.add(id);
  LOADERS[id]().catch(() => {
    // Fall back to the system stack and allow a retry on the next theme change.
    requested.delete(id);
  });
}
