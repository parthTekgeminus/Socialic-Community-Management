import type { IPhoneEntry } from "../models/common.schemas";
import { normalizePhoneE164 } from "./auth.service";
import { AppError } from "../utils/errors";

export const MAX_IMPORT_CONTACTS = 500;

export interface ParsedContactRecord {
  fullName: string;
  designation?: string;
  companyName?: string;
  primaryPhone?: string;
  phones: IPhoneEntry[];
  emails: string[];
  websiteUrl?: string;
  city?: string;
  category?: string;
  notes?: string;
  tags: string[];
}

export interface SkippedImportRow {
  row: number;
  reason: string;
}

export interface ImportParseResult {
  records: ParsedContactRecord[];
  skipped: SkippedImportRow[];
}

export function tryNormalizePhone(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return normalizePhoneE164(trimmed);
  } catch {
    return null;
  }
}

function unescapeVCardValue(value: string): string {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function inferPhoneType(paramsPart: string): IPhoneEntry["type"] {
  const upper = paramsPart.toUpperCase();
  if (upper.includes("WHATSAPP")) return "whatsapp";
  if (upper.includes("WORK") || upper.includes("HOME") || upper.includes("LANDLINE") || upper.includes("VOICE")) {
    return upper.includes("CELL") ? "mobile" : "landline";
  }
  return "mobile";
}

function pushUniquePhone(
  phones: IPhoneEntry[],
  seen: Set<string>,
  raw: string,
  type: IPhoneEntry["type"],
): string | undefined {
  const normalized = tryNormalizePhone(raw);
  const cleaned = normalized ?? raw.trim();
  if (!cleaned || seen.has(cleaned)) return undefined;
  seen.add(cleaned);
  phones.push({ number: cleaned, type });
  return normalized ?? undefined;
}

function pushUniqueEmail(emails: string[], seen: Set<string>, raw: string): void {
  const normalized = raw.trim().toLowerCase();
  if (!normalized || !normalized.includes("@") || seen.has(normalized)) return;
  seen.add(normalized);
  emails.push(normalized);
}

/** Parses RFC 2426 / 6350 vCard (`.vcf`) contact files into normalized records. */
export function parseVCardText(content: string): ImportParseResult {
  // Unfold continuation lines per RFC 6350 before splitting vCard blocks.
  const unfolded = content.replace(/^\uFEFF/, "").replace(/\r?\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);

  const records: ParsedContactRecord[] = [];
  const skipped: SkippedImportRow[] = [];

  let inCard = false;
  let cardIndex = 0;
  let fullName = "";
  let fallbackName = "";
  let designation: string | undefined;
  let companyName: string | undefined;
  let websiteUrl: string | undefined;
  let city: string | undefined;
  let notes: string | undefined;
  let tags: string[] = [];
  let phones: IPhoneEntry[] = [];
  let seenPhones = new Set<string>();
  let emails: string[] = [];
  let seenEmails = new Set<string>();
  let primaryPhone: string | undefined;

  const resetCard = () => {
    fullName = "";
    fallbackName = "";
    designation = undefined;
    companyName = undefined;
    websiteUrl = undefined;
    city = undefined;
    notes = undefined;
    tags = [];
    phones = [];
    seenPhones = new Set<string>();
    emails = [];
    seenEmails = new Set<string>();
    primaryPhone = undefined;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^BEGIN:VCARD$/i.test(line)) {
      inCard = true;
      cardIndex += 1;
      resetCard();
      continue;
    }

    if (/^END:VCARD$/i.test(line)) {
      if (!inCard) continue;
      inCard = false;

      const resolvedName = fullName || fallbackName || primaryPhone || "";
      if (!resolvedName && !primaryPhone) {
        skipped.push({ row: cardIndex, reason: "Missing name and valid phone number" });
        continue;
      }

      records.push({
        fullName: resolvedName,
        designation,
        companyName,
        primaryPhone,
        phones: phones.slice(0, 10),
        emails: emails.slice(0, 5),
        websiteUrl,
        city,
        notes,
        tags: [...new Set(tags)].slice(0, 20),
      });
      continue;
    }

    if (!inCard) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;

    const left = line.slice(0, colonIdx);
    const rawValue = line.slice(colonIdx + 1);
    const semiIdx = left.indexOf(";");
    const fieldName = (semiIdx === -1 ? left : left.slice(0, semiIdx))
      .replace(/^item\d+\./i, "")
      .toUpperCase();
    const paramsPart = semiIdx === -1 ? "" : left.slice(semiIdx + 1);

    switch (fieldName) {
      case "FN": {
        const val = unescapeVCardValue(rawValue);
        if (val) fullName = val;
        break;
      }
      case "N": {
        const parts = rawValue.split(";").map(unescapeVCardValue);
        const last = parts[0] ?? "";
        const first = parts[1] ?? "";
        const middle = parts[2] ?? "";
        const assembled = [first, middle, last].filter(Boolean).join(" ");
        if (assembled) fallbackName = assembled;
        break;
      }
      case "ORG": {
        const org = unescapeVCardValue(rawValue.split(";")[0] ?? "");
        if (org) companyName = org;
        break;
      }
      case "TITLE": {
        const title = unescapeVCardValue(rawValue);
        if (title) designation = title;
        break;
      }
      case "TEL": {
        const normalized = pushUniquePhone(
          phones,
          seenPhones,
          rawValue,
          inferPhoneType(paramsPart),
        );
        if (!primaryPhone && normalized) primaryPhone = normalized;
        break;
      }
      case "EMAIL": {
        pushUniqueEmail(emails, seenEmails, rawValue);
        break;
      }
      case "URL": {
        const url = unescapeVCardValue(rawValue);
        if (url && !websiteUrl) websiteUrl = url;
        break;
      }
      case "ADR": {
        const parts = rawValue.split(";").map(unescapeVCardValue);
        if (parts[3] && !city) city = parts[3];
        break;
      }
      case "NOTE": {
        const note = unescapeVCardValue(rawValue);
        if (note) notes = note;
        break;
      }
      case "CATEGORIES": {
        const items = rawValue
          .split(",")
          .map(unescapeVCardValue)
          .filter(Boolean);
        tags.push(...items);
        break;
      }
      default:
        break;
    }
  }

  return { records, skipped };
}

/** RFC 4180 CSV parser supporting quoted fields, escaped quotes, and embedded newlines. */
function tokenizeCsvRows(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i += 1;
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows;
}

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function pickCell(
  cells: string[],
  headerIndex: Map<string, number>,
  aliases: readonly string[],
): string {
  for (const alias of aliases) {
    const idx = headerIndex.get(alias);
    if (idx !== undefined) {
      const value = cells[idx]?.trim();
      if (value) return value;
    }
  }
  return "";
}

/** Parses CSV phonebook exports into normalized contact records. */
export function parseCsvText(content: string): ImportParseResult {
  const rows = tokenizeCsvRows(content);
  const headerRow = rows[0];
  if (!headerRow || headerRow.length === 0) {
    return { records: [], skipped: [] };
  }

  const headerIndex = new Map<string, number>();
  headerRow.forEach((raw, idx) => {
    const key = normalizeHeader(raw);
    if (key && !headerIndex.has(key)) {
      headerIndex.set(key, idx);
    }
  });

  const records: ParsedContactRecord[] = [];
  const skipped: SkippedImportRow[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const cells = rows[i];
    if (!cells || cells.every((c) => !c)) continue;

    const directName = pickCell(cells, headerIndex, [
      "full_name",
      "fullname",
      "name",
      "contact_name",
    ]);
    const first = pickCell(cells, headerIndex, ["first_name", "firstname", "given_name"]);
    const last = pickCell(cells, headerIndex, ["last_name", "lastname", "family_name"]);
    const fullName = directName || [first, last].filter(Boolean).join(" ");

    const rawPhone = pickCell(cells, headerIndex, [
      "primary_phone",
      "phone",
      "phone_1",
      "mobile",
      "mobile_number",
      "tel",
      "whatsapp",
    ]);
    const rawEmail = pickCell(cells, headerIndex, [
      "email",
      "email_1",
      "e_mail",
      "email_address",
    ]);

    const phones: IPhoneEntry[] = [];
    const seenPhones = new Set<string>();
    const primaryPhone = rawPhone
      ? pushUniquePhone(phones, seenPhones, rawPhone, "mobile")
      : undefined;

    if (!fullName && !primaryPhone) {
      skipped.push({
        row: i + 1,
        reason: "Missing name and valid phone number",
      });
      continue;
    }

    const emails: string[] = [];
    if (rawEmail) pushUniqueEmail(emails, new Set<string>(), rawEmail);

    const rawTags = pickCell(cells, headerIndex, ["tags", "labels", "categories"]);
    const tags = rawTags
      ? [...new Set(rawTags.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 20)
      : [];

    records.push({
      fullName: fullName || primaryPhone || "Contact",
      designation:
        pickCell(cells, headerIndex, ["designation", "title", "role", "job_title"]) ||
        undefined,
      companyName:
        pickCell(cells, headerIndex, ["company_name", "company", "organization", "org"]) ||
        undefined,
      primaryPhone,
      phones,
      emails,
      websiteUrl:
        pickCell(cells, headerIndex, ["website_url", "website", "url"]) || undefined,
      city:
        pickCell(cells, headerIndex, ["city", "locality", "town"]) || undefined,
      category: pickCell(cells, headerIndex, ["category", "industry"]) || undefined,
      notes: pickCell(cells, headerIndex, ["notes", "note"]) || undefined,
      tags,
    });
  }

  return { records, skipped };
}

export function parsePhonebookImport(
  format: "vcf" | "csv",
  content: string,
): ImportParseResult {
  const result =
    format === "vcf" ? parseVCardText(content) : parseCsvText(content);

  if (result.records.length > MAX_IMPORT_CONTACTS) {
    throw new AppError(
      400,
      "IMPORT_LIMIT_EXCEEDED",
      `Import up to ${MAX_IMPORT_CONTACTS} contacts at a time (received ${result.records.length})`,
    );
  }

  return result;
}
