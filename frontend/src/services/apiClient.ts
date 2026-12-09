import { resolveDevTenantSlug } from "./tenantApi";

export interface ApiValidationIssue {
  path: string;
  message: string;
}

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly issues: ApiValidationIssue[];

  constructor(
    status: number,
    message: string,
    code?: string,
    issues: ApiValidationIssue[] = [],
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

export interface RequestJsonOptions {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  accessToken?: string | null;
  includeCredentials?: boolean;
  signal?: AbortSignal;
}

export async function requestJson<T>(
  url: string,
  options: RequestJsonOptions,
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const devSlug = resolveDevTenantSlug();

  if (devSlug) headers["x-tenant-slug"] = devSlug;
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    method: options.method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: options.includeCredentials ? "include" : "same-origin",
    signal: options.signal,
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new ApiRequestError(
      response.status,
      `Expected JSON from ${url}, received HTTP ${response.status}`,
    );
  }

  const data = (await response.json()) as {
    error?: string;
    code?: string;
    issues?: ApiValidationIssue[];
  } & T;

  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      data.error ?? `Request failed (HTTP ${response.status})`,
      data.code,
      data.issues,
    );
  }

  return data;
}

export function getApiErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof ApiRequestError) {
    if (error.issues.length > 0) {
      return error.issues.map((issue) => issue.message).join(" ");
    }
    return error.message;
  }
  return error instanceof Error ? error.message : fallback;
}
