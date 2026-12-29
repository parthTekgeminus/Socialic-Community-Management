from fastapi import APIRouter, Depends

from app.core.config import settings
from app.core.security import verify_internal_token
from app.schemas.search import IndexBusinessRequest, SearchRequest
from app.services.gemini_service import (
    embed_query,
    generate_grounded_overview,
    parse_query_intent,
)
from app.services.query_parser import filter_relevant_results, renumber_citations
from app.services.search_service import (
    get_community_facets,
    hybrid_search,
    index_business_embedding,
)

router = APIRouter(prefix="/ai", dependencies=[Depends(verify_internal_token)])


@router.post("/index/business")
def index_business(body: IndexBusinessRequest) -> dict:
    return index_business_embedding(body.communityId, body.businessId)


@router.post("/search")
def ai_search(body: SearchRequest) -> dict:
    facets = get_community_facets(body.communityId)
    parsed, parser_fallback = parse_query_intent(
        query=body.query,
        available_cities=facets["cities"],
        available_categories=facets["categories"],
        category_aliases=facets["categoryAliases"],
    )

    effective_city = (body.city or "").strip() or parsed.city
    effective_category = (body.category or "").strip() or parsed.category
    semantic_query = parsed.semantic_query or body.query

    query_vec, embed_fallback = embed_query(semantic_query)
    candidates = hybrid_search(
        community_id=body.communityId,
        query_vec=query_vec,
        query_text=semantic_query,
        top_k=body.topK,
        category=effective_category,
        city=effective_city,
        verified_only=parsed.verified_only,
    )

    overview, relevant_indices, summary_fallback = generate_grounded_overview(
        body.query, candidates
    )
    if summary_fallback:
        results = candidates
    else:
        valid_orig: list[int] = []
        seen: set[int] = set()
        for idx in relevant_indices:
            if 1 <= idx <= len(candidates) and idx not in seen:
                seen.add(idx)
                valid_orig.append(idx)
        results = filter_relevant_results(candidates, valid_orig)
        overview = renumber_citations(overview, valid_orig)

    return {
        "query": body.query,
        "overview": overview,
        "results": results,
        "citations": [
            {"index": i + 1, "businessId": r["businessId"], "businessName": r["businessName"]}
            for i, r in enumerate(results)
        ],
        "meta": {
            "embeddingModel": settings.embedding_model,
            "summaryModel": settings.summary_model,
            "fallbackUsed": embed_fallback or summary_fallback,
            "filtersApplied": {
                "city": effective_city,
                "category": effective_category,
                "verifiedOnly": parsed.verified_only,
                "semanticQuery": semantic_query,
                "parserFallback": parser_fallback,
            },
        },
    }
