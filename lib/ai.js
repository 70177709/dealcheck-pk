import { GoogleGenAI } from "@google/genai";
import {
  AUDIT_PROMPT_V1,
  AUDIT_PROMPT_V2,
  EXTRACTION_PROMPT,
  NEGOTIATION_COACH_PROMPT,
} from "./prompts.js";
import {
  auditOutputSchema,
  extractionOutputSchema,
  negotiateOutputSchema,
} from "./validators.js";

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
  imageParts = [],
  schema,
  stageLabel,
}) {
  let lastError = `Failed to produce valid ${stageLabel} output.`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const promptText =
      attempt === 0
        ? userPrompt
        : `${userPrompt}\n\nIMPORTANT: Your previous output could not be parsed or validated (${lastError}). Respond ONLY with a single valid JSON object strictly matching the required schema and exact field types.`;

    const contents =
      imageParts.length > 0 ? [{ text: promptText }, ...imageParts] : promptText;

    const response = await ai.models.generateContent({
      model,
      contents,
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

  const images = Array.isArray(input.images) ? input.images : [];
  const imageParts = images.map((img) => ({
    inlineData: {
      mimeType: img.mimeType,
      data: img.data,
    },
  }));

  // Step 1: Multimodal Structured Extraction
  const extractionPrompt = [
    `Category: ${input.category}`,
    `User-Provided Title: ${input.title || "Not provided — extract from attached images"}`,
    `User-Provided Asking Price (PKR): ${input.askingPricePkr != null ? input.askingPricePkr : "Not provided — extract from attached images if visible"}`,
    `Attached Screenshots/Photos: ${images.length}`,
    `Output Language Hint: ${input.language || "en"}`,
    "",
    "User-Provided Listing Text:",
    input.rawText || "(No text pasted — analyze the attached screenshots/photos carefully.)",
  ].join("\n");

  const extraction = await callStructuredJson({
    ai,
    model,
    systemInstruction: EXTRACTION_PROMPT,
    userPrompt: extractionPrompt,
    imageParts,
    schema: extractionOutputSchema,
    stageLabel: "extraction",
  });

  const resolvedTitle = (
    input.title?.trim() ||
    extraction.extractedTitle?.trim() ||
    extraction.itemModel ||
    "Screenshot Listing Audit"
  ).slice(0, 160);

  const resolvedAskingPricePkr =
    input.askingPricePkr !== null && input.askingPricePkr !== undefined
      ? Number(input.askingPricePkr)
      : extraction.extractedAskingPricePkr !== null &&
          extraction.extractedAskingPricePkr !== undefined
        ? Number(extraction.extractedAskingPricePkr)
        : 0;

  const resolvedRawText = (
    input.rawText?.trim() ||
    [
      "[Extracted from uploaded screenshots/photos]",
      extraction.conditionSummary,
      ...(extraction.visualFindings || []),
    ]
      .filter(Boolean)
      .join(" | ")
  ).slice(0, 6000);

  // Step 2: Contextual Scam, Landed Cost & Price Audit
  const auditSystemPrompt =
    resolvedPromptVersion === "v1" ? AUDIT_PROMPT_V1 : AUDIT_PROMPT_V2;

  const auditPrompt = [
    `Output Language: ${input.language || "en"}`,
    `Category: ${input.category}`,
    `Listing Title: ${resolvedTitle}`,
    `Asking Price (PKR): ${resolvedAskingPricePkr > 0 ? resolvedAskingPricePkr : "Not specified in screenshot"}`,
    `User Budget (PKR): ${input.userBudgetPkr != null ? input.userBudgetPkr : "Not specified"}`,
    "",
    "Step 1 Extracted Facts & Vision Findings (JSON):",
    JSON.stringify(extraction, null, 2),
    "",
    "User's Recent Same-Category Audit History:",
    formatHistoricalContext(historicalContext),
    "",
    "Listing Description / Extracted Summary:",
    resolvedRawText,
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
    resolvedTitle,
    resolvedAskingPricePkr,
    resolvedRawText,
    imageCount: images.length,
    extraction,
    audit,
    modelVersion: model,
    promptVersion: resolvedPromptVersion,
  };
}

export async function runNegotiationCoach({
  auditRecord,
  sellerMessage,
  language = "en",
}) {
  const model = getAiModel();
  const ai = getAiClient();

  const priorTurns = Array.isArray(auditRecord.negotiationHistory)
    ? auditRecord.negotiationHistory
        .slice(-3)
        .map(
          (t, i) =>
            `${i + 1}. Seller: "${t.sellerMessage}" -> Alert: ${t.riskAlert} (${t.tacticDetected})`
        )
        .join("\n")
    : "None";

  const coachPrompt = [
    `Output Language for suggestedReply, factCheck, walkAwayAdvice: ${language}`,
    `Listing Title: ${auditRecord.title}`,
    `Category: ${auditRecord.category}`,
    `Asking Price (PKR): ${auditRecord.askingPricePkr}`,
    `Fair Market Range (PKR): ${auditRecord.audit?.fairPriceMinPkr ?? 0} - ${auditRecord.audit?.fairPriceMaxPkr ?? 0}`,
    `Current Deal Score / Risk: ${auditRecord.audit?.dealScore ?? "N/A"}/100 (${auditRecord.audit?.riskLevel ?? "unknown"})`,
    `PTA / Document Status: ${auditRecord.extraction?.ptaOrDocStatus || "Not mentioned"}`,
    `Existing Flags: ${(auditRecord.audit?.flags || []).map((f) => `${f.severity}: ${f.title}`).join("; ") || "None"}`,
    "",
    "Recent Negotiation Turns:",
    priorTurns || "None",
    "",
    "New Seller Reply to Analyze:",
    sellerMessage,
  ].join("\n");

  return callStructuredJson({
    ai,
    model,
    systemInstruction: NEGOTIATION_COACH_PROMPT,
    userPrompt: coachPrompt,
    schema: negotiateOutputSchema,
    stageLabel: "negotiation coach",
  });
}
