"use client";

import { useState, useRef, useCallback } from "react";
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
}

// Web Speech API types
interface ISpeechRecognitionResult {
  readonly length: number;
  [index: number]: { transcript: string };
}

interface ISpeechRecognitionResultList {
  readonly length: number;
  [index: number]: ISpeechRecognitionResult;
}

interface ISpeechRecognitionEvent extends Event {
  readonly results: ISpeechRecognitionResultList;
}

interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

interface ISpeechRecognitionCtor {
  new (): ISpeechRecognition;
}

function getSpeechRecognition(): ISpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w["SpeechRecognition"] as ISpeechRecognitionCtor) ||
    (w["webkitSpeechRecognition"] as ISpeechRecognitionCtor) ||
    null;
}

export default function VoiceLogPage() {
  const router = useRouter();
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ParsedExpense | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fallbackMode, setFallbackMode] = useState(false);
  const [fallbackText, setFallbackText] = useState("");

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const supportsSpeech =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const startRecording = useCallback(() => {
    const SpeechRecognitionCtor = getSpeechRecognition();
    if (!SpeechRecognitionCtor) {
      setFallbackMode(true);
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: ISpeechRecognitionEvent) => {
      const t = Array.from({ length: event.results.length })
        .map((_, i) => event.results[i][0].transcript)
        .join(" ");
      setTranscript(t);
    };

    recognition.onerror = () => {
      setFallbackMode(true);
      setRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
    setTranscript("");
    setError("");
    setParsed(null);
  }, []);

  const stopRecording = useCallback(async () => {
    recognitionRef.current?.stop();
    setRecording(false);

    const text = transcript.trim();
    if (!text) return;

    setParsing(true);
    try {
      const res = await fetch("/api/ai/parse-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setParsed(data);
    } catch {
      setError("Could not understand. Please try again.");
    } finally {
      setParsing(false);
    }
  }, [transcript]);

  async function handleFallbackParse() {
    if (!fallbackText.trim()) return;
    setParsing(true);
    setError("");
    try {
      const res = await fetch("/api/ai/parse-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: fallbackText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setParsed(data);
    } catch {
      setError("Could not parse. Please try again.");
    } finally {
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
          logMethod: "voice",
          rawTranscript: transcript || fallbackText,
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

  return (
    <div className="min-h-dvh bg-gray-50 p-4">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm text-gray-600"
        >
          ←
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Voice Log</h1>
      </div>

      {!fallbackMode ? (
        <div className="flex flex-col items-center gap-6">
          {/* Mic button */}
          <div className="relative mt-8">
            <button
              onPointerDown={startRecording}
              onPointerUp={stopRecording}
              onPointerLeave={recording ? stopRecording : undefined}
              className={`w-32 h-32 rounded-full flex items-center justify-center text-5xl shadow-xl transition-all duration-200 select-none ${
                recording
                  ? "bg-red-500 scale-110 shadow-red-200"
                  : "bg-green-600 hover:bg-green-700 active:scale-95"
              }`}
            >
              🎙️
            </button>
            {recording && (
              <span className="absolute -inset-2 rounded-full border-4 border-red-300 animate-ping" />
            )}
          </div>

          <p className="text-sm text-gray-500 text-center">
            {recording ? "Listening... release to stop" : "Hold to record"}
          </p>

          {transcript && !recording && !parsing && !parsed && (
            <div className="bg-white rounded-2xl shadow-sm p-4 w-full">
              <p className="text-xs text-gray-400 mb-1">You said:</p>
              <p className="text-sm text-gray-700">{transcript}</p>
            </div>
          )}

          {parsing && (
            <div className="flex items-center gap-2 text-green-600">
              <span className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Understanding what you said...</span>
            </div>
          )}

          {!supportsSpeech && (
            <button
              onClick={() => setFallbackMode(true)}
              className="text-sm text-green-600 underline"
            >
              Switch to text input
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm p-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Describe your expense
            </label>
            <textarea
              value={fallbackText}
              onChange={(e) => setFallbackText(e.target.value)}
              placeholder="e.g. Bought momo for 120 rupees"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 resize-none h-24"
            />
          </div>
          <button
            onClick={handleFallbackParse}
            disabled={parsing || !fallbackText.trim()}
            className="w-full bg-green-600 text-white rounded-xl py-3.5 font-semibold min-h-[48px] disabled:opacity-50 transition-all"
          >
            {parsing ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Parsing...
              </span>
            ) : (
              "Parse Expense"
            )}
          </button>
        </div>
      )}

      {/* Confirm card */}
      {parsed && (
        <div className="mt-6 bg-white rounded-2xl shadow-sm p-5 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">Confirm Expense</h2>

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
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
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
        <p className="mt-4 text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2 text-center">
          {error}
        </p>
      )}
    </div>
  );
}
