import mongoose from "mongoose";

const AuditFlagSchema = new mongoose.Schema(
  {
    severity: {
      type: String,
      enum: ["high", "medium", "low"],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    explanation: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const ScoreBreakdownSchema = new mongoose.Schema(
  {
    priceFairness: { type: Number, min: 0, max: 100 },
    documentSafety: { type: Number, min: 0, max: 100 },
    sellerTrust: { type: Number, min: 0, max: 100 },
    conditionTransparency: { type: Number, min: 0, max: 100 },
  },
  { _id: false }
);

const HiddenCostItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    minPkr: { type: Number, required: true, min: 0 },
    maxPkr: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const LandedCostSchema = new mongoose.Schema(
  {
    askingPricePkr: { type: Number, min: 0 },
    hiddenCosts: { type: [HiddenCostItemSchema], default: [] },
    trueLandedMinPkr: { type: Number, min: 0 },
    trueLandedMaxPkr: { type: Number, min: 0 },
    landedSummary: { type: String, trim: true },
  },
  { _id: false }
);

const NegotiationTurnSchema = new mongoose.Schema(
  {
    sellerMessage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    tacticDetected: {
      type: String,
      required: true,
      trim: true,
    },
    riskAlert: {
      type: String,
      enum: ["safe", "caution", "scam_alert"],
      required: true,
    },
    factCheck: {
      type: String,
      required: true,
      trim: true,
    },
    suggestedReply: {
      type: String,
      required: true,
      trim: true,
    },
    walkAwayAdvice: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const MarketSourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const AuditOutputSchema = new mongoose.Schema(
  {
    dealScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    riskLevel: {
      type: String,
      enum: ["low", "medium", "high"],
      required: true,
    },
    verdict: {
      type: String,
      enum: ["Great Deal", "Fair Price", "Overpriced", "High Risk"],
      required: true,
      trim: true,
    },
    fairPriceMinPkr: {
      type: Number,
      required: true,
      min: 0,
    },
    fairPriceMaxPkr: {
      type: Number,
      required: true,
      min: 0,
    },
    budgetFitNote: {
      type: String,
      required: true,
      trim: true,
    },
    scoreBreakdown: {
      type: ScoreBreakdownSchema,
      default: undefined,
    },
    landedCost: {
      type: LandedCostSchema,
      default: undefined,
    },
    flags: {
      type: [AuditFlagSchema],
      default: [],
    },
    inspectionChecklist: {
      type: [String],
      default: [],
    },
    whatsappCounterOffer: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false, strict: false }
);

const ListingAuditSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  category: {
    type: String,
    enum: ["phone", "car", "laptop", "bike", "other"],
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 160,
  },
  askingPricePkr: {
    type: Number,
    required: true,
    min: 0,
  },
  userBudgetPkr: {
    type: Number,
    default: null,
    min: 0,
  },
  language: {
    type: String,
    enum: ["en", "ur-roman"],
    default: "en",
  },
  rawText: {
    type: String,
    default: "",
    maxlength: 6000,
  },
  imageCount: {
    type: Number,
    default: 0,
    min: 0,
    max: 3,
  },
  hasAudio: {
    type: Boolean,
    default: false,
  },
  audioTranscript: {
    type: String,
    default: "",
    maxlength: 2000,
  },
  extraction: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  audit: {
    type: AuditOutputSchema,
    required: true,
  },
  marketGrounded: {
    type: Boolean,
    default: false,
  },
  marketGroundingNote: {
    type: String,
    default: "",
    maxlength: 2000,
  },
  marketSources: {
    type: [MarketSourceSchema],
    default: [],
  },
  shareToken: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
  },
  isShared: {
    type: Boolean,
    default: false,
  },
  negotiationHistory: {
    type: [NegotiationTurnSchema],
    default: [],
  },
  status: {
    type: String,
    enum: ["watching", "messaged", "inspected", "bought", "skipped"],
    default: "watching",
  },
  notes: {
    type: String,
    default: "",
    maxlength: 2000,
  },
  checklistProgress: {
    type: [Boolean],
    default: [],
  },
  feedback: {
    type: String,
    enum: ["up", "down", null],
    default: null,
  },
  modelVersion: {
    type: String,
    required: true,
    trim: true,
  },
  promptVersion: {
    type: String,
    required: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

ListingAuditSchema.index({ userId: 1, createdAt: -1 });
ListingAuditSchema.index({ userId: 1, category: 1 });

export default mongoose.models.ListingAudit ||
  mongoose.model("ListingAudit", ListingAuditSchema);
