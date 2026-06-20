import { NextResponse } from "next/server";
import { z } from "zod";
import { addEntry, listEntries } from "@/lib/db";

export const runtime = "nodejs";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const NewEntrySchema = z.object({
  date: z.string().regex(DATE_RE),
  name: z.string().min(1),
  quantity: z.string().default(""),
  grams: z.number().default(0),
  calories: z.number(),
  protein: z.number().default(0),
  carbs: z.number().default(0),
  fat: z.number().default(0),
  source: z.enum(["photo", "search", "text", "manual"]).default("manual"),
});

export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date");
  if (!date || !DATE_RE.test(date)) {
    return NextResponse.json({ error: "Provide ?date=YYYY-MM-DD" }, { status: 400 });
  }
  return NextResponse.json({ entries: await listEntries(date) });
}

export async function POST(req: Request) {
  const parsed = NewEntrySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid entry", issues: parsed.error.issues }, { status: 400 });
  }
  return NextResponse.json({ entry: await addEntry(parsed.data) }, { status: 201 });
}
