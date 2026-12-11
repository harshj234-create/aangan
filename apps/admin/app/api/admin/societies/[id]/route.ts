import { NextResponse } from "next/server";
import { audit } from "@/lib/auth";
import { demoState } from "@/lib/demo-store";
import { withAdmin } from "@/lib/guard";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await withAdmin();
  if ("res" in g) return g.res;
  const { id } = await params;
  const body = (await req.json()) as {
    featured_shop_ids?: string[];
    name?: string;
    cluster?: string;
    towers?: string;
    members?: number;
    ambassador?: string | null;
  };

  const patch: Record<string, unknown> = {};
  if (body.featured_shop_ids) patch.featured_shop_ids = body.featured_shop_ids;
  if (body.name != null) patch.name = body.name.trim();
  if (body.cluster != null) patch.cluster = body.cluster.trim();
  if (body.towers != null) patch.towers = body.towers.trim();
  if (body.members != null) patch.members = Math.max(0, Number(body.members) || 0);
  if (body.ambassador !== undefined) patch.ambassador = body.ambassador?.trim() || null;

  if (!Object.keys(patch).length) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  if (!supabaseConfigured()) {
    const row = demoState().societies.find((s) => s.id === id);
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (body.featured_shop_ids) row.featured_shop_ids = body.featured_shop_ids;
    if (body.name != null) row.name = body.name.trim();
    if (body.cluster != null) row.cluster = body.cluster.trim();
    if (body.towers != null) row.towers = body.towers.trim();
    if (body.members != null) row.members = Math.max(0, Number(body.members) || 0);
    if (body.ambassador !== undefined) row.ambassador = body.ambassador?.trim() || null;
    return NextResponse.json({ ok: true, society: row });
  }

  const supabase = await createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Offline" }, { status: 500 });
  const { data, error } = await supabase.from("societies").update(patch).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await audit(g.admin.id, body.featured_shop_ids ? "society.featured" : "society.update", id, patch);
  return NextResponse.json({
    ok: true,
    society: {
      id: data.id,
      name: data.name,
      cluster: data.cluster,
      towers: data.towers,
      members: data.members,
      ambassador: data.ambassador,
      featured_shop_ids: data.featured_shop_ids ?? [],
    },
  });
}
