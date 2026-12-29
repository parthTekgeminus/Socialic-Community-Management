import time
from django.conf import settings
from django.db import connection
from django.http import HttpRequest, JsonResponse

from core.utils.errors import api_endpoint

START_TIME = time.monotonic()


@api_endpoint(["GET"])
def health(_request: HttpRequest) -> JsonResponse:
    connected = True
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:
        connected = False

    return JsonResponse(
        {
            "status": "ok" if connected else "degraded",
            "service": "socialic-backend-django",
            "environment": "development" if settings.DEBUG else "production",
            "database": {"connected": connected, "engine": "postgresql"},
            "uptimeSeconds": round(time.monotonic() - START_TIME),
        },
        status=200 if connected else 503,
    )
