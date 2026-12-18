"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookmarkCheck,
  GitCompareArrows,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  X,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const AppSessionContext = createContext({
  user: null,
  quotaUsed: 0,
  quotaLimit: 20,
  refreshSession: async () => {},
});

export function useAppSession() {
  return useContext(AppSessionContext);
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analyze", label: "New Audit", icon: PlusCircle },
  { href: "/watchlist", label: "Watchlist", icon: BookmarkCheck },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/settings", label: "Settings", icon: Settings },
];

function AppShellInner({ children }) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [quotaUsed, setQuotaUsed] = useState(0);
  const [quotaLimit, setQuotaLimit] = useState(20);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const refreshSession = useCallback(async () => {
    try {
      const [meRes, statsRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/stats", { cache: "no-store" }),
      ]);

      if (meRes.status === 401 || !meRes.ok) {
        router.replace("/login");
        return;
      }

      const meData = await meRes.json();
      setUser(meData.user || null);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (statsData?.kpis) {
          setQuotaUsed(statsData.kpis.todayQuotaUsed ?? 0);
          setQuotaLimit(statsData.kpis.dailyQuotaLimit ?? 20);
        }
      }
    } catch {
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }),
      fetch("/api/stats", { cache: "no-store" }),
    ])
      .then(async ([meRes, statsRes]) => {
        if (!active) return;
        if (meRes.status === 401 || !meRes.ok) {
          router.replace("/login");
          return;
        }

        const meData = await meRes.json();
        setUser(meData.user || null);

        if (statsRes.ok) {
          const statsData = await statsRes.json();
          if (statsData?.kpis) {
            setQuotaUsed(statsData.kpis.todayQuotaUsed ?? 0);
            setQuotaLimit(statsData.kpis.dailyQuotaLimit ?? 20);
          }
        }
      })
      .catch(() => {
        if (active) router.replace("/login");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          <span className="text-sm font-medium text-slate-600">
            Loading DealCheck PK...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const quotaPct = Math.min(100, Math.round((quotaUsed / quotaLimit) * 100));

  return (
    <AppSessionContext.Provider
      value={{ user, quotaUsed, quotaLimit, refreshSession }}
    >
      <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white">
          <div className="flex h-16 items-center border-b border-slate-100 px-5">
            <BrandLogo href="/dashboard" subtitle />
          </div>

          <nav className="flex-1 space-y-1 px-3 py-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-emerald-400" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Quota & User Footer */}
          <div className="border-t border-slate-100 p-4 space-y-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Daily AI Quota</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {quotaUsed} / {quotaLimit} today
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${
                    quotaUsed >= quotaLimit ? "bg-rose-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user.name}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {user.city ? `${user.city} · ` : ""}
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Sign out"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <BrandLogo href="/dashboard" />
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-700">
              {quotaUsed}/{quotaLimit} today
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Slide-Down Menu */}
        {mobileMenuOpen && (
          <div className="border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
            <nav className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-slate-900 text-white"
                        : "bg-slate-50 text-slate-700"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0 pb-20 lg:pb-10">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </div>

        {/* Mobile Bottom Nav */}
        <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-slate-200/80 bg-white/95 py-2 backdrop-blur-md lg:hidden">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                  isActive ? "text-slate-900" : "text-slate-500"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-emerald-600" : "text-slate-400"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </AppSessionContext.Provider>
  );
}

export default function AppShell({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-sm">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            <span className="text-sm font-medium text-slate-600">
              Loading DealCheck PK...
            </span>
          </div>
        </div>
      }
    >
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}
