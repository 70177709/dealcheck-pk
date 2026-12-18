import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { runChainedAudit } from "@/lib/ai";
import {
  DAILY_AUDIT_LIMIT,
  getStartOfTodayUtc,
  serializeListingAudit,
} from "@/lib/auditHelpers";
import { analyzeRequestSchema, formatZodErrors } from "@/lib/validators";
import ListingAudit from "@/models/ListingAudit";

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = analyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed.",
          details: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    await connectDB();

    const startOfToday = getStartOfTodayUtc();
    const todayCount = await ListingAudit.countDocuments({
      userId: user.id,
      createdAt: { $gte: startOfToday },
    });

    if (todayCount >= DAILY_AUDIT_LIMIT) {
      return NextResponse.json(
        {
          error: `Daily AI audit limit of ${DAILY_AUDIT_LIMIT} reached. Please try again tomorrow.`,
        },
        { status: 429 }
      );
    }

    const historicalContext = await ListingAudit.find({
      userId: user.id,
      category: parsed.data.category,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select(
        "title askingPricePkr extraction.itemModel audit.dealScore audit.riskLevel audit.fairPriceMinPkr audit.fairPriceMaxPkr createdAt"
      )
      .lean();

    const {
      resolvedTitle,
      resolvedAskingPricePkr,
      resolvedRawText,
      imageCount,
      hasAudio,
      audioTranscript,
      marketGrounded,
      marketGroundingNote,
      marketSources,
      extraction,
      audit,
      modelVersion,
      promptVersion,
    } = await runChainedAudit({
      input: parsed.data,
      historicalContext,
      promptVersion: "v2",
    });

    const created = await ListingAudit.create({
      userId: user.id,
      category: parsed.data.category,
      title: resolvedTitle,
      askingPricePkr: resolvedAskingPricePkr,
      userBudgetPkr: parsed.data.userBudgetPkr,
      language: parsed.data.language,
      rawText: resolvedRawText,
      imageCount,
      hasAudio,
      audioTranscript,
      extraction,
      audit,
      marketGrounded,
      marketGroundingNote,
      marketSources,
      negotiationHistory: [],
      status: "watching",
      notes: "",
      checklistProgress: [false, false, false, false, false],
      feedback: null,
      modelVersion,
      promptVersion,
    });

    return NextResponse.json(
      {
        audit: serializeListingAudit(created),
        quotaUsed: todayCount + 1,
        quotaLimit: DAILY_AUDIT_LIMIT,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Analyze route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to analyze listing right now. Please try again." },
      { status: 500 }
    );
  }
}
