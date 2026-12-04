import { Schema, model } from "mongoose";

export interface ICategory {
  categoryId: number;
  communityId: string; // "*" for global defaults, or a specific communityId override
  name: string;
  subCategories: string[];
  sortOrder: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    categoryId: { type: Number, required: true },
    communityId: { type: String, required: true, default: "*", trim: true },
    name: { type: String, required: true, trim: true },
    subCategories: { type: [String], default: [] },
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    strict: true,
    minimize: true,
    collection: "categories",
  }
);

CategorySchema.index({ communityId: 1, name: 1 }, { unique: true });
CategorySchema.index({ communityId: 1, sortOrder: 1 });

export const CategoryModel = model<ICategory>("Category", CategorySchema);
