import threading
import time

from typing import Any

from app.core.config import settings
from app.core.database import get_conn, vector_literal
from app.services.gemini_service import embed_document

_facet_cache: dict[str, tuple[float, dict[str, Any]]] = {}
_facet_lock = threading.Lock()


def invalidate_facets_cache(community_id: str) -> None:
    with _facet_lock:
        _facet_cache.pop(community_id, None)


def build_business_text(row: dict[str, Any]) -> str:
    parts = [
        row.get("tagline") or "",
        row.get("description") or "",
        row.get("category") or "",
        row.get("sub_category") or "",
        row.get("primary_city") or "",
        " ".join(row.get("specialities") or []),
        " ".join(row.get("keywords") or []),
    ]
    return " | ".join(p.strip() for p in parts if p and str(p).strip())


def index_business_embedding(community_id: str, business_id: str) -> dict[str, Any]:
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT b.id, b.business_id, b.business_name, b.tagline, b.description,
                   b.category, b.sub_category, b.primary_city, b.specialities, b.keywords
            FROM businesses b
            JOIN communities c ON c.id = b.community_id
            WHERE c.community_id = %s AND b.business_id = %s
            """,
            (community_id, business_id),
        )
        row = cur.fetchone()
        if not row:
            return {"indexed": False, "reason": "not_found"}

        text = build_business_text(row)
        vec, used_fallback = embed_document(row["business_name"], text)
        cur.execute(
            "UPDATE businesses SET embedding = %s::vector WHERE id = %s",
            (vector_literal(vec), row["id"]),
        )
        conn.commit()
        invalidate_facets_cache(community_id)
    return {"indexed": True, "businessId": business_id, "fallback": used_fallback}


def get_community_facets(community_id: str) -> dict[str, Any]:
    """Load real cities and categories from PostgreSQL (zero hardcoded lists)."""
    now = time.monotonic()
    with _facet_lock:
        cached = _facet_cache.get(community_id)
        if cached and cached[0] > now:
            return cached[1]

    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT DISTINCT b.primary_city
            FROM businesses b
            JOIN communities c ON c.id = b.community_id
            WHERE c.community_id = %s
              AND b.publication_status = 'published'
              AND b.primary_city <> ''
            ORDER BY b.primary_city
            """,
            (community_id,),
        )
        cities = [r["primary_city"] for r in cur.fetchall()]

        cur.execute(
            """
            SELECT DISTINCT b.category
            FROM businesses b
            JOIN communities c ON c.id = b.community_id
            WHERE c.community_id = %s
              AND b.publication_status = 'published'
              AND b.category <> ''
            ORDER BY b.category
            """,
            (community_id,),
        )
        categories = [r["category"] for r in cur.fetchall()]

        cur.execute(
            """
            SELECT name, sub_categories
            FROM categories
            WHERE community_id IN ('*', %s)
            """,
            (community_id,),
        )
        aliases: dict[str, list[str]] = {}
        for r in cur.fetchall():
            aliases.setdefault(r["name"], []).extend(r["sub_categories"] or [])

    result = {"cities": cities, "categories": categories,
              "categoryAliases": aliases}
    with _facet_lock:
        _facet_cache[community_id] = (
            now + settings.facet_cache_ttl_seconds, result)

    return result


def fuse_rrf(
    vector_rows: list[dict[str, Any]],
    keyword_rows: list[dict[str, Any]],
    k: int,
    top_k: int,
) -> list[dict[str, Any]]:
    scores: dict[str, float] = {}
    records: dict[str, dict[str, Any]] = {}

    for rank, row in enumerate(vector_rows, start=1):
        bid = row["business_id"]
        scores[bid] = scores.get(bid, 0.0) + 1.0 / (k + rank)
        records[bid] = row

    for rank, row in enumerate(keyword_rows, start=1):
        bid = row["business_id"]
        scores[bid] = scores.get(bid, 0.0) + 1.0 / (k + rank)
        records.setdefault(bid, row)

    ranked_ids = sorted(
        scores.keys(), key=lambda bid: scores[bid], reverse=True)[:top_k]
    return [{**records[bid], "score": round(scores[bid], 6)} for bid in ranked_ids]


def apply_similarity_guardrail(
    rows: list[dict[str, Any]],
    min_similarity: float,
    max_drop: float,
) -> list[dict[str, Any]]:
    if not rows:
        return []
    top_sim = float(rows[0].get("similarity") or 0.0)
    floor = max(min_similarity, top_sim - max_drop)
    return [r for r in rows if float(r.get("similarity") or 0.0) >= floor]


def hybrid_search(
    community_id: str,
    query_vec: list[float],
    query_text: str,
    top_k: int,
    category: str | None = None,
    city: str | None = None,
    verified_only: bool = False,
) -> list[dict[str, Any]]:
    filters = ["c.community_id = %s", "b.publication_status = 'published'"]
    params: list[Any] = [community_id]

    if category:
        filters.append("b.category = %s")
        params.append(category)
    if city:
        filters.append("LOWER(b.primary_city) = LOWER(%s)")
        params.append(city.strip())
    if verified_only:
        filters.append("b.is_verified = TRUE")

    where_sql = " AND ".join(filters)
    select_cols = """
        b.business_id, b.business_name, b.category, b.sub_category,
        b.tagline, b.description, b.primary_city, b.is_verified, b.claim_status
    """

    with get_conn() as conn, conn.cursor() as cur:
        lit = vector_literal(query_vec)
        like_q = f"%{query_text}%"
        cte_sql = f"""
        WITH vec AS (
            SELECT {select_cols},
                   (1 - (b.embedding <=> %s::vector))::double precision AS similarity
            FROM businesses b
            JOIN communities c ON c.id = b.community_id
            WHERE {where_sql}
              AND b.embedding IS NOT NULL
              AND (1 - (b.embedding <=> %s::vector)) >= %s
            ORDER BY b.embedding <=> %s::vector
            LIMIT %s
        ),
        kw AS (
            SELECT {select_cols},
                   NULL::double precision AS similarity
            FROM businesses b
            JOIN communities c ON c.id = b.community_id
            WHERE {where_sql}
              AND (
                b.search_vector @@ websearch_to_tsquery('simple', %s)
                OR b.business_name ILIKE %s
                OR b.tagline ILIKE %s
                OR b.category ILIKE %s
                OR b.keywords::text ILIKE %s
                OR b.specialities::text ILIKE %s
              )
            ORDER BY ts_rank(b.search_vector, websearch_to_tsquery('simple', %s)) DESC NULLS LAST,
                     b.is_verified DESC
            LIMIT %s
        )
        SELECT 'vec' AS src, * FROM vec
        UNION ALL
        SELECT 'kw' AS src, * FROM kw"""

        sql_params = (
            lit, *params, lit, settings.min_vector_similarity, lit, settings.candidate_limit,
            *params, query_text, like_q, like_q, like_q, like_q, like_q, query_text, settings.candidate_limit,
        )
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(cte_sql, sql_params)
        all_rows = list(cur.fetchall())

    vec_rows = apply_similarity_guardrail(
        [r for r in all_rows if r["src"] == "vec"],
        min_similarity=settings.min_vector_similarity,
        max_drop=settings.max_similarity_drop,
    )
    kw_rows = [r for r in all_rows if r["src"] == "kw"]

    fused = fuse_rrf(vec_rows, kw_rows, settings.rrf_k, top_k)
    return [
        {
            "businessId": r["business_id"],
            "businessName": r["business_name"],
            "category": r["category"],
            "subCategory": r["sub_category"] or "",
            "tagline": r["tagline"] or "",
            "description": r["description"] or "",
            "city": r["primary_city"] or "",
            "isVerified": bool(r["is_verified"]),
            "claimStatus": r["claim_status"],
            "score": r["score"],
            "similarity": round(float(r["similarity"]), 4) if r.get("similarity") is not None else None,
        }
        for r in fused
    ]
