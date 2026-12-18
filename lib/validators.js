import { z } from "zod";

export const CATEGORY_VALUES = ["phone", "car", "laptop", "bike", "other"];
export const LANGUAGE_VALUES = ["en", "ur-roman"];
export const LISTING_STATUS_VALUES = [
  "watching",
  "messaged",
  "inspected",
  "bought",
  "skipped",
];
export const FEEDBACK_VALUES = ["up", "down"];

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name cannot exceed 80 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(254, "Email cannot exceed 254 characters."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters."),
  city: z
    .string()
    .trim()
    .max(80, "City cannot exceed 80 characters.")
    .optional()
    .default(""),
  preferredLanguage: z.enum(LANGUAGE_VALUES).optional().default("en"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(254),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password cannot exceed 128 characters."),
});

export const profileUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters.")
      .optional(),
    city: z
      .string()
      .trim()
      .max(80, "City cannot exceed 80 characters.")
      .optional(),
    preferredLanguage: z.enum(LANGUAGE_VALUES).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.city !== undefined ||
      data.preferredLanguage !== undefined,
    { message: "At least one profile field must be provided." }
  );

export const watchlistUpdateSchema = z
  .object({
    status: z.enum(LISTING_STATUS_VALUES).optional(),
    notes: z
      .string()
      .trim()
      .max(2000, "Notes cannot exceed 2000 characters.")
      .optional(),
    checklistProgress: z.array(z.boolean()).max(30).optional(),
    feedback: z.enum(FEEDBACK_VALUES).nullable().optional(),
  })
  .refine(
    (data) =>
      data.status !== undefined ||
      data.notes !== undefined ||
      data.checklistProgress !== undefined ||
      data.feedback !== undefined,
    { message: "At least one watchlist field must be provided." }
  );

export const analyzeRequestSchema = z.object({
  category: z.enum(CATEGORY_VALUES, {
    message: "Category must be one of phone, car, laptop, bike, or other.",
  }),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(160, "Title cannot exceed 160 characters."),
  askingPricePkr: z.coerce
    .number()
    .finite()
    .positive("Asking price must be greater than 0 PKR.")
    .max(1_000_000_000, "Asking price is unreasonably large."),
  userBudgetPkr: z.coerce
    .number()
    .finite()
    .positive("Budget must be greater than 0 PKR.")
    .max(1_000_000_000)
    .nullable()
    .optional()
    .default(null),
  language: z.enum(LANGUAGE_VALUES).optional().default("en"),
  rawText: z
    .string()
    .trim()
    .min(15, "Listing text must be at least 15 characters.")
    .max(6000, "Listing text cannot exceed 6000 characters."),
});

// Step 1 Gemini JSON output schema: structured extraction from raw listing
export const extractionOutputSchema = z.object({
  itemModel: z.string().trim().min(1).max(200),
  conditionSummary: z.string().trim().min(1).max(600),
  detectedTraps: z.array(z.string().trim().min(1).max(300)).max(25).default([]),
  ptaOrDocStatus: z.string().trim().min(1).max(300),
  missingDetails: z.array(z.string().trim().min(1).max(300)).max(25).default([]),
  sellerUrgencySignal: z.string().trim().min(1).max(300),
});

export const RISK_LEVEL_VALUES = ["low", "medium", "high"];
export const VERDICT_VALUES = [
  "Great Deal",
  "Fair Price",
  "Overpriced",
  "High Risk",
];

export const auditFlagSchema = z.object({
  severity: z.enum(["high", "medium", "low"]),
  title: z.string().trim().min(1).max(160),
  explanation: z.string().trim().min(1).max(800),
});

// Step 2 Gemini JSON output schema: Pakistani used-market deal & scam audit
export const auditOutputSchema = z
  .object({
    dealScore: z.number().int().min(0).max(100),
    riskLevel: z.enum(RISK_LEVEL_VALUES),
    verdict: z.enum(VERDICT_VALUES),
    fairPriceMinPkr: z.number().finite().nonnegative(),
    fairPriceMaxPkr: z.number().finite().nonnegative(),
    budgetFitNote: z.string().trim().min(1).max(500),
    flags: z.array(auditFlagSchema).max(15).default([]),
    inspectionChecklist: z
      .array(z.string().trim().min(1).max(300))
      .length(5, "Inspection checklist must contain exactly 5 items."),
    whatsappCounterOffer: z.string().trim().min(5).max(1500),
  })
  .refine((data) => data.fairPriceMaxPkr >= data.fairPriceMinPkr, {
    message: "fairPriceMaxPkr must be greater than or equal to fairPriceMinPkr.",
    path: ["fairPriceMaxPkr"],
  });

export function formatZodErrors(error) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}
