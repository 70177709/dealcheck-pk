export const CATEGORY_OPTIONS = [
  { value: "phone", label: "Phone & Tablet" },
  { value: "car", label: "Car" },
  { value: "laptop", label: "Laptop" },
  { value: "bike", label: "Motorbike" },
  { value: "other", label: "Other" },
];

export const CATEGORY_LABEL_MAP = Object.fromEntries(
  CATEGORY_OPTIONS.map((c) => [c.value, c.label])
);

export const STATUS_OPTIONS = [
  { value: "watching", label: "Watching" },
  { value: "messaged", label: "Messaged" },
  { value: "inspected", label: "Inspected" },
  { value: "bought", label: "Bought" },
  { value: "skipped", label: "Skipped" },
];

export const STATUS_BADGE_MAP = {
  watching: "bg-slate-100 text-slate-700 border-slate-200",
  messaged: "bg-sky-50 text-sky-700 border-sky-200",
  inspected: "bg-indigo-50 text-indigo-700 border-indigo-200",
  bought: "bg-emerald-50 text-emerald-700 border-emerald-200",
  skipped: "bg-slate-100 text-slate-500 border-slate-200",
};

export const RISK_BADGE_MAP = {
  low: {
    label: "Low Risk",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  medium: {
    label: "Medium Risk",
    classes: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-500",
  },
  high: {
    label: "High Risk",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
};

export const VERDICT_BADGE_MAP = {
  "Great Deal": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Fair Price": "bg-sky-50 text-sky-700 border-sky-200",
  Overpriced: "bg-amber-50 text-amber-700 border-amber-200",
  "High Risk": "bg-rose-50 text-rose-700 border-rose-200",
};

export function formatPkr(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "PKR 0";
  return `PKR ${Math.round(num).toLocaleString("en-PK")}`;
}

export function formatCompactPkr(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "0";
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)}k`;
  }
  return String(Math.round(num));
}

export function formatDateShort(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getScoreTone(score) {
  if (score >= 75) {
    return {
      ring: "border-emerald-200 bg-emerald-50 text-emerald-700",
      bar: "bg-emerald-500",
    };
  }
  if (score >= 45) {
    return {
      ring: "border-amber-200 bg-amber-50 text-amber-700",
      bar: "bg-amber-500",
    };
  }
  return {
    ring: "border-rose-200 bg-rose-50 text-rose-700",
    bar: "bg-rose-500",
  };
}
