import {
  CATEGORY_LABEL_MAP,
  RISK_BADGE_MAP,
  STATUS_BADGE_MAP,
  VERDICT_BADGE_MAP,
} from "@/lib/formatters";

export function RiskBadge({ riskLevel }) {
  const cfg = RISK_BADGE_MAP[riskLevel] || RISK_BADGE_MAP.medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function VerdictBadge({ verdict }) {
  const classes =
    VERDICT_BADGE_MAP[verdict] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      {verdict}
    </span>
  );
}

export function StatusBadge({ status }) {
  const classes =
    STATUS_BADGE_MAP[status] || "bg-slate-100 text-slate-700 border-slate-200";
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : "Watching";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      {label}
    </span>
  );
}

export function CategoryBadge({ category }) {
  const label = CATEGORY_LABEL_MAP[category] || category;
  return (
    <span className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
      {label}
    </span>
  );
}
