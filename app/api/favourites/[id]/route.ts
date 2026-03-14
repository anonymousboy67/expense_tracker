import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import Favourite from "@/lib/models/Favourite";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthUser(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    await connectDB();

    const update: Record<string, unknown> = { $inc: { useCount: 1 } };
    if (typeof body.lastPrice === "number") {
      update.$set = { lastPrice: body.lastPrice };
    }

    const favourite = await Favourite.findOneAndUpdate(
      { _id: id, userId },
      update,
      { new: true }
    );

    if (!favourite) {
      return NextResponse.json({ error: "Favourite not found" }, { status: 404 });
    }

    return NextResponse.json({ favourite });
  } catch (error) {
    console.error("PATCH favourite error:", error);
    return NextResponse.json({ error: "Failed to update favourite" }, { status: 500 });
  }
}
