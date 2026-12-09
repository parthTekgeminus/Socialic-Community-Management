import { requestJson } from "./apiClient";

export interface TenantChapter {
  chapterId: string;
  region: string;
  chapterNumber?: number;
  chapterName: string;
}

export interface TenantCategory {
  categoryId: number;
  name: string;
  subCategories: string[];
  sortOrder: number;
}

export interface TenantEntityTypeGroup {
  country: string;
  types: string[];
}

export interface TenantTaxonomies {
  chapters: TenantChapter[];
  categories: TenantCategory[];
  entityTypes: TenantEntityTypeGroup[];
}

export function fetchTenantTaxonomies(
  signal?: AbortSignal,
): Promise<TenantTaxonomies> {
  return requestJson<TenantTaxonomies>("/api/tenant/taxonomies", {
    method: "GET",
    signal,
  });
}
