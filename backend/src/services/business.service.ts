import crypto from "node:crypto";
import { z } from "zod";
import {
  BusinessModel,
  type BusinessPublicationStatus,
  type IBusiness,
} from "../models/business.model";
import type { ICommunity } from "../models/community.model";
import { UserModel, type IUser } from "../models/user.model";
import { scopeByTenant } from "../repositories/tenant-scope";
import { validateTenantCustomFields } from "./profile.service";
import { AppError } from "../utils/errors";

const PhoneEntrySchema = z.object({
  number: z.string().trim().min(5).max(24),
  type: z.enum(["mobile", "landline", "whatsapp"]).default("mobile"),
});

const AddressSchema = z.object({
  label: z.string().trim().min(1).max(60).default("Headquarters"),
  addressLine1: z.string().trim().min(1, "Address line 1 is required").max(200),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1, "City is required").max(80),
  state: z.string().trim().min(1, "State is required").max(80),
  country: z.string().trim().min(1, "Country is required").max(80),
  pin: z.string().trim().min(2).max(20),
  landline: z.string().trim().max(24).optional(),
  googleMapsUrl: z
    .union([z.string().trim().url("Invalid Google Maps URL"), z.literal("")])
    .optional(),
});

export const CreateBusinessSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(160),
  category: z.string().trim().min(1, "Category is required").max(100),
  subCategory: z.string().trim().max(100).optional(),
  entityType: z.string().trim().min(1, "Entity type is required").max(100),
  tagline: z.string().trim().max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  websiteUrl: z
    .union([z.string().trim().url("Invalid website URL"), z.literal("")])
    .optional(),
  specialities: z.array(z.string().trim().min(1)).max(30).default([]),
  keywords: z.array(z.string().trim().min(1)).max(50).default([]),
  hideOwnerInfo: z.boolean().default(false),
  ownerContact: z.object({
    name: z.string().trim().min(1, "Owner name is required").max(120),
    phone: z.string().trim().min(5, "Owner phone is required").max(24),
    email: z
      .union([z.string().trim().email("Invalid owner email"), z.literal("")])
      .optional(),
  }),
  phones: z.array(PhoneEntrySchema).max(10).default([]),
  emails: z
    .array(z.string().trim().email("Invalid business email"))
    .max(5)
    .default([]),
  addresses: z.array(AddressSchema).max(20).default([]),
  customFields: z.record(z.unknown()).default({}),
});

export const UpdateBusinessSchema = CreateBusinessSchema.partial();

export type CreateBusinessInput = z.infer<typeof CreateBusinessSchema>;
export type UpdateBusinessInput = z.infer<typeof UpdateBusinessSchema>;

export interface PublicBusinessDto {
  businessId: string;
  communityId: string;
  ownerUid: string;
  isVerified: boolean;
  publicationStatus: BusinessPublicationStatus;
  businessName: string;
  category: string;
  subCategory?: string;
  entityType: string;
  tagline?: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  specialities: string[];
  keywords: string[];
  hideOwnerInfo: boolean;
  ownerContact?: IBusiness["ownerContact"];
  phones: IBusiness["phones"];
  emails: string[];
  addresses: IBusiness["addresses"];
  customFields: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

export function sanitizeBusinessForViewer(
  business: IBusiness,
  viewer?: { uid: string; role: IUser["role"] },
): PublicBusinessDto {
  const isOwnerOrAdmin =
    Boolean(viewer) &&
    (viewer?.uid === business.ownerUid ||
      viewer?.role === "community_admin" ||
      viewer?.role === "super_admin");

  return {
    businessId: business.businessId,
    communityId: business.communityId,
    ownerUid: business.ownerUid,
    isVerified: business.isVerified,
    publicationStatus: business.publicationStatus ?? "published",
    businessName: business.businessName,
    category: business.category,
    subCategory: business.subCategory,
    entityType: business.entityType,
    tagline: business.tagline,
    description: business.description,
    logoUrl: business.logoUrl,
    websiteUrl: business.websiteUrl,
    specialities: business.specialities,
    keywords: business.keywords,
    hideOwnerInfo: business.hideOwnerInfo,
    ownerContact:
      !business.hideOwnerInfo || isOwnerOrAdmin
        ? business.ownerContact
        : undefined,
    phones: business.phones,
    emails: business.emails,
    addresses: business.addresses,
    customFields: business.customFields,
    createdAt: business.createdAt,
    updatedAt: business.updatedAt,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listBusinesses(params: {
  communityId: string;
  q?: string;
  category?: string;
  city?: string;
  ownerUid?: string;
  includePending?: boolean;
  page?: number;
  limit?: number;
  viewer?: { uid: string; role: IUser["role"] };
}): Promise<{
  items: PublicBusinessDto[];
  total: number;
  page: number;
  limit: number;
}> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 20));
  const filter: Record<string, unknown> = {};
  const andConditions: Record<string, unknown>[] = [];

  if (params.category) filter.category = params.category;
  if (params.city) {
    filter["addresses.city"] = {
      $regex: new RegExp(escapeRegExp(params.city), "i"),
    };
  }
  if (params.ownerUid) filter.ownerUid = params.ownerUid;
  if (!params.includePending) {
    andConditions.push({
      $or: [
        { publicationStatus: "published" },
        { publicationStatus: { $exists: false } },
      ],
    });
  }
  if (params.q) {
    const pattern = new RegExp(escapeRegExp(params.q), "i");
    andConditions.push({
      $or: [
        { businessName: pattern },
        { tagline: pattern },
        { description: pattern },
        { category: pattern },
        { subCategory: pattern },
        { specialities: pattern },
        { keywords: pattern },
        { "addresses.city": pattern },
      ],
    });
  }
  if (andConditions.length > 0) {
    filter.$and = andConditions;
  }

  const scopedFilter = scopeByTenant(params.communityId, filter);

  const [docs, total] = await Promise.all([
    BusinessModel.find(scopedFilter)
      .sort({ isVerified: -1, businessName: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<IBusiness[]>()
      .exec(),
    BusinessModel.countDocuments(scopedFilter).exec(),
  ]);

  return {
    items: docs.map((doc) => sanitizeBusinessForViewer(doc, params.viewer)),
    total,
    page,
    limit,
  };
}

export async function getBusinessById(params: {
  communityId: string;
  businessId: string;
  viewer?: { uid: string; role: IUser["role"] };
}): Promise<PublicBusinessDto> {
  const doc = await BusinessModel.findOne(
    scopeByTenant(params.communityId, { businessId: params.businessId }),
  )
    .lean<IBusiness>()
    .exec();

  if (!doc) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business listing not found");
  }

  const status = doc.publicationStatus ?? "published";
  const isOwnerOrAdmin =
    Boolean(params.viewer) &&
    (params.viewer?.uid === doc.ownerUid ||
      params.viewer?.role === "community_admin" ||
      params.viewer?.role === "super_admin");

  if (status === "pending_review" && !isOwnerOrAdmin) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business listing not found");
  }

  return sanitizeBusinessForViewer(doc, params.viewer);
}

export async function createBusiness(params: {
  tenant: ICommunity;
  ownerUid: string;
  input: CreateBusinessInput;
}): Promise<PublicBusinessDto> {
  const { tenant, ownerUid, input } = params;
  const validatedCustomFields = validateTenantCustomFields(
    tenant.dataSchemas.businessFields,
    input.customFields,
  );
  const publicationStatus: BusinessPublicationStatus = tenant.dependencies
    .requireAdminApproval
    ? "pending_review"
    : "published";

  const created = await BusinessModel.create({
    businessId: `biz_${crypto.randomUUID()}`,
    communityId: tenant.communityId,
    ownerUid,
    isVerified: false,
    publicationStatus,
    businessName: input.businessName,
    category: input.category,
    subCategory: input.subCategory || undefined,
    entityType: input.entityType,
    tagline: input.tagline || undefined,
    description: input.description || undefined,
    websiteUrl: input.websiteUrl || undefined,
    specialities: input.specialities,
    keywords: input.keywords,
    hideOwnerInfo: input.hideOwnerInfo,
    ownerContact: {
      name: input.ownerContact.name,
      phone: input.ownerContact.phone,
      email: input.ownerContact.email
        ? input.ownerContact.email.toLowerCase()
        : undefined,
    },
    phones: input.phones,
    emails: input.emails.map((e) => e.toLowerCase()),
    addresses: input.addresses.map((addr) => ({
      ...addr,
      googleMapsUrl: addr.googleMapsUrl || undefined,
    })),
    customFields: validatedCustomFields,
  });

  await UserModel.updateOne(
    scopeByTenant(tenant.communityId, { uid: ownerUid }),
    {
      $set: { isBusinessSubmitted: true },
    },
  ).exec();

  return sanitizeBusinessForViewer(created.toObject(), {
    uid: ownerUid,
    role: "member",
  });
}

export function assertCanManageBusiness(
  existing: IBusiness | null,
  actorUid: string,
  actorRole: IUser["role"],
  action: "edit" | "delete",
): IBusiness {
  if (!existing) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business listing not found");
  }

  const isPrivileged =
    existing.ownerUid === actorUid ||
    actorRole === "community_admin" ||
    actorRole === "super_admin";

  if (!isPrivileged) {
    throw new AppError(
      403,
      "FORBIDDEN",
      `You can only ${action} businesses that you own`,
    );
  }

  return existing;
}

export interface BusinessUpdateOps {
  $set?: Record<string, unknown>;
  $unset?: Record<string, 1>;
}

const OPTIONAL_CLEARED_STRING_FIELDS = [
  "subCategory",
  "tagline",
  "description",
  "websiteUrl",
] as const;

export function buildBusinessUpdateOps(
  input: UpdateBusinessInput,
  businessFieldSpecs: Parameters<typeof validateTenantCustomFields>[0],
): BusinessUpdateOps {
  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (input.businessName !== undefined) {
    setFields.businessName = input.businessName;
  }
  if (input.category !== undefined) setFields.category = input.category;
  if (input.entityType !== undefined) setFields.entityType = input.entityType;

  for (const field of OPTIONAL_CLEARED_STRING_FIELDS) {
    const value = input[field];
    if (value === undefined) continue;
    if (value === "") {
      unsetFields[field] = 1;
    } else {
      setFields[field] = value;
    }
  }

  if (input.specialities !== undefined) {
    setFields.specialities = input.specialities;
  }
  if (input.keywords !== undefined) setFields.keywords = input.keywords;
  if (input.hideOwnerInfo !== undefined) {
    setFields.hideOwnerInfo = input.hideOwnerInfo;
  }
  if (input.ownerContact !== undefined) {
    setFields.ownerContact = {
      name: input.ownerContact.name,
      phone: input.ownerContact.phone,
      email: input.ownerContact.email
        ? input.ownerContact.email.toLowerCase()
        : undefined,
    };
  }
  if (input.phones !== undefined) setFields.phones = input.phones;
  if (input.emails !== undefined) {
    setFields.emails = input.emails.map((e) => e.toLowerCase());
  }
  if (input.addresses !== undefined) {
    setFields.addresses = input.addresses.map((addr) => ({
      ...addr,
      addressLine2: addr.addressLine2 || undefined,
      landline: addr.landline || undefined,
      googleMapsUrl: addr.googleMapsUrl || undefined,
    }));
  }
  if (input.customFields !== undefined) {
    setFields.customFields = validateTenantCustomFields(
      businessFieldSpecs,
      input.customFields,
    );
  }

  const ops: BusinessUpdateOps = {};
  if (Object.keys(setFields).length > 0) ops.$set = setFields;
  if (Object.keys(unsetFields).length > 0) ops.$unset = unsetFields;
  return ops;
}

export async function updateBusiness(params: {
  tenant: ICommunity;
  businessId: string;
  actorUid: string;
  actorRole: IUser["role"];
  input: UpdateBusinessInput;
}): Promise<PublicBusinessDto> {
  const { tenant, businessId, actorUid, actorRole, input } = params;

  const existingDoc = await BusinessModel.findOne(
    scopeByTenant(tenant.communityId, { businessId }),
  )
    .lean<IBusiness>()
    .exec();

  const existing = assertCanManageBusiness(
    existingDoc,
    actorUid,
    actorRole,
    "edit",
  );

  const updateOps = buildBusinessUpdateOps(
    input,
    tenant.dataSchemas.businessFields,
  );

  if (!updateOps.$set && !updateOps.$unset) {
    return sanitizeBusinessForViewer(existing, { uid: actorUid, role: actorRole });
  }

  const updated = await BusinessModel.findOneAndUpdate(
    scopeByTenant(tenant.communityId, { businessId }),
    updateOps,
    { returnDocument: "after" },
  )
    .lean<IBusiness>()
    .exec();

  if (!updated) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business listing not found");
  }

  return sanitizeBusinessForViewer(updated, { uid: actorUid, role: actorRole });
}

export async function deleteBusiness(params: {
  tenant: ICommunity;
  businessId: string;
  actorUid: string;
  actorRole: IUser["role"];
}): Promise<{ deleted: true; remainingCount: number }> {
  const { tenant, businessId, actorUid, actorRole } = params;

  const existingDoc = await BusinessModel.findOne(
    scopeByTenant(tenant.communityId, { businessId }),
  )
    .lean<IBusiness>()
    .exec();

  const existing = assertCanManageBusiness(
    existingDoc,
    actorUid,
    actorRole,
    "delete",
  );

  await BusinessModel.deleteOne(
    scopeByTenant(tenant.communityId, { businessId }),
  ).exec();

  const remainingCount = await BusinessModel.countDocuments(
    scopeByTenant(tenant.communityId, { ownerUid: existing.ownerUid }),
  ).exec();

  if (remainingCount === 0) {
    await UserModel.updateOne(
      scopeByTenant(tenant.communityId, { uid: existing.ownerUid }),
      { $set: { isBusinessSubmitted: false } },
    ).exec();
  }

  return { deleted: true, remainingCount };
}
