"""Members find each other here. Admins also choose who else is an admin."""

from typing import Any

from django.db import transaction
from django.db.models import Exists, OuterRef, Q
from django.db.models.functions import Lower
from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.models import Business, Community, Membership
from core.schemas.auth import sanitize_public_user
from core.services.auth_service import require_auth, require_role
from core.utils.errors import ApiError, api_endpoint, parse_int_param, parse_json_body

ADMIN_ROLES = ("community_admin", "super_admin")
CARDS_PER_MEMBER = 3


def _cards_to_show(tenant: Community, auth: dict[str, Any]):
    """Live cards, without the ones whose owner chose to stay private."""
    cards = Business.objects.filter(
        community=tenant,
        owner_uid__isnull=False,
        publication_status=Business.PublicationStatus.PUBLISHED,
    )
    if auth["role"] in ADMIN_ROLES:
        return cards
    return cards.filter(Q(hide_owner_info=False) | Q(owner_uid=auth["sub"]))


def _member_row(member: Membership, cards: list[Business], auth: dict[str, Any]) -> dict[str, Any]:
    account = member.account
    row: dict[str, Any] = {
        "name": f"{account.first_name} {account.last_name}".strip(),
        "designation": member.designation,
        "employer": member.employer,
        "role": member.role,
        "isYou": member.uid == auth["sub"],
        "cards": [
            {
                "businessId": card.business_id,
                "businessName": card.business_name,
                "category": card.category,
                "city": card.primary_city,
            }
            for card in cards[:CARDS_PER_MEMBER]
        ],
    }

    # The uid also appears on business cards, so sharing it with everyone would show who owns a private card.
    if auth["role"] in ADMIN_ROLES:
        row["uid"] = member.uid
        row["phone"] = account.phone
    return row


@api_endpoint(["GET"])
def members_list(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    is_admin = auth["role"] in ADMIN_ROLES
    cards = _cards_to_show(request.tenant, auth)

    members = Membership.objects.select_related(
        "account").filter(community=request.tenant)
    if not is_admin:
        # Someone who only typed a code has no name to show yet.
        members = members.exclude(
            account__first_name="", account__last_name="")

        # Every word has to match something, so "XYZ City" finds XYZ's City card.
        for word in request.GET.get("q", "")[:100].split():
            card_matches = cards.filter(owner_uid=OuterRef("uid")).filter(
                Q(business_name__icontains=word)
                | Q(category__icontains=word)
                | Q(sub_category__icontains=word)
                | Q(primary_city__icontains=word)
            )
            matches = (
                Q(account__first_name__contains=word)
                | Q(account__last_name__icontains=word)
                | Q(designation__icontains=word)
                | Q(employer__icontains=word)
                | Q(Exists(card_matches))
            )
            if is_admin:
                matches |= Q(account__phone__icontains=word)
            members = members.filter(matches)

        page = parse_int_param(request.GET.get("page"), 1, 1, 500)
        limit = parse_int_param(request.GET.get("limit"), 20, 1, 50)
        total = members.count()
        ordered = members.order_by(
            Lower("account__first_name"), Lower("account__last_name"), "pk")
        shown = list(ordered[(page-1) * limit: page * limit])

        cards_by_owner: dict[str, list[Business]] = {}
        for card in cards.filter(owner_uid__in=[m.uid for m in shown]).order_by("-is_verified", "business_name"):
            cards_by_owner.setdefault(card.owner_uid, []).append(card)

        return JsonResponse(
            {
                "items": [_member_row(m, cards_by_owner.get(m.uid, []), auth) for m in shown],
                "total": total,
                "page": page,
                "limit": limit,
            }
        )


@csrf_exempt
@api_endpoint(["PATCH"])
def member_role(request: HttpRequest, uid: str) -> JsonResponse:
    auth = require_auth(request)
    require_role(auth, *ADMIN_ROLES)
    new_role = parse_json_body(request).get("role")
    if new_role not in ("member", "community_admin"):
        raise ApiError(400, "VALIDATION_ERROR",
                       "role must be 'member' or 'community_admin'")
    # Nobody can remove themselves, so a community always keeps an admin.
    if uid == auth["sub"]:
        raise ApiError(400, "OWN_ROLE",
                       "Ask another admin to change your role")

    with transaction.atomic():
        # One change at a time, so two admin can't remove each other.
        Community.objects.select_for_update().get(pk=request.tenant.pk)
        members = Membership.objects.select_related("account", "community", "chapter").filter(
            community=request.tenant
        )
        if not members.filter(uid=auth["sub"], role__in=ADMIN_ROLES).exists():
            raise ApiError(403, "FORBIDDEN", "You're no longer an admin")
        member = members.filter(uid=uid).first()
        if not member:
            raise ApiError(404, "USER_NOT_FOUND",
                           "Member not found in this community")
        if member.role == Membership.Role.SUPER_ADMIN:
            raise ApiError(403, "FORBIDDEN",
                           "This admin's role can't be changed here")
        member.role = new_role
        member.save(update_fields=["role", "updated_at"])

    return JsonResponse({"user": sanitize_public_user(member)})
