import type { PublicUser } from "../types/auth";
import { requestJson } from "./apiClient";

export interface UpdateProfileInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  email?: string;
  alternatePhone?: string;
  designation?: string;
  employer?: string;
  chapterId?: string;
  customFields: Record<string, unknown>;
}

export async function fetchMemberProfile(
  accessToken: string,
  signal?: AbortSignal,
): Promise<PublicUser> {
  const response = await requestJson<{ profile: PublicUser }>("/api/profile", {
    method: "GET",
    accessToken,
    signal,
  });
  return response.profile;
}

export async function updateMemberProfile(
  accessToken: string,
  input: UpdateProfileInput,
  signal?: AbortSignal,
): Promise<PublicUser> {
  const response = await requestJson<{ profile: PublicUser }>("/api/profile", {
    method: "PUT",
    body: input,
    accessToken,
    signal,
  });
  return response.profile;
}
