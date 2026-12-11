import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_COOKIE } from "@/lib/auth";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createSupabaseServer();
  if (supabase) await supabase.auth.signOut();
  const jar = await cookies();
  jar.delete(DEMO_COOKIE);
  return NextResponse.redirect(new URL("/login", req.url));
}
