import { NextResponse } from "next/server";
import { getProfile, setProfile, setTargets } from "@/lib/db";
import { ProfileSchema, computeTargets } from "@/lib/targets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ profile: await getProfile() });
}

/**
 * Save a profile and (re)compute the daily targets from it.
 * Returns both so the client can update its dashboard immediately.
 */
export async function PUT(req: Request) {
  const parsed = ProfileSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile", issues: parsed.error.issues }, { status: 400 });
  }
  const profile = await setProfile(parsed.data);
  const targets = await setTargets(computeTargets(profile));
  return NextResponse.json({ profile, targets });
}
