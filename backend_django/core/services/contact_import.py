import csv
import io
import re
from typing import Any

from core.services.auth_service import normalize_phone_e164
from core.utils.errors import ApiError

MAX_IMPORT_CONTACTS = 1000


def try_normalize_phone(raw: str | None) -> str | None:
    if not raw or not raw.strip():
        return None
    try:
        return normalize_phone_e164(raw)
    except ApiError:
        return None


def _unescape_vcard(val: str) -> str:
    return (
        val.replace("\\n", "\n")
        .replace("\\N", "\n")
        .replace("\\,", ",")
        .replace("\\;", ";")
        .replace("\\\\", "\\")
        .strip()
    )


def _infer_phone_type(params: str) -> str:
    upper = params.upper()
    if "WHATSAPP" in upper:
        return "whatsapp"
    if any(k in upper for k in ("WORK", "HOME", "LANDLINE", "VOICE")) and "CELL" not in upper:
        return "landline"
    return "mobile"


def parse_vcard_text(content: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    unfolded = re.sub(r"\r?\n[ \t]", "", content.lstrip("\ufeff"))
    records: list[dict[str, Any]] = []
    skipped: list[dict[str, Any]] = []
    in_card = False
    card_idx = 0
    card: dict[str, Any] = {}
    seen_phones: set[str] = set()
    seen_emails: set[str] = set()

    for raw_line in unfolded.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if line.upper() == "BEGIN:VCARD":
            in_card = True
            card_idx += 1
            card = {"phones": [], "emails": [], "tags": []}
            seen_phones, seen_emails = set(), set()
            continue
        if line.upper() == "END:VCARD":
            if not in_card:
                continue
            in_card = False
            name = card.get("fullName") or card.get("fallbackName") or card.get("primaryPhone")
            if not name and not card.get("primaryPhone"):
                skipped.append({"row": card_idx, "reason": "Missing name and valid phone number"})
                continue
            records.append(
                {
                    "fullName": name,
                    "designation": card.get("designation"),
                    "companyName": card.get("companyName"),
                    "primaryPhone": card.get("primaryPhone"),
                    "phones": card["phones"][:10],
                    "emails": card["emails"][:5],
                    "websiteUrl": card.get("websiteUrl"),
                    "city": card.get("city"),
                    "notes": card.get("notes"),
                    "tags": list(dict.fromkeys(card["tags"]))[:20],
                }
            )
            continue
        if not in_card or ":" not in line:
            continue

        left, raw_val = line.split(":", 1)
        field_part, *param_parts = left.split(";")
        field = re.sub(r"^item\d+\.", "", field_part, flags=re.I).upper()
        params = ";".join(param_parts)

        if field == "FN":
            card["fullName"] = _unescape_vcard(raw_val) or card.get("fullName")
        elif field == "N":
            parts = [_unescape_vcard(p) for p in raw_val.split(";")]
            assembled = " ".join(p for p in (parts[1:2] + parts[2:3] + parts[0:1]) if p)
            if assembled:
                card["fallbackName"] = assembled
        elif field == "ORG":
            org = _unescape_vcard(raw_val.split(";")[0])
            if org:
                card["companyName"] = org
        elif field == "TITLE":
            card["designation"] = _unescape_vcard(raw_val) or card.get("designation")
        elif field == "TEL":
            norm = try_normalize_phone(raw_val)
            cleaned = norm or raw_val.strip()
            if cleaned and cleaned not in seen_phones:
                seen_phones.add(cleaned)
                card["phones"].append({"number": cleaned, "type": _infer_phone_type(params)})
                if norm and not card.get("primaryPhone"):
                    card["primaryPhone"] = norm
        elif field == "EMAIL":
            email = raw_val.strip().lower()
            if "@" in email and email not in seen_emails:
                seen_emails.add(email)
                card["emails"].append(email)
        elif field == "URL" and not card.get("websiteUrl"):
            card["websiteUrl"] = _unescape_vcard(raw_val)
        elif field == "ADR":
            parts = [_unescape_vcard(p) for p in raw_val.split(";")]
            if len(parts) > 3 and parts[3] and not card.get("city"):
                card["city"] = parts[3]
        elif field == "NOTE":
            card["notes"] = _unescape_vcard(raw_val)
        elif field == "CATEGORIES":
            card["tags"].extend(t for t in (_unescape_vcard(x) for x in raw_val.split(",")) if t)

    return records, skipped


def parse_csv_text(content: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    reader = csv.reader(io.StringIO(content.lstrip("\ufeff")))
    rows = list(reader)
    if not rows:
        return [], []

    header_idx: dict[str, int] = {}
    for idx, raw in enumerate(rows[0]):
        key = re.sub(r"[^a-z0-9]+", "_", raw.strip().lower()).strip("_")
        if key and key not in header_idx:
            header_idx[key] = idx

    def pick(cells: list[str], aliases: tuple[str, ...]) -> str:
        for a in aliases:
            i = header_idx.get(a)
            if i is not None and i < len(cells) and cells[i].strip():
                return cells[i].strip()
        return ""

    records: list[dict[str, Any]] = []
    skipped: list[dict[str, Any]] = []
    for row_num, cells in enumerate(rows[1:], start=2):
        if not any(c.strip() for c in cells):
            continue
        direct_name = pick(cells, ("full_name", "fullname", "name", "contact_name"))
        first = pick(cells, ("first_name", "firstname", "given_name"))
        last = pick(cells, ("last_name", "lastname", "family_name"))
        full_name = direct_name or " ".join(p for p in (first, last) if p)

        raw_phone = pick(cells, ("primary_phone", "phone", "phone_1", "mobile", "mobile_number", "tel", "whatsapp"))
        norm_phone = try_normalize_phone(raw_phone)
        phones = [{"number": norm_phone, "type": "mobile"}] if norm_phone else []

        if not full_name and not norm_phone:
            skipped.append({"row": row_num, "reason": "Missing name and valid phone number"})
            continue

        raw_email = pick(cells, ("email", "email_1", "e_mail", "email_address")).lower()
        raw_tags = pick(cells, ("tags", "labels", "categories"))
        tags = list(dict.fromkeys(t.strip() for t in raw_tags.split(",") if t.strip()))[:20]

        records.append(
            {
                "fullName": full_name or norm_phone or "Contact",
                "designation": pick(cells, ("designation", "title", "role", "job_title")) or None,
                "companyName": pick(cells, ("company_name", "company", "organization", "org")) or None,
                "primaryPhone": norm_phone,
                "phones": phones,
                "emails": [raw_email] if "@" in raw_email else [],
                "websiteUrl": pick(cells, ("website_url", "website", "url")) or None,
                "city": pick(cells, ("city", "locality", "town")) or None,
                "category": pick(cells, ("category", "industry")) or None,
                "notes": pick(cells, ("notes", "note")) or None,
                "tags": tags,
            }
        )
    return records, skipped


def parse_phonebook_import(fmt: str, content: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    if fmt == "vcf":
        records, skipped = parse_vcard_text(content)
    elif fmt == "csv":
        records, skipped = parse_csv_text(content)
    else:
        raise ApiError(400, "INVALID_FORMAT", "format must be 'vcf' or 'csv'")
    if len(records) > MAX_IMPORT_CONTACTS:
        raise ApiError(400, "IMPORT_LIMIT_EXCEEDED", f"Import up to {MAX_IMPORT_CONTACTS} contacts at a time")
    return records, skipped
