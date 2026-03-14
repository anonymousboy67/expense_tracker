import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import Link from "next/link";
import { connectDB } from "@/lib/mongodb";
import User from "@/lib/models/User";
import Expense from "@/lib/models/Expense";
import Favourite from "@/lib/models/Favourite";
import QuickAdd from "@/components/QuickAdd";
import ExpenseList from "@/components/ExpenseList";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

async function getUser(userId: string) {
  await connectDB();
  return User.findById(userId).lean();
}

async function getDashboardData(userId: string) {
  await connectDB();

  const now = new Date();

  // Today's expenses
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const todayExpenses = await Expense.find({
    userId,
    date: { $gte: todayStart },
  })
    .sort({ date: -1 })
    .lean();

  // This week's total
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const weekExpenses = await Expense.find({
    userId,
    date: { $gte: weekStart },
  }).lean();

  const weekTotal = weekExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Favourites
  const favourites = await Favourite.find({ userId })
    .sort({ useCount: -1 })
    .limit(20)
    .lean();

  return { todayExpenses, weekTotal, favourites };
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("spendly-token")?.value;

  if (!token) return null;

  const { payload } = await jwtVerify(token, JWT_SECRET);
  const userId = payload.userId as string;

  const [user, { todayExpenses, weekTotal, favourites }] = await Promise.all([
    getUser(userId),
    getDashboardData(userId),
  ]);

  if (!user) return null;

  const budget = (user as { weeklyBudget: number }).weeklyBudget ?? 5000;
  const pct = Math.min((weekTotal / budget) * 100, 100);
  const barColor =
    pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-green-500";

  return (
    <div className="p-4 space-y-5">
      {/* Top bar */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-sm text-gray-500">{getGreeting()},</p>
          <h1 className="text-xl font-bold text-gray-900">
            {(user as { name: string }).name || "there"} 👋
          </h1>
        </div>
        <Link
          href="/app/settings"
          className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm text-gray-600 hover:bg-gray-50 transition-colors"
        >
          ⚙️
        </Link>
      </div>

      {/* Budget card */}
      <div className="bg-white rounded-2xl shadow-sm p-5">
        <div className="flex justify-between items-baseline mb-3">
          <span className="text-sm font-medium text-gray-600">Weekly Budget</span>
          <span className="text-xs text-gray-400">resets Sunday</span>
        </div>
        <div className="flex justify-between items-baseline mb-3">
          <span className="text-2xl font-bold text-gray-900">
            NPR {weekTotal.toLocaleString()}
          </span>
          <span className="text-sm text-gray-400">/ {budget.toLocaleString()}</span>
        </div>
        <div className="bg-gray-100 rounded-full h-2.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-2">
          NPR {Math.max(budget - weekTotal, 0).toLocaleString()} remaining
        </p>
      </div>

      {/* Log buttons */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { href: "/app/log/voice", emoji: "🎙️", label: "Voice" },
          { href: "/app/log/photo", emoji: "📷", label: "Receipt" },
          { href: "/app/log/manual", emoji: "✏️", label: "Manual" },
        ].map((btn) => (
          <Link
            key={btn.href}
            href={btn.href}
            className="bg-white rounded-2xl shadow-sm p-4 flex flex-col items-center gap-2 min-h-[80px] justify-center hover:bg-green-50 hover:shadow-md transition-all duration-200 active:scale-95"
          >
            <span className="text-2xl">{btn.emoji}</span>
            <span className="text-xs font-semibold text-gray-700">{btn.label}</span>
          </Link>
        ))}
      </div>

      {/* Quick add */}
      {favourites.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-3">Quick add</h2>
          <QuickAdd favourites={JSON.parse(JSON.stringify(favourites))} />
        </div>
      )}

      {/* Today */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-base font-semibold text-gray-900">Today</h2>
          {todayExpenses.length > 0 && (
            <span className="text-sm text-gray-400">
              NPR {todayExpenses.reduce((s, e) => s + e.amount, 0).toLocaleString()}
            </span>
          )}
        </div>
        {todayExpenses.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
            <p className="text-3xl mb-2">🌅</p>
            <p className="text-gray-500 text-sm">No expenses logged today</p>
            <p className="text-gray-400 text-xs mt-1">Tap a button above to get started</p>
          </div>
        ) : (
          <ExpenseList
            expenses={JSON.parse(JSON.stringify(todayExpenses))}
            showDelete
          />
        )}
      </div>
    </div>
  );
}
