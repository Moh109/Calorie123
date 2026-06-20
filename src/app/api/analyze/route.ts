import { NextResponse } from "next/server";
import { analyzeMeal } from "@/lib/analyze";
import type { MealInput } from "@/lib/analysisShared";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { image, text } = (await req.json()) as { image?: string; text?: string };
    if (!image && !text?.trim()) {
      return NextResponse.json({ error: "Provide a photo or a description." }, { status: 400 });
    }

    let input: MealInput;
    if (text?.trim()) {
      input = { text: text.trim() };
    } else {
      // Accept a data URL ("data:image/jpeg;base64,....") or raw base64.
      const match = image!.match(/^data:(image\/[a-zA-Z+]+);base64,(.*)$/s);
      input = {
        image: { mediaType: match ? match[1] : "image/jpeg", base64: match ? match[2] : image! },
      };
    }

    return NextResponse.json(await analyzeMeal(input));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
