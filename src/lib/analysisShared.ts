import { AnalysisSchema, type Analysis } from "./types";

/** Normalized input for any analysis provider. */
export type MealInput = { image?: { base64: string; mediaType: string }; text?: string };

export const SYSTEM = `You are a meticulous nutrition estimator for someone tracking calories and macros. Accuracy matters more than speed.

When given a meal (as a photo or a text description):
- Identify every distinct food and drink. Don't lump them together.
- Estimate the portion of each. For photos, use visual references (plate/bowl diameter ~26cm, fork, hand, standard cans/cups). For text, use the stated amounts, or typical serving sizes when the amount is vague. State the portion in everyday units AND grams.
- Account for hidden calories you can reasonably infer: cooking oil, butter, dressings, sauces, sugar in drinks.
- Give per-item calories and macros (protein, carbs, fat) in grams. Use realistic, well-known nutrition values.
- Be honest about uncertainty via the per-item "confidence" field. Use "low" when the portion or hidden ingredients are hard to judge.
- In "notes", list the key assumptions you made so they can be corrected.

Estimate the most likely real-world values — do not deliberately under- or over-count.`;

export const JSON_SHAPE = `Respond with ONLY a JSON object (no markdown, no prose) matching exactly this shape:

{
  "meal": "short label for the whole meal",
  "items": [
    {
      "name": "food name",
      "quantity": "everyday portion, e.g. '1.5 cups cooked' or '2 eggs'",
      "estimatedGrams": number,
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "confidence": "low" | "medium" | "high"
    }
  ],
  "notes": "assumptions you made"
}

All numbers must be plain numbers (no units, no ranges). Round to the nearest whole number.`;

/** The user-facing task line, shared by both providers. */
export function taskLine(input: MealInput): string {
  if (input.text) {
    return `Analyze this meal described by the user:\n\n"""${input.text}"""\n\n${JSON_SHAPE}`;
  }
  return `Analyze this meal photo.\n\n${JSON_SHAPE}`;
}

/** Validate a model's raw text into an Analysis, tolerating fences/prose. */
export function parseAnalysis(text: string): Analysis {
  const parsed = AnalysisSchema.safeParse(extractJson(text));
  if (!parsed.success) {
    throw new Error("Could not parse the model's response into a nutrition breakdown.");
  }
  return parsed.data;
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON found in model response.");
  return JSON.parse(candidate.slice(start, end + 1));
}

/** A realistic sample breakdown returned in demo mode (no model call). */
export function demoAnalysis(meal = "Sample plate (demo)"): Analysis {
  return {
    meal,
    items: [
      { name: "Grilled chicken breast", quantity: "~180 g", estimatedGrams: 180, calories: 297, protein: 56, carbs: 0, fat: 6, confidence: "high" },
      { name: "Steamed white rice", quantity: "~1.5 cups cooked", estimatedGrams: 240, calories: 312, protein: 6, carbs: 68, fat: 1, confidence: "medium" },
      { name: "Broccoli with olive oil", quantity: "~1 cup + 1 tsp oil", estimatedGrams: 95, calories: 80, protein: 3, carbs: 7, fat: 5, confidence: "low" },
    ],
    notes:
      "Demo data — add a GEMINI_API_KEY (free) or ANTHROPIC_API_KEY to get real estimates. Assumed 1 tsp olive oil on the broccoli.",
  };
}
