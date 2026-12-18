"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import AppShell, { useAppSession } from "@/components/AppShell";

function SettingsContent() {
  const { user, refreshSession } = useAppSession();

  const [name, setName] = useState(() => user?.name || "");
  const [city, setCity] = useState(() => user?.city || "");
  const [preferredLanguage, setPreferredLanguage] = useState(
    () => user?.preferredLanguage || "en"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          city: city.trim(),
          preferredLanguage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const firstDetail = data?.details?.[0]?.message;
        throw new Error(firstDetail || data?.error || "Unable to save settings.");
      }

      await refreshSession();
      setSuccess("Profile settings saved.");
    } catch (err) {
      setError(err.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Manage your profile details and default AI audit output language.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-5"
      >
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {success}
          </div>
        )}

        <div>
          <label
            htmlFor="settings-email"
            className="block text-xs font-medium text-slate-500"
          >
            Account Email
          </label>
          <input
            id="settings-email"
            type="email"
            disabled
            value={user?.email || ""}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="settings-name"
            className="block text-xs font-medium text-slate-700"
          >
            Full Name
          </label>
          <input
            id="settings-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-city"
              className="block text-xs font-medium text-slate-700"
            >
              City
            </label>
            <input
              id="settings-city"
              type="text"
              maxLength={80}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Lahore, Karachi, Islamabad"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="settings-lang"
              className="block text-xs font-medium text-slate-700"
            >
              Preferred Audit Language
            </label>
            <select
              id="settings-lang"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400"
            >
              <option value="en">English</option>
              <option value="ur-roman">Roman Urdu</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 text-emerald-400" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsContent />
    </AppShell>
  );
}
