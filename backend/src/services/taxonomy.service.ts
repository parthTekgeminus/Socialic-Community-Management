import type { ICommunity } from "../models/community.model";
import { CategoryModel, type ICategory } from "../models/category.model";
import { CommunityChapterModel } from "../models/communityChapter.model";
import { EntityTypeModel } from "../models/entityType.model";
import { scopeByTenant } from "../repositories/tenant-scope";

export interface PublicCategory {
  categoryId: number;
  name: string;
  subCategories: string[];
  sortOrder: number;
}

export interface PublicChapter {
  chapterId: string;
  region: string;
  chapterNumber?: number;
  chapterName: string;
}

export interface PublicEntityTypeGroup {
  country: string;
  types: string[];
}

export interface TenantTaxonomies {
  chapters: PublicChapter[];
  categories: PublicCategory[];
  entityTypes: PublicEntityTypeGroup[];
}

export function mergeCategories(
  globalDocs: ICategory[],
  tenantDocs: ICategory[],
): PublicCategory[] {
  const byName = new Map<string, PublicCategory>();

  for (const doc of [...globalDocs, ...tenantDocs]) {
    byName.set(doc.name.trim().toLowerCase(), {
      categoryId: doc.categoryId,
      name: doc.name,
      subCategories: doc.subCategories,
      sortOrder: doc.sortOrder,
    });
  }

  return Array.from(byName.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

export async function getTenantTaxonomies(
  tenant: ICommunity,
): Promise<TenantTaxonomies> {
  const entityScope =
    tenant.dependencies.entityTypeSource === "community"
      ? tenant.communityId
      : "*";

  const [chapters, globalCategories, tenantCategories, entityTypes] =
    await Promise.all([
      tenant.dependencies.hasChapters
        ? CommunityChapterModel.find(
            scopeByTenant(tenant.communityId, { isActive: true }),
          )
            .sort({ chapterNumber: 1, chapterName: 1 })
            .lean()
            .exec()
        : Promise.resolve([]),
      CategoryModel.find({ communityId: "*" }).lean<ICategory[]>().exec(),
      CategoryModel.find(scopeByTenant(tenant.communityId))
        .lean<ICategory[]>()
        .exec(),
      EntityTypeModel.find({ communityId: entityScope })
        .sort({ country: 1 })
        .lean()
        .exec(),
    ]);

  return {
    chapters: chapters.map((ch) => ({
      chapterId: ch.chapterId,
      region: ch.region,
      chapterNumber: ch.chapterNumber,
      chapterName: ch.chapterName,
    })),
    categories: mergeCategories(globalCategories, tenantCategories),
    entityTypes: entityTypes.map((et) => ({
      country: et.country,
      types: et.types,
    })),
  };
}
