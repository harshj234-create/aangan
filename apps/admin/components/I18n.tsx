"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { type Key, type Lang, en, fill, hi } from "../lib/copy";

const STORAGE = "aangan-admin-lang";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: Key, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE);
      if (stored === "en" || stored === "hi") {
        setLangState(stored);
        document.documentElement.lang = stored === "hi" ? "hi" : "en";
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE, l);
    } catch {
      /* ignore */
    }
    if (typeof document !== "undefined") document.documentElement.lang = l === "hi" ? "hi" : "en";
  }, []);

  const t = useCallback(
    (k: Key, vars?: Record<string, string | number>) => fill((lang === "hi" ? hi : en)[k], vars),
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT needs I18nProvider");
  return ctx;
}

export function PageHead({ kicker, title, body }: { kicker: Key; title: Key; body: Key }) {
  const { t } = useT();
  return (
    <>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-saffron-ink">{t(kicker)}</p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-[28px] leading-[34px] sm:text-[32px] sm:leading-[38px]">
        {t(title)}
      </h1>
      <p className="mt-2 max-w-2xl text-ink-muted">{t(body)}</p>
    </>
  );
}

export function LangToggle({ onEmerald = false }: { onEmerald?: boolean }) {
  const { lang, setLang, t } = useT();
  return (
    <div
      role="group"
      aria-label="Language"
      className={`flex min-h-11 shrink-0 ${onEmerald ? "border border-ivory" : "border border-ink"}`}
    >
      {(["en", "hi"] as const).map((l) => {
        const on = lang === l;
        const cls = onEmerald
          ? on
            ? "bg-ivory text-emerald"
            : "bg-transparent text-ivory"
          : on
            ? "bg-ink text-ivory"
            : "bg-transparent text-ink";
        return (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={on}
            className={`min-h-11 min-w-14 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] ${cls}`}
          >
            {l === "en" ? t("langEn") : t("langHi")}
          </button>
        );
      })}
    </div>
  );
}
