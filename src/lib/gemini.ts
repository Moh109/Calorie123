import type { Analysis } from "./types";
import { SYSTEM, parseAnalysis, taskLine, type MealInput } from "./analysisShared";

// Google Gemini has a free API tier with vision — ideal for personal use.
const MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

const SUPPORTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

export async function analyzeWithGemini(input: MealInput): Promise<Analysis> {
  const key = process.env.GEMINI_API_KEY!;
  const parts: Part[] = [];
  if (input.image) {
    const mime = SUPPORTED.includes(input.image.mediaType) ? input.image.mediaType : "image/jpeg";
    parts.push({ inline_data: { mime_type: mime, data: input.image.base64 } });
  }
  parts.push({ text: taskLine(input) });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    }),
  });

  const data = (await res.json()) as {
    error?: { message?: string };
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  if (!res.ok) {
    throw new Error(data.error?.message || `Gemini request failed (${res.status}).`);
  }

  const text = (data.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || "")
    .join("")
    .trim();
  if (!text) throw new Error("Gemini returned an empty response.");

  return parseAnalysis(text);
}
