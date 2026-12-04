import { Schema, model } from "mongoose";

export interface IOtpChallenge {
  challengeId: string;
  communityId: string;
  phone: string;
  otpHash: string;
  attempts: number;
  used: boolean;
  createdAt: Date;
  expiresAt: Date;
}

const OtpChallengeSchema = new Schema<IOtpChallenge>(
  {
    challengeId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, required: true, default: 0, min: 0 },
    used: { type: Boolean, required: true, default: false },
    createdAt: { type: Date, required: true, default: () => new Date() },
    // Stored directly as BSON Date for native TTL auto-cleanup (no expiresAtDate mirror needed).
    expiresAt: { type: Date, required: true },
  },
  {
    strict: true,
    minimize: true,
    collection: "otpChallenges",
  }
);

OtpChallengeSchema.index({ communityId: 1, phone: 1 });
OtpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpChallengeModel = model<IOtpChallenge>("OtpChallenge", OtpChallengeSchema);
