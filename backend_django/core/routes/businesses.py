import uuid
from datetime import datetime, timezone
from typing import Any

from django.conf import settings
from django.contrib.postgres.search import SearchVector
from django.db import transaction
from django.db.models import Q
from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.models import Business, Contact, Membership
from core.schemas.auth import sanitize_public_user
from core.schemas.business import mask_phone_number, sanitize_business_for_viewer
from core.schemas.custom_fields import validate_custom_fields
from core.services.ai_bridge import request_business_index
from core.services.auth_service import (
    normalize_phone_e164,
    optional_auth,
    request_otp_challenge,
    require_auth,
    require_role,
    set_refresh_cookie,
    verify_otp_and_issue_session,
)
from core.utils.errors import ApiError, api_endpoint, parse_int_param, parse_json_body


def assert_directory_access(
    request: HttpRequest, viewer: dict[str, Any] | None, require_mine: bool = False
) -> None:
    if require_mine and not viewer:
        raise ApiError(401, "AUTHENTICATION_REQUIRED", "Sign in to view your businesses")
    if not (request.tenant.dependencies or {}).get("publicDirectory", True) and not viewer:
        raise ApiError(401, "DIRECTORY_PRIVATE", "Sign in to browse this community's business directory")


def _refresh_business_search_vector(business_pk: int) -> None:
    Business.objects.filter(pk=business_pk).update(
        search_vector=(
            SearchVector("business_name", weight="A")
            + SearchVector("tagline", "category", "sub_category", "primary_city", weight="B")
            + SearchVector("description", weight="C")
        )
    )


def _sync_primary_city(addresses: list[dict[str, Any]]) -> str:
    if addresses and isinstance(addresses[0], dict):
        return str(addresses[0].get("city", "")).strip()[:100]
    return ""


def _extract_business_fields(tenant, body: dict[str, Any], partial: bool = False) -> dict[str, Any]:
    fields: dict[str, Any] = {}
    if not partial or "businessName" in body:
        name = str(body.get("businessName", "")).strip()
        if len(name) < 2:
            raise ApiError(400, "VALIDATION_ERROR", "Business name is required")
        fields["business_name"] = name
    if not partial or "category" in body:
        cat = str(body.get("category", "")).strip()
        if not cat:
            raise ApiError(400, "VALIDATION_ERROR", "Category is required")
        fields["category"] = cat
    if not partial or "entityType" in body:
        ent = str(body.get("entityType", "")).strip()
        if not ent:
            raise ApiError(400, "VALIDATION_ERROR", "Entity type is required")
        fields["entity_type"] = ent
    for js_key, model_key in (
        ("subCategory", "sub_category"),
        ("tagline", "tagline"),
        ("description", "description"),
        ("websiteUrl", "website_url"),
    ):
        if js_key in body:
            fields[model_key] = str(body.get(js_key) or "").strip()
    for js_key, model_key in (
        ("specialities", "specialities"),
        ("keywords", "keywords"),
        ("phones", "phones"),
    ):
        if js_key in body:
            fields[model_key] = list(body.get(js_key) or [])
    if "emails" in body:
        fields["emails"] = [str(e).strip().lower() for e in (body.get("emails") or []) if str(e).strip()][:5]
    if "hideOwnerInfo" in body:
        fields["hide_owner_info"] = bool(body.get("hideOwnerInfo"))
    if "addresses" in body:
        addresses = list(body.get("addresses") or [])[:20]
        fields["addresses"] = addresses
        fields["primary_city"] = _sync_primary_city(addresses)
    if not partial or "ownerContact" in body:
        oc = body.get("ownerContact") or {}
        oc_name = str(oc.get("name", "")).strip()
        oc_phone = str(oc.get("phone", "")).strip()
        if not oc_name or not oc_phone:
            raise ApiError(400, "VALIDATION_ERROR", "Owner contact name and phone are required")
        owner_contact = {"name": oc_name, "phone": oc_phone}
        oc_email = str(oc.get("email", "")).strip().lower()
        if oc_email:
            owner_contact["email"] = oc_email
        fields["owner_contact"] = owner_contact
    if not partial or "customFields" in body:
        specs = (tenant.data_schemas or {}).get("businessFields", [])
        fields["custom_fields"] = validate_custom_fields(specs, body.get("customFields"))
    return fields


@csrf_exempt
@api_endpoint(["GET", "POST"])
def businesses_collection(request: HttpRequest) -> JsonResponse:
    tenant = request.tenant
    if request.method == "POST":
        auth = require_auth(request)
        body = parse_json_body(request)
        fields = _extract_business_fields(tenant, body, partial=False)
        pub_status = (
            Business.PublicationStatus.PENDING_REVIEW
            if (tenant.dependencies or {}).get("requireAdminApproval")
            else Business.PublicationStatus.PUBLISHED
        )
        biz = Business.objects.create(
            business_id=f"biz_{uuid.uuid4()}",
            community=tenant,
            owner_uid=auth["sub"],
            listed_by_uid=auth["sub"],
            listed_via=Business.ListedVia.SELF,
            claim_status=Business.ClaimStatus.CLAIMED,
            claimed_at=datetime.now(timezone.utc),
            is_verified=False,
            publication_status=pub_status,
            **fields,
        )
        _refresh_business_search_vector(biz.pk)
        request_business_index(tenant.community_id, biz.business_id)
        Membership.objects.filter(community=tenant, uid=auth["sub"]).update(is_business_submitted=True)
        return JsonResponse({"business": sanitize_business_for_viewer(biz, auth)}, status=201)

    viewer = optional_auth(request)
    mine_only = request.GET.get("mine") == "true"
    assert_directory_access(request, viewer, require_mine=mine_only)
    is_admin = bool(viewer and viewer.get("role") in ("community_admin", "super_admin"))

    qs = Business.objects.select_related("community").filter(community=tenant)
    if mine_only and viewer:
        qs = qs.filter(owner_uid=viewer["sub"])
    elif not is_admin:
        qs = qs.filter(publication_status=Business.PublicationStatus.PUBLISHED)

    category = request.GET.get("category", "").strip()
    city = request.GET.get("city", "").strip()
    q = request.GET.get("q", "").strip()
    if category:
        qs = qs.filter(category=category)
    if city:
        qs = qs.filter(Q(primary_city__icontains=city) | Q(addresses__icontains=city))
    if q:
        qs = qs.filter(
            Q(business_name__icontains=q)
            | Q(tagline__icontains=q)
            | Q(description__icontains=q)
            | Q(category__icontains=q)
            | Q(sub_category__icontains=q)
            | Q(primary_city__icontains=q)
            | Q(keywords__icontains=q)
            | Q(specialities__icontains=q)
        )

    page = parse_int_param(request.GET.get("page"), 1, 1, 500)
    limit = parse_int_param(request.GET.get("limit"), 20, 1, 50)
    total = qs.count()
    items = list(qs.order_by("-is_verified", "business_name")[(page - 1) * limit : page * limit])

    return JsonResponse(
        {
            "items": [sanitize_business_for_viewer(b, viewer) for b in items],
            "total": total,
            "page": page,
            "limit": limit,
        }
    )


@csrf_exempt
@api_endpoint(["POST"])
def business_on_behalf(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    require_role(auth, "community_admin", "super_admin")
    tenant = request.tenant
    body = parse_json_body(request)
    fields = _extract_business_fields(tenant, body, partial=False)

    normalized_phone = normalize_phone_e164(fields["owner_contact"]["phone"])
    fields["owner_contact"]["phone"] = normalized_phone

    listed_via = body.get("listedVia", "community_admin")
    if listed_via not in ("community_admin", "phonebook_import"):
        raise ApiError(400, "VALIDATION_ERROR", "Invalid listedVia value")

    linked_contact_id = str(body.get("linkedContactId", "")).strip() or None
    if linked_contact_id:
        contact = Contact.objects.filter(
            community=tenant, owner_uid=auth["sub"], contact_id=linked_contact_id
        ).first()
        if not contact:
            raise ApiError(404, "CONTACT_NOT_FOUND", "Contact not found")
        if contact.linked_business_id:
            raise ApiError(409, "CONTACT_ALREADY_LINKED", "This contact is already linked to a business listing")

    biz = Business.objects.create(
        business_id=f"biz_{uuid.uuid4()}",
        community=tenant,
        owner_uid=None,
        listed_by_uid=auth["sub"],
        listed_via=listed_via,
        referred_by_uid=str(body.get("referredByUid", "")).strip() or None,
        claim_status=Business.ClaimStatus.UNCLAIMED,
        is_verified=False,
        publication_status=Business.PublicationStatus.PUBLISHED,
        **fields,
    )
    _refresh_business_search_vector(biz.pk)
    request_business_index(tenant.community_id, biz.business_id)

    if linked_contact_id:
        Contact.objects.filter(community=tenant, owner_uid=auth["sub"], contact_id=linked_contact_id).update(
            linked_business_id=biz.business_id,
            is_external_business=False,
        )

    return JsonResponse(
        {
            "business": sanitize_business_for_viewer(biz, auth),
            "consentNotice": {"sent": False, "provider": settings.OTP_PROVIDER},
        },
        status=201,
    )


def _get_claimable_business(tenant, business_id: str) -> tuple[Business, str]:
    biz = Business.objects.select_related("community").filter(community=tenant, business_id=business_id).first()
    if not biz:
        raise ApiError(404, "BUSINESS_NOT_FOUND", "Business listing not found")
    if biz.claim_status != Business.ClaimStatus.UNCLAIMED or biz.owner_uid:
        raise ApiError(409, "BUSINESS_ALREADY_CLAIMED", "This business listing has already been claimed")
    raw_phone = str((biz.owner_contact or {}).get("phone", "")).strip()
    if not raw_phone:
        raise ApiError(400, "CLAIM_PHONE_MISSING", "This listing does not have a claimable phone number")
    return biz, normalize_phone_e164(raw_phone)


@csrf_exempt
@api_endpoint(["POST"])
def business_claim_request(request: HttpRequest, business_id: str) -> JsonResponse:
    biz, listed_phone = _get_claimable_business(request.tenant, business_id)
    challenge = request_otp_challenge(
        request.tenant,
        listed_phone,
        purpose="claim",
        target_business_id=biz.business_id,
    )
    return JsonResponse(
        {
            "challengeId": challenge.challenge_id,
            "expiresAt": challenge.expires_at.isoformat(),
            "provider": settings.OTP_PROVIDER,
            "maskedPhone": mask_phone_number(listed_phone),
        }
    )


@csrf_exempt
@api_endpoint(["POST"])
def business_claim_verify(request: HttpRequest, business_id: str) -> JsonResponse:
    body = parse_json_body(request)
    biz, listed_phone = _get_claimable_business(request.tenant, business_id)

    bundle = verify_otp_and_issue_session(
        community=request.tenant,
        challenge_id=str(body.get("challengeId", "")).strip(),
        raw_phone=listed_phone,
        otp=str(body.get("otp", "")),
        purpose="claim",
        target_business_id=biz.business_id,
        user_agent=request.headers.get("User-Agent", ""),
        ip_address=request.META.get("REMOTE_ADDR"),
    )

    with transaction.atomic():
        updated = Business.objects.filter(
            pk=biz.pk,
            claim_status=Business.ClaimStatus.UNCLAIMED,
            owner_uid__isnull=True,
        ).update(
            owner_uid=bundle["membership"].uid,
            claim_status=Business.ClaimStatus.CLAIMED,
            claimed_at=datetime.now(timezone.utc),
        )
        if not updated:
            raise ApiError(409, "BUSINESS_ALREADY_CLAIMED", "This business listing has already been claimed")
        Membership.objects.filter(pk=bundle["membership"].pk).update(is_business_submitted=True)

    biz.refresh_from_db()
    viewer = {"sub": bundle["membership"].uid, "role": bundle["membership"].role}
    res = JsonResponse(
        {
            "business": sanitize_business_for_viewer(biz, viewer),
            "accessToken": bundle["accessToken"],
            "expiresInSeconds": bundle["expiresInSeconds"],
            "user": sanitize_public_user(bundle["membership"]),
        }
    )
    set_refresh_cookie(res, bundle["refreshToken"], bundle["refreshExpiresAt"])
    return res


def _update_tick(biz: Business, new_name: str, role: str) -> None:
    """The tick means an admin checked the name, so a new name needs a new check."""
    if new_name == biz.business_name:
        return
    if new_name == biz.verified_name:
        # They changed it back to the name that was checked.
        biz.is_verified = True
        biz.verified_name = ""
    elif biz.is_verified and role not in ("community_admin", "super_admin"):
        biz.is_verified = False
        biz.verified_name = biz.business_name


@csrf_exempt     
@api_endpoint(["GET", "PATCH", "DELETE"])
def business_detail(request: HttpRequest, business_id: str) -> JsonResponse:
    tenant = request.tenant
    biz = Business.objects.select_related("community").filter(community=tenant, business_id=business_id).first()

    if request.method == "GET":
        viewer = optional_auth(request)
        assert_directory_access(request, viewer)
        if not biz:
            raise ApiError(404, "BUSINESS_NOT_FOUND", "Business listing not found")
        is_owner = bool(viewer and biz.owner_uid and viewer["sub"] == biz.owner_uid)
        is_admin = bool(viewer and viewer["role"] in ("community_admin", "super_admin"))
        if biz.publication_status == Business.PublicationStatus.PENDING_REVIEW and not (is_owner or is_admin):
            raise ApiError(404, "BUSINESS_NOT_FOUND", "Business listing not found")
        return JsonResponse({"business": sanitize_business_for_viewer(biz, viewer)})

    auth = require_auth(request)
    if not biz:
        raise ApiError(404, "BUSINESS_NOT_FOUND", "Business listing not found")
    is_privileged = (biz.owner_uid == auth["sub"]) or auth["role"] in ("community_admin", "super_admin")
    if not is_privileged:
        raise ApiError(403, "FORBIDDEN", "You can only manage businesses that you own")

    if request.method == "DELETE":
        owner_uid = biz.owner_uid
        biz.delete()
        remaining = 0
        if owner_uid:
            remaining = Business.objects.filter(community=tenant, owner_uid=owner_uid).count()
            if remaining == 0:
                Membership.objects.filter(community=tenant, uid=owner_uid).update(is_business_submitted=False)
        return JsonResponse({"deleted": True, "remainingCount": remaining})

    body = parse_json_body(request)
    fields = _extract_business_fields(tenant, body, partial=True)
    with transaction.atomic():
        # Lock the card, so an edit can't undo an admin's review made at the same time.
        biz = Business.objects.select_for_update(of=("self",)).select_related("community").get(pk=biz.pk)
        _update_tick(biz, fields.get("business_name", biz.business_name), auth["role"])
        for k, v in fields.items():
            setattr(biz, k, v)
        biz.save()
    _refresh_business_search_vector(biz.pk)
    request_business_index(tenant.community_id, biz.business_id)
    return JsonResponse({"business": sanitize_business_for_viewer(biz, auth)})
