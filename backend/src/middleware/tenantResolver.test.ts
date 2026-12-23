import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Request } from "express";
import type { ICommunity } from "../models/community.model";
import { normalizeHost, resolveTenantLookup } from "./tenantResolver";
import { buildPublicTenantPayload } from "../routes/tenant";

function mockRequest(headers: Record<string, string | undefined>): Request {
  return { headers } as unknown as Request;
}

describe("tenantResolver", () => {
  it("normalizes hosts by stripping ports, trailing dots, and casing", () => {
    assert.equal(normalizeHost("JSGIF.Socialic.com:443."), "jsgif.socialic.com");
    assert.equal(normalizeHost(undefined), undefined);
  });

  it("resolves x-tenant-slug in non-production environments", () => {
    const lookup = resolveTenantLookup(
      mockRequest({ host: "localhost:4000", "x-tenant-slug": "JSGIF" }),
    );
    assert.deepEqual(lookup, { cacheKey: "slug:jsgif", slug: "jsgif" });
  });

  it("resolves x-forwarded-host subdomains and ignores bare localhost", () => {
    assert.equal(resolveTenantLookup(mockRequest({ host: "localhost:4000" })), null);

    const forwarded = resolveTenantLookup(
      mockRequest({
        host: "internal-lb:4000",
        "x-forwarded-host": "jsgif.socialic.com, proxy.internal",
      }),
    );
    assert.deepEqual(forwarded, { cacheKey: "slug:jsgif", slug: "jsgif" });
  });

  it("resolves custom domains when host is not a socialic.com subdomain", () => {
    const custom = resolveTenantLookup(
      mockRequest({ host: "directory.woodguild.org:443" }),
    );
    assert.deepEqual(custom, {
      cacheKey: "domain:directory.woodguild.org",
      customDomain: "directory.woodguild.org",
    });
  });

  it("strips vectorConfig and SSO endpoint URLs from public bootstrap payload", () => {
    const sampleCommunity: ICommunity = {
      communityId: "comm_jsgif_01",
      slug: "jsgif",
      planTier: "enterprise",
      status: "active",
      branding: {
        name: "JSGIF Business Network",
        primaryColor: "#1E3A8A",
        accentColor: "#F59E0B",
      },
      dependencies: {
        hasChapters: true,
        chapterLabel: "JSG Group",
        entityTypeSource: "country",
        requireAdminApproval: false,
        bizscanEnabled: true,
        publicDirectory: true,
        sso: {
          enabled: true,
          issuer: "https://sso.internal.example",
          jwksUrl: "https://sso.internal.example/.well-known/jwks.json",
        },
      },
      dataSchemas: { memberFields: [], businessFields: [], contactFields: [] },
      vectorConfig: {
        embeddingModel: "voyage-4",
        dimensions: 1024,
        includeCustomBusinessFields: ["gstNumber"],
        includeCustomContactFields: [],
      },
    };

    const payload = buildPublicTenantPayload(sampleCommunity);
    assert.equal(payload.communityId, "comm_jsgif_01");
    assert.equal(payload.kind, "organization");
    assert.deepEqual(payload.dependencies.sso, { enabled: true });
    assert.equal("vectorConfig" in payload, false);

    const personalPayload = buildPublicTenantPayload({
      ...sampleCommunity,
      kind: "individual",
    });
    assert.equal(personalPayload.kind, "individual");
  });
});