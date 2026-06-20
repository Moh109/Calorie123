"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ACTIVITY_LABELS,
  GOAL_LABELS,
  bmiCategory,
  bmiValue,
  computeTargets,
  cmToFtIn,
  ftInToCm,
  healthyWeightKg,
  kgToLb,
  lbToKg,
  type Activity,
  type Goal,
  type Profile,
  type Sex,
} from "@/lib/targets";
import { BarsIcon, BoltIcon } from "./icons";

type Units = "metric" | "imperial";
type View = "calories" | "bmi";

export default function ProfileForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial: Profile;
  submitLabel: string;
  onSubmit: (p: Profile) => Promise<void>;
}) {
  const [p, setP] = useState<Profile>(initial);
  const [units, setUnits] = useState<Units>("metric");
  const [view, setView] = useState<View>("calories");
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) =>
    setP((prev) => ({ ...prev, [k]: v }));

  const targets = useMemo(() => computeTargets(p), [p]);
  const ftIn = cmToFtIn(p.heightCm);

  async function submit() {
    setSaving(true);
    try {
      await onSubmit(p);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Primary view toggle — Calories vs BMI */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-card p-1">
        {(
          [
            ["calories", "Calories", BoltIcon],
            ["bmi", "BMI", BarsIcon],
          ] as const
        ).map(([v, label, Icon]) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold uppercase tracking-label transition ${
              view === v ? "bg-accent text-bg shadow-ring" : "text-muted hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <Field label="Sex">
        <div className="grid grid-cols-2 gap-2">
          {(["male", "female"] as Sex[]).map((s) => (
            <Choice key={s} active={p.sex === s} onClick={() => set("sex", s)}>
              {s === "male" ? "Male" : "Female"}
            </Choice>
          ))}
        </div>
      </Field>

      <Field label="Age">
        <NumberInput value={p.age} onChange={(v) => set("age", v)} suffix="yrs" min={13} max={100} />
      </Field>

      <Field
        label="Height"
        aside={<UnitsToggle units={units} onChange={setUnits} />}
      >
        {units === "metric" ? (
          <NumberInput
            value={Math.round(p.heightCm)}
            onChange={(v) => set("heightCm", v)}
            suffix="cm"
            min={120}
            max={230}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <NumberInput
              value={ftIn.ft}
              onChange={(v) => set("heightCm", ftInToCm(clamp(v, 3, 8), ftIn.inch))}
              suffix="ft"
              min={3}
              max={8}
            />
            <NumberInput
              value={ftIn.inch}
              onChange={(v) => set("heightCm", ftInToCm(ftIn.ft, clamp(v, 0, 11)))}
              suffix="in"
              min={0}
              max={11}
            />
          </div>
        )}
      </Field>

      <Field label="Weight">
        {units === "metric" ? (
          <NumberInput
            value={Math.round(p.weightKg)}
            onChange={(v) => set("weightKg", v)}
            suffix="kg"
            min={35}
            max={300}
          />
        ) : (
          <NumberInput
            value={Math.round(kgToLb(p.weightKg))}
            onChange={(v) => set("weightKg", lbToKg(clamp(v, 80, 660)))}
            suffix="lb"
            min={80}
            max={660}
          />
        )}
      </Field>

      <Field label="Activity level">
        <div className="space-y-2">
          {(Object.keys(ACTIVITY_LABELS) as Activity[]).map((a) => (
            <Choice key={a} active={p.activity === a} onClick={() => set("activity", a)} block>
              {ACTIVITY_LABELS[a]}
            </Choice>
          ))}
        </div>
      </Field>

      <Field label="Goal">
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(GOAL_LABELS) as Goal[]).map((g) => (
            <Choice key={g} active={p.goal === g} onClick={() => set("goal", g)}>
              {GOAL_LABELS[g]}
            </Choice>
          ))}
        </div>
      </Field>

      {p.goal !== "maintain" && (
        <Field label={`${p.goal === "bulk" ? "Gain" : "Loss"} pace`}>
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: 0.25, label: "Lean" },
              { v: 0.5, label: "Steady" },
              { v: 0.75, label: "Aggressive" },
            ].map(({ v, label }) => (
              <Choice key={v} active={p.rateKgPerWeek === v} onClick={() => set("rateKgPerWeek", v)}>
                <div className="text-sm">{label}</div>
                <div className="text-[10px] text-muted">
                  {units === "metric" ? `${v} kg/wk` : `${kgToLb(v).toFixed(1)} lb/wk`}
                </div>
              </Choice>
            ))}
          </div>
        </Field>
      )}

      {/* Live preview — Calories or BMI */}
      {view === "calories" ? (
        <CaloriesPreview targets={targets} />
      ) : (
        <BmiPreview profile={p} units={units} />
      )}

      <button
        onClick={submit}
        disabled={saving}
        className="w-full rounded-xl bg-accent py-3.5 font-semibold text-bg transition hover:brightness-105 disabled:opacity-50"
      >
        {saving ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}

// --- previews ---

function CaloriesPreview({ targets }: { targets: ReturnType<typeof computeTargets> }) {
  return (
    <div className="rounded-2xl bg-cardlight p-4">
      <div className="mb-3 text-center label">Your daily targets</div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {(
          [
            ["kcal", targets.calories, "#15e08a"],
            ["Protein", targets.protein, "#3f9bff"],
            ["Carbs", targets.carbs, "#ffc24b"],
            ["Fat", targets.fat, "#ff5c7a"],
          ] as const
        ).map(([label, val, color]) => (
          <div key={label}>
            <div className="text-xl font-bold tabular-nums" style={{ color }}>
              {val}
            </div>
            <div className="label">{label === "kcal" ? "kcal" : `${label} g`}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BmiPreview({ profile, units }: { profile: Profile; units: Units }) {
  const bmi = bmiValue(profile);
  const cat = bmiCategory(bmi);
  const range = healthyWeightKg(profile);
  const marker = Math.min(100, Math.max(0, ((bmi - 15) / 20) * 100));
  const fmt = (kg: number) =>
    units === "metric" ? `${Math.round(kg)} kg` : `${Math.round(kgToLb(kg))} lb`;

  return (
    <div className="rounded-2xl bg-cardlight p-5">
      <div className="mb-3 text-center label">Body mass index</div>
      <div className="flex items-end justify-center gap-2">
        <span className="text-4xl font-extrabold tabular-nums">{bmi.toFixed(1)}</span>
        <span
          className="mb-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style={{ backgroundColor: `${cat.color}26`, color: cat.color }}
        >
          {cat.label}
        </span>
      </div>

      {/* Scale 15–35 */}
      <div className="relative mt-5 h-2 rounded-full">
        <div
          className="h-full rounded-full"
          style={{
            background:
              "linear-gradient(90deg,#3f9bff 0%,#15e08a 18%,#15e08a 50%,#ffc24b 50%,#ffc24b 75%,#ff5c7a 100%)",
          }}
        />
        <div
          className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-bg bg-white"
          style={{ left: `${marker}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-faint">
        <span>15</span>
        <span>18.5</span>
        <span>25</span>
        <span>30</span>
        <span>35</span>
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        Healthy weight for your height:{" "}
        <span className="text-white">
          {fmt(range.low)}–{fmt(range.high)}
        </span>
      </p>
      <p className="mt-2 text-center text-[11px] leading-relaxed text-faint">
        Note: BMI doesn&apos;t account for muscle, so it can read high if you lift. Your
        calorie target still drives tracking.
      </p>
    </div>
  );
}

// --- building blocks ---

function Field({
  label,
  aside,
  children,
}: {
  label: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-medium text-muted">{label}</div>
        {aside}
      </div>
      {children}
    </div>
  );
}

function UnitsToggle({ units, onChange }: { units: Units; onChange: (u: Units) => void }) {
  return (
    <div className="flex gap-0.5 rounded-full bg-cardlight p-0.5 text-[11px]">
      {(["metric", "imperial"] as const).map((u) => (
        <button
          key={u}
          onClick={() => onChange(u)}
          className={`rounded-full px-2.5 py-1 font-medium capitalize transition ${
            units === u ? "bg-accent text-bg" : "text-muted"
          }`}
        >
          {u}
        </button>
      ))}
    </div>
  );
}

function Choice({
  active,
  onClick,
  block,
  children,
}: {
  active: boolean;
  onClick: () => void;
  block?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl px-3 py-2.5 text-center transition ${block ? "w-full text-left" : ""} ${
        active ? "bg-accent text-bg font-semibold" : "bg-card text-white hover:bg-cardlight"
      }`}
    >
      {children}
    </button>
  );
}

function NumberInput({
  value,
  onChange,
  suffix,
  min,
  max,
}: {
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
}) {
  // String-backed so you can clear the field and type freely; clamp only on blur.
  const [text, setText] = useState(String(value));

  useEffect(() => {
    if (Number(text) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="flex items-center gap-2 rounded-xl bg-card px-3 focus-within:ring-1 focus-within:ring-accent/40">
      <input
        type="number"
        inputMode="numeric"
        value={text}
        onChange={(e) => {
          const raw = e.target.value;
          setText(raw);
          const n = parseFloat(raw);
          if (!Number.isNaN(n)) onChange(n);
        }}
        onBlur={() => {
          let n = parseFloat(text);
          if (Number.isNaN(n)) n = min ?? 0;
          if (min !== undefined) n = Math.max(min, n);
          if (max !== undefined) n = Math.min(max, n);
          setText(String(n));
          onChange(n);
        }}
        className="w-full bg-transparent py-2.5 outline-none"
      />
      {suffix && <span className="text-sm text-muted">{suffix}</span>}
    </div>
  );
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}
