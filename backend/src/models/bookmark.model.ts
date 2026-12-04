import { Schema, model } from "mongoose";

export interface IBookmark {
  communityId: string;
  uid: string;
  businessId: string;
  snapshot: {
    businessName: string;
    category?: string;
    city?: string;
    logoUrl?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const BookmarkSchema = new Schema<IBookmark>(
  {
    communityId: { type: String, required: true, trim: true },
    uid: { type: String, required: true, trim: true },
    businessId: { type: String, required: true, trim: true },
    snapshot: {
      businessName: { type: String, required: true, trim: true },
      category: { type: String, trim: true },
      city: { type: String, trim: true },
      logoUrl: { type: String, trim: true },
    },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "bookmarks",
  }
);

BookmarkSchema.index({ communityId: 1, uid: 1, businessId: 1 }, { unique: true });
BookmarkSchema.index({ communityId: 1, uid: 1, createdAt: -1 });

export const BookmarkModel = model<IBookmark>("Bookmark", BookmarkSchema);
