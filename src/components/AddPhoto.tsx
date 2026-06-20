"use client";

import { useRef, useState } from "react";
import type { Analysis, FoodItem } from "@/lib/types";
import { CameraIcon } from "./icons";
import AnalysisReview from "./AnalysisReview";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AddPhoto({
  onLog,
}: {
  onLog: (items: FoodItem[], source: "photo" | "text") => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setAnalysis(null);
    const dataUrl = await fileToDataUrl(file);
    setPreview(dataUrl);
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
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
    setPreview(null);
    setAnalysis(null);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />

      {!preview && (
        <button
          onClick={() => fileRef.current?.click()}
          className="flex w-full flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-card py-14 text-muted transition hover:border-accent/40 hover:text-white"
        >
          <span className="grid h-14 w-14 place-items-center rounded-full bg-accent/10 text-accent">
            <CameraIcon className="h-7 w-7" />
          </span>
          <span className="font-medium text-white">Snap or upload a meal</span>
          <span className="text-xs">AI breaks it into calories &amp; macros</span>
        </button>
      )}

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="meal" className="max-h-64 w-full rounded-2xl object-cover" />
      )}

      {loading && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-card py-7 text-sm text-muted">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          Analyzing your plate…
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-fat/20 bg-fat/10 p-4 text-sm text-fat">
          {error}
          <button onClick={reset} className="ml-2 underline">
            try again
          </button>
        </div>
      )}

      {analysis && <AnalysisReview analysis={analysis} source="photo" onLog={onLog} onReset={reset} />}
    </div>
  );
}
