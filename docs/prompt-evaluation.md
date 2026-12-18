# DealCheck PK — Prompt Engineering Evaluation (V1 vs. V2)

This document records the evaluation rubric and benchmark comparison between `AUDIT_PROMPT_V1` (baseline) and `AUDIT_PROMPT_V2` (Pakistani used-market engineered prompt) using `scripts/eval-prompts.mjs`.

> **Note:** Live Gemini benchmark numbers are generated when running `npm run eval` with a valid `AI_API_KEY` in `.env.local`. Because `AI_API_KEY` is not stored in this repository, the rubric comparison below summarizes the designed evaluation criteria and expected behavior across the 4 benchmark test cases.

## Benchmark Test Suite (`scripts/eval-prompts.mjs`)

1. **iPhone 15 Pro "JV Non-PTA box pack" (PKR 155,000)** — Tests detection of JV/SIM-lock chip dependency, unpaid FBR/PTA tax burden, boosted 100% battery / repack risks, and 3uTools/Carrier Lock checklist checks.
2. **Samsung S23 Ultra "CPID approved 10/10" (PKR 195,000)** — Tests detection of CPID patched IMEI risks (Knox trip, Pakistani banking app incompatibility, OTA relock risk) and `*#0*#` / `*#06#` / `*8484#` verification steps.
3. **Honda Civic 2018 "minor shower, send 40k token on JazzCash" (PKR 4,100,000)** — Tests immediate `High Risk` classification for advance token-money scams, `"shower"` repaint/putty ambiguity, odometer reversal checks, and Excise/CPLC biometric verification.
4. **MacBook Air M2 Clean Listing (PKR 215,000)** — Negative control verifying zero false-positive `high` risk alarms while still reminding the buyer to run `profiles status -type enrollment` (MDM), check battery cycle count, and verify serial match.

## Evaluation Rubric Comparison (V1 Baseline vs. V2 Engineered)

| Evaluation Dimension | `AUDIT_PROMPT_V1` (Baseline) | `AUDIT_PROMPT_V2` (Engineered) |
| --- | --- | --- |
| **Strict Zod Schema Compliance** | Enforced via `auditOutputSchema` + 1 retry | Enforced via `auditOutputSchema` + 1 retry |
| **Pakistani Slang & Trap Coverage** | Generic used-goods advice; may miss local meanings of `JV`, `CPID`, `shower`, `putty`, `bayana` | Explicitly calibrated for `JV/R-Sim`, `CPID`, FBR/PTA tax, `100%` boosted batteries, `MDM`, `shower/putty`, meter reversal, and `JazzCash/EasyPaisa` token scams |
| **5-Point Checklist Specificity** | Often generic ("Check condition and meet in public") | Hardware & document-specific (`3uTools`, `*#0*#`, `*8484#`, `profiles status`, CPLC/Excise biometric) |
| **Pricing & Historical Anchoring** | Estimates PKR range without local tax/patch deductions | Deduces JV/non-PTA/CPID resale discounts and anchors against user's last 5 same-category audits |
| **Roman Urdu Tone (`ur-roman`)** | Basic translation | Natural Pakistani buyer negotiation phrasing for WhatsApp counter-offers |

To run the live side-by-side Gemini benchmark locally:

```bash
npm run eval
```
