import { z, ZodTypeAny } from "zod";
import { IDataFieldSpec } from "../models/common.schemas";

function buildSingleFieldSchema(spec: IDataFieldSpec): ZodTypeAny {
  let schema: ZodTypeAny;

  switch (spec.type) {
    case "text":
    case "textarea": {
      let str = z.string().trim();
      if (spec.required) {
        str = str.min(1, `${spec.label} is required`);
      }
      if (spec.pattern) {
        const regex = new RegExp(spec.pattern);
        str = str.regex(regex, `${spec.label} format is invalid`);
      }
      schema = str;
      break;
    }
    case "number": {
      schema = z.number({ invalid_type_error: `${spec.label} must be a number` });
      break;
    }
    case "boolean": {
      schema = z.boolean({ invalid_type_error: `${spec.label} must be true/false` });
      break;
    }
    case "select": {
      if (spec.options && spec.options.length > 0) {
        schema = z.enum(spec.options as [string, ...string[]]);
      } else {
        schema = z.string().trim();
      }
      break;
    }
    case "multi_select":
    case "tags": {
      const itemSchema =
        spec.options && spec.options.length > 0
          ? z.enum(spec.options as [string, ...string[]])
          : z.string().trim().min(1);
      schema = z.array(itemSchema).max(50);
      break;
    }
    default: {
      schema = z.unknown();
    }
  }

  return spec.required ? schema : schema.optional();
}

/**
 * Compiles a tenant's declarative `dataSchemas` field list into a strict Zod validator
 * so arbitrary unconfigured keys and mismatched BSON types never pollute `customFields`.
 */
export function compileCustomFieldsValidator(fieldSpecs: IDataFieldSpec[]) {
  const shape: Record<string, ZodTypeAny> = {};
  for (const spec of fieldSpecs) {
    shape[spec.key] = buildSingleFieldSchema(spec);
  }
  return z.object(shape).strict();
}

/**
 * Removes undefined/empty/null entries on optional fields so MongoDB partial unique
 * indexes are never polluted by explicit null values.
 */
export function stripNullishFields<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== null && v !== undefined && v !== "") {
      cleaned[k] = v;
    }
  }
  return cleaned as Partial<T>;
}
