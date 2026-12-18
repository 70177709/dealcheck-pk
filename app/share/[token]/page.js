import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mic,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import connectDB from "@/lib/db";
import { serializePublicSharedAudit } from "@/lib/auditHelpers";
import { formatDateShort, formatPkr, getScoreTone } from "@/lib/formatters";
import BrandLogo from "@/components/BrandLogo";
import { CategoryBadge, RiskBadge, VerdictBadge } from "@/components/RiskBadges";
import ListingAudit from "@/models/ListingAudit";

async function getSharedAuditByToken(token) {
  if (!token || typeof token !== "string" || token.length > 64) {
    return null;
  }
  await connectDB();
  const doc = await ListingAudit.findOne({
    shareToken: token,
    isShared: true,
  })
    .select("-userId -notes -negotiationHistory -feedback")
    .lean();

  return doc ? serializePublicSharedAudit(doc) : null;
}

export async function generateMetadata({ params }) {
  const { token } = await params;
  try {
    const shared = await getSharedAuditByToken(token);
    if (!shared) {
      return {
        title: "Shared Audit Not Found | DealCheck PK",
        description:
          "This DealCheck PK audit link is unavailable or has been revoked.",
      };
    }

    const { audit } = shared;
    const topFlag = audit.flags?.[0]?.title
      ? `Top Flag: ${audit.flags[0].title}`
      : "5-point inspection checklist & fair PKR benchmark";
    const title = `Deal Score ${audit.dealScore}/100 (${audit.verdict}) — ${shared.title} | DealCheck PK`;
    const description = `Asking ${formatPkr(shared.askingPricePkr)} vs Fair Range ${formatPkr(audit.fairPriceMinPkr)}–${formatPkr(audit.fairPriceMaxPkr)}. ${topFlag}`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch {
    return {
      title: "Shared Audit | DealCheck PK",
      description:
        "AI Used-Market Listing & Scam Auditor for OLX, PakWheels, and WhatsApp deals in Pakistan.",
    };
  }
}

async function SharedAuditContent({ params }) {
  const { token } = await params;
  const shared = await getSharedAuditByToken(token);
  if (!shared) {
    notFound();
  }

  const { audit, extraction } = shared;
  const scoreTone = getScoreTone(audit.dealScore);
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
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      {/* CTA Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Audited with DealCheck PK — Check Your Own OLX/PakWheels Deal Free
            </p>
            <p className="text-xs text-slate-600">
              Catch JV/CPID phone traps, hidden PTA tax, car meter reversals &amp;
              token-money scams before paying.
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          Audit a Listing Free
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Main Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={shared.category} />
              <RiskBadge riskLevel={audit.riskLevel} />
              <VerdictBadge verdict={audit.verdict} />
              {shared.marketGrounded && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <Globe className="h-3 w-3" />
                  Live Market Grounded
                </span>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {shared.title}
            </h1>
            <p className="text-xs text-slate-500">
              Audited {formatDateShort(shared.createdAt)} · Model:{" "}
              {shared.modelVersion} ({shared.promptVersion})
            </p>
          </div>

          <div
            className={`flex h-20 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border ${scoreTone.ring}`}
          >
            <span className="text-3xl font-bold tabular-nums leading-none">
              {audit.dealScore}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider">
              Deal Score
            </span>
          </div>
        </div>

        {/* Fair Price Summary */}
        <div className="mt-6 grid gap-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Seller Asking Price
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
              {formatPkr(shared.askingPricePkr)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Estimated Fair Market Range
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-emerald-700">
              {formatPkr(audit.fairPriceMinPkr)} –{" "}
              {formatPkr(audit.fairPriceMaxPkr)}
            </p>
          </div>
          <p className="border-t border-slate-200/80 pt-3 text-sm text-slate-700 sm:col-span-2">
            {audit.budgetFitNote}
          </p>
        </div>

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
                    className={`h-full rounded-full ${
                      metric.value >= 75
                        ? "bg-emerald-500"
                        : metric.value >= 45
                          ? "bg-amber-500"
                          : "bg-rose-500"
                    }`}
                    style={{
                      width: `${Math.max(4, Math.min(100, metric.value))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Voice Note Summary if present */}
      {shared.hasAudio && shared.audioTranscript && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Mic className="h-4 w-4 text-emerald-600" />
            Voice Note Summary
          </div>
          <p className="mt-2 text-sm text-slate-700">{shared.audioTranscript}</p>
        </div>
      )}

      {/* True Landed Cost */}
      {audit.landedCost && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Calculator className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              True Landed Cost Estimate (PKR)
            </h2>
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
              <span className="text-xs font-semibold tabular-nums text-amber-800">
                {item.minPkr === item.maxPkr
                  ? formatPkr(item.minPkr)
                  : `${formatPkr(item.minPkr)} – ${formatPkr(item.maxPkr)}`}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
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
          <p className="text-xs text-slate-600">{audit.landedCost.landedSummary}</p>
        </div>
      )}

      {/* Red Flags */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ShieldAlert className="h-4 w-4 text-rose-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Red Flags &amp; Risk Breakdown ({(audit.flags || []).length})
          </h2>
        </div>
        {(audit.flags || []).length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No major red flags detected. Complete the 5-point checklist below.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {audit.flags.map((flag, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {flag.severity}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {flag.title}
                  </h3>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">
                  {flag.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inspection Checklist */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h2 className="border-b border-slate-100 pb-3 text-sm font-semibold text-slate-900">
          5-Point Physical Inspection Checklist
        </h2>
        <ul className="mt-4 space-y-2.5">
          {(audit.inspectionChecklist || []).map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-sm text-slate-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Live Market Sources */}
      {(shared.marketGrounded || shared.marketSources?.length > 0) && (
        <div className="rounded-2xl border border-emerald-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Globe className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Live Market Grounding Sources
            </h2>
          </div>
          {shared.marketGroundingNote && (
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              {shared.marketGroundingNote}
            </p>
          )}
          {shared.marketSources?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {shared.marketSources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  {src.title}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PTA/Doc Info */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-xs text-slate-600 shadow-sm">
        <span className="font-semibold text-slate-900">
          Identified Model &amp; Doc Status:{" "}
        </span>
        {extraction?.itemModel} · {extraction?.ptaOrDocStatus}
      </div>
    </main>
  );
}

export default function PublicSharePage({ params }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <BrandLogo href="/" subtitle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Try DealCheck PK Free
          </Link>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-12">
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        }
      >
        <SharedAuditContent params={params} />
      </Suspense>
    </div>
  );
}
