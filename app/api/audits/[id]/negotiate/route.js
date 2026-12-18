import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { runNegotiationCoach } from "@/lib/ai";
import { isValidObjectId, serializeListingAudit } from "@/lib/auditHelpers";
import { formatZodErrors, negotiateRequestSchema } from "@/lib/validators";
import ListingAudit from "@/models/ListingAudit";

export async function POST(request, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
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

    const parsed = negotiateRequestSchema.safeParse(body);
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

    const existing = await ListingAudit.findOne({
      _id: id,
      userId: user.id,
    }).lean();

    if (!existing) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }

    const coachOutput = await runNegotiationCoach({
      auditRecord: existing,
      sellerMessage: parsed.data.sellerMessage,
      language: parsed.data.language || existing.language || "en",
    });

    const newTurn = {
      sellerMessage: parsed.data.sellerMessage,
      tacticDetected: coachOutput.tacticDetected,
      riskAlert: coachOutput.riskAlert,
      factCheck: coachOutput.factCheck,
      suggestedReply: coachOutput.suggestedReply,
      walkAwayAdvice: coachOutput.walkAwayAdvice,
      createdAt: new Date(),
    };

    const updated = await ListingAudit.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $push: { negotiationHistory: newTurn } },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        turn: newTurn,
        audit: serializeListingAudit(updated),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Negotiate route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to analyze seller reply right now. Please try again." },
      { status: 500 }
    );
  }
}
