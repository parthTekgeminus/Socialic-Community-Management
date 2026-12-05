import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  fetchTenantBootstrap,
  resolveDevTenantSlug,
} from "../services/tenantApi";
import type { PublicTenant } from "../types/tenant";

const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const DEFAULT_PRIMARY = "#1E3A8A";
const DEFAULT_ACCENT = "#F59E0B";

function safeHexColor(value: string | undefined, fallback: string): string {
  return value && HEX_COLOR_REGEX.test(value) ? value : fallback;
}

export function applyTenantBranding(tenant: PublicTenant | null): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  if (!tenant) {
    root.style.removeProperty("--tenant-primary");
    root.style.removeProperty("--tenant-accent");
    document.title = "Socialic";
    return;
  }

  root.style.setProperty(
    "--tenant-primary",
    safeHexColor(tenant.branding.primaryColor, DEFAULT_PRIMARY),
  );
  root.style.setProperty(
    "--tenant-accent",
    safeHexColor(tenant.branding.accentColor, DEFAULT_ACCENT),
  );
  document.title = `${tenant.branding.name} — Socialic`;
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
