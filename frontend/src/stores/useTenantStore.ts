import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  fetchTenantBootstrap,
  resolveDevTenantSlug,
} from "../services/tenantApi";
import type { PublicTenant } from "../types/tenant";
import { useThemeStore } from "./useThemeStore";

export function applyTenantBranding(tenant: PublicTenant | null): void {
  useThemeStore.getState().syncFromBranding(tenant?.branding ?? null);
  if (typeof document === "undefined") return;
  document.title =
    tenant && tenant.branding.name !== "Socialic"
      ? `${tenant.branding.name} — Socialic`
      : "Socialic";
}

function getTenantStorageKey(): string {
  if (typeof window === "undefined") return "socialic-tenant";
  const scope =
    resolveDevTenantSlug() ?? window.location.hostname.toLowerCase();
  return `socialic-tenant:${scope}`;
}

interface TenantState {
  tenant: PublicTenant | null;
  loading: boolean;
  error: string | null;
  bootstrap: () => Promise<void>;
  /** Use the settings an admin has just saved. */
  setTenant: (tenant: PublicTenant) => void;
}

let activeController: AbortController | null = null;

export const useTenantStore = create<TenantState>()(
  persist(
    (set, get) => ({
      tenant: null,
      loading: true,
      error: null,

      bootstrap: async () => {
        activeController?.abort();
        const controller = new AbortController();
        activeController = controller;

        // keep showing cached tenant on background revalidation to avoid flicker.
        set({ loading: !get().tenant, error: null });

        try {
          const data = await fetchTenantBootstrap(controller.signal);
          if (controller.signal.aborted) return;

          applyTenantBranding(data);
          set({ tenant: data, loading: false, error: null });
        } catch (err) {
          if (
            controller.signal.aborted ||
            (err instanceof DOMException && err.name === "AbortError")
          ) {
            return;
          }
          const message =
            err instanceof Error
              ? err.message
              : "Failed to load community config";
          applyTenantBranding(null);
          set({ tenant: null, loading: false, error: message });
        }
      },
      setTenant: (tenant) => {
        activeController?.abort();
        applyTenantBranding(tenant);
        set({ tenant, loading: false, error: null });
      },
    }),
    {
      name: getTenantStorageKey(),
      storage: createJSONStorage(() => localStorage),
      // Persist only public tenant metadata (never persist loading/error flags).
      partialize: (state) => ({ tenant: state.tenant }),
      onRehydrateStorage: () => (state) => {
        if (state?.tenant) {
          applyTenantBranding(state.tenant);
        }
      },
    },
  ),
);
