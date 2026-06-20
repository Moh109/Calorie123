"use client";

import { useState } from "react";
import type { Analysis, FoodItem } from "@/lib/types";
import { CloseIcon } from "./icons";

const numField = (v: number) => (Number.isFinite(v) ? String(v) : "0");

/** Editable breakdown shown after a photo or text analysis, with a Log button. */
export default function AnalysisReview({
  analysis,
  source,
  onLog,
  onReset,
}: {
  analysis: Analysis;
  source: "photo" | "text";
  onLog: (items: FoodItem[], source: "photo" | "text") => Promise<void>;
  onReset: () => void;
}) {
  const [items, setItems] = useState<FoodItem[]>(analysis.items);
  const [saving, setSaving] = useState(false);

  function updateItem(i: number, patch: Partial<FoodItem>) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  function removeItem(i: number) {
    setItems((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function logMeal() {
    if (items.length === 0) return;
    setSaving(true);
    try {
      await onLog(items, source);
    } finally {
      setSaving(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="card p-6 text-center text-sm text-muted">
        No items left.
        <button onClick={onReset} className="ml-2 text-accent underline">
          start over
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-semibold">{analysis.meal}</h3>
        <button onClick={onReset} className="text-xs text-muted underline">
          {source === "photo" ? "retake" : "clear"}
        </button>
      </div>

      {items.map((it, i) => (
        <div key={i} className="card p-3.5">
          <div className="flex items-start gap-2">
            <input
              value={it.name}
              onChange={(e) => updateItem(i, { name: e.target.value })}
              className="flex-1 bg-transparent font-medium outline-none"
            />
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-label ${
                it.confidence === "high"
                  ? "bg-accent/15 text-accent"
                  : it.confidence === "medium"
                    ? "bg-carbs/15 text-carbs"
                    : "bg-fat/15 text-fat"
              }`}
            >
              {it.confidence}
            </span>
            <button
              onClick={() => removeItem(i)}
              className="grid h-6 w-6 place-items-center text-faint hover:text-fat"
              aria-label="remove"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          <input
            value={it.quantity}
            onChange={(e) => updateItem(i, { quantity: e.target.value })}
            className="mt-1 w-full bg-transparent text-sm text-muted outline-none"
          />
          <div className="mt-3 grid grid-cols-4 gap-2">
            {(["calories", "protein", "carbs", "fat"] as const).map((k) => (
              <label key={k} className="flex flex-col gap-1">
                <span className="label">{k === "calories" ? "kcal" : k}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={numField(it[k])}
                  onChange={(e) => updateItem(i, { [k]: Number(e.target.value) || 0 })}
                  className="rounded-lg bg-cardlight px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-accent/40"
                />
              </label>
            ))}
          </div>
        </div>
      ))}

      {analysis.notes && (
        <p className="card p-3.5 text-xs leading-relaxed text-muted">
          <span className="font-semibold text-white">Assumptions: </span>
          {analysis.notes}
        </p>
      )}

      <button
        onClick={logMeal}
        disabled={saving}
        className="w-full rounded-xl bg-accent py-3.5 font-semibold text-bg transition hover:brightness-105 disabled:opacity-50"
      >
        {saving ? "Logging…" : `Log ${items.length} item${items.length > 1 ? "s" : ""}`}
      </button>
    </div>
  );
}
