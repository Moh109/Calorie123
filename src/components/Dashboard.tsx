"use client";

import type { DailyTargets, Entry } from "@/lib/types";
import { round, sumEntries, type Totals } from "@/lib/util";

function Ring({
  value,
  target,
  size,
  stroke,
  color,
  glow,
  children,
}: {
  value: number;
  target: number;
  size: number;
  stroke: number;
  color: string;
  glow?: boolean;
  children?: React.ReactNode;
}) {
  const pct = target > 0 ? Math.min(value / target, 1) : 0;
  const over = target > 0 && value > target;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const trackColor = over ? "#ff5c7a" : color;

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#161c24" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={glow ? { filter: `drop-shadow(0 0 6px ${trackColor}66)` } : undefined}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center">{children}</div>
    </div>
  );
}

function MacroRing({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Ring value={value} target={target} size={84} stroke={7} color={color}>
        <span className="text-base font-bold tabular-nums">{round(value)}</span>
        <span className="text-[9px] text-faint tabular-nums">/{round(target)}g</span>
      </Ring>
      <span className="label" style={{ color }}>
        {label}
      </span>
    </div>
  );
}

export default function Dashboard({
  entries,
  targets,
}: {
  entries: Entry[];
  targets: DailyTargets;
}) {
  const totals: Totals = sumEntries(entries);
  const remaining = targets.calories - totals.calories;
  const over = remaining < 0;

  return (
    <section className="card p-6 shadow-ring sm:p-8">
      <div className="flex flex-col items-center gap-8 lg:flex-row lg:justify-around lg:gap-6">
        <Ring value={totals.calories} target={targets.calories} size={208} stroke={16} color="#15e08a" glow>
          <span className="label mb-1">Calories</span>
          <span className="text-5xl font-extrabold tabular-nums tracking-tight">
            {round(totals.calories)}
          </span>
          <span className="mt-1 text-xs text-muted tabular-nums">of {round(targets.calories)}</span>
          <span
            className={`mt-3 rounded-full px-3 py-1 text-xs font-semibold ${
              over ? "bg-fat/15 text-fat" : "bg-accent/15 text-accent"
            }`}
          >
            {over ? `${round(-remaining)} over` : `${round(remaining)} left`}
          </span>
        </Ring>

        <div className="flex items-start justify-center gap-6 sm:gap-9">
          <MacroRing label="Protein" value={totals.protein} target={targets.protein} color="#3f9bff" />
          <MacroRing label="Carbs" value={totals.carbs} target={targets.carbs} color="#ffc24b" />
          <MacroRing label="Fat" value={totals.fat} target={targets.fat} color="#ff5c7a" />
        </div>
      </div>
    </section>
  );
}
