import { createSupabaseServer } from "./supabase/server";
import { supabaseConfigured } from "./supabase/env";
import { demoState } from "./demo-store";
import type { BulkMaker, BulkRow, ShopRow, SocietyRow, VerifyLevel } from "./types";

async function signed(path: string | null): Promise<string | null> {
  if (!path) return null;
  const supabase = await createSupabaseServer();
  if (!supabase) return null;
  const { data } = await supabase.storage.from("verification").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

export async function loadShops(): Promise<ShopRow[]> {
  if (!supabaseConfigured()) return demoState().shops;
  const supabase = await createSupabaseServer();
  if (!supabase) return [];
  const { data } = await supabase
    .from("shops")
    .select("id, name, owner_name, area, category, fssai, level, id_checked, bank_checked, shop_private(selfie_path, workspace_path, bank_name)")
    .order("created_at", { ascending: false });
  const rows = data ?? [];
  return Promise.all(
    rows.map(async (row) => {
      // Private details live in shop_private (011); staff can read them.
      const p = (Array.isArray(row.shop_private) ? row.shop_private[0] : row.shop_private) as { selfie_path: string | null; workspace_path: string | null; bank_name: string | null } | null;
      const s = { ...row, selfie_path: p?.selfie_path ?? null, workspace_path: p?.workspace_path ?? null, bank_name: p?.bank_name ?? null };
      return {
      id: s.id,
      name: s.name,
      owner_name: s.owner_name,
      area: s.area,
      category: s.category,
      fssai: s.fssai,
      level: s.level as VerifyLevel,
      selfie_url: await signed(s.selfie_path),
      workspace_url: await signed(s.workspace_path),
      id_checked: s.id_checked,
      bank_checked: s.bank_checked,
      bank_name: s.bank_name,
      };
    }),
  );
}

export async function loadBulk(): Promise<BulkRow[]> {
  if (!supabaseConfigured()) return demoState().bulk;
  const supabase = await createSupabaseServer();
  if (!supabase) return [];
  const { data } = await supabase.from("bulk_enquiries").select("*").order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({
    id: r.id,
    org: r.org,
    qty: r.qty,
    needed_by: r.needed_by,
    note: r.note,
    area: r.area,
    status: r.status,
    makers: (r.makers as BulkMaker[]) || [],
  }));
}

export async function loadSocieties(): Promise<SocietyRow[]> {
  if (!supabaseConfigured()) return demoState().societies;
  const supabase = await createSupabaseServer();
  if (!supabase) return [];
  const { data } = await supabase.from("societies").select("*").order("name");
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    cluster: r.cluster,
    towers: r.towers,
    members: r.members,
    ambassador: r.ambassador,
    featured_shop_ids: r.featured_shop_ids ?? [],
  }));
}
