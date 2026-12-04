# Socialic SaaS Platform — 8-Week Project Development & Delivery Plan

| Document Metadata | Details |
|---|---|
| **Project Name** | **Socialic** — Multi-Community B2B Networking & Commerce SaaS Platform |
| **Prepared For** | Engineering / Project Management Leadership |
| **Delivery Window** | **8 Weeks (40 Working Days)** — End-to-End Development, QA Testing, Staging & Production Launch |
| **Team Allocation** | **1 Full-Stack Developer** + **1–2 QA Testers** (Parallel Execution) |
| **Working Schedule** | **Monday – Friday, 9:30 AM – 6:30 PM IST** (9.0 Gross Hrs/Day; 8.0 Net Productive Hrs/Day) |
| **Technical Baseline** | Extension of [`CommunityGenAI` (`dev`)](file:///D:/CommunityGenAI) & [`vCard-Cloud-Vision`](file:///D:/vCard-Cloud-Vision) |
| **Architecture Reference** | [`socialic-technical-report.md`](file:///C:/Users/Admin/.gemini/antigravity/brain/c3150106-400f-4cc1-8444-3ad6caed940c/socialic-technical-report.md) |
| **Date** | 26 November 2026 |

---

## 1. Executive Summary

This document outlines the week-by-week execution roadmap, resource effort calculation, stage gates, and risk controls required to take **Socialic** from kickoff to **live production users within 8 calendar weeks (40 working days)**.

### Strategic Delivery Approach
Delivering a multi-tenant SaaS platform with AI semantic search, OCR business-card onboarding, credit billing, community forums, group buying, and ad monetization in 2 months with a **single developer** is feasible **only because ~60% of the foundational AI, search, authentication, and OCR infrastructure already exists** across two TekGeminus production repositories:
1. **JSGBIZ (`CommunityGenAI`, `dev` branch):** Production React 19 + Express/TypeScript + MongoDB Atlas platform with Voyage AI (`voyage-4` + `rerank-2`) hybrid semantic search, Gemini/Groq intent routing, grounded AI Overviews, MSG91 WhatsApp OTP, and RS256 SSO.
2. **BizScan (`vCard-Cloud-Vision`):** Production FastAPI + Inngest + Google Cloud Vision OCR + Gemini logo extraction + Groq entity parsing microservice with an existing JWT bridge contract.

By extending these production assets rather than executing a ground-up rewrite — and by running **parallel weekly QA cycles** with 1–2 testers starting in Week 1 — the team can deliver all 10 core business objectives within **320 net developer hours** and **320–640 net QA hours**.

---

## 2. Overall Time & Effort Calculation (Dev + Testing + Deployment)

### 2.1 Standard Office Schedule Assumptions
* **Working Pattern:** Monday to Friday, **9:30 AM – 6:30 PM** (5 days/week × 8 weeks = **40 working days**).
* **Daily Time Accounting:** **9.0 gross office hours/day** minus **1.0 hour/day** standard lunch/short breaks = **8.0 net productive hours/day** (**40 net hours/week** per team member).
* **Total Calendar Span:** 8 Weeks = **360 gross office hours** (**320 net productive hours**) per full-time team member.

### 2.2 Effort Summary Across Development, Testing & Deployment

| Workstream / Role | Weeks | Working Days | Gross Office Hours | Net Productive Hours | Share of Dev / Team Effort |
|---|---:|---:|---:|---:|---:|
| **1. Core Feature Development & Integration** *(1 Dev)* | 8 | 40 | — | **222 hrs** | 69.4% of Dev effort |
| **2. QA Support, Bug Fixing & Security Hardening** *(1 Dev)* | 8 | — | — | **56 hrs** | 17.5% of Dev effort |
| **3. Infrastructure, DB Migrations & Deployments** *(1 Dev)* | 8 | — | — | **42 hrs** | 13.1% of Dev effort |
| **Developer Subtotal (Dev + Hardening + Deploy)** | **8** | **40** | **360 hrs** | **320 hrs** | **100% (1.0 FTE)** |
| **QA Testing — Option A: 1 Tester** *(Parallel QA)* | 8 | 40 | 360 hrs | **320 hrs** | Continuous Dev/Staging/Prod QA |
| **QA Testing — Option B: 2 Testers** *(Parallel QA)* | 8 | 40 | 720 hrs | **640 hrs** | Split: Core/Billing QA + AI/OCR/Load QA |
| **TOTAL PROJECT EFFORT (with 1 Tester)** | **8** | **40** | **720 hrs** | **640 hrs** | **Dev + Testing + Deployment** |
| **TOTAL PROJECT EFFORT (with 2 Testers)** | **8** | **40** | **1,080 hrs** | **960 hrs** | **Dev + Testing + Deployment** |

> [!NOTE]
> **Schedule Buffer Assumption:** The 320 net developer-hour budget assumes full Monday–Friday availability over all 8 weeks. Any public holidays or unscheduled leave reduces net capacity by **8 hours per day** and will either draw down the Week 7–8 stabilization buffer or shift the Go-Live date accordingly.

---

## 3. Scope Governance (MVP Launch vs. Phase 2)

To protect the 8-week production deadline under single-developer capacity, features are strictly scoped to high-impact, low-maintenance implementations:

| Capability | 8-Week Production Scope (Committed) | Post-Launch Phase 2 (Month 3+) |
|---|---|---|
| **Multi-Tenancy & Domains** | Shared MongoDB Atlas M10+ (`communityId` isolation) + **Cloudflare for SaaS** auto-SSL (`*.socialic.com` & paid `*.com`) | Dedicated single-tenant database clusters for enterprise contracts |
| **Per-Community Data & Vector Schemas** | Admin JSON Field Editor (text, number, select, date) + runtime Zod validation + per-tenant `vectorConfig` embedding rules | Drag-and-drop visual form builder & custom per-tenant embedding models |
| **Credit System & Subscriptions** | Atomic MongoDB Credit Wallet + **Razorpay / Stripe Checkout** webhooks + custom domain tier gating | Multi-seat enterprise proration & automated GST PDF invoicing |
| **AI Semantic & Browser Search** | Existing 8-stage Voyage RRF pipeline + `MyContactsSearchTool` + `GroupBuySearchTool` (2-step bounded tool-calling) + client cache | Unbounded multi-turn conversational agents |
| **BizScan Onboarding** | Card scan auto-fill for **User Profile (Part A)**, **Business (Part B)**, and **My Contacts** + `.vcf` export + dedup merge | Batch 50-card desktop scanner & CRM two-way sync |
| **Community Forum & Group Buying** | Categories, threads, **Group-Buy Pools** (atomic MOQ counter, tiered pricing, SSE/poll progress, CSV distribution split sheet, WhatsApp alerts) | In-platform escrow split-settlements & logistics courier APIs |
| **Advertisement Engine** | Admin-managed **Sponsored Search Cards** (isolated from `AI Overview` citations) & Forum Banners + impression/click tracking | Self-serve advertiser bidding & RTB auction portal |

---

## 4. Team Operating Cadence & Role Allocation

```mermaid
flowchart LR
    M["Mon – Wed\nFeature Build & Unit Tests\n(Local Dev)"] --> TH_AM["Thu 9:30 AM\nMerge to dev/test\nCI/CD Staging Deploy"]
    TH_AM --> TH_PM["Thu – Fri Noon\nQA Executes Weekly Test Matrix\n& Logs Defects"]
    TH_PM --> FR_PM["Fri 2:00 – 6:30 PM\nDev Fixes Sev-1/2 Bugs\n& Weekly Gate Sign-Off"]
```

* **Full-Stack Developer (9:30 AM – 6:30 PM, Mon–Fri):** Owns backend (`Express/TS`), frontend (`React/Vite`), BizScan bridge (`FastAPI`), MongoDB migrations, CI/CD pipelines, and Sev-1/Sev-2 defect resolution.
* **QA Tester 1 (Functional, Multi-Tenancy & Billing Lead):** Maintains API collections, verifies tenant isolation, credit race conditions, payment webhooks, forum/group-buy E2E flows, and Playwright regression checks.
* **QA Tester 2 (AI Search, BizScan OCR & Load Lead — if 2 testers assigned):** Evaluates `golden-dataset.json` search accuracy (`npm run eval:search`), executes 50+ visiting card OCR validation runs, verifies mobile PWA behavior, and runs JMeter/k6 load tests. *(If 1 tester is assigned, these tasks are prioritized on Thu–Fri cycles across Weeks 4, 5, and 7.)*

---

## 5. 8-Week Milestone Roadmap & Stage Gates

```mermaid
flowchart LR
    W1["Week 1\nInfra Upgrades,\nBridge & Tenant Core"] --> W2["Week 2 (GATE 1)\nSubdomains & Dynamic\nData Schemas"]
    W2 --> W3["Week 3\nCredit Wallet,\nBilling & Gating"]
    W3 --> W4["Week 4 (GATE 2)\nBizScan Profile +\nMy Contacts"]
    W4 --> W5["Week 5\nTenant AI Search,\nContacts & Feed"]
    W5 --> W6["Week 6 (FREEZE)\nForum, Group Buy\n& Alerts"]
    W6 --> W7["Week 7\nAds, Load Test,\nSecurity & Dry-Run"]
    W7 --> W8["Week 8 (GO-LIVE)\nProd Cutover &\nLive Users"]
```

| Stage Gate | Target Date | Mandatory Exit Criteria |
|---|---|---|
| **Gate 1 (End of Week 2)** | Fri, Week 2 (6:30 PM) | Two communities (`jsgbiznetwork` + test community) run on separate subdomains with distinct themes, custom schemas, and zero cross-tenant data leakage. |
| **Gate 2 (End of Week 4)** | Fri, Week 4 (6:30 PM) | Users scan visiting cards via BizScan to auto-fill Profile, Business, and My Contacts with accurate atomic credit deductions and sandbox payment upgrades. |
| **Feature Freeze (End of Week 6)** | Fri, Week 6 (6:30 PM) | All 10 platform goals — including Forum Group Buying and Multi-Tenant Agentic Contact Search — are complete on staging. No new features permitted in Weeks 7–8. |
| **Production Go-Live (Week 8)** | Mon–Fri, Week 8 | Zero-downtime migration of live JSG users (`jsgbiznetwork.com`), Pilot Community #2 live on `<slug>.socialic.com`, monitoring & backups verified. |

---

## 6. Weekly Execution Plan & Hour Breakdown

### Week 1: Infrastructure Readiness, Repo Alignment & Multi-Tenant Foundation
**Weekly Hours:** Dev **40 hrs** (*32h Dev / 4h QA Sync / 4h Deploy & Ops*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Tue)** | Merge `vCard-Cloud-Vision` `origin/test` (`community_bridge.py` + latency fixes) to `main`; upgrade MongoDB Atlas **M0 → M10+** & Voyage AI **Tier 1 (300 RPM)**; integrate **Sentry** across backends/frontend. | 14h |
| **Dev (Wed–Thu)** | Create `communities` model, `tenantResolver.ts` host middleware, dynamic CORS allowlist, `GET /api/tenant/bootstrap`, `POST /api/tenant/register`; add `communityId` indexes across `User`, `Business`, `CommunityChapter`, `Category`, `Bookmark`. | 18h |
| **Dev (Fri)** | Run `backfill-jsg-tenant.ts` on `jsgbiznetwork_test` (`comm_jsg_01`), deploy to staging, and resolve baseline QA feedback. | 8h |
| **QA Team (Mon–Fri)** | Smoke-test existing JSGBIZ + BizScan staging flows; build API test suite; author 25+ multi-tenant isolation test cases; collect 50 diverse business cards for Week 4 OCR validation. | 40h |

**Week 1 Deliverable:** Staging runs on Atlas M10+ and Voyage Tier 1 with active tenant resolution and `comm_jsg_01` test data migrated.

---

### Week 2: Subdomain / Custom Domain Routing & Dynamic Data Modeling
**Weekly Hours:** Dev **40 hrs** (*34h Dev / 4h Bug Fix & Sync / 2h Deploy*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Tue)** | Configure wildcard `*.socialic.com` DNS + **Cloudflare for SaaS** custom hostname routing; build `TenantContext.tsx` dynamic theming; isolate JSG-specific chapter/SSO visibility via `community.dependencies`. | 14h |
| **Dev (Wed–Thu)** | Build `schema-validator.service.ts` (runtime Zod compiler from `community.dataSchemas`), `DynamicFieldsRenderer.tsx` in Part A/B forms, and Community Admin Schema Config screen (`/register-community`, `/admin/schema`). | 20h |
| **Dev (Fri)** | Deploy Week 2 build to staging; triage & resolve cross-tenant/UI issues from QA Gate 1 testing. | 6h |
| **QA Team (Mon–Fri)** | Execute Gate 1 multi-tenant tests across 2 staging communities (`jsgbiznetwork` vs `pilot-test.socialic.com`): verify branding separation, IDOR protection, and dynamic custom field validation. | 40h |

**Week 2 Deliverable (Gate 1):** Independent communities operate on separate subdomains with custom schemas and verified tenant isolation.

---

### Week 3: Credit Wallet System, Paid Subscriptions & Domain Gating
**Weekly Hours:** Dev **40 hrs** (*34h Dev / 4h Bug Fix & Sync / 2h Deploy*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Tue)** | Build `credit_wallets` & immutable `credit_ledger` models; implement atomic `reserveOrDebitCredits` (`$gte` balance guard + idempotency key + auto-refund on AI error); gate AI Search (`1` cr), Overview (`1` cr), BizScan (`2` cr), CSV Export (`10` cr). | 16h |
| **Dev (Wed–Thu)** | Integrate **Razorpay / Stripe** Checkout & idempotent webhook fulfillment; implement `/admin/domain` custom-domain gating (`free` vs `pro`/`enterprise`); build Header Credit Badge, Ledger modal & `402` Upgrade modal. | 18h |
| **Dev (Fri)** | Deploy billing build to staging; fix concurrency/webhook edge bugs discovered during QA. | 6h |
| **QA Team (Mon–Fri)** | Test free monthly credit grants, `0`-balance blocking (`402` prompt), concurrent request race conditions, duplicate webhook replay protection, and custom domain paywall enforcement. | 40h |

**Week 3 Deliverable:** End-to-end freemium credit engine and subscription upgrade flow live on staging.

---

### Week 4: Unified BizScan Onboarding (User Profile + Business + My Contacts)
**Weekly Hours:** Dev **40 hrs** (*34h Dev / 4h Bug Fix & Sync / 2h Deploy*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Tue)** | Extend `bizscan-session.service.ts` ↔ `community_bridge.py` with `community_id` claim and `2`-credit pre-debit; wire `CardScannerModal` into **Part A (`step-personal-info.tsx` & `profile.tsx`)** alongside Part B (`customFields` mapping). | 14h |
| **Dev (Wed–Thu)** | Create `contact.model.ts` (`ownerUid`, `communityId`, `visibility`, `customFields`, `embedding`); implement `routes/contacts.ts` (`import-from-bizscan`, CRUD, `.vcf` export, E.164 duplicate merge); build **My Contacts** page (`/secure/contacts`). | 20h |
| **Dev (Fri)** | Deploy Gate 2 build to staging; tune field-mapping and OCR validation edge cases reported by QA. | 6h |
| **QA Team (Mon–Fri)** | Execute 50-card OCR test suite (English + regional scripts, front/back, blurry/non-card rejection); validate Part A/B auto-fill, My Contacts dedup merge, `.vcf` phone import, and credit deductions. | 40h |

**Week 4 Deliverable (Gate 2):** Complete BizScan → Profile, Business & My Contacts onboarding pipeline verified on staging.

---

### Week 5: Tenant-Scoped AI Semantic Search, Agentic Router & Personalization
**Weekly Hours:** Dev **40 hrs** (*34h Dev / 4h Bug Fix & Sync / 2h Deploy*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Tue)** | Update Atlas `vector_index_voyage` & `business_lexical_v1` with `communityId` filters; create `contacts` vector index (`communityId` + `ownerUid`); partition `LRUSearchCache`, Brand & Owner indexes per tenant; customize `buildBusinessEmbeddingText()` using `tenant.vectorConfig`. | 16h |
| **Dev (Wed–Thu)** | Add `MyContactsSearchTool` + `GroupBuySearchTool` and 2-step bounded Gemini tool-calling in `intent-router.service.ts`; implement browser search (`My Contacts` client filter + `opensearch.xml`); add `user_events` behavioral logger & personalized dashboard recommendations. | 18h |
| **Dev (Fri)** | Deploy search & personalization release to staging; calibrate cutoff/prompt edge cases using evaluation metrics. | 6h |
| **QA Team (Mon–Fri)** | Verify strict `My Contacts` privacy isolation (User A's private contacts never surface for User B); run `npm run verify:search:hybrid` and `npm run eval:search` across two tenants; audit `AI Overview` citations. | 40h |

**Week 5 Deliverable:** Multi-tenant hybrid & bounded agentic semantic search across Businesses and My Contacts with personalization running on staging.

---

### Week 6: Community Forum, Bulk / Group-Buying Engine & Alerts *(Feature Freeze)*
**Weekly Hours:** Dev **40 hrs** (*34h Dev / 4h Bug Fix & Sync / 2h Deploy*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Wed)** | Create `forumThread`, `forumPost`, `groupBuy`, `groupBuyPledge`, `groupBuyDistribution` models & APIs; implement atomic pledge capacity checks, tiered pricing engine, SSE live progress stream, CSV distribution split ledger, and MSG91 WhatsApp MOQ/match alerts. | 24h |
| **Dev (Thu)** | Build `/forum` UI (category feed, trade badges, inline Group-Buy progress card, pledge modal, split tracker) and link `GroupBuySearchTool` results. | 10h |
| **Dev (Fri)** | Deploy Feature-Freeze build to staging; triage Group-Buy concurrency/alert issues. **Feature Freeze effective Friday 6:30 PM.** | 6h |
| **QA Team (Mon–Fri)** | Run end-to-end **Small-Buyer Bulk Procurement Test** (1-unit buyer opens 100-unit MOQ pool → parallel pledges → exact capacity race test → MOQ WhatsApp alert → distribution CSV audit); log final feature-freeze bug backlog. | 40h |

**Week 6 Deliverable (Feature Freeze):** All 10 Socialic core functional goals complete on staging.

---

### Week 7: Advertisement Engine, Security Hardening, Load Testing & Prod Rehearsal
**Weekly Hours:** Dev **40 hrs** (*14h Dev / 18h Hardening & Bug Fix / 8h Migration Dry-Run & Deploy*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Tue)** | Build `ad_campaigns` & `ad_events` (`impressions`/`clicks`) + Admin Ad & Analytics panel; render badged **Sponsored Search Cards** (strictly isolated from `AI Overview` evidence) & Forum Banners. | 14h |
| **Dev (Wed–Thu)** | Burn down all Sev-1/Sev-2 QA bugs; complete OWASP & cross-tenant IDOR security audit (`DEV_AUTH_BYPASS=false`, XSS sanitization on `customFields`, `EXPECTED_DB_NAME` guard). | 18h |
| **Dev (Fri)** | Rehearse production migration (`comm_jsg_01` backfill + wallet seeding + index build) against a cloned production snapshot; verify backup/rollback procedure. | 8h |
| **QA Team (Mon–Fri)** | Execute full **Playwright E2E regression suite**, **k6** search/group-buy load tests + **JMeter** BizScan load tests (`bizscan_production_load_test.jmx`), and security/ad-isolation sign-off. | 40h |

**Week 7 Deliverable:** Zero Sev-1/Sev-2 defects, passing load/security reports, and rehearsed production cutover script.

---

### Week 8: Production Deployment, Pilot Onboarding & Live User Stabilization
**Weekly Hours:** Dev **40 hrs** (*6h Handover & Docs / 14h Live Hotfixes / 20h Prod Migration, Deploy & Monitoring*) | QA **40 hrs per tester**

| Day / Owner | Key Tasks & Deliverables | Hrs |
|---|---|---:|
| **Dev (Mon–Tue)** | Take verified S3 MongoDB snapshots; execute production backfill migration (`comm_jsg_01`); deploy `vCard-Cloud-Vision`, `comm-genai-backend`, and `comm-genai-frontend` to production via GitHub Actions OIDC; verify `jsgbiznetwork.com` & `*.socialic.com`. | 16h |
| **Dev (Wed–Thu)** | Onboard Pilot Community #2 on `<slug>.socialic.com` with custom schemas; monitor Sentry, `monitor.yml`, `ai_usage`, and EC2 headroom; ship immediate hotfixes for live-user feedback. | 18h |
| **Dev (Fri)** | Finalize Operator & Community Admin Runbook, verify automated nightly backups, and hand over post-launch backlog. | 6h |
| **QA Team (Mon–Fri)** | Execute Day-1 Production Smoke Gate (`jsgbiznetwork.com` zero-regression verification); shadow initial live users onboarding via BizScan, searching contacts, and posting forum group buys; confirm zero Sev-1/Sev-2 issues open. | 40h |

**Week 8 Deliverable (Go-Live):** Socialic running in production with live users across `jsgbiznetwork.com` and `*.socialic.com`.

---

## 7. Management Risks & Schedule Contingency Controls

| Risk | Likelihood | Impact | Mitigation / Fallback Action |
|---|---|---|---|
| **Third-party Payment KYC delays beyond Week 3** | Medium | High | Deploy Credit Wallet + Admin Manual/UPI Top-Up approval in Week 3; activate live Razorpay/Stripe keys as soon as KYC clears without blocking Weeks 4–6. |
| **Custom Domain SSL propagation delays** | Medium | Medium | Keep `jsgbiznetwork.com` on its existing CloudFront distribution (`E24ZLMXW0CU26W`) while launching `*.socialic.com` wildcard routing first; enable self-serve custom domains incrementally. |
| **Multi-step agentic routing exceeds 3.5s search latency** | Medium | Medium | Fallback to parallel single-pass Voyage RRF search (`~2.1s`) across `Businesses` + `My Contacts` tabs; defer multi-hop LLM planning to Month 3. |
| **Scope creep during Weeks 4–6** | High | High | Strict **Week 6 Feature Freeze**; defer Ad Analytics charts or Banner placements to Month 3 if needed to safeguard stability. |
| **Unplanned absence / holidays** | Low–Med | High | Maintain modular PRs and daily staging commits; use Week 7–8 stabilization buffer or shift non-critical Ad UI to Week 9. |

---

## 8. Immediate Management Approvals Required (Day 0)

To begin Week 1 on schedule without third-party bottlenecks, management sign-off is requested on:
1. **Infrastructure Upgrades:** Approve upgrading production MongoDB Atlas from **M0 → M10+** (approx. \$57–\$75/mo) and **Voyage AI** to **Tier 1 (300 RPM)**, plus **Cloudflare for SaaS** DNS configuration for `socialic.com`.
2. **Payment Gateway Selection:** Confirm **Razorpay** (primary for Indian INR/UPI communities) and/or **Stripe**, and initiate merchant KYC immediately on Day 1.
3. **Group-Buy Commercial Model:** Approve launching Group Buying as a **pledge & distribution-split coordination ledger** (host/supplier collects payment via generated payment links once MOQ is met) rather than in-platform escrow during the 8-week MVP.
4. **QA Resource & Pilot Community Assignment:** Confirm **1 vs. 2 QA testers** allocated Mon–Fri (9:30 AM – 6:30 PM) and nominate the **Pilot Community #2** for Week 8 onboarding.

