import { Schema, model } from "mongoose";

export interface IUnitPriceTier {
  minQty: number;
  pricePerUnit: number;
}

export interface IGroupBuyPledge {
  pledgeId: string;
  uid: string;
  quantity: number;
  joinedAt: Date;
  note?: string;
}

export interface IDistributionSplit {
  uid: string;
  quantity: number;
  shareAmount?: number;
  pickupStatus: "pending" | "confirmed" | "picked_up";
}

export interface IGroupBuy {
  groupBuyId: string;
  communityId: string;
  threadId: string;
  hostUid: string;
  productTitle: string;
  unitLabel: string;
  minQuantity: number;
  pledgedQuantity: number;
  maxCapacity?: number;
  unitPriceTiers: IUnitPriceTier[];
  pickupHub?: string;
  status: "open" | "moq_met" | "fulfilled" | "expired";
  pledges: IGroupBuyPledge[];
  distributionSplits: IDistributionSplit[];
  expiresAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const UnitPriceTierSchema = new Schema<IUnitPriceTier>(
  {
    minQty: { type: Number, required: true, min: 1 },
    pricePerUnit: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const GroupBuyPledgeSchema = new Schema<IGroupBuyPledge>(
  {
    pledgeId: { type: String, required: true },
    uid: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    joinedAt: { type: Date, required: true, default: () => new Date() },
    note: { type: String, trim: true },
  },
  { _id: false }
);

const DistributionSplitSchema = new Schema<IDistributionSplit>(
  {
    uid: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    shareAmount: { type: Number, min: 0 },
    pickupStatus: {
      type: String,
      enum: ["pending", "confirmed", "picked_up"],
      default: "pending",
    },
  },
  { _id: false }
);

const GroupBuySchema = new Schema<IGroupBuy>(
  {
    groupBuyId: { type: String, required: true, unique: true, trim: true },
    communityId: { type: String, required: true, trim: true },
    threadId: { type: String, required: true, trim: true },
    hostUid: { type: String, required: true, trim: true },
    productTitle: { type: String, required: true, trim: true },
    unitLabel: { type: String, required: true, default: "units", trim: true },
    minQuantity: { type: Number, required: true, min: 1 },
    pledgedQuantity: { type: Number, required: true, default: 0, min: 0 },
    maxCapacity: { type: Number, min: 1 },
    unitPriceTiers: { type: [UnitPriceTierSchema], default: [] },
    pickupHub: { type: String, trim: true },
    status: {
      type: String,
      enum: ["open", "moq_met", "fulfilled", "expired"],
      default: "open",
    },
    pledges: { type: [GroupBuyPledgeSchema], default: [] },
    distributionSplits: { type: [DistributionSplitSchema], default: [] },
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "groupBuys",
  }
);

GroupBuySchema.index({ threadId: 1 }, { unique: true });
GroupBuySchema.index({ communityId: 1, status: 1, expiresAt: 1 });

export const GroupBuyModel = model<IGroupBuy>("GroupBuy", GroupBuySchema);
