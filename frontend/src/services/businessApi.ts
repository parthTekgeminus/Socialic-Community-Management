import { requestJson } from "./apiClient";

export interface BusinessAddressInput {
  label: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  pin: string;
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

export type PublicationStatus = "pending_review" | "published";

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
