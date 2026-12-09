import type { DataFieldSpec } from "../types/tenant";

export type CustomFieldValues = Record<string, unknown>;

export function arrayValue(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function splitValues(value: string): string[] {
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
}

export function validateCustomFields(
  fields: DataFieldSpec[],
  values: CustomFieldValues,
): string | null {
  for (const field of fields) {
    if (!field.required || field.type === "boolean") continue;

    const value = values[field.key];
    if (field.type === "multi_select") {
      const selected = typeof value === "string" ? splitValues(value) : arrayValue(value);
      if (selected.length === 0) {
        return `Choose at least one option for ${field.label}.`;
      }
      continue;
    }
    if (field.type === "tags") {
      const tags = typeof value === "string" ? splitValues(value) : arrayValue(value);
      if (tags.length === 0) return `Add at least one value for ${field.label}.`;
      continue;
    }
    if (value === undefined || value === null || String(value).trim() === "") {
      return `${field.label} is required.`;
    }
  }

  for (const field of fields) {
    const value = values[field.key];
    if (
      (field.type === "text" || field.type === "textarea") &&
      field.pattern &&
      typeof value === "string" &&
      value.trim() !== "" &&
      !new RegExp(field.pattern).test(value.trim())
    ) {
      return `${field.label} format is invalid.`;
    }
  }

  return null;
}

export function serializeCustomFields(
  fields: DataFieldSpec[],
  values: CustomFieldValues,
): CustomFieldValues {
  const result: CustomFieldValues = {};

  for (const field of fields) {
    const value = values[field.key];

    if (field.type === "boolean") {
      result[field.key] = value === true;
      continue;
    }
    if (field.type === "number") {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        result[field.key] = Number(value);
      }
      continue;
    }
    if (field.type === "multi_select") {
      const selected = typeof value === "string" ? splitValues(value) : arrayValue(value);
      if (selected.length > 0 || field.required) result[field.key] = selected;
      continue;
    }
    if (field.type === "tags") {
      const tags = typeof value === "string" ? splitValues(value) : arrayValue(value);
      if (tags.length > 0 || field.required) result[field.key] = tags;
      continue;
    }

    if (typeof value === "string" && (value.trim() !== "" || field.required)) {
      result[field.key] = value.trim();
    }
  }

  return result;
}