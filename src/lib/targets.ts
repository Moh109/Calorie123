import { z } from "zod";
import type { DailyTargets } from "./types";

// Pure target math — safe to import on both client and server (no Node deps).

export type Sex = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type Goal = "cut" | "maintain" | "bulk";

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
  /** Desired pace in kg/week (magnitude; ignored when goal is "maintain"). */
  rateKgPerWeek: number;
}

export const ProfileSchema = z.object({
  sex: z.enum(["male", "female"]),
  age: z.number().min(13).max(100),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(300),
  activity: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
  goal: z.enum(["cut", "maintain", "bulk"]),
  rateKgPerWeek: z.number().min(0).max(1.5),
});

export const ACTIVITY_FACTORS: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const ACTIVITY_LABELS: Record<Activity, string> = {
  sedentary: "Sedentary — desk job, little exercise",
  light: "Light — exercise 1–3 days/week",
  moderate: "Moderate — exercise 3–5 days/week",
  active: "Active — exercise 6–7 days/week",
  very_active: "Very active — hard training or physical job",
};

export const GOAL_LABELS: Record<Goal, string> = {
  cut: "Lose fat",
  maintain: "Maintain",
  bulk: "Build muscle (bulk)",
};

/** Mifflin-St Jeor basal metabolic rate. */
export function bmr(p: Profile): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === "male" ? base + 5 : base - 161;
}

/** Total daily energy expenditure. */
export function tdee(p: Profile): number {
  return bmr(p) * ACTIVITY_FACTORS[p.activity];
}

/**
 * Compute daily calorie + macro targets from a profile.
 * - calories: TDEE adjusted by goal pace (~7700 kcal per kg of bodyweight).
 * - protein: 2.0 g/kg when cutting, otherwise 1.8 g/kg.
 * - fat: 25% of calories.
 * - carbs: whatever calories remain.
 */
export function computeTargets(p: Profile): DailyTargets {
  const KCAL_PER_KG = 7700;
  const dailyDelta = (p.rateKgPerWeek * KCAL_PER_KG) / 7;

  let calories = tdee(p);
  if (p.goal === "bulk") calories += dailyDelta;
  else if (p.goal === "cut") calories -= dailyDelta;
  calories = Math.max(1200, Math.round(calories / 10) * 10);

  const proteinPerKg = p.goal === "cut" ? 2.0 : 1.8;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));

  return { calories, protein, carbs, fat };
}

// --- BMI (informational readout) ---

export type BmiCategory = "Underweight" | "Normal" | "Overweight" | "Obese";

export function bmiValue(p: Profile): number {
  const h = p.heightCm / 100;
  return p.weightKg / (h * h);
}

export function bmiCategory(bmi: number): { label: BmiCategory; color: string } {
  if (bmi < 18.5) return { label: "Underweight", color: "#3f9bff" };
  if (bmi < 25) return { label: "Normal", color: "#15e08a" };
  if (bmi < 30) return { label: "Overweight", color: "#ffc24b" };
  return { label: "Obese", color: "#ff5c7a" };
}

/** Healthy weight range (kg) for this height, BMI 18.5–24.9. */
export function healthyWeightKg(p: Profile): { low: number; high: number } {
  const h = p.heightCm / 100;
  return { low: 18.5 * h * h, high: 24.9 * h * h };
}

// --- Unit helpers (UI stores canonical metric) ---

export const lbToKg = (lb: number) => lb * 0.45359237;
export const kgToLb = (kg: number) => kg / 0.45359237;
export const ftInToCm = (ft: number, inch: number) => (ft * 12 + inch) * 2.54;
export const cmToFtIn = (cm: number) => {
  const totalIn = cm / 2.54;
  return { ft: Math.floor(totalIn / 12), inch: Math.round(totalIn % 12) };
};

export const DEFAULT_PROFILE: Profile = {
  sex: "male",
  age: 25,
  heightCm: 178,
  weightKg: 75,
  activity: "moderate",
  goal: "bulk",
  rateKgPerWeek: 0.25,
};
