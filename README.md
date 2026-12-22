# Socialic — Multi-Community B2B Networking & Commerce SaaS Platform

**Socialic** is a multi-tenant Software-as-a-Service (SaaS) platform that lets independent business communities (starting with **JSGIF** as our reference pilot) operate branded business directories, AI-powered semantic search, visiting-card digitization (**BizScan**), private non-owner **My Contacts** history vaults, and bulk **Group-Buying** pools on one shared codebase.

> **Delivery Approach:** **4-Week Bottom-Up Build (Phase 1 Core)** followed by **Phase 2 Commercial Scale** (`Billing`, `Credits`, `Sponsored Ads`, `Wildcard DNS / Custom Domains`, and `Atlas M10+`).

---

## Core Problems Solved

* **Manual Community Onboarding:** New communities launch via self-service registration and per-tenant custom field schemas (`communities.dataSchemas`) instead of code forks or duplicated databases.
* **Weak Keyword Search:** Hybrid AI search understands natural-language B2B queries (for example, *"teak wood supplier in Surat"*) across directory businesses and saved personal contacts while grounding summaries strictly in verified database records.
* **Lost Non-Owner Visiting Card History:** Members can scan visiting cards via **BizScan** and save contacts **even when they do not own the business**, maintaining private interaction history, `.vcf` exports, optional directory links (`linkedBusinessId`), and **"People Met"** discovery.
* **Small-Buyer MOQ Exclusion:** Micro/small buyers needing as little as `1` unit can pool demand in **Forum Group-Buy Threads** until reaching a manufacturer's Minimum Order Quantity (e.g., `100` pieces), generating a transparent distribution split list.

---

## System Architecture (Low-Level Overview)

![Socialic Low-Level Architecture](assets/Socialic-Low-level%20Architecture.png)

Socialic uses a **Modular Monolith (`Node.js 24 + Express 5 + TypeScript + Mongoose 9`)** paired with one decoupled async card-processing service (**`BizScan` — Python `FastAPI` + `Inngest`**):

| Layer / Zone | Components | Key Responsibilities & Guardrails |
|---|---|---|
| **1. Clients & Edge** | `Community Admin Console`, `Member Browser PWA`, `Guest Visitor`, `CDN Static SPA`, `DNS & TLS` | Serves React SPA; loads branding and dynamic schemas at boot. **Week 4** validates single demo routing (`jsgif.socialic.com` + dev `x-tenant-slug`); wildcard `*.socialic.com` & custom `.com` SSL activate in **Phase 2**. |
| **2. Backend API (`backend/`)** | `Tenant Resolver`, `Auth Service`, `Provisioning Service`, `Business & Contact Service`, `Scanner Bridge`, `Search Orchestrator`, `Forum & GroupBuy Engine`, `Personalization Service` | Executes ordered zero-trust pipeline (`Tenant Resolver -> Origin Check -> Parsing -> JWT Auth -> Zod + CustomFields Validation -> Domain Service -> { communityId } Repo Guard`). Uses `ProviderCircuitBreaker` across LLM providers and atomic conditional `$inc` updates for bulk order MOQ pools. |
| **3. BizScan Microservice** | `BizScan API (FastAPI)` -> `Inngest Job Queue` -> `OCR & Parsing Worker` | Exchanges single-use `60s HS256` JWT assertions (`jti` replay-protected) for `15`-min tokens. Runs S3 storage, quality checks, **Google Cloud Vision OCR**, logo extraction, and **Groq** structured JSON parsing without holding write access to Socialic collections. |
| **4. AI Providers** | `Gemini` (Intent & AI Overview), `Groq` (Fallback & Entity Extraction), `Google Cloud Vision` (OCR), `Voyage AI` (`voyage-4` `1024d` + `rerank-2`) | Hybrid search merges Atlas `$vectorSearch` (`businesses` + private `contacts`) and Atlas `$search` (`businesses`) via Reciprocal Rank Fusion (`RRF k=60`), re-ranks with `rerank-2`, and generates citations from a generation-pinned evidence snapshot. |
| **5. Data & Search Plane** | `MongoDB Atlas (socialic_dev)`, `Atlas Vector Search`, `Atlas Lexical Search`, `Object Storage S3` | Single logical multi-tenant database partitioned by `communityId` (`+ ownerUid` for private contacts), operating strictly inside Atlas Free `M0`'s `3`-search-index budget in Phase 1 (`vector_businesses`, `lexical_businesses`, `vector_contacts`). |
| **6. External & Phase 2** | `MSG91 WhatsApp OTP` (Phase 1 Auth) · `Sentry Monitoring` & `Razorpay / Stripe` (Phase 2) | WhatsApp OTP delivery runs in Phase 1; billing webhooks, credit ledgers, sponsored ad telemetry, Sentry tracing, and `M10+` upgrades activate after Week 4 validation. |

---

## Multi-Tenant Data Model (`socialic_dev`)

![Socialic MongoDB Data Model](assets/socialic_dev_data-model.png)

All `14` Phase 1 collections (and `55` indexes) are live and materialized in **`socialic_dev`** with **`comm_jsgif_01` (`JSGIF community`)** seeded as the reference tenant:

| Layer | Collections | Purpose & Design Highlights |
|---|---|---|
| **Layer 1 — Config & Taxonomies** | `communities`, `communityChapters`, `categories`, `entityTypes` | Stores community branding, dependencies (`hasChapters`, `publicDirectory`), declarative Zod `dataSchemas`, `feedConfig`, and `"*"` global + tenant-override taxonomies (fixing hardcoded JSG lock-in and `groupNumber` type mismatches from `jsgbiznetwork_dev`). |
| **Layer 2 — Identity, Directory & Contacts** | `users`, `businesses`, `contacts` | Strongly typed core fields + Zod-validated `customFields` (`stripNullishFields`, partial unique indexes on `email` / `primaryPhone` / `customDomain`). `contacts` tracks `isExternalBusiness`, `ownerUid` privacy, interaction history (`<=20`), and optional `linkedBusinessId -> businesses.businessId`. |
| **Layer 3 — Forum, Group Buys & Personalization** | `bookmarks`, `forumThreads`, `forumPosts`, `groupBuys`, `userEvents` | `groupBuys` embeds bounded `pledges[]`, `unitPriceTiers[]`, and `distributionSplits[]` with atomic MOQ updates. `userEvents` carries a `90`-day BSON `Date` TTL index for personalized feeds. |
| **Layer 4 — Auth & TTL Security** | `sessions`, `otpChallenges` | Uses SHA-256 `refreshTokenHash` and native **BSON `Date` `expiresAt`** (`expireAfterSeconds: 0`) TTL indexes (`used: bool` on `otpChallenges`). |
| **Phase 2 Reserved** | `creditWallets`, `creditLedger`, `adCampaigns`, `adEvents` | Held out of Weeks 1–4 scope; attaches cleanly via `(communityId, uid)` after Week 4 approval. |

---

## Repository Structure

```text
Socialic/
├── assets/
│   ├── Socialic-Low-level Architecture.png   # End-to-end component & zone diagram (Eraser)
│   └── socialic_dev_data-model.png           # MongoDB Compass 14-collection ER diagram
├── backend/                                  # Modular Monolith API (Node 24 + Express 5 + TS + Mongoose 9)
│   ├── .env.example                          # Environment variable template
│   ├── package.json                          # Build, test, and Atlas DB scripts
│   ├── tsconfig.json / tsconfig.build.json
│   └── src/
│       ├── app.ts / server.ts                # Express bootstrap, CORS, /health, /api/db/collections
│       ├── config/
│       │   ├── config.ts                     # Zod-validated env config (backend/ & repo root lookup)
│       │   └── database.ts                   # M0-safe pool (15 max / 2 min) + EXPECTED_DB_NAME guard
│       ├── models/                           # All 14 Phase 1 Mongoose models + common schemas
│       ├── services/
│       │   └── schema-validator.service.ts   # Per-community Zod customFields compiler & null-stripper
│       └── scripts/
│           ├── init-collections.ts           # Materializes all 14 collections & syncs 55 indexes
│           ├── seed-jsgif.ts                 # Idempotent JSGIF sample records (incl. linkedBusinessId)
│           └── verify-db.ts                  # Live Atlas collection & index health report
├── docs/
│   ├── development-planning-report.md        # 4-Week Bottom-Up Execution Plan
│   ├── Socialic-4-Week-Development-Plan.docx # Word version for leadership sign-off
│   ├── Socialic-System-Design.md             # Full architecture spec, ADRs, sequence flows & API catalog
│   └── Socialic-Technical-Report.docx        # SRS & multi-tenant architecture report
├── .env.development                          # Local dev credentials (gitignored)
└── .gitignore
```

*(The React 19 `frontend/` workspace is scheduled to be initialized alongside Week 2 feature development.)*

---

## Local Setup & Database Scripts (`backend/`)

### 1. Prerequisites
* **Node.js `24+`** and **`npm 11+`**
* Access to the **MongoDB Atlas** cluster (`socialic-dev` / `socialic_dev`)

### 2. Configure Environment
Environment variables load automatically from `backend/.env.development`, `backend/.env`, `../.env.development`, or `../.env`. See [`backend/.env.example`](backend/.env.example):

```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb+srv://<username>:<password>@socialic-dev.<cluster-id>.mongodb.net/socialic_dev?retryWrites=true&w=majority
MONGODB_DB_NAME=socialic_dev
EXPECTED_DB_NAME=socialic_dev
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

### 3. Install, Verify & Run

```powershell
cd D:\Socialic\backend

# Install dependencies
npm install

# Type-check and run unit tests (no live DB required)
npm run typecheck
npm test

# Materialize all 14 collections & sync indexes on Atlas
npm run db:init

# Optional: seed idempotent JSGIF pilot sample records (for Compass Schema / dev testing)
npm run db:seed:jsgif

# Verify live collection & index counts in socialic_dev
npm run db:verify

# Start the local backend server (http://localhost:4000)
npm run dev
```

* Live health & DB inventory endpoints once running:
  * `GET http://localhost:4000/api/health`
  * `GET http://localhost:4000/api/db/collections`

---

## 4-Week Bottom-Up Roadmap

> **Superseded in part:** the nine requirements restated in December 2026 reorder this roadmap. See [`assets/docs/Socialic-Requirements-Gap-Analysis.md`](assets/docs/Socialic-Requirements-Gap-Analysis.md) for the gap analysis and the phased plan (Phases 0–6).

| Phase / Week | Core Focus | Status |
|---|---|---|
| **Week 1** | Requirements, Normalized `14`-Collection Data Model (`JSGIF` sample), System Design & Component Interaction, DB Setup | Data Model, Compass ER Diagram, System Design & `socialic_dev` Backend Foundation Complete |
| **Week 2** | Auth OTP/SSO, Profile/Business CRUD, Hybrid AI Search (`RRF k=60` + Grounded Overview), BizScan Bridge, `My Contacts` Non-Owner History & **People Met** | Upcoming |
| **Week 3** | Community Forum, Atomic Bulk Group-Buy MOQ Pools (SSE + Split Ledger), Client & User Personalization | Planned |
| **Week 4** | Self-Serve Multi-Community Provisioning, `jsgif.socialic.com` Subdomain Routing Validation, Staging QA Sign-Off | Planned |
| **Phase 2** | Credit Wallet & Razorpay/Stripe Billing, Sponsored Ads Engine, Wildcard `*.socialic.com` / Custom `.com` SSL, Atlas `M10+`, Voyage Tier 1, Sentry | Post-Week 4 Approval |

---

## Documentation Index

* **Requirements Gap Analysis & Phased Roadmap:** [`assets/docs/Socialic-Requirements-Gap-Analysis.md`](assets/docs/Socialic-Requirements-Gap-Analysis.md)
* **System Architecture & APIs:** [`assets/docs/Socialic-System-Design.md`](assets/docs/Socialic-System-Design.md)
* **Bottom-Up Execution Plan:** [`assets/docs/development-planning-report.md`](assets/docs/development-planning-report.md) · [`assets/docs/Socialic-4-Week-Development-Plan.docx`](assets/docs/Socialic-4-Week-Development-Plan.docx)
* **Technical SRS Overview:** [`assets/docs/Socialic-Technical-Report.docx`](assets/docs/Socialic-Technical-Report.docx)
* **Visual Diagrams:** [`assets/Socialic-Low-level Architecture.png`](assets/Socialic-Low-level%20Architecture.png) · [`assets/socialic_dev_data-model.png`](assets/socialic_dev_data-model.png)
