"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Check, ExternalLink, Loader2, Plus } from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  CategoryBadge,
  RiskBadge,
  StatusBadge,
  VerdictBadge,
} from "@/components/RiskBadges";
import { formatPkr } from "@/lib/formatters";

const RISK_RANK = { low: 0, medium: 1, high: 2 };

function CompareContent() {
  const [audits, setAudits] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/audits?limit=50&page=1", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Unable to load saved audits.");
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const list = data.items || [];
        setAudits(list);
        if (list.length >= 2) {
          setSelectedIds(list.slice(0, Math.min(3, list.length)).map((i) => i.id));
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load audits.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  }

  const selectedAudits = useMemo(
    () =>
      selectedIds
        .map((id) => audits.find((a) => a.id === id))
        .filter(Boolean),
    [selectedIds, audits]
  );

  const bestPickId = useMemo(() => {
    if (selectedAudits.length < 2) return null;
    const ranked = [...selectedAudits].sort((a, b) => {
      const scoreDiff = (b.audit?.dealScore ?? 0) - (a.audit?.dealScore ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      const riskDiff =
        (RISK_RANK[a.audit?.riskLevel] ?? 9) -
        (RISK_RANK[b.audit?.riskLevel] ?? 9);
      if (riskDiff !== 0) return riskDiff;
      return (a.audit?.flags?.length ?? 0) - (b.audit?.flags?.length ?? 0);
    });
    return ranked[0]?.id || null;
  }, [selectedAudits]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Side-by-Side Deal Comparison
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Select 2 or 3 saved audits from your Watchlist to compare value,
            risk, and red flags.
          </p>
        </div>
        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          <Plus className="h-4 w-4 text-emerald-400" />
          New Audit
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {audits.length < 2 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-900">
            Need at least 2 saved audits to compare
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Audit another listing first, then return here to compare them side
            by side.
          </p>
          <Link
            href="/analyze"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Audit a Listing
          </Link>
        </div>
      ) : (
        <>
          {/* Picker */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Choose 2–3 Listings ({selectedAudits.length}/3 selected)
              </p>
              {selectedAudits.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Clear selection
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {audits.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                      isSelected
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                    <span className="max-w-[220px] truncate">{item.title}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        isSelected
                          ? "bg-white/15 text-white"
                          : "bg-white text-slate-700"
                      }`}
                    >
                      {item.audit?.dealScore}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comparison Table / Cards */}
          {selectedAudits.length < 2 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-500">
              Select at least 2 listings above to view the side-by-side
              comparison.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="w-44 bg-slate-50/70 px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Metric
                    </th>
                    {selectedAudits.map((item) => {
                      const isBest = item.id === bestPickId;
                      return (
                        <th
                          key={item.id}
                          className={`px-5 py-4 align-top ${
                            isBest ? "bg-emerald-50/40" : ""
                          }`}
                        >
                          <div className="space-y-2">
                            {isBest && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <Award className="h-3 w-3" />
                                Best Value Pick
                              </span>
                            )}
                            <p className="text-sm font-semibold text-slate-900">
                              {item.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <CategoryBadge category={item.category} />
                              <Link
                                href={`/watchlist/${item.id}`}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
                              >
                                Details
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      Deal Score
                    </td>
                    {selectedAudits.map((item) => (
                      <td
                        key={item.id}
                        className={`px-5 py-3.5 text-lg font-bold tabular-nums ${
                          item.id === bestPickId
                            ? "bg-emerald-50/40 text-emerald-700"
                            : "text-slate-900"
                        }`}
                      >
                        {item.audit?.dealScore} / 100
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      Risk Level
                    </td>
                    {selectedAudits.map((item) => (
                      <td
                        key={item.id}
                        className={`px-5 py-3.5 ${
                          item.id === bestPickId ? "bg-emerald-50/40" : ""
                        }`}
                      >
                        <RiskBadge riskLevel={item.audit?.riskLevel} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      Verdict
                    </td>
                    {selectedAudits.map((item) => (
                      <td
                        key={item.id}
                        className={`px-5 py-3.5 ${
                          item.id === bestPickId ? "bg-emerald-50/40" : ""
                        }`}
                      >
                        <VerdictBadge verdict={item.audit?.verdict} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      Asking Price
                    </td>
                    {selectedAudits.map((item) => (
                      <td
                        key={item.id}
                        className={`px-5 py-3.5 font-semibold tabular-nums text-slate-900 ${
                          item.id === bestPickId ? "bg-emerald-50/40" : ""
                        }`}
                      >
                        {formatPkr(item.askingPricePkr)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      Fair Price Range
                    </td>
                    {selectedAudits.map((item) => (
                      <td
                        key={item.id}
                        className={`px-5 py-3.5 text-xs font-semibold tabular-nums text-emerald-700 ${
                          item.id === bestPickId ? "bg-emerald-50/40" : ""
                        }`}
                      >
                        {formatPkr(item.audit?.fairPriceMinPkr)} –{" "}
                        {formatPkr(item.audit?.fairPriceMaxPkr)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      PTA / Doc Status
                    </td>
                    {selectedAudits.map((item) => (
                      <td
                        key={item.id}
                        className={`px-5 py-3.5 text-xs leading-relaxed text-slate-700 ${
                          item.id === bestPickId ? "bg-emerald-50/40" : ""
                        }`}
                      >
                        {item.extraction?.ptaOrDocStatus || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      Red Flags Count
                    </td>
                    {selectedAudits.map((item) => {
                      const flags = item.audit?.flags || [];
                      const highCount = flags.filter(
                        (f) => f.severity === "high"
                      ).length;
                      return (
                        <td
                          key={item.id}
                          className={`px-5 py-3.5 text-xs font-medium tabular-nums text-slate-800 ${
                            item.id === bestPickId ? "bg-emerald-50/40" : ""
                          }`}
                        >
                          {flags.length} total{" "}
                          {highCount > 0 && (
                            <span className="text-rose-600 font-semibold">
                              ({highCount} high)
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="bg-slate-50/70 px-5 py-3.5 text-xs font-semibold text-slate-600">
                      Watchlist Status
                    </td>
                    {selectedAudits.map((item) => (
                      <td
                        key={item.id}
                        className={`px-5 py-3.5 ${
                          item.id === bestPickId ? "bg-emerald-50/40" : ""
                        }`}
                      >
                        <StatusBadge status={item.status} />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <AppShell>
      <CompareContent />
    </AppShell>
  );
}
