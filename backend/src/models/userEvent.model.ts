import { Schema, model } from "mongoose";

export interface IUserEvent {
  communityId: string;
  uid: string;
  eventType:
    | "search"
    | "view_business"
    | "bookmark"
    | "whatsapp_click"
    | "scan_card"
    | "forum_join";
  targetType: string;
  targetId?: string;
  category?: string;
  city?: string;
  createdAt: Date;
}

const NINETY_DAYS_SECONDS = 90 * 24 * 60 * 60;

const UserEventSchema = new Schema<IUserEvent>(
  {
    communityId: { type: String, required: true, trim: true },
    uid: { type: String, required: true, trim: true },
    eventType: {
      type: String,
      enum: ["search", "view_business", "bookmark", "whatsapp_click", "scan_card", "forum_join"],
      required: true,
    },
    targetType: { type: String, required: true, trim: true },
    targetId: { type: String, trim: true },
    category: { type: String, trim: true },
    city: { type: String, trim: true },
    createdAt: { type: Date, required: true, default: () => new Date() },
  },
  {
    strict: true,
    minimize: true,
    collection: "userEvents",
  }
);

UserEventSchema.index({ communityId: 1, uid: 1, createdAt: -1 });
UserEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: NINETY_DAYS_SECONDS });

export const UserEventModel = model<IUserEvent>("UserEvent", UserEventSchema);
