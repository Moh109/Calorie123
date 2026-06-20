import { z } from "zod";

/** A single nutrition line: either logged, searched, or AI-estimated. */
export const FoodItemSchema = z.object({
  name: z.string(),
  /** Human-readable portion, e.g. "1 cup", "2 eggs", "~200 g". */
  quantity: z.string(),
  /** Best-guess weight in grams (used so portions can be scaled later). */
  estimatedGrams: z.number(),
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  /** How sure the model is about this line. */
  confidence: z.enum(["low", "medium", "high"]),
});
export type FoodItem = z.infer<typeof FoodItemSchema>;

/** What Claude returns for a meal photo. */
export const AnalysisSchema = z.object({
  /** Short label for the whole meal, e.g. "Chicken, rice & broccoli". */
  meal: z.string(),
  items: z.array(FoodItemSchema),
  /** Assumptions made (plate size, hidden oil, etc.) so you can correct it. */
  notes: z.string(),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

/** A row in the food log. */
export interface Entry {
  id: number;
  date: string; // YYYY-MM-DD (local)
  name: string;
  quantity: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: "photo" | "search" | "text" | "manual";
  created_at: string;
}

export interface DailyTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const TargetsSchema = z.object({
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
});
