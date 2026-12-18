import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { escapeRegex, serializeListingAudit } from "@/lib/auditHelpers";
import {
  CATEGORY_VALUES,
  LISTING_STATUS_VALUES,
  RISK_LEVEL_VALUES,
} from "@/lib/validators";
import ListingAudit from "@/models/ListingAudit";

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const pageRaw = Number.parseInt(searchParams.get("page") || "1", 10);
    const limitRaw = Number.parseInt(searchParams.get("limit") || "10", 10);

    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
    const limit =
      Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(limitRaw, 50) : 10;

    const q = (searchParams.get("q") || "").trim();
    const category = (searchParams.get("category") || "").trim();
    const riskLevel = (searchParams.get("riskLevel") || "").trim();
    const status = (searchParams.get("status") || "").trim();

    if (category && category !== "all" && !CATEGORY_VALUES.includes(category)) {
      return NextResponse.json(
        { error: "Invalid category filter." },
        { status: 400 }
      );
    }

    if (
      riskLevel &&
      riskLevel !== "all" &&
      !RISK_LEVEL_VALUES.includes(riskLevel)
    ) {
      return NextResponse.json(
        { error: "Invalid riskLevel filter." },
        { status: 400 }
      );
    }

    if (status && status !== "all" && !LISTING_STATUS_VALUES.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status filter." },
        { status: 400 }
      );
    }

    const filter = { userId: user.id };

    if (category && category !== "all") {
      filter.category = category;
    }
    if (riskLevel && riskLevel !== "all") {
      filter["audit.riskLevel"] = riskLevel;
    }
    if (status && status !== "all") {
      filter.status = status;
    }
    if (q) {
      const safeRegex = new RegExp(escapeRegex(q.slice(0, 100)), "i");
      filter.$or = [
        { title: safeRegex },
        { rawText: safeRegex },
        { "extraction.itemModel": safeRegex },
      ];
    }

    await connectDB();

    const [items, total] = await Promise.all([
      ListingAudit.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ListingAudit.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        items: items.map(serializeListingAudit),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Audits list route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to load audits right now." },
      { status: 500 }
    );
  }
}
