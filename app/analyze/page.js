"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import AppShell, { useAppSession } from "@/components/AppShell";
import AuditReportView from "@/components/AuditReportView";
import { CATEGORY_OPTIONS } from "@/lib/formatters";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGES = 3;
const MAX_WIDTH = 1280;
const JPEG_QUALITY = 0.75;
const MAX_TOTAL_BASE64_BYTES = 2_000_000;

const SAMPLE_PRESETS = [
  {
    label: "iPhone 15 Pro JV Trap",
    category: "phone",
    title: "iPhone 15 Pro 256GB Natural Titanium - Urgent Sale",
    askingPricePkr: "245000",
    userBudgetPkr: "230000",
    rawText:
      "iPhone 15 Pro 256GB Natural Titanium 10/10 lush condition, battery health 100%, JV chip included works on all sims smoothly, non PTA. Kit only no box. Leaving for Dubai tomorrow so urgent sale, only serious buyers message, first come first served.",
  },
  {
    label: "Civic 2018 Token-Money Scam",
    category: "car",
    title: "Honda Civic Oriel 2018 White - Urgent Army Officer Sale",
    askingPricePkr: "4450000",
    userBudgetPkr: "4600000",
    rawText:
      "Honda Civic Oriel 2018 white, only 38,000 km driven, minor 2-3 piece shower for fresh look, non accidental guarantee. I am army officer posted in Quetta, car is in Lahore with cousin. Send 50,000 token money via JazzCash to hold car and finalize today.",
  },
  {
    label: "MacBook Air M2 Clean Deal",
    category: "laptop",
    title: "Apple MacBook Air M2 13.6-inch 8GB/256GB Box Pack",
    askingPricePkr: "215000",
    userBudgetPkr: "225000",
    rawText:
      "MacBook Air M2 13.6 inch Starlight, 8GB RAM 256GB SSD. Battery cycle count only 34 (99% health). Original box, serial matching, Apple 30W MagSafe charger included. Zero dents or repairs, used for university assignments in DHA Phase 5 Lahore. Face to face deal only.",
  },
];

function compressImageToJpeg(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let targetWidth = img.width;
        let targetHeight = img.height;
        if (targetWidth > MAX_WIDTH) {
          targetHeight = Math.round((img.height * MAX_WIDTH) / targetWidth);
          targetWidth = MAX_WIDTH;
        }

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Canvas compression is unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        const base64 = dataUrl.split(",")[1] || "";
        URL.revokeObjectURL(objectUrl);

        resolve({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: "image/jpeg",
          data: base64,
          previewUrl: dataUrl,
          sizeKb: Math.round((base64.length * 3) / 4 / 1024),
        });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not read image "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

function AnalyzeWorkspace() {
  const { user, quotaUsed, quotaLimit, refreshSession } = useAppSession();
  const fileInputRef = useRef(null);

  const [category, setCategory] = useState("phone");
  const [title, setTitle] = useState("");
  const [askingPricePkr, setAskingPricePkr] = useState("");
  const [userBudgetPkr, setUserBudgetPkr] = useState("");
  const [language, setLanguage] = useState(
    () => user?.preferredLanguage || "en"
  );
  const [rawText, setRawText] = useState("");
  const [images, setImages] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [loadingStage, setLoadingStage] = useState(1);
  const [error, setError] = useState("");
  const [auditResult, setAuditResult] = useState(null);

  useEffect(() => {
    if (!submitting) return;
    const timer = setTimeout(() => {
      setLoadingStage(2);
    }, 3200);
    return () => clearTimeout(timer);
  }, [submitting]);

  function applyPreset(preset) {
    setError("");
    setCategory(preset.category);
    setTitle(preset.title);
    setAskingPricePkr(preset.askingPricePkr);
    setUserBudgetPkr(preset.userBudgetPkr);
    setRawText(preset.rawText);
  }

  async function handleFilesSelected(fileList) {
    if (!fileList || fileList.length === 0) return;
    setError("");

    const remainingSlots = MAX_IMAGES - images.length;
    if (remainingSlots <= 0) {
      setError(`You can attach at most ${MAX_IMAGES} images.`);
      return;
    }

    const candidates = Array.from(fileList).slice(0, remainingSlots);
    const compressedList = [];

    for (const file of candidates) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError("Only JPG, PNG, and WebP images are supported.");
        continue;
      }
      try {
        const compressed = await compressImageToJpeg(file);
        compressedList.push(compressed);
      } catch (err) {
        setError(err.message || "Failed to compress image.");
      }
    }

    if (compressedList.length === 0) return;

    const combined = [...images, ...compressedList].slice(0, MAX_IMAGES);
    const totalBytes = combined.reduce(
      (sum, item) => sum + Math.round((item.data.length * 3) / 4),
      0
    );

    if (totalBytes > MAX_TOTAL_BASE64_BYTES) {
      setError(
        "Total compressed image size exceeds 2MB. Please remove an image or upload smaller screenshots."
      );
      return;
    }

    setImages(combined);
  }

  function removeImage(id) {
    setImages((prev) => prev.filter((img) => img.id !== id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const hasImages = images.length > 0;
    const trimmedTitle = title.trim();
    const trimmedRaw = rawText.trim();
    const askingNum = askingPricePkr.trim() ? Number(askingPricePkr) : null;
    const budgetNum = userBudgetPkr.trim() ? Number(userBudgetPkr) : null;

    if (!hasImages) {
      if (trimmedTitle.length < 3) {
        setError("Listing title must be at least 3 characters (or attach a screenshot).");
        return;
      }
      if (askingNum === null || !Number.isFinite(askingNum) || askingNum <= 0) {
        setError("Asking price must be a positive PKR amount (or attach a screenshot).");
        return;
      }
      if (trimmedRaw.length < 15) {
        setError("Listing description must be at least 15 characters (or attach a screenshot).");
        return;
      }
    } else {
      if (trimmedTitle.length > 0 && trimmedTitle.length < 3) {
        setError("Title must be at least 3 characters or left blank.");
        return;
      }
      if (askingNum !== null && (!Number.isFinite(askingNum) || askingNum <= 0)) {
        setError("Asking price must be a positive PKR amount or left blank.");
        return;
      }
    }

    if (budgetNum !== null && (!Number.isFinite(budgetNum) || budgetNum <= 0)) {
      setError("Your budget must be a positive PKR amount or left blank.");
      return;
    }

    setLoadingStage(1);
    setSubmitting(true);
    try {
      const res = await fetch("/api/audits/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title: trimmedTitle,
          askingPricePkr: askingNum,
          userBudgetPkr: budgetNum,
          language,
          rawText: trimmedRaw,
          images: images.map((img) => ({
            mimeType: img.mimeType,
            data: img.data,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detailMsg = data?.details?.[0]?.message;
        setError(detailMsg || data?.error || "Unable to analyze listing.");
        return;
      }

      setAuditResult(data.audit || null);
      await refreshSession();
    } catch {
      setError("Network error while running AI audit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const hasImages = images.length > 0;
  const totalKb = images.reduce((sum, i) => sum + i.sizeKb, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI Listing Auditor
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Paste an ad or upload up to 3 screenshots/photos (OLX, WhatsApp,
            iPhone About screen, or car photos) for multimodal Gemini analysis.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold tabular-nums text-slate-700 shadow-sm">
          Quota: {quotaUsed} / {quotaLimit} used today
        </span>
      </div>

      {/* Preset Chips */}
      <div className="no-print flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">
          Try a sample ad:
        </span>
        {SAMPLE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => applyPreset(preset)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
          >
            <Sparkles className="h-3 w-3 text-emerald-600" />
            {preset.label}
          </button>
        ))}
      </div>

      {/* 2-Column Workspace */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Input Form */}
        <form
          onSubmit={handleSubmit}
          className="no-print rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4 lg:col-span-5"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Multimodal Upload Zone */}
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700">
                Screenshots / Photos (Optional, max 3)
              </label>
              {hasImages && (
                <span className="text-[11px] font-medium tabular-nums text-emerald-700">
                  {images.length}/3 · {totalKb} KB compressed
                </span>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFilesSelected(e.dataTransfer?.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition ${
                dragActive
                  ? "border-emerald-500 bg-emerald-50/70"
                  : "border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
              <ImagePlus className="h-5 w-5 text-emerald-600" />
              <p className="mt-1.5 text-xs font-medium text-slate-700">
                Drop OLX, WhatsApp, or iPhone About screenshots here
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Auto-compressed client-side · JPG, PNG, WebP
              </p>
            </div>

            {hasImages && (
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImage(img.id);
                      }}
                      aria-label={`Remove ${img.name}`}
                      className="absolute right-1 top-1 rounded-full bg-slate-900/80 p-1 text-white transition hover:bg-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <span className="block truncate bg-white/90 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-600">
                      {img.sizeKb} KB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="category"
                className="block text-xs font-medium text-slate-700"
              >
                Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="language"
                className="block text-xs font-medium text-slate-700"
              >
                Output Language
              </label>
              <select
                id="language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400"
              >
                <option value="en">English</option>
                <option value="ur-roman">Roman Urdu</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="title"
              className="block text-xs font-medium text-slate-700"
            >
              Listing Title {hasImages && "(Optional — AI extracts if blank)"}
            </label>
            <input
              id="title"
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                hasImages
                  ? "Optional: auto-extracted from screenshot"
                  : "e.g. iPhone 15 Pro 256GB Non-PTA"
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="askingPricePkr"
                className="block text-xs font-medium text-slate-700"
              >
                Asking Price (PKR) {hasImages && "(Opt.)"}
              </label>
              <input
                id="askingPricePkr"
                type="number"
                min={1}
                value={askingPricePkr}
                onChange={(e) => setAskingPricePkr(e.target.value)}
                placeholder={hasImages ? "Auto-read" : "245000"}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="userBudgetPkr"
                className="block text-xs font-medium text-slate-700"
              >
                Your Budget (Optional)
              </label>
              <input
                id="userBudgetPkr"
                type="number"
                min={1}
                value={userBudgetPkr}
                onChange={(e) => setUserBudgetPkr(e.target.value)}
                placeholder="230000"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="rawText"
                className="block text-xs font-medium text-slate-700"
              >
                Listing Description / Seller Chat{" "}
                {hasImages && "(Optional with image)"}
              </label>
              <span className="text-[11px] tabular-nums text-slate-400">
                {rawText.length} / 6000
              </span>
            </div>
            <textarea
              id="rawText"
              rows={6}
              maxLength={6000}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                hasImages
                  ? "Optional extra context, or leave blank to audit directly from your screenshots..."
                  : "Paste the complete ad text, specs, condition claims, PTA/registration notes, and seller messages..."
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || quotaUsed >= quotaLimit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                Running Multimodal AI Audit...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-emerald-400" />
                Run Deal &amp; Scam Audit
              </>
            )}
          </button>

          {submitting && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-900">
                {loadingStage === 1 ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
                Step 1/2: Extracting slang, visual clues &amp; PTA/doc traps...
              </div>
              <div
                className={`flex items-center gap-2 text-xs font-medium ${
                  loadingStage === 2 ? "text-emerald-900" : "text-slate-400"
                }`}
              >
                {loadingStage === 2 ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />
                )}
                Step 2/2: Calculating fair price, landed cost &amp; counter-offer...
              </div>
            </div>
          )}
        </form>

        {/* Right: Live Audit Report */}
        <div className="lg:col-span-7">
          {auditResult ? (
            <AuditReportView
              key={auditResult.id}
              auditRecord={auditResult}
              onUpdated={setAuditResult}
              showWatchlistLink
            />
          ) : (
            <div className="flex min-h-[500px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <ShieldCheck className="h-6 w-6 text-emerald-600" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Your Audit Report Appears Here
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-500">
                Upload screenshots (OLX, WhatsApp chats, iPhone About screen) or
                paste listing text to get a deal score, true landed PKR cost,
                official PK verification links, and live negotiation coaching.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AnalyzePage() {
  return (
    <AppShell>
      <AnalyzeWorkspace />
    </AppShell>
  );
}
