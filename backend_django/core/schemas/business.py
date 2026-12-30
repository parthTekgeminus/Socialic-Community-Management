import re
from typing import Any

from core.models import Business


def mask_phone_number(phone_e164: str) -> str:
    digits = re.sub(r"\D", "", phone_e164)
    if len(digits) <= 4:
        return "••••"
    last4 = digits[-4:]
    prefix = "+91" if phone_e164.startswith("+91") and len(digits) >= 12 else "+"
    mask_len = max(4, len(digits) - len(last4) - (2 if prefix == "+91" else 0))
    return f"{prefix}{'•' * mask_len}{last4}"


def sanitize_business_for_viewer(biz: Business, viewer: dict[str, Any] | None = None) -> dict[str, Any]:
    viewer_uid = viewer.get("sub") if viewer else None
    viewer_role = viewer.get("role") if viewer else None
    is_admin = viewer_role in ("community_admin", "super_admin")
    is_owner = bool(viewer_uid and biz.owner_uid and viewer_uid == biz.owner_uid)
    is_unclaimed = biz.claim_status == Business.ClaimStatus.UNCLAIMED
    is_lister = bool(viewer_uid and is_unclaimed and biz.listed_by_uid and viewer_uid == biz.listed_by_uid)

    can_view_private = is_owner or is_admin or is_lister
    is_signed_in = viewer is not None
    show_direct = can_view_private or (is_signed_in and not is_unclaimed)
    show_owner = show_direct and (can_view_private or not biz.hide_owner_info)

    dto: dict[str, Any] = {
        "businessId": biz.business_id,
        "communityId": biz.community.community_id,
        "listedVia": biz.listed_via,
        "claimStatus": biz.claim_status,
        "isVerified": biz.is_verified,
        "publicationStatus": biz.publication_status,
        "businessName": biz.business_name,
        "category": biz.category,
        "entityType": biz.entity_type,
        "specialities": biz.specialities or [],
        "keywords": biz.keywords or [],
        "hideOwnerInfo": biz.hide_owner_info,
        "phones": biz.phones if show_direct else [],
        "emails": biz.emails if show_direct else [],
        "addresses": biz.addresses or [],
        "customFields": biz.custom_fields or {},
        "createdAt": biz.created_at.isoformat() if biz.created_at else None,
        "updatedAt": biz.updated_at.isoformat() if biz.updated_at else None,
    }
    if show_owner:
        dto["ownerContact"] = biz.owner_contact
    if can_view_private and biz.verified_name:
        dto["verifiedName"] = biz.verified_name
    for key, val in (
        ("ownerUid", biz.owner_uid),
        ("listedByUid", biz.listed_by_uid),
        ("referredByUid", biz.referred_by_uid),
        ("claimedAt", biz.claimed_at.isoformat() if biz.claimed_at else None),
        ("subCategory", biz.sub_category),
        ("tagline", biz.tagline),
        ("description", biz.description),
        ("logoUrl", biz.logo_url),
        ("websiteUrl", biz.website_url),
    ):
        if val:
            dto[key] = val
    return dto
