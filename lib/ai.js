import { GoogleGenAI } from "@google/genai";
import {
  AUDIT_PROMPT_V1,
  AUDIT_PROMPT_V2,
  EXTRACTION_PROMPT,
} from "@/lib/prompts";
import {
  auditOutputSchema,
  extractionOutputSchema,
} from "@/lib/validators";

export const DEFAULT_AI_MODEL = "gemini-3.5-flash-lite";

export function getAiModel() {
  return process.env.AI_MODEL || DEFAULT_AI_MODEL;
}

function getAiClient() {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new Error("AI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

function stripMarkdownJsonFences(text) {
  if (!text) return "";
  let cleaned = String(text).trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "");
    cleaned = cleaned.replace(/\s*```$/, "");
  }
  return cleaned.trim();
}

function parseJsonSafe(rawText) {
  const cleaned = stripMarkdownJsonFences(rawText);
  if (!cleaned) {
    return { ok: false, error: "Empty AI response." };
  }
  try {
    const data = JSON.parse(cleaned);
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Invalid JSON returned by AI." };
  }
}

async function callStructuredJson({
  ai,
  model,
  systemInstruction,
  userPrompt,
  schema,
  stageLabel,
}) {
  let lastError = `Failed to produce valid ${stageLabel} output.`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const promptForAttempt =
      attempt === 0
        ? userPrompt
        : `${userPrompt}\n\nIMPORTANT: Your previous output could not be parsed or validated (${lastError}). Respond ONLY with a single valid JSON object strictly matching the required schema and exact field types.`;

    const response = await ai.models.generateContent({
      model,
      contents: promptForAttempt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      },
    });

    const parsedJson = parseJsonSafe(response?.text);
    if (!parsedJson.ok) {
      lastError = parsedJson.error;
      continue;
    }

    const validated = schema.safeParse(parsedJson.data);
    if (validated.success) {
      return validated.data;
    }

    lastError = validated.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
  }

  throw new Error(`AI ${stageLabel} failed validation: ${lastError}`);
}

function formatHistoricalContext(historicalContext) {
  if (!Array.isArray(historicalContext) || historicalContext.length === 0) {
    return "No prior audits in this category for this user.";
  }

  return historicalContext
    .slice(0, 5)
    .map((item, idx) => {
      const modelName = item?.extraction?.itemModel || item?.title || "Unknown";
      const minPkr = item?.audit?.fairPriceMinPkr ?? "N/A";
      const maxPkr = item?.audit?.fairPriceMaxPkr ?? "N/A";
      const score = item?.audit?.dealScore ?? "N/A";
      const risk = item?.audit?.riskLevel ?? "N/A";
      return `${idx + 1}. "${item.title}" (${modelName}) | Asking: PKR ${item.askingPricePkr} | Fair Range: PKR ${minPkr}-${maxPkr} | Score: ${score} | Risk: ${risk}`;
    })
    .join("\n");
}

export async function runChainedAudit({
  input,
  historicalContext = [],
  promptVersion = "v2",
}) {
  const model = getAiModel();
  const ai = getAiClient();
  const resolvedPromptVersion = promptVersion === "v1" ? "v1" : "v2";

  // Step 1: Structured Extraction
  const extractionPrompt = [
    `Category: ${input.category}`,
    `Listing Title: ${input.title}`,
    `Asking Price (PKR): ${input.askingPricePkr}`,
    `Output Language Hint: ${input.language || "en"}`,
    "",
    "Raw Listing Text:",
    input.rawText,
  ].join("\n");

  const extraction = await callStructuredJson({
    ai,
    model,
    systemInstruction: EXTRACTION_PROMPT,
    userPrompt: extractionPrompt,
    schema: extractionOutputSchema,
    stageLabel: "extraction",
  });

  // Step 2: Contextual Scam & Price Audit
  const auditSystemPrompt =
    resolvedPromptVersion === "v1" ? AUDIT_PROMPT_V1 : AUDIT_PROMPT_V2;

  const auditPrompt = [
    `Output Language: ${input.language || "en"}`,
    `Category: ${input.category}`,
    `Listing Title: ${input.title}`,
    `Asking Price (PKR): ${input.askingPricePkr}`,
    `User Budget (PKR): ${input.userBudgetPkr != null ? input.userBudgetPkr : "Not specified"}`,
    "",
    "Step 1 Extracted Facts (JSON):",
    JSON.stringify(extraction, null, 2),
    "",
    "User's Recent Same-Category Audit History:",
    formatHistoricalContext(historicalContext),
    "",
    "Raw Listing Text (for direct verification):",
    input.rawText,
  ].join("\n");

  const audit = await callStructuredJson({
    ai,
    model,
    systemInstruction: auditSystemPrompt,
    userPrompt: auditPrompt,
    schema: auditOutputSchema,
    stageLabel: "audit",
  });

  return {
    extraction,
    audit,
    modelVersion: model,
    promptVersion: resolvedPromptVersion,
  };
}
