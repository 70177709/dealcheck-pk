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
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
export const ALLOWED_AUDIO_BASE_MIME_TYPES = [
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
];
export const NEGOTIATION_RISK_VALUES = ["safe", "caution", "scam_alert"];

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

export const imageAttachmentSchema = z.object({
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  data: z
    .string()
    .trim()
    .min(20, "Invalid image payload.")
    .max(2_200_000, "A single compressed image exceeds the size limit.")
    .refine((val) => !val.startsWith("data:"), {
      message: "Image data must be raw base64 without a data URI prefix.",
    })
    .refine((val) => /^[A-Za-z0-9+/=]+$/.test(val), {
      message: "Invalid base64 image data.",
    }),
});

export const audioAttachmentSchema = z.object({
  mimeType: z
    .string()
    .trim()
    .transform((val) => val.split(";")[0].toLowerCase())
    .refine((val) => ALLOWED_AUDIO_BASE_MIME_TYPES.includes(val), {
      message: "Unsupported audio format.",
    }),
  data: z
    .string()
    .trim()
    .min(20, "Invalid audio payload.")
    .max(2_100_000, "Voice note exceeds the 1.5MB size limit.")
    .refine((val) => !val.startsWith("data:"), {
      message: "Audio data must be raw base64 without a data URI prefix.",
    })
    .refine((val) => /^[A-Za-z0-9+/=]+$/.test(val), {
      message: "Invalid base64 audio data.",
    }),
});

export const analyzeRequestSchema = z
  .object({
    category: z.enum(CATEGORY_VALUES, {
      message: "Category must be one of phone, car, laptop, bike, or other.",
    }),
    title: z
      .string()
      .trim()
      .max(160, "Title cannot exceed 160 characters.")
      .optional()
      .default(""),
    askingPricePkr: z
      .union([
        z.coerce
          .number()
          .finite()
          .positive("Asking price must be greater than 0 PKR.")
          .max(1_000_000_000, "Asking price is unreasonably large."),
        z.null(),
        z.literal(""),
      ])
      .optional()
      .transform((val) => (val === "" || val === undefined ? null : val)),
    userBudgetPkr: z
      .union([
        z.coerce
          .number()
          .finite()
          .positive("Budget must be greater than 0 PKR.")
          .max(1_000_000_000),
        z.null(),
        z.literal(""),
      ])
      .optional()
      .transform((val) => (val === "" || val === undefined ? null : val)),
    language: z.enum(LANGUAGE_VALUES).optional().default("en"),
    rawText: z
      .string()
      .trim()
      .max(6000, "Listing text cannot exceed 6000 characters.")
      .optional()
      .default(""),
    images: z
      .array(imageAttachmentSchema)
      .max(3, "You can attach at most 3 screenshots or photos.")
      .optional()
      .default([]),
    audio: audioAttachmentSchema.nullable().optional().default(null),
  })
  .superRefine((data, ctx) => {
    const hasImages = data.images.length > 0;
    const hasAudio = Boolean(data.audio);
    const hasMedia = hasImages || hasAudio;
    const totalBase64Chars = data.images.reduce(
      (sum, img) => sum + img.data.length,
      0
    );

    if (totalBase64Chars > 3_000_000) {
      ctx.addIssue({
        code: "custom",
        path: ["images"],
        message: "Total image upload size exceeds 2.2MB limit.",
      });
    }

    if (!hasMedia) {
      if (data.title.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["title"],
          message:
            "Title must be at least 3 characters when no screenshot or voice note is attached.",
        });
      }
      if (data.askingPricePkr === null || data.askingPricePkr <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["askingPricePkr"],
          message:
            "Asking price is required when no screenshot or voice note is attached.",
        });
      }
      if (data.rawText.length < 15) {
        ctx.addIssue({
          code: "custom",
          path: ["rawText"],
          message:
            "Listing description must be at least 15 characters when no screenshot or voice note is attached.",
        });
      }
    } else if (data.title.length > 0 && data.title.length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message: "Title must be at least 3 characters or left blank.",
      });
    }
  });

// Step 1 Gemini JSON output schema: structured extraction from raw listing + images + voice note
export const extractionOutputSchema = z.object({
  extractedTitle: z.string().trim().max(160).nullable().optional().default(null),
  extractedAskingPricePkr: z
    .number()
    .finite()
    .nonnegative()
    .nullable()
    .optional()
    .default(null),
  audioTranscript: z.string().trim().max(1500).nullable().optional().default(null),
  itemModel: z.string().trim().min(1).max(200),
  conditionSummary: z.string().trim().min(1).max(600),
  detectedTraps: z.array(z.string().trim().min(1).max(300)).max(25).default([]),
  visualFindings: z.array(z.string().trim().min(1).max(300)).max(15).optional().default([]),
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

export const scoreBreakdownSchema = z.object({
  priceFairness: z.number().int().min(0).max(100),
  documentSafety: z.number().int().min(0).max(100),
  sellerTrust: z.number().int().min(0).max(100),
  conditionTransparency: z.number().int().min(0).max(100),
});

export const hiddenCostItemSchema = z.object({
  label: z.string().trim().min(1).max(120),
  minPkr: z.number().finite().nonnegative(),
  maxPkr: z.number().finite().nonnegative(),
  reason: z.string().trim().min(1).max(300),
});

export const landedCostSchema = z
  .object({
    askingPricePkr: z.number().finite().nonnegative(),
    hiddenCosts: z.array(hiddenCostItemSchema).max(8).default([]),
    trueLandedMinPkr: z.number().finite().nonnegative(),
    trueLandedMaxPkr: z.number().finite().nonnegative(),
    landedSummary: z.string().trim().min(1).max(500),
  })
  .refine((data) => data.trueLandedMaxPkr >= data.trueLandedMinPkr, {
    message: "trueLandedMaxPkr must be greater than or equal to trueLandedMinPkr.",
    path: ["trueLandedMaxPkr"],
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
    scoreBreakdown: scoreBreakdownSchema,
    landedCost: landedCostSchema,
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

// Upgrade 3: Live WhatsApp Negotiation Coach schemas
export const negotiateRequestSchema = z.object({
  sellerMessage: z
    .string()
    .trim()
    .min(2, "Seller reply must be at least 2 characters.")
    .max(2000, "Seller reply cannot exceed 2000 characters."),
  language: z.enum(LANGUAGE_VALUES).optional().default("en"),
});

export const negotiateOutputSchema = z.object({
  tacticDetected: z.string().trim().min(2).max(160),
  riskAlert: z.enum(NEGOTIATION_RISK_VALUES),
  factCheck: z.string().trim().min(5).max(1000),
  suggestedReply: z.string().trim().min(5).max(1500),
  walkAwayAdvice: z.string().trim().min(5).max(500),
});

export const shareToggleSchema = z.object({
  enable: z.boolean().optional().default(true),
});

export function formatZodErrors(error) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}
