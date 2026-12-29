import hashlib
import hmac
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.http import HttpRequest, HttpResponse

from core.models import Account, Community, Membership, OtpChallenge, RefreshSession
from core.utils.errors import ApiError

REFRESH_COOKIE_NAME = "socialic_refresh_token"
OTP_TTL_MINUTES = 5
MAX_OTP_ATTEMPTS = 3
E164_RE = re.compile(r"^\+[1-9]\d{7,14}$")


def normalize_phone_e164(raw: str) -> str:
    cleaned = re.sub(r"[\s\-()]", "", (raw or "").strip())
    if cleaned.startswith("00"):
        cleaned = "+" + cleaned[2:]
    elif not cleaned.startswith("+"):
        digits = re.sub(r"\D", "", cleaned)
        if len(digits) == 10 and digits[0] in "6789":
            cleaned = "+91" + digits
        elif len(digits) == 11 and digits.startswith("0"):
            cleaned = "+91" + digits[1:]
        elif len(digits) == 12 and digits.startswith("91"):
            cleaned = "+" + digits
        else:
            cleaned = "+" + digits
    if not E164_RE.match(cleaned):
        raise ApiError(400, "INVALID_PHONE", "Enter a valid phone number")
    return cleaned


def _hmac_sha256(value: str) -> str:
    return hmac.new(settings.JWT_SECRET.encode("utf-8"), value.encode("utf-8"), hashlib.sha256).hexdigest()


def hash_otp(challenge_id: str, phone: str, otp: str) -> str:
    return _hmac_sha256(f"{challenge_id}:{phone}:{otp}")


def hash_refresh_token(raw_token: str) -> str:
    return _hmac_sha256(f"refresh:{raw_token}")


def sign_access_token(membership: Membership) -> tuple[str, int]:
    ttl_seconds = settings.JWT_ACCESS_TTL_MIN * 60
    now = datetime.now(timezone.utc)
    payload = {
        "sub": membership.uid,
        "cid": membership.community.community_id,
        "role": membership.role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=ttl_seconds)).timestamp()),
    }
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")
    return token, ttl_seconds


def decode_access_token(token: str, expected_community_id: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise ApiError(401, "INVALID_TOKEN", "Invalid or expired access token") from exc
    if payload.get("cid") != expected_community_id:
        raise ApiError(403, "TENANT_MISMATCH", "Access token does not belong to this community")
    return payload


def optional_auth(request: HttpRequest) -> dict[str, Any] | None:
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    token = header[7:].strip()
    if not token:
        return None
    return decode_access_token(token, request.tenant.community_id)


def require_auth(request: HttpRequest) -> dict[str, Any]:
    auth = optional_auth(request)
    if not auth:
        raise ApiError(401, "UNAUTHENTICATED", "Authentication required")
    return auth


def require_role(auth: dict[str, Any], *roles: str) -> None:
    if auth.get("role") not in roles:
        raise ApiError(403, "FORBIDDEN", "You do not have permission for this action")


def set_refresh_cookie(response: HttpResponse, token: str, expires_at: datetime) -> None:
    response.set_cookie(
        REFRESH_COOKIE_NAME,
        token,
        expires=expires_at,
        httponly=True,
        samesite="Lax",
        secure=not settings.DEBUG,
        path="/api/auth",
    )


def clear_refresh_cookie(response: HttpResponse) -> None:
    response.delete_cookie(REFRESH_COOKIE_NAME, path="/api/auth", samesite="Lax")


def _generate_otp_code() -> str:
    if settings.OTP_PROVIDER == "dev" and settings.DEBUG and re.match(r"^\d{6}$", settings.DEV_OTP):
        return settings.DEV_OTP
    return f"{secrets.randbelow(1_000_000):06d}"


def request_otp_challenge(
    community: Community | None,
    raw_phone: str,
    purpose: str = "login",
    target_business_id: str | None = None,
) -> OtpChallenge:
    phone = normalize_phone_e164(raw_phone)
    code = _generate_otp_code()
    challenge_id = f"otp_{uuid.uuid4()}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=OTP_TTL_MINUTES)

    challenge = OtpChallenge.objects.create(
        challenge_id=challenge_id,
        community=community,
        phone=phone,
        purpose=purpose,
        target_business_id=target_business_id,
        otp_hash=hash_otp(challenge_id, phone, code),
        expires_at=expires_at,
    )

    scope_label = community.slug if community else "platform"
    if settings.OTP_PROVIDER == "dev":
        print(f"[AUTH:DEV_OTP] community={scope_label} purpose={purpose} phone={phone} code={code}")
    else:
        raise ApiError(502, "OTP_PROVIDER_NOT_CONFIGURED", f"Unsupported OTP_PROVIDER: {settings.OTP_PROVIDER}")

    return challenge


def verify_otp_challenge(
    community: Community | None,
    challenge_id: str,
    raw_phone: str,
    otp: str,
    purpose: str = "login",
    target_business_id: str | None = None,
) -> str:
    phone = normalize_phone_e164(raw_phone)
    if not re.match(r"^\d{6}$", (otp or "").strip()):
        raise ApiError(400, "INVALID_OTP_FORMAT", "OTP must be a 6-digit code")

    now = datetime.now(timezone.utc)
    wrong_code = False

    with transaction.atomic():
        challenge = (
            OtpChallenge.objects.select_for_update()
            .filter(
                challenge_id=challenge_id,
                community=community,
                phone=phone,
                purpose=purpose,
                target_business_id=target_business_id,
            )
            .first()
        )
        if not challenge or challenge.used:
            raise ApiError(400, "OTP_INVALID", "Invalid or already used verification code")
        if challenge.expires_at <= now:
            raise ApiError(400, "OTP_EXPIRED", "Verification code has expired")
        if challenge.attempts >= MAX_OTP_ATTEMPTS:
            raise ApiError(429, "OTP_MAX_ATTEMPTS", "Too many incorrect attempts; request a new code")

        expected = hash_otp(challenge.challenge_id, phone, otp.strip())
        if not hmac.compare_digest(challenge.otp_hash, expected):
            OtpChallenge.objects.filter(pk=challenge.pk).update(attempts=F("attempts") + 1)
            wrong_code = True
        else:
            challenge.used = True
            challenge.save(update_fields=["used"])

    if wrong_code:
        raise ApiError(400, "OTP_INCORRECT", "Incorrect verification code")

    return phone


def _issue_session_bundle(
    community: Community,
    membership: Membership,
    user_agent: str,
    ip_address: str | None,
) -> dict[str, Any]:
    access_token, expires_in = sign_access_token(membership)
    raw_refresh = secrets.token_urlsafe(48)
    refresh_expires = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TTL_DAYS)
    RefreshSession.objects.create(
        session_id=f"ses_{uuid.uuid4()}",
        community=community,
        uid=membership.uid,
        refresh_token_hash=hash_refresh_token(raw_refresh),
        user_agent=user_agent[:300],
        ip_address=ip_address,
        expires_at=refresh_expires,
    )
    return {
        "accessToken": access_token,
        "expiresInSeconds": expires_in,
        "refreshToken": raw_refresh,
        "refreshExpiresAt": refresh_expires,
        "membership": membership,
    }


def verify_otp_and_issue_session(
    community: Community,
    challenge_id: str,
    raw_phone: str,
    otp: str,
    purpose: str = "login",
    target_business_id: str | None = None,
    user_agent: str = "",
    ip_address: str | None = None,
) -> dict[str, Any]:
    phone = verify_otp_challenge(
        community=community,
        challenge_id=challenge_id,
        raw_phone=raw_phone,
        otp=otp,
        purpose=purpose,
        target_business_id=target_business_id,
    )

    account, _ = Account.objects.get_or_create(phone=phone, defaults={"is_verified": True})
    if not account.is_verified:
        account.is_verified = True
        account.save(update_fields=["is_verified", "updated_at"])

    membership, _ = Membership.objects.select_related("account", "community", "chapter").get_or_create(
        account=account,
        community=community,
        defaults={
            "uid": f"usr_{uuid.uuid4()}",
            "role": Membership.Role.MEMBER,
            "is_verified": True,
        },
    )
    return _issue_session_bundle(community, membership, user_agent, ip_address)


def rotate_refresh_session(
    community: Community,
    raw_token: str,
    user_agent: str = "",
    ip_address: str | None = None,
) -> dict[str, Any]:
    token_hash = hash_refresh_token(raw_token)
    now = datetime.now(timezone.utc)

    with transaction.atomic():
        session = (
            RefreshSession.objects.select_for_update()
            .filter(community=community, refresh_token_hash=token_hash)
            .first()
        )
        if not session or session.is_revoked or session.expires_at <= now:
            raise ApiError(401, "REFRESH_INVALID", "Session expired; please sign in again")
        session.is_revoked = True
        session.save(update_fields=["is_revoked"])

    membership = (
        Membership.objects.select_related("account", "community", "chapter")
        .filter(community=community, uid=session.uid)
        .first()
    )
    if not membership:
        raise ApiError(401, "USER_NOT_FOUND", "Member account no longer exists")
    return _issue_session_bundle(community, membership, user_agent, ip_address)


def revoke_refresh_session(community: Community, raw_token: str | None) -> None:
    if not raw_token:
        return
    RefreshSession.objects.filter(
        community=community,
        refresh_token_hash=hash_refresh_token(raw_token),
    ).update(is_revoked=True)
