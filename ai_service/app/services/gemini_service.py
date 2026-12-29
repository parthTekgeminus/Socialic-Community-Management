import hashlib
import math
from typing import Any

from google import genai
from google.genai import types

from app.core.config import settings
from app.schemas.query import GroundedOverview, ParsedQuery
from app.services.query_parser import deterministic_parse_query, sanitize_parsed_query

_client: genai.Client | None = None


def _get_client() -> genai.Client | None:
    global _client
    if not settings.gemini_api_key:
        return None
    if _client is None:
        _client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options=types.HttpOptions(
                timeout=8_000,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )
    return _client


def _deterministic_vector(text: str, dim: int) -> list[float]:
    seed = hashlib.sha256(text.lower().encode("utf-8")).digest()
    raw = [((seed[i % len(seed)] + i * 17) %
            256) / 255.0 - 0.5 for i in range(dim)]
    norm = math.sqrt(sum(v * v for v in raw)) or 1.0
    return [v / norm for v in raw]


def _fallback_summary(query: str, sources: list[dict[str, Any]]) -> str:
    names = ", ".join(f"{s['businessName']} [{i + 1}]" for i,
                      s in enumerate(sources[:3]))
    return f"Top matches for “{query}” in your community: {names}."


def embed_query(query: str) -> tuple[list[float], bool]:
    prompt = f"task: search result | query: {query.strip()}"
    client = _get_client()
    if client is None:
        if not settings.allow_offline_fallback:
            raise RuntimeError(
                "GEMINI_API_KEY is missing and offline fallback is disabled")
        return _deterministic_vector(prompt, settings.embedding_dim), True

    resp = client.models.embed_content(
        model=settings.embedding_model,
        contents=prompt,
        config=types.EmbedContentConfig(
            output_dimensionality=settings.embedding_dim),
    )
    return list(resp.embeddings[0].values), False


def embed_document(title: str, body: str) -> tuple[list[float], bool]:
    """Embed exactly ONE business document per call (gemini-embedding-2 aggregates lists)."""
    prompt = f"title: {title.strip()} | text: {body.strip()}"
    client = _get_client()
    if client is None:
        if not settings.allow_offline_fallback:
            raise RuntimeError(
                "GEMINI_API_KEY is missing and offline fallback is disabled")
        return _deterministic_vector(prompt, settings.embedding_dim), True

    resp = client.models.embed_content(
        model=settings.embedding_model,
        contents=prompt,
        config=types.EmbedContentConfig(
            output_dimensionality=settings.embedding_dim),
    )
    return list(resp.embeddings[0].values), False


def parse_query_intent(
    query: str,
    available_cities: list[str],
    available_categories: list[str],
    category_aliases: dict[str, list[str]],
) -> tuple[ParsedQuery, bool]:
    fallback = deterministic_parse_query(
        query, available_cities, available_categories, category_aliases
    )

    # Fast path: unambiguous facet match (e.g. "IT companies in Pune") needs no LLM call.
    word_count = len(fallback.semantic_query.split())
    is_unambiguous = bool(
    fallback.city and fallback.category and word_count <= 4 and " or " not in query.lower()
    )

    if is_unambiguous:
        return fallback, True
    
    client = _get_client()
    if client is None:
        return fallback, True

    prompt = (
        "Extract structured search filters for a business directory query.\n"
        f"Allowed cities: {available_cities}\n"
        f"Allowed categories: {available_categories}\n"
        "Rules:\n"
        "- Only set city if a city from Allowed cities is explicitly named or implied in the query.\n"
        "- Only set category if the query clearly targets one Allowed category.\n"
        "- Otherwise set city/category to null. Never invent values outside the lists.\n"
        "- Put the remaining product/service phrase into semantic_query without the city name.\n\n"
        f"Query: {query}"
    )
    try:
        interaction = client.interactions.create(
            model=settings.summary_model,
            input=prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": ParsedQuery.model_json_schema(),
            },
        )
        parsed = ParsedQuery.model_validate_json(interaction.output_text or "")
        return sanitize_parsed_query(parsed, query, available_cities, available_categories), False
    except Exception as exc:
        print(f"[AI:PARSER_FALLBACK] {type(exc).__name__}: {exc}")
        return fallback, True


def generate_grounded_overview(
    query: str, sources: list[dict[str, Any]]
) -> tuple[str, list[int], bool]:
    if not sources:
        return "No matching published businesses were found in this community.", [], False

    all_indices = list(range(1, len(sources) + 1))
    client = _get_client()
    if client is None:
        if not settings.allow_offline_fallback:
            raise RuntimeError(
                "GEMINI_API_KEY is missing and offline fallback is disabled")
        return _fallback_summary(query, sources), all_indices, True

    lines = [
        f"[{i + 1}] {s['businessName']} | {s['category']} | {s['subCategory']} | {s['city'] or 'N/A'} | "
        f"{s['tagline'] or ''} | {s['description'] or ''}".strip()
        for i, s in enumerate(sources)
    ]
    prompt = (
        "You are a strict community business directory assistant.\n"
        "Inspect the numbered candidate listings below and:\n"
        "1. Select ONLY the 1-based indices that genuinely satisfy the user's request "
        "(respecting business domain, service, and city). Exclude unrelated businesses.\n"
        "2. Write a concise 2-4 sentence summary citing ONLY the kept listings using "
        "their ORIGINAL numbers ([1], [2], etc.). If none truly match, return relevant_indices: [] "
        "and state clearly that no matching businesses were found.\n\n"
        f"Question: {query}\n\n"
        "Candidate listings:\n" + "\n".join(lines)
    )
    try:
        interaction = client.interactions.create(
            model=settings.summary_model,
            input=prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": GroundedOverview.model_json_schema(),
            },
        )
        parsed = GroundedOverview.model_validate_json(
            interaction.output_text or "")
        text = parsed.summary.strip()
        if not text:
            return _fallback_summary(query, sources), all_indices, True

        return text, parsed.relevant_indices, False
    except Exception as exc:
        print(f"[AI:SUMMARY_FALLBACK] {type(exc).__name__}: {exc}")
        if not settings.allow_offline_fallback:
            raise
        return _fallback_summary(query, sources), all_indices, True
