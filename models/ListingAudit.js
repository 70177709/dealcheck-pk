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
    required: true,
    minlength: 15,
    maxlength: 6000,
  },
  extraction: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  audit: {
    type: AuditOutputSchema,
    required: true,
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
