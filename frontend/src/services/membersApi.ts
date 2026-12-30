import type { UserRole } from "../types/auth";
import { requestJson } from "./apiClient";

export interface MemberCard {
  businessId: string;
  businessName: string;
  category: string;
  city: string;
}

export interface Member {
  /** Empty until they fill in their details. Only admins see those people. */
  name: string;
  designation: string;
  employer: string;
  role: UserRole;
  isYou: boolean;
  cards: MemberCard[];
  /** Only sent to admins. */
  uid?: string;
  /** Only sent to admins. */
  phone?: string;
}

export interface MemberListResponse {
  items: Member[];
  total: number;
  page: number;
  limit: number;
}

export function listMembers(
  accessToken: string,
  { q, page }: { q: string; page: number },
  signal?: AbortSignal,
): Promise<MemberListResponse> {
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (q) params.set("q", q);
  return requestJson<MemberListResponse>(`/api/members?${params.toString()}`, {
    method: "GET",
    accessToken,
    signal,
  });
}

export function updateMemberRole(
  accessToken: string,
  uid: string,
  role: "member" | "community_admin",
): Promise<unknown> {
  return requestJson(`/api/members/${encodeURIComponent(uid)}/role`, {
    method: "PATCH",
    accessToken,
    body: { role },
  });
}