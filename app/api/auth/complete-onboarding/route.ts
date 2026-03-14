import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getAuthUser } from "@/lib/auth";
import User from "@/lib/models/User";
import Favourite from "@/lib/models/Favourite";
import { Types } from "mongoose";

const schema = z.object({
  name: z.string().min(1).max(100),
  weeklyBudget: z.number().positive(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/),
});

const SEED_FAVOURITES = [
  { name: "Nivea Extra Bright Roller", emoji: "🧴", category: "personal_care", lastPrice: 320 },
  { name: "Nivea Men Active Clean", emoji: "🚿", category: "personal_care", lastPrice: 480 },
  { name: "Shampoo", emoji: "💆", category: "personal_care", lastPrice: 200 },
  { name: "Hand Soap", emoji: "🧼", category: "personal_care", lastPrice: 80 },
  { name: "Face Wash", emoji: "🫧", category: "personal_care", lastPrice: 180 },
  { name: "Deodorant", emoji: "🌸", category: "personal_care", lastPrice: 250 },
  { name: "Body Lotion", emoji: "🧈", category: "personal_care", lastPrice: 300 },
  { name: "Listerine Cool Mint", emoji: "🦷", category: "oral_care", lastPrice: 240 },
  { name: "Toothpaste", emoji: "🪥", category: "oral_care", lastPrice: 100 },
  { name: "Toothbrush", emoji: "🪥", category: "oral_care", lastPrice: 80 },
  { name: "Pencils", emoji: "✏️", category: "stationery", lastPrice: 60 },
  { name: "Diary", emoji: "📔", category: "stationery", lastPrice: 120 },
  { name: "Pens", emoji: "🖊️", category: "stationery", lastPrice: 40 },
  { name: "Notebook", emoji: "📓", category: "stationery", lastPrice: 90 },
  { name: "Markers", emoji: "🖍️", category: "stationery", lastPrice: 100 },
  { name: "Ginger Ale", emoji: "🥤", category: "beverages", lastPrice: 80 },
  { name: "Coffee", emoji: "☕", category: "beverages", lastPrice: 150 },
  { name: "Tea", emoji: "🍵", category: "beverages", lastPrice: 30 },
  { name: "Juice", emoji: "🧃", category: "beverages", lastPrice: 60 },
  { name: "Mineral Water", emoji: "💧", category: "beverages", lastPrice: 40 },
  { name: "Bubble Tea", emoji: "🧋", category: "beverages", lastPrice: 200 },
  { name: "Energy Drink", emoji: "⚡", category: "beverages", lastPrice: 120 },
  { name: "Wai Wai Noodles", emoji: "🍜", category: "food", lastPrice: 30 },
  { name: "Dal Bhat", emoji: "🍱", category: "food", lastPrice: 180 },
  { name: "Eggs (dozen)", emoji: "🥚", category: "food", lastPrice: 200 },
  { name: "Bread", emoji: "🍞", category: "food", lastPrice: 60 },
  { name: "Fruits", emoji: "🍌", category: "food", lastPrice: 100 },
  { name: "Chicken", emoji: "🍗", category: "food", lastPrice: 350 },
  { name: "Snacks", emoji: "🍿", category: "food", lastPrice: 80 },
  { name: "Pizza", emoji: "🍕", category: "food", lastPrice: 400 },
  { name: "Momo", emoji: "🥟", category: "food", lastPrice: 120 },
  { name: "Rice (kg)", emoji: "🌾", category: "food", lastPrice: 80 },
  { name: "Bus Fare", emoji: "🚌", category: "transport", lastPrice: 25 },
  { name: "Tempo / Auto", emoji: "🛺", category: "transport", lastPrice: 50 },
  { name: "Taxi / Cab", emoji: "🚕", category: "transport", lastPrice: 300 },
  { name: "Petrol", emoji: "⛽", category: "transport", lastPrice: 500 },
  { name: "Parking", emoji: "🅿️", category: "transport", lastPrice: 50 },
  { name: "Bike Service", emoji: "🏍️", category: "transport", lastPrice: 500 },
  { name: "Paracetamol", emoji: "💊", category: "health", lastPrice: 50 },
  { name: "First Aid", emoji: "🩹", category: "health", lastPrice: 80 },
  { name: "Eye Drops", emoji: "👁️", category: "health", lastPrice: 120 },
  { name: "Medical Test", emoji: "🧪", category: "health", lastPrice: 500 },
  { name: "Doctor Visit", emoji: "🏥", category: "health", lastPrice: 800 },
  { name: "Vitamins", emoji: "💉", category: "health", lastPrice: 300 },
  { name: "Movie Ticket", emoji: "🎬", category: "entertainment", lastPrice: 400 },
  { name: "Streaming Sub", emoji: "📺", category: "entertainment", lastPrice: 500 },
  { name: "Game / App", emoji: "🎮", category: "entertainment", lastPrice: 200 },
  { name: "Concert / Event", emoji: "🎵", category: "entertainment", lastPrice: 800 },
  { name: "T-shirt / Clothes", emoji: "👕", category: "shopping", lastPrice: 500 },
  { name: "Shoes", emoji: "👟", category: "shopping", lastPrice: 800 },
  { name: "Bag", emoji: "👜", category: "shopping", lastPrice: 600 },
  { name: "Sunglasses", emoji: "🕶️", category: "shopping", lastPrice: 300 },
  { name: "Watch", emoji: "⌚", category: "shopping", lastPrice: 1500 },
  { name: "Mobile Recharge", emoji: "📱", category: "utilities", lastPrice: 100 },
  { name: "Internet Pack", emoji: "🌐", category: "utilities", lastPrice: 200 },
  { name: "Electricity Bill", emoji: "⚡", category: "utilities", lastPrice: 800 },
  { name: "Water Bill", emoji: "🚿", category: "utilities", lastPrice: 200 },
  { name: "Books", emoji: "📚", category: "education", lastPrice: 300 },
  { name: "Course Fee", emoji: "🎓", category: "education", lastPrice: 500 },
  { name: "Printing", emoji: "🖨️", category: "education", lastPrice: 20 },
  { name: "Stationery Set", emoji: "📐", category: "education", lastPrice: 150 },
  { name: "Haircut", emoji: "💈", category: "other", lastPrice: 200 },
  { name: "Gift", emoji: "🎁", category: "other", lastPrice: 500 },
  { name: "Donation", emoji: "🙏", category: "other", lastPrice: 100 },
  { name: "Pet Food", emoji: "🐾", category: "other", lastPrice: 300 },
  { name: "Laundry", emoji: "👔", category: "other", lastPrice: 150 },
  { name: "Newspaper", emoji: "📰", category: "other", lastPrice: 15 },
];

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthUser(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const { name, weeklyBudget, reminderTime } = parsed.data;

    await connectDB();

    await User.findByIdAndUpdate(userId, {
      name,
      weeklyBudget,
      reminderTime,
      onboardingComplete: true,
    });

    // Seed favourites for this user
    const userObjectId = new Types.ObjectId(userId);
    const favouritesWithUserId = SEED_FAVOURITES.map((f) => ({
      ...f,
      userId: userObjectId,
      useCount: 0,
    }));

    await Favourite.insertMany(favouritesWithUserId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("complete-onboarding error:", error);
    return NextResponse.json({ error: "Failed to complete onboarding" }, { status: 500 });
  }
}
