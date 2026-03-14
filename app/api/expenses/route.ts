import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import Expense from "@/lib/models/Expense";

const createSchema = z.object({
  amount: z.number().positive(),
  description: z.string().min(1).max(500),
  category: z.string().min(1),
  emoji: z.string().default("📦"),
  logMethod: z.enum(["voice", "photo", "manual", "quick"]).default("manual"),
  receiptUrl: z.string().optional(),
  rawTranscript: z.string().optional(),
  date: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthUser(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") ?? "all";

    await connectDB();

    const now = new Date();
    let dateFilter: Record<string, Date> = {};

    if (filter === "today") {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      dateFilter = { $gte: start };
    } else if (filter === "week") {
      const start = new Date(now);
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
      dateFilter = { $gte: start };
    } else if (filter === "month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      dateFilter = { $gte: start };
    }

    const query: Record<string, unknown> = { userId };
    if (Object.keys(dateFilter).length) {
      query.date = dateFilter;
    }

    const expenses = await Expense.find(query).sort({ date: -1 });

    return NextResponse.json({ expenses });
  } catch (error) {
    console.error("GET expenses error:", error);
    return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthUser(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await connectDB();

    const expense = await Expense.create({
      userId,
      ...parsed.data,
      date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    console.error("POST expense error:", error);
    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 });
  }
}
