import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { IBusiness } from "../models/business.model";
import type { ICategory } from "../models/category.model";
import { scopeByOwner, scopeByTenant } from "../repositories/tenant-scope";
import {
  assertCanManageBusiness,
  buildBusinessUpdateOps,
  sanitizeBusinessForViewer,
} from "./business.service";
import { validateTenantCustomFields } from "./profile.service";
import { mergeCategories } from "./taxonomy.service";

describe("Topic 3 services: tenant scope, taxonomies, profile & business", () => {
  it("prevents client filters from overriding communityId or ownerUid", () => {
    const spoofed = { communityId: "comm_evil_99", ownerUid: "usr_evil", city: "Surat" };
    assert.deepEqual(scopeByTenant("comm_jsgif_01", spoofed), {
      communityId: "comm_jsgif_01",
      ownerUid: "usr_evil",
      city: "Surat",
    });
    assert.deepEqual(scopeByOwner("comm_jsgif_01", "usr_1", spoofed), {
      communityId: "comm_jsgif_01",
      ownerUid: "usr_1",
      city: "Surat",
    });
  });

  it("merges global (*) and tenant override categories cleanly", () => {
    const globals: ICategory[] = [
      { categoryId: 101, communityId: "*", name: "Packaging & Wood", subCategories: ["Teak"], sortOrder: 1 },
      { categoryId: 102, communityId: "*", name: "Textiles", subCategories: ["Cotton"], sortOrder: 2 },
    ];
    const overrides: ICategory[] = [
      { categoryId: 101, communityId: "comm_jsgif_01", name: "Packaging & Wood", subCategories: ["Teak", "Pallets"], sortOrder: 1 },
    ];

    const merged = mergeCategories(globals, overrides);
    assert.equal(merged.length, 2);
    assert.deepEqual(merged[0]?.subCategories, ["Teak", "Pallets"]);
  });

  it("strips blank optional customFields before Zod regex/enum checks", () => {
    const specs = [
      {
        key: "gstNumber",
        label: "GSTIN",
        type: "text" as const,
        pattern: "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}$",
      },
      {
        key: "bloodGroup",
        label: "Blood Group",
        type: "select" as const,
        options: ["A+", "B+", "O+"],
      },
      { key: "groupNumber", label: "Group No", type: "text" as const, required: true },
    ];

    const cleaned = validateTenantCustomFields(specs, {
      gstNumber: "",
      bloodGroup: "",
      groupNumber: "251",
    });
    assert.deepEqual(cleaned, { groupNumber: "251" });

    assert.throws(() =>
      validateTenantCustomFields(specs, { gstNumber: "BAD", groupNumber: "251" }),
    );
  });

  it("redacts ownerContact when hideOwnerInfo is true for non-owner viewers", () => {
    const biz = {
      businessId: "biz_1",
      communityId: "comm_jsgif_01",
      ownerUid: "usr_owner",
      isVerified: true,
      businessName: "Narmada Timber",
      category: "Packaging & Wood",
      entityType: "LLP",
      specialities: [],
      keywords: [],
      hideOwnerInfo: true,
      ownerContact: { name: "Aarav", phone: "+919800000001" },
      phones: [],
      emails: [],
      addresses: [],
      customFields: {},
      embedding: [0.1, 0.2],
    } as unknown as IBusiness;

    const publicView = sanitizeBusinessForViewer(biz, { uid: "usr_other", role: "member" });
    assert.equal(publicView.ownerContact, undefined);
    assert.equal("embedding" in publicView, false);

    const ownerView = sanitizeBusinessForViewer(biz, { uid: "usr_owner", role: "member" });
    assert.equal(ownerView.ownerContact?.name, "Aarav");
  });

  it("enforces owner or admin permissions in assertCanManageBusiness", () => {
    const biz = {
      businessId: "biz_1",
      communityId: "comm_jsgif_01",
      ownerUid: "usr_owner",
    } as IBusiness;

    assert.throws(() => assertCanManageBusiness(null, "usr_owner", "member", "delete"));
    assert.throws(() => assertCanManageBusiness(biz, "usr_other", "member", "delete"));
    assert.doesNotThrow(() => assertCanManageBusiness(biz, "usr_owner", "member", "delete"));
    assert.doesNotThrow(() => assertCanManageBusiness(biz, "usr_admin", "community_admin", "edit"));
  });

  it("moves cleared optional strings to $unset in buildBusinessUpdateOps", () => {
    const ops = buildBusinessUpdateOps(
      {
        businessName: "Updated Timber",
        tagline: "",
        description: "",
        websiteUrl: "",
        subCategory: "",
        specialities: ["Teak"],
      },
      [
        {
          key: "gstNumber",
          label: "GSTIN",
          type: "text",
        },
      ],
    );

    assert.deepEqual(ops.$set, {
      businessName: "Updated Timber",
      specialities: ["Teak"],
    });
    assert.deepEqual(ops.$unset, {
      subCategory: 1,
      tagline: 1,
      description: 1,
      websiteUrl: 1,
    });

    const emptyOps = buildBusinessUpdateOps({}, []);
    assert.deepEqual(emptyOps, {});
  });
});