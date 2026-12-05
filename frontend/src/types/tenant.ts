export type CustomFieldType =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "multi_select"
  | "tags";

export interface DataFieldSpec {
  key: string;
  label: string;
  type: CustomFieldType;
  required?: boolean;
  options?: string[];
  pattern?: string;
  searchable?: boolean;
  facetable?: boolean;
}

export interface TenantBranding {
  name: string;
  tagline?: string;
  logoUrl?: string;
  primaryColor: string;
  accentColor: string;
  typography?: string;
}

export interface TenantDependencies {
  hasChapters: boolean;
  chapterLabel?: string;
  entityTypeSource: "country" | "community";
  requireAdminApproval: boolean;
  bizscanEnabled: boolean;
  publicDirectory: boolean;
  sso?: { enabled: boolean };
}

export interface TenantDataSchemas {
  memberFields: DataFieldSpec[];
  businessFields: DataFieldSpec[];
  contactFields: DataFieldSpec[];
}

export interface TenantFeedConfig {
  featuredCategories?: string[];
  announcementText?: string;
  moduleOrder?: string[];
}

export interface PublicTenant {
  communityId: string;
  slug: string;
  customDomain?: string;
  planTier: "free" | "pro" | "enterprise";
  branding: TenantBranding;
  dependencies: TenantDependencies;
  dataSchemas: TenantDataSchemas;
  feedConfig?: TenantFeedConfig;
}
