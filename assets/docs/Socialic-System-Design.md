# Socialic — System Design and Component Interaction Specification

## 1. Summary and Design Approach

Socialic lets independent business communities run branded directories, AI-powered search, visiting-card scanning, private contact vaults and group buying on one shared platform.

Four design choices drive everything else:

1. **Modular monolith plus one separate scanner service.** The main backend is a single layered Node.js service. Card scanning stays a separate Python service because it is slow, asynchronous and already built. This suits a one-developer, four-week plan.
2. **Logical multi-tenancy.** All communities share one database. Every record carries a `communityId`, and every query, index filter and cache key includes it. Private contacts also carry an `ownerUid`.
3. **Bounded AI search.** Search uses fixed stages (fast path, intent, hybrid retrieval, rerank, grounded overview) instead of open-ended agents. This keeps latency and cost predictable and prevents invented listings.
4. **A clear Phase 1 and Phase 2 boundary.** Billing, ads, custom domains and the production cluster are designed for, but not built, in Phase 1.

---

## 2. System Context

The diagram shows who uses Socialic and which outside systems it depends on.

```mermaid
flowchart LR
    M["Member"]
    A["Community Admin"]
    G["Guest"]
    S["Socialic Platform"]
    AI["AI providers<br/>Voyage, Gemini, Groq, Google Vision"]
    OTP["WhatsApp OTP provider"]
    SSO["Partner SSO site<br/>optional"]
    PAY["Payment gateways<br/>Phase 2"]

    M --> S
    A --> S
    G --> S
    S --> AI
    S --> OTP
    S <--> SSO
    S -.-> PAY
```

---

## 3. Container Architecture and Trust Boundaries

```mermaid
flowchart TB
    subgraph Client["Zone 1: Client and Edge"]
        EDGE["DNS, TLS and CDN"]
        SPA["Socialic web app<br/>React PWA"]
    end

    subgraph Core["Zone 2: Socialic Core Backend"]
        API["Node.js API<br/>modular monolith"]
    end

    subgraph Scan["Zone 3: Card Scanning Service"]
        BS["BizScan API"]
        Q["Job queue"]
        W["OCR and parsing worker"]
    end

    subgraph Ext["Zone 4: External Providers"]
        VOY["Voyage AI"]
        LLM["Gemini and Groq"]
        VIS["Google Cloud Vision"]
        OTP["WhatsApp OTP"]
        MON["Error monitoring"]
    end

    subgraph Data["Zone 5: Data and Storage"]
        DB[("MongoDB Atlas<br/>data, vector and lexical search")]
        S3[("Object storage<br/>logos and card images")]
    end

    SPA --> EDGE
    SPA -->|"HTTPS API calls"| API
    SPA -->|"15 min scanner token<br/>card upload"| BS
    API -->|"60 s signed assertion"| BS
    BS --> Q --> W
    W --> VIS
    W --> LLM
    W --> S3
    API --> DB
    API --> S3
    API --> VOY
    API --> LLM
    API --> OTP
    API --> MON
    BS --> MON
```

### Responsibilities by zone

| Zone | Responsibility | Must not |
|---|---|---|
| Client and Edge | Load community branding and form definitions at start-up, render the app, filter results in the browser, queue card photos offline. | Hold AI keys or bridge secrets. |
| Core Backend | Resolve tenant, authenticate, validate, apply business rules, run search, forum and group buying. | Run slow image processing. |
| Card Scanning | Check image quality, run OCR, extract logo and fields, return a draft contact. | Write directly to Socialic data. The member approves the draft first. |
| External Providers | Provide embeddings, reranking, language models, OCR and OTP delivery. | Receive data from other communities. Calls carry only what the request needs. |
| Data and Storage | Store records and search indexes, all keyed by `communityId`. | Be reachable from the browser. |

---

## 4. Backend Component Diagram

This diagram opens up the Core Backend and shows how its components depend on each other.

```mermaid
flowchart TB
    subgraph Pipeline["Request pipeline"]
        TR["Tenant Resolver"]
        CORS["Origin check"]
        AUTH["Auth middleware"]
        VAL["Schema validator<br/>per-community custom fields"]
        GUARD["Repository tenant guard"]
    end

    subgraph Modules["Domain modules"]
        TEN["Tenant and Provisioning"]
        ID["Auth, OTP and SSO"]
        DIR["Directory<br/>profiles and businesses"]
        CON["My Contacts and People Met"]
        SRCH["Search Orchestrator"]
        FOR["Forum and Group Buy"]
        PERS["Personalization"]
        BRG["Scanner Bridge client"]
    end

    subgraph Infra["Shared services"]
        EMB["Embedding service"]
        LLMS["LLM gateway<br/>fallback and circuit breaker"]
        CACHE["In-process caches<br/>tenant registry, intent"]
        LOG["Logging and error reporting"]
    end

    DB[("MongoDB Atlas")]

    TR --> CORS --> AUTH --> VAL
    VAL --> TEN & ID & DIR & CON & SRCH & FOR & PERS & BRG
    TR --> CACHE
    TEN --> GUARD
    ID --> GUARD
    DIR --> GUARD
    CON --> GUARD
    SRCH --> GUARD
    FOR --> GUARD
    PERS --> GUARD
    GUARD --> DB

    DIR --> EMB
    CON --> EMB
    SRCH --> EMB
    SRCH --> LLMS
    BRG --> CON
    FOR --> PERS
    Modules --> LOG
```

**Reading the diagram.** 
- Every request passes through the pipeline in order. 
- Every database call passes through the repository tenant guard, which adds `communityId` (and `ownerUid` for private contacts) and ignores any value sent by the client.

---

## 5. Key Runtime Flows

### 5.1 Tenant resolution and dynamic forms

```mermaid
sequenceDiagram
    autonumber
    actor Member
    participant SPA as Web app
    participant API as Core API
    participant DB as MongoDB Atlas

    Member->>SPA: Open community address
    SPA->>API: GET /api/tenant/bootstrap with Host header
    API->>API: Look up tenant in cache
    alt cache miss
        API->>DB: Find active community by host or slug
        DB-->>API: Community record
    end
    alt unknown or suspended
        API-->>SPA: 404, no data returned
    else active
        API-->>SPA: Branding, labels, form definitions, feature flags
    end
    SPA-->>Member: Branded app with community-specific forms
```

On every write, the backend compiles the community's field definitions into a validator, strips empty values and sets `communityId` itself.

### 5.2 AI search

```mermaid
sequenceDiagram
    autonumber
    actor Member
    participant API as Core API
    participant DB as MongoDB Atlas
    participant LLM as Gemini / Groq
    participant VOY as Voyage AI

    Member->>API: GET /api/business/search?q=teak wood supplier in Pune
    API->>API: Resolve tenant and authenticate
    API->>DB: Fast path: exact phone, owner or brand match
    alt fast path hit
        DB-->>API: Matching records
    else no hit
        API->>LLM: Classify intent, city, category
        Note over API,LLM: Gemini first, Groq on failure
        par vector search
            API->>DB: Vector search filtered by communityId
        and lexical search
            API->>DB: Text search filtered by communityId
        and personal contacts
            API->>DB: Vector search filtered by communityId and ownerUid
        end
        API->>API: Merge with Reciprocal Rank Fusion
        API->>VOY: Rerank
        VOY-->>API: Ranked list
    end
    API->>LLM: Summarise verified records only
    LLM-->>API: Overview text
    API-->>Member: Results, overview and citations
```

If the language model fails, the member still gets the results list without an overview.

### 5.3 Card scan to My Contacts

```mermaid
sequenceDiagram
    autonumber
    actor Member
    participant SPA as Web app
    participant API as Core API
    participant BS as BizScan service
    participant W as OCR worker
    participant DB as MongoDB Atlas

    Member->>SPA: Scan card
    SPA->>API: POST /api/bizscan/session
    API->>API: Check verified member and phone
    API->>BS: Exchange 60 s signed assertion
    BS-->>SPA: 15 min scanner token with communityId
    SPA->>BS: Upload card photos
    BS->>W: Queue job with retries
    W->>W: Quality check, OCR, logo, field extraction
    W-->>SPA: Draft contact
    Member->>SPA: Review and approve
    SPA->>API: POST /api/contacts/import-from-bizscan
    API->>DB: Duplicate check on communityId, ownerUid and phone
    alt duplicate found
        API-->>SPA: Warn and offer merge
    else new
        API->>DB: Save contact, private by default
        API->>DB: Store embedding when ready
        API-->>SPA: Saved
    end
```

### 5.4 Group-buy pledge

```mermaid
sequenceDiagram
    autonumber
    actor Buyer
    participant API as Core API
    participant DB as MongoDB Atlas
    participant Viewers as Other viewers

    Buyer->>API: POST /api/group-buys/:id/pledge with quantity and request key
    API->>DB: Conditional update: add quantity only if total stays within capacity and request key is new
    alt accepted
        DB-->>API: Updated pool
        opt total now reaches minimum
            API->>DB: Conditional update: status open to moq_met
            API->>DB: Build distribution split list
        end
        API-->>Buyer: Pledge confirmed
        API-->>Viewers: Live progress over server-sent events
    else rejected
        DB-->>API: No match
        API-->>Buyer: Not enough capacity or duplicate request
    end
```

The check and the update happen in one database operation, so two buyers can never take the last unit together.

---

## 6. Architecture Decisions

| ID | Area | Decision | Alternative rejected | Reason |
|---|---|---|---|---|
| ADR-01 | Service layout | Modular monolith plus a separate scanner service | Five or more microservices | One developer and four weeks. Fewer moving parts, no distributed transactions. The scanner is already a separate service. |
| ADR-02 | Multi-tenancy | Shared database with `communityId` on every record | One database per community | Cheap and fast onboarding. A dedicated index is still possible for a large tenant later. |
| ADR-03 | Search | Fixed pipeline with fast path, hybrid retrieval, rerank and grounded overview | Autonomous agent loops | Agents take 10 to 30 seconds and cost more. The pipeline meets the latency target and cannot invent listings. |
| ADR-04 | Scanner link | Short-lived signed tokens, browser uploads directly | Proxy images through the main API | Keeps large uploads off the main API and keeps long-lived secrets out of the browser. |
| ADR-05 | Group buying | Single conditional database update | Read, check, then write in application code | Removes the race on the last units. |
| ADR-06 | Caching | In-process caches in Phase 1 | Add Redis now | Fewer services to run. Safe for a single instance. Redis is added in Phase 2 (see section 10). |
| ADR-07 | Routing | Host-based tenant resolution with subdomains per community on staging | Path-based or header-based tenants | Matches the Week 4 goal of two or more separate communities on one codebase. Custom domains with automated certificates are Phase 2. |

---

## 7. Request Pipeline and Safeguards

Every API call passes through these steps in order:

1. **Tenant Resolver:** reads the host, finds the active community in a short-lived cache, and rejects unknown or suspended hosts.
2. **Origin check:** validates the browser origin against active communities. It runs after step 1 because it needs the community registry.
3. **Request parsing:** reads JSON and host-bound cookies.
4. **Authentication:** verifies the session and checks that it belongs to this community.
5. **Validation:** applies the community's field definitions and removes empty values.
6. **Domain service:** applies business rules, with fallbacks and atomic updates where needed.
7. **Repository tenant guard:** adds `communityId` (and `ownerUid` for private contacts) to every query.

| Safeguard | How it works | What it prevents |
|---|---|---|
| Environment guard | The app checks the database name on start-up | A test process reading or changing the wrong database |
| Circuit breaker | After repeated provider failures, calls switch to the fallback for a short time | One AI outage taking down search |
| Grounded overview | The overview is built only from retrieved records and carries citations | Invented companies |
| Replay protection | Scanner and SSO assertions are single-use and expire within 60 seconds | Stolen tokens being reused |
| Hashed refresh tokens | Only a hash is stored, and sessions expire automatically | Plain tokens leaking from the database |
| Null-safe unique indexes | Unique rules apply only when a value exists | Duplicate-key errors for members without email |
| Ad separation (Phase 2) | Sponsored items never enter the evidence set for overviews | Paid content mixed into answers |
| Tenant test | An automated test fails if any query is missing `communityId` | A missed filter shipping unnoticed |

---

## 8. API Routes

| Phase | Method and path | Access | Purpose |
|---|---|---|---|
| 1 | `GET /api/health` | Public | Liveness and database status |
| 1 | `GET /api/tenant/bootstrap` | Public, by host | Branding, labels, form definitions, flags |
| 1 | `POST /api/auth/otp/request`, `/verify`, `/refresh`, `/logout` | Tenant | WhatsApp OTP login and session handling |
| 1 | `POST /api/auth/sso/exchange` | Optional | Partner single sign-on |
| 1 | `GET, PUT /api/profile` | Member | Profile and custom fields |
| 1 | `GET, POST, PATCH /api/businesses` | Member, public if enabled | Directory management and embedding sync |
| 1 | `GET /api/business/search`, `POST /api/business/search/overview` | Tenant | Hybrid search and grounded overview |
| 1 | `POST /api/bizscan/session` | Verified member | Start a card scan |
| 1 | `GET, POST, PATCH, DELETE /api/contacts` | Owner only | My Contacts, .vcf export, People Met search |
| 1 | `POST /api/contacts/import-from-bizscan` | Member | Save an approved scan |
| 1 | `GET, POST /api/forum/threads`, `/:id/posts` | Member | Forum and match alerts |
| 1 | `POST /api/group-buys/:id/pledge`, `GET /:id/stream` | Member | Pledges and live progress |
| 1 | `GET /api/feed/personalized`, `POST /api/bookmarks` | Member | Personalised feed and bookmarks |
| 1 | `POST /api/tenant/register`, `PATCH /api/tenant/schemas` | Admin | Community provisioning and schema updates |
| 2 | `GET /api/billing/wallet`, `POST /checkout`, `/webhooks/:provider` | Member | Credits and payments |
| 2 | `GET /api/ads/serve`, `POST /campaigns` | Member or admin | Sponsored units |

---
