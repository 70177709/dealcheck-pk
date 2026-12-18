import mongoose from "mongoose";

export const DAILY_AUDIT_LIMIT = 20;

export function getStartOfTodayUtc() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
  );
}

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function serializeListingAudit(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    category: doc.category,
    title: doc.title,
    askingPricePkr: doc.askingPricePkr,
    userBudgetPkr: doc.userBudgetPkr ?? null,
    language: doc.language,
    rawText: doc.rawText ?? "",
    imageCount: doc.imageCount ?? 0,
    hasAudio: Boolean(doc.hasAudio),
    audioTranscript: doc.audioTranscript ?? "",
    extraction: doc.extraction,
    audit: doc.audit,
    marketGrounded: Boolean(doc.marketGrounded),
    marketGroundingNote: doc.marketGroundingNote ?? "",
    marketSources: Array.isArray(doc.marketSources) ? doc.marketSources : [],
    shareToken: doc.shareToken ?? null,
    isShared: Boolean(doc.isShared),
    negotiationHistory: Array.isArray(doc.negotiationHistory)
      ? doc.negotiationHistory
      : [],
    status: doc.status,
    notes: doc.notes ?? "",
    checklistProgress: Array.isArray(doc.checklistProgress)
      ? doc.checklistProgress
      : [],
    feedback: doc.feedback ?? null,
    modelVersion: doc.modelVersion,
    promptVersion: doc.promptVersion,
    createdAt: doc.createdAt,
  };
}

export function serializePublicSharedAudit(doc) {
  if (!doc) return null;
  return {
    category: doc.category,
    title: doc.title,
    askingPricePkr: doc.askingPricePkr,
    userBudgetPkr: doc.userBudgetPkr ?? null,
    language: doc.language,
    imageCount: doc.imageCount ?? 0,
    hasAudio: Boolean(doc.hasAudio),
    audioTranscript: doc.audioTranscript ?? "",
    extraction: doc.extraction,
    audit: doc.audit,
    marketGrounded: Boolean(doc.marketGrounded),
    marketGroundingNote: doc.marketGroundingNote ?? "",
    marketSources: Array.isArray(doc.marketSources) ? doc.marketSources : [],
    modelVersion: doc.modelVersion,
    promptVersion: doc.promptVersion,
    createdAt: doc.createdAt,
  };
}
