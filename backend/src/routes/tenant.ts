import { getTenantTaxonomies } from "../services/taxonomy.service";
import { Router, type Request, type Response } from "express";
import { CONFIG } from "../config/config";
import type { CommunityKind, ICommunity } from "../models/community.model";

export interface PublicTenantPayload {
  communityId: string;
  slug: string;
  customDomain?: string;
  kind: CommunityKind;
  planTier: ICommunity["planTier"];
  branding: ICommunity["branding"];
  dependencies: Omit<ICommunity["dependencies"], "sso"> & {
    sso?: { enabled: boolean };
  };
  dataSchemas: ICommunity["dataSchemas"];
  feedConfig?: ICommunity["feedConfig"];
}

export function buildPublicTenantPayload(
  tenant: ICommunity,
): PublicTenantPayload {
  return {
    communityId: tenant.communityId,
    slug: tenant.slug,
    customDomain: tenant.customDomain,
    kind: tenant.kind ?? "organization",
    planTier: tenant.planTier,
    branding: tenant.branding,
    dependencies: {
      hasChapters: tenant.dependencies.hasChapters,
      chapterLabel: tenant.dependencies.chapterLabel,
      entityTypeSource: tenant.dependencies.entityTypeSource,
      requireAdminApproval: tenant.dependencies.requireAdminApproval,
      bizscanEnabled: tenant.dependencies.bizscanEnabled,
      publicDirectory: tenant.dependencies.publicDirectory,
      sso: tenant.dependencies.sso
        ? { enabled: tenant.dependencies.sso.enabled }
        : undefined,
    },
    dataSchemas: tenant.dataSchemas,
    feedConfig: tenant.feedConfig,
  };
}

export const tenantRouter = Router();

tenantRouter.get("/bootstrap", (req: Request, res: Response) => {
  const tenant = req.tenant;
  if (!tenant) {
    res.status(500).json({
      error: "Tenant context missing",
      code: "TENANT_CONTEXT_MISSING",
    });
    return;
  }

  res.setHeader("Vary", "Host, Origin, x-tenant-slug");
  res.setHeader(
    "Cache-Control",
    CONFIG.NODE_ENV === "production" ? "public, max-age=30" : "no-store",
  );

  res.json(buildPublicTenantPayload(tenant));
});

tenantRouter.get("/taxonomies", async (req: Request, res: Response) => {
  const tenant = req.tenant;
  if (!tenant) {
    res.status(500).json({
      error: "Tenant context missing",
      code: "TENANT_CONTEXT_MISSING",
    });
    return;
  }

  const taxonomies = await getTenantTaxonomies(tenant);
  res.setHeader("Vary", "Host Origin, x-tenant-slug");
  res.setHeader(
    "Cache-Control",
    CONFIG.NODE_ENV === "production" ? "public, max-age=30" : "no-store",
  );

  res.status(200).json(taxonomies);
});
