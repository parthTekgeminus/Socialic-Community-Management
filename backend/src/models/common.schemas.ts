import { Schema } from "mongoose";

export interface IPhoneEntry {
  number: string;
  type: "mobile" | "landline" | "whatsapp";
}

export const PhoneEntrySchema = new Schema<IPhoneEntry>(
  {
    number: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["mobile", "landline", "whatsapp"],
      default: "mobile",
    },
  },
  { _id: false }
);

export type CustomFieldType =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "multi_select"
  | "tags";

export interface IDataFieldSpec {
  key: string;
  label: string;
  type: CustomFieldType;
  required?: boolean;
  options?: string[];
  pattern?: string;
  searchable?: boolean;
  facetable?: boolean;
}

export const DataFieldSpecSchema = new Schema<IDataFieldSpec>(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["text", "textarea", "number", "boolean", "select", "multi_select", "tags"],
      required: true,
    },
    required: { type: Boolean, default: false },
    options: { type: [String], default: undefined },
    pattern: { type: String, trim: true },
    searchable: { type: Boolean, default: false },
    facetable: { type: Boolean, default: false },
  },
  { _id: false }
);
