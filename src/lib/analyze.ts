import type { Analysis } from "./types";
import { demoAnalysis, type MealInput } from "./analysisShared";
import { analyzeWithGemini } from "./gemini";
import { analyzeWithClaude } from "./anthropic";

export type Provider = "demo" | "gemini" | "claude";

/**
 * Which analyzer is active, by priority:
 * 1. DEMO_MODE=1 forces sample data.
 * 2. GEMINI_API_KEY  -> Google Gemini (free tier).
 * 3. ANTHROPIC_API_KEY -> Claude.
 * 4. otherwise demo.
 */
export function activeProvider(): Provider {
  if (process.env.DEMO_MODE === "1") return "demo";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  return "demo";
}

export async function analyzeMeal(input: MealInput): Promise<Analysis> {
  switch (activeProvider()) {
    case "gemini":
      return analyzeWithGemini(input);
    case "claude":
      return analyzeWithClaude(input);
    default:
      return demoAnalysis(input.text ? `"${input.text.slice(0, 40)}" (demo)` : undefined);
  }
}
