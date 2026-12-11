import { NextResponse } from "next/server";
import { requireAdmin, type AdminSession } from "./auth";

export async function withAdmin(): Promise<{ admin: AdminSession } | { res: NextResponse }> {
  const admin = await requireAdmin();
  if (!admin) return { res: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { admin };
}
