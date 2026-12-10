import { create } from "zustand";
import { applyTheme } from "../theme/applyTheme";
import { isPresetId } from "../theme/presets";
import { resolveTheme } from "../theme/resolveTheme";
import type { ResolvedTheme } from "../theme/types";
import type { TenantBranding } from "../types/tenant";

const STORAGE_KEY = "socialic-theme-preview";

interface ThemeState {
  branding: TenantBranding | null;
  /** User-selected preset override, persisted in localStorage. */
  previewId: string | null;
  resolved: ResolvedTheme;
  syncFromBranding: (branding: TenantBranding | null) => void;
  setPreview: (presetId: string | null) => void;
}

/** Reads saved user theme choice, or dev `?theme=midnight` override. */
function initialPreview(): string | null {
  if (typeof window === "undefined") return null;
  if (import.meta.env.DEV) {
    const fromUrl = new URLSearchParams(window.location.search).get("theme");
    if (isPresetId(fromUrl)) return fromUrl;
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isPresetId(stored) ? stored : null;
  } catch {
    return null;
  }
}

export const useThemeStore = create<ThemeState>()((set, get) => {
  const previewId = initialPreview();
  const initial = resolveTheme(null, previewId);
  applyTheme(initial);

  return {
    branding: null,
    previewId,
    resolved: initial,

    syncFromBranding: (branding) => {
      const resolved = resolveTheme(branding, get().previewId);
      applyTheme(resolved);
      set({ branding, resolved });
    },

    setPreview: (presetId) => {
      const next = isPresetId(presetId) ? presetId : null;
      try {
        if (next) {
          window.localStorage.setItem(STORAGE_KEY, next);
        } else {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore quota or privacy-mode storage errors; theme updates in memory.
      }
      const resolved = resolveTheme(get().branding, next);
      applyTheme(resolved);
      set({ previewId: next, resolved });
    },
  };
});