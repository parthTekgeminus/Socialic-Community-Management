import { create } from "zustand";
import { applyTheme } from "../theme/applyTheme";
import { resolveTheme } from "../theme/resolveTheme";
import type { ResolvedTheme } from "../theme/types";
import type { TenantBranding } from "../types/tenant";

interface ThemeState {
  branding: TenantBranding | null;
  /** Gallery preview. Not saved anywhere; cleared on reload. */
  previewId: string | null;
  resolved: ResolvedTheme;
  syncFromBranding: (branding: TenantBranding | null) => void;
  setPreview: (presetId: string | null) => void;
}

/** In development, `?theme=midnight` previews a preset without the gallery. */
function initialPreview(): string | null {
  if (!import.meta.env.DEV || typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("theme");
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
      const resolved = resolveTheme(get().branding, presetId);
      applyTheme(resolved);
      set({ previewId: presetId, resolved });
    },
  };
});
