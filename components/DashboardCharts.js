"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CATEGORY_LABEL_MAP,
  formatCompactPkr,
  formatPkr,
} from "@/lib/formatters";

const RISK_COLORS = {
  low: "#10b981",
  medium: "#f59e0b",
  high: "#f43f5e",
};

const RISK_LABELS = {
  low: "Low Risk",
  medium: "Medium Risk",
  high: "High Risk",
};

const emptySubscribe = () => () => {};

export default function DashboardCharts({
  categoryPriceAverages = [],
  riskDistribution = [],
  totalAudited = 0,
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const barData = categoryPriceAverages.map((item) => ({
    name: CATEGORY_LABEL_MAP[item.category] || item.category,
    Asking: item.avgAskingPricePkr,
    FairMid: item.avgFairMidPricePkr,
  }));

  const pieData = riskDistribution
    .filter((item) => item.count > 0)
    .map((item) => ({
      name: RISK_LABELS[item.riskLevel] || item.riskLevel,
      riskLevel: item.riskLevel,
      value: item.count,
    }));

  if (totalAudited === 0) {
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-slate-700">
            No price benchmark data yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Run your first audit to compare asking prices vs fair PKR market
            ranges.
          </p>
          <Link
            href="/analyze"
            className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Audit a Listing
          </Link>
        </div>

        <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-slate-700">
            No risk distribution yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Your low, medium, and high scam risk breakdown will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Grouped Bar Chart: Asking vs Fair Mid-Price */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Avg Asking vs. Fair Mid-Price (PKR)
          </h2>
          <p className="text-xs text-slate-500">
            Category comparison across your audited listings
          </p>
        </div>

        <div className="h-64 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barData}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: "#475569" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactPkr}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  formatter={(value) => formatPkr(value)}
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "#e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="Asking"
                  name="Avg Asking"
                  fill="#0f172a"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="FairMid"
                  name="Fair Mid-Price"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />
          )}
        </div>
      </div>

      {/* Donut Chart: Risk Distribution */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Risk Level Distribution
          </h2>
          <p className="text-xs text-slate-500">
            Breakdown of Low, Medium, and High-risk listings audited
          </p>
        </div>

        <div className="relative h-64 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {pieData.map((entry) => (
                    <Cell
                      key={entry.riskLevel}
                      fill={RISK_COLORS[entry.riskLevel] || "#94a3b8"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value} listings`, "Count"]}
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "#e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />
          )}
        </div>
      </div>
    </div>
  );
}
