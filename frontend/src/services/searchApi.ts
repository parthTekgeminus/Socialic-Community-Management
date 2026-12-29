import { requestJson } from "./apiClient";

export interface AiSearchResultItem {
  businessId: string;
  businessName: string;
  category: string;
  subCategory: string;
  tagline: string;
  description: string;
  city: string;
  isVerified: boolean;
  claimStatus: "claimed" | "unclaimed";
  score: number;
}

export interface AiSearchCitation {
  index: number;
  businessId: string;
  businessName: string;
}

export interface AiSearchResponse {
  query: string;
  overview: string;
  results: AiSearchResultItem[];
  citations: AiSearchCitation[];
  meta: {
    embeddingModel: string;
    summaryModel: string;
    fallbackUsed: boolean;
    filtersApplied?: {
      city: string | null;
      category: string | null;
      verifiedOnly: boolean;
      semanticQuery: string;
      parserFallback: boolean;
    };
  };
}

export async function runAiSearch(params: {
  query: string;
  category?: string;
  city?: string;
  topK?: number;
  accessToken?: string | null;
  signal?: AbortSignal;
}): Promise<AiSearchResponse> {
  return requestJson<AiSearchResponse>("/api/search", {
    method: "POST",
    accessToken: params.accessToken,
    signal: params.signal,
    body: {
      query: params.query.trim(),
      category: params.category || undefined,
      city: params.city || undefined,
      topK: params.topK,
    },
  });
}