import { createClient, type Client, type Row } from "@libsql/client";
import path from "node:path";
import fs from "node:fs";
import type { DailyTargets, Entry } from "./types";
import type { Profile } from "./targets";

// One client + one init promise across hot reloads / serverless invocations.
const g = globalThis as unknown as { __mohClient?: Client; __mohInit?: Promise<void> };

const DEFAULT_TARGETS: DailyTargets = { calories: 3000, protein: 180, carbs: 350, fat: 90 };

function client(): Client {
  if (!g.__mohClient) {
    const url = process.env.TURSO_DATABASE_URL;
    if (url) {
      // Production (e.g. Vercel) — hosted libSQL / Turso.
      g.__mohClient = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
    } else {
      // Local dev — a plain SQLite file on disk.
      const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
      fs.mkdirSync(dataDir, { recursive: true });
      g.__mohClient = createClient({ url: `file:${path.join(dataDir, "mohcals.db")}` });
    }
  }
  return g.__mohClient;
}

async function init(): Promise<void> {
  const c = client();
  await c.batch(
    [
      `CREATE TABLE IF NOT EXISTS entries (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        date       TEXT    NOT NULL,
        name       TEXT    NOT NULL,
        quantity   TEXT    NOT NULL DEFAULT '',
        grams      REAL    NOT NULL DEFAULT 0,
        calories   REAL    NOT NULL DEFAULT 0,
        protein    REAL    NOT NULL DEFAULT 0,
        carbs      REAL    NOT NULL DEFAULT 0,
        fat        REAL    NOT NULL DEFAULT 0,
        source     TEXT    NOT NULL DEFAULT 'manual',
        created_at TEXT    NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE INDEX IF NOT EXISTS idx_entries_date ON entries(date)`,
      `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    ],
    "write",
  );

  const seeded = await c.execute("SELECT 1 FROM settings WHERE key = 'targets'");
  if (seeded.rows.length === 0) {
    await c.execute({
      sql: "INSERT INTO settings (key, value) VALUES ('targets', ?)",
      args: [JSON.stringify(DEFAULT_TARGETS)],
    });
  }
}

function ready(): Promise<void> {
  if (!g.__mohInit) g.__mohInit = init();
  return g.__mohInit;
}

function toEntry(r: Row): Entry {
  return {
    id: Number(r.id),
    date: String(r.date),
    name: String(r.name),
    quantity: String(r.quantity),
    grams: Number(r.grams),
    calories: Number(r.calories),
    protein: Number(r.protein),
    carbs: Number(r.carbs),
    fat: Number(r.fat),
    source: r.source as Entry["source"],
    created_at: String(r.created_at),
  };
}

// --- Entries ---------------------------------------------------------------

export async function listEntries(date: string): Promise<Entry[]> {
  await ready();
  const res = await client().execute({
    sql: "SELECT * FROM entries WHERE date = ? ORDER BY created_at ASC, id ASC",
    args: [date],
  });
  return res.rows.map(toEntry);
}

export async function addEntry(e: Omit<Entry, "id" | "created_at">): Promise<Entry> {
  await ready();
  const c = client();
  const ins = await c.execute({
    sql: `INSERT INTO entries (date, name, quantity, grams, calories, protein, carbs, fat, source)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [e.date, e.name, e.quantity, e.grams, e.calories, e.protein, e.carbs, e.fat, e.source],
  });
  const id = Number(ins.lastInsertRowid);
  const row = await c.execute({ sql: "SELECT * FROM entries WHERE id = ?", args: [id] });
  return toEntry(row.rows[0]);
}

export async function deleteEntry(id: number): Promise<boolean> {
  await ready();
  const res = await client().execute({ sql: "DELETE FROM entries WHERE id = ?", args: [id] });
  return res.rowsAffected > 0;
}

// --- Settings --------------------------------------------------------------

async function getJson<T>(key: string): Promise<T | null> {
  await ready();
  const res = await client().execute({
    sql: "SELECT value FROM settings WHERE key = ?",
    args: [key],
  });
  return res.rows.length ? (JSON.parse(String(res.rows[0].value)) as T) : null;
}

async function setJson(key: string, value: unknown): Promise<void> {
  await ready();
  await client().execute({
    sql: "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    args: [key, JSON.stringify(value)],
  });
}

export async function getTargets(): Promise<DailyTargets> {
  return (await getJson<DailyTargets>("targets")) ?? DEFAULT_TARGETS;
}

export async function setTargets(t: DailyTargets): Promise<DailyTargets> {
  await setJson("targets", t);
  return t;
}

export async function getProfile(): Promise<Profile | null> {
  return getJson<Profile>("profile");
}

export async function setProfile(p: Profile): Promise<Profile> {
  await setJson("profile", p);
  return p;
}
