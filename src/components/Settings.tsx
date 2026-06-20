"use client";

import { useState } from "react";
import type { DailyTargets } from "@/lib/types";
import { DEFAULT_PROFILE, type Profile } from "@/lib/targets";
import ProfileForm from "./ProfileForm";

export default function Settings({
  profile,
  targets,
  onSaveProfile,
  onSaveTargets,
}: {
  profile: Profile | null;
  targets: DailyTargets;
  onSaveProfile: (p: Profile) => Promise<void>;
  onSaveTargets: (t: DailyTargets) => Promise<void>;
}) {
  const [form, setForm] = useState<DailyTargets>(targets);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function set(k: keyof DailyTargets, v: string) {
    setForm((f) => ({ ...f, [k]: Math.max(0, Number(v) || 0) }));
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    try {
      await onSaveTargets(form);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  const macroCals = form.protein * 4 + form.carbs * 4 + form.fat * 9;

  const fields: { key: keyof DailyTargets; label: string; unit: string }[] = [
    { key: "calories", label: "Daily calories", unit: "kcal" },
    { key: "protein", label: "Protein", unit: "g" },
    { key: "carbs", label: "Carbs", unit: "g" },
    { key: "fat", label: "Fat", unit: "g" },
  ];

  return (
    <div className="space-y-4">
      {/* Profile-driven targets */}
      <div className="card p-5">
        <h2 className="mb-1 font-semibold">Your stats &amp; goal</h2>
        <p className="mb-4 text-sm text-muted">
          Update these and tap recalculate to refresh your daily targets.
        </p>
        <ProfileForm
          initial={profile ?? DEFAULT_PROFILE}
          submitLabel="Recalculate targets"
          onSubmit={onSaveProfile}
        />
      </div>

      {/* Manual override */}
      <div className="card p-5">
        <h2 className="mb-1 font-semibold">Fine-tune targets</h2>
        <p className="mb-4 text-sm text-muted">
          Override the calculated numbers if you want. These drive the rings on Today.
        </p>

        <div className="space-y-3">
          {fields.map(({ key, label, unit }) => (
            <label key={key} className="flex items-center justify-between gap-4">
              <span className="text-sm">{label}</span>
              <span className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  value={form[key]}
                  onChange={(e) => set(key, e.target.value)}
                  className="w-28 rounded-lg bg-cardlight px-3 py-2 text-right outline-none"
                />
                <span className="w-8 text-sm text-muted">{unit}</span>
              </span>
            </label>
          ))}
        </div>

        <p className="mt-4 text-xs text-muted">
          Macros add up to <span className="text-white">{Math.round(macroCals)} kcal</span>
          {Math.abs(macroCals - form.calories) > 50 && (
            <span className="text-carbs">
              {" "}
              — {macroCals > form.calories ? "over" : "under"} your calorie target by{" "}
              {Math.abs(Math.round(macroCals - form.calories))} kcal
            </span>
          )}
          .
        </p>

        <button
          onClick={save}
          disabled={saving}
          className="mt-4 w-full rounded-xl bg-cardlight py-3 font-semibold disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save manual override"}
        </button>
      </div>
    </div>
  );
}
