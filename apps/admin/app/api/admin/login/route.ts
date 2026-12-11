import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_COOKIE } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/env";

export async function POST(req: Request) {
  const body = (await req.json()) as { password?: string };
  if (supabaseConfigured()) {
    return NextResponse.json({ error: "Use Supabase sign-in" }, { status: 400 });
  }
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Connect Mumbai Supabase" }, { status: 403 });
  }
  const expected = process.env.ADMIN_DEMO_PASSWORD || "demo-admin";
  if (body.password !== expected) {
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }
  const jar = await cookies();
  jar.set(DEMO_COOKIE, "1", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const jar = await cookies();
  jar.delete(DEMO_COOKIE);
  return NextResponse.json({ ok: true });
}
