"""Community admins change their community's settings here."""

import re
from typing import Any

from django.db import transaction
from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.models import Community
from core.schemas.tenant import build_public_tenant_payload
from core.services.auth_service import require_auth, require_role
from core.utils.errors import ApiError, api_endpoint, parse_json_body

THEME_ID_RE = re.compile(r"[a-z0-9-]{1,40}")


def _text(body: dict[str, Any], key: str, label: str, most: int, least: int = 0) -> str:
    value = body[key]
    text = value.strip() if isinstance(value, str) else None
    if text is None or not least <= len(text) <= most:
        limits = f"{least} to {most}" if least else f"at most {most}"
        raise ApiError(400, "VALIDATION_ERROR",
                       f"{label} must be {limits} characters")
    return text


def _yes_no(body: dict[str, Any], key: str) -> bool:
    if not isinstance(body[key], bool):
        raise ApiError(400, "VALIDATION_ERROR", f"{key} must be true or false")
    return body[key]


@csrf_exempt
@api_endpoint(["PATCH"])
def update_settings(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    require_role(auth, "community_admin", "super_admin")
    body = parse_json_body(request)

    # Only what was sent is changed. Anything else in the request is ignored.
    branding: dict[str, Any] = {}
    dependencies: dict[str, Any] = {}
    feed: dict[str, Any] = {}

    if "name" in body:
        branding["name"] = _text(body, "name", "The name", 100, least=2)
    if "tagline" in body:
        branding["tagline"] = _text(
            body, "tagline", "The line about your community", 200)
    if "themeId" in body:
        theme_id = _text(body, "themeId", "The colour choice", 40, least=1)
        if not THEME_ID_RE.fullmatch(theme_id):
            raise ApiError(400, "VALIDATION_ERROR",
                           "Choose colours from the list")
        branding["themeId"] = theme_id
    if "publicDirectory" in body:
        dependencies["publicDirectory"] = _yes_no(body, "publicDirectory")
    if "requireAdminApproval" in body:
        dependencies["requireAdminApproval"] = _yes_no(
            body, "requireAdminApproval")
    if "announcementText" in body:
        feed["announcementText"] = _text(
            body, "announcementText", "The message", 300)

    with transaction.atomic():
        # Locked, so two admins saving together don't undo each other's changes.
        tenant = Community.objects.select_for_update().get(pk=request.tenant.pk)
        tenant.branding = {**(tenant.branding or {}), **branding}
        tenant.dependencies = {**(tenant.dependencies or {}), **dependencies}
        tenant.feed_config = {**(tenant.feed_config or {}), **feed}
        tenant.save(update_fields=[
                    "branding", "dependencies", "feed_config", "updated_at"])

    return JsonResponse(build_public_tenant_payload(tenant))
