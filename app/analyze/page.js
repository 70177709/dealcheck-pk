"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Mic,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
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
const MAX_AUDIO_SECONDS = 30;
const MAX_AUDIO_BASE64_CHARS = 2_000_000;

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

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.split(",")[1] || "";
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read recorded audio."));
    reader.readAsDataURL(blob);
  });
}

function pickSupportedAudioMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

function AnalyzeWorkspace() {
  const { user, quotaUsed, quotaLimit, refreshSession } = useAppSession();
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);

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

  // Voice Note state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioClip, setAudioClip] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [loadingStage, setLoadingStage] = useState(1);
  const [error, setError] = useState("");
  const [auditResult, setAuditResult] = useState(null);

  useEffect(() => {
    if (!submitting) return;
    const t1 = setTimeout(() => setLoadingStage(2), 2500);
    const t2 = setTimeout(() => setLoadingStage(3), 5500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [submitting]);

  useEffect(() => {
    if (!recording) return;
    const interval = setInterval(() => {
      setRecordSeconds((prev) => {
        if (prev + 1 >= MAX_AUDIO_SECONDS) {
          if (
            mediaRecorderRef.current &&
            mediaRecorderRef.current.state === "recording"
          ) {
            mediaRecorderRef.current.stop();
          }
          return MAX_AUDIO_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [recording]);

  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioClip?.previewUrl) {
        URL.revokeObjectURL(audioClip.previewUrl);
      }
    };
  }, [audioClip?.previewUrl]);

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

  async function startRecording() {
    setError("");
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Voice recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setRecording(false);
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        const resolvedMime =
          (recorder.mimeType || mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(audioChunksRef.current, { type: resolvedMime });
        if (blob.size === 0) return;

        try {
          const base64 = await blobToBase64(blob);
          if (base64.length > MAX_AUDIO_BASE64_CHARS) {
            setError("Voice note exceeds 1.5MB limit. Please record a shorter clip.");
            return;
          }
          const previewUrl = URL.createObjectURL(blob);
          setAudioClip({
            mimeType: resolvedMime,
            data: base64,
            previewUrl,
            sizeKb: Math.round((base64.length * 3) / 4 / 1024),
          });
        } catch (err) {
          setError(err.message || "Unable to process voice note.");
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordSeconds(0);
      if (audioClip?.previewUrl) {
        URL.revokeObjectURL(audioClip.previewUrl);
      }
      setAudioClip(null);
      recorder.start();
      setRecording(true);
    } catch {
      setError(
        "Microphone permission was denied. Allow mic access to record a voice note."
      );
    }
  }

  function stopRecording() {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }
  }

  function deleteAudioClip() {
    if (audioClip?.previewUrl) {
      URL.revokeObjectURL(audioClip.previewUrl);
    }
    setAudioClip(null);
    setRecordSeconds(0);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const hasImages = images.length > 0;
    const hasAudio = Boolean(audioClip);
    const hasMedia = hasImages || hasAudio;

    const trimmedTitle = title.trim();
    const trimmedRaw = rawText.trim();
    const askingNum = askingPricePkr.trim() ? Number(askingPricePkr) : null;
    const budgetNum = userBudgetPkr.trim() ? Number(userBudgetPkr) : null;

    if (!hasMedia) {
      if (trimmedTitle.length < 3) {
        setError(
          "Listing title must be at least 3 characters (or attach a screenshot / voice note)."
        );
        return;
      }
      if (askingNum === null || !Number.isFinite(askingNum) || askingNum <= 0) {
        setError(
          "Asking price must be a positive PKR amount (or attach a screenshot / voice note)."
        );
        return;
      }
      if (trimmedRaw.length < 15) {
        setError(
          "Listing description must be at least 15 characters (or attach a screenshot / voice note)."
        );
        return;
      }
    } else {
      if (trimmedTitle.length > 0 && trimmedTitle.length < 3) {
        setError("Title must be at least 3 characters or left blank.");
        return;
      }
      if (
        askingNum !== null &&
        (!Number.isFinite(askingNum) || askingNum <= 0)
      ) {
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
          audio: audioClip
            ? { mimeType: audioClip.mimeType, data: audioClip.data }
            : null,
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
  const hasMedia = hasImages || Boolean(audioClip);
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
            Paste an ad, upload screenshots/photos, or record an Urdu/English
            voice note for 3-stage grounded Gemini analysis.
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

          {/* Multimodal Upload + Voice Note Zone */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700">
                Screenshots / Photos (Optional, max 3)
              </label>
              {hasImages && (
                <span className="text-[11px] font-medium tabular-nums text-emerald-700">
                  {images.length}/3 · {totalKb} KB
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
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition ${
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
              <div className="grid grid-cols-3 gap-2">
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

            {/* Voice Note Recorder */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">
                  Voice Note (Urdu / English, max 30s)
                </span>
                {!recording && !audioClip && (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50"
                  >
                    <Mic className="h-3.5 w-3.5 text-emerald-600" />
                    Record Voice Note
                  </button>
                )}
                {recording && (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Stop ({recordSeconds}s / {MAX_AUDIO_SECONDS}s)
                  </button>
                )}
              </div>

              {audioClip && (
                <div className="mt-2.5 space-y-2">
                  <audio
                    controls
                    src={audioClip.previewUrl}
                    className="h-9 w-full"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="tabular-nums">
                      Recorded clip · {audioClip.sizeKb} KB
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={startRecording}
                        className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Re-record
                      </button>
                      <button
                        type="button"
                        onClick={deleteAudioClip}
                        className="inline-flex items-center gap-1 font-medium text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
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
              Listing Title {hasMedia && "(Optional — AI extracts if blank)"}
            </label>
            <input
              id="title"
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                hasMedia
                  ? "Optional: auto-extracted from media"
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
                Asking Price (PKR) {hasMedia && "(Opt.)"}
              </label>
              <input
                id="askingPricePkr"
                type="number"
                min={1}
                value={askingPricePkr}
                onChange={(e) => setAskingPricePkr(e.target.value)}
                placeholder={hasMedia ? "Auto-read" : "245000"}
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
                {hasMedia && "(Optional with media)"}
              </label>
              <span className="text-[11px] tabular-nums text-slate-400">
                {rawText.length} / 6000
              </span>
            </div>
            <textarea
              id="rawText"
              rows={5}
              maxLength={6000}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                hasMedia
                  ? "Optional extra context, or leave blank to audit directly from your screenshots / voice note..."
                  : "Paste the complete ad text, specs, condition claims, PTA/registration notes, and seller messages..."
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || recording || quotaUsed >= quotaLimit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                Running 3-Stage Grounded Audit...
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
                Step 1/3: Extracting text, vision clues &amp; voice note...
              </div>
              <div
                className={`flex items-center gap-2 text-xs font-medium ${
                  loadingStage === 2
                    ? "text-emerald-900"
                    : loadingStage > 2
                      ? "text-emerald-800"
                      : "text-slate-400"
                }`}
              >
                {loadingStage === 2 ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                ) : loadingStage > 2 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />
                )}
                Step 2/3: Checking live PK market prices via Google Search...
              </div>
              <div
                className={`flex items-center gap-2 text-xs font-medium ${
                  loadingStage === 3 ? "text-emerald-900" : "text-slate-400"
                }`}
              >
                {loadingStage === 3 ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />
                )}
                Step 3/3: Computing landed cost, checklist &amp; counter-offer...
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
            <div className="flex min-h-[520px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <ShieldCheck className="h-6 w-6 text-emerald-600" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Your Audit Report Appears Here
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-500">
                Upload screenshots, record an Urdu/English voice note, or paste
                a listing to get a live market-grounded score, true landed PKR
                cost, WhatsApp share link, and live negotiation coaching.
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
