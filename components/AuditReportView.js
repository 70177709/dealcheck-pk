"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Calculator,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  Eye,
  FileSearch,
  Globe,
  Link2Off,
  Loader2,
  MessageSquare,
  Mic,
  Printer,
  Save,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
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

const COACH_ALERT_STYLE = {
  safe: {
    label: "Safe Signal",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  caution: {
    label: "Caution",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
  },
  scam_alert: {
    label: "Scam Alert",
    classes: "border-rose-200 bg-rose-50 text-rose-800",
  },
};

const SELLER_REPLY_PRESETS = [
  "Bhai 15k token JazzCash kar do, 3 buyers aa rahe hain",
  "CPID bilkul permanent hai, banking apps aur updates chalti hain",
  "Gari total genuine hai bas 2 piece minor shower hai",
];

function getBarColor(score) {
  if (score >= 75) return "bg-emerald-500";
  if (score >= 45) return "bg-amber-500";
  return "bg-rose-500";
}

function getVerificationHub(category) {
  if (category === "phone") {
    return {
      title: "Official Pakistan Phone Verification Hub",
      items: [
        {
          label: "PTA DIRBS IMEI Verification",
          href: "https://dirbs.pta.gov.pk/",
          note: "Check official PTA status online or SMS the 15-digit IMEI (*#06#) to 8484 before paying.",
        },
        {
          label: "Apple Coverage & Serial Check",
          href: "https://checkcoverage.apple.com/",
          note: "Verify iPhone purchase date, model, and warranty coverage against box & Settings.",
        },
      ],
    };
  }
  if (category === "car" || category === "bike") {
    return {
      title: "Official Pakistan Vehicle Excise Verification Hub",
      items: [
        {
          label: "Punjab Excise MTMIS",
          href: "https://mtmis.excise.punjab.gov.pk/",
          note: "Verify owner name, registration status, engine/chassis match, and token tax.",
        },
        {
          label: "Sindh Excise Online Verification",
          href: "https://excise.gos.pk/",
          note: "Check Karachi/Sindh vehicle tax and ownership records + CPLC clearance.",
        },
        {
          label: "Islamabad Excise & Taxation",
          href: "https://islamabadexcise.gov.pk/",
          note: "Confirm Islamabad ICT registration and smart card transfer eligibility.",
        },
      ],
    };
  }
  if (category === "laptop") {
    return {
      title: "Laptop Hardware & Warranty Verification Guide",
      items: [
        {
          label: "Manufacturer Serial Lookup",
          href: null,
          note: "Check Apple/Lenovo/Dell/HP support portal with the bottom-case serial to confirm specs & warranty.",
        },
        {
          label: "Battery & MDM Diagnostic Commands",
          href: null,
          note: "Windows: run `powercfg /batteryreport` in CMD. macOS: run `profiles status -type enrollment` in Terminal.",
        },
      ],
    };
  }
  return {
    title: "Pre-Purchase Verification Guide",
    items: [
      {
        label: "In-Person Meetup & CNIC Receipt",
        href: null,
        note: "Always inspect in a public place and verify serial numbers and seller CNIC before transferring cash.",
      },
    ],
  };
}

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
  const [copiedCoachIndex, setCopiedCoachIndex] = useState(-1);
  const [savingAction, setSavingAction] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  // Share state
  const [shareLoading, setShareLoading] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareError, setShareError] = useState("");

  // Live Negotiation Coach state
  const [sellerReplyInput, setSellerReplyInput] = useState("");
  const [coachLang, setCoachLang] = useState(auditRecord?.language || "en");
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState("");

  if (!auditRecord) return null;

  const { extraction, audit } = auditRecord;
  const scoreTone = getScoreTone(audit.dealScore);
  const sortedFlags = [...(audit.flags || [])].sort(
    (a, b) =>
      (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
  );
  const visualFindings = Array.isArray(extraction?.visualFindings)
    ? extraction.visualFindings
    : [];
  const marketSources = Array.isArray(auditRecord.marketSources)
    ? auditRecord.marketSources
    : [];
  const negotiationHistory = Array.isArray(auditRecord.negotiationHistory)
    ? auditRecord.negotiationHistory
    : [];
  const verificationHub = getVerificationHub(auditRecord.category);

  // Price bar position calculation
  const minBound =
    Math.min(audit.fairPriceMinPkr, auditRecord.askingPricePkr) * 0.9;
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

  async function ensureSharedLink() {
    if (auditRecord.isShared && auditRecord.shareToken) {
      return `${window.location.origin}/share/${auditRecord.shareToken}`;
    }
    const res = await fetch(`/api/audits/${auditRecord.id}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enable: true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.sharePath) {
      throw new Error(data?.error || "Unable to create share link.");
    }
    if (onUpdated) {
      onUpdated({
        ...auditRecord,
        isShared: data.isShared,
        shareToken: data.shareToken,
      });
    }
    return `${window.location.origin}${data.sharePath}`;
  }

  async function handleCopyShareLink() {
    setShareError("");
    setShareLoading(true);
    try {
      const url = await ensureSharedLink();
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2200);
    } catch (err) {
      setShareError(err.message || "Unable to copy share link.");
    } finally {
      setShareLoading(false);
    }
  }

  async function handleShareWhatsApp() {
    setShareError("");
    setShareLoading(true);
    try {
      const url = await ensureSharedLink();
      const landedMin = audit.landedCost?.trueLandedMinPkr ?? auditRecord.askingPricePkr;
      const text = `DealCheck PK Audit: ${auditRecord.title}\nDeal Score: ${audit.dealScore}/100 (${audit.verdict})\nAsking: ${formatPkr(auditRecord.askingPricePkr)} | True Cost: ${formatPkr(landedMin)}+\nFull Report: ${url}`;
      window.open(
        `https://wa.me/?text=${encodeURIComponent(text)}`,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (err) {
      setShareError(err.message || "Unable to open WhatsApp share.");
    } finally {
      setShareLoading(false);
    }
  }

  async function handleRevokeShare() {
    setShareError("");
    setShareLoading(true);
    try {
      const res = await fetch(`/api/audits/${auditRecord.id}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enable: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Unable to revoke share link.");
      }
      if (onUpdated) {
        onUpdated({
          ...auditRecord,
          isShared: false,
          shareToken: data.shareToken,
        });
      }
    } catch (err) {
      setShareError(err.message || "Unable to revoke share link.");
    } finally {
      setShareLoading(false);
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

  async function handleCopyCoachReply(text, index) {
    try {
      await navigator.clipboard.writeText(text || "");
      setCopiedCoachIndex(index);
      setTimeout(() => setCopiedCoachIndex(-1), 2000);
    } catch {
      setCoachError("Clipboard access was blocked by the browser.");
    }
  }

  async function handleCoachSubmit(e) {
    e.preventDefault();
    setCoachError("");
    const trimmed = sellerReplyInput.trim();
    if (trimmed.length < 2) {
      setCoachError("Paste the seller's WhatsApp reply first.");
      return;
    }

    setCoachLoading(true);
    try {
      const res = await fetch(`/api/audits/${auditRecord.id}/negotiate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sellerMessage: trimmed,
          language: coachLang,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detailMsg = data?.details?.[0]?.message;
        throw new Error(detailMsg || data?.error || "Unable to analyze reply.");
      }
      if (data?.audit && onUpdated) {
        onUpdated(data.audit);
      }
      setSellerReplyInput("");
    } catch (err) {
      setCoachError(err.message || "Unable to analyze seller reply.");
    } finally {
      setCoachLoading(false);
    }
  }

  const completedChecks = checklist.filter(Boolean).length;
  const breakdownItems = audit.scoreBreakdown
    ? [
        { label: "Price Fairness", value: audit.scoreBreakdown.priceFairness },
        {
          label: "Document / PTA Safety",
          value: audit.scoreBreakdown.documentSafety,
        },
        { label: "Seller Trust", value: audit.scoreBreakdown.sellerTrust },
        {
          label: "Condition Transparency",
          value: audit.scoreBreakdown.conditionTransparency,
        },
      ]
    : [];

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
              {(auditRecord.imageCount ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                  <Eye className="h-3 w-3" />
                  {auditRecord.imageCount} Vision{" "}
                  {auditRecord.imageCount === 1 ? "Image" : "Images"}
                </span>
              )}
              {auditRecord.hasAudio && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                  <Mic className="h-3 w-3" />
                  Voice Note
                </span>
              )}
              {(auditRecord.marketGrounded || marketSources.length > 0) && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <Globe className="h-3 w-3" />
                  Live Market Grounded
                </span>
              )}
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

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Checklist
            </button>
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

        {/* Share Audit Bar */}
        {auditRecord.id && (
          <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <Share2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Share Public Audit Card</span>
              {auditRecord.isShared && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  Public Link Active
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                disabled={shareLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Share Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                disabled={shareLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Share on WhatsApp
              </button>

              {auditRecord.isShared && (
                <button
                  type="button"
                  onClick={handleRevokeShare}
                  disabled={shareLoading}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Link2Off className="h-3.5 w-3.5" />
                  Revoke
                </button>
              )}
            </div>
            {shareError && (
              <p className="w-full text-xs text-rose-600">{shareError}</p>
            )}
          </div>
        )}

        {/* Fair Price Range Bar */}
        <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50 p-4">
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

        {/* Visual Score Breakdown */}
        {breakdownItems.length > 0 && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {breakdownItems.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    {metric.label}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {metric.value}/100
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${getBarColor(metric.value)}`}
                    style={{
                      width: `${Math.max(4, Math.min(100, metric.value))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {showWatchlistLink && (
          <div className="no-print mt-4 flex justify-end">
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

      {/* Live Market Grounding Sources Card */}
      {(auditRecord.marketGrounded || marketSources.length > 0) && (
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/30 p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-emerald-100 pb-2.5">
            <Globe className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Live Pakistani Market Grounding
            </h3>
          </div>
          {auditRecord.marketGroundingNote && (
            <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
              {auditRecord.marketGroundingNote}
            </p>
          )}
          {marketSources.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {marketSources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-medium text-emerald-800 shadow-sm hover:bg-emerald-50"
                >
                  {src.title}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Voice Note Transcript Card */}
      {auditRecord.hasAudio && auditRecord.audioTranscript && (
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/40 p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 pb-2.5">
            <Mic className="h-4 w-4 text-sky-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Voice Note Transcript Summary
            </h3>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
            {auditRecord.audioTranscript}
          </p>
        </div>
      )}

      {/* AI Vision Findings Card */}
      {visualFindings.length > 0 && (
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-indigo-100 pb-3">
            <Eye className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              AI Vision Findings (From Screenshots/Photos)
            </h3>
          </div>
          <ul className="mt-3 space-y-2">
            {visualFindings.map((finding, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-white/80 px-3.5 py-2.5 text-sm text-slate-800"
              >
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{finding}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* True Landed Cost Calculator Card */}
      {audit.landedCost && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                True Landed Cost Calculator (PKR)
              </h3>
            </div>
            <span className="text-xs font-medium text-slate-500">
              All-in ownership estimate
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">
                Seller Asking Price
              </span>
              <span className="font-semibold tabular-nums text-slate-900">
                {formatPkr(audit.landedCost.askingPricePkr)}
              </span>
            </div>

            {(audit.landedCost.hiddenCosts || []).map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-1 rounded-xl border border-amber-200/70 bg-amber-50/40 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    + {item.label}
                  </p>
                  <p className="text-xs text-slate-600">{item.reason}</p>
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-amber-800">
                  {item.minPkr === item.maxPkr
                    ? formatPkr(item.minPkr)
                    : `${formatPkr(item.minPkr)} – ${formatPkr(item.maxPkr)}`}
                </span>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
              <span className="text-sm font-semibold text-slate-900">
                Estimated True Total Cost
              </span>
              <span className="text-base font-bold tabular-nums text-emerald-800">
                {audit.landedCost.trueLandedMinPkr ===
                audit.landedCost.trueLandedMaxPkr
                  ? formatPkr(audit.landedCost.trueLandedMinPkr)
                  : `${formatPkr(audit.landedCost.trueLandedMinPkr)} – ${formatPkr(audit.landedCost.trueLandedMaxPkr)}`}
              </span>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {audit.landedCost.landedSummary}
          </p>
        </div>
      )}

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

      {/* Official PK Verification Hub */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            {verificationHub.title}
          </h3>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {verificationHub.items.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {item.label}
                </span>
                {item.href && (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.note}
              </p>
            </div>
          ))}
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
            className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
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

      {/* Live WhatsApp Negotiation Coach */}
      {auditRecord.id && (
        <div className="no-print rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-emerald-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Seller Replied? Live WhatsApp Coach
                </h3>
                <p className="text-xs text-slate-500">
                  Paste the seller&apos;s reply to fact-check excuses and get an
                  instant counter-reply
                </p>
              </div>
            </div>
            <select
              aria-label="Coach reply language"
              value={coachLang}
              onChange={(e) => setCoachLang(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none"
            >
              <option value="en">English Reply</option>
              <option value="ur-roman">Roman Urdu Reply</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SELLER_REPLY_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSellerReplyInput(preset)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
              >
                &ldquo;{preset}&rdquo;
              </button>
            ))}
          </div>

          <form onSubmit={handleCoachSubmit} className="space-y-2.5">
            {coachError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {coachError}
              </div>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                maxLength={2000}
                value={sellerReplyInput}
                onChange={(e) => setSellerReplyInput(e.target.value)}
                placeholder="Paste what the seller replied on WhatsApp..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
              />
              <button
                type="submit"
                disabled={coachLoading}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {coachLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5 text-emerald-400" />
                    Analyze Reply
                  </>
                )}
              </button>
            </div>
          </form>

          {negotiationHistory.length > 0 && (
            <div className="space-y-3 pt-2">
              {negotiationHistory.map((turn, idx) => {
                const alertCfg =
                  COACH_ALERT_STYLE[turn.riskAlert] ||
                  COACH_ALERT_STYLE.caution;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${alertCfg.classes}`}
                      >
                        {alertCfg.label} · {turn.tacticDetected}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateShort(turn.createdAt)}
                      </span>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Seller:{" "}
                      </span>
                      &ldquo;{turn.sellerMessage}&rdquo;
                    </div>

                    <p className="text-xs leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Fact-Check:{" "}
                      </span>
                      {turn.factCheck}
                    </p>

                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                          Suggested WhatsApp Reply
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyCoachReply(turn.suggestedReply, idx)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                        >
                          {copiedCoachIndex === idx ? (
                            <>
                              <Check className="h-3 w-3" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy Reply
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                        {turn.suggestedReply}
                      </p>
                    </div>

                    <p className="text-xs text-rose-700">
                      <span className="font-semibold">Walk-Away Trigger: </span>
                      {turn.walkAwayAdvice}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Watchlist Status, Personal Notes & AI Feedback */}
      <div className="no-print rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-5">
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
