import { Schema, model } from "mongoose";

export interface ICommunityChapter {
  chapterId: string;
  communityId: string;
  region: string;
  chapterNumber?: number;
  chapterName: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const CommunityChapterSchema = new Schema<ICommunityChapter>(
  {
    chapterId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    region: { type: String, required: true, trim: true },
    chapterNumber: { type: Number },
    chapterName: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "communityChapters",
  }
);

CommunityChapterSchema.index(
  { communityId: 1, region: 1, chapterName: 1 },
  { unique: true }
);
CommunityChapterSchema.index({ communityId: 1, chapterNumber: 1 });

export const CommunityChapterModel = model<ICommunityChapter>(
  "CommunityChapter",
  CommunityChapterSchema
);
