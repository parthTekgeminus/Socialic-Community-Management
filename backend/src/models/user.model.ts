import { Schema, model } from "mongoose";

export interface IUser {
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
  role: "member" | "community_admin" | "super_admin";
  isVerified: boolean;
  isProfileSubmitted: boolean;
  isBusinessSubmitted: boolean;
  customFields: Record<string, unknown>;
  externalRefs?: {
    jsgUserId?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const UserSchema = new Schema<IUser>(
  {
    uid: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    alternatePhone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    middleName: { type: String, trim: true },
    lastName: { type: String, required: true, trim: true },
    designation: { type: String, trim: true },
    employer: { type: String, trim: true },
    chapterId: { type: String, trim: true },
    role: {
      type: String,
      enum: ["member", "community_admin", "super_admin"],
      default: "member",
    },
    isVerified: { type: Boolean, default: false },
    isProfileSubmitted: { type: Boolean, default: false },
    isBusinessSubmitted: { type: Boolean, default: false },
    // Per-community attributes (e.g., JSG groupNumber, region, bloodGroup), validated via Zod.
    customFields: { type: Schema.Types.Mixed, default: {} },
    externalRefs: {
      jsgUserId: { type: String, trim: true },
    },
  },
  {
    timestamps: true,
    strict: true,
    minimize: false,
    collection: "users",
  }
);

UserSchema.index({ communityId: 1, phone: 1 }, { unique: true });
UserSchema.index(
  { communityId: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } }
);
UserSchema.index({ communityId: 1, chapterId: 1 });

export const UserModel = model<IUser>("User", UserSchema);
