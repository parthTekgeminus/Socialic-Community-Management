import { expect, test, type Page } from "@playwright/test";

const MOCK_TENANT = {
  communityId: "comm_jsgif_01",
  slug: "jsgif",
  planTier: "enterprise" as const,
  branding: {
    name: "Socialic",
    tagline: "Trusted Business & Trade Community",
    primaryColor: "#C96442",
    accentColor: "#B05730",
    typography: "Inter",
    themeId: "modern-minimal",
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
    memberFields: [],
    businessFields: [],
    contactFields: [],
  },
  feedConfig: {
    featuredCategories: ["Packaging & Wood", "Textiles"],
  },
};

const MOCK_TAXONOMIES = {
  chapters: [
    {
      chapterId: "ch_surat_01",
      region: "Gujarat",
      chapterNumber: 1,
      chapterName: "Surat Main",
    },
  ],
  categories: [
    {
      categoryId: 101,
      name: "Packaging & Wood",
      subCategories: ["Teak", "Pallets"],
      sortOrder: 1,
    },
    {
      categoryId: 102,
      name: "Textiles",
      subCategories: ["Cotton"],
      sortOrder: 2,
    },
  ],
  entityTypes: [
    {
      country: "India",
      types: ["LLP", "Private Limited"],
    },
  ],
};

interface MockBusiness {
  businessId: string;
  ownerUid?: string;
  listedByUid?: string;
  listedVia?: "self" | "community_admin" | "phonebook_import";
  claimStatus?: "claimed" | "unclaimed";
  businessName: string;
  category: string;
  subCategory?: string;
  entityType: string;
  tagline?: string;
  description?: string;
  websiteUrl?: string;
  isVerified: boolean;
  publicationStatus: "published" | "pending_review";
  specialities: string[];
  keywords: string[];
  hideOwnerInfo: boolean;
  ownerContact?: {
    name: string;
    phone: string;
    email?: string;
  };
  phones: { number: string; type: "mobile" | "landline" | "whatsapp" }[];
  emails: string[];
  addresses: {
    label: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    country: string;
    pin: string;
  }[];
  customFields: Record<string, unknown>;
}

const MOCK_USER = {
  uid: "usr_smoke_01",
  communityId: "comm_jsgif_01",
  phone: "+919800000001",
  email: "aarav@example.com",
  firstName: "Aarav",
  lastName: "Shah",
  designation: "Director",
  employer: "Narmada Timber",
  role: "member" as const,
  isVerified: true,
  isProfileSubmitted: true,
  isBusinessSubmitted: true,
  customFields: {},
};

async function setupMockApi(
  page: Page,
  options: {
    role?: "member" | "community_admin";
    needsApproval?: boolean;
    isNew?: boolean;
  } = {},
) {
  let signedIn = false;
  let nextId = 2;
  const activeUser = {
    ...MOCK_USER,
    role: options.role ?? MOCK_USER.role,
    ...(options.isNew && {
      firstName: "",
      lastName: "",
      designation: "",
      employer: "",
      isProfileSubmitted: false,
    }),
  };
  const contacts: Array<{
    contactId: string;
    communityId: string;
    ownerUid: string;
    isExternalBusiness: boolean;
    linkedBusinessId?: string;
    fullName: string;
    companyName?: string;
    designation?: string;
    primaryPhone?: string;
    phones: { number: string; type: "mobile" | "landline" | "whatsapp" }[];
    emails: string[];
    city?: string;
    tags: string[];
    recentInteractions: [];
    visibility: "private" | "community_invited";
    customFields: Record<string, unknown>;
  }> = [
    {
      contactId: "cnt_existing_01",
      communityId: "comm_jsgif_01",
      ownerUid: activeUser.uid,
      isExternalBusiness: true,
      fullName: "Kiran Patel",
      companyName: "Patel Logistics",
      designation: "Owner",
      primaryPhone: "+919800000099",
      phones: [{ number: "+919800000099", type: "mobile" }],
      emails: ["kiran@patel.example"],
      city: "Surat",
      tags: ["logistics"],
      recentInteractions: [],
      visibility: "private",
      customFields: {},
    },
  ];
  const businesses: MockBusiness[] = [
    {
      businessId: "biz_existing_01",
      ownerUid: "usr_other_02",
      listedVia: "self",
      claimStatus: "claimed",
      businessName: "Narmada Timber & Crates",
      category: "Packaging & Wood",
      subCategory: "Teak",
      entityType: "LLP",
      tagline: "Precision wooden crates and pallets",
      isVerified: true,
      publicationStatus: "published",
      specialities: ["Teak", "Export Crates"],
      keywords: ["wood", "surat"],
      hideOwnerInfo: false,
      ownerContact: { name: "Rohan Mehta", phone: "+919800000002" },
      phones: [{ number: "+919800000002", type: "mobile" }],
      emails: ["rohan@narmada.example"],
      addresses: [
        {
          label: "Headquarters",
          addressLine1: "Plot 12, Ring Road",
          city: "Surat",
          state: "Gujarat",
          country: "India",
          pin: "395002",
        },
      ],
      customFields: {},
    },
    {
      businessId: "biz_unclaimed_01",
      listedByUid: "usr_admin_01",
      listedVia: "phonebook_import",
      claimStatus: "unclaimed",
      businessName: "Surya Steel Works",
      category: "Packaging & Wood",
      entityType: "LLP",
      tagline: "Industrial strapping and steel clips",
      isVerified: false,
      publicationStatus: "published",
      specialities: ["Strapping"],
      keywords: ["steel"],
      hideOwnerInfo: true,
      phones: [],
      emails: [],
      addresses: [
        {
          label: "Headquarters",
          addressLine1: "GIDC Pandesara",
          city: "Surat",
          state: "Gujarat",
          country: "India",
          pin: "394221",
        },
      ],
      customFields: {},
    },
  ];

  if (options.needsApproval) businesses[0].publicationStatus = "pending_review";

  const colleague = {
    uid: "usr_meera",
    name: "Meera Desai",
    phone: "+919800000055",
    designation: "Partner",
    employer: "Desai Logistics",
    role: "member",
    isYou: false,
    cards: [],
  };

  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const path = url.pathname;

    if (path === "/api/tenant/bootstrap" && method === "GET") {
      return route.fulfill({ json: MOCK_TENANT });
    }

    if (path === "/api/tenant/settings" && method === "PATCH") {
      const { name } = request.postDataJSON() as { name: string };
      return route.fulfill({
        json: { ...MOCK_TENANT, branding: { ...MOCK_TENANT.branding, name } },
      });
    }

    if (path === "/api/members" && method === "GET") {
      return route.fulfill({
        json: { items: [colleague], total: 1, page: 1, limit: 20 },
      });
    }

    if (path === "/api/members/usr_meera/role" && method === "PATCH") {
      Object.assign(colleague, request.postDataJSON());
      return route.fulfill({ json: { user: colleague } });
    }

    if (path === "/api/platform/communities" && method === "GET") {
      return route.fulfill({
        json: {
          items: [
            {
              communityId: "comm_surat_01",
              slug: "surat-traders",
              kind: "organization",
              name: "Surat Traders",
              tagline: "Textile businesses in Surat",
              themeId: "peacock",
              hasChapters: false,
              publicDirectory: true,
              signInUrl: "http://surat-traders.localhost:5173/sign-in",
            },
          ],
        },
      });
    }

    if (path === "/api/platform/otp/request" && method === "POST") {
      return route.fulfill({
        json: {
          challengeId: "otp_platform_01",
          phone: "+919800000001",
          expiresAt: new Date(Date.now() + 300_000).toISOString(),
          provider: "dev",
        },
      });
    }

    if (path === "/api/platform/communities/signup" && method === "POST") {
      const payload = request.postDataJSON() as { name: string; slug: string };
      return route.fulfill({
        status: 201,
        json: {
          community: {
            ...MOCK_TENANT,
            slug: payload.slug,
            branding: { ...MOCK_TENANT.branding, name: payload.name },
          },
          admin: {
            uid: "usr_owner_01",
            phone: "+919800000001",
            role: "community_admin",
          },
          redirectUrl: `http://${payload.slug}.localhost:5173/sign-in`,
        },
      });
    }

    if (path === "/api/tenant/taxonomies" && method === "GET") {
      return route.fulfill({ json: MOCK_TAXONOMIES });
    }

    if (path === "/api/auth/refresh" && method === "POST") {
      if (!signedIn) {
        return route.fulfill({
          status: 401,
          json: {
            error: "No active refresh session cookie found",
            code: "REFRESH_TOKEN_MISSING",
          },
        });
      }
      return route.fulfill({
        json: {
          accessToken: "tok_smoke_01",
          expiresInSeconds: 900,
          user: activeUser,
        },
      });
    }

    if (path === "/api/auth/otp/request" && method === "POST") {
      return route.fulfill({
        json: {
          challengeId: "otp_smoke_01",
          phone: "+919800000001",
          expiresAt: new Date(Date.now() + 300_000).toISOString(),
          provider: "dev",
        },
      });
    }

    if (path === "/api/auth/otp/verify" && method === "POST") {
      const payload = request.postDataJSON() as { otp?: string };
      if (payload.otp !== "123456") {
        return route.fulfill({
          status: 401,
          json: { error: "Incorrect verification code", code: "INVALID_OTP" },
        });
      }
      signedIn = true;
      return route.fulfill({
        json: {
          accessToken: "tok_smoke_01",
          expiresInSeconds: 900,
          user: activeUser,
        },
      });
    }

    if (path === "/api/auth/logout" && method === "POST") {
      signedIn = false;
      return route.fulfill({ json: { loggedOut: true } });
    }

    if (path === "/api/profile" && method === "PUT") {
      Object.assign(activeUser, request.postDataJSON());
      return route.fulfill({ json: { profile: activeUser } });
    }

    if (path === "/api/profile" && method === "GET") {
      return route.fulfill({ json: { profile: activeUser } });
    }

    if (path === "/api/contacts" && method === "GET") {
      return route.fulfill({
        json: {
          items: contacts,
          total: contacts.length,
          page: 1,
          limit: 20,
        },
      });
    }

    if (path === "/api/contacts/import" && method === "POST") {
      const payload = request.postDataJSON() as {
        dryRun: boolean;
        content: string;
      };
      if (!payload.dryRun) {
        contacts.push({
          contactId: "cnt_imported_01",
          communityId: "comm_jsgif_01",
          ownerUid: activeUser.uid,
          isExternalBusiness: true,
          fullName: "Meera Desai",
          companyName: "Desai Prints",
          primaryPhone: "+919800000055",
          phones: [{ number: "+919800000055", type: "mobile" }],
          emails: [],
          city: "Surat",
          tags: ["expo"],
          recentInteractions: [],
          visibility: "private",
          customFields: {},
        });
      }
      return route.fulfill({
        status: payload.dryRun ? 200 : 201,
        json: {
          dryRun: payload.dryRun,
          summary: {
            parsed: 2,
            imported: payload.dryRun ? 0 : 1,
            duplicateExisting: 1,
            duplicateInFile: 0,
            skipped: 0,
          },
          items: [
            {
              status: "new",
              record: {
                fullName: "Meera Desai",
                companyName: "Desai Prints",
                primaryPhone: "+919800000055",
                phones: [{ number: "+919800000055", type: "mobile" }],
                emails: [],
                tags: [],
              },
            },
            {
              status: "duplicate_existing",
              record: {
                fullName: "Kiran Patel",
                companyName: "Patel Logistics",
                primaryPhone: "+919800000099",
                phones: [{ number: "+919800000099", type: "mobile" }],
                emails: [],
                tags: [],
              },
            },
          ],
          skipped: [],
        },
      });
    }

    if (path.startsWith("/api/contacts/") && method === "GET") {
      const cid = decodeURIComponent(path.slice("/api/contacts/".length));
      const found = contacts.find((c) => c.contactId === cid);
      if (!found) {
        return route.fulfill({
          status: 404,
          json: { error: "Contact not found", code: "CONTACT_NOT_FOUND" },
        });
      }
      return route.fulfill({ json: { contact: found } });
    }

    if (path === "/api/businesses/on-behalf" && method === "POST") {
      const body = request.postDataJSON() as Omit<
        MockBusiness,
        "businessId" | "isVerified" | "publicationStatus"
      > & { linkedContactId?: string };
      const created: MockBusiness = {
        ...body,
        businessId: `biz_behalf_0${nextId++}`,
        listedByUid: activeUser.uid,
        listedVia: body.listedVia ?? "community_admin",
        claimStatus: "unclaimed",
        isVerified: false,
        publicationStatus: "published",
      };
      businesses.push(created);
      if (body.linkedContactId) {
        const linked = contacts.find(
          (c) => c.contactId === body.linkedContactId,
        );
        if (linked) {
          linked.linkedBusinessId = created.businessId;
          linked.isExternalBusiness = false;
        }
      }
      return route.fulfill({
        status: 201,
        json: {
          business: created,
          consentNotice: { sent: true, provider: "dev" },
        },
      });
    }

    if (path.endsWith("/claim/request") && method === "POST") {
      return route.fulfill({
        json: {
          challengeId: "claim_otp_01",
          expiresAt: new Date(Date.now() + 300_000).toISOString(),
          provider: "dev",
          maskedPhone: "+91••••••0077",
        },
      });
    }

    if (path.endsWith("/claim/verify") && method === "POST") {
      const businessId = decodeURIComponent(
        path.slice("/api/businesses/".length, -"/claim/verify".length),
      );
      const found = businesses.find((b) => b.businessId === businessId);
      if (!found) {
        return route.fulfill({
          status: 404,
          json: { error: "Business listing not found" },
        });
      }
      found.ownerUid = activeUser.uid;
      found.claimStatus = "claimed";
      return route.fulfill({
        json: {
          business: found,
          accessToken: "tok_claimed_01",
          expiresInSeconds: 900,
          user: activeUser,
        },
      });
    }
    if (path === "/api/search" && method === "POST") {
      const body = request.postDataJSON() as {
        query: string;
        category?: string;
      };
      const results = businesses
        .filter((b) => !body.category || b.category === body.category)
        .map((b) => ({
          businessId: b.businessId,
          businessName: b.businessName,
          category: b.category,
          subCategory: "",
          tagline: b.tagline ?? "",
          description: "",
          city: b.addresses[0]?.city ?? "",
          isVerified: b.isVerified,
          claimStatus: b.claimStatus ?? "claimed",
          score: 1,
        }));

      return route.fulfill({
        json: {
          query: body.query,
          overview: "Matching businesses in this community.",
          results,
          citations: [],
          meta: {
            embeddingModel: "mock",
            summaryModel: "mock",
            fallbackUsed: true,
          },
        },
      });
    }

    if (path === "/api/businesses" && method === "GET") {
      const q = url.searchParams.get("q")?.toLowerCase() ?? "";
      const category = url.searchParams.get("category") ?? "";
      const city = url.searchParams.get("city")?.toLowerCase() ?? "";
      const mine = url.searchParams.get("mine") === "true";

      const filtered = businesses.filter((b) => {
        if (mine && b.ownerUid !== MOCK_USER.uid) return false;
        if (category && b.category !== category) return false;
        if (
          city &&
          !b.addresses.some((a) => a.city.toLowerCase().includes(city))
        ) {
          return false;
        }
        if (q && !b.businessName.toLowerCase().includes(q)) return false;
        return true;
      });

      return route.fulfill({
        json: {
          items: filtered,
          total: filtered.length,
          page: 1,
          limit: 12,
        },
      });
    }

    if (path === "/api/businesses" && method === "POST") {
      const body = request.postDataJSON() as Omit<
        MockBusiness,
        "businessId" | "ownerUid" | "isVerified" | "publicationStatus"
      >;
      const created: MockBusiness = {
        ...body,
        businessId: `biz_smoke_0${nextId++}`,
        ownerUid: MOCK_USER.uid,
        isVerified: false,
        publicationStatus: "published",
      };
      businesses.push(created);
      return route.fulfill({ status: 201, json: { business: created } });
    }

    if (path === "/api/businesses/review" && method === "GET") {
      const pending = businesses.filter(
        (b) => b.publicationStatus === "pending_review",
      );
      return route.fulfill({
        json: { pending, renamed: [], total: pending.length },
      });
    }

    if (path.endsWith("/review") && method === "POST") {
      const found = businesses.find((b) => path.includes(b.businessId));
      const { action } = request.postDataJSON() as { action: string };
      if (found && action === "approve") found.publicationStatus = "published";
      return route.fulfill({ json: { business: found } });
    }

    if (path.startsWith("/api/businesses/")) {
      const businessId = decodeURIComponent(
        path.slice("/api/businesses/".length),
      );
      const index = businesses.findIndex((b) => b.businessId === businessId);

      if (index === -1) {
        return route.fulfill({
          status: 404,
          json: { error: "Business listing not found", code: "NOT_FOUND" },
        });
      }

      if (method === "GET") {
        return route.fulfill({ json: { business: businesses[index] } });
      }

      if (method === "PATCH") {
        const patch = request.postDataJSON() as Partial<MockBusiness>;
        businesses[index] = { ...businesses[index], ...patch };
        return route.fulfill({ json: { business: businesses[index] } });
      }

      if (method === "DELETE") {
        businesses.splice(index, 1);
        const remainingCount = businesses.filter(
          (b) => b.ownerUid === MOCK_USER.uid,
        ).length;
        return route.fulfill({ json: { deleted: true, remainingCount } });
      }
    }

    return route.fulfill({
      status: 404,
      json: { error: `Unmocked API route: ${method} ${path}` },
    });
  });
}

test("auth gating, theme presets, OTP sign-in, and business CRUD smoke flow", async ({
  page,
}) => {
  await setupMockApi(page);

  // 1. Unauthenticated landing page hides protected nav items and Home tab.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Do business with people/i }),
  ).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }).first(),
  ).toBeVisible();

  // 2. Theme preset switching updates document root tokens cleanly.
  await page.getByRole("button", { name: "Choose color theme" }).click();
  await page.getByRole("menuitemradio", { name: "Graphite" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "graphite");
  await page.getByRole("menuitemradio", { name: "Modern Minimal" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "modern-minimal",
  );

  // 3. Direct access to /businesses redirects guests to /sign-in preserving query.
  await page.goto("/businesses?category=Packaging%20%26%20Wood");
  await expect(page).toHaveURL(/\/sign-in$/);

  // 4. Sign in via OTP and return straight to the filtered directory.
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await expect(page).toHaveURL(/\/businesses\?category=Packaging/);
  const mainNav = page.getByRole("navigation", { name: "Main" });
  await expect(mainNav.getByRole("link", { name: "Directory" })).toBeVisible();
  await expect(mainNav.getByRole("link", { name: "Contacts" })).toBeVisible();
  await expect(mainNav.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
  await expect(mainNav.getByRole("link", { name: "My card" })).toBeVisible();
  await expect(mainNav.getByRole("link", { name: "Home" })).toBeVisible();
  await expect(page.getByText("Narmada Timber & Crates")).toBeVisible();
  await expect(page.getByText("Unclaimed")).toBeVisible();

  // Claim an unclaimed community-listed business using masked-phone OTP flow.
  await page.getByRole("link", { name: "Surya Steel Works" }).click();
  await expect(page.getByText("Is this your business?")).toBeVisible();
  await page.getByRole("button", { name: "Claim it" }).click();
  await page.getByRole("button", { name: "Send verification code" }).click();
  await expect(page.getByText("+91••••••0077")).toBeVisible();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and claim" }).click();
  await expect(
    page.getByRole("heading", { name: "Ownership verified" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "View listing" }).click();
  await expect(page).toHaveURL(/\/businesses\/biz_unclaimed_01$/);
  await expect(
    page.getByRole("heading", { name: "Is this your business?" }),
  ).toHaveCount(0);
  await mainNav.getByRole("link", { name: "Directory" }).click();
  await expect(page.getByText("Narmada Timber & Crates")).toBeVisible();
  await expect(page.getByText("Unclaimed")).toHaveCount(0);

  // 5. Create a business listing from the account menu.
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Add business" }).click();
  await page.getByRole("button", { name: "Packaging & Wood" }).click();
  await page.getByLabel("Business name").fill("Smoke Test Timber");
  await page.getByLabel("Registered as").selectOption("LLP");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Teak" }).click();
  await page.getByLabel("Website (optional)").fill("www.smoke-test.example");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Building and street").fill("10 Market Street");
  await page.getByLabel("City").fill("Surat");
  await page.getByLabel("PIN code").fill("395003");
  await page.getByLabel("State").fill("Gujarat");
  await expect(page.getByLabel("Country")).toHaveValue("India");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Person to ask for")).toHaveValue("Aarav Shah");
  await page.getByRole("button", { name: "Publish my card" }).click();
  await expect(
    page.getByRole("heading", { name: "Your card is live" }),
  ).toBeVisible();

  // 6. Edit the listing from Profile.
  await page.getByRole("main").getByRole("link", { name: "My card" }).click();
  await expect(page.getByText("Smoke Test Timber")).toBeVisible();
  await expect(
    page
      .getByRole("article", { name: "Smoke Test Timber" })
      .getByRole("link", { name: "Share on WhatsApp" }),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=Smoke%20Test%20Timber/);
  await page.getByRole("link", { name: "Edit Smoke Test Timber" }).click();
  await expect(page.getByLabel("Website (optional)")).toHaveValue(
    "https://www.smoke-test.example/",
  );
  await page.getByLabel("Business name").fill("Smoke Test Timber Updated");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Smoke Test Timber Updated" }),
  ).toBeVisible();

  // 7. Delete the listing from Profile.
  await mainNav.getByRole("link", { name: "My card" }).click();
  await expect(page.getByText("Smoke Test Timber Updated")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Remove Smoke Test Timber Updated" })
    .click();
  await expect(page.getByText("Smoke Test Timber Updated")).toHaveCount(0);

  // 8. Sign out via account menu hides protected navigation again.
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
});

test("admin phonebook import preview and promote-to-listing flow", async ({
  page,
}) => {
  await setupMockApi(page, { role: "community_admin" });

  await page.goto("/sign-in");
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Contacts" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByText("Kiran Patel")).toBeVisible();

  // Import wizard: dry-run preview shows duplicate badge, then commits.
  await page.getByRole("button", { name: "Import .vcf / .csv" }).click();
  await page.getByRole("tab", { name: "Paste text" }).click();
  await page
    .getByLabel("Contact records")
    .fill(
      "BEGIN:VCARD\nVERSION:3.0\nFN:Meera Desai\nTEL:+919800000055\nEND:VCARD",
    );
  await page.getByRole("button", { name: "Preview import" }).click();
  await expect(page.getByText("Already saved")).toBeVisible();
  await expect(page.getByText("Meera Desai")).toBeVisible();
  await page.getByRole("button", { name: "Import 1 new contact" }).click();
  await expect(
    page.getByRole("heading", { name: "Imported 1 contact" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();

  // Promote existing contact into an unclaimed business listing.
  await page.getByRole("link", { name: "Promote to listing" }).first().click();
  await expect(
    page.getByRole("heading", { name: "What do they do?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Packaging & Wood" }).click();
  await expect(page.getByLabel("Business name")).toHaveValue("Patel Logistics");
  await page.getByLabel("Registered as").selectOption("LLP");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Building and street").fill("5 Transport Nagar");
  await page.getByLabel("PIN code").fill("395010");
  await page.getByLabel("State").fill("Gujarat");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Owner's name")).toHaveValue("Kiran Patel");
  await page.getByRole("button", { name: "Add business" }).click();
  await expect(
    page.getByRole("heading", { name: "The business is listed" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Send the owner the link" }),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\/919800000099\?text=/);
});

test("guests can open a shared business link without seeing phone numbers", async ({
  page,
}) => {
  await setupMockApi(page);

  await page.goto("/businesses/biz_existing_01");
  await expect(
    page.getByRole("heading", { name: "Narmada Timber & Crates" }),
  ).toBeVisible();
  await expect(page.getByText("9800000002")).toHaveCount(0);

  await page.getByRole("link", { name: "Sign in to contact" }).click();
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await expect(page).toHaveURL(/\/businesses\/biz_existing_01$/);
  await expect(
    page.getByRole("link", { name: "Message on WhatsApp" }),
  ).toHaveAttribute("href", /wa\.me\/919800000002/);
});

test("members land on their own home and can search from it", async ({
  page,
}) => {
  await setupMockApi(page);

  await page.goto("/sign-in");
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Aarav/ }),
  ).toBeVisible();
  await expect(page.getByText("2 of 3 done")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Make your business card" }).first(),
  ).toHaveAttribute("href", "/businesses/new");

  await page.getByLabel("What are you looking for?").fill("wooden boxes");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/\/businesses\?q=wooden%20boxes$/);
  await expect(page.getByText("Narmada Timber & Crates")).toBeVisible();
});

test("someone can start a community one step at a time", async ({ page }) => {
  await setupMockApi(page);

  await page.goto("/get-started");
  await expect(page.getByRole("link", { name: /Surat Traders/ })).toBeVisible();
  await page.getByRole("link", { name: "Start a community" }).click();
  await page.getByRole("button", { name: /A group/ }).click();

  // An address that is already used is caught straight away.
  await page.getByLabel("Name", { exact: true }).fill("Surat Traders");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert")).toContainText("is taken");

  // Hyphens can be typed by hand.
  await page.getByLabel("Web address").fill("");
  await page.getByLabel("Web address").pressSequentially("surat-textile-club");
  await expect(page.getByLabel("Web address")).toHaveValue(
    "surat-textile-club",
  );
  await page.getByRole("button", { name: "Continue" }).click();

  // The browser's Back button goes back one step and keeps the answers.
  await expect(
    page.getByRole("heading", { name: "Choose your colours" }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(
    "Surat Traders",
  );
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("radio", { name: "Graphite" }).check({ force: true });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: /Members only/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("First name").fill("Aarav");
  await page.getByLabel("Last name").fill("Shah");
  await page.getByLabel("WhatsApp number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");

  const signup = page.waitForRequest("**/api/platform/communities/signup");
  await page.getByRole("button", { name: "Create community" }).click();
  expect((await signup).postDataJSON()).toMatchObject({
    kind: "organization",
    slug: "surat-textile-club",
    themeId: "graphite",
    publicDirectory: false,
    firstName: "Aarav",
  });
  await expect(
    page.getByRole("heading", { name: "Surat Traders is live" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open and sign in" }),
  ).toHaveAttribute("href", "http://surat-textile-club.localhost:5173/sign-in");
});

test("members can update their details from My card", async ({ page }) => {
  await setupMockApi(page);

  await page.goto("/sign-in");
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  const mainNav = page.getByRole("navigation", { name: "Main" });
  await mainNav.getByRole("link", { name: "My card" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "My card" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Make your business card" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Edit my details" }).click();
  await expect(page).toHaveURL(/\/profile\/details$/);
  await page.getByLabel("Company (optional)").fill("Shah Exports");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByText("Director, Shah Exports")).toBeVisible();
});

test("admins can approve a new card", async ({ page }) => {
  await setupMockApi(page, { role: "community_admin", needsApproval: true });

  await page.goto("/sign-in");
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Cards to check (1)" }).click();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Narmada Timber & Crates is live.",
  );
  await expect(page.getByText("Nothing to check right now.")).toBeVisible();
});

test("admins can change the community settings", async ({ page }) => {
  await setupMockApi(page, { role: "community_admin" });

  await page.goto("/sign-in");
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Community settings" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Surat Traders");
  await page.getByRole("checkbox", { name: /Check businesses first/ }).check();

  const saving = page.waitForRequest("**/api/tenant/settings");
  await page.getByRole("button", { name: "Save changes" }).click();
  // Only what changed is sent.
  expect((await saving).postDataJSON()).toEqual({
    name: "Surat Traders",
    requireAdminApproval: true,
  });
  await expect(page.getByText(/^Saved\./)).toBeVisible();
  await expect(page).toHaveTitle("Surat Traders — Socialic");
});

test("admins can make another member an admin", async ({ page }) => {
  await setupMockApi(page, { role: "community_admin" });

  await page.goto("/sign-in");
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  const mainNav = page.getByRole("navigation", { name: "Main" });
  await mainNav.getByRole("link", { name: "Members" }).click();
  await expect(page.getByText("Partner, Desai Logistics")).toBeVisible();

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Make Meera Desai an admin" }).click();
  await expect(
    page.getByRole("button", { name: "Remove Meera Desai as admin" }),
  ).toBeVisible();
});

test("new members say who they are when they join", async ({ page }) => {
  await setupMockApi(page, { isNew: true });

  await page.goto("/sign-in");
  await page.getByLabel("Mobile number").fill("9800000001");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await expect(page).toHaveURL(/\/welcome$/);
  await page.getByLabel("First name").fill("Meera");
  await page.getByLabel("Last name").fill("Desai");
  await page.getByLabel("What you do (optional)").fill("Partner");
  await expect(page.getByText("Meera Desai")).toBeVisible();
  await page.getByRole("button", { name: "Join Socialic" }).click();

  await expect(
    page.getByRole("heading", { name: "You're in, Meera" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Make my business card" }),
  ).toHaveAttribute("href", "/businesses/new");
});
