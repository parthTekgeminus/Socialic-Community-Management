import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { IBusiness } from "../models/business.model";
import type { ICategory } from "../models/category.model";
import { scopeByOwner, scopeByTenant } from "../repositories/tenant-scope";
import {
  CreateBusinessOnBehalfSchema,
  VerifyClaimSchema,
  assertBusinessIsClaimable,
  assertCanManageBusiness,
  buildBusinessUpdateOps,
  maskPhoneNumber,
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

  it("hides personal contact info on unclaimed listings from non-admin viewers", () => {
    const unclaimed = {
      businessId: "biz_unclaimed_1",
      communityId: "comm_jsgif_01",
      listedByUid: "usr_lister",
      listedVia: "phonebook_import",
      claimStatus: "unclaimed",
      isVerified: false,
      businessName: "Kiran Traders",
      category: "Packaging & Wood",
      entityType: "LLP",
      specialities: [],
      keywords: [],
      hideOwnerInfo: false,
      ownerContact: {
        name: "Kiran",
        phone: "+919800000099",
        email: "kiran@example.com",
      },
      phones: [{ number: "+919800000099", type: "mobile" }],
      emails: ["kiran@example.com"],
      addresses: [],
      customFields: {},
    } as unknown as IBusiness;

    const memberView = sanitizeBusinessForViewer(unclaimed, {
      uid: "usr_other",
      role: "member",
    });
    assert.equal(memberView.claimStatus, "unclaimed");
    assert.equal(memberView.listedVia, "phonebook_import");
    assert.equal(memberView.ownerContact, undefined);
    assert.deepEqual(memberView.phones, []);
    assert.deepEqual(memberView.emails, []);

    const guestView = sanitizeBusinessForViewer(unclaimed);
    assert.equal(guestView.ownerContact, undefined);
    assert.deepEqual(guestView.phones, []);
    assert.deepEqual(guestView.emails, []);

    const listerView = sanitizeBusinessForViewer(unclaimed, {
      uid: "usr_lister",
      role: "member",
    });
    assert.equal(listerView.ownerContact?.phone, "+919800000099");
    assert.equal(listerView.phones.length, 1);

    const adminView = sanitizeBusinessForViewer(unclaimed, {
      uid: "usr_admin",
      role: "community_admin",
    });
    assert.equal(adminView.ownerContact?.phone, "+919800000099");
    assert.equal(adminView.emails.length, 1);

    assert.throws(() =>
      assertCanManageBusiness(unclaimed, "", "member", "edit"),
    );
    assert.throws(() =>
      assertCanManageBusiness(unclaimed, "usr_lister", "member", "delete"),
    );
    assert.doesNotThrow(() =>
      assertCanManageBusiness(unclaimed, "usr_admin", "community_admin", "edit"),
    );
  });

  it("masks phone numbers and validates claimable listings", () => {
    assert.equal(maskPhoneNumber("+919800000001"), "+91••••••0001");
    assert.equal(maskPhoneNumber("+14155552671"), "+•••••••2671");

    assert.throws(() => assertBusinessIsClaimable(null), /not found/);

    const claimed = {
      businessId: "biz_c",
      communityId: "comm_jsgif_01",
      ownerUid: "usr_owner",
      claimStatus: "claimed",
      ownerContact: { name: "A", phone: "+919800000001" },
    } as IBusiness;
    assert.throws(
      () => assertBusinessIsClaimable(claimed),
      /already been claimed/,
    );

    const noPhone = {
      businessId: "biz_np",
      communityId: "comm_jsgif_01",
      claimStatus: "unclaimed",
      ownerContact: { name: "B", phone: "" },
    } as IBusiness;
    assert.throws(() => assertBusinessIsClaimable(noPhone), /claimable phone/);

    const claimable = {
      businessId: "biz_u",
      communityId: "comm_jsgif_01",
      claimStatus: "unclaimed",
      ownerContact: { name: "C", phone: "98000-00009" },
    } as IBusiness;
    assert.equal(assertBusinessIsClaimable(claimable), "+919800000009");

    const onBehalf = CreateBusinessOnBehalfSchema.parse({
      businessName: "Shah Plastics",
      category: "Packaging & Wood",
      entityType: "LLP",
      ownerContact: { name: "Dev Shah", phone: "9800000010" },
      listedVia: "phonebook_import",
      linkedContactId: "cnt_abc",
    });
    assert.equal(onBehalf.listedVia, "phonebook_import");
    assert.equal(onBehalf.linkedContactId, "cnt_abc");

    assert.throws(() =>
      VerifyClaimSchema.parse({ challengeId: "otp_1", otp: "12ab" }),
    );
  });
});