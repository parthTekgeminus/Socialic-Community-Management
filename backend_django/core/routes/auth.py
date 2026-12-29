from django.conf import settings
from django.db import IntegrityError, transaction
from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.models import CommunityChapter, Membership
from core.schemas.auth import sanitize_public_user
from core.schemas.custom_fields import validate_custom_fields
from core.services.auth_service import (
    REFRESH_COOKIE_NAME,
    clear_refresh_cookie,
    request_otp_challenge,
    require_auth,
    require_role,
    revoke_refresh_session,
    rotate_refresh_session,
    set_refresh_cookie,
    verify_otp_and_issue_session,
)
from core.utils.errors import ApiError, api_endpoint, parse_json_body


@csrf_exempt
@api_endpoint(["POST"])
def auth_otp_request(request: HttpRequest) -> JsonResponse:
    body = parse_json_body(request)
    challenge = request_otp_challenge(request.tenant, str(body.get("phone", "")))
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
def auth_otp_verify(request: HttpRequest) -> JsonResponse:
    body = parse_json_body(request)
    bundle = verify_otp_and_issue_session(
        community=request.tenant,
        challenge_id=str(body.get("challengeId", "")).strip(),
        raw_phone=str(body.get("phone", "")),
        otp=str(body.get("otp", "")),
        user_agent=request.headers.get("User-Agent", ""),
        ip_address=request.META.get("REMOTE_ADDR"),
    )
    res = JsonResponse(
        {
            "accessToken": bundle["accessToken"],
            "expiresInSeconds": bundle["expiresInSeconds"],
            "user": sanitize_public_user(bundle["membership"]),
        }
    )
    set_refresh_cookie(res, bundle["refreshToken"], bundle["refreshExpiresAt"])
    return res


@csrf_exempt
@api_endpoint(["POST"])
def auth_refresh(request: HttpRequest) -> JsonResponse:
    raw_token = request.COOKIES.get(REFRESH_COOKIE_NAME)
    if not raw_token:
        res = JsonResponse(
            {"error": "No active refresh session cookie found", "code": "REFRESH_TOKEN_MISSING"},
            status=401,
        )
        clear_refresh_cookie(res)
        return res
    try:
        bundle = rotate_refresh_session(
            community=request.tenant,
            raw_token=raw_token,
            user_agent=request.headers.get("User-Agent", ""),
            ip_address=request.META.get("REMOTE_ADDR"),
        )
    except ApiError as err:
        res = JsonResponse({"error": err.message, "code": err.code}, status=err.status)
        clear_refresh_cookie(res)
        return res
    res = JsonResponse(
        {
            "accessToken": bundle["accessToken"],
            "expiresInSeconds": bundle["expiresInSeconds"],
            "user": sanitize_public_user(bundle["membership"]),
        }
    )
    set_refresh_cookie(res, bundle["refreshToken"], bundle["refreshExpiresAt"])
    return res


@csrf_exempt
@api_endpoint(["POST"])
def auth_logout(request: HttpRequest) -> JsonResponse:
    revoke_refresh_session(request.tenant, request.COOKIES.get(REFRESH_COOKIE_NAME))
    res = JsonResponse({"loggedOut": True})
    clear_refresh_cookie(res)
    return res


@api_endpoint(["GET"])
def auth_me(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    membership = (
        Membership.objects.select_related("account", "community", "chapter")
        .filter(community=request.tenant, uid=auth["sub"])
        .first()
    )
    if not membership:
        raise ApiError(404, "USER_NOT_FOUND", "User profile not found")
    return JsonResponse({"user": sanitize_public_user(membership)})


@csrf_exempt
@api_endpoint(["GET", "PUT"])
def profile_view(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    membership = (
        Membership.objects.select_related("account", "community", "chapter")
        .filter(community=request.tenant, uid=auth["sub"])
        .first()
    )
    if not membership:
        raise ApiError(404, "USER_NOT_FOUND", "Member profile not found")

    if request.method == "GET":
        return JsonResponse({"profile": sanitize_public_user(membership)})

    body = parse_json_body(request)
    first_name = str(body.get("firstName", "")).strip()
    last_name = str(body.get("lastName", "")).strip()
    if not first_name or not last_name:
        raise ApiError(400, "VALIDATION_ERROR", "First name and last name are required")

    member_specs = (request.tenant.data_schemas or {}).get("memberFields", [])
    custom_fields = validate_custom_fields(member_specs, body.get("customFields"))

    chapter = None
    deps = request.tenant.dependencies or {}
    if deps.get("hasChapters") and body.get("chapterId"):
        chapter = CommunityChapter.objects.filter(
            community=request.tenant,
            chapter_id=str(body["chapterId"]).strip(),
            is_active=True,
        ).first()
        if not chapter:
            raise ApiError(400, "INVALID_CHAPTER", "Selected chapter does not belong to this community")

    email_val = str(body.get("email", "")).strip().lower() or None
    try:
        with transaction.atomic():
            acc = membership.account
            acc.first_name = first_name
            acc.middle_name = str(body.get("middleName", "")).strip()
            acc.last_name = last_name
            if email_val:
                acc.email = email_val
            acc.save(update_fields=["first_name", "middle_name", "last_name", "email", "updated_at"])

            membership.email = email_val
            membership.alternate_phone = str(body.get("alternatePhone", "")).strip()
            membership.designation = str(body.get("designation", "")).strip()
            membership.employer = str(body.get("employer", "")).strip()
            membership.chapter = chapter
            membership.custom_fields = custom_fields
            membership.is_profile_submitted = True
            membership.save()
    except IntegrityError as exc:
        raise ApiError(409, "EMAIL_ALREADY_IN_USE", "That email is already registered in this community") from exc

    return JsonResponse({"profile": sanitize_public_user(membership)})


@csrf_exempt
@api_endpoint(["PATCH"])
def member_update_role(request: HttpRequest, uid: str) -> JsonResponse:
    auth = require_auth(request)
    require_role(auth, "community_admin", "super_admin")
    body = parse_json_body(request)
    new_role = str(body.get("role", "")).strip()
    if new_role not in ("member", "community_admin"):
        raise ApiError(400, "VALIDATION_ERROR", "role must be 'member' or 'community_admin'")

    membership = (
        Membership.objects.select_related("account", "community", "chapter")
        .filter(community=request.tenant, uid=uid)
        .first()
    )
    if not membership:
        raise ApiError(404, "USER_NOT_FOUND", "Member not found in this community")
    if membership.role == Membership.Role.SUPER_ADMIN and auth["role"] != "super_admin":
        raise ApiError(403, "FORBIDDEN", "Cannot modify a super_admin")

    membership.role = new_role
    membership.save(update_fields=["role", "updated_at"])
    return JsonResponse({"user": sanitize_public_user(membership)})
