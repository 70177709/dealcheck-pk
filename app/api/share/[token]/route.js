import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { serializePublicSharedAudit } from "@/lib/auditHelpers";
import ListingAudit from "@/models/ListingAudit";

export async function GET(request, { params }) {
  try {
    const { token } = await params;
    if (!token || typeof token !== "string" || token.length > 64) {
      return NextResponse.json({ error: "Shared audit not found." }, { status: 404 });
    }

    await connectDB();

    const doc = await ListingAudit.findOne({
      shareToken: token,
      isShared: true,
    })
      .select("-userId -notes -negotiationHistory -feedback")
      .lean();

    if (!doc) {
      return NextResponse.json({ error: "Shared audit not found." }, { status: 404 });
    }

    return NextResponse.json(
      { audit: serializePublicSharedAudit(doc) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Public share GET error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to load shared audit." },
      { status: 500 }
    );
  }
}
