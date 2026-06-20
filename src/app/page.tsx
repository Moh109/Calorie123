"use client";

import { useCallback, useEffect, useState } from "react";
import type { DailyTargets, Entry, FoodItem } from "@/lib/types";
import type { Profile } from "@/lib/targets";
import { localDate, prettyDate, shiftDate } from "@/lib/util";
import Dashboard from "@/components/Dashboard";
import AddPhoto from "@/components/AddPhoto";
import AddText from "@/components/AddText";
import AddSearch from "@/components/AddSearch";
import Settings from "@/components/Settings";
import Onboarding from "@/components/Onboarding";
import Footer from "@/components/Footer";
import Wordmark from "@/components/Wordmark";
import {
  CameraIcon,
  ChevronLeft,
  ChevronRight,
  HomeIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TargetIcon,
  TrashIcon,
} from "@/components/icons";

type Tab = "today" | "add" | "settings";
type AddMode = "photo" | "text" | "search";

export default function Home() {
  const [tab, setTab] = useState<Tab>("today");
  const [addMode, setAddMode] = useState<AddMode>("photo");
  const [date, setDate] = useState(localDate());
  const [entries, setEntries] = useState<Entry[]>([]);
  const [targets, setTargets] = useState<DailyTargets>({
    calories: 3000,
    protein: 180,
    carbs: 350,
    fat: 90,
  });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);

  const loadEntries = useCallback(async (d: string) => {
    const res = await fetch(`/api/entries?date=${d}`);
    if (res.ok) setEntries((await res.json()).entries);
  }, []);

  useEffect(() => {
    loadEntries(date);
  }, [date, loadEntries]);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        setTargets(d.targets);
        setProfile(d.profile ?? null);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const saveProfile = useCallback(async (p: Profile) => {
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    });
    if (res.ok) {
      const data = await res.json();
      setProfile(data.profile);
      setTargets(data.targets);
      setTab("today");
    }
  }, []);

  const logItems = useCallback(
    async (items: FoodItem[], source: "photo" | "text" | "search") => {
      for (const it of items) {
        await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date,
            name: it.name,
            quantity: it.quantity,
            grams: it.estimatedGrams,
            calories: it.calories,
            protein: it.protein,
            carbs: it.carbs,
            fat: it.fat,
            source,
          }),
        });
      }
      await loadEntries(date);
      setTab("today");
    },
    [date, loadEntries],
  );

  async function removeEntry(id: number) {
    await fetch(`/api/entries/${id}`, { method: "DELETE" });
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  async function saveTargets(t: DailyTargets) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(t),
    });
    if (res.ok) setTargets((await res.json()).targets);
  }

  if (!loaded) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="animate-pulse">
          <Wordmark className="text-3xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return <Onboarding onComplete={saveProfile} />;
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 pb-28 pt-6 sm:px-6">
      <header className="mb-6 flex items-center justify-between">
        <Wordmark className="text-2xl" />
        {tab === "today" && (
          <div className="flex items-center gap-1 rounded-full border border-line bg-card p-1">
            <button
              onClick={() => setDate((d) => shiftDate(d, -1))}
              className="grid h-7 w-7 place-items-center text-muted transition hover:text-white"
              aria-label="previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[5.5rem] text-center text-sm font-medium">{prettyDate(date)}</span>
            <button
              onClick={() => setDate((d) => (d < localDate() ? shiftDate(d, 1) : d))}
              disabled={date >= localDate()}
              className="grid h-7 w-7 place-items-center text-muted transition hover:text-white disabled:opacity-30"
              aria-label="next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      <div className="flex-1">
        {tab === "today" && (
          <div className="space-y-5">
            <Dashboard entries={entries} targets={targets} />

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="label">Today&apos;s log</h2>
                <button
                  onClick={() => setTab("add")}
                  className="flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-bg"
                >
                  <PlusIcon className="h-3.5 w-3.5" /> Add food
                </button>
              </div>

              {entries.length === 0 ? (
                <div className="card p-8 text-center text-sm text-muted">
                  Nothing logged yet.
                  <br />
                  Tap <span className="text-white">Add food</span> to snap a meal.
                </div>
              ) : (
                <ul className="space-y-2">
                  {entries.map((e) => (
                    <li key={e.id} className="card flex items-center gap-3 p-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{e.name}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                          <span className="truncate">{e.quantity}</span>
                          <span className="text-faint">·</span>
                          <span className="text-protein">{Math.round(e.protein)}P</span>
                          <span className="text-carbs">{Math.round(e.carbs)}C</span>
                          <span className="text-fat">{Math.round(e.fat)}F</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold tabular-nums text-accent">{Math.round(e.calories)}</div>
                        <div className="label">kcal</div>
                      </div>
                      <button
                        onClick={() => removeEntry(e.id)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-faint transition hover:bg-cardlight hover:text-fat"
                        aria-label="delete"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {tab === "add" && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-1 rounded-full border border-line bg-card p-1">
              {(
                [
                  ["photo", "Photo", CameraIcon],
                  ["text", "Describe", PencilIcon],
                  ["search", "Search", SearchIcon],
                ] as const
              ).map(([m, label, Icon]) => (
                <button
                  key={m}
                  onClick={() => setAddMode(m)}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-medium transition ${
                    addMode === m ? "bg-accent text-bg" : "text-muted hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>

            {addMode === "photo" && <AddPhoto onLog={logItems} />}
            {addMode === "text" && <AddText onLog={logItems} />}
            {addMode === "search" && <AddSearch onLog={logItems} />}
          </div>
        )}

        {tab === "settings" && (
          <Settings
            profile={profile}
            targets={targets}
            onSaveProfile={saveProfile}
            onSaveTargets={saveTargets}
          />
        )}
      </div>

      <Footer />

      {/* Bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-2xl">
          {(
            [
              ["today", "Today", HomeIcon],
              ["add", "Add", PlusIcon],
              ["settings", "Targets", TargetIcon],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex flex-1 flex-col items-center gap-1 py-3 text-[11px] font-medium transition ${
                tab === key ? "text-accent" : "text-faint hover:text-muted"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
