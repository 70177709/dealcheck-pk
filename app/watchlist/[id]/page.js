"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ChevronUp, Loader2, Trash2 } from "lucide-react";
import AppShell from "@/components/AppShell";
import AuditReportView from "@/components/AuditReportView";

function WatchlistDetailContent() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [auditRecord, setAuditRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [showRaw, setShowRaw] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    fetch(`/api/audits/${id}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err?.error || "Audit not found.");
        }
        return res.json();
      })
      .then((data) => {
        if (active) setAuditRecord(data.audit || null);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load audit.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleDelete() {
    if (!window.confirm("Delete this saved audit permanently?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/audits/${id}`, { method: "DELETE" });
      if (!res.ok) {
        throw new Error("Unable to delete audit.");
      }
      router.push("/watchlist");
      router.refresh();
    } catch (err) {
      setError(err.message || "Unable to delete audit.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error || !auditRecord) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
        <p className="text-base font-semibold text-slate-900">
          {error || "Audit not found"}
        </p>
        <Link
          href="/watchlist"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Watchlist
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/watchlist"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Watchlist
        </Link>

        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {deleting ? "Deleting..." : "Delete Audit"}
        </button>
      </div>

      <AuditReportView
        key={auditRecord.id}
        auditRecord={auditRecord}
        onUpdated={setAuditRecord}
      />

      {/* Expandable Raw Listing Text */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setShowRaw((v) => !v)}
          className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-slate-900"
        >
          <span>Original Listing Text</span>
          {showRaw ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>
        {showRaw && (
          <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
            {auditRecord.rawText}
          </div>
        )}
      </div>
    </div>
  );
}

export default function WatchlistDetailPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          </div>
        }
      >
        <WatchlistDetailContent />
      </Suspense>
    </AppShell>
  );
}
