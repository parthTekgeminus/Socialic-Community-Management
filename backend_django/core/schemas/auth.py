from typing import Any

from core.models import Membership


def sanitize_public_user(membership: Membership) -> dict[str, Any]:
    acc = membership.account
    data: dict[str, Any] = {
        "uid": membership.uid,
        "communityId": membership.community.community_id,
        "phone": acc.phone,
        "firstName": acc.first_name,
        "lastName": acc.last_name,
        "role": membership.role,
        "isVerified": membership.is_verified,
        "isProfileSubmitted": membership.is_profile_submitted,
        "isBusinessSubmitted": membership.is_business_submitted,
        "customFields": membership.custom_fields or {},
    }
    optional_map = {
        "alternatePhone": membership.alternate_phone,
        "email": membership.email
        if membership.is_profile_submitted
        else membership.email or acc.email,
        "middleName": acc.middle_name,
        "designation": membership.designation,
        "employer": membership.employer,
        "chapterId": membership.chapter.chapter_id if membership.chapter_id else "",
    }
    for key, val in optional_map.items():
        if val:
            data[key] = val
    return data
