import Anthropic from "@anthropic-ai/sdk";
import type { Analysis } from "./types";
import { SYSTEM, parseAnalysis, taskLine, type MealInput } from "./analysisShared";

const MODEL = process.env.ANALYSIS_MODEL || "claude-opus-4-8";
const SUPPORTED = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type Media = (typeof SUPPORTED)[number];

export async function analyzeWithClaude(input: MealInput): Promise<Analysis> {
  const client = new Anthropic();
  const content: Anthropic.MessageParam["content"] = [];
  if (input.image) {
    const media: Media = (SUPPORTED as readonly string[]).includes(input.image.mediaType)
      ? (input.image.mediaType as Media)
      : "image/jpeg";
    content.push({ type: "image", source: { type: "base64", media_type: media, data: input.image.base64 } });
  }
  content.push({ type: "text", text: taskLine(input) });

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  return parseAnalysis(text);
}
