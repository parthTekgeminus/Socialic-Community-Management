# Socialic — Requirements Gap Analysis and Phased Roadmap

| Item | Details |
|---|---|
| **Compared against** | Branch `06-ui-shell-directory-dashboard` (commit `89fc3e8`) |
| **Reference docs** | [System Design](Socialic-System-Design.md) · [Development Plan](development-planning-report.md) |
| **Date** | 18 December 2026 |

---

## 1. Purpose

The product owner has restated nine core requirements for Socialic. The current build and design docs were written against an earlier scope, so several requirements are only partly covered or not covered at all.

This document:

1. Lists the nine requirements.
2. Records what the code does today, with file references.
3. Sets out the gap for each requirement and the target design.
4. Proposes a reordered, phased roadmap.

### Decisions already taken

| Topic | Decision |
|---|---|
| Identity | One **global account** per phone number, with **memberships** in many communities. A built-in **Socialic General** community is available to every member. |
| Bring-your-own storage | Support all three options: **own object storage** (S3, GCS, Azure Blob), **own MongoDB/Atlas database**, and **Google Sheets/Drive sync**. |
| First build slice | Requirement #1, **community-posted member listings**. |

---

## 2. The Nine Requirements

| # | Requirement |
|---|---|
| 1 | Communities post business information for their members, using the phonebook as networking contact and reference. A community can also be a single person. |
| 2 | A member can post their business in a general community. |
| 3 | Socialic pushes member businesses out to other business directories, maps and AI models. |
| 4 | Bulk-buying marketplace: members who need small quantities find others who want the same product, pool demand like a poll, buy in bulk and split the order. |
| 5 | Advertisements on the Socialic platform. |
| 6 | Member businesses are discoverable through AI search with multilingual support. |
| 7 | Members and businesses interact through WhatsApp, website, email and SMS. |
| 8 | Virtual business networking: discover contacts, businesses and events. |
| 9 | Communities can connect their own data storage. Socialic charges only for compute. |

---

## 3. What Exists Today

### 3.1 Built and working

| Area | Evidence |
|---|---|
| Tenant resolution by host, subdomain or `x-tenant-slug` header | [tenantResolver.ts](../../backend/src/middleware/tenantResolver.ts) |
| WhatsApp OTP login through MSG91, plus refresh, logout and `/me` | [auth.ts](../../backend/src/routes/auth.ts), [otp-provider.service.ts](../../backend/src/services/otp-provider.service.ts) |
| Member profile with per-community custom fields | [profile.ts](../../backend/src/routes/profile.ts), [schema-validator.service.ts](../../backend/src/services/schema-validator.service.ts) |
| Business create, list, view, edit, delete, with an optional admin approval step | [business.ts](../../backend/src/routes/business.ts), [business.service.ts](../../backend/src/services/business.service.ts) |
| Directory search by keyword, category and city | `listBusinesses` in [business.service.ts](../../backend/src/services/business.service.ts) (regex match over text fields) |
| Web app: landing, sign-in, dashboard, profile, directory, business create and edit, theming | [router.tsx](../../frontend/src/router.tsx) |
| Click-to-contact links: `tel:`, `wa.me`, `mailto:`, website | [BusinessDetailDialog.tsx](../../frontend/src/components/BusinessDetailDialog.tsx) |

### 3.2 Modelled but not built

These collections exist in [models/](../../backend/src/models/) but have no service, route or screen:

`contacts`, `forumThreads`, `forumPosts`, `groupBuys`, `bookmarks`, `userEvents`.

Fields that exist but are never used: `businesses.embedding`, `contacts.embedding`, `communities.vectorConfig`, `businesses.addresses.location`.

### 3.3 Not started

AI search, card scanning bridge, billing and credits, ads, events, public SEO pages, syndication, object storage, per-tenant storage.

### 3.4 Defects found during the review

| Defect | Location | Effect |
|---|---|---|
| Sort key misspelled `isVerfied` | [business.service.ts:196](../../backend/src/services/business.service.ts#L196) | Verified businesses are never ranked first. |
| `/businesses` sits behind `RequireAuth` | [router.tsx](../../frontend/src/router.tsx) | Guests cannot browse a directory even when the community has set `publicDirectory: true`. The backend already allows it. |
| README documentation links point to `docs/` | [README.md](../../README.md) | The files live in `assets/docs/`. |

---

## 4. Gap Matrix

| # | Requirement | Current state | Status |
|---|---|---|---|
| 1 | Community-posted member listings, phonebook reference | `createBusiness` always sets `ownerUid` to the caller. Admins can edit and delete any listing but cannot create one for a member. No phonebook import. | ~15% |
| 2 | General community | Not present. A user record is unique on `(communityId, phone)`, so one account means one community. | 0% |
| 3 | Syndication to directories, maps, AI | Not present. The app is a client-rendered SPA with nothing crawlable. | 0% |
| 4 | Bulk-buy polls | `forumThreads` and `groupBuys` models only. No poll stage in the design. | ~10% |
| 5 | Advertisements | Deferred to Phase 2. No models. | 0% |
| 6 | Multilingual AI search | Regex search only. Hybrid AI search is designed (System Design §5.2) but not built. | ~5% |
| 7 | WhatsApp, website, email, SMS | Plain links only. No SMS link, enquiry form, relay or tracking. | ~25% |
| 8 | Virtual networking | Business directory only. No member directory, contacts API or events. | ~10% |
| 9 | Bring-your-own storage | One shared Atlas database keyed by `communityId` (ADR-02). No object storage at all. | 0% |

---

## 5. Gaps and Target Design by Requirement

### 5.1 Requirement 1 — Community-posted member listings

**Gap.** Today a business can only be created by its owner. Communities, including a community that is one person, need to list businesses for their members and use their phonebook to do it.

**Target design**

| Layer | Change |
|---|---|
| `communities` | Add `kind: "organization" \| "individual"`. An individual community is one person's network, with that person as admin. |
| `businesses` | Add `listedByUid`, `listedVia: "self" \| "community_admin" \| "phonebook_import"`, `referredByUid`, `claimStatus: "claimed" \| "unclaimed"`, `claimedAt`. `ownerUid` stays empty until the business is claimed. |
| `contacts` | Build the CRUD API. Add import from vCard (`.vcf`) and CSV files, and the browser Contact Picker API on mobile. Each contact can be promoted to a listing. |
| API | `POST /api/businesses/on-behalf` (admin), `POST /api/contacts/import`, `GET, POST, PATCH, DELETE /api/contacts`, `POST /api/businesses/:id/claim/request`, `POST /api/businesses/:id/claim/verify`. |
| Claim flow | An OTP is sent to the listing's phone number. On success the verified person becomes `ownerUid` and `claimStatus` becomes `claimed`. |
| UI | Admin "Add member business" screen, phonebook import wizard with duplicate detection, "Listed by {community}" badge, "Is this your business? Claim it" call to action. |
| Consent | The listed person gets a WhatsApp notice with an opt-out link. Unclaimed listings hide personal contact details until claimed or consented. This is needed for India's DPDP Act. |

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Community admin
    participant API as Core API
    participant DB as MongoDB
    participant WA as WhatsApp (MSG91)
    actor Owner as Business owner

    Admin->>API: Import phonebook (.vcf or CSV)
    API->>DB: Save contacts, flag duplicates by phone
    Admin->>API: Promote contact to listing
    API->>DB: Create business (listedVia, claimStatus = unclaimed)
    API->>WA: Consent notice with claim and opt-out links
    Owner->>API: Claim request
    API->>WA: OTP to listed phone
    Owner->>API: Verify OTP
    API->>DB: Set ownerUid, claimStatus = claimed
```

### 5.2 Requirement 2 — General community

**Gap.** Accounts are tied to one community, so a member cannot also post in a general community or move between communities.

**Target design**

- Split `users` into `accounts` (global identity, unique by phone) and `memberships` (account, community, role, status, community-specific profile fields).
- Access tokens carry the **active community**. A community switcher in the header changes it.
- Seed `comm_socialic_general` on the root host `socialic.com`. Every account gets a membership automatically.
- A business belongs to one account and is listed into communities through a `businessListings` join with its own approval status. Posting to the general community is just one more listing.
- Migration: one account per distinct phone in `users`, one membership per existing user record, and `businesses.ownerUid` mapped to the account id.

```mermaid
erDiagram
    ACCOUNT ||--o{ MEMBERSHIP : has
    COMMUNITY ||--o{ MEMBERSHIP : has
    ACCOUNT ||--o{ BUSINESS : owns
    BUSINESS ||--o{ BUSINESS_LISTING : "listed as"
    COMMUNITY ||--o{ BUSINESS_LISTING : shows

    ACCOUNT {
        string accountId
        string phone
        string email
    }
    MEMBERSHIP {
        string accountId
        string communityId
        string role
        string status
        object customFields
    }
    BUSINESS {
        string businessId
        string ownerAccountId
        string claimStatus
    }
    BUSINESS_LISTING {
        string businessId
        string communityId
        string status
    }
```

### 5.3 Requirement 3 — Syndication to directories, maps and AI models

**Gap.** Businesses are invisible outside Socialic. Search engines and AI crawlers cannot read a client-rendered SPA.

**Target design**

- **Public business pages**, server-rendered or prerendered, at `/{community}/b/{slug}`, published only with the owner's opt-in.
- **Structured data:** schema.org `LocalBusiness` JSON-LD on each page, plus `sitemap.xml`, `robots.txt` and `llms.txt` per community.
- **Maps:** geocode addresses into the existing `addresses.location` field, add a map view to the directory, and add a geospatial index.
- **Directory syndication**, opt-in per business, with a `syndicationStatus` per target:
  - Google Business Profile API (the owner must verify ownership).
  - Bing Places and Apple Business Connect (APIs or bulk upload).
  - Directories without APIs: downloadable export packs.

### 5.4 Requirement 4 — Bulk-buying marketplace with polls

**Gap.** The `groupBuys` design assumes a host who already knows the product and the minimum order quantity (MOQ). The requirement starts earlier: members first find out who else wants the same product, like a poll.

**Target design**

```mermaid
stateDiagram-v2
    [*] --> polling: Member posts a need
    polling --> quoting: Enough interest
    polling --> expired: Deadline passes
    quoting --> open: Host accepts a supplier quote
    quoting --> expired: No acceptable quote
    open --> moq_met: Pledges reach MOQ
    open --> expired: Deadline passes
    moq_met --> fulfilled: Distribution complete
    fulfilled --> [*]
    expired --> [*]
```

| Stage | What happens |
|---|---|
| Polling | A member posts a need with variant options (size, grade, brand). Others vote with their rough quantity. Members searching for the same product get a "others want this too" alert. |
| Quoting | Supplier businesses in the community submit quotes with MOQ and price tiers. |
| Open | Members pledge exact quantities. Each pledge is a single conditional database update (ADR-05), so the last units can't be oversold. |
| MOQ met | The distribution split sheet is generated and members get WhatsApp alerts. Payment goes directly to the supplier through payment links. Socialic does not hold funds. |

New fields: `groupBuys.stage`, `pollOptions[]`, `interestVotes[]`, `supplierQuotes[]`. API routes and screens for each stage.

### 5.5 Requirement 5 — Advertisements

**Gap.** Nothing exists, and the reserved Phase 2 models were never created.

**Target design**

- `adCampaigns` (advertiser, placement, targeting by category and city, budget, schedule, approval status) and `adEvents` (impressions and clicks, with a TTL).
- Placements: sponsored search card, directory banner, forum banner.
- Community admin approves ads. Billing goes through the credit wallet (Razorpay or Stripe top-ups).
- **Rule:** sponsored items never enter the AI overview's evidence set, and are always labelled "Sponsored".

### 5.6 Requirement 6 — Multilingual AI search

**Gap.** Search is a regex over English text fields. Queries in Hindi, Gujarati, Marathi, or in Hinglish, find nothing.

**Target design**

- Build the hybrid pipeline already designed in System Design §5.2: fast path, intent, vector + lexical retrieval, Reciprocal Rank Fusion, rerank, grounded overview.
- **Multilingual retrieval:** use a multilingual embedding model so a Gujarati query matches an English listing without translating the listing.
- **Query normalisation:** a language-model step detects language, transliterates Hinglish (for example *"pune mein teak supplier"*), and extracts city and category.
- **Answer language:** the grounded overview is written in the query's language, citing only retrieved records.
- **UI language:** interface strings move to `react-i18next`, with English, Hindi and Gujarati first.
- Embeddings are refreshed on every business create and update.

### 5.7 Requirement 7 — Interaction channels

**Gap.** Visitors can tap a phone number, WhatsApp, email or website link. There is no SMS link, no way to send an enquiry, and no record of who contacted whom.

**Target design**

- Add an `sms:` link and a channel-preference setting per business.
- An **enquiry form** that relays messages through WhatsApp or SMS (MSG91) and email (SES or Resend), so the owner's number need not be exposed.
- An `enquiries` collection and a **leads inbox** for business owners, with status (new, replied, closed).
- Log every contact click to `userEvents`. The `whatsapp_click` event type already exists.
- Rate limits per sender, opt-out handling, and templates approved for WhatsApp.

### 5.8 Requirement 8 — Virtual networking

**Gap.** Members can browse businesses but not people or events.

**Target design**

- `events` collection: host community, virtual or in-person, meeting link, schedule, capacity, RSVPs, attendee list.
- **Member directory** with per-member privacy settings (visible to community, to all of Socialic, or hidden).
- **People Met:** contacts saved at an event are tagged with it.
- **Recommendations:** businesses, people and events suggested from `userEvents` and profile overlap.
- **Cross-community discovery** through the general community (depends on requirement 2).

### 5.9 Requirement 9 — Bring-your-own storage

**Gap.** Every community's data sits in one shared Atlas database (ADR-02). Models are imported globally, so code cannot send a query to a different database.

**Target design**

```mermaid
flowchart LR
    REQ["Request with resolved tenant"] --> ROUTER["Tenant connection router"]
    ROUTER -->|"default"| SHARED[("Socialic shared Atlas")]
    ROUTER -->|"BYO database"| BYODB[("Community's own MongoDB / Atlas")]
    REQ --> STORE["StorageAdapter"]
    STORE -->|"default"| S3[("Socialic object storage")]
    STORE -->|"BYO bucket"| BUCKET[("Community S3 / GCS / Azure")]
    SHARED --> SYNC["Sync job"]
    BYODB --> SYNC
    SYNC --> SHEETS["Community Google Sheets / Drive"]
    ROUTER --> METER["Compute metering"]
```

| Option | Design | Difficulty |
|---|---|---|
| Own object storage | `storageConnections` per community. A `StorageAdapter` interface with S3, GCS and Azure Blob implementations. Uploads use presigned URLs into the community's bucket. | Medium |
| Google Sheets/Drive sync | One-way scheduled export of members, businesses and contacts. Socialic stays the system of record. | Medium |
| Own MongoDB/Atlas | A connection router keeps one cached Mongoose connection per BYO tenant and binds models to it. Every service must take its models from the request's tenant, not from global imports. | High |

**Rules and open points**

- Credentials are encrypted with a key management service and never returned to the browser.
- **Search indexes:** vector and lexical search need Atlas Search. A BYO database must either be Atlas (we create the indexes with their credentials), or the community consents to Socialic keeping a derived search index.
- **Compute metering:** record AI calls, search requests and background jobs per community, as the basis for compute-only billing.
- **Connection health:** if a BYO database is unreachable, that community fails closed with a clear error. Other communities are unaffected.

---

## 6. Phased Roadmap

Sizes assume one full-stack developer: S = days, M = 1–2 weeks, L = 2–4 weeks, XL = more than 4 weeks.

| Phase | Scope | Size | Depends on |
|---|---|---|---|
| **0. Quick fixes** | Fix the `isVerfied` sort key. Open `/businesses` to guests when `publicDirectory` is true. Fix the README documentation links. | S | — |
| **1. Community-posted listings (#1)** | Listing provenance fields, admin "list on behalf", contacts CRUD with vCard/CSV import, claim flow, consent notice. | M | 0 |
| **2. Global identity and general community (#2)** | Accounts and memberships migration, community switcher, Socialic General, `businessListings` cross-posting. | L | 1 |
| **3. Discovery (#6, #7)** | Multilingual hybrid AI search, interaction channels, enquiries and leads inbox. | L | 2 |
| **4. Commerce and community (#4, #8)** | Bulk-buy polls through fulfilment, events, member directory, People Met, recommendations. | M–L | 2 |
| **5. Reach and revenue (#3, #5)** | Public SEO pages, JSON-LD, maps, directory syndication; ads, credit wallet and billing. | L | 3 |
| **6. Enterprise storage (#9)** | Object storage BYO, then Sheets/Drive sync, then BYO MongoDB with the connection router; compute metering. | XL | 2, 5 |

```mermaid
flowchart LR
    P0["Phase 0<br/>Quick fixes"] --> P1["Phase 1<br/>Community listings"]
    P1 --> P2["Phase 2<br/>Global identity"]
    P2 --> P3["Phase 3<br/>AI search + channels"]
    P2 --> P4["Phase 4<br/>Bulk buy + events"]
    P3 --> P5["Phase 5<br/>Syndication + ads"]
    P2 --> P6["Phase 6<br/>BYO storage"]
    P5 --> P6
```

**Why this order**

- Phase 1 comes first by product decision. Its fields are keyed on user ids, so they carry over unchanged when Phase 2 maps users to accounts.
- Phase 2 is the foundation for the general community, cross-community discovery and BYO storage, so it comes before every larger feature.
- Syndication and ads (Phase 5) need public pages and good search first.
- BYO MongoDB is the most invasive change. Doing it last means the repository refactor covers every collection at once.

---

## 7. Risks and Open Decisions

| Risk or decision | Requirement | Mitigation or next step |
|---|---|---|
| Listing people without their consent | 1, 7 | Consent notice, opt-out, hidden personal details until claimed. Legal review against the DPDP Act. |
| Identity migration breaks existing sessions | 2 | Run the migration behind a flag. Old tokens keep working until they expire. Rehearse on a copy of the database. |
| Google Business Profile requires owner verification | 3 | Syndicate only claimed businesses. Use export packs where there is no API. |
| WhatsApp template approval delays | 4, 7 | Submit templates early. SMS as fallback. |
| Multilingual search quality | 6 | Build a test set of queries in each supported language before launch. |
| BYO database without Atlas Search | 9 | Decide: require Atlas, or offer a consented derived search index. |
| Pricing model for compute-only plans | 9 | Define metered units (AI calls, searches, jobs) before building billing in Phase 5. |
| Impact on existing design docs | All | ADR-02 (shared database) becomes the default rather than the only option. The Phase 1/Phase 2 split in the System Design and README needs updating to match this roadmap. |
