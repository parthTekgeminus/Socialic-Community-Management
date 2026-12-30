import type { AuthSessionResponse } from "../types/auth";
import { requestJson } from "./apiClient";

export interface BusinessAddressInput {
  label: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  pin: string;
  landline?: string;
  googleMapsUrl?: string;
}

export interface CreateBusinessInput {
  businessName: string;
  category: string;
  subCategory?: string;
  entityType: string;
  tagline?: string;
  description?: string;
  websiteUrl?: string;
  specialities: string[];
  keywords: string[];
  hideOwnerInfo: boolean;
  ownerContact: {
    name: string;
    phone: string;
    email?: string;
  };
  phones: { number: string; type: "mobile" | "landline" | "whatsapp" }[];
  emails: string[];
  addresses: BusinessAddressInput[];
  customFields: Record<string, unknown>;
}

export type UpdateBusinessInput = Partial<CreateBusinessInput>;

export type PublicationStatus = "pending_review" | "published";
export type BusinessListedVia =
  | "self"
  | "community_admin"
  | "phonebook_import";
export type BusinessClaimStatus = "claimed" | "unclaimed";

export interface ConsentNoticeResult {
  sent: boolean;
  provider: string;
}

export interface CreateBusinessOnBehalfInput extends CreateBusinessInput {
  listedVia: "community_admin" | "phonebook_import";
  referredByUid?: string;
  linkedContactId?: string;
}

export interface CreateBusinessOnBehalfResponse {
  business: BusinessDirectoryItem;
  consentNotice: ConsentNoticeResult;
}

export interface ClaimOtpRequestResponse {
  challengeId: string;
  expiresAt: string;
  provider: string;
  maskedPhone: string;
}

export interface ClaimOtpVerifyResponse extends AuthSessionResponse {
  business: BusinessDirectoryItem;
}

export interface CreatedBusiness {
  businessId: string;
  businessName: string;
  category: string;
  entityType: string;
  publicationStatus: PublicationStatus;
}

export interface BusinessDirectoryAddress {
  label: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  pin: string;
  landline?: string;
  googleMapsUrl?: string;
}

export interface BusinessPhoneEntry {
  number: string;
  type: "mobile" | "landline" | "whatsapp";
}

export interface BusinessDirectoryItem {
  businessId: string;
  ownerUid?: string;
  listedByUid?: string;
  listedVia?: BusinessListedVia;
  referredByUid?: string;
  claimStatus?: BusinessClaimStatus;
  claimedAt?: string;
  businessName: string;
  category: string;
  subCategory?: string;
  entityType: string;
  tagline?: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  isVerified: boolean;
  publicationStatus: PublicationStatus;
  verifiedName?: string;
  specialities: string[];
  keywords: string[];
  hideOwnerInfo: boolean;
  ownerContact?: {
    name: string;
    phone: string;
    email?: string;
  };
  phones: BusinessPhoneEntry[];
  emails: string[];
  addresses: BusinessDirectoryAddress[];
  customFields: Record<string, unknown>;
}

export async function getBusinessById(
  businessId: string,
  accessToken?: string | null,
  signal?: AbortSignal,
): Promise<BusinessDirectoryItem> {
  const response = await requestJson<{ business: BusinessDirectoryItem }>(
    `/api/businesses/${encodeURIComponent(businessId)}`,
    {
      method: "GET",
      accessToken,
      signal,
    },
  );
  return response.business;
}

export async function createBusiness(
  accessToken: string,
  input: CreateBusinessInput,
  signal?: AbortSignal,
): Promise<CreatedBusiness> {
  const response = await requestJson<{ business: CreatedBusiness }>(
    "/api/businesses",
    {
      method: "POST",
      body: input,
      accessToken,
      signal,
    },
  );
  return response.business;
}

export async function createBusinessOnBehalf(
  accessToken: string,
  input: CreateBusinessOnBehalfInput,
  signal?: AbortSignal,
): Promise<CreateBusinessOnBehalfResponse> {
  return requestJson<CreateBusinessOnBehalfResponse>(
    "/api/businesses/on-behalf",
    {
      method: "POST",
      body: input,
      accessToken,
      signal,
    },
  );
}

export async function requestBusinessClaimOtp(
  businessId: string,
  signal?: AbortSignal,
): Promise<ClaimOtpRequestResponse> {
  return requestJson<ClaimOtpRequestResponse>(
    `/api/businesses/${encodeURIComponent(businessId)}/claim/request`,
    {
      method: "POST",
      signal,
    },
  );
}

export async function verifyBusinessClaimOtp(
  businessId: string,
  payload: { challengeId: string; otp: string },
  signal?: AbortSignal,
): Promise<ClaimOtpVerifyResponse> {
  return requestJson<ClaimOtpVerifyResponse>(
    `/api/businesses/${encodeURIComponent(businessId)}/claim/verify`,
    {
      method: "POST",
      body: payload,
      includeCredentials: true,
      signal,
    },
  );
}

export async function updateBusiness(
  accessToken: string,
  businessId: string,
  input: UpdateBusinessInput,
  signal?: AbortSignal,
): Promise<BusinessDirectoryItem> {
  const response = await requestJson<{ business: BusinessDirectoryItem }>(
    `/api/businesses/${encodeURIComponent(businessId)}`,
    {
      method: "PATCH",
      body: input,
      accessToken,
      signal,
    },
  );
  return response.business;
}

export async function deleteBusiness(
  accessToken: string,
  businessId: string,
  signal?: AbortSignal,
): Promise<{ deleted: true; remainingCount: number }> {
  return requestJson<{ deleted: true; remainingCount: number }>(
    `/api/businesses/${encodeURIComponent(businessId)}`,
    {
      method: "DELETE",
      accessToken,
      signal,
    },
  );
}

export interface ReviewQueue {
  pending: BusinessDirectoryItem[];
  renamed: BusinessDirectoryItem[];
  total: number;
}

export interface ReviewInput {
  action: "approve" | "give_tick" | "remove_tick";
  /** The name the admin saw, so a newer name never gets the tick. */
  businessName: string;
}

export async function getReviewQueue(
  accessToken: string,
  signal?: AbortSignal,
): Promise<ReviewQueue> {
  return requestJson<ReviewQueue>("/api/businesses/review", {
    method: "GET",
    accessToken,
    signal,
  });
}

export async function reviewBusiness(
  accessToken: string,
  businessId: string,
  input: ReviewInput,
): Promise<BusinessDirectoryItem> {
  const response = await requestJson<{ business: BusinessDirectoryItem }>(
    `/api/businesses/${encodeURIComponent(businessId)}/review`,
    { method: "POST", body: input, accessToken },
  );
  return response.business;
}

export interface BusinessDirectoryQuery {
  q?: string;
  category?: string;
  city?: string;
  mine?: boolean;
  page?: number;
  limit?: number;
  accessToken?: string | null;
  signal?: AbortSignal;
}

export interface BusinessListResponse {
  items: BusinessDirectoryItem[];
  total: number;
  page: number;
  limit: number;
}

export async function listBusinesses({
  q,
  category,
  city,
  mine,
  page = 1,
  limit = 12,
  accessToken,
  signal,
}: BusinessDirectoryQuery): Promise<BusinessListResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (city) params.set("city", city);
  if (mine) params.set("mine", "true");

  return requestJson<BusinessListResponse>(
    `/api/businesses?${params.toString()}`,
    { method: "GET", accessToken, signal },
  );
}
