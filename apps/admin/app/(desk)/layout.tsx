import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
import { DeskShell } from "@/components/DeskShell";
import { requireAdmin } from "@/lib/auth";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/login");
  return (
    <DeskShell name={admin.name} demo={admin.demo}>
      {children}
    </DeskShell>
  );
}
