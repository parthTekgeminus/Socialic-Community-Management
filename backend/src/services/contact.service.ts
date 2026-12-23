import crypto from "node:crypto";
import { z } from "zod";
import type { ICommunity } from "../models/community.model";
import { ContactModel, type IContact } from "../models/contact.model";
import { scopeByOwner } from "../repositories/tenant-scope";
import { AppError, isMongoDuplicateKeyError } from "../utils/errors";
import { normalizePhoneE164 } from "./auth.service";
import {
  parsePhonebookImport,
  tryNormalizePhone,
  type ParsedContactRecord,
  type SkippedImportRow,
} from "./contact-import.service";
import { validateTenantCustomFields } from "./profile.service";

const PhoneEntrySchema = z.object({
  number: z.string().trim().min(5).max(24),
  type: z.enum(["mobile", "landline", "whatsapp"]).default("mobile"),
});

export const CreateContactSchema = z.object({
  fullName: z.string().trim().min(1, "Contact name is required").max(120),
  designation: z.string().trim().max(100).optional(),
  companyName: z.string().trim().max(160).optional(),
  primaryPhone: z.string().trim().max(24).optional(),
  phones: z.array(PhoneEntrySchema).max(10).default([]),
  emails: z
    .array(z.string().trim().email("Invalid email address"))
    .max(5)
    .default([]),
  websiteUrl: z
    .union([z.string().trim().url("Invalid website URL"), z.literal("")])
    .optional(),
  city: z.string().trim().max(80).optional(),
  category: z.string().trim().max(100).optional(),
  metAt: z.string().trim().max(120).optional(),
  metDate: z.coerce.date().optional(),
  notes: z.string().trim().max(2000).optional(),
  tags: z.array(z.string().trim().min(1)).max(20).default([]),
  visibility: z.enum(["private", "community_invited"]).default("private"),
  isExternalBusiness: z.boolean().default(true),
  customFields: z.record(z.unknown()).default({}),
});

export const UpdateContactSchema = CreateContactSchema.partial();

export const ListContactsQuerySchema = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  tag: z.string().trim().min(1).max(60).optional(),
  linked: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const ImportContactsSchema = z.object({
  format: z.enum(["vcf", "csv"]),
  content: z.string().min(1, "Import file content is required").max(1_500_000),
  tags: z.array(z.string().trim().min(1)).max(20).default([]),
  metAt: z.string().trim().max(120).optional(),
  dryRun: z.boolean().default(false),
});

export type CreateContactInput = z.infer<typeof CreateContactSchema>;
export type UpdateContactInput = z.infer<typeof UpdateContactSchema>;
export type ImportContactsInput = z.infer<typeof ImportContactsSchema>;

export interface PublicContactDto {
  contactId: string;
  communityId: string;
  ownerUid: string;
  isExternalBusiness: boolean;
  linkedBusinessId?: string;
  fullName: string;
  designation?: string;
  companyName?: string;
  primaryPhone?: string;
  phones: IContact["phones"];
  emails: string[];
  websiteUrl?: string;
  city?: string;
  category?: string;
  metAt?: string;
  metDate?: Date;
  notes?: string;
  tags: string[];
  recentInteractions: IContact["recentInteractions"];
  visibility: IContact["visibility"];
  customFields: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

export function sanitizeContact(contact: IContact): PublicContactDto {
  return {
    contactId: contact.contactId,
    communityId: contact.communityId,
    ownerUid: contact.ownerUid,
    isExternalBusiness: contact.isExternalBusiness,
    linkedBusinessId: contact.linkedBusinessId,
    fullName: contact.fullName,
    designation: contact.designation,
    companyName: contact.companyName,
    primaryPhone: contact.primaryPhone,
    phones: contact.phones,
    emails: contact.emails,
    websiteUrl: contact.websiteUrl,
    city: contact.city,
    category: contact.category,
    metAt: contact.metAt,
    metDate: contact.metDate,
    notes: contact.notes,
    tags: contact.tags,
    recentInteractions: contact.recentInteractions,
    visibility: contact.visibility,
    customFields: contact.customFields,
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeOptionalPrimaryPhone(raw?: string): string | undefined {
  if (!raw || !raw.trim()) return undefined;
  return normalizePhoneE164(raw);
}

export interface ContactUpdateOps {
  $set?: Record<string, unknown>;
  $unset?: Record<string, 1>;
}

const OPTIONAL_CLEARED_CONTACT_STRINGS = [
  "designation",
  "companyName",
  "websiteUrl",
  "city",
  "category",
  "metAt",
  "notes",
] as const;

export function buildContactUpdateOps(
  input: UpdateContactInput,
  contactFieldSpecs: Parameters<typeof validateTenantCustomFields>[0],
): ContactUpdateOps {
  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (input.fullName !== undefined) setFields.fullName = input.fullName;

  if (input.primaryPhone !== undefined) {
    const normalized = normalizeOptionalPrimaryPhone(input.primaryPhone);
    if (normalized) {
      setFields.primaryPhone = normalized;
    } else {
      unsetFields.primaryPhone = 1;
    }
  }

  for (const field of OPTIONAL_CLEARED_CONTACT_STRINGS) {
    const value = input[field];
    if (value === undefined) continue;
    if (value === "") {
      unsetFields[field] = 1;
    } else {
      setFields[field] = value;
    }
  }

  if (input.phones !== undefined) setFields.phones = input.phones;
  if (input.emails !== undefined) {
    setFields.emails = input.emails.map((e) => e.toLowerCase());
  }
  if (input.metDate !== undefined) setFields.metDate = input.metDate;
  if (input.tags !== undefined) setFields.tags = [...new Set(input.tags)];
  if (input.visibility !== undefined) setFields.visibility = input.visibility;
  if (input.isExternalBusiness !== undefined) {
    setFields.isExternalBusiness = input.isExternalBusiness;
  }
  if (input.customFields !== undefined) {
    setFields.customFields = validateTenantCustomFields(
      contactFieldSpecs,
      input.customFields,
    );
  }

  const ops: ContactUpdateOps = {};
  if (Object.keys(setFields).length > 0) ops.$set = setFields;
  if (Object.keys(unsetFields).length > 0) ops.$unset = unsetFields;
  return ops;
}

export async function listContacts(params: {
  communityId: string;
  ownerUid: string;
  q?: string;
  city?: string;
  tag?: string;
  linked?: boolean;
  page?: number;
  limit?: number;
}): Promise<{
  items: PublicContactDto[];
  total: number;
  page: number;
  limit: number;
}> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const filter: Record<string, unknown> = {};

  if (params.city) {
    filter.city = { $regex: new RegExp(escapeRegExp(params.city), "i") };
  }
  if (params.tag) filter.tags = params.tag;
  if (params.linked === true) {
    filter.linkedBusinessId = { $type: "string" };
  } else if (params.linked === false) {
    filter.linkedBusinessId = { $exists: false };
  }
  if (params.q) {
    const pattern = new RegExp(escapeRegExp(params.q), "i");
    filter.$or = [
      { fullName: pattern },
      { companyName: pattern },
      { designation: pattern },
      { primaryPhone: pattern },
      { emails: pattern },
      { city: pattern },
      { tags: pattern },
      { notes: pattern },
    ];
  }

  const scoped = scopeByOwner(params.communityId, params.ownerUid, filter);
  const [docs, total] = await Promise.all([
    ContactModel.find(scoped)
      .sort({ updatedAt: -1, fullName: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<IContact[]>()
      .exec(),
    ContactModel.countDocuments(scoped).exec(),
  ]);

  return {
    items: docs.map(sanitizeContact),
    total,
    page,
    limit,
  };
}

export async function getContactById(params: {
  communityId: string;
  ownerUid: string;
  contactId: string;
}): Promise<PublicContactDto> {
  const doc = await ContactModel.findOne(
    scopeByOwner(params.communityId, params.ownerUid, {
      contactId: params.contactId,
    }),
  )
    .lean<IContact>()
    .exec();

  if (!doc) {
    throw new AppError(404, "CONTACT_NOT_FOUND", "Contact not found");
  }
  return sanitizeContact(doc);
}

export async function createContact(params: {
  tenant: ICommunity;
  ownerUid: string;
  input: CreateContactInput;
}): Promise<PublicContactDto> {
  const { tenant, ownerUid, input } = params;
  const primaryPhone = normalizeOptionalPrimaryPhone(input.primaryPhone);
  const customFields = validateTenantCustomFields(
    tenant.dataSchemas.contactFields,
    input.customFields,
  );

  try {
    const created = await ContactModel.create({
      contactId: `cnt_${crypto.randomUUID()}`,
      communityId: tenant.communityId,
      ownerUid,
      isExternalBusiness: input.isExternalBusiness,
      fullName: input.fullName,
      designation: input.designation || undefined,
      companyName: input.companyName || undefined,
      primaryPhone,
      phones: input.phones,
      emails: input.emails.map((e) => e.toLowerCase()),
      websiteUrl: input.websiteUrl || undefined,
      city: input.city || undefined,
      category: input.category || undefined,
      metAt: input.metAt || undefined,
      metDate: input.metDate,
      notes: input.notes || undefined,
      tags: [...new Set(input.tags)],
      visibility: input.visibility,
      customFields,
    });
    return sanitizeContact(created.toObject());
  } catch (err) {
    if (isMongoDuplicateKeyError(err)) {
      throw new AppError(
        409,
        "DUPLICATE_CONTACT",
        "A contact with this phone number already exists in your phonebook",
      );
    }
    throw err;
  }
}

export async function updateContact(params: {
  tenant: ICommunity;
  ownerUid: string;
  contactId: string;
  input: UpdateContactInput;
}): Promise<PublicContactDto> {
  const { tenant, ownerUid, contactId, input } = params;
  const updateOps = buildContactUpdateOps(
    input,
    tenant.dataSchemas.contactFields,
  );

  if (!updateOps.$set && !updateOps.$unset) {
    return getContactById({
      communityId: tenant.communityId,
      ownerUid,
      contactId,
    });
  }

  try {
    const updated = await ContactModel.findOneAndUpdate(
      scopeByOwner(tenant.communityId, ownerUid, { contactId }),
      updateOps,
      { returnDocument: "after" },
    )
      .lean<IContact>()
      .exec();

    if (!updated) {
      throw new AppError(404, "CONTACT_NOT_FOUND", "Contact not found");
    }
    return sanitizeContact(updated);
  } catch (err) {
    if (isMongoDuplicateKeyError(err)) {
      throw new AppError(
        409,
        "DUPLICATE_CONTACT",
        "A contact with this phone number already exists in your phonebook",
      );
    }
    throw err;
  }
}

export async function deleteContact(params: {
  communityId: string;
  ownerUid: string;
  contactId: string;
}): Promise<{ deleted: true }> {
  const result = await ContactModel.deleteOne(
    scopeByOwner(params.communityId, params.ownerUid, {
      contactId: params.contactId,
    }),
  ).exec();

  if (result.deletedCount === 0) {
    throw new AppError(404, "CONTACT_NOT_FOUND", "Contact not found");
  }
  return { deleted: true };
}

export type ImportItemStatus =
  | "new"
  | "duplicate_in_file"
  | "duplicate_existing";

export interface ClassifiedImportItem {
  record: ParsedContactRecord;
  status: ImportItemStatus;
}

/** Pure duplicate classifier used by both dry-run previews and real imports. */
export function classifyImportDuplicates(
  records: ParsedContactRecord[],
  existingPhones: Iterable<string>,
): ClassifiedImportItem[] {
  const existingSet = new Set<string>();
  for (const phone of existingPhones) {
    existingSet.add(tryNormalizePhone(phone) ?? phone.trim());
  }

  const seenInFile = new Set<string>();
  return records.map((record) => {
    const key = record.primaryPhone
      ? (tryNormalizePhone(record.primaryPhone) ?? record.primaryPhone.trim())
      : null;

    if (!key) {
      return { record, status: "new" };
    }
    if (existingSet.has(key)) {
      return { record, status: "duplicate_existing" };
    }
    if (seenInFile.has(key)) {
      return { record, status: "duplicate_in_file" };
    }
    seenInFile.add(key);
    return { record, status: "new" };
  });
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

export async function importContacts(params: {
  tenant: ICommunity;
  ownerUid: string;
  input: ImportContactsInput;
}): Promise<ImportContactsResult> {
  const { tenant, ownerUid, input } = params;
  const parsed = parsePhonebookImport(input.format, input.content);

  const candidatePhones = [
    ...new Set(
      parsed.records
        .map((r) => r.primaryPhone)
        .filter((phone): phone is string => Boolean(phone)),
    ),
  ];

  const existingDocs =
    candidatePhones.length > 0
      ? await ContactModel.find(
          scopeByOwner(tenant.communityId, ownerUid, {
            primaryPhone: { $in: candidatePhones },
          }),
          { primaryPhone: 1 },
        )
          .lean<{ primaryPhone?: string }[]>()
          .exec()
      : [];

  const classified = classifyImportDuplicates(
    parsed.records,
    existingDocs
      .map((doc) => doc.primaryPhone)
      .filter((phone): phone is string => Boolean(phone)),
  );

  const toInsert = classified.filter((item) => item.status === "new");
  const duplicateExisting = classified.filter(
    (item) => item.status === "duplicate_existing",
  ).length;
  const duplicateInFile = classified.filter(
    (item) => item.status === "duplicate_in_file",
  ).length;

  let imported = 0;
  if (!input.dryRun && toInsert.length > 0) {
    const now = new Date();
    const docs = toInsert.map(({ record }) => ({
      contactId: `cnt_${crypto.randomUUID()}`,
      communityId: tenant.communityId,
      ownerUid,
      isExternalBusiness: true,
      fullName: record.fullName,
      designation: record.designation,
      companyName: record.companyName,
      primaryPhone: record.primaryPhone,
      phones: record.phones,
      emails: record.emails,
      websiteUrl: record.websiteUrl,
      city: record.city,
      category: record.category,
      metAt: input.metAt || undefined,
      metDate: input.metAt ? now : undefined,
      notes: record.notes,
      tags: [...new Set([...record.tags, ...input.tags])].slice(0, 20),
      recentInteractions: [],
      visibility: "private" as const,
      customFields: {},
    }));

    try {
      const inserted = await ContactModel.insertMany(docs, { ordered: false });
      imported = inserted.length;
    } catch (err) {
      // Partial success when concurrent imports hit the unique primaryPhone index.
      if (
        typeof err === "object" &&
        err !== null &&
        "insertedDocs" in err &&
        Array.isArray((err as { insertedDocs?: unknown }).insertedDocs)
      ) {
        imported = (err as { insertedDocs: unknown[] }).insertedDocs.length;
      } else {
        throw err;
      }
    }
  }

  return {
    dryRun: input.dryRun,
    summary: {
      parsed: parsed.records.length,
      imported,
      duplicateExisting,
      duplicateInFile,
      skipped: parsed.skipped.length,
    },
    items: classified,
    skipped: parsed.skipped,
  };
}
