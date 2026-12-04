import { Schema, model } from "mongoose";
import { IPhoneEntry, PhoneEntrySchema } from "./common.schemas";

export interface IContactInteraction {
  type: "scanned" | "called" | "whatsapp" | "met";
  note?: string;
  at: Date;
}

export interface IContact {
  contactId: string;
  communityId: string;
  ownerUid: string; // Scanner/saver UID (non-owner history storage)
  isExternalBusiness: boolean;
  linkedBusinessId?: string;
  fullName: string;
  designation?: string;
  companyName?: string;
  primaryPhone?: string;
  phones: IPhoneEntry[];
  emails: string[];
  websiteUrl?: string;
  city?: string;
  category?: string;
  cardFrontUrl?: string;
  cardBackUrl?: string;
  logoUrl?: string;
  bizscanJobId?: string;
  metAt?: string;
  metDate?: Date;
  notes?: string;
  tags: string[];
  recentInteractions: IContactInteraction[];
  visibility: "private" | "community_invited";
  customFields: Record<string, unknown>;
  embedding?: number[];
  createdAt?: Date;
  updatedAt?: Date;
}

const ContactInteractionSchema = new Schema<IContactInteraction>(
  {
    type: {
      type: String,
      enum: ["scanned", "called", "whatsapp", "met"],
      required: true,
    },
    note: { type: String, trim: true },
    at: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false }
);

const ContactSchema = new Schema<IContact>(
  {
    contactId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    ownerUid: { type: String, required: true, trim: true },
    isExternalBusiness: { type: Boolean, default: true },
    linkedBusinessId: { type: String, trim: true },
    fullName: { type: String, required: true, trim: true },
    designation: { type: String, trim: true },
    companyName: { type: String, trim: true },
    primaryPhone: { type: String, trim: true },
    phones: { type: [PhoneEntrySchema], default: [] },
    emails: { type: [String], default: [] },
    websiteUrl: { type: String, trim: true },
    city: { type: String, trim: true },
    category: { type: String, trim: true },
    cardFrontUrl: { type: String, trim: true },
    cardBackUrl: { type: String, trim: true },
    logoUrl: { type: String, trim: true },
    bizscanJobId: { type: String, trim: true },
    metAt: { type: String, trim: true },
    metDate: { type: Date },
    notes: { type: String, trim: true },
    tags: { type: [String], default: [] },
    recentInteractions: {
      type: [ContactInteractionSchema],
      default: [],
      validate: [(v: IContactInteraction[]) => v.length <= 20, "Bounded to latest 20 interactions"],
    },
    visibility: {
      type: String,
      enum: ["private", "community_invited"],
      default: "private",
    },
    customFields: { type: Schema.Types.Mixed, default: {} },
    embedding: { type: [Number], default: undefined },
  },
  {
    timestamps: true,
    strict: true,
    minimize: false,
    collection: "contacts",
  }
);

// Prevent duplicate card imports per user when a primaryPhone is present.
ContactSchema.index(
  { communityId: 1, ownerUid: 1, primaryPhone: 1 },
  { unique: true, partialFilterExpression: { primaryPhone: { $type: "string" } } }
);
ContactSchema.index({ communityId: 1, ownerUid: 1, metDate: -1 });
ContactSchema.index({ communityId: 1, ownerUid: 1, tags: 1 });
ContactSchema.index(
  { communityId: 1, linkedBusinessId: 1 },
  { partialFilterExpression: { linkedBusinessId: { $type: "string" } } }
);

export const ContactModel = model<IContact>("Contact", ContactSchema);
