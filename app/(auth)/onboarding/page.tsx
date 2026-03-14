"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STEPS = 3;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("5000");
  const [reminderTime, setReminderTime] = useState("21:00");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleNext() {
    if (step === 1 && !name.trim()) return;
    if (step < STEPS) setStep((s) => s + 1);
  }

  async function handleComplete() {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/complete-onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          weeklyBudget: Number(budget) || 5000,
          reminderTime,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }

      router.push("/app/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-green-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
            <span className="text-2xl">💰</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Spendly</h1>
        </div>

        {/* Step dots */}
        <div className="flex justify-center gap-2 mb-8">
          {Array.from({ length: STEPS }).map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i + 1 === step
                  ? "w-8 bg-green-600"
                  : i + 1 < step
                  ? "w-2 bg-green-400"
                  : "w-2 bg-gray-200"
              }`}
            />
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          {step === 1 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">
                What should we call you?
              </h2>
              <p className="text-gray-500 text-sm mb-6">Your name stays private</p>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent min-h-[48px]"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleNext()}
              />
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">
                Set your weekly budget
              </h2>
              <p className="text-gray-500 text-sm mb-6">You can change this anytime</p>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">
                  NPR
                </span>
                <input
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="5000"
                  className="w-full border border-gray-200 rounded-xl pl-16 pr-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent min-h-[48px]"
                  autoFocus
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">
                When should we remind you?
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                Daily reminder to log your expenses
              </p>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent min-h-[48px]"
                autoFocus
              />
            </div>
          )}

          {error && (
            <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2 mt-4">
              {error}
            </p>
          )}

          <div className="mt-6">
            {step < STEPS ? (
              <button
                onClick={handleNext}
                disabled={step === 1 && !name.trim()}
                className="w-full bg-green-600 text-white rounded-xl py-3.5 font-semibold text-base min-h-[48px] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:bg-green-700 active:scale-95"
              >
                Continue →
              </button>
            ) : (
              <button
                onClick={handleComplete}
                disabled={loading}
                className="w-full bg-green-600 text-white rounded-xl py-3.5 font-semibold text-base min-h-[48px] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:bg-green-700 active:scale-95"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Setting up...
                  </span>
                ) : (
                  "Let's go! 🚀"
                )}
              </button>
            )}
          </div>
        </div>

        {step > 1 && (
          <button
            onClick={() => setStep((s) => s - 1)}
            className="mt-4 w-full text-center text-sm text-gray-500 hover:text-gray-700 py-2"
          >
            ← Back
          </button>
        )}
      </div>
    </div>
  );
}
