"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  FileSearch,
  Loader2,
  MessageSquare,
  Save,
  ShieldAlert,
  Square,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  CategoryBadge,
  RiskBadge,
  StatusBadge,
  VerdictBadge,
} from "@/components/RiskBadges";
import {
  formatDateShort,
  formatPkr,
  getScoreTone,
  STATUS_OPTIONS,
} from "@/lib/formatters";

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };
const FLAG_STYLE = {
  high: {
    card: "border-rose-200/80 bg-rose-50/50",
    badge: "bg-rose-100 text-rose-800 border-rose-200",
    icon: "text-rose-600",
  },
  medium: {
    card: "border-amber-200/80 bg-amber-50/50",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    icon: "text-amber-600",
  },
  low: {
    card: "border-slate-200 bg-slate-50/70",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    icon: "text-slate-500",
  },
};

export default function AuditReportView({
  auditRecord,
  onUpdated,
  showWatchlistLink = false,
}) {
  const [checklist, setChecklist] = useState(
    auditRecord?.checklistProgress?.length === 5
      ? auditRecord.checklistProgress
      : [false, false, false, false, false]
  );
  const [status, setStatus] = useState(auditRecord?.status || "watching");
  const [notes, setNotes] = useState(auditRecord?.notes || "");
  const [feedback, setFeedback] = useState(auditRecord?.feedback ?? null);
  const [copied, setCopied] = useState(false);
  const [savingAction, setSavingAction] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  if (!auditRecord) return null;

  const { extraction, audit } = auditRecord;
  const scoreTone = getScoreTone(audit.dealScore);
  const sortedFlags = [...(audit.flags || [])].sort(
    (a, b) =>
      (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
  );

  // Price bar position calculation
  const minBound = Math.min(
    audit.fairPriceMinPkr,
    auditRecord.askingPricePkr
  ) * 0.9;
  const maxBound =
    Math.max(audit.fairPriceMaxPkr, auditRecord.askingPricePkr) * 1.1 || 1;
  const span = Math.max(1, maxBound - minBound);
  const fairLeftPct = Math.max(
    0,
    Math.min(100, ((audit.fairPriceMinPkr - minBound) / span) * 100)
  );
  const fairWidthPct = Math.max(
    6,
    Math.min(
      100 - fairLeftPct,
      ((audit.fairPriceMaxPkr - audit.fairPriceMinPkr) / span) * 100
    )
  );
  const askingPct = Math.max(
    2,
    Math.min(98, ((auditRecord.askingPricePkr - minBound) / span) * 100)
  );

  async function patchAudit(payload, actionKey, successText) {
    setSaveError("");
    setSaveMessage("");
    setSavingAction(actionKey);
    try {
      const res = await fetch(`/api/audits/${auditRecord.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Unable to save changes.");
      }
      if (data?.audit && onUpdated) {
        onUpdated(data.audit);
      }
      if (successText) {
        setSaveMessage(successText);
      }
      return true;
    } catch (err) {
      setSaveError(err.message || "Failed to save update.");
      return false;
    } finally {
      setSavingAction("");
    }
  }

  async function handleToggleCheck(index) {
    const previous = [...checklist];
    const next = [...checklist];
    next[index] = !next[index];
    setChecklist(next);

    const ok = await patchAudit(
      { checklistProgress: next },
      `check-${index}`,
      "Checklist saved."
    );
    if (!ok) {
      setChecklist(previous);
    }
  }

  async function handleStatusChange(nextStatus) {
    const previous = status;
    setStatus(nextStatus);
    const ok = await patchAudit(
      { status: nextStatus },
      "status",
      "Status updated."
    );
    if (!ok) {
      setStatus(previous);
    }
  }

  async function handleSaveNotes() {
    await patchAudit({ notes }, "notes", "Notes saved.");
  }

  async function handleFeedback(value) {
    const previous = feedback;
    const nextValue = feedback === value ? null : value;
    setFeedback(nextValue);
    const ok = await patchAudit(
      { feedback: nextValue },
      "feedback",
      nextValue ? "Thanks for the feedback!" : "Feedback cleared."
    );
    if (!ok) {
      setFeedback(previous);
    }
  }

  async function handleCopyCounterOffer() {
    try {
      await navigator.clipboard.writeText(audit.whatsappCounterOffer || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSaveError("Clipboard access was blocked by the browser.");
    }
  }

  const completedChecks = checklist.filter(Boolean).length;

  return (
    <div className="space-y-5">
      {/* Score & Fair Price Header Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={auditRecord.category} />
              <RiskBadge riskLevel={audit.riskLevel} />
              <VerdictBadge verdict={audit.verdict} />
              <StatusBadge status={status} />
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              {auditRecord.title}
            </h2>
            <p className="text-xs text-slate-500">
              Audited {formatDateShort(auditRecord.createdAt)} ·{" "}
              {auditRecord.language === "ur-roman" ? "Roman Urdu" : "English"}{" "}
              · Model: {auditRecord.modelVersion} ({auditRecord.promptVersion})
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div
              className={`flex h-20 w-24 flex-col items-center justify-center rounded-2xl border ${scoreTone.ring}`}
            >
              <span className="text-3xl font-bold tabular-nums leading-none">
                {audit.dealScore}
              </span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider">
                Deal Score
              </span>
            </div>
          </div>
        </div>

        {/* Fair Price Range Bar */}
        <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Seller Asking Price
              </p>
              <p className="text-base font-semibold tabular-nums text-slate-900">
                {formatPkr(auditRecord.askingPricePkr)}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Estimated Fair Market Range
              </p>
              <p className="text-base font-semibold tabular-nums text-emerald-700">
                {formatPkr(audit.fairPriceMinPkr)} –{" "}
                {formatPkr(audit.fairPriceMaxPkr)}
              </p>
            </div>
          </div>

          {/* Visual Range Track */}
          <div className="relative mt-4 h-3 w-full rounded-full bg-slate-200">
            <div
              className="absolute top-0 h-3 rounded-full bg-emerald-400/80"
              style={{ left: `${fairLeftPct}%`, width: `${fairWidthPct}%` }}
              title="Fair PKR Range"
            />
            <div
              className="absolute -top-1 h-5 w-1.5 -translate-x-1/2 rounded-full bg-slate-900 ring-2 ring-white"
              style={{ left: `${askingPct}%` }}
              title={`Asking: ${formatPkr(auditRecord.askingPricePkr)}`}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>Green bar = Fair PKR range</span>
            <span>Dark marker = Seller asking</span>
          </div>

          <p className="mt-3 border-t border-slate-200/80 pt-3 text-sm leading-relaxed text-slate-700">
            {audit.budgetFitNote}
          </p>
        </div>

        {showWatchlistLink && (
          <div className="mt-4 flex justify-end">
            <Link
              href={`/watchlist/${auditRecord.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Open Full Watchlist Detail
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Extracted Intelligence Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileSearch className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-900">
            Extracted Listing Intelligence (Stage 1)
          </h3>
        </div>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Identified Model
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {extraction?.itemModel || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              PTA / Document Status
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-800">
              {extraction?.ptaOrDocStatus || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Condition Summary
            </dt>
            <dd className="mt-0.5 text-sm text-slate-700">
              {extraction?.conditionSummary || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Seller Urgency Signal
            </dt>
            <dd className="mt-0.5 text-sm text-slate-700">
              {extraction?.sellerUrgencySignal || "None detected"}
            </dd>
          </div>
        </dl>

        {(extraction?.detectedTraps?.length > 0 ||
          extraction?.missingDetails?.length > 0) && (
          <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Detected Traps &amp; Slang
              </p>
              {extraction?.detectedTraps?.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {extraction.detectedTraps.map((trap, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs text-rose-800"
                    >
                      {trap}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-slate-500">None detected</p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">
                Missing Seller Details
              </p>
              {extraction?.missingDetails?.length > 0 ? (
                <ul className="mt-2 space-y-1 text-xs text-slate-600">
                  {extraction.missingDetails.map((detail, idx) => (
                    <li key={idx}>• {detail}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-slate-500">None flagged</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Red Flags & Traps */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Red Flags &amp; Risk Breakdown ({sortedFlags.length})
            </h3>
          </div>
        </div>

        {sortedFlags.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No major red flags detected. Always complete the physical checklist
            below before paying.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {sortedFlags.map((flag, idx) => {
              const style = FLAG_STYLE[flag.severity] || FLAG_STYLE.medium;
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-4 ${style.card}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle className={`h-4 w-4 ${style.icon}`} />
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${style.badge}`}
                    >
                      {flag.severity}
                    </span>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {flag.title}
                    </h4>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {flag.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive 5-Item Physical Inspection Checklist */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              5-Point Physical Inspection Checklist
            </h3>
            <p className="text-xs text-slate-500">
              Tick checks as you inspect in person — saves automatically
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700">
            {completedChecks} / {audit.inspectionChecklist?.length || 5} done
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {(audit.inspectionChecklist || []).map((step, idx) => {
            const checked = Boolean(checklist[idx]);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleToggleCheck(idx)}
                disabled={savingAction === `check-${idx}`}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  checked
                    ? "border-emerald-200 bg-emerald-50/50 text-slate-500"
                    : "border-slate-200/80 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                {checked ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span
                  className={`text-sm leading-relaxed ${
                    checked ? "line-through" : ""
                  }`}
                >
                  {step}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* WhatsApp Counter-Offer Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Ready-to-Send WhatsApp Counter-Offer
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCopyCounterOffer}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Message
              </>
            )}
          </button>
        </div>
        <div className="mt-4 rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
          {audit.whatsappCounterOffer}
        </div>
      </div>

      {/* Watchlist Status, Personal Notes & AI Feedback */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Deal Tracking &amp; AI Feedback
          </h3>
          {(saveMessage || saveError) && (
            <span
              className={`text-xs font-medium ${
                saveError ? "text-rose-600" : "text-emerald-700"
              }`}
            >
              {saveError || saveMessage}
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="audit-status"
              className="block text-xs font-medium text-slate-700"
            >
              Watchlist Status
            </label>
            <select
              id="audit-status"
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={savingAction === "status"}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700">
              Was this AI audit helpful?
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleFeedback("up")}
                disabled={savingAction === "feedback"}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  feedback === "up"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                Helpful
              </button>
              <button
                type="button"
                onClick={() => handleFeedback("down")}
                disabled={savingAction === "feedback"}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  feedback === "down"
                    ? "border-rose-300 bg-rose-50 text-rose-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                Needs Work
              </button>
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="audit-notes"
            className="block text-xs font-medium text-slate-700"
          >
            Personal Inspection &amp; Negotiation Notes
          </label>
          <textarea
            id="audit-notes"
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record seller phone responses, 3uTools findings, or final agreed price..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
          />
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={handleSaveNotes}
              disabled={savingAction === "notes"}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {savingAction === "notes" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Save Notes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
