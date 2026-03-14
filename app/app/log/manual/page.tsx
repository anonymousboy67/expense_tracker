"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = [
  { key: "food", emoji: "🍱", label: "Food" },
  { key: "transport", emoji: "🚌", label: "Transport" },
  { key: "personal_care", emoji: "🧴", label: "Personal" },
  { key: "oral_care", emoji: "🦷", label: "Oral" },
  { key: "health", emoji: "💊", label: "Health" },
  { key: "entertainment", emoji: "🎬", label: "Fun" },
  { key: "shopping", emoji: "🛍️", label: "Shopping" },
  { key: "utilities", emoji: "⚡", label: "Utilities" },
  { key: "stationery", emoji: "✏️", label: "Stationery" },
  { key: "beverages", emoji: "☕", label: "Beverages" },
  { key: "education", emoji: "📚", label: "Education" },
  { key: "other", emoji: "📦", label: "Other" },
];

export default function ManualLogPage() {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("food");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedCat = CATEGORIES.find((c) => c.key === category);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim() || !amount || !category) return;

    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: description.trim(),
          amount: Number(amount),
          category,
          emoji: selectedCat?.emoji ?? "📦",
          logMethod: "manual",
          date,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to save");
      }

      router.push("/app/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expense");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh bg-gray-50 p-4">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <button onClick={() => router.back()} className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm text-gray-600">
          ←
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Add Expense</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What did you spend on?"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[48px]"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Amount (NPR)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-xl font-bold focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[48px]"
              required
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategory(cat.key)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl min-h-[60px] justify-center transition-all duration-200 ${
                    category === cat.key
                      ? "bg-green-50 border-2 border-green-500"
                      : "bg-gray-50 border-2 border-transparent hover:bg-gray-100"
                  }`}
                >
                  <span className="text-xl">{cat.emoji}</span>
                  <span className="text-xs font-medium text-gray-600">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[48px]"
            />
          </div>
        </div>

        {error && (
          <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2">{error}</p>
        )}

        <button
          type="submit"
          disabled={saving || !description.trim() || !amount}
          className="w-full bg-green-600 text-white rounded-xl py-3.5 font-semibold min-h-[48px] disabled:opacity-50 transition-all hover:bg-green-700 active:scale-95"
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            `Log ${selectedCat?.emoji ?? ""} Expense`
          )}
        </button>
      </form>
    </div>
  );
}
