from typing import Any
from django.conf import settings
from django.http import HttpRequest, JsonResponse

from core.models import Category, CommunityChapter, EntityType
from core.schemas.tenant import build_public_tenant_payload
from core.utils.errors import api_endpoint


@api_endpoint(["GET"])
def tenant_bootstrap(request: HttpRequest) -> JsonResponse:
    res = JsonResponse(build_public_tenant_payload(request.tenant))
    res["Vary"] = "Host, Origin, x-tenant-slug"
    res["Cache-Control"] = "no-store" if settings.DEBUG else "public, max-age=30"
    return res


@api_endpoint(["GET"])
def tenant_taxonomies(request: HttpRequest) -> JsonResponse:
    tenant = request.tenant
    deps = tenant.dependencies or {}

    chapters = []
    if deps.get("hasChapters"):
        for ch in CommunityChapter.objects.filter(community=tenant, is_active=True).order_by(
            "chapter_number", "chapter_name"
        ):
            item: dict[str, Any] = {
                "chapterId": ch.chapter_id,
                "region": ch.region,
                "chapterName": ch.chapter_name,
            }
            if ch.chapter_number is not None:
                item["chapterNumber"] = ch.chapter_number
            chapters.append(item)

    merged: dict[str, dict[str, Any]] = {}
    for cat in list(Category.objects.filter(community_id="*")) + list(
        Category.objects.filter(community_id=tenant.community_id)
    ):
        merged[cat.name.strip().lower()] = {
            "categoryId": cat.category_id,
            "name": cat.name,
            "subCategories": cat.sub_categories or [],
            "sortOrder": cat.sort_order,
        }
    categories = sorted(merged.values(), key=lambda c: (c["sortOrder"], c["name"].lower()))

    entity_scope = tenant.community_id if deps.get("entityTypeSource") == "community" else "*"
    entity_types = [
        {"country": et.country, "types": et.types or []}
        for et in EntityType.objects.filter(community_id=entity_scope).order_by("country")
    ]

    res = JsonResponse({"chapters": chapters, "categories": categories, "entityTypes": entity_types})
    res["Vary"] = "Host, Origin, x-tenant-slug"
    res["Cache-Control"] = "no-store" if settings.DEBUG else "public, max-age=30"
    return res
