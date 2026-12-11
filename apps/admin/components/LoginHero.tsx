"use client";

import { LangToggle, useT } from "./I18n";

export function LoginHero() {
  const { t } = useT();
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="font-[family-name:var(--font-logo)] text-2xl font-bold text-emerald">aangan</p>
        <LangToggle />
      </div>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-[32px] leading-[38px] text-ink">{t("desk")}</h1>
      <p className="mt-2 text-ink-muted">{t("deskSub")}</p>
    </>
  );
}
