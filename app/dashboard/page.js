"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Gauge,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import DashboardCharts from "@/components/DashboardCharts";
import {
  CategoryBadge,
  RiskBadge,
  StatusBadge,
  VerdictBadge,
} from "@/components/RiskBadges";
import { formatDateShort, formatPkr } from "@/lib/formatters";

function DashboardContent() {
  const [stats, setStats] = useState(null);
  const [recentAudits, setRecentAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/stats", { cache: "no-store" }),
      fetch("/api/audits?limit=5&page=1", { cache: "no-store" }),
    ])
      .then(async ([statsRes, auditsRes]) => {
        if (!statsRes.ok || !auditsRes.ok) {
          throw new Error("Unable to load dashboard analytics.");
        }
        const statsJson = await statsRes.json();
        const auditsJson = await auditsRes.json();
        if (active) {
          setStats(statsJson);
          setRecentAudits(auditsJson.items || []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Unable to load dashboard.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const kpis = stats?.kpis || {
    totalAudited: 0,
    highRiskCount: 0,
    avgDealScore: 0,
    todayQuotaUsed: 0,
    dailyQuotaLimit: 20,
  };
  const quotaRemaining = Math.max(
    0,
    (kpis.dailyQuotaLimit ?? 20) - (kpis.todayQuotaUsed ?? 0)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Overview of your Pakistani used-market audits, scam traps, and price
            benchmarks.
          </p>
        </div>

        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4 text-emerald-400" />
          New Listing Audit
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Audited
            </span>
            <ShieldCheck className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-slate-900">
            {loading ? "—" : kpis.totalAudited}
          </p>
          <p className="mt-1 text-xs text-slate-500">Saved listing reports</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              High-Risk Traps Caught
            </span>
            <ShieldAlert className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-rose-600">
            {loading ? "—" : kpis.highRiskCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Flagged for scam or heavy loss
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Average Deal Score
            </span>
            <Gauge className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-slate-900">
            {loading ? "—" : `${kpis.avgDealScore}/100`}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across all categories</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Daily AI Quota Remaining
            </span>
            <Sparkles className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-slate-900">
            {loading ? "—" : `${quotaRemaining} / ${kpis.dailyQuotaLimit}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {kpis.todayQuotaUsed} audits run today
          </p>
        </div>
      </div>

      {/* Charts */}
      {!loading && (
        <DashboardCharts
          categoryPriceAverages={stats?.categoryPriceAverages || []}
          riskDistribution={stats?.riskDistribution || []}
          totalAudited={kpis.totalAudited}
        />
      )}

      {/* Recent Audits */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Audits
            </h2>
            <p className="text-xs text-slate-500">
              Click any audit to review flags, checklist, or send counter-offer
            </p>
          </div>
          <Link
            href="/watchlist"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : recentAudits.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              You haven&apos;t audited any listings yet.
            </p>
            <Link
              href="/analyze"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Run First Audit
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentAudits.map((item) => (
              <Link
                key={item.id}
                href={`/watchlist/${item.id}`}
                className="flex flex-col gap-3 px-6 py-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge category={item.category} />
                    <RiskBadge riskLevel={item.audit?.riskLevel} />
                    <VerdictBadge verdict={item.audit?.verdict} />
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDateShort(item.createdAt)} · Fair range:{" "}
                    <span className="font-medium tabular-nums text-slate-700">
                      {formatPkr(item.audit?.fairPriceMinPkr)} –{" "}
                      {formatPkr(item.audit?.fairPriceMaxPkr)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">Asking</p>
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {formatPkr(item.askingPricePkr)}
                    </p>
                  </div>
                  <div className="flex h-11 w-14 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {item.audit?.dealScore}
                    </span>
                    <span className="text-[9px] font-medium uppercase text-slate-500">
                      Score
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}
