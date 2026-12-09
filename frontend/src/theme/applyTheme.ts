import { loadFont } from "./fonts";
import type { ResolvedTheme } from "./types";

/** Writes a resolved theme to :root and starts loading its fonts. */
export function applyTheme(theme: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  for (const [name, value] of Object.entries(theme.vars)) {
    root.style.setProperty(name, value);
  }
  root.style.colorScheme = theme.scheme;
  root.dataset.theme = theme.presetId;

  theme.fonts.forEach(loadFont);

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme.vars["--c-bg"]);
}
