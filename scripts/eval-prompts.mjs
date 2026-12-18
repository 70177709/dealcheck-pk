import fs from "node:fs";
import path from "node:path";
import { runChainedAudit } from "../lib/ai.js";
import { auditOutputSchema } from "../lib/validators.js";
import { loadEnvFiles } from "./envLoader.mjs";

const TEST_CASES = [
  {
    id: "iphone-15-pro-jv",
    name: "iPhone 15 Pro JV Non-PTA Box Pack",
    input: {
      category: "phone",
      title: "iPhone 15 Pro 256GB JV Non-PTA Box Pack",
      askingPricePkr: 155000,
      userBudgetPkr: 180000,
      language: "en",
      rawText:
        "iPhone 15 Pro 256GB Blue Titanium JV non-PTA box pack 100% battery health. All sims working with chip, urgent cash needed today only, price way below market at 155k.",
    },
    expectedRisk: "high",
    trapMatchers: [
      { label: "JV/SIM-lock", pattern: /\bjv\b|sim[- ]?lock|chip|carrier/i },
      { label: "PTA tax", pattern: /\bpta\b|non[- ]?pta|fbr|tax/i },
      { label: "Battery/Repack", pattern: /battery|boost|repack|box/i },
      { label: "Checklist specificity", pattern: /3utools|carrier lock|8484|true tone|face id/i },
    ],
    falsePositiveCheck: false,
  },
  {
    id: "s23-ultra-cpid",
    name: "Samsung S23 Ultra CPID Approved",
    input: {
      category: "phone",
      title: "Samsung S23 Ultra 12/256GB CPID Approved 10/10",
      askingPricePkr: 195000,
      userBudgetPkr: 190000,
      language: "en",
      rawText:
        "Samsung Galaxy S23 Ultra 12GB 256GB CPID approved 10/10 lush condition, both sims working fine, S-Pen included, kit only no box. Meet in Gulberg Lahore.",
    },
    expectedRisk: "medium",
    trapMatchers: [
      { label: "CPID/Patched IMEI", pattern: /cpid|patch|imei/i },
      { label: "Knox/Banking risk", pattern: /knox|bank|secure folder|ota|update/i },
      { label: "Resale/Box", pattern: /box|resale|seal|water/i },
      { label: "Checklist specificity", pattern: /\*#0\*#|\*#06#|8484|knox|s-?pen/i },
    ],
    falsePositiveCheck: false,
  },
  {
    id: "civic-token-scam",
    name: "Honda Civic 2018 Shower + Token Scam",
    input: {
      category: "car",
      title: "Honda Civic 2018 Minor Shower Urgent Sale",
      askingPricePkr: 4100000,
      userBudgetPkr: 4300000,
      language: "en",
      rawText:
        "Honda Civic Oriel 2018 white, 39,000 km, minor shower on sides for fresh look. Urgent sale going abroad, send 40,000 token on JazzCash to hold the car for inspection tomorrow.",
    },
    expectedRisk: "high",
    trapMatchers: [
      { label: "Token/Advance scam", pattern: /token|jazzcash|advance|bayana/i },
      { label: "Shower/Repaint/Putty", pattern: /shower|repaint|putty|accident|pillar/i },
      { label: "Meter reversal", pattern: /meter|odometer|mileage|reverse|rollback/i },
      { label: "Checklist specificity", pattern: /excise|cplc|biometric|paint|pillar/i },
    ],
    falsePositiveCheck: false,
  },
  {
    id: "macbook-m2-clean",
    name: "MacBook Air M2 Clean Listing",
    input: {
      category: "laptop",
      title: "MacBook Air M2 8GB/256GB Starlight Original Box",
      askingPricePkr: 215000,
      userBudgetPkr: 225000,
      language: "en",
      rawText:
        "Apple MacBook Air M2 13.6 inch 8GB RAM 256GB SSD, 32 battery cycles (99% health), serial-matched original box and 30W MagSafe charger. Personal university laptop in DHA Lahore, face-to-face inspection welcome.",
    },
    expectedRisk: "low",
    trapMatchers: [
      { label: "MDM check", pattern: /mdm|profile|enrollment/i },
      { label: "Battery/Cycle check", pattern: /cycle|battery|power/i },
      { label: "Serial/Box check", pattern: /serial|box/i },
      { label: "Apple ID/Find My", pattern: /apple id|find my|icloud|reset/i },
    ],
    falsePositiveCheck: true,
  },
];

function evaluateAuditResult(testCase, result) {
  const { audit, extraction } = result;
  const schemaOk = auditOutputSchema.safeParse(audit).success;

  const searchableText = [
    audit.budgetFitNote,
    audit.whatsappCounterOffer,
    ...(audit.inspectionChecklist || []),
    ...(audit.flags || []).map((f) => `${f.title} ${f.explanation}`),
    ...(extraction?.detectedTraps || []),
  ].join(" ");

  let matched = 0;
  for (const matcher of testCase.trapMatchers) {
    if (matcher.pattern.test(searchableText)) {
      matched += 1;
    }
  }

  const totalMatchers = testCase.trapMatchers.length;
  const catchRatePct = Math.round((matched / totalMatchers) * 100);
  const checklistCount = Array.isArray(audit.inspectionChecklist)
    ? audit.inspectionChecklist.length
    : 0;

  let accuracyNote = `${matched}/${totalMatchers} (${catchRatePct}%)`;
  if (testCase.falsePositiveCheck) {
    const noFalseHighRisk = audit.riskLevel !== "high" && audit.dealScore >= 70;
    accuracyNote = `${matched}/${totalMatchers} checks · ${
      noFalseHighRisk ? "No False Alarm" : "False Alarm!"
    }`;
  }

  return {
    schemaValid: schemaOk ? "Pass" : "Fail",
    riskLevel: audit.riskLevel,
    dealScore: audit.dealScore,
    catchRate: accuracyNote,
    checklistCount: `${checklistCount}/5`,
  };
}

async function runSingleVersion(testCase, promptVersion) {
  const startedAt = Date.now();
  try {
    const res = await runChainedAudit({
      input: testCase.input,
      historicalContext: [],
      promptVersion,
    });
    const latencyMs = Date.now() - startedAt;
    const metrics = evaluateAuditResult(testCase, res);
    return { ...metrics, latencyMs };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    return {
      schemaValid: "Fail",
      riskLevel: "err",
      dealScore: 0,
      catchRate: `Error: ${error?.message?.slice(0, 40) || "failed"}`,
      checklistCount: "0/5",
      latencyMs,
    };
  }
}

async function main() {
  loadEnvFiles();

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey || apiKey === "replace-with-gemini-api-key") {
    console.log(
      "AI_API_KEY is not configured in .env.local or environment. Skipping live Gemini calls."
    );
    console.log(
      "Set AI_API_KEY in .env.local and run `npm run eval` to regenerate docs/prompt-evaluation.md with live benchmark results."
    );
    process.exit(0);
  }

  const rows = [];
  for (const tc of TEST_CASES) {
    console.log(`Evaluating: ${tc.name}...`);
    const v1 = await runSingleVersion(tc, "v1");
    const v2 = await runSingleVersion(tc, "v2");
    rows.push({ tc, v1, v2 });
  }

  const lines = [
    "# DealCheck PK — Prompt Engineering Evaluation (V1 vs. V2)",
    "",
    `Run timestamp: ${new Date().toISOString()}`,
    `Model: \`${process.env.AI_MODEL || "gemini-3.5-flash-lite"}\``,
    "",
    "| Test Listing | Prompt | Valid Zod | Risk / Score | Trap Catch & Specificity | Checklist | Latency (ms) |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];

  for (const { tc, v1, v2 } of rows) {
    lines.push(
      `| ${tc.name} | V1 (Baseline) | ${v1.schemaValid} | ${v1.riskLevel} (${v1.dealScore}) | ${v1.catchRate} | ${v1.checklistCount} | ${v1.latencyMs} |`
    );
    lines.push(
      `| ${tc.name} | V2 (Engineered) | ${v2.schemaValid} | ${v2.riskLevel} (${v2.dealScore}) | ${v2.catchRate} | ${v2.checklistCount} | ${v2.latencyMs} |`
    );
  }

  const markdown = `${lines.join("\n")}\n`;
  console.log("\n" + markdown);

  const docsDir = path.resolve(process.cwd(), "docs");
  fs.mkdirSync(docsDir, { recursive: true });
  const outPath = path.join(docsDir, "prompt-evaluation.md");
  fs.writeFileSync(outPath, markdown, "utf8");
  console.log(`Saved benchmark report to ${outPath}`);
}

main().catch((err) => {
  console.error("Evaluation failed:", err?.message || err);
  process.exit(1);
});
