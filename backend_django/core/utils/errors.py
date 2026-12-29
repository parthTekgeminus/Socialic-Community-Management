import functools
import json
from typing import Any, Callable
from django.http import HttpRequest, JsonResponse


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def parse_json_body(request: HttpRequest) -> dict[str, Any]:
    if not request.body:
        return {}
    try:
        data = json.loads(request.body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ApiError(400, "INVALID_JSON", "Request body must be valid JSON") from exc
    if not isinstance(data, dict):
        raise ApiError(400, "INVALID_JSON", "Request body must be a JSON object")
    return data


def parse_int_param(value: str | None, default: int, lo: int, hi: int) -> int:
    try:
        n = int(value) if value is not None else default
    except ValueError:
        return default
    return max(lo, min(hi, n))


def api_endpoint(methods: list[str]) -> Callable:
    allowed = {m.upper() for m in methods}

    def decorator(view_fn: Callable) -> Callable:
        @functools.wraps(view_fn)
        def wrapper(request: HttpRequest, *args: Any, **kwargs: Any) -> JsonResponse:
            if request.method not in allowed:
                return JsonResponse(
                    {"error": f"Method {request.method} not allowed", "code": "METHOD_NOT_ALLOWED"},
                    status=405,
                )
            try:
                return view_fn(request, *args, **kwargs)
            except ApiError as err:
                return JsonResponse({"error": err.message, "code": err.code}, status=err.status)
            except ValueError as err:
                return JsonResponse({"error": str(err), "code": "VALIDATION_ERROR"}, status=400)

        return wrapper

    return decorator
