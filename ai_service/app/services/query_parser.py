import re
from typing import Any

from app.schemas.query import ParsedQuery

FILLER_PHRASES = (
    r"\bin\b",
    r"\bfrom\b",
    r"\bnear\b",
    r"\baround\b",
    r"\bverified\b",
    r"\btrusted\b",
    r"\bbest\b",
    r"\btop\b",
    r"\bfind\b",
    r"\bshow\b",
    r"\bme\b",
    r"\bgive\b",
    r"\bfor\b",
)

STOP_CATEGORY_WORDS = {
    "and",
    "or",
    "of",
    "the",
    "in",
    "for",
    "services",
    "company",
    "companies",
    "business",
    "businesses",
    "supplier",
    "suppliers",
    "vendor",
    "vendors",
    "dealer",
    "dealers",
}


def _match_city_deterministic(query: str, available_cities: list[str]) -> str | None:
    q_lower = query.lower()
    for city in sorted(available_cities, key=len, reverse=True):
        if not city:
            continue
        if re.search(rf"(?<![a-z0-9]){re.escape(city.lower())}(?![a-z0-9])", q_lower):
            return city
    return None


def _match_category_deterministic(
    query: str,
    available_categories: list[str],
    category_aliases: dict[str, list[str]],
) -> str | None:
    q_tokens = set(re.findall(r"[a-z0-9]+", query.lower())) - STOP_CATEGORY_WORDS
    if not q_tokens:
        return None

    best_cat: str | None = None
    best_score = 0
    tied = False

    for cat in available_categories:
        cat_text = " ".join([cat, *category_aliases.get(cat, [])]).lower()
        cat_tokens = set(re.findall(r"[a-z0-9]+", cat_text)) - STOP_CATEGORY_WORDS
        overlap = len(q_tokens & cat_tokens)
        if overlap > best_score:
            best_score = overlap
            best_cat = cat
            tied = False
        elif overlap > 0 and overlap == best_score:
            tied = True

    if best_score == 0 or tied:
        return None
    return best_cat


def deterministic_parse_query(
    query: str,
    available_cities: list[str],
    available_categories: list[str],
    category_aliases: dict[str, list[str]] | None = None,
) -> ParsedQuery:
    city = _match_city_deterministic(query, available_cities)
    category = _match_category_deterministic(
        query, available_categories, category_aliases or {}
    )
    verified_only = bool(re.search(r"\bverified\b", query, flags=re.IGNORECASE))

    cleaned = query
    if city:
        cleaned = re.sub(
            rf"(?<![a-z0-9]){re.escape(city)}(?![a-z0-9])", " ", cleaned, flags=re.IGNORECASE
        )
    for pattern in FILLER_PHRASES:
        cleaned = re.sub(pattern, " ", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" ,.-?")

    return ParsedQuery(
        semantic_query=cleaned or query.strip(),
        city=city,
        category=category,
        verified_only=verified_only,
    )


def sanitize_parsed_query(
    parsed: ParsedQuery,
    raw_query: str,
    available_cities: list[str],
    available_categories: list[str],
) -> ParsedQuery:
    city_map = {c.lower(): c for c in available_cities}
    cat_map = {c.lower(): c for c in available_categories}

    valid_city = city_map.get(parsed.city.strip().lower()) if parsed.city else None
    valid_cat = cat_map.get(parsed.category.strip().lower()) if parsed.category else None
    semantic = parsed.semantic_query.strip() or raw_query.strip()

    return ParsedQuery(
        semantic_query=semantic,
        city=valid_city,
        category=valid_cat,
        verified_only=bool(parsed.verified_only),
    )


def filter_relevant_results(
    results: list[dict[str, Any]], relevant_indices: list[int]
) -> list[dict[str, Any]]:
    seen: set[int] = set()
    kept: list[dict[str, Any]] = []
    for idx in relevant_indices:
        if 1 <= idx <= len(results) and idx not in seen:
            seen.add(idx)
            kept.append(results[idx - 1])
    return kept


def renumber_citations(summary: str, kept_original_indices: list[int]) -> str:
    mapping = {orig: new_idx for new_idx, orig in enumerate(kept_original_indices, start=1)}

    def replace(match: re.Match[str]) -> str:
        num = int(match.group(1))
        return f"[{mapping[num]}]" if num in mapping else ""

    return re.sub(r"\s+", " ", re.sub(r"\[(\d+)\]", replace, summary)).strip()
