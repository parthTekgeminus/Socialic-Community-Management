import uuid
from datetime import datetime, timezone
from typing import Any

from django.db import IntegrityError
from django.db.models import Q
from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from core.models import Contact
from core.schemas.contact import sanitize_contact
from core.schemas.custom_fields import validate_custom_fields
from core.services.auth_service import normalize_phone_e164, require_auth
from core.services.contact_import import parse_phonebook_import, try_normalize_phone
from core.utils.errors import ApiError, api_endpoint, parse_int_param, parse_json_body


def _extract_contact_fields(tenant, body: dict[str, Any], partial: bool = False) -> dict[str, Any]:
    fields: dict[str, Any] = {}
    if not partial or "fullName" in body:
        name = str(body.get("fullName", "")).strip()
        if not name:
            raise ApiError(400, "VALIDATION_ERROR", "Contact name is required")
        fields["full_name"] = name
    if "primaryPhone" in body:
        raw_phone = str(body.get("primaryPhone") or "").strip()
        fields["primary_phone"] = normalize_phone_e164(raw_phone) if raw_phone else None
    for js_key, model_key in (
        ("designation", "designation"),
        ("companyName", "company_name"),
        ("websiteUrl", "website_url"),
        ("city", "city"),
        ("category", "category"),
        ("metAt", "met_at"),
        ("notes", "notes"),
    ):
        if js_key in body:
            fields[model_key] = str(body.get(js_key) or "").strip()
    if "phones" in body:
        fields["phones"] = list(body.get("phones") or [])[:10]
    if "emails" in body:
        fields["emails"] = [str(e).strip().lower() for e in (body.get("emails") or []) if str(e).strip()][:5]
    if "tags" in body:
        fields["tags"] = list(dict.fromkeys(str(t).strip() for t in (body.get("tags") or []) if str(t).strip()))[:20]
    if "visibility" in body:
        vis = body["visibility"]
        if vis not in ("private", "community_invited"):
            raise ApiError(400, "VALIDATION_ERROR", "Invalid visibility")
        fields["visibility"] = vis
    if "isExternalBusiness" in body:
        fields["is_external_business"] = bool(body["isExternalBusiness"])
    if "metDate" in body and body["metDate"]:
        fields["met_date"] = datetime.fromisoformat(str(body["metDate"]).replace("Z", "+00:00"))
    if not partial or "customFields" in body:
        specs = (tenant.data_schemas or {}).get("contactFields", [])
        fields["custom_fields"] = validate_custom_fields(specs, body.get("customFields"))
    return fields


@csrf_exempt
@api_endpoint(["GET", "POST"])
def contacts_collection(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    tenant = request.tenant

    if request.method == "POST":
        body = parse_json_body(request)
        fields = _extract_contact_fields(tenant, body, partial=False)
        try:
            contact = Contact.objects.create(
                contact_id=f"cnt_{uuid.uuid4()}",
                community=tenant,
                owner_uid=auth["sub"],
                **fields,
            )
        except IntegrityError as exc:
            raise ApiError(409, "DUPLICATE_CONTACT", "A contact with this phone number already exists") from exc
        return JsonResponse({"contact": sanitize_contact(contact)}, status=201)

    qs = Contact.objects.select_related("community").filter(community=tenant, owner_uid=auth["sub"])
    city = request.GET.get("city", "").strip()
    tag = request.GET.get("tag", "").strip()
    linked = request.GET.get("linked")
    q = request.GET.get("q", "").strip()
    if city:
        qs = qs.filter(city__icontains=city)
    if tag:
        qs = qs.filter(tags__contains=[tag])
    if linked == "true":
        qs = qs.filter(linked_business_id__isnull=False).exclude(linked_business_id="")
    elif linked == "false":
        qs = qs.filter(Q(linked_business_id__isnull=True) | Q(linked_business_id=""))
    if q:
        qs = qs.filter(
            Q(full_name__icontains=q)
            | Q(company_name__icontains=q)
            | Q(designation__icontains=q)
            | Q(primary_phone__icontains=q)
            | Q(city__icontains=q)
            | Q(notes__icontains=q)
        )

    page = parse_int_param(request.GET.get("page"), 1, 1, 500)
    limit = parse_int_param(request.GET.get("limit"), 20, 1, 100)
    total = qs.count()
    items = list(qs.order_by("-updated_at", "full_name")[(page - 1) * limit : page * limit])
    return JsonResponse({"items": [sanitize_contact(c) for c in items], "total": total, "page": page, "limit": limit})


@csrf_exempt
@api_endpoint(["POST"])
def contacts_import(request: HttpRequest) -> JsonResponse:
    auth = require_auth(request)
    tenant = request.tenant
    body = parse_json_body(request)
    fmt = str(body.get("format", "")).strip().lower()
    content = str(body.get("content", ""))
    if not content:
        raise ApiError(400, "VALIDATION_ERROR", "Import file content is required")
    extra_tags = [str(t).strip() for t in (body.get("tags") or []) if str(t).strip()]
    met_at = str(body.get("metAt", "")).strip()
    dry_run = bool(body.get("dryRun", False))

    records, skipped = parse_phonebook_import(fmt, content)
    candidate_phones = {r["primaryPhone"] for r in records if r.get("primaryPhone")}
    existing_phones = set(
        Contact.objects.filter(
            community=tenant, owner_uid=auth["sub"], primary_phone__in=candidate_phones
        ).values_list("primary_phone", flat=True)
    )

    seen_in_file: set[str] = set()
    items: list[dict[str, Any]] = []
    to_insert: list[dict[str, Any]] = []
    dup_existing = dup_in_file = 0

    for rec in records:
        key = try_normalize_phone(rec.get("primaryPhone"))
        if key and key in existing_phones:
            status = "duplicate_existing"
            dup_existing += 1
        elif key and key in seen_in_file:
            status = "duplicate_in_file"
            dup_in_file += 1
        else:
            if key:
                seen_in_file.add(key)
            status = "new"
            to_insert.append(rec)
        items.append({"record": rec, "status": status})

    imported = 0
    if not dry_run and to_insert:
        now = datetime.now(timezone.utc)
        objs = [
            Contact(
                contact_id=f"cnt_{uuid.uuid4()}",
                community=tenant,
                owner_uid=auth["sub"],
                is_external_business=True,
                full_name=rec["fullName"],
                designation=rec.get("designation") or "",
                company_name=rec.get("companyName") or "",
                primary_phone=rec.get("primaryPhone"),
                phones=rec.get("phones", []),
                emails=rec.get("emails", []),
                website_url=rec.get("websiteUrl") or "",
                city=rec.get("city") or "",
                category=rec.get("category") or "",
                met_at=met_at,
                met_date=now if met_at else None,
                notes=rec.get("notes") or "",
                tags=list(dict.fromkeys(rec.get("tags", []) + extra_tags))[:20],
                visibility=Contact.Visibility.PRIVATE,
                custom_fields={},
            )
            for rec in to_insert
        ]
        created = Contact.objects.bulk_create(objs, ignore_conflicts=True)
        imported = len(created)

    return JsonResponse(
        {
            "dryRun": dry_run,
            "summary": {
                "parsed": len(records),
                "imported": imported,
                "duplicateExisting": dup_existing,
                "duplicateInFile": dup_in_file,
                "skipped": len(skipped),
            },
            "items": items,
            "skipped": skipped,
        },
        status=200 if dry_run else 201,
    )


@csrf_exempt
@api_endpoint(["GET", "PATCH", "DELETE"])
def contact_detail(request: HttpRequest, contact_id: str) -> JsonResponse:
    auth = require_auth(request)
    contact = (
        Contact.objects.select_related("community")
        .filter(community=request.tenant, owner_uid=auth["sub"], contact_id=contact_id)
        .first()
    )
    if not contact:
        raise ApiError(404, "CONTACT_NOT_FOUND", "Contact not found")

    if request.method == "GET":
        return JsonResponse({"contact": sanitize_contact(contact)})
    if request.method == "DELETE":
        contact.delete()
        return JsonResponse({"deleted": True})

    body = parse_json_body(request)
    fields = _extract_contact_fields(request.tenant, body, partial=True)
    for k, v in fields.items():
        setattr(contact, k, v)
    try:
        contact.save()
    except IntegrityError as exc:
        raise ApiError(409, "DUPLICATE_CONTACT", "A contact with this phone number already exists") from exc
    return JsonResponse({"contact": sanitize_contact(contact)})
