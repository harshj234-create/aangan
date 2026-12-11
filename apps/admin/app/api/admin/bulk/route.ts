import { NextResponse } from "next/server";
import { loadBulk } from "@/lib/data";
import { withAdmin } from "@/lib/guard";

export async function GET() {
  const g = await withAdmin();
  if ("res" in g) return g.res;
  return NextResponse.json({ bulk: await loadBulk() });
}
