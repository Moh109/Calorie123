import type { FoodItem } from "./types";

const BASE = "https://api.nal.usda.gov/fdc/v1";

// USDA nutrient numbers we care about.
const N = {
  calories: "208", // Energy (kcal)
  protein: "203",
  fat: "204",
  carbs: "205",
} as const;

interface UsdaNutrient {
  nutrientNumber?: string;
  value?: number;
}
interface UsdaFood {
  description: string;
  brandName?: string;
  brandOwner?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients?: UsdaNutrient[];
}

/** A search hit normalized to per-100g macros plus a default serving. */
export interface FoodSearchResult {
  name: string;
  brand?: string;
  /** Per 100 g. */
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  /** USDA-reported serving size in grams, if any. */
  servingGrams?: number;
}

function num(food: UsdaFood, nutrientNumber: string): number {
  const hit = food.foodNutrients?.find((n) => n.nutrientNumber === nutrientNumber);
  return Math.max(0, Math.round((hit?.value ?? 0) * 10) / 10);
}

export async function searchFoods(query: string): Promise<FoodSearchResult[]> {
  const key = process.env.USDA_API_KEY || "DEMO_KEY";
  const url = `${BASE}/foods/search?api_key=${encodeURIComponent(key)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      pageSize: 20,
      dataType: ["Branded", "Foundation", "SR Legacy", "Survey (FNDDS)"],
    }),
  });

  if (!res.ok) {
    throw new Error(`USDA search failed (${res.status}). Check USDA_API_KEY or rate limits.`);
  }

  const data = (await res.json()) as { foods?: UsdaFood[] };
  const foods = data.foods ?? [];

  return foods
    .map((f): FoodSearchResult => {
      // USDA "Branded" reports nutrients per 100g already.
      const servingGrams =
        f.servingSizeUnit && /^g$/i.test(f.servingSizeUnit) ? f.servingSize : undefined;
      return {
        name: titleCase(f.description),
        brand: f.brandName || f.brandOwner || undefined,
        per100g: {
          calories: num(f, N.calories),
          protein: num(f, N.protein),
          carbs: num(f, N.carbs),
          fat: num(f, N.fat),
        },
        servingGrams: servingGrams && servingGrams > 0 ? servingGrams : undefined,
      };
    })
    .filter((r) => r.per100g.calories > 0 || r.per100g.protein > 0);
}

/** Scale a per-100g result to a given gram amount, producing a loggable item. */
export function scaleToGrams(r: FoodSearchResult, grams: number): FoodItem {
  const f = grams / 100;
  return {
    name: r.brand ? `${r.name} (${r.brand})` : r.name,
    quantity: `${Math.round(grams)} g`,
    estimatedGrams: Math.round(grams),
    calories: Math.round(r.per100g.calories * f),
    protein: Math.round(r.per100g.protein * f),
    carbs: Math.round(r.per100g.carbs * f),
    fat: Math.round(r.per100g.fat * f),
    confidence: "high",
  };
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}
