"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Expense {
  _id: string;
  amount: number;
  description: string;
  category: string;
  emoji: string;
  date: string;
  logMethod: string;
}

const FILTER_PILLS = [
  { key: "all", label: "All" },
  { key: "food", label: "🍱 Food" },
  { key: "transport", label: "🚌 Transport" },
  { key: "personal_care", label: "🧴 Personal" },
  { key: "health", label: "💊 Health" },
  { key: "entertainment", label: "🎬 Fun" },
  { key: "other", label: "📦 Other" },
];

const CATEGORY_COLORS: Record<string, string> = {
  food: "bg-orange-100 text-orange-700",
  transport: "bg-blue-100 text-blue-700",
  personal_care: "bg-pink-100 text-pink-700",
  oral_care: "bg-cyan-100 text-cyan-700",
  health: "bg-red-100 text-red-700",
  entertainment: "bg-purple-100 text-purple-700",
  shopping: "bg-yellow-100 text-yellow-700",
  utilities: "bg-gray-100 text-gray-700",
  stationery: "bg-indigo-100 text-indigo-700",
  beverages: "bg-teal-100 text-teal-700",
  education: "bg-blue-100 text-blue-700",
  other: "bg-gray-100 text-gray-600",
};

function categoryLabel(cat: string) {
  return cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDateHeader(dateStr: string) {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function groupByDate(expenses: Expense[]) {
  const groups: Record<string, Expense[]> = {};
  expenses.forEach((e) => {
    const key = new Date(e.date).toDateString();
    if (!groups[key]) groups[key] = [];
    groups[key].push(e);
  });
  return groups;
}

const PAGE_SIZE = 20;

export default function HistoryPage() {
  const router = useRouter();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/expenses");
      const data = await res.json();
      setExpenses(data.expenses ?? []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  async function handleDelete(id: string) {
    setDeleting(id);
    try {
      await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      setExpenses((prev) => prev.filter((e) => e._id !== id));
      router.refresh();
    } catch {
      // silent
    } finally {
      setDeleting(null);
    }
  }

  const filtered =
    filter === "all" ? expenses : expenses.filter((e) => e.category === filter);

  const paginated = filtered.slice(0, page * PAGE_SIZE);
  const hasMore = paginated.length < filtered.length;
  const grouped = groupByDate(paginated);

  return (
    <div className="p-4 space-y-4">
      <div className="pt-2">
        <h1 className="text-xl font-bold text-gray-900">History</h1>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-4 px-4">
        {FILTER_PILLS.map((pill) => (
          <button
            key={pill.key}
            onClick={() => { setFilter(pill.key); setPage(1); }}
            className={`flex-none px-4 py-2 rounded-full text-sm font-medium min-h-[36px] transition-all duration-200 ${
              filter === pill.key
                ? "bg-green-600 text-white"
                : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <span className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-3xl mb-2">📭</p>
          <p className="text-gray-500">No expenses found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([dateKey, items]) => (
            <div key={dateKey}>
              <div className="sticky top-0 bg-gray-50 py-1.5 z-10">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-gray-500">
                    {formatDateHeader(items[0].date)}
                  </h3>
                  <span className="text-xs text-gray-400">
                    NPR {items.reduce((s, e) => s + e.amount, 0).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                {items.map((expense) => (
                  <div
                    key={expense._id}
                    className="bg-white rounded-2xl shadow-sm p-4 flex items-center gap-3"
                  >
                    <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center flex-none text-xl">
                      {expense.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm truncate">
                        {expense.description}
                      </p>
                      <span
                        className={`inline-block text-xs px-2 py-0.5 rounded-full mt-0.5 ${
                          CATEGORY_COLORS[expense.category] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {categoryLabel(expense.category)}
                      </span>
                    </div>
                    <div className="text-right flex-none">
                      <p className="font-semibold text-gray-900 text-sm">
                        NPR {expense.amount.toLocaleString()}
                      </p>
                      <button
                        onClick={() => handleDelete(expense._id)}
                        disabled={deleting === expense._id}
                        className="text-xs text-red-400 hover:text-red-600 mt-1 min-h-[24px] transition-colors"
                      >
                        {deleting === expense._id ? "..." : "Delete"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {hasMore && (
            <button
              onClick={() => setPage((p) => p + 1)}
              className="w-full bg-white border border-gray-200 text-gray-600 rounded-xl py-3 text-sm font-medium min-h-[48px] hover:bg-gray-50 transition-colors"
            >
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
