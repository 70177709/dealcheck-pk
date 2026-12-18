# DealCheck PK — AI Used-Market Listing & Scam Auditor

**Live Production App:** [https://dealcheck-pk.vercel.app/](https://dealcheck-pk.vercel.app/)

**1-Click Live Demo:** Click **Try Live Demo (1-Click)** on `/` (or **Continue with Instant Demo Account** on `/login`) to sign in immediately with a pre-seeded Pakistani used-market workspace (`demo@dealcheck.pk` / `DemoPass123!`, Lahore) containing 6 realistic audited listings across phones, cars, and laptops.

---

## Why DealCheck PK?

Generic global price estimators fail in Pakistan's used markets (OLX Pakistan, PakWheels, Facebook Marketplace, WhatsApp dealer groups) because listing traps are hidden inside local market slang and documentation loopholes:

- **Mobile & Electronics Traps:** `JV` / R-Sim carrier-locked iPhones sold near factory-unlocked prices, `CPID` / patched IMEI Android phones that risk Knox trips or banking app failures, steep unpaid FBR/PTA tax burdens, boosted `100%` battery health on older devices, and corporate `MDM` / iCloud bypass units.
- **Car & Bike Traps:** Repainted or accident-damaged panels disguised as *"minor shower for fresh look"*, putty work, odometer rollbacks on 6–8 year old sedans, open transfer letters, and missing smart cards / Excise files.
- **Social-Engineering & Token Scams:** Urgent travel or fake out-of-city officer stories demanding advance *"token money"* / *"bayana"* via JazzCash or Easypaisa before physical inspection.

DealCheck PK runs every ad—whether pasted text, uploaded screenshots/photos, or a spoken Urdu/English voice note—through a **3-stage multimodal & web-grounded Gemini AI pipeline** to extract hidden traps, compute True Landed Cost (PKR), generate 5 tailored physical checks, and coach you through live WhatsApp negotiations.

---

## System Architecture & 3-Stage Multimodal AI Pipeline

```text
+-----------------------------------------------------------------------------+
|  Client UI & PWA (Next.js App Router, Tailwind CSS, Recharts, Lucide)       |
|  /  ·  /login  ·  /register  ·  /dashboard  ·  /analyze  ·  /watchlist      |
|  /watchlist/[id]  ·  /compare  ·  /settings  ·  /share/[token] (Public)     |
+--------------------------------------+--------------------------------------+
                                       | HTTP-only JWT Cookie (jose HS256)
                                       v
+-----------------------------------------------------------------------------+
|  Next.js Route Handlers (Zod Validation + Strict { userId } Scoping)        |
|  POST /api/audits/analyze  (Daily 20-audit/user quota check)                |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
  [Multimodal Listing Input]
   (Text + up to 3 Canvas-Compressed Images + up to 30s Urdu/English Voice)
          |
          +---> Call 1: Gemini Multimodal Extraction (EXTRACTION_PROMPT)
          |       -> { extractedTitle, extractedAskingPricePkr, audioTranscript,
          |            itemModel, conditionSummary, detectedTraps[],
          |            visualFindings[], ptaOrDocStatus, missingDetails[],
          |            sellerUrgencySignal }
          |       -> Validated with Zod (extractionOutputSchema, 1 retry)
          |
          +---> Call 1.5: Live Market Grounding (Best-Effort, 12s Timeout)
          |       -> @google/genai with tools: [{ googleSearch: {} }]
          |       -> Current OLX/PakWheels PKR prices & PTA/Excise fees
          |       -> Extracts clickable citations (groundingChunks, max 4 URLs)
          |       -> Graceful fallback if unavailable (audits never fail)
          |
          +---> MongoDB Atlas Lookup
          |       -> Fetch last 5 ListingAudit records in same category for userId
          |
          +---> Call 2: Gemini Domain Audit (AUDIT_PROMPT_V2 + Grounding + History)
                  -> { dealScore, riskLevel, verdict, fairPriceMinPkr,
                       fairPriceMaxPkr, budgetFitNote, scoreBreakdown{},
                       landedCost{}, flags[], inspectionChecklist[5],
                       whatsappCounterOffer }
                  -> Validated with Zod (auditOutputSchema, 1 retry)
                  -> Persisted to MongoDB (ListingAudit) -> Watchlist & Share
```

---

## Core Features

- **Dashboard & Recharts Analytics (`/dashboard`)**: 4 KPI cards (Total Audited, High-Risk Traps Caught, Average Deal Score, Daily AI Quota Remaining), a grouped `BarChart` comparing Avg Asking Price vs. Fair Mid-Price (PKR) by category, a Donut `PieChart` for Low/Medium/High risk distribution, and recent audit links.
- **Multimodal AI Listing Auditor (`/analyze`)**:
  - **Vision Screenshot & Photo Auditor**: Drag-and-drop or upload up to 3 images (`JPG`, `PNG`, `WebP`)—client-side `<canvas>` resizing (`maxWidth: 1280px`, JPEG quality `0.75`) keeps payloads under 2MB for Vercel Hobby. Submit with screenshots alone if desired.
  - **Urdu / Roman Urdu / English Voice-Note Auditor**: Built-in `MediaRecorder` voice capture (capped at 30s, `< 1.5MB` base64) so buyers can speak a listing or seller pitch directly in Urdu or English.
  - **3-Stage Progress & Presets**: 3 one-click sample preset chips, English / Roman Urdu output toggle, optional budget-fit analysis, and a 3-step live progress indicator.
- **Interactive Audit Report & Verification Hub (`/watchlist/[id]`)**:
  - Deal Score (`0–100`), Verdict pill, 4-dimension **Score Breakdown** bars (*Price Fairness*, *Document/PTA Safety*, *Seller Trust*, *Condition Transparency*), and **Live Market Grounded** source pills.
  - **True Landed Cost Calculator (PKR)**: Itemizes hidden FBR/PTA tax (Passport vs. CNIC), Excise biometric transfer, battery/charger, or inspection buffers on top of the asking price.
  - **Official PK Verification Hub**: Category-aware links & guides for **PTA DIRBS** (`8484` SMS), **Apple Coverage**, **Punjab MTMIS**, **Sindh Excise**, **Islamabad Excise**, and laptop `powercfg /batteryreport` / `profiles status` diagnostics.
  - **Print / Save PDF Inspection Sheet**: Clean `@media print` layout via **Print Checklist**.
  - **Live WhatsApp Negotiation Coach**: Paste any seller reply (`POST /api/audits/[id]/negotiate`) to detect manipulation tactics, fact-check excuses (`safe` | `caution` | `scam_alert`), view walk-away triggers, and copy a tailored counter-reply.
  - **Auto-Saving Checklist & Tracking**: Persistent 5-point physical inspection checklist, watchlist status (`watching`, `messaged`, `inspected`, `bought`, `skipped`), personal notes, and AI feedback.
- **Shareable Public WhatsApp Audit Cards (`/share/[token]`)**:
  - Toggle public sharing (`POST /api/audits/[id]/share`) to generate a URL-safe token, copy the link, share directly via `wa.me`, or revoke access anytime.
  - Dynamic OpenGraph & Twitter Card `generateMetadata()` for rich WhatsApp link previews, while strictly stripping private fields (`userId`, `notes`, `negotiationHistory`, `feedback`).
- **Searchable Watchlist (`/watchlist`) & Side-by-Side Comparison (`/compare`)**: Paginated search/filtering and 2–3 listing comparison with automatic **Best Value Pick** highlighting.
- **Mobile PWA Support**: Installable via "Add to Home Screen" on Android/iOS using Next.js App Router [`app/manifest.js`](app/manifest.js) and [`public/icon.svg`](public/icon.svg).

---

## Prompt Engineering (V1 vs. V2)

All Gemini calls are isolated in [`lib/ai.js`](lib/ai.js) using `@google/genai` (default `gemini-3.5-flash-lite`, zero deprecated sampling parameters, and automatic 1x retry on JSON/Zod validation errors). Prompt templates live in [`lib/prompts.js`](lib/prompts.js) and are benchmarked side-by-side by [`scripts/eval-prompts.mjs`](scripts/eval-prompts.mjs) across 4 Pakistani test scenarios:

| Dimension | `AUDIT_PROMPT_V1` (Baseline) | `AUDIT_PROMPT_V2` (Engineered) |
| --- | --- | --- |
| **Schema Compliance** | Enforced via `auditOutputSchema` | Enforced via `auditOutputSchema` |
| **Local Trap Detection** | Generic used-item warnings; may miss Pakistani market nuances | Targets `JV/R-Sim`, `CPID` IMEIs, FBR/PTA tax, boosted `100%` batteries, `MDM`, `shower/putty`, meter reversal, and `JazzCash/EasyPaisa` token scams |
| **Inspection Checklist** | Often broad/generic | 5 concrete item-specific checks (`3uTools`, `*#0*#`, `*8484#`, `profiles status`, Excise/CPLC biometric) |
| **Price & Landed Cost** | Rough PKR estimate | Factors JV/non-PTA/CPID discounts + True Landed Cost + live Google Search grounding + user's last 5 same-category audits |
| **Roman Urdu Output** | Literal translation | Natural Pakistani buyer WhatsApp counter-offer phrasing |

See [`docs/prompt-evaluation.md`](docs/prompt-evaluation.md) and run `npm run eval` (with `AI_API_KEY` set in `.env.local`) to generate live latency and trap-catch metrics.

---

## Security & Production Guardrails

- **Authentication:** `bcryptjs` (cost 10) password hashing and `jose` HS256 JWTs stored in `HttpOnly`, `SameSite=Lax` cookies (`secure` in production) via [`lib/auth.js`](lib/auth.js).
- **Strict Tenant Isolation:** Every `/api/audits*` and `/api/stats` endpoint enforces `getCurrentUser()` (`401` if unauthenticated) and filters all MongoDB queries by `{ userId: user.id }` (`404` on invalid IDs or cross-user access).
- **Public Share Privacy:** `GET /api/share/[token]` and `/share/[token]` only serve audits where `isShared: true` and explicitly strip `userId`, `notes`, `negotiationHistory`, `feedback`, and any user contact info.
- **Media Payload & Storage Hygiene:** Raw base64 images and voice audio are validated for MIME/size caps in [`lib/validators.js`](lib/validators.js), processed in-memory for Gemini Call 1, and **never** stored as raw binaries in MongoDB.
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
| `POST` | `/api/auth/demo` | Public | Idempotently seeds `demo@dealcheck.pk` + 6 audits (with Phase 5/6 backfill) & logs in |
| `GET` / `PATCH` | `/api/auth/me` | Required | Fetches profile or updates `name`, `city`, `preferredLanguage` |
| `POST` | `/api/audits/analyze` | Required | Runs 3-stage multimodal grounded Gemini audit (20/day limit) & persists to Watchlist |
| `GET` | `/api/audits` | Required | Paginated, searchable (`q`), filterable (`category`, `riskLevel`, `status`) list |
| `GET` / `PATCH` / `DELETE` | `/api/audits/[id]` | Required | Single audit read, checklist/status/notes/feedback update, or delete |
| `POST` | `/api/audits/[id]/negotiate` | Required | Analyzes a seller WhatsApp reply via Live Negotiation Coach & appends turn |
| `POST` | `/api/audits/[id]/share` | Required | Enables/revokes public share token for `/share/[token]` |
| `GET` | `/api/share/[token]` | Public | Returns sanitized read-only public audit where `isShared: true` |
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
- No paid storage, external media buckets, or extra infrastructure are required.
