export type UserRole = "member" | "community_admin" | "super_admin";

export interface PublicUser {
  uid: string;
  communityId: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  designation?: string;
  employer?: string;
  chapterId?: string;
  role: UserRole;
  isVerified: boolean;
  isProfileSubmitted: boolean;
  isBusinessSubmitted: boolean;
  customFields: Record<string, unknown>;
}

export interface OtpRequestResponse {
  challengeId: string;
  phone: string;
  expiresAt: string;
  provider: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: PublicUser;
}
