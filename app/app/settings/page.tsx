"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("5000");
  const [reminderTime, setReminderTime] = useState("21:00");
  const [currency, setCurrency] = useState("NPR");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch("/api/user");
        const data = await res.json();
        if (data.user) {
          setName(data.user.name ?? "");
          setBudget(String(data.user.weeklyBudget ?? 5000));
          setReminderTime(data.user.reminderTime ?? "21:00");
          setCurrency(data.user.currency ?? "NPR");
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    fetchUser();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          weeklyBudget: Number(budget),
          reminderTime,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to save");
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } catch {
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-dvh">
        <span className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-5">
      <div className="pt-2">
        <h1 className="text-xl font-bold text-gray-900">Settings</h1>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Profile
          </h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[48px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Currency</label>
            <div className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base bg-gray-50 text-gray-500 min-h-[48px] flex items-center">
              {currency}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Budget & Reminders
          </h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Weekly Budget ({currency})
            </label>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="5000"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[48px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Daily Reminder Time
            </label>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[48px]"
            />
          </div>
        </div>

        {error && (
          <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2">{error}</p>
        )}
        {success && (
          <p className="text-green-600 text-sm bg-green-50 rounded-xl px-4 py-2">
            ✓ Settings saved
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-green-600 text-white rounded-xl py-3.5 font-semibold min-h-[48px] disabled:opacity-50 transition-all hover:bg-green-700 active:scale-95"
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            "Save Changes"
          )}
        </button>
      </form>

      {/* Logout */}
      <div className="bg-white rounded-2xl shadow-sm p-5">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Account
        </h2>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full bg-red-50 text-red-600 border border-red-100 rounded-xl py-3 font-semibold min-h-[48px] disabled:opacity-50 transition-all hover:bg-red-100 active:scale-95"
        >
          {loggingOut ? "Logging out..." : "Log Out"}
        </button>
      </div>

      <div className="text-center pb-4">
        <p className="text-xs text-gray-400">Spendly v1.0 · Made with 💚</p>
      </div>
    </div>
  );
}
