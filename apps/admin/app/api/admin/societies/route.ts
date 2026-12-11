import { NextResponse } from "next/server";
import { audit } from "@/lib/auth";
import { demoState } from "@/lib/demo-store";
import { withAdmin } from "@/lib/guard";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export async function POST(req: Request) {
  const g = await withAdmin();
  if ("res" in g) return g.res;

  const body = (await req.json()) as {
    name?: string;
    cluster?: string;
    towers?: string;
    members?: number;
    ambassador?: string | null;
  };
  const name = (body.name || "").trim();
  const cluster = (body.cluster || "").trim();
  if (!name || !cluster) {
    return NextResponse.json({ error: "name and cluster required" }, { status: 400 });
  }
  const row = {
    name,
    cluster,
    towers: (body.towers || "").trim(),
    members: Math.max(0, Number(body.members) || 0),
    ambassador: body.ambassador?.trim() || null,
    featured_shop_ids: [] as string[],
  };

  if (!supabaseConfigured()) {
    const id = `soc_${Date.now().toString(36)}`;
    const created = { id, ...row, ambassador: row.ambassador };
    demoState().societies.push(created);
    return NextResponse.json({ ok: true, society: created });
  }

  const supabase = await createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Offline" }, { status: 500 });
  const { data, error } = await supabase.from("societies").insert(row).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await audit(g.admin.id, "society.create", data.id, { name, cluster });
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
