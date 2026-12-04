import { Model } from "mongoose";
import { CommunityModel } from "./community.model";
import { CommunityChapterModel } from "./communityChapter.model";
import { CategoryModel } from "./category.model";
import { EntityTypeModel } from "./entityType.model";
import { UserModel } from "./user.model";
import { BusinessModel } from "./business.model";
import { ContactModel } from "./contact.model";
import { BookmarkModel } from "./bookmark.model";
import { ForumThreadModel } from "./forumThread.model";
import { ForumPostModel } from "./forumPost.model";
import { GroupBuyModel } from "./groupBuy.model";
import { UserEventModel } from "./userEvent.model";
import { SessionModel } from "./session.model";
import { OtpChallengeModel } from "./otpChallenge.model";

export interface Phase1ModelEntry {
  layer: 1 | 2 | 3 | 4;
  collectionName: string;
  model: Model<any>;
}

/**
 * Canonical ordered list of all 14 Phase 1 collections.
 */
export const PHASE1_MODEL_REGISTRY: readonly Phase1ModelEntry[] = [
  { layer: 1, collectionName: "communities", model: CommunityModel },
  { layer: 1, collectionName: "communityChapters", model: CommunityChapterModel },
  { layer: 1, collectionName: "categories", model: CategoryModel },
  { layer: 1, collectionName: "entityTypes", model: EntityTypeModel },
  { layer: 2, collectionName: "users", model: UserModel },
  { layer: 2, collectionName: "businesses", model: BusinessModel },
  { layer: 2, collectionName: "contacts", model: ContactModel },
  { layer: 3, collectionName: "bookmarks", model: BookmarkModel },
  { layer: 3, collectionName: "forumThreads", model: ForumThreadModel },
  { layer: 3, collectionName: "forumPosts", model: ForumPostModel },
  { layer: 3, collectionName: "groupBuys", model: GroupBuyModel },
  { layer: 3, collectionName: "userEvents", model: UserEventModel },
  { layer: 4, collectionName: "sessions", model: SessionModel },
  { layer: 4, collectionName: "otpChallenges", model: OtpChallengeModel },
] as const;

export {
  CommunityModel,
  CommunityChapterModel,
  CategoryModel,
  EntityTypeModel,
  UserModel,
  BusinessModel,
  ContactModel,
  BookmarkModel,
  ForumThreadModel,
  ForumPostModel,
  GroupBuyModel,
  UserEventModel,
  SessionModel,
  OtpChallengeModel,
};
