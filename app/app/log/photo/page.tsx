"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = [
  "food", "transport", "personal_care", "oral_care", "health",
  "entertainment", "shopping", "utilities", "stationery", "beverages",
  "education", "other",
];

function categoryLabel(cat: string) {
  return cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

interface ParsedExpense {
  description: string;
  amount: number;
  category: string;
  emoji: string;
  shop?: string;
}

export default function PhotoLogPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ParsedExpense | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setUploading(true);
    setError("");
    setParsed(null);

    try {
      // Upload to Cloudinary via server
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) throw new Error(uploadData.error ?? "Upload failed");

      const url = uploadData.url;
      setReceiptUrl(url);
      setUploading(false);
      setParsing(true);

      // Parse receipt with Claude
      const parseRes = await fetch("/api/ai/parse-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: url }),
      });
      const parseData = await parseRes.json();

      if (!parseRes.ok) throw new Error(parseData.error ?? "Parse failed");

      setParsed(parseData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setUploading(false);
      setParsing(false);
    }
  }

  async function handleSave() {
    if (!parsed) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed,
          logMethod: "photo",
          receiptUrl,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      router.push("/app/dashboard");
      router.refresh();
    } catch {
      setError("Failed to save expense.");
    } finally {
      setSaving(false);
    }
  }

  const isLoading = uploading || parsing;

  return (
    <div className="min-h-dvh bg-gray-50 p-4">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <button onClick={() => router.back()} className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm text-gray-600">
          ←
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Scan Receipt</h1>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {!preview ? (
        <div className="flex flex-col items-center gap-6 mt-12">
          <button
            onClick={() => fileRef.current?.click()}
            className="w-32 h-32 rounded-full bg-green-600 flex items-center justify-center text-5xl shadow-xl hover:bg-green-700 active:scale-95 transition-all duration-200"
          >
            📷
          </button>
          <p className="text-sm text-gray-500 text-center">
            Tap to take a photo or choose from gallery
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Preview */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Receipt" className="w-full max-h-64 object-contain p-2" />
          </div>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 text-green-600 py-4">
              <span className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">
                {uploading ? "Uploading receipt..." : "Reading your receipt..."}
              </span>
            </div>
          )}

          {!isLoading && !parsed && (
            <button
              onClick={() => {
                setPreview(null);
                setReceiptUrl("");
                if (fileRef.current) fileRef.current.value = "";
              }}
              className="w-full bg-white text-gray-700 border border-gray-200 rounded-xl py-3 font-medium min-h-[48px] transition-all hover:bg-gray-50"
            >
              Try another photo
            </button>
          )}
        </div>
      )}

      {/* Confirm card */}
      {parsed && (
        <div className="mt-4 bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">Confirm Expense</h2>

          {parsed.shop && (
            <p className="text-xs text-gray-400">From: {parsed.shop}</p>
          )}

          <div className="flex gap-3 items-center">
            <span className="text-3xl">{parsed.emoji}</span>
            <div className="flex-1">
              <input
                value={parsed.description}
                onChange={(e) => setParsed({ ...parsed, description: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Amount (NPR)</label>
            <input
              type="number"
              value={parsed.amount}
              onChange={(e) => setParsed({ ...parsed, amount: Number(e.target.value) })}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Category</label>
            <select
              value={parsed.category}
              onChange={(e) => setParsed({ ...parsed, category: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{categoryLabel(c)}</option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2">{error}</p>
          )}

          <button
            onClick={handleSave}
            disabled={saving || !parsed.amount}
            className="w-full bg-green-600 text-white rounded-xl py-3.5 font-semibold min-h-[48px] disabled:opacity-50 transition-all hover:bg-green-700 active:scale-95"
          >
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving...
              </span>
            ) : (
              "Log it ✓"
            )}
          </button>
        </div>
      )}

      {error && !parsed && (
        <p className="mt-4 text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2 text-center">{error}</p>
      )}
    </div>
  );
}
