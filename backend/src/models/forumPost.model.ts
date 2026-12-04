import { Schema, model } from "mongoose";

export interface IForumPost {
  postId: string;
  communityId: string;
  threadId: string;
  authorUid: string;
  body: string;
  upvotesCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const ForumPostSchema = new Schema<IForumPost>(
  {
    postId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    threadId: { type: String, required: true, trim: true },
    authorUid: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    upvotesCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "forumPosts",
  }
);

ForumPostSchema.index({ communityId: 1, threadId: 1, createdAt: 1 });

export const ForumPostModel = model<IForumPost>("ForumPost", ForumPostSchema);
