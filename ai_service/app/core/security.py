import hmac

from fastapi import Header, HTTPException

from app.core.config import settings


def verify_internal_token(x_internal_token: str = Header(default="")) -> None:
    if not hmac.compare_digest(x_internal_token, settings.ai_internal_token):
        raise HTTPException(status_code=403, detail="Forbidden")
