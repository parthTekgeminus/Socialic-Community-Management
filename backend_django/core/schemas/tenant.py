from typing import Any

from core.models import Community


def build_public_tenant_payload(tenant: Community) -> dict[str, Any]:
    deps = tenant.dependencies or {}
    payload: dict[str, Any] = {
        "communityId": tenant.community_id,
        "slug": tenant.slug,
        "kind": tenant.kind,
        "planTier": tenant.plan_tier,
        "branding": tenant.branding,
        "dependencies": {
            "hasChapters": bool(deps.get("hasChapters", False)),
            "chapterLabel": deps.get("chapterLabel"),
            "entityTypeSource": deps.get("entityTypeSource", "country"),
            "requireAdminApproval": bool(deps.get("requireAdminApproval", False)),
            "bizscanEnabled": bool(deps.get("bizscanEnabled", True)),
            "publicDirectory": bool(deps.get("publicDirectory", True)),
            "sso": {"enabled": bool(deps["sso"].get("enabled", False))} if isinstance(deps.get("sso"), dict) else None,
        },
        "dataSchemas": tenant.data_schemas,
    }
    if tenant.custom_domain:
        payload["customDomain"] = tenant.custom_domain
    if tenant.feed_config:
        payload["feedConfig"] = tenant.feed_config
    return payload
