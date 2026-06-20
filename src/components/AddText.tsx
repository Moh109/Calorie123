"use client";

import { useState } from "react";
import type { Analysis, FoodItem } from "@/lib/types";
import AnalysisReview from "./AnalysisReview";

const EXAMPLES = [
  "2 scrambled eggs, 2 toast with butter, black coffee",
  "Chipotle chicken bowl with rice, beans, cheese & guac",
  "Protein shake with 1 scoop whey and 300ml milk",
];

export default function AddText({
  onLog,
}: {
  onLog: (items: FoodItem[], source: "photo" | "text") => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  async function analyze() {
    if (!text.trim()) return;
    setError(null);
    setAnalysis(null);
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      setAnalysis(data as Analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setAnalysis(null);
    setError(null);
  }

  if (analysis) {
    return <AnalysisReview analysis={analysis} source="text" onLog={onLog} onReset={reset} />;
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <label className="label">Describe your meal</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="e.g. grilled chicken breast, 1 cup rice, side salad with dressing"
          className="mt-2 w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-faint"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => setText(ex)}
            className="rounded-full border border-line bg-card px-3 py-1.5 text-xs text-muted transition hover:text-white"
          >
            {ex.length > 34 ? ex.slice(0, 34) + "…" : ex}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-2xl border border-fat/20 bg-fat/10 p-4 text-sm text-fat">{error}</div>
      )}

      <button
        onClick={analyze}
        disabled={loading || !text.trim()}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 font-semibold text-bg transition hover:brightness-105 disabled:opacity-40"
      >
        {loading && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-bg border-t-transparent" />
        )}
        {loading ? "Analyzing…" : "Get macros"}
      </button>
    </div>
  );
}
