import { connectDB, disconnectDB } from "../config/database";
import {
  CommunityModel,
  CommunityChapterModel,
  CategoryModel,
  EntityTypeModel,
  UserModel,
  BusinessModel,
  ContactModel,
  BookmarkModel,
  ForumThreadModel,
  ForumPostModel,
  GroupBuyModel,
  UserEventModel,
} from "../models";
import { compileCustomFieldsValidator } from "../services/schema-validator.service";

/**
 * Idempotent Week 1 sample seed for the reference `JSGIF community` (`comm_jsgif_01`).
 * Inserting 1 clean sample record per core collection enables MongoDB Compass's
 * Schema Analyzer and ER view to display every nested field shape immediately.
 */
async function seedJsgifSample(): Promise<void> {
  await connectDB();

  const jsgifCommunity = {
    communityId: "comm_jsgif_01",
    slug: "jsgif",
    planTier: "enterprise" as const,
    status: "active" as const,
    branding: {
      name: "Socialic",
      tagline: "Trusted Jain Social Group Business & Trade Community",
      primaryColor: "#C96442",
      accentColor: "#B05730",
      typography: "Fraunces",
      themeId: "warm-linen",
    },
    dependencies: {
      hasChapters: true,
      chapterLabel: "JSG Group",
      entityTypeSource: "country" as const,
      requireAdminApproval: false,
      bizscanEnabled: true,
      publicDirectory: true,
    },
    dataSchemas: {
      memberFields: [
        { key: "groupNumber", label: "JSG Group No", type: "text" as const, required: false, searchable: true },
        { key: "region", label: "JSG Region", type: "text" as const, required: false, facetable: true },
        {
          key: "bloodGroup",
          label: "Blood Group",
          type: "select" as const,
          options: ["A+", "B+", "O+", "AB+", "A-", "B-", "O-", "AB-"],
        },
      ],
      businessFields: [
        {
          key: "gstNumber",
          label: "GSTIN",
          type: "text" as const,
          pattern: "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}$",
          searchable: true,
        },
        { key: "whatDoYouWantFromUs", label: "What Do You Want From JSGIF?", type: "textarea" as const, searchable: true },
        { key: "interests", label: "Business Interests", type: "tags" as const, searchable: true },
      ],
      contactFields: [
        { key: "relationshipType", label: "Relationship", type: "select" as const, options: ["Supplier", "Buyer", "Partner", "Peer"] },
        { key: "eventMet", label: "Event / Expo Met", type: "text" as const, searchable: true },
      ],
    },
    feedConfig: {
      featuredCategories: ["Packaging & Wood", "Healthcare", "Textiles", "IT & Software"],
      announcementText: "Welcome to JSGIF on Socialic — scan visiting cards or start a bulk group buy!",
      moduleOrder: ["ai_search", "featured_businesses", "active_group_buys", "people_met"],
    },
    vectorConfig: {
      embeddingModel: "voyage-4",
      dimensions: 1024,
      includeCustomBusinessFields: ["gstNumber", "whatDoYouWantFromUs", "interests"],
      includeCustomContactFields: ["relationshipType", "eventMet"],
    },
  };

  // Validate sample customFields using the same runtime Zod compiler used by API endpoints.
  const memberValidator = compileCustomFieldsValidator(jsgifCommunity.dataSchemas.memberFields);
  const businessValidator = compileCustomFieldsValidator(jsgifCommunity.dataSchemas.businessFields);
  const contactValidator = compileCustomFieldsValidator(jsgifCommunity.dataSchemas.contactFields);

  const memberCustomFields = memberValidator.parse({
    groupNumber: "251",
    region: "M.P",
    bloodGroup: "O+",
  });
  const businessCustomFields = businessValidator.parse({
    gstNumber: "24AABCU9603R1ZM",
    whatDoYouWantFromUs: "Connect with retail hardware and furniture buyers for bulk timber supply",
    interests: ["Bulk Supply", "B2B Trade", "Export"],
  });
  const contactCustomFields = contactValidator.parse({
    relationshipType: "Supplier",
    eventMet: "JSGIF Trade Expo 2026 - Surat",
  });

  await CommunityModel.updateOne(
    { communityId: jsgifCommunity.communityId },
    { $set: jsgifCommunity },
    { upsert: true }
  );

  await CommunityChapterModel.updateOne(
    { chapterId: "ch_jsg_251" },
    {
      $set: {
        chapterId: "ch_jsg_251",
        communityId: "comm_jsgif_01",
        region: "M.P",
        chapterNumber: 251,
        chapterName: "Bhopal Rajdhani",
        isActive: true,
      },
    },
    { upsert: true }
  );

  await CategoryModel.updateOne(
    { communityId: "*", name: "Packaging & Wood" },
    {
      $set: {
        categoryId: 101,
        communityId: "*",
        name: "Packaging & Wood",
        subCategories: ["Timber & Teak", "Wooden Crates", "Pallets", "Corrugated Boxes"],
        sortOrder: 1,
      },
    },
    { upsert: true }
  );

  await EntityTypeModel.updateOne(
    { communityId: "*", country: "India" },
    {
      $set: {
        entityTypeId: 1,
        communityId: "*",
        country: "India",
        types: ["Sole Proprietorship", "Partnership", "LLP", "Private Limited", "Public Limited"],
      },
    },
    { upsert: true }
  );

  await UserModel.updateOne(
    { uid: "usr_jsgif_demo_01" },
    {
      $set: {
        uid: "usr_jsgif_demo_01",
        communityId: "comm_jsgif_01",
        phone: "+919800000001",
        email: "demo.member@jsgif.example.com",
        firstName: "Aarav",
        lastName: "Jain",
        designation: "Managing Partner",
        employer: "Narmada Timber & Crates",
        chapterId: "ch_jsg_251",
        role: "member",
        isVerified: true,
        isProfileSubmitted: true,
        isBusinessSubmitted: true,
        customFields: memberCustomFields,
      },
    },
    { upsert: true }
  );

  await UserModel.updateOne(
    { uid: "usr_jsgif_demo_02" },
    {
      $set: {
        uid: "usr_jsgif_demo_02",
        communityId: "comm_jsgif_01",
        phone: "+919800000002",
        email: "riya.shah@jsgif.example.com",
        firstName: "Riya",
        lastName: "Shah",
        designation: "Founder",
        employer: "Shah Crafts & Interiors",
        chapterId: "ch_jsg_251",
        role: "member",
        isVerified: true,
        isProfileSubmitted: true,
        isBusinessSubmitted: false,
        customFields: memberCustomFields,
      },
    },
    { upsert: true }
  );

  await BusinessModel.updateOne(
    { businessId: "biz_jsgif_demo_01" },
    {
      $set: {
        businessId: "biz_jsgif_demo_01",
        communityId: "comm_jsgif_01",
        ownerUid: "usr_jsgif_demo_01",
        isVerified: true,
        businessName: "Narmada Timber & Crates",
        category: "Packaging & Wood",
        subCategory: "Timber & Teak",
        entityType: "LLP",
        tagline: "Seasoned Burma Teak & Industrial Wooden Crates",
        description: "Wholesale teakwood planks, custom pinewood crates, and pallet packaging in Surat & Bhopal.",
        websiteUrl: "https://narmadatimber.example.com",
        specialities: ["Teak Wood Planks", "Wooden Boxes", "Export Pallets"],
        keywords: ["wood", "teak", "timber", "surat", "bhopal"],
        hideOwnerInfo: false,
        ownerContact: {
          name: "Aarav Jain",
          phone: "+919800000001",
          email: "demo.member@jsgif.example.com",
        },
        phones: [{ number: "+919800000001", type: "whatsapp" }],
        emails: ["sales@narmadatimber.example.com"],
        addresses: [
          {
            label: "Surat Depot",
            addressLine1: "Plot 42, Timber Market, Ring Road",
            city: "Surat",
            state: "Gujarat",
            country: "India",
            pin: "395002",
          },
        ],
        customFields: businessCustomFields,
      },
    },
    { upsert: true }
  );

  await ContactModel.updateOne(
    { contactId: "cnt_jsgif_demo_01" },
    {
      $set: {
        contactId: "cnt_jsgif_demo_01",
        communityId: "comm_jsgif_01",
        ownerUid: "usr_jsgif_demo_01",
        isExternalBusiness: true,
        fullName: "Rohan Mehta",
        designation: "Procurement Lead",
        companyName: "Mehta Hardware Mart",
        primaryPhone: "+919800000099",
        phones: [{ number: "+919800000099", type: "mobile" }],
        emails: ["rohan@mehtahardware.example.com"],
        city: "Pune",
        category: "Hardware & Millwork",
        metAt: "JSGIF Trade Expo 2026 - Surat",
        metDate: new Date("2026-11-20T10:30:00Z"),
        notes: "Interested in pooling monthly teak orders (needs ~10 planks/mo).",
        tags: ["Expo-2026", "Buyer"],
        recentInteractions: [
          {
            type: "scanned",
            note: "Visiting card scanned at Trade Expo booth",
            at: new Date("2026-11-20T10:30:00Z"),
          },
        ],
        visibility: "private",
        customFields: contactCustomFields,
      },
    },
    { upsert: true }
  );

  // Sample contact linked directly to an existing Socialic directory business (`biz_jsgif_demo_01`).
  await ContactModel.updateOne(
    { contactId: "cnt_jsgif_demo_02" },
    {
      $set: {
        contactId: "cnt_jsgif_demo_02",
        communityId: "comm_jsgif_01",
        ownerUid: "usr_jsgif_demo_02",
        isExternalBusiness: false,
        linkedBusinessId: "biz_jsgif_demo_01",
        fullName: "Aarav Jain",
        designation: "Managing Partner",
        companyName: "Narmada Timber & Crates",
        primaryPhone: "+919800000001",
        phones: [{ number: "+919800000001", type: "whatsapp" }],
        emails: ["sales@narmadatimber.example.com"],
        websiteUrl: "https://narmadatimber.example.com",
        city: "Surat",
        category: "Packaging & Wood",
        metAt: "JSGIF Surat Chapter Meet",
        metDate: new Date("2026-11-25T16:00:00Z"),
        notes: "Connected for 100-piece teak bulk order coordination.",
        tags: ["Supplier", "Teak"],
        recentInteractions: [
          {
            type: "scanned",
            note: "Visiting card scanned and matched with directory business",
            at: new Date("2026-11-25T16:00:00Z"),
          },
        ],
        visibility: "community_invited",
        customFields: contactCustomFields,
      },
    },
    { upsert: true }
  );

  await BookmarkModel.updateOne(
    { communityId: "comm_jsgif_01", uid: "usr_jsgif_demo_01", businessId: "biz_jsgif_demo_01" },
    {
      $set: {
        communityId: "comm_jsgif_01",
        uid: "usr_jsgif_demo_01",
        businessId: "biz_jsgif_demo_01",
        snapshot: {
          businessName: "Narmada Timber & Crates",
          category: "Packaging & Wood",
          city: "Surat",
        },
      },
    },
    { upsert: true }
  );

  await ForumThreadModel.updateOne(
    { threadId: "thr_jsgif_demo_01" },
    {
      $set: {
        threadId: "thr_jsgif_demo_01",
        communityId: "comm_jsgif_01",
        authorUid: "usr_jsgif_demo_01",
        threadType: "bulk_buy",
        title: "Need 1 piece seasoned teak wood — Supplier MOQ is 100 pcs (Bulk Group-Buy)",
        body: "Small shops only need 1–10 pieces, while the sawmill requires a 100-piece MOQ for wholesale pricing. Join this pool to unlock ₹950/pc.",
        categoryTag: "Packaging & Wood",
        status: "open",
        groupBuyId: "gb_jsgif_demo_01",
        upvotesCount: 1,
        repliesCount: 1,
      },
    },
    { upsert: true }
  );

  await ForumPostModel.updateOne(
    { postId: "pst_jsgif_demo_01" },
    {
      $set: {
        postId: "pst_jsgif_demo_01",
        communityId: "comm_jsgif_01",
        threadId: "thr_jsgif_demo_01",
        authorUid: "usr_jsgif_demo_01",
        body: "Pickup hub confirmed at Surat Ring Road Timber Market once MOQ reaches 100 pieces.",
        upvotesCount: 1,
      },
    },
    { upsert: true }
  );

  await GroupBuyModel.updateOne(
    { groupBuyId: "gb_jsgif_demo_01" },
    {
      $set: {
        groupBuyId: "gb_jsgif_demo_01",
        communityId: "comm_jsgif_01",
        threadId: "thr_jsgif_demo_01",
        hostUid: "usr_jsgif_demo_01",
        productTitle: "Burma Teak Plank (6ft × 1ft)",
        unitLabel: "pieces",
        minQuantity: 100,
        pledgedQuantity: 10,
        maxCapacity: 200,
        unitPriceTiers: [
          { minQty: 100, pricePerUnit: 950 },
          { minQty: 150, pricePerUnit: 890 },
        ],
        pickupHub: "Surat Ring Road Timber Depot",
        status: "open",
        pledges: [
          {
            pledgeId: "plg_demo_01",
            uid: "usr_jsgif_demo_01",
            quantity: 10,
            joinedAt: new Date("2026-12-01T09:00:00Z"),
            note: "Initial host pledge",
          },
        ],
        distributionSplits: [],
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    },
    { upsert: true }
  );

  await UserEventModel.updateOne(
    {
      communityId: "comm_jsgif_01",
      uid: "usr_jsgif_demo_01",
      eventType: "view_business",
      targetType: "business",
      targetId: "biz_jsgif_demo_01",
    },
    {
      $setOnInsert: {
        communityId: "comm_jsgif_01",
        uid: "usr_jsgif_demo_01",
        eventType: "view_business",
        targetType: "business",
        targetId: "biz_jsgif_demo_01",
        category: "Packaging & Wood",
        city: "Surat",
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );

  console.log("[SEED] Idempotent JSGIF reference sample data seeded cleanly.");
}

seedJsgifSample()
  .catch((err) => {
    console.error(`[SEED] Failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
