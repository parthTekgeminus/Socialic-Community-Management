import type {
  AuthSessionResponse,
  OtpRequestResponse,
  PublicUser,
} from "../types/auth";
import { requestJson } from "./apiClient";

export { ApiRequestError } from "./apiClient";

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
