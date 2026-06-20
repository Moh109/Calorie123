"use client";

import { useState } from "react";
import type { FoodItem } from "@/lib/types";
import type { FoodSearchResult } from "@/lib/usda";
import { SearchIcon } from "./icons";

function scale(r: FoodSearchResult, grams: number): FoodItem {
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

export default function AddSearch({
  onLog,
}: {
  onLog: (items: FoodItem[], source: "search") => Promise<void>;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<FoodSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<FoodSearchResult | null>(null);
  const [grams, setGrams] = useState(100);
  const [saving, setSaving] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setSelected(null);
    try {
      const res = await fetch(`/api/foods/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed.");
      setResults(data.results as FoodSearchResult[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  function pick(r: FoodSearchResult) {
    setSelected(r);
    setGrams(r.servingGrams && r.servingGrams > 0 ? r.servingGrams : 100);
  }

  async function add() {
    if (!selected) return;
    setSaving(true);
    try {
      await onLog([scale(selected, grams)], "search");
      setSelected(null);
      setResults([]);
      setQ("");
    } finally {
      setSaving(false);
    }
  }

  const preview = selected ? scale(selected, grams) : null;

  return (
    <div className="space-y-4">
      <form onSubmit={search} className="flex gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-card px-4">
          <SearchIcon className="h-4 w-4 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a food…"
            className="w-full bg-transparent py-3 outline-none placeholder:text-faint"
          />
        </div>
        <button className="rounded-xl bg-accent px-5 font-semibold text-bg">Go</button>
      </form>

      {loading && <p className="py-2 text-center text-sm text-muted">Searching…</p>}
      {error && (
        <p className="rounded-xl border border-fat/20 bg-fat/10 p-3 text-sm text-fat">{error}</p>
      )}

      {!selected &&
        results.map((r, i) => (
          <button
            key={i}
            onClick={() => pick(r)}
            className="card flex w-full items-center justify-between p-3.5 text-left transition hover:bg-cardlight"
          >
            <div className="min-w-0">
              <div className="truncate font-medium">{r.name}</div>
              {r.brand && <div className="truncate text-xs text-muted">{r.brand}</div>}
            </div>
            <div className="ml-3 shrink-0 text-right">
              <div className="font-bold text-accent">{r.per100g.calories}</div>
              <div className="label">per 100g</div>
            </div>
          </button>
        ))}

      {selected && preview && (
        <div className="card space-y-4 p-5">
          <div>
            <div className="font-semibold">{selected.name}</div>
            {selected.brand && <div className="text-xs text-muted">{selected.brand}</div>}
          </div>

          <label className="block">
            <span className="label">Amount (grams)</span>
            <input
              type="number"
              inputMode="numeric"
              value={grams}
              onChange={(e) => setGrams(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-lg bg-cardlight px-3 py-2.5 outline-none focus:ring-1 focus:ring-accent/40"
            />
          </label>

          <div className="grid grid-cols-4 gap-2 text-center">
            {(
              [
                ["kcal", preview.calories, "#15e08a"],
                ["P", preview.protein, "#3f9bff"],
                ["C", preview.carbs, "#ffc24b"],
                ["F", preview.fat, "#ff5c7a"],
              ] as const
            ).map(([label, val, color]) => (
              <div key={label} className="rounded-xl bg-cardlight py-2.5">
                <div className="text-lg font-bold tabular-nums" style={{ color }}>
                  {val}
                </div>
                <div className="label">{label}</div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setSelected(null)}
              className="flex-1 rounded-xl bg-cardlight py-3 font-medium"
            >
              Back
            </button>
            <button
              onClick={add}
              disabled={saving}
              className="flex-1 rounded-xl bg-accent py-3 font-semibold text-bg disabled:opacity-50"
            >
              {saving ? "Adding…" : "Add to log"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
