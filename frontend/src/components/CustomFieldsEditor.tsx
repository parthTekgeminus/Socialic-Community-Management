import { useId } from "react";
import { GroupIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { DataFieldSpec } from "../types/tenant";
import { arrayValue, type CustomFieldValues } from "../utils/customFields";

const selectClassName =
  "flex h-10 w-full rounded-field border border-input bg-surface px-3.5 py-2 text-sm text-ink shadow-xs transition-[color,box-shadow,border-color] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

function textValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return "";
}

export function CustomFieldsEditor({
  fields,
  values,
  onChange,
  title,
  description = "These fields are configured specifically for this community.",
}: {
  fields: DataFieldSpec[];
  values: CustomFieldValues;
  onChange: (next: CustomFieldValues) => void;
  title: string;
  description?: string;
}) {
  const idPrefix = useId();
  const headingId = `${idPrefix}-heading`;
  if (fields.length === 0) return null;

  const setValue = (key: string, value: unknown) => {
    onChange({ ...values, [key]: value });
  };

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-link">
          <GroupIcon aria-hidden="true" className="size-4" />
        </span>
        <div>
          <h2 id={headingId} className="text-lg font-bold text-ink">
            {title}
          </h2>
          <p className="text-xs text-ink-muted">{description}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const id = `${idPrefix}-${field.key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
          const value = values[field.key];

          if (field.type === "boolean") {
            return (
              <label
                key={field.key}
                htmlFor={id}
                className="flex items-start gap-3 sm:col-span-2"
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={value === true}
                  onChange={(event) =>
                    setValue(field.key, event.target.checked)
                  }
                  aria-required={field.required || undefined}
                  className="mt-1 size-4 accent-primary"
                />
                <span>
                  <span className="font-semibold text-ink">{field.label}</span>
                  {field.required && (
                    <span className="ml-1 text-danger" aria-hidden="true">
                      *
                    </span>
                  )}
                </span>
              </label>
            );
          }

          if (
            (field.type === "multi_select" || field.type === "tags") &&
            (field.options?.length ?? 0) > 0
          ) {
            const selected = arrayValue(value);
            return (
              <fieldset key={field.key} className="sm:col-span-2">
                <legend className="text-sm font-semibold text-ink">
                  {field.label}
                  {field.required && (
                    <span className="ml-1 text-danger" aria-hidden="true">
                      *
                    </span>
                  )}
                </legend>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                  {(field.options ?? []).map((option) => (
                    <label
                      key={option}
                      className="flex items-center gap-2 text-sm text-ink"
                    >
                      <input
                        type="checkbox"
                        name={field.key}
                        value={option}
                        required={field.required}
                        checked={selected.includes(option)}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...selected, option]
                            : selected.filter((item) => item !== option);
                          setValue(field.key, next);
                        }}
                        className="size-4 accent-primary"
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          }

          const label = (
            <Label htmlFor={id}>
              {field.label}
              {field.required && (
                <span className="text-danger" aria-hidden="true">
                  *
                </span>
              )}
            </Label>
          );

          return (
            <div key={field.key} className="space-y-1.5">
              {label}
              {field.type === "textarea" ? (
                <Textarea
                  id={id}
                  rows={3}
                  required={field.required}
                  value={textValue(value)}
                  onChange={(event) => setValue(field.key, event.target.value)}
                />
              ) : field.type === "select" &&
                (field.options?.length ?? 0) > 0 ? (
                <select
                  id={id}
                  required={field.required}
                  value={textValue(value)}
                  onChange={(event) => setValue(field.key, event.target.value)}
                  className={selectClassName}
                >
                  <option value="">Choose an option</option>
                  {field.options?.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  id={id}
                  type={field.type === "number" ? "number" : "text"}
                  inputMode={field.type === "number" ? "decimal" : undefined}
                  step={field.type === "number" ? "any" : undefined}
                  required={field.required}
                  pattern={field.type === "text" ? field.pattern : undefined}
                  value={
                    (field.type === "tags" || field.type === "multi_select") &&
                    Array.isArray(value)
                      ? arrayValue(value).join(", ")
                      : textValue(value)
                  }
                  onChange={(event) => {
                    if (field.type === "number") {
                      setValue(
                        field.key,
                        event.target.value === ""
                          ? undefined
                          : event.target.valueAsNumber,
                      );
                    } else {
                      setValue(field.key, event.target.value);
                    }
                  }}
                  placeholder={
                    field.type === "tags" || field.type === "multi_select"
                      ? "Separate values with commas"
                      : undefined
                  }
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
