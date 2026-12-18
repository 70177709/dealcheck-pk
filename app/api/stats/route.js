import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  DAILY_AUDIT_LIMIT,
  getStartOfTodayUtc,
  isValidObjectId,
} from "@/lib/auditHelpers";
import { RISK_LEVEL_VALUES } from "@/lib/validators";
import ListingAudit from "@/models/ListingAudit";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || !isValidObjectId(user.id)) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    await connectDB();

    const userObjectId = new mongoose.Types.ObjectId(user.id);
    const startOfToday = getStartOfTodayUtc();

    const [kpiAgg, todayQuotaUsed, categoryAgg, riskAgg] = await Promise.all([
      ListingAudit.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: null,
            totalAudited: { $sum: 1 },
            highRiskCount: {
              $sum: {
                $cond: [{ $eq: ["$audit.riskLevel", "high"] }, 1, 0],
              },
            },
            avgDealScore: { $avg: "$audit.dealScore" },
          },
        },
      ]),
      ListingAudit.countDocuments({
        userId: user.id,
        createdAt: { $gte: startOfToday },
      }),
      ListingAudit.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            avgAskingPricePkr: { $avg: "$askingPricePkr" },
            avgFairMidPricePkr: {
              $avg: {
                $divide: [
                  {
                    $add: [
                      "$audit.fairPriceMinPkr",
                      "$audit.fairPriceMaxPkr",
                    ],
                  },
                  2,
                ],
              },
            },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      ListingAudit.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: "$audit.riskLevel",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const kpiRow = kpiAgg[0] || {
      totalAudited: 0,
      highRiskCount: 0,
      avgDealScore: 0,
    };

    const riskCountMap = new Map(
      riskAgg.map((entry) => [entry._id, entry.count])
    );

    const riskDistribution = RISK_LEVEL_VALUES.map((level) => ({
      riskLevel: level,
      count: riskCountMap.get(level) || 0,
    }));

    const categoryPriceAverages = categoryAgg.map((row) => ({
      category: row._id,
      count: row.count,
      avgAskingPricePkr: Math.round(row.avgAskingPricePkr || 0),
      avgFairMidPricePkr: Math.round(row.avgFairMidPricePkr || 0),
    }));

    return NextResponse.json(
      {
        kpis: {
          totalAudited: kpiRow.totalAudited || 0,
          highRiskCount: kpiRow.highRiskCount || 0,
          avgDealScore: Math.round(kpiRow.avgDealScore || 0),
          todayQuotaUsed,
          dailyQuotaLimit: DAILY_AUDIT_LIMIT,
        },
        categoryPriceAverages,
        riskDistribution,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Stats route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to load stats right now." },
      { status: 500 }
    );
  }
}
