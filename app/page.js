"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MessageSquareText,
  Scale,
  SearchCheck,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export default function LandingPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleDemoLaunch() {
    setDemoError("");
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || "Unable to launch demo right now.");
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setDemoError(err.message || "Unable to launch demo right now.");
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <BrandLogo href="/" subtitle />
          <div className="flex items-center gap-2.5">
            {checkingAuth ? (
              <span className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" />
            ) : user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
                >
                  Start Free Audit
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-xs font-medium text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Built for OLX, PakWheels, FB Marketplace &amp; WhatsApp Deals
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
              Audit Any OLX, PakWheels, or WhatsApp Listing Before You Pay.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Catch JV sim-locks, CPID patched IMEIs, hidden PTA tax, meter
              reversals, and token-money scams in seconds — complete with a fair
              PKR benchmark, 5-point inspection checklist, and ready-to-send
              WhatsApp counter-offer.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {user ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                  >
                    Start Free Audit
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleDemoLaunch}
                    disabled={demoLoading}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {demoLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                        Launching Demo...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-emerald-600" />
                        Try Live Demo (1-Click)
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

            {demoError && (
              <p className="text-sm font-medium text-rose-600">{demoError}</p>
            )}

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                English &amp; Roman Urdu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                20 Free AI Audits / Day
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                No Credit Card Needed
              </span>
            </div>
          </div>

          {/* Visual Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    High Risk · Scam Traps Caught
                  </span>
                  <h2 className="mt-2.5 text-base font-semibold text-slate-900">
                    iPhone 15 Pro 256GB — &ldquo;10/10 Lush, JV, Leaving
                    Tomorrow&rdquo;
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Sample Audit Output · Hafeez Centre / OLX Listing
                  </p>
                </div>
                <div className="flex flex-col items-center rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-rose-700">
                  <span className="text-2xl font-bold tabular-nums leading-none">
                    28
                  </span>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider">
                    Deal Score
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Seller Asking
                  </p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
                    PKR 245,000
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Fair JV Market Value
                  </p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-emerald-700">
                    PKR 175,000 – 195,000
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-100 bg-rose-50/50 p-3">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      JV Sim-Locked + Non-PTA Tax Burden
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Chip-locked unit priced like factory-unlocked; FBR PTA
                      approval adds PKR 135k+.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50/50 p-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      100% Battery Health &amp; Travel Urgency Flag
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Run 3uTools cycle verification and inspect True Tone /
                      Face ID before paying.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Generated WhatsApp Counter-Offer
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  &ldquo;Salam brother, since this is JV sim-locked, non-PTA,
                  and kit only, market value is PKR 180k–190k. If 3uTools passes
                  all checks, I can offer PKR 185,000 cash today.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step Pipeline Strip */}
        <section className="mt-20">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              2-Stage Chained AI Pipeline
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              How DealCheck PK Protects Every PKR
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <SearchCheck className="h-5 w-5 text-emerald-400" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                1. Extract Traps &amp; Slang
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Parses messy Urdu-English ads to expose JV/CPID patches,
                showered paint, meter reversals, missing documents, and urgency
                pressure.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Scale className="h-5 w-5 text-emerald-400" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                2. Fair Price Benchmark
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Compares the seller&apos;s ask against realistic Pakistani
                market ranges, your budget, and your own past category audits.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <ClipboardCheck className="h-5 w-5 text-emerald-400" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                3. Inspect &amp; Counter-Offer
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Gives you an interactive 5-step physical checklist and a
                one-click WhatsApp counter-offer in English or Roman Urdu.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-6 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <MessageSquareText className="h-5 w-5 text-emerald-600" />
              <p className="text-sm text-slate-700">
                Want to explore pre-loaded OLX &amp; PakWheels scam audits right
                now?
              </p>
            </div>
            {user ? (
              <Link
                href="/dashboard"
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Open Dashboard →
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleDemoLaunch}
                disabled={demoLoading}
                className="shrink-0 text-sm font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-60"
              >
                {demoLoading ? "Loading..." : "Launch Instant Demo →"}
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
