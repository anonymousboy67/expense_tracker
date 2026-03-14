"use client";

import { useState } from "react";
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

export default function ExpenseList({
  expenses,
  showDelete = false,
}: {
  expenses: Expense[];
  showDelete?: boolean;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setDeleting(id);
    try {
      await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      router.refresh();
    } catch {
      // silent
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-2">
      {expenses.map((expense) => (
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
            {showDelete && (
              <button
                onClick={() => handleDelete(expense._id)}
                disabled={deleting === expense._id}
                className="text-xs text-red-400 hover:text-red-600 mt-1 min-h-[24px] transition-colors"
              >
                {deleting === expense._id ? "..." : "Delete"}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
