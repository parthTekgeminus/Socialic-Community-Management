from app.schemas.query import ParsedQuery
from app.services.query_parser import (
    deterministic_parse_query,
    filter_relevant_results,
    renumber_citations,
    sanitize_parsed_query,
)
from app.services.search_service import apply_similarity_guardrail, fuse_rrf


def test_fuse_rrf_prefers_overlap_across_both_signals():
    vec = [{"business_id": "b1"}, {"business_id": "b2"}]
    kw = [{"business_id": "b2"}, {"business_id": "b3"}]
    fused = fuse_rrf(vec, kw, k=60, top_k=3)
    assert [r["business_id"] for r in fused] == ["b2", "b1", "b3"]


def test_deterministic_parse_extracts_city_and_category_from_db_facets():
    cities = ["Bengaluru", "Mumbai", "Nagpur", "Pune", "Surat"]
    categories = ["IT & Software", "Financial & Legal Services", "Packaging & Wood"]
    aliases = {"IT & Software": ["Web Development", "Cloud & DevOps", "SaaS"]}

    parsed = deterministic_parse_query(
        "IT companies in Pune", cities, categories, aliases
    )
    assert parsed.city == "Pune"
    assert parsed.category == "IT & Software"
    assert parsed.semantic_query.lower() == "it companies"
    assert parsed.verified_only is False


def test_sanitize_parsed_query_drops_hallucinated_values():
    raw = ParsedQuery(semantic_query="solar", city="Mars", category="FakeCat")
    cleaned = sanitize_parsed_query(raw, "solar", ["Pune"], ["Renewable Energy & Solar"])
    assert cleaned.city is None
    assert cleaned.category is None
    assert cleaned.semantic_query == "solar"


def test_apply_similarity_guardrail_drops_weak_tail():
    rows = [
        {"business_id": "a", "similarity": 0.72},
        {"business_id": "b", "similarity": 0.67},
        {"business_id": "c", "similarity": 0.50},
    ]
    kept = apply_similarity_guardrail(rows, min_similarity=0.55, max_drop=0.08)
    assert [r["business_id"] for r in kept] == ["a", "b"]


def test_filter_relevant_results_keeps_only_valid_unique_indices():
    candidates = [{"businessId": "b1"}, {"businessId": "b2"}, {"businessId": "b3"}]
    kept = filter_relevant_results(candidates, [3, 99, 1, 3, 0])
    assert [r["businessId"] for r in kept] == ["b3", "b1"]


def test_renumber_citations_rewrites_kept_indices():
    text = "Top choices are Alpha [1], Gamma [3], and Noise [2]."
    assert renumber_citations(text, [1, 3]) == "Top choices are Alpha [1], Gamma [2], and Noise ."
