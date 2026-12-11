import { NextResponse } from "next/server";
import { audit } from "@/lib/auth";
import { demoState } from "@/lib/demo-store";
import { withAdmin } from "@/lib/guard";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

type Action = "approve" | "send_back";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await withAdmin();
  if ("res" in g) return g.res;
  const { id } = await params;
  const body = (await req.json()) as { action?: Action };
  if (body.action !== "approve" && body.action !== "send_back") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  // Never set bank_checked / simulate penny-drop or FSSAI pass from this desk.
  const level = body.action === "approve" ? "verified" : "basic";

  if (!supabaseConfigured()) {
    const shop = demoState().shops.find((s) => s.id === id);
    if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });
    shop.level = level;
    if (body.action === "send_back") shop.id_checked = false;
    return NextResponse.json({ ok: true });
  }

  const supabase = await createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Offline" }, { status: 500 });
  const patch: Record<string, unknown> = { level };
  if (body.action === "send_back") patch.id_checked = false;
  const { error } = await supabase.from("shops").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await audit(g.admin.id, body.action, id);
  return NextResponse.json({ ok: true });
}
