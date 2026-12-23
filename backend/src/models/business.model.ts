import { Schema, model } from "mongoose";
import { IPhoneEntry, PhoneEntrySchema } from "./common.schemas";

export interface IBusinessAddress {
  label: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  pin: string;
  landline?: string;
  googleMapsUrl?: string;
  location?: {
    type: "Point";
    coordinates: [number, number];
  };
}

export type BusinessPublicationStatus = "pending_review" | "published";
export type BusinessListedVia = "self" | "community_admin" | "phonebook_import";
export type BusinessClaimStatus = "claimed" | "unclaimed";

export interface IBusiness {
  businessId: string;
  communityId: string;
  /** Unset until an unclaimed (community-posted) listing is claimed by its owner. */
  ownerUid?: string;
  listedByUid?: string;
  listedVia?: BusinessListedVia;
  referredByUid?: string;
  claimStatus?: BusinessClaimStatus;
  claimedAt?: Date;
  isVerified: boolean;
  publicationStatus?: BusinessPublicationStatus;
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
  ownerContact: {
    name: string;
    phone: string;
    email?: string;
  };
  phones: IPhoneEntry[];
  emails: string[];
  addresses: IBusinessAddress[];
  customFields: Record<string, unknown>;
  embedding?: number[];
  createdAt?: Date;
  updatedAt?: Date;
}

const BusinessAddressSchema = new Schema<IBusinessAddress>(
  {
    label: { type: String, required: true, default: "Headquarters", trim: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    pin: { type: String, required: true, trim: true },
    landline: { type: String, trim: true },
    googleMapsUrl: { type: String, trim: true },
    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
        default: undefined,
      },
    },
  },
  { _id: false }
);

const BusinessSchema = new Schema<IBusiness>(
  {
    businessId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    ownerUid: { type: String, trim: true },
    listedByUid: { type: String, trim: true },
    listedVia: {
      type: String,
      enum: ["self", "community_admin", "phonebook_import"],
      default: "self",
    },
    referredByUid: { type: String, trim: true },
    claimStatus: {
      type: String,
      enum: ["claimed", "unclaimed"],
      default: "claimed",
    },
    claimedAt: { type: Date },
    isVerified: { type: Boolean, default: false },
    publicationStatus: {
      type: String,
      enum: ["pending_review", "published"],
      default: "published",
    },
    businessName: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    subCategory: { type: String, trim: true },
    entityType: { type: String, required: true, trim: true },
    tagline: { type: String, trim: true },
    description: { type: String, trim: true },
    logoUrl: { type: String, trim: true },
    websiteUrl: { type: String, trim: true },
    specialities: { type: [String], default: [] },
    keywords: { type: [String], default: [] },
    hideOwnerInfo: { type: Boolean, default: false },
    ownerContact: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, lowercase: true, trim: true },
    },
    phones: {
      type: [PhoneEntrySchema],
      default: [],
      validate: [(v: IPhoneEntry[]) => v.length <= 10, "Maximum 10 phones per business"],
    },
    emails: {
      type: [String],
      default: [],
      validate: [(v: string[]) => v.length <= 5, "Maximum 5 emails per business"],
    },
    addresses: {
      type: [BusinessAddressSchema],
      default: [],
      validate: [(v: IBusinessAddress[]) => v.length <= 20, "Maximum 20 addresses per business"],
    },
    customFields: { type: Schema.Types.Mixed, default: {} },
    embedding: { type: [Number], default: undefined },
  },
  {
    timestamps: true,
    strict: true,
    minimize: false,
    collection: "businesses",
  },
);

BusinessSchema.index({ communityId: 1, publicationStatus: 1, isVerified: -1, businessName: 1 })
BusinessSchema.index({ communityId: 1, ownerUid: 1 });
BusinessSchema.index({ communityId: 1, claimStatus: 1, listedByUid: 1 });
BusinessSchema.index({ communityId: 1, category: 1, "addresses.city": 1 });
BusinessSchema.index({ communityId: 1, businessName: 1 });

export const BusinessModel = model<IBusiness>("Business", BusinessSchema);
