import type {
  AuthSessionResponse,
  OtpRequestResponse,
  PublicUser,
} from "../types/auth";
import { resolveDevTenantSlug } from "./tenantApi";

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(
  url: string,
  options: {
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    accessToken?: string;
    includeCredentials?: boolean;
    signal?: AbortSignal;
  },
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  const devSlug = resolveDevTenantSlug();
  if (devSlug) {
    headers["x-tenant-slug"] = devSlug;
  }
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

  const data = (await response.json()) as T & {
    error?: string;
    code?: string;
  };
  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      data.error ?? `Request failed (HTTP ${response.status})`,
      data.code,
    );
  }

  return data;
}

export function requestOtpApi(
  phone: string,
  signal?: AbortSignal,
): Promise<OtpRequestResponse> {
  return requestJson<OtpRequestResponse>("/api/auth/otp/request", {
    method: "POST",
    body: { phone },
    signal,
  });
}

export function verifyOtpApi(
  params: { challengeId: string; phone: string; otp: string },
  signal?: AbortSignal,
): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>("/api/auth/otp/verify", {
    method: "POST",
    body: params,
    includeCredentials: true,
    signal,
  });
}

export function refreshSessionApi(
  signal?: AbortSignal,
): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>("/api/auth/refresh", {
    method: "POST",
    includeCredentials: true,
    signal,
  });
}

export function logoutSessionApi(
  signal?: AbortSignal,
): Promise<{ loggedOut: boolean }> {
  return requestJson<{ loggedOut: boolean }>("/api/auth/logout", {
    method: "POST",
    includeCredentials: true,
    signal,
  });
}

export async function fetchCurrentUserApi(
  accessToken: string,
  signal?: AbortSignal,
): Promise<PublicUser> {
  const res = await requestJson<{ user: PublicUser }>("/api/auth/me", {
    method: "GET",
    accessToken,
    signal,
  });
  return res.user;
}