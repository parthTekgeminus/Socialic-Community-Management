import type { PublicTenant } from "../types/tenant";

export function resolveDevTenantSlug(): string | undefined {
  if (!import.meta.env.DEV) {
    return undefined;
  }

  const hostname = window.location.hostname.toLowerCase();
  if (hostname.endsWith(".localhost")) {
    const slug = hostname.slice(0, -".localhost".length);
    return slug || undefined;
  }

  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return import.meta.env.VITE_TENANT_SLUG || "jsgif";
  }

  return undefined;
}

export async function fetchTenantBootstrap(
  signal?: AbortSignal,
): Promise<PublicTenant> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  const devSlug = resolveDevTenantSlug();
  if (devSlug) {
    headers["x-tenant-slug"] = devSlug;
  }

  const response = await fetch("/api/tenant/bootstrap", {
    method: "GET",
    headers,
    // Settings can change, so never show a copy the browser kept.
    cache: "no-cache",
    signal,
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `Expected JSON from /api/tenant/bootstrap, received HTTP ${response.status}`,
    );
  }

  const payload = (await response.json()) as PublicTenant & { error?: string };
  if (!response.ok) {
    throw new Error(
      payload.error ?? `Failed to load community (HTTP ${response.status})`,
    );
  }

  return payload;
}
