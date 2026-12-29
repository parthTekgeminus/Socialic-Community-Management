from typing import Any

from core.models import Contact


def sanitize_contact(c: Contact) -> dict[str, Any]:
    dto: dict[str, Any] = {
        "contactId": c.contact_id,
        "communityId": c.community.community_id,
        "ownerUid": c.owner_uid,
        "isExternalBusiness": c.is_external_business,
        "fullName": c.full_name,
        "phones": c.phones or [],
        "emails": c.emails or [],
        "tags": c.tags or [],
        "recentInteractions": c.recent_interactions or [],
        "visibility": c.visibility,
        "customFields": c.custom_fields or {},
        "createdAt": c.created_at.isoformat() if c.created_at else None,
        "updatedAt": c.updated_at.isoformat() if c.updated_at else None,
    }
    for key, val in (
        ("linkedBusinessId", c.linked_business_id),
        ("designation", c.designation),
        ("companyName", c.company_name),
        ("primaryPhone", c.primary_phone),
        ("websiteUrl", c.website_url),
        ("city", c.city),
        ("category", c.category),
        ("metAt", c.met_at),
        ("metDate", c.met_date.isoformat() if c.met_date else None),
        ("notes", c.notes),
    ):
        if val:
            dto[key] = val
    return dto
