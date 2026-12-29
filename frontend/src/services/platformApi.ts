import { ApiRequestError } from "./apiClient";
import type { CommunityKind, PublicTenant } from "../types/tenant";

export interface PublicCommunitySummary {
  communityId: string;
  slug: string;
  kind: CommunityKind;
  name: string;
  tagline: string;
  themeId: string;
  hasChapters: boolean;
  publicDirectory: boolean;
  signInUrl: string;
}

export interface PlatformOtpResponse {
  challengeId: string;
  phone: string;
  expiresAt: string;
  provider: string;
}

export interface CommunitySignupInput {
  challengeId: string;
  phone: string;
  otp: string;
  kind: CommunityKind;
  name: string;
  slug: string;
  tagline?: string;
  firstName?: string;
  lastName?: string;
  themeId?: string;
  hasChapters?: boolean;
  chapterLabel?: string;
  requireAdminApproval?: boolean;
  publicDirectory?: boolean;
}

export interface CommunitySignupResponse {
  community: PublicTenant;
  admin: {
    uid: string;
    phone: string;
    role: string;
  };
  redirectUrl: string;
}

async function platformRequest<T>(
  url: string,
  options: { method: "GET" | "POST"; body?: unknown; signal?: AbortSignal },
): Promise<T> {
  const response = await fetch(url, {
    method: options.method,
    headers: {
      Accept: "application/json",
      ...(options.body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  const data = (await response.json().catch(() => ({}))) as T & {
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

export async function listPublicCommunities(
  signal?: AbortSignal,
): Promise<PublicCommunitySummary[]> {
  const data = await platformRequest<{ items: PublicCommunitySummary[] }>(
    "/api/platform/communities",
    { method: "GET", signal },
  );
  return data.items;
}

export async function requestPlatformOtp(
  phone: string,
): Promise<PlatformOtpResponse> {
  return platformRequest<PlatformOtpResponse>("/api/platform/otp/request", {
    method: "POST",
    body: { phone },
  });
}

export async function signupCommunity(
  input: CommunitySignupInput,
): Promise<CommunitySignupResponse> {
  return platformRequest<CommunitySignupResponse>(
    "/api/platform/communities/signup",
    {
      method: "POST",
      body: input,
    },
  );
}
