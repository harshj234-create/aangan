import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
import { LoginForm } from "@/components/LoginForm";
import { LoginHero } from "@/components/LoginHero";
import { requireAdmin } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/env";

export default async function LoginPage() {
  const admin = await requireAdmin();
  if (admin) redirect("/verification");
  return (
    <div className="flex min-h-screen items-center justify-center bg-emerald-night px-6">
      <div className="w-full max-w-md rounded-[16px] bg-panel p-8 shadow-[0_8px_24px_rgba(15,77,59,0.12)]">
        <LoginHero />
        <LoginForm online={supabaseConfigured()} />
      </div>
    </div>
  );
}
