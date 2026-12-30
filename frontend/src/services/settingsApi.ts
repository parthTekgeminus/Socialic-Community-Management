import type { PublicTenant } from "../types/tenant";
import { requestJson } from "./apiClient";

/** What an admin can change after the community is made. */
export interface CommunitySettings {
  name: string;
  tagline: string;
  themeId: string;
  publicDirectory: boolean;
  requireAdminApproval: boolean;
  announcementText: string;
}

/** Send only what changed, so two admins don't undo each other's changes. */
export function updateCommunitySettings(
  accessToken: string,
  changes: Partial<CommunitySettings>,
): Promise<PublicTenant> {
  return requestJson<PublicTenant>("/api/tenant/settings", {
    method: "PATCH",
    accessToken,
    body: changes,
  });
}