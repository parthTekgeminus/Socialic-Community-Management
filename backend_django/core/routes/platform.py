import hmac
import re
import uuid

from django.conf import settings
from django.db import IntegrityError, transaction
from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.models import Account, Community, Membership
from core.schemas.auth import sanitize_public_user
from core.schemas.tenant import build_public_tenant_payload
from core.services.auth_service import (
    normalize_phone_e164,
    request_otp_challenge,
    verify_otp_challenge,
)
from core.utils.errors import ApiError, api_endpoint, parse_json_body

SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$")
RESERVED_SLUGS = {"admin", "api", "www", "app", "static", "localhost", "health", "sign-in", "get-started"}


def _build_community_url(slug: str) -> str:
    if settings.DEBUG:
        return f"http://{slug}.localhost:5173/sign-in"
    return f"https://{slug}.socialic.com/sign-in"


def _require_platform_key(request: HttpRequest) -> None:
    expected = settings.PLATFORM_ADMIN_KEY
    provided = request.headers.get("X-Platform-Key", "")
    if not expected or not hmac.compare_digest(provided, expected):
        raise ApiError(403, "FORBIDDEN", "Valid platform key required")


@csrf_exempt
@api_endpoint(["GET", "POST"])
def platform_communities(request: HttpRequest) -> JsonResponse:
    if request.method == "GET":
        return platform_list_communities(request)
    return platform_create_community(request)


@api_endpoint(["GET"])
def platform_list_communities(_request: HttpRequest) -> JsonResponse:
    items = []
    for c in Community.objects.filter(status=Community.Status.ACTIVE).order_by("slug"):
        branding = c.branding or {}
        deps = c.dependencies or {}
        items.append(
            {
                "communityId": c.community_id,
                "slug": c.slug,
                "kind": c.kind,
                "name": branding.get("name") or c.slug,
                "tagline": branding.get("tagline", ""),
                "themeId": branding.get("themeId", "modern-minimal"),
                "hasChapters": bool(deps.get("hasChapters", False)),
                "publicDirectory": bool(deps.get("publicDirectory", True)),
                "signInUrl": _build_community_url(c.slug),
            }
        )
    return JsonResponse({"items": items})


@csrf_exempt
@api_endpoint(["POST"])
def platform_create_community(request: HttpRequest) -> JsonResponse:
    _require_platform_key(request)
    body = parse_json_body(request)

    slug = str(body.get("slug", "")).strip().lower()
    name = str(body.get("name", "")).strip()
    admin_phone = normalize_phone_e164(str(body.get("adminPhone", "")))
    if not slug or not name:
        raise ApiError(400, "VALIDATION_ERROR", "slug and name are required")

    kind = body.get("kind", "organization")
    if kind not in ("organization", "individual"):
        raise ApiError(400, "VALIDATION_ERROR", "kind must be 'organization' or 'individual'")

    with transaction.atomic():
        community = Community.objects.create(
            community_id=f"comm_{slug.replace('-', '_')}_{uuid.uuid4().hex[:6]}",
            slug=slug,
            kind=kind,
            branding={
                "name": name,
                "tagline": str(body.get("tagline", "")).strip(),
                "primaryColor": "#3B82F6",
                "accentColor": "#6B7280",
                "typography": "Inter",
                "themeId": str(body.get("themeId", "modern-minimal")).strip() or "modern-minimal",
            },
            dependencies={
                "hasChapters": bool(body.get("hasChapters", False)),
                "chapterLabel": str(body.get("chapterLabel", "")).strip(),
                "entityTypeSource": "country",
                "requireAdminApproval": bool(body.get("requireAdminApproval", False)),
                "bizscanEnabled": True,
                "publicDirectory": bool(body.get("publicDirectory", True)),
            },
        )
        account, _ = Account.objects.get_or_create(
            phone=admin_phone,
            defaults={
                "first_name": str(body.get("adminFirstName", "")).strip(),
                "last_name": str(body.get("adminLastName", "")).strip(),
                "is_verified": True,
            },
        )
        membership = Membership.objects.create(
            uid=f"usr_{uuid.uuid4()}",
            account=account,
            community=community,
            role=Membership.Role.COMMUNITY_ADMIN,
            is_verified=True,
        )

    return JsonResponse(
        {
            "community": build_public_tenant_payload(community),
            "admin": sanitize_public_user(membership),
        },
        status=201,
    )


@csrf_exempt
@api_endpoint(["POST"])
def platform_otp_request(request: HttpRequest) -> JsonResponse:
    body = parse_json_body(request)
    challenge = request_otp_challenge(None, str(body.get("phone", "")), purpose="platform_signup")
    return JsonResponse(
        {
            "challengeId": challenge.challenge_id,
            "phone": challenge.phone,
            "expiresAt": challenge.expires_at.isoformat(),
            "provider": settings.OTP_PROVIDER,
        }
    )


@csrf_exempt
@api_endpoint(["POST"])
def platform_signup_community(request: HttpRequest) -> JsonResponse:
    body = parse_json_body(request)
    slug = str(body.get("slug", "")).strip().lower()
    name = str(body.get("name", "")).strip()
    kind = str(body.get("kind", "organization")).strip()

    if kind not in ("organization", "individual"):
        raise ApiError(400, "VALIDATION_ERROR", "kind must be 'organization' or 'individual'")
    if len(name) < 2 or len(name) > 100:
        raise ApiError(400, "VALIDATION_ERROR", "Name must be between 2 and 100 characters")
    if not SLUG_RE.match(slug) or slug in RESERVED_SLUGS:
        raise ApiError(
            400,
            "INVALID_SLUG",
            "Address slug must be 3-50 lowercase letters, numbers, or hyphens and not reserved",
        )
    if Community.objects.filter(slug=slug).exists():
        raise ApiError(409, "SLUG_TAKEN", "That community address is already taken")

    verified_phone = verify_otp_challenge(
        community=None,
        challenge_id=str(body.get("challengeId", "")).strip(),
        raw_phone=str(body.get("phone", "")),
        otp=str(body.get("otp", "")),
        purpose="platform_signup",
    )

    is_org = kind == "organization"
    theme_id = str(body.get("themeId", "modern-minimal")).strip() or "modern-minimal"
    tagline = str(body.get("tagline", "")).strip()[:200]
    first_name = str(body.get("firstName", "")).strip()[:100]
    last_name = str(body.get("lastName", "")).strip()[:100]

    try:
        with transaction.atomic():
            community = Community.objects.create(
                community_id=f"comm_{slug.replace('-', '_')}_{uuid.uuid4().hex[:6]}",
                slug=slug,
                kind=kind,
                plan_tier=Community.PlanTier.FREE,
                status=Community.Status.ACTIVE,
                branding={
                    "name": name,
                    "tagline": tagline,
                    "logoUrl": "",
                    "primaryColor": "#3B82F6",
                    "accentColor": "#6B7280",
                    "typography": "Inter",
                    "themeId": theme_id,
                },
                dependencies={
                    "hasChapters": bool(body.get("hasChapters", False)) if is_org else False,
                    "chapterLabel": str(body.get("chapterLabel", "")).strip()[:40] if is_org else "",
                    "entityTypeSource": "country",
                    "requireAdminApproval": bool(body.get("requireAdminApproval", False)) if is_org else False,
                    "bizscanEnabled": True,
                    "publicDirectory": bool(body.get("publicDirectory", True)),
                    "sso": {"enabled": False},
                },
            )
            account, created = Account.objects.get_or_create(
                phone=verified_phone,
                defaults={"first_name": first_name, "last_name": last_name, "is_verified": True},
            )
            if not created:
                updated_fields = []
                if not account.is_verified:
                    account.is_verified = True
                    updated_fields.append("is_verified")
                if first_name and not account.first_name:
                    account.first_name = first_name
                    updated_fields.append("first_name")
                if last_name and not account.last_name:
                    account.last_name = last_name
                    updated_fields.append("last_name")
                if updated_fields:
                    account.save(update_fields=[*updated_fields, "updated_at"])

            membership = Membership.objects.create(
                uid=f"usr_{uuid.uuid4()}",
                account=account,
                community=community,
                role=Membership.Role.COMMUNITY_ADMIN,
                is_verified=True,
            )
    except IntegrityError as exc:
        raise ApiError(409, "SLUG_TAKEN", "That community address is already taken") from exc

    return JsonResponse(
        {
            "community": build_public_tenant_payload(community),
            "admin": sanitize_public_user(membership),
            "redirectUrl": _build_community_url(community.slug),
        },
        status=201,
    )
