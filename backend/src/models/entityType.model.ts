import { Schema, model } from "mongoose";

export interface IEntityType {
  entityTypeId: number;
  communityId: string; // "*" for global country defaults, or a specific communityId override
  country: string;
  types: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const EntityTypeSchema = new Schema<IEntityType>(
  {
    entityTypeId: { type: Number, required: true },
    communityId: { type: String, required: true, default: "*", trim: true },
    country: { type: String, required: true, trim: true },
    types: { type: [String], default: [] },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "entityTypes",
  }
);

EntityTypeSchema.index({ communityId: 1, country: 1 }, { unique: true });

export const EntityTypeModel = model<IEntityType>("EntityType", EntityTypeSchema);
