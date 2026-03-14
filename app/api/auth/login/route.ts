import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcryptjs from "bcryptjs";
import { SignJWT } from "jose";
import { connectDB } from "@/lib/mongodb";
import User from "@/lib/models/User";

const schema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers, underscores"),
  password: z.string().min(4, "Password must be at least 4 characters").max(100),
});

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      const msg = parsed.error.flatten().fieldErrors;
      const first =
        Object.values(msg).flat()[0] ?? "Invalid input";
      return NextResponse.json({ error: first }, { status: 400 });
    }

    const { username, password } = parsed.data;

    await connectDB();

    const existing = await User.findOne({ username: username.toLowerCase() });
    const isNewUser = !existing;

    if (isNewUser) {
      const hashed = await bcryptjs.hash(password, 10);
      const newUser = await User.create({
        username: username.toLowerCase(),
        password: hashed,
      });

      const token = await new SignJWT({ userId: newUser._id.toString() })
        .setProtectedHeader({ alg: "HS256" })
        .setExpirationTime("30d")
        .sign(JWT_SECRET);

      const response = NextResponse.json({
        success: true,
        isNewUser: true,
        onboardingComplete: false,
      });
      response.cookies.set("spendly-token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
      });
      return response;
    }

    // Existing user — verify password
    const valid = await bcryptjs.compare(password, existing.password);
    if (!valid) {
      return NextResponse.json({ error: "Wrong password" }, { status: 401 });
    }

    const token = await new SignJWT({ userId: existing._id.toString() })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("30d")
      .sign(JWT_SECRET);

    const response = NextResponse.json({
      success: true,
      isNewUser: false,
      onboardingComplete: existing.onboardingComplete,
    });
    response.cookies.set("spendly-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("login error:", error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
