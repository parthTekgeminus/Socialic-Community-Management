import httpx
from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.routes.businesses import assert_directory_access
from core.services.ai_bridge import run_ai_search
from core.services.auth_service import optional_auth
from core.utils.errors import ApiError, api_endpoint, parse_int_param, parse_json_body


@csrf_exempt
@api_endpoint(["POST"])
def ai_search_proxy(request: HttpRequest) -> JsonResponse:
    viewer = optional_auth(request)
    assert_directory_access(request, viewer)
    body = parse_json_body(request)
    query = str(body.get("query", "")).strip()
    if not query:
        raise ApiError(400, "VALIDATION_ERROR", "query is required")
    try:
        result = run_ai_search(
            community_id=request.tenant.community_id,
            query=query,
            category=str(body.get("category", "")).strip() or None,
            city=str(body.get("city", "")).strip() or None,
            top_k=parse_int_param(str(body.get("topK")) if body.get("topK") else None, 8, 1, 20),
        )
    except httpx.HTTPError as exc:
        raise ApiError(502, "AI_SERVICE_UNAVAILABLE", "AI search service is unreachable") from exc
    return JsonResponse(result)
