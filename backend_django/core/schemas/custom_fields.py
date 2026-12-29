import re
from typing import Any

from core.utils.errors import ApiError


def strip_empty_custom_fields(raw: dict[str, Any] | None) -> dict[str, Any]:
    if not isinstance(raw, dict):
        return {}
    cleaned: dict[str, Any] = {}
    for key, val in raw.items():
        if val is None or val == "":
            continue
        if isinstance(val, list) and len(val) == 0:
            continue
        cleaned[key] = val
    return cleaned


def validate_custom_fields(specs: list[dict[str, Any]], raw: dict[str, Any] | None) -> dict[str, Any]:
    data = strip_empty_custom_fields(raw)
    spec_by_key = {s["key"]: s for s in specs if isinstance(s, dict) and s.get("key")}
    unknown = set(data.keys()) - set(spec_by_key.keys())
    if unknown:
        raise ApiError(400, "VALIDATION_ERROR", f"Unknown custom fields: {', '.join(sorted(unknown))}")

    result: dict[str, Any] = {}
    for key, spec in spec_by_key.items():
        val = data.get(key)
        if val is None:
            if spec.get("required"):
                raise ApiError(400, "VALIDATION_ERROR", f"Missing required field: {key}")
            continue
        pattern = spec.get("pattern")
        if pattern and isinstance(val, str) and not re.match(pattern, val):
            raise ApiError(400, "VALIDATION_ERROR", f"Invalid format for {spec.get('label', key)}")
        options = spec.get("options")
        if spec.get("type") == "select" and options and val not in options:
            raise ApiError(400, "VALIDATION_ERROR", f"Invalid option for {spec.get('label', key)}")
        result[key] = val
    return result
