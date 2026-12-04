import type { HealthResponse } from "../types/health";

export async function fetchBackendHealth(
  signal?: AbortSignal,
): Promise<HealthResponse> {
  const response = await fetch("/api/health", {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `Expected JSON from /api/health, received HTTP ${response.status}`,
    );
  }

  const data = (await response.json()) as HealthResponse;
  return data;
}
