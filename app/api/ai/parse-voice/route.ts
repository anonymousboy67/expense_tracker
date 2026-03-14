import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getAuthUser } from "@/lib/auth";

const client = new Anthropic();

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthUser(request);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { transcript } = await request.json();

    if (!transcript || typeof transcript !== "string") {
      return NextResponse.json({ error: "Transcript required" }, { status: 400 });
    }

    const message = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 256,
      system:
        'You are an expense parser for a Nepali user. Extract expense details from natural speech which may be Nepali-English mixed. Return ONLY a valid JSON object with no markdown: { "description": string, "amount": number, "category": string, "emoji": string }. Categories must be one of: food, transport, personal_care, oral_care, health, entertainment, shopping, utilities, stationery, beverages, education, other. If amount unclear return 0.',
      messages: [{ role: "user", content: transcript }],
    });

    const text =
      message.content[0].type === "text" ? message.content[0].text : "";
    const parsed = JSON.parse(text);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("parse-voice error:", error);
    return NextResponse.json({ error: "Failed to parse voice" }, { status: 500 });
  }
}
