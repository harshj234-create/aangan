import { NextResponse } from "next/server";
import { audit } from "@/lib/auth";
import { demoState } from "@/lib/demo-store";
import { withAdmin } from "@/lib/guard";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import type { BulkMaker, BulkStatus } from "@/lib/types";
import { BULK_COLUMNS } from "@/lib/types";

const allowed = new Set(BULK_COLUMNS.map((c) => c.id));

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await withAdmin();
  if ("res" in g) return g.res;
  const { id } = await params;
  const body = (await req.json()) as { status?: BulkStatus; makers?: BulkMaker[] };
  const patch: { status?: BulkStatus; makers?: BulkMaker[]; updated_at?: string } = {};
  if (body.status) {
    if (!allowed.has(body.status)) return NextResponse.json({ error: "Bad status" }, { status: 400 });
    patch.status = body.status;
  }
  if (body.makers) patch.makers = body.makers;

  if (!supabaseConfigured()) {
    const row = demoState().bulk.find((b) => b.id === id);
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (patch.status) row.status = patch.status;
    if (patch.makers) row.makers = patch.makers;
    return NextResponse.json({ ok: true, row });
  }

  const supabase = await createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Offline" }, { status: 500 });
  patch.updated_at = new Date().toISOString();
  const { error } = await supabase.from("bulk_enquiries").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await audit(g.admin.id, "bulk.update", id, patch);
  return NextResponse.json({ ok: true });
}
