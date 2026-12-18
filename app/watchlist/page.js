"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  CategoryBadge,
  RiskBadge,
  StatusBadge,
  VerdictBadge,
} from "@/components/RiskBadges";
import {
  CATEGORY_OPTIONS,
  formatDateShort,
  formatPkr,
  STATUS_OPTIONS,
} from "@/lib/formatters";

function WatchlistContent() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });

  const [q, setQ] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [category, setCategory] = useState("all");
  const [riskLevel, setRiskLevel] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: "8",
    });
    if (q) params.set("q", q);
    if (category !== "all") params.set("category", category);
    if (riskLevel !== "all") params.set("riskLevel", riskLevel);
    if (status !== "all") params.set("status", status);

    fetch(`/api/audits?${params.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || "Unable to load watchlist.");
        }
        if (active) {
          setItems(data.items || []);
          setPagination(
            data.pagination || { page: 1, limit: 8, total: 0, totalPages: 1 }
          );
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load watchlist.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, q, category, riskLevel, status, refreshTick]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setPage(1);
    setQ(searchInput.trim());
  }

  async function handleDelete(id, title) {
    if (!window.confirm(`Delete "${title}" from your watchlist?`)) return;
    setDeletingId(id);
    setError("");
    try {
      const res = await fetch(`/api/audits/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Unable to delete audit.");
      }
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(err.message || "Unable to delete audit.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Saved Watchlist
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Search, filter, and track inspection checklists across all audited
            listings.
          </p>
        </div>
        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4 text-emerald-400" />
          New Audit
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12">
          <form
            onSubmit={handleSearchSubmit}
            className="flex gap-2 md:col-span-5"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title, model, or ad text..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Search
            </button>
          </form>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-slate-400"
            >
              <option value="all">All Categories</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by risk level"
              value={riskLevel}
              onChange={(e) => {
                setRiskLevel(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-slate-400"
            >
              <option value="all">All Risks</option>
              <option value="low">Low Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="high">High Risk</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-slate-400"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-24 animate-pulse rounded-2xl border border-slate-200/80 bg-white"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-900">
            No matching audits found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing filters or audit a new OLX/PakWheels listing.
          </p>
          <Link
            href="/analyze"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New Listing Audit
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300 sm:flex-row sm:items-center sm:justify-between"
            >
              <Link
                href={`/watchlist/${item.id}`}
                className="min-w-0 flex-1 space-y-1.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={item.category} />
                  <RiskBadge riskLevel={item.audit?.riskLevel} />
                  <VerdictBadge verdict={item.audit?.verdict} />
                  <StatusBadge status={item.status} />
                </div>
                <h2 className="truncate text-base font-semibold text-slate-900 hover:underline">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {formatDateShort(item.createdAt)} · Fair range:{" "}
                  <span className="font-medium tabular-nums text-emerald-700">
                    {formatPkr(item.audit?.fairPriceMinPkr)} –{" "}
                    {formatPkr(item.audit?.fairPriceMaxPkr)}
                  </span>
                </p>
              </Link>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p className="text-[11px] font-medium uppercase text-slate-400">
                    Asking
                  </p>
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

                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/watchlist/${item.id}`}
                    title="View full audit"
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id, item.title)}
                    disabled={deletingId === item.id}
                    title="Delete audit"
                    className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-3 shadow-sm">
          <span className="text-xs text-slate-500 tabular-nums">
            Page {pagination.page} of {pagination.totalPages} (
            {pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WatchlistPage() {
  return (
    <AppShell>
      <WatchlistContent />
    </AppShell>
  );
}
