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
const GROUNDING_TIMEOUT_MS = 12_000;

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
  mediaParts = [],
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
      mediaParts.length > 0 ? [{ text: promptText }, ...mediaParts] : promptText;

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

function extractGroundingSources(response) {
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const seen = new Set();
  const sources = [];

  for (const chunk of chunks) {
    const rawUrl = chunk?.web?.uri;
    if (typeof rawUrl !== "string") continue;

    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
      const normalizedUrl = parsed.toString();
      if (seen.has(normalizedUrl)) continue;
      seen.add(normalizedUrl);

      const title =
        typeof chunk?.web?.title === "string" && chunk.web.title.trim()
          ? chunk.web.title.trim().slice(0, 100)
          : parsed.hostname;

      sources.push({ title, url: normalizedUrl });
      if (sources.length >= 4) break;
    } catch {
      // Ignore malformed URLs
    }
  }

  return sources;
}

async function runMarketGrounding({ ai, model, category, itemModel, ptaOrDocStatus }) {
  const fallback = {
    marketGrounded: false,
    marketGroundingNote: "",
    marketSources: [],
  };

  if (!itemModel) return fallback;

  const groundingPrompt = [
    `Look up current Pakistan used-market asking prices in PKR (OLX Pakistan, PakWheels, or local Pakistani market rates) and applicable PTA tax or Excise transfer fee benchmarks for:`,
    `- Category: ${category}`,
    `- Item/Model: ${itemModel}`,
    `- PTA / Document Status: ${ptaOrDocStatus || "Not mentioned"}`,
    "",
    "Provide a concise 3-4 sentence summary with realistic current PKR price ranges and any relevant PTA tax or Excise transfer cost notes.",
  ].join("\n");

  let timeoutId;
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("Grounding timeout")), GROUNDING_TIMEOUT_MS);
    });

    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: groundingPrompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      }),
      timeoutPromise,
    ]);

    const summary = typeof response?.text === "string" ? response.text.trim() : "";
    const marketSources = extractGroundingSources(response);

    if (!summary && marketSources.length === 0) {
      return fallback;
    }

    return {
      marketGrounded: true,
      marketGroundingNote: summary.slice(0, 1800),
      marketSources,
    };
  } catch {
    return fallback;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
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
  const mediaParts = images.map((img) => ({
    inlineData: {
      mimeType: img.mimeType,
      data: img.data,
    },
  }));

  const hasAudio = Boolean(input.audio?.data && input.audio?.mimeType);
  if (hasAudio) {
    mediaParts.push({
      inlineData: {
        mimeType: input.audio.mimeType,
        data: input.audio.data,
      },
    });
  }

  // Step 1: Multimodal Structured Extraction (Text + Vision + Voice Note)
  const extractionPrompt = [
    `Category: ${input.category}`,
    `User-Provided Title: ${input.title || "Not provided — extract from attached media"}`,
    `User-Provided Asking Price (PKR): ${input.askingPricePkr != null ? input.askingPricePkr : "Not provided — extract from attached media if mentioned/visible"}`,
    `Attached Screenshots/Photos: ${images.length}`,
    `Attached Voice Note Audio: ${hasAudio ? "Yes (transcribe & summarize in audioTranscript)" : "No"}`,
    `Output Language Hint: ${input.language || "en"}`,
    "",
    "User-Provided Listing Text:",
    input.rawText ||
      "(No text pasted — analyze the attached screenshots/photos and/or voice note carefully.)",
  ].join("\n");

  const extraction = await callStructuredJson({
    ai,
    model,
    systemInstruction: EXTRACTION_PROMPT,
    userPrompt: extractionPrompt,
    mediaParts,
    schema: extractionOutputSchema,
    stageLabel: "extraction",
  });

  // Step 1.5: Best-Effort Live Google Search Market Grounding (12s timeout, graceful fallback)
  const grounding =
    resolvedPromptVersion === "v2"
      ? await runMarketGrounding({
          ai,
          model,
          category: input.category,
          itemModel: extraction.itemModel,
          ptaOrDocStatus: extraction.ptaOrDocStatus,
        })
      : { marketGrounded: false, marketGroundingNote: "", marketSources: [] };

  const resolvedTitle = (
    input.title?.trim() ||
    extraction.extractedTitle?.trim() ||
    extraction.itemModel ||
    "Multimodal Listing Audit"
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
      hasAudio ? "[Extracted from voice note]" : "[Extracted from uploaded screenshots/photos]",
      extraction.audioTranscript,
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
    `Asking Price (PKR): ${resolvedAskingPricePkr > 0 ? resolvedAskingPricePkr : "Not specified"}`,
    `User Budget (PKR): ${input.userBudgetPkr != null ? input.userBudgetPkr : "Not specified"}`,
    "",
    "Step 1 Extracted Facts, Vision & Voice Summary (JSON):",
    JSON.stringify(extraction, null, 2),
    "",
    "Live Market Grounding Context (Google Search):",
    grounding.marketGrounded && grounding.marketGroundingNote
      ? grounding.marketGroundingNote
      : "Live web grounding unavailable for this call — use calibrated Pakistani market knowledge.",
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
    hasAudio,
    audioTranscript: extraction.audioTranscript || "",
    marketGrounded: grounding.marketGrounded,
    marketGroundingNote: grounding.marketGroundingNote,
    marketSources: grounding.marketSources,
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
