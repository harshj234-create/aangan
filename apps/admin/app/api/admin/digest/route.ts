import { NextResponse } from "next/server";
import { audit } from "@/lib/auth";
import { withAdmin } from "@/lib/guard";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

/** Save / mark copied. Nothing auto-posts to WhatsApp. */
export async function POST(req: Request) {
  const g = await withAdmin();
  if ("res" in g) return g.res;
  const body = (await req.json()) as {
    society_id: string;
    text: string;
    approved?: boolean;
    copied?: boolean;
  };
  if (!body.society_id || !body.text?.trim()) {
    return NextResponse.json({ error: "Missing body" }, { status: 400 });
  }

  if (!supabaseConfigured()) {
    return NextResponse.json({ ok: true, demo: true });
  }

  const supabase = await createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Offline" }, { status: 500 });
  const { error } = await supabase.from("digest_messages").insert({
    society_id: body.society_id,
    body: body.text.trim(),
    approved: !!body.approved,
    copied_at: body.copied ? new Date().toISOString() : null,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await audit(g.admin.id, body.copied ? "digest.copy" : body.approved ? "digest.approve" : "digest.save", body.society_id);
  return NextResponse.json({ ok: true });
}
