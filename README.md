# DealCheck PK — AI Used-Market Listing & Scam Auditor

**Live Production App:** [https://dealcheck-pk.vercel.app/](https://dealcheck-pk.vercel.app/)

**1-Click Live Demo:** Click **Try Live Demo (1-Click)** on `/` (or **Continue with Instant Demo Account** on `/login`) to sign in immediately with a pre-seeded Pakistani used-market workspace (`demo@dealcheck.pk` / `DemoPass123!`, Lahore) containing 6 realistic audited listings across phones, cars, and laptops.

---

## Why DealCheck PK?

Generic global price estimators fail in Pakistan's used markets (OLX Pakistan, PakWheels, Facebook Marketplace, WhatsApp dealer groups) because listing traps are hidden inside local market slang and documentation loopholes:

- **Mobile & Electronics Traps:** `JV` / R-Sim carrier-locked iPhones sold near factory-unlocked prices, `CPID` / patched IMEI Android phones that risk Knox trips or banking app failures, steep unpaid FBR/PTA tax burdens, boosted `100%` battery health on older devices, and corporate `MDM` / iCloud bypass units.
- **Car & Bike Traps:** Repainted or accident-damaged panels disguised as *"minor shower for fresh look"*, putty work, odometer rollbacks on 6–8 year old sedans, open transfer letters, and missing smart cards / Excise files.
- **Social-Engineering & Token Scams:** Urgent travel or fake out-of-city officer stories demanding advance *"token money"* / *"bayana"* via JazzCash or Easypaisa before physical inspection.

DealCheck PK runs every ad through a **2-stage chained Gemini AI pipeline** to extract hidden traps, benchmark a fair PKR price range against historical user context, generate 5 tailored physical inspection checks, and draft a ready-to-send WhatsApp counter-offer in **English** or **Roman Urdu**.

---

## System Architecture & Level 3 Chained AI Pipeline

```text
+-----------------------------------------------------------------------------+
|  Client UI (Next.js App Router, Tailwind CSS, Recharts, Lucide Icons)       |
|  /  ·  /login  ·  /register  ·  /dashboard  ·  /analyze  ·  /watchlist      |
|  /watchlist/[id]  ·  /compare  ·  /settings                                 |
+--------------------------------------+--------------------------------------+
                                       | HTTP-only JWT Cookie (jose HS256)
                                       v
+-----------------------------------------------------------------------------+
|  Next.js Route Handlers (Zod Validation + Strict { userId } Scoping)        |
|  POST /api/audits/analyze  (Daily 20-audit/user quota check)                |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
  [Raw Listing Input]
   (category, title, askingPricePkr, userBudgetPkr, language, rawText)
          |
          +---> Call 1: Gemini Extraction (EXTRACTION_PROMPT)
          |       -> { itemModel, conditionSummary, detectedTraps[],
          |            ptaOrDocStatus, missingDetails[], sellerUrgencySignal }
          |       -> Validated with Zod (extractionOutputSchema, 1 retry)
          |
          +---> MongoDB Atlas Lookup
          |       -> Fetch last 5 ListingAudit records in same category for userId
          |
          +---> Call 2: Gemini Domain Audit (AUDIT_PROMPT_V2 + History + Lang)
                  -> { dealScore, riskLevel, verdict, fairPriceMinPkr,
                       fairPriceMaxPkr, budgetFitNote, flags[],
                       inspectionChecklist[5], whatsappCounterOffer }
                  -> Validated with Zod (auditOutputSchema, 1 retry)
                  -> Persisted to MongoDB (ListingAudit) -> Watchlist & Charts
```

---

## Core Features

- **Dashboard & Recharts Analytics (`/dashboard`)**: 4 KPI cards (Total Audited, High-Risk Traps Caught, Average Deal Score, Daily AI Quota Remaining), a grouped `BarChart` comparing Avg Asking Price vs. Fair Mid-Price (PKR) by category, a Donut `PieChart` for Low/Medium/High risk distribution, and recent audit links.
- **2-Column AI Listing Auditor (`/analyze`)**: 3 one-click sample preset chips (*iPhone 15 Pro JV Trap*, *Civic 2018 Token-Money Scam*, *MacBook Air M2 Clean Deal*), English / Roman Urdu output toggle, optional budget-fit analysis, and a multi-stage progress indicator.
- **Interactive Audit Report & Detail (`/watchlist/[id]`)**:
  - Deal Score (`0–100`), Verdict pill (`Great Deal`, `Fair Price`, `Overpriced`, `High Risk`), Risk badge, and visual Fair Price Range track.
  - Stage 1 Extracted Intelligence summary and severity-sorted Red Flags (`high`, `medium`, `low`).
  - Auto-persisting 5-point Physical Inspection Checklist (`PATCH /api/audits/[id]`).
  - 1-click Copy WhatsApp Counter-Offer, watchlist status tracking (`watching`, `messaged`, `inspected`, `bought`, `skipped`), personal notes, and thumbs-up/down AI feedback.
- **Searchable Watchlist (`/watchlist`)**: Paginated list with keyword search (`q`), category, risk level, and status filters plus delete support.
- **Side-by-Side Deal Comparison (`/compare`)**: Compare 2 or 3 saved audits side-by-side across score, risk, verdict, asking vs. fair PKR range, PTA/document status, and red flags—automatically highlighting the **Best Value Pick**.
- **User Settings (`/settings`)**: Update profile name, city, and default audit language (`en` / `ur-roman`).

---

## Prompt Engineering (V1 vs. V2)

All Gemini calls are isolated in [`lib/ai.js`](lib/ai.js) using `@google/genai` (`responseMimeType: "application/json"`, `gemini-3.5-flash-lite` default, zero deprecated sampling parameters, and automatic 1x retry on JSON/Zod validation errors). Prompt templates live in [`lib/prompts.js`](lib/prompts.js) and are benchmarked side-by-side by [`scripts/eval-prompts.mjs`](scripts/eval-prompts.mjs) across 4 Pakistani test scenarios:

| Dimension | `AUDIT_PROMPT_V1` (Baseline) | `AUDIT_PROMPT_V2` (Engineered) |
| --- | --- | --- |
| **Schema Compliance** | Enforced via `auditOutputSchema` | Enforced via `auditOutputSchema` |
| **Local Trap Detection** | Generic used-item warnings; may miss Pakistani market nuances | Targets `JV/R-Sim`, `CPID` IMEIs, FBR/PTA tax, boosted `100%` batteries, `MDM`, `shower/putty`, meter reversal, and `JazzCash/EasyPaisa` token scams |
| **Inspection Checklist** | Often broad/generic | 5 concrete item-specific checks (`3uTools`, `*#0*#`, `*8484#`, `profiles status`, Excise/CPLC biometric) |
| **Price Calibration** | Rough PKR estimate | Factors JV/non-PTA/CPID discounts + user's last 5 same-category audits |
| **Roman Urdu Output** | Literal translation | Natural Pakistani buyer WhatsApp counter-offer phrasing |

See [`docs/prompt-evaluation.md`](docs/prompt-evaluation.md) and run `npm run eval` (with `AI_API_KEY` set in `.env.local`) to generate live latency and trap-catch metrics.

---

## Security & Production Guardrails

- **Authentication:** `bcryptjs` (cost 10) password hashing and `jose` HS256 JWTs stored in `HttpOnly`, `SameSite=Lax` cookies (`secure` in production) via [`lib/auth.js`](lib/auth.js).
- **Strict Tenant Isolation:** Every `/api/audits*` and `/api/stats` endpoint enforces `getCurrentUser()` (`401` if unauthenticated) and filters all MongoDB queries by `{ userId: user.id }` (`404` on invalid IDs or cross-user access).
- **Input & Output Validation:** Strict Zod schemas in [`lib/validators.js`](lib/validators.js) validate all request payloads and both Gemini JSON stages; malformed regex input is escaped before search queries.
- **Rate Limiting & Safe Errors:** Hard cap of **20 AI audits per user per UTC day** (`429` when exceeded). API error responses never expose stack traces, Mongo internals, or environment secrets.
- **Cached Serverless DB:** [`lib/db.js`](lib/db.js) caches the Mongoose connection in `global._mongoose` for Vercel serverless functions.

---

## API Endpoints

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check returning `{ ok: true, timestamp }` |
| `POST` | `/api/auth/register` | Public | Creates user (`409` on duplicate email) & sets session cookie |
| `POST` | `/api/auth/login` | Public | Verifies credentials & sets session cookie |
| `POST` | `/api/auth/logout` | Public | Clears session cookie |
| `POST` | `/api/auth/demo` | Public | Idempotently seeds `demo@dealcheck.pk` + 6 audits & logs in |
| `GET` / `PATCH` | `/api/auth/me` | Required | Fetches profile or updates `name`, `city`, `preferredLanguage` |
| `POST` | `/api/audits/analyze` | Required | Runs 2-stage Gemini audit (20/day limit) & persists to Watchlist |
| `GET` | `/api/audits` | Required | Paginated, searchable (`q`), filterable (`category`, `riskLevel`, `status`) list |
| `GET` / `PATCH` / `DELETE` | `/api/audits/[id]` | Required | Single audit read, checklist/status/notes/feedback update, or delete |
| `GET` | `/api/stats` | Required | KPI totals, today's quota usage, category PKR averages, and risk breakdown |

---

## Local Setup & Scripts

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables:
- `MONGODB_URI`: MongoDB Atlas connection string
- `AUTH_SECRET`: Random 32+ character signing secret for JWT cookies
- `AI_API_KEY`: Google Gemini API key
- `AI_MODEL`: Defaults to `gemini-3.5-flash-lite`

### 3. Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Next.js development server |
| `npm run build` | Build production bundle (used by Vercel) |
| `npm run start` | Start production Next.js server |
| `npm run lint` | Run ESLint checks |
| `npm run seed` | Seed `demo@dealcheck.pk` and 6 sample audits via CLI (`scripts/seed.mjs`) |
| `npm run eval` | Run V1 vs. V2 prompt benchmark and update `docs/prompt-evaluation.md` |

### Vercel Deployment Notes

- Deploy directly on **Vercel Hobby** with `MONGODB_URI`, `AUTH_SECRET`, `AI_API_KEY`, and `AI_MODEL=gemini-3.5-flash-lite` configured in Project Environment Variables.
- No paid storage, camera APIs, or extra infrastructure are required.
