import { requestJson } from "./apiClient";

export type ContactPhoneType = "mobile" | "landline" | "whatsapp";
export type ContactVisibility = "private" | "community_invited";
export type ContactImportFormat = "vcf" | "csv";
export type ContactImportItemStatus =
  | "new"
  | "duplicate_in_file"
  | "duplicate_existing";

export interface ContactPhoneEntry {
  number: string;
  type: ContactPhoneType;
}

export interface ContactInteraction {
  date?: string;
  note?: string;
  channel?: string;
}

export interface ContactItem {
  contactId: string;
  communityId: string;
  ownerUid: string;
  isExternalBusiness: boolean;
  linkedBusinessId?: string;
  fullName: string;
  designation?: string;
  companyName?: string;
  primaryPhone?: string;
  phones: ContactPhoneEntry[];
  emails: string[];
  websiteUrl?: string;
  city?: string;
  category?: string;
  metAt?: string;
  metDate?: string;
  notes?: string;
  tags: string[];
  recentInteractions: ContactInteraction[];
  visibility: ContactVisibility;
  customFields: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateContactInput {
  fullName: string;
  designation?: string;
  companyName?: string;
  primaryPhone?: string;
  phones?: ContactPhoneEntry[];
  emails?: string[];
  websiteUrl?: string;
  city?: string;
  category?: string;
  metAt?: string;
  metDate?: string;
  notes?: string;
  tags?: string[];
  visibility?: ContactVisibility;
  isExternalBusiness?: boolean;
  customFields?: Record<string, unknown>;
}

export type UpdateContactInput = Partial<CreateContactInput>;

export interface ListContactsQuery {
  q?: string;
  city?: string;
  tag?: string;
  linked?: boolean;
  page?: number;
  limit?: number;
  accessToken: string;
  signal?: AbortSignal;
}

export interface ContactListResponse {
  items: ContactItem[];
  total: number;
  page: number;
  limit: number;
}

export interface ParsedContactRecord {
  fullName: string;
  designation?: string;
  companyName?: string;
  primaryPhone?: string;
  phones: ContactPhoneEntry[];
  emails: string[];
  websiteUrl?: string;
  city?: string;
  category?: string;
  notes?: string;
  tags: string[];
}

export interface ClassifiedImportItem {
  record: ParsedContactRecord;
  status: ContactImportItemStatus;
}

export interface SkippedImportRow {
  row: number;
  reason: string;
}

export interface ImportContactsInput {
  format: ContactImportFormat;
  content: string;
  tags?: string[];
  metAt?: string;
  dryRun: boolean;
}

export interface ImportContactsResult {
  dryRun: boolean;
  summary: {
    parsed: number;
    imported: number;
    duplicateExisting: number;
    duplicateInFile: number;
    skipped: number;
  };
  items: ClassifiedImportItem[];
  skipped: SkippedImportRow[];
}

export async function listContacts({
  q,
  city,
  tag,
  linked,
  page = 1,
  limit = 20,
  accessToken,
  signal,
}: ListContactsQuery): Promise<ContactListResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (q) params.set("q", q);
  if (city) params.set("city", city);
  if (tag) params.set("tag", tag);
  if (linked !== undefined) params.set("linked", String(linked));

  return requestJson<ContactListResponse>(
    `/api/contacts?${params.toString()}`,
    { method: "GET", accessToken, signal },
  );
}

export async function getContactById(
  accessToken: string,
  contactId: string,
  signal?: AbortSignal,
): Promise<ContactItem> {
  const response = await requestJson<{ contact: ContactItem }>(
    `/api/contacts/${encodeURIComponent(contactId)}`,
    { method: "GET", accessToken, signal },
  );
  return response.contact;
}

export async function createContact(
  accessToken: string,
  input: CreateContactInput,
  signal?: AbortSignal,
): Promise<ContactItem> {
  const response = await requestJson<{ contact: ContactItem }>(
    "/api/contacts",
    { method: "POST", body: input, accessToken, signal },
  );
  return response.contact;
}

export async function updateContact(
  accessToken: string,
  contactId: string,
  input: UpdateContactInput,
  signal?: AbortSignal,
): Promise<ContactItem> {
  const response = await requestJson<{ contact: ContactItem }>(
    `/api/contacts/${encodeURIComponent(contactId)}`,
    { method: "PATCH", body: input, accessToken, signal },
  );
  return response.contact;
}

export async function deleteContact(
  accessToken: string,
  contactId: string,
  signal?: AbortSignal,
): Promise<{ deleted: true }> {
  return requestJson<{ deleted: true }>(
    `/api/contacts/${encodeURIComponent(contactId)}`,
    { method: "DELETE", accessToken, signal },
  );
}

export async function importContacts(
  accessToken: string,
  input: ImportContactsInput,
  signal?: AbortSignal,
): Promise<ImportContactsResult> {
  return requestJson<ImportContactsResult>("/api/contacts/import", {
    method: "POST",
    body: input,
    accessToken,
    signal,
  });
}
