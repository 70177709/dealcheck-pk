import { z } from "zod";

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
  category: z
    .string()
    .trim()
    .min(2, "Category must be at least 2 characters.")
    .max(60, "Category cannot exceed 60 characters."),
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
  itemType: z.string().trim().min(1).max(120),
  brand: z.string().trim().max(80).nullable().optional().default(null),
  model: z.string().trim().max(120).nullable().optional().default(null),
  city: z.string().trim().max(80).nullable().optional().default(null),
  area: z.string().trim().max(120).nullable().optional().default(null),
  condition: z
    .enum(["new", "like-new", "used", "for-parts", "unknown"])
    .default("unknown"),
  askingPricePkr: z.number().finite().nonnegative().nullable().optional().default(null),
  specs: z.array(z.string().trim().min(1).max(200)).max(25).default([]),
  claimedWarrantyOrDocs: z
    .string()
    .trim()
    .max(300)
    .nullable()
    .optional()
    .default(null),
  sellerClaims: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  missingInfo: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  redFlagPhrases: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
});

export const auditFlagSchema = z.object({
  severity: z.enum(["low", "medium", "high"]),
  title: z.string().trim().min(1).max(160),
  detail: z.string().trim().min(1).max(600),
});

// Step 2 Gemini JSON output schema: Pakistani used-market deal & scam audit
export const auditOutputSchema = z
  .object({
    dealScore: z.number().int().min(0).max(100),
    riskLevel: z.enum(["low", "medium", "high", "critical"]),
    verdict: z.string().trim().min(5).max(1000),
    fairPriceMinPkr: z.number().finite().nonnegative(),
    fairPriceMaxPkr: z.number().finite().nonnegative(),
    flags: z.array(auditFlagSchema).max(15).default([]),
    inspectionChecklist: z
      .array(z.string().trim().min(1).max(300))
      .min(1)
      .max(20),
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
