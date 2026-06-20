import { NextResponse } from "next/server";
import { getProfile, getTargets, setTargets } from "@/lib/db";
import { TargetsSchema } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ targets: await getTargets(), profile: await getProfile() });
}

export async function PUT(req: Request) {
  const parsed = TargetsSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid targets" }, { status: 400 });
  }
  return NextResponse.json({ targets: await setTargets(parsed.data) });
}
