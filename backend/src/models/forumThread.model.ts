import { Schema, model } from "mongoose";

export interface IForumThread {
  threadId: string;
  communityId: string;
  authorUid: string;
  threadType: "need" | "bulk_buy" | "discussion" | "announcement";
  title: string;
  body: string;
  categoryTag?: string;
  status: "open" | "matched" | "closed";
  groupBuyId?: string;
  upvotesCount: number;
  repliesCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const ForumThreadSchema = new Schema<IForumThread>(
  {
    threadId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    authorUid: { type: String, required: true, trim: true },
    threadType: {
      type: String,
      enum: ["need", "bulk_buy", "discussion", "announcement"],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    categoryTag: { type: String, trim: true },
    status: {
      type: String,
      enum: ["open", "matched", "closed"],
      default: "open",
    },
    groupBuyId: { type: String, trim: true },
    upvotesCount: { type: Number, default: 0 },
    repliesCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "forumThreads",
  }
);

ForumThreadSchema.index({ communityId: 1, threadType: 1, createdAt: -1 });
ForumThreadSchema.index({ communityId: 1, authorUid: 1 });

export const ForumThreadModel = model<IForumThread>("ForumThread", ForumThreadSchema);
