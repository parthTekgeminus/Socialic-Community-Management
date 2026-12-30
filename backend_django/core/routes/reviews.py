"""Community admins approve new cards and decide who has the verified tick."""

from datetime import datetime, timezone

from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.models import Business
from core.schemas.business import sanitize_business_for_viewer
from core.services.auth_service import require_auth, require_role
from core.utils.errors import ApiError, api_endpoint, parse_json_body

MAX_PER_LIST = 50


@api_endpoint(["GET"])
def review_queue(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    require_role(auth, "community_admin", "super_admin")

    cards = Business.objects.select_related("community").filter(community=request.tenant)
    pending = cards.filter(publication_status=Business.PublicationStatus.PENDING_REVIEW)
    renamed = cards.filter(
        publication_status=Business.PublicationStatus.PUBLISHED, is_verified=False
    ).exclude(verified_name="")

    return JsonResponse(
        {
            "pending": [
                sanitize_business_for_viewer(b, auth) for b in pending.order_by("created_at")[:MAX_PER_LIST]
            ],
            "renamed": [
                sanitize_business_for_viewer(b, auth) for b in renamed.order_by("updated_at")[:MAX_PER_LIST]
            ],
            "total": pending.count() + renamed.count(),
        }
    )


@csrf_exempt
@api_endpoint(["POST"])
def review_business(request: HttpRequest, business_id: str) -> JsonResponse:
    auth = require_auth(request)
    require_role(auth, "community_admin", "super_admin")
    body = parse_json_body(request)
    action = body.get("action")

    card = Business.objects.filter(community=request.tenant, business_id=business_id)
    biz = card.first()
    if not biz:
        raise ApiError(404, "BUSINESS_NOT_FOUND", "Business listing not found")

    now = datetime.now(timezone.utc)
    if action == "approve":
        card.update(publication_status=Business.PublicationStatus.PUBLISHED, updated_at=now)
    elif action == "remove_tick":
        card.update(is_verified=False, verified_name="", updated_at=now)
    elif action == "give_tick":
        if biz.claim_status != Business.ClaimStatus.CLAIMED:
            raise ApiError(400, "NOT_CLAIMED", "The owner has to claim this card first")
        # Only tick the name the admin saw. The owner may have just changed it.
        ticked = card.filter(business_name=str(body.get("businessName", ""))).update(
            is_verified=True, verified_name="", updated_at=now
        )
        if not ticked:
            raise ApiError(409, "NAME_CHANGED", "The name has just changed. Check it again")
    else:
        raise ApiError(400, "VALIDATION_ERROR", "Choose approve, give_tick or remove_tick")

    updated = card.select_related("community").get()
    return JsonResponse({"business": sanitize_business_for_viewer(updated, auth)})