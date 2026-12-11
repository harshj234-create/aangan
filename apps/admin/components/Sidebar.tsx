"use client";

import Link from "next/link";
import { LangToggle, useT } from "./I18n";

const links = [
  { href: "/verification", key: "navVerify" as const },
  { href: "/bulk", key: "navBulk" as const },
  { href: "/societies", key: "navSocieties" as const },
];

export function Sidebar({ name, demo }: { name: string; demo: boolean }) {
  const { t } = useT();
  return (
    <aside className="flex w-full shrink-0 flex-col bg-emerald px-6 py-6 text-ivory min-[960px]:w-64 min-[960px]:py-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-logo)] text-xl font-bold tracking-tight">aangan</p>
          <p className="mt-1 font-[family-name:var(--font-hindi)] text-sm text-mist">आँगन desk</p>
        </div>
        <LangToggle onEmerald />
      </div>
      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-saffron-soft lg:mt-10">{t("rwa")}</p>
      <nav className="mt-4 flex flex-wrap gap-3 text-[15px] font-medium min-[960px]:flex-col">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="min-h-11 text-mist transition-colors hover:text-ivory">
            {t(l.key)}
          </Link>
        ))}
      </nav>
      <div className="mt-6 text-sm text-mist min-[960px]:mt-auto">
        <p>{name}</p>
        {demo && <p className="mt-1 text-saffron-soft">{t("demoDesk")}</p>}
        <p className="mt-4">{t("clusters")}</p>
        <form action="/api/admin/logout" method="post" className="mt-4">
          <button type="submit" className="min-h-11 text-ivory underline decoration-mist underline-offset-4">
            {t("signOut")}
          </button>
        </form>
      </div>
    </aside>
  );
}
