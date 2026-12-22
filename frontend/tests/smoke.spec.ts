import { expect, test, type Page } from "@playwright/test";

const MOCK_TENANT = {
  communityId: "comm_jsgif_01",
  slug: "jsgif",
  planTier: "enterprise" as const,
  branding: {
    name: "Socialic",
    tagline: "Trusted Business & Trade Community",
    primaryColor: "#1E3A8A",
    accentColor: "#F59E0B",
    typography: "Inter",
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
  ownerUid: string;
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

async function setupMockApi(page: Page) {
  let signedIn = false;
  let nextId = 2;
  const businesses: MockBusiness[] = [
    {
      businessId: "biz_existing_01",
      ownerUid: "usr_other_02",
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
  ];

  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const path = url.pathname;

    if (path === "/api/tenant/bootstrap" && method === "GET") {
      return route.fulfill({ json: MOCK_TENANT });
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
          user: MOCK_USER,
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
          user: MOCK_USER,
        },
      });
    }

    if (path === "/api/auth/logout" && method === "POST") {
      signedIn = false;
      return route.fulfill({ json: { loggedOut: true } });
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
  await page.getByRole("menuitemradio", { name: "Midnight Cyan" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "midnight-cyan",
  );
  await page.getByRole("menuitem", { name: "Community default" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "saffron-ember",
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
  await expect(mainNav.getByRole("link", { name: "Dashboard" })).toBeVisible();
  await expect(mainNav.getByRole("link", { name: "Profile" })).toBeVisible();
  await expect(mainNav.getByRole("link", { name: "Home" })).toHaveCount(0);
  await expect(page.getByText("Narmada Timber & Crates")).toBeVisible();

  // 5. Create a business listing.
  await mainNav.getByRole("link", { name: "Dashboard" }).click();
  await page.getByRole("link", { name: /List (a|your) business/i }).first().click();
  await page.locator('input[name="businessName"]').fill("Smoke Test Timber");
  await page.locator('select[name="category"]').selectOption("Packaging & Wood");
  await page.locator('select[name="entityType"]').selectOption("LLP");
  await page.locator('input[name="addressLine1"]').fill("10 Market Street");
  await page.locator('input[name="city"]').fill("Surat");
  await page.locator('input[name="state"]').fill("Gujarat");
  await page.locator('input[name="country"]').fill("India");
  await page.locator('input[name="pin"]').fill("395003");
  await page.getByRole("button", { name: "Submit business listing" }).click();
  await expect(
    page.getByRole("heading", { name: "Your listing was submitted" }),
  ).toBeVisible();

  // 6. Edit the listing from Dashboard.
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(page.getByText("Smoke Test Timber")).toBeVisible();
  await page.getByRole("link", { name: "Edit Smoke Test Timber" }).click();
  await page
    .locator('input[name="businessName"]')
    .fill("Smoke Test Timber Updated");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("heading", { name: "Listing updated" }),
  ).toBeVisible();

  // 7. Delete the listing from Dashboard.
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(page.getByText("Smoke Test Timber Updated")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Remove Smoke Test Timber Updated" })
    .click();
  await expect(page.getByText("Smoke Test Timber Updated")).toHaveCount(0);

  // 8. Sign out hides protected navigation again.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
});
