"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Favourite {
  _id: string;
  name: string;
  emoji: string;
  category: string;
  lastPrice: number;
  useCount: number;
}

export default function QuickAdd({ favourites }: { favourites: Favourite[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleTap(fav: Favourite) {
    if (loading) return;
    setLoading(fav._id);

    try {
      // Log expense
      await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: fav.lastPrice,
          description: fav.name,
          category: fav.category,
          emoji: fav.emoji,
          logMethod: "quick",
        }),
      });

      // Increment use count
      await fetch(`/api/favourites/${fav._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lastPrice: fav.lastPrice }),
      });

      router.refresh();
    } catch {
      // silent fail
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
      {favourites.map((fav) => (
        <button
          key={fav._id}
          onClick={() => handleTap(fav)}
          disabled={loading === fav._id}
          className="flex-none bg-white rounded-2xl shadow-sm p-3 flex flex-col items-center gap-1 min-w-[80px] min-h-[80px] justify-center hover:bg-green-50 active:scale-95 transition-all duration-200 disabled:opacity-60"
        >
          {loading === fav._id ? (
            <span className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          ) : (
            <span className="text-2xl">{fav.emoji}</span>
          )}
          <span className="text-xs font-medium text-gray-700 text-center leading-tight max-w-[70px] truncate">
            {fav.name}
          </span>
          <span className="text-xs text-green-600 font-medium">
            NPR {fav.lastPrice}
          </span>
        </button>
      ))}
    </div>
  );
}
