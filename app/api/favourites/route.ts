import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import Favourite from "@/lib/models/Favourite";

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthUser(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const favourites = await Favourite.find({ userId }).sort({ useCount: -1 });

    return NextResponse.json({ favourites });
  } catch (error) {
    console.error("GET favourites error:", error);
    return NextResponse.json({ error: "Failed to fetch favourites" }, { status: 500 });
  }
}
