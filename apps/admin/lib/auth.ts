import { cookies } from "next/headers";
import { createSupabaseServer } from "./supabase/server";
import { supabaseConfigured } from "./supabase/env";

export const DEMO_COOKIE = "aangan-admin-demo";

export type AdminSession = {
  id: string;
  name: string;
  demo: boolean;
};

export async function requireAdmin(): Promise<AdminSession | null> {
  if (!supabaseConfigured()) {
    if (process.env.NODE_ENV === "production") return null;
    const jar = await cookies();
    if (jar.get(DEMO_COOKIE)?.value === "1") {
      return { id: "demo-admin", name: "Aangan desk", demo: true };
    }
    return null;
  }

  const supabase = await createSupabaseServer();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin, name")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile?.is_admin) return null;
  return { id: user.id, name: profile.name || "Admin", demo: false };
}

export async function audit(actorId: string, action: string, target?: string, meta?: unknown) {
  const supabase = await createSupabaseServer();
  if (!supabase) return;
  await supabase.from("admin_audit").insert({
    actor_id: actorId === "demo-admin" ? null : actorId,
    action,
    target: target ?? null,
    meta: meta ?? null,
  });
}
