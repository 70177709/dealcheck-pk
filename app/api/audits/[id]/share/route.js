import crypto from "node:crypto";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isValidObjectId } from "@/lib/auditHelpers";
import { formatZodErrors, shareToggleSchema } from "@/lib/validators";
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

    let body = {};
    try {
      const text = await request.text();
      if (text) {
        body = JSON.parse(text);
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = shareToggleSchema.safeParse(body);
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

    const doc = await ListingAudit.findOne({ _id: id, userId: user.id });
    if (!doc) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }

    const enable = parsed.data.enable;
    if (enable && !doc.shareToken) {
      doc.shareToken = crypto.randomBytes(9).toString("base64url");
    }
    doc.isShared = enable;
    await doc.save();

    return NextResponse.json(
      {
        isShared: doc.isShared,
        shareToken: doc.shareToken || null,
        sharePath: doc.shareToken ? `/share/${doc.shareToken}` : null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Share toggle route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to update share settings right now." },
      { status: 500 }
    );
  }
}
