import type {
  BusinessAddressInput,
  BusinessDirectoryItem,
  CreateBusinessInput,
  UpdateBusinessInput,
} from "../services/businessApi";
import type { ContactItem } from "../services/contactsApi";
import type { DataFieldSpec } from "../types/tenant";
import { serializeCustomFields, type CustomFieldValues } from "./customFields";

export interface BusinessFormValues {
  businessName: string;
  category: string;
  subCategory: string;
  entityType: string;
  tagline: string;
  description: string;
  websiteUrl: string;
  specialities: string;
  keywords: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  hideOwnerInfo: boolean;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  pin: string;
  customFields: CustomFieldValues;
}

interface OwnerDefaults {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
}

function fullName(owner?: OwnerDefaults | null): string {
  if (!owner) return "";
  return [owner.firstName, owner.middleName, owner.lastName]
    .filter(Boolean)
    .join(" ");
}

export function splitCommaList(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

export function normalizeWebsite(value: string): string | null {
  const text = value.trim();
  if (!text) return "";
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    return isWeb && /^[^.\s]+(\.[^.\s]+)+$/.test(url.hostname)
      ? url.href
      : null;
  } catch {
    return null;
  }
}


/** What's wrong with the website or word lists, or null if they're fine. */
export function findOfferProblem(form: BusinessFormValues): string | null {
  if (normalizeWebsite(form.websiteUrl) === null) {
    return "Check the website address. It should look like example.com.";
  }
  if (splitCommaList(form.specialities).length > 30) {
    return "List up to 30 products or services.";
  }
  if (splitCommaList(form.keywords).length > 50) {
    return "List up to 50 search words.";
  }
  return null;
}

export function createEmptyBusinessFormValues(
  owner?: OwnerDefaults | null,
): BusinessFormValues {
  return {
    businessName: "",
    category: "",
    subCategory: "",
    entityType: "",
    tagline: "",
    description: "",
    websiteUrl: "",
    specialities: "",
    keywords: "",
    ownerName: fullName(owner),
    ownerPhone: owner?.phone ?? "",
    ownerEmail: owner?.email ?? "",
    hideOwnerInfo: false,
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    country: "",
    pin: "",
    customFields: {},
  };
}

/** Prefills the shared business form when an admin promotes a phonebook contact. */
export function contactToBusinessFormValues(
  contact: ContactItem,
): BusinessFormValues {
  return {
    businessName: contact.companyName || contact.fullName,
    category: contact.category ?? "",
    subCategory: "",
    entityType: "",
    tagline: "",
    description: "",
    websiteUrl: contact.websiteUrl ?? "",
    specialities: "",
    keywords: "",
    ownerName: contact.fullName,
    ownerPhone: contact.primaryPhone ?? contact.phones[0]?.number ?? "",
    ownerEmail: contact.emails[0] ?? "",
    hideOwnerInfo: true,
    addressLine1: "",
    addressLine2: "",
    city: contact.city ?? "",
    state: "",
    country: "India",
    pin: "",
    customFields: {},
  };
}

export function businessToFormValues(
  business: BusinessDirectoryItem,
): BusinessFormValues {
  const primaryAddress = business.addresses[0];

  return {
    businessName: business.businessName,
    category: business.category,
    subCategory: business.subCategory ?? "",
    entityType: business.entityType,
    tagline: business.tagline ?? "",
    description: business.description ?? "",
    websiteUrl: business.websiteUrl ?? "",
    specialities: business.specialities.join(", "),
    keywords: business.keywords.join(", "),
    ownerName: business.ownerContact?.name ?? "",
    ownerPhone: business.ownerContact?.phone ?? "",
    ownerEmail: business.ownerContact?.email ?? "",
    hideOwnerInfo: business.hideOwnerInfo,
    addressLine1: primaryAddress?.addressLine1 ?? "",
    addressLine2: primaryAddress?.addressLine2 ?? "",
    city: primaryAddress?.city ?? "",
    state: primaryAddress?.state ?? "",
    country: primaryAddress?.country ?? "",
    pin: primaryAddress?.pin ?? "",
    customFields: business.customFields ?? {},
  };
}

function buildPrimaryAddress(
  form: BusinessFormValues,
  existing?: BusinessAddressInput,
): BusinessAddressInput {
  return {
    label: existing?.label || "Headquarters",
    addressLine1: form.addressLine1.trim(),
    addressLine2: form.addressLine2.trim() || undefined,
    city: form.city.trim(),
    state: form.state.trim(),
    country: form.country.trim(),
    pin: form.pin.trim(),
    ...(existing?.landline ? { landline: existing.landline } : {}),
    ...(existing?.googleMapsUrl
      ? { googleMapsUrl: existing.googleMapsUrl }
      : {}),
  };
}

export function toCreateBusinessInput(
  form: BusinessFormValues,
  businessFields: DataFieldSpec[],
): CreateBusinessInput {
  return {
    businessName: form.businessName.trim(),
    category: form.category,
    subCategory: form.subCategory || undefined,
    entityType: form.entityType,
    tagline: form.tagline.trim() || undefined,
    description: form.description.trim() || undefined,
    websiteUrl: form.websiteUrl.trim() || undefined,
    specialities: splitCommaList(form.specialities),
    keywords: splitCommaList(form.keywords),
    hideOwnerInfo: form.hideOwnerInfo,
    ownerContact: {
      name: form.ownerName.trim(),
      phone: form.ownerPhone.trim(),
      email: form.ownerEmail.trim() || undefined,
    },
    phones: [],
    emails: [],
    addresses: [buildPrimaryAddress(form)],
    customFields: serializeCustomFields(businessFields, form.customFields),
  };
}

export function toUpdateBusinessInput(
  form: BusinessFormValues,
  existing: BusinessDirectoryItem,
  businessFields: DataFieldSpec[],
): UpdateBusinessInput {
  const [firstAddress, ...remainingAddresses] = existing.addresses;

  return {
    businessName: form.businessName.trim(),
    category: form.category,
    // Keep cleared optional strings as "" so the backend $unset logic removes old values.
    subCategory: form.subCategory,
    entityType: form.entityType,
    tagline: form.tagline.trim(),
    description: form.description.trim(),
    websiteUrl: form.websiteUrl.trim(),
    specialities: splitCommaList(form.specialities),
    keywords: splitCommaList(form.keywords),
    hideOwnerInfo: form.hideOwnerInfo,
    ownerContact: {
      name: form.ownerName.trim(),
      phone: form.ownerPhone.trim(),
      email: form.ownerEmail.trim(),
    },
    // Preserve extra branch addresses and phones/emails not edited in this form.
    addresses: [buildPrimaryAddress(form, firstAddress), ...remainingAddresses],
    customFields: serializeCustomFields(businessFields, form.customFields),
  };
}
