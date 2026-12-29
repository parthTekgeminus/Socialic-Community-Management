from typing import Any
import httpx
from django.conf import settings


def _headers() -> dict[str, str]:
    return {"X-Internal-Token": settings.AI_INTERNAL_TOKEN}


def request_business_index(community_id: str, business_id: str) -> None:
    if not settings.AI_SERVICE_URL or not settings.AI_INTERNAL_TOKEN:
        return
    try:
        httpx.post(
            f"{settings.AI_SERVICE_URL}/ai/index/business",
            json={"communityId": community_id, "businessId": business_id},
            headers=_headers(),
            timeout=8.0,
        )
    except httpx.HTTPError as exc:
        print(f"[AI:INDEX_WARN] {business_id}: {exc}")


def run_ai_search(
    community_id: str,
    query: str,
    category: str | None = None,
    city: str | None = None,
    top_k: int = 8,
) -> dict[str, Any]:
    resp = httpx.post(
        f"{settings.AI_SERVICE_URL}/ai/search",
        json={
            "communityId": community_id,
            "query": query,
            "category": category,
            "city": city,
            "topK": top_k,
        },
        headers=_headers(),
        timeout=30.0,
    )
    resp.raise_for_status()
    return resp.json()
