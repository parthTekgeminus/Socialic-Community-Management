import { Schema, model } from "mongoose";

export interface ISession {
  sessionId: string;
  communityId: string;
  uid: string;
  refreshTokenHash: string;
  userAgent?: string;
  ipAddress?: string;
  isRevoked: boolean;
  createdAt: Date;
  expiresAt: Date;
}

const SessionSchema = new Schema<ISession>(
  {
    sessionId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    uid: { type: String, required: true, trim: true },
    refreshTokenHash: { type: String, required: true, index: true },
    userAgent: { type: String, trim: true },
    ipAddress: { type: String, trim: true },
    isRevoked: { type: Boolean, default: false },
    createdAt: { type: Date, required: true, default: () => new Date() },
    // Stored directly as BSON Date so native MongoDB TTL cleans expired sessions automatically.
    expiresAt: { type: Date, required: true },
  },
  {
    strict: true,
    minimize: true,
    collection: "sessions",
  }
);

SessionSchema.index({ communityId: 1, uid: 1 });
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SessionModel = model<ISession>("Session", SessionSchema);
