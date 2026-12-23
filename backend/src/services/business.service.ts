import crypto from "node:crypto";
import { z } from "zod";
import {
  BusinessModel,
  type BusinessClaimStatus,
  type BusinessListedVia,
  type BusinessPublicationStatus,
  type IBusiness,
} from "../models/business.model";
import type { ICommunity } from "../models/community.model";
import { ContactModel } from "../models/contact.model";
import { UserModel, type IUser } from "../models/user.model";
import { scopeByOwner, scopeByTenant } from "../repositories/tenant-scope";
import {
  normalizePhoneE164,
  requestOtpChallenge,
  verifyOtpAndIssueSession,
  type AuthSessionBundle,
} from "./auth.service";
import {
  sendListingConsentNotice,
  type ConsentNoticeResult,
} from "./otp-provider.service";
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

export const CreateBusinessOnBehalfSchema = CreateBusinessSchema.extend({
  listedVia: z
    .enum(["community_admin", "phonebook_import"])
    .default("community_admin"),
  referredByUid: z.string().trim().min(1).max(120).optional(),
  linkedContactId: z.string().trim().min(1).max(120).optional(),
});

export const VerifyClaimSchema = z.object({
  challengeId: z.string().trim().min(1, "Challenge ID is required"),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit code"),
});

export type CreateBusinessInput = z.infer<typeof CreateBusinessSchema>;
export type CreateBusinessOnBehalfInput = z.infer<
  typeof CreateBusinessOnBehalfSchema
>;
export type UpdateBusinessInput = z.infer<typeof UpdateBusinessSchema>;

export interface PublicBusinessDto {
  businessId: string;
  communityId: string;
  ownerUid?: string;
  listedByUid?: string;
  listedVia: BusinessListedVia;
  referredByUid?: string;
  claimStatus: BusinessClaimStatus;
  claimedAt?: Date;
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

function getBusinessViewerAccess(
  business: IBusiness,
  viewer?: { uid: string; role: IUser["role"] },
) {
  const claimStatus: BusinessClaimStatus = business.claimStatus ?? "claimed";
  const isAdmin =
    viewer?.role === "community_admin" || viewer?.role === "super_admin";
  const isOwner = Boolean(
    viewer && business.ownerUid && viewer.uid === business.ownerUid,
  );
  const isLister = Boolean(
    viewer &&
      claimStatus === "unclaimed" &&
      business.listedByUid &&
      viewer.uid === business.listedByUid,
  );

  return {
    claimStatus,
    isUnclaimed: claimStatus === "unclaimed",
    isOwnerOrAdmin: isOwner || isAdmin,
    canViewPrivateContact: isOwner || isAdmin || isLister,
  };
}

export function sanitizeBusinessForViewer(
  business: IBusiness,
  viewer?: { uid: string; role: IUser["role"] },
): PublicBusinessDto {
  const { claimStatus, isUnclaimed, canViewPrivateContact } =
    getBusinessViewerAccess(business, viewer);
  const showDirectContact = canViewPrivateContact || !isUnclaimed;
  const showOwnerContact =
    canViewPrivateContact || (!isUnclaimed && !business.hideOwnerInfo);

  return {
    businessId: business.businessId,
    communityId: business.communityId,
    ownerUid: business.ownerUid,
    listedByUid: business.listedByUid,
    listedVia: business.listedVia ?? "self",
    referredByUid: business.referredByUid,
    claimStatus,
    claimedAt: business.claimedAt,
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
    ownerContact: showOwnerContact ? business.ownerContact : undefined,
    phones: showDirectContact ? business.phones : [],
    emails: showDirectContact ? business.emails : [],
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
  const { isOwnerOrAdmin } = getBusinessViewerAccess(doc, params.viewer);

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
    listedByUid: ownerUid,
    listedVia: "self",
    claimStatus: "claimed",
    claimedAt: new Date(),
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

  const isOwner = Boolean(existing.ownerUid && existing.ownerUid === actorUid);
  const isPrivileged =
    isOwner ||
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

  if (!existing.ownerUid) {
    return { deleted: true, remainingCount: 0 };
  }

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

/** Masks a normalized E.164 phone for unauthenticated claim responses (DPDP). */
export function maskPhoneNumber(phoneE164: string): string {
  const digits = phoneE164.replace(/\D/g, "");
  if (digits.length <= 4) return "••••";
  const last4 = digits.slice(-4);
  const countryHint =
    phoneE164.startsWith("+91") && digits.length >= 12 ? "+91" : "+";
  const maskedCount = Math.max(4, digits.length - last4.length - (countryHint === "+91" ? 2 : 0));
  return `${countryHint}${"•".repeat(maskedCount)}${last4}`;
}

export function assertBusinessIsClaimable(existing: IBusiness | null): string {
  if (!existing) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business listing not found");
  }

  const claimStatus = existing.claimStatus ?? "claimed";
  if (claimStatus !== "unclaimed" || existing.ownerUid) {
    throw new AppError(
      409,
      "BUSINESS_ALREADY_CLAIMED",
      "This business listing has already been claimed",
    );
  }

  const rawPhone = existing.ownerContact?.phone?.trim();
  if (!rawPhone) {
    throw new AppError(
      400,
      "CLAIM_PHONE_MISSING",
      "This listing does not have a claimable phone number",
    );
  }

  try {
    return normalizePhoneE164(rawPhone);
  } catch {
    throw new AppError(
      400,
      "CLAIM_PHONE_INVALID",
      "The phone number on this listing is not valid for OTP verification",
    );
  }
}

export async function createBusinessOnBehalf(params: {
  tenant: ICommunity;
  actorUid: string;
  actorRole: IUser["role"];
  input: CreateBusinessOnBehalfInput;
}): Promise<{ business: PublicBusinessDto; consentNotice: ConsentNoticeResult }> {
  const { tenant, actorUid, actorRole, input } = params;
  const normalizedPhone = normalizePhoneE164(input.ownerContact.phone);
  const validatedCustomFields = validateTenantCustomFields(
    tenant.dataSchemas.businessFields,
    input.customFields,
  );

  if (input.linkedContactId) {
    const contact = await ContactModel.findOne(
      scopeByOwner(tenant.communityId, actorUid, {
        contactId: input.linkedContactId,
      }),
    )
      .lean<{ linkedBusinessId?: string }>()
      .exec();

    if (!contact) {
      throw new AppError(404, "CONTACT_NOT_FOUND", "Contact not found");
    }
    if (contact.linkedBusinessId) {
      throw new AppError(
        409,
        "CONTACT_ALREADY_LINKED",
        "This contact is already linked to a business listing",
      );
    }
  }

  const created = await BusinessModel.create({
    businessId: `biz_${crypto.randomUUID()}`,
    communityId: tenant.communityId,
    // Leave ownerUid unset until the owner verifies via OTP claim flow.
    listedByUid: actorUid,
    listedVia: input.listedVia,
    referredByUid: input.referredByUid || undefined,
    claimStatus: "unclaimed",
    isVerified: false,
    publicationStatus: "published",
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
      phone: normalizedPhone,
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

  if (input.linkedContactId) {
    await ContactModel.updateOne(
      scopeByOwner(tenant.communityId, actorUid, {
        contactId: input.linkedContactId,
      }),
      {
        $set: {
          linkedBusinessId: created.businessId,
          isExternalBusiness: false,
        },
      },
    ).exec();
  }

  let consentNotice: ConsentNoticeResult = {
    sent: false,
    provider: "msg91_whatsapp",
  };
  try {
    consentNotice = await sendListingConsentNotice({
      phoneE164: normalizedPhone,
      businessName: created.businessName,
      communityName: tenant.branding.name,
      businessId: created.businessId,
    });
  } catch (err) {
    console.warn("[OTP:CONSENT_NOTICE] Failed to send notice:", err);
  }

  return {
    business: sanitizeBusinessForViewer(created.toObject(), {
      uid: actorUid,
      role: actorRole,
    }),
    consentNotice,
  };
}

export async function requestBusinessClaimOtp(params: {
  tenant: ICommunity;
  businessId: string;
}): Promise<{
  challengeId: string;
  expiresAt: Date;
  provider: string;
  maskedPhone: string;
}> {
  const { tenant, businessId } = params;
  const doc = await BusinessModel.findOne(
    scopeByTenant(tenant.communityId, { businessId }),
  )
    .lean<IBusiness>()
    .exec();

  const listedPhone = assertBusinessIsClaimable(doc);
  const challenge = await requestOtpChallenge({
    communityId: tenant.communityId,
    communityName: tenant.branding.name,
    rawPhone: listedPhone,
  });

  return {
    challengeId: challenge.challengeId,
    expiresAt: challenge.expiresAt,
    provider: challenge.provider,
    maskedPhone: maskPhoneNumber(challenge.phone),
  };
}

export async function verifyBusinessClaimOtp(params: {
  tenant: ICommunity;
  businessId: string;
  challengeId: string;
  otp: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<{
  business: PublicBusinessDto;
  session: AuthSessionBundle;
}> {
  const { tenant, businessId, challengeId, otp, userAgent, ipAddress } = params;
  const doc = await BusinessModel.findOne(
    scopeByTenant(tenant.communityId, { businessId }),
  )
    .lean<IBusiness>()
    .exec();

  const listedPhone = assertBusinessIsClaimable(doc);

  // Always verify against the listing's stored phone — never trust a client phone.
  const session = await verifyOtpAndIssueSession({
    communityId: tenant.communityId,
    challengeId,
    rawPhone: listedPhone,
    otp,
    userAgent,
    ipAddress,
  });

  const claimed = await BusinessModel.findOneAndUpdate(
    scopeByTenant(tenant.communityId, {
      businessId,
      claimStatus: "unclaimed",
    }),
    {
      $set: {
        ownerUid: session.user.uid,
        claimStatus: "claimed",
        claimedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  )
    .lean<IBusiness>()
    .exec();

  if (!claimed) {
    throw new AppError(
      409,
      "BUSINESS_ALREADY_CLAIMED",
      "This business listing has already been claimed",
    );
  }

  await UserModel.updateOne(
    scopeByTenant(tenant.communityId, { uid: session.user.uid }),
    { $set: { isBusinessSubmitted: true } },
  ).exec();

  return {
    business: sanitizeBusinessForViewer(claimed, {
      uid: session.user.uid,
      role: session.user.role,
    }),
    session,
  };
}
