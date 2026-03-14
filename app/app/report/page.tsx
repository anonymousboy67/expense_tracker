"use client";

import { useState, useEffect } from "react";

interface Expense {
  _id: string;
  amount: number;
  description: string;
  category: string;
  emoji: string;
  date: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  food: "#f97316",
  transport: "#3b82f6",
  personal_care: "#ec4899",
  oral_care: "#06b6d4",
  health: "#ef4444",
  entertainment: "#a855f7",
  shopping: "#eab308",
  utilities: "#6b7280",
  stationery: "#6366f1",
  beverages: "#14b8a6",
  education: "#2563eb",
  other: "#9ca3af",
};

function categoryLabel(cat: string) {
  return cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function getDayOfWeek(date: Date) {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getDay()];
}

export default function ReportPage() {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [prevExpenses, setPrevExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await fetch(`/api/expenses?filter=${period}`);
        const data = await res.json();
        setExpenses(data.expenses ?? []);

        // Fetch all to compute previous period
        const allRes = await fetch("/api/expenses");
        const allData = await allRes.json();
        const all: Expense[] = allData.expenses ?? [];

        const now = new Date();
        let prevStart: Date, prevEnd: Date;

        if (period === "week") {
          prevEnd = new Date(now);
          prevEnd.setDate(now.getDate() - now.getDay());
          prevEnd.setHours(0, 0, 0, 0);
          prevStart = new Date(prevEnd);
          prevStart.setDate(prevEnd.getDate() - 7);
        } else {
          prevEnd = new Date(now.getFullYear(), now.getMonth(), 1);
          prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        }

        setPrevExpenses(
          all.filter((e) => {
            const d = new Date(e.date);
            return d >= prevStart && d < prevEnd;
          })
        );
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [period]);

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const prevTotal = prevExpenses.reduce((s, e) => s + e.amount, 0);
  const changePct = prevTotal === 0 ? 0 : ((total - prevTotal) / prevTotal) * 100;

  // By day of week (for bar chart)
  const dayTotals: Record<string, number> = {};
  if (period === "week") {
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach((d) => (dayTotals[d] = 0));
    expenses.forEach((e) => {
      const day = getDayOfWeek(new Date(e.date));
      dayTotals[day] = (dayTotals[day] ?? 0) + e.amount;
    });
  } else {
    expenses.forEach((e) => {
      const d = new Date(e.date).getDate().toString();
      dayTotals[d] = (dayTotals[d] ?? 0) + e.amount;
    });
  }

  const maxDay = Math.max(...Object.values(dayTotals), 1);
  const days = Object.entries(dayTotals);

  // By category
  const catTotals: Record<string, number> = {};
  expenses.forEach((e) => {
    catTotals[e.category] = (catTotals[e.category] ?? 0) + e.amount;
  });
  const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const maxCat = sortedCats[0]?.[1] ?? 1;

  // Top 3 expenses
  const top3 = [...expenses].sort((a, b) => b.amount - a.amount).slice(0, 3);

  return (
    <div className="p-4 space-y-5">
      <div className="pt-2">
        <h1 className="text-xl font-bold text-gray-900">Report</h1>
      </div>

      {/* Toggle */}
      <div className="bg-white rounded-2xl shadow-sm p-1 flex">
        {(["week", "month"] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 min-h-[40px] ${
              period === p ? "bg-green-600 text-white" : "text-gray-500"
            }`}
          >
            This {p === "week" ? "Week" : "Month"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <span className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Total */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <p className="text-sm text-gray-500 mb-1">Total Spent</p>
            <p className="text-4xl font-bold text-gray-900">
              NPR {total.toLocaleString()}
            </p>
            {prevTotal > 0 && (
              <p
                className={`text-sm mt-2 font-medium ${
                  changePct > 0 ? "text-red-500" : "text-green-600"
                }`}
              >
                {changePct > 0 ? "↑" : "↓"} {Math.abs(changePct).toFixed(1)}% vs last{" "}
                {period}
              </p>
            )}
          </div>

          {/* Bar chart */}
          {days.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">
                {period === "week" ? "This Week" : "Daily Spending"}
              </h3>
              <div className="flex items-end gap-1 h-28">
                {days.map(([label, val]) => (
                  <div key={label} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex items-end justify-center" style={{ height: "80px" }}>
                      <div
                        className="w-full bg-green-500 rounded-t-md transition-all duration-500 min-h-[2px]"
                        style={{ height: `${(val / maxDay) * 80}px` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400 leading-none">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Category breakdown */}
          {sortedCats.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">By Category</h3>
              <div className="space-y-3">
                {sortedCats.map(([cat, amt]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700 font-medium">{categoryLabel(cat)}</span>
                      <span className="text-gray-500">NPR {amt.toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-100 rounded-full h-2">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${(amt / maxCat) * 100}%`,
                          backgroundColor: CATEGORY_COLORS[cat] ?? "#9ca3af",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top 3 */}
          {top3.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Top Expenses</h3>
              <div className="space-y-3">
                {top3.map((e, i) => (
                  <div key={e._id} className="flex items-center gap-3">
                    <span className="text-lg font-bold text-gray-300 w-5">{i + 1}</span>
                    <span className="text-xl">{e.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{e.description}</p>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">
                      NPR {e.amount.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {expenses.length === 0 && (
            <div className="text-center py-8">
              <p className="text-3xl mb-2">📊</p>
              <p className="text-gray-500">No expenses this {period}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
