import { Schema, model } from "mongoose";
import { DataFieldSpecSchema, IDataFieldSpec } from "./common.schemas";

export type CommunityKind = "organization" | "individual";

export interface ICommunity {
  communityId: string;
  slug: string;
  customDomain?: string;
  kind?: CommunityKind;
  planTier: "free" | "pro" | "enterprise";
  status: "active" | "pending" | "suspended";
  branding: {
    name: string;
    tagline?: string;
    logoUrl?: string;
    primaryColor: string;
    accentColor: string;
    typography?: string;
    themeId?: string;
  };
  dependencies: {
    hasChapters: boolean;
    chapterLabel?: string;
    entityTypeSource: "country" | "community";
    requireAdminApproval: boolean;
    bizscanEnabled: boolean;
    publicDirectory: boolean;
    sso?: {
      enabled: boolean;
      issuer?: string;
      jwksUrl?: string;
      audience?: string;
    };
  };
  dataSchemas: {
    memberFields: IDataFieldSpec[];
    businessFields: IDataFieldSpec[];
    contactFields: IDataFieldSpec[];
  };
  feedConfig?: {
    featuredCategories?: string[];
    announcementText?: string;
    moduleOrder?: string[];
  };
  vectorConfig: {
    embeddingModel: string;
    dimensions: number;
    includeCustomBusinessFields: string[];
    includeCustomContactFields: string[];
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const CommunitySchema = new Schema<ICommunity>(
  {
    communityId: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    customDomain: { type: String, lowercase: true, trim: true },
    kind: {
      type: String,
      enum: ["organization", "individual"],
      default: "organization",
      index: true,
    },
    planTier: {
      type: String,
      enum: ["free", "pro", "enterprise"],
      default: "free",
    },
    status: {
      type: String,
      enum: ["active", "pending", "suspended"],
      default: "active",
      index: true,
    },
    branding: {
      name: { type: String, required: true, trim: true },
      tagline: { type: String, trim: true },
      logoUrl: { type: String, trim: true },
      primaryColor: { type: String, default: "#C96442" },
      accentColor: { type: String, default: "#B05730" },
      typography: { type: String, default: "Fraunces" },
      themeId: { type: String, default: "warm-linen", trim: true },
    },
    dependencies: {
      hasChapters: { type: Boolean, default: false },
      chapterLabel: { type: String, trim: true },
      entityTypeSource: {
        type: String,
        enum: ["country", "community"],
        default: "country",
      },
      requireAdminApproval: { type: Boolean, default: false },
      bizscanEnabled: { type: Boolean, default: true },
      publicDirectory: { type: Boolean, default: true },
      sso: {
        enabled: { type: Boolean, default: false },
        issuer: { type: String, trim: true },
        jwksUrl: { type: String, trim: true },
        audience: { type: String, trim: true },
      },
    },
    dataSchemas: {
      memberFields: { type: [DataFieldSpecSchema], default: [] },
      businessFields: { type: [DataFieldSpecSchema], default: [] },
      contactFields: { type: [DataFieldSpecSchema], default: [] },
    },
    feedConfig: {
      featuredCategories: { type: [String], default: undefined },
      announcementText: { type: String, trim: true },
      moduleOrder: { type: [String], default: undefined },
    },
    vectorConfig: {
      embeddingModel: { type: String, default: "voyage-4" },
      dimensions: { type: Number, default: 1024 },
      includeCustomBusinessFields: { type: [String], default: [] },
      includeCustomContactFields: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "communities",
  }
);

// Partial unique index avoids E11000 collisions when free communities omit customDomain.
CommunitySchema.index(
  { customDomain: 1 },
  { unique: true, partialFilterExpression: { customDomain: { $type: "string" } } }
);

export const CommunityModel = model<ICommunity>("Community", CommunitySchema);
