from django.conf import settings
from django.http import HttpRequest, JsonResponse

from core.models import Community

PUBLIC_PLATFORM_PREFIXES = ("/admin", "/static", "/health", "/api/health", "/api/platform/")


def normalize_host(raw_host: str) -> str:
    host = raw_host.split(",")[0].strip().lower()
    if ":" in host:
        host = host.split(":", 1)[0]
    return host.rstrip(".")


def resolve_community(request: HttpRequest) -> Community | None:
    if settings.DEBUG:
        slug_header = request.headers.get("x-tenant-slug", "").strip().lower()
        if slug_header:
            return Community.objects.filter(slug=slug_header, status=Community.Status.ACTIVE).first()

    raw_host = request.headers.get("x-forwarded-host") or request.get_host()
    host = normalize_host(raw_host)

    if host and host not in ("localhost", "127.0.0.1"):
        for suffix in (".socialic.com", ".localhost"):
            if host.endswith(suffix):
                sub = host[: -len(suffix)]
                if sub and "." not in sub:
                    return Community.objects.filter(slug=sub, status=Community.Status.ACTIVE).first()
        return Community.objects.filter(custom_domain=host, status=Community.Status.ACTIVE).first()
    return None


class TenantMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request: HttpRequest):
        request.tenant = None
        path = request.path

        if path.startswith("/api/") and not path.startswith(PUBLIC_PLATFORM_PREFIXES):
            if request.method == "OPTIONS":
                return self.get_response(request)
            tenant = resolve_community(request)
            if not tenant:
                return JsonResponse(
                    {"error": "Active community tenant not found", "code": "TENANT_NOT_FOUND"},
                    status=404,
                )
            request.tenant = tenant

        return self.get_response(request)
