"use client";

import { useState } from "react";
import { useT } from "@/components/I18n";
import { createSupabaseBrowser } from "@/lib/supabase/browser";

export function LoginForm({ online }: { online: boolean }) {
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      if (online) {
        const sb = createSupabaseBrowser();
        if (!sb) throw new Error(t("missingSb"));
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = "/verification";
        return;
      }
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || t("signInFail"));
      window.location.href = "/verification";
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("signInFail"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
      {online ? (
        <>
          <label className="text-sm font-semibold text-ink-muted">
            {t("email")}
            <input
              className="mt-2 block h-[52px] w-full rounded-[4px] border border-field-line bg-ivory-2 px-3 text-ink outline-none focus:border-emerald"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="text-sm font-semibold text-ink-muted">
            {t("password")}
            <input
              className="mt-2 block h-[52px] w-full rounded-[4px] border border-field-line bg-ivory-2 px-3 text-ink outline-none focus:border-emerald"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
        </>
      ) : (
        <label className="text-sm font-semibold text-ink-muted">
          {t("demoPassword")}
          <input
            className="mt-2 block h-[52px] w-full rounded-[4px] border border-field-line bg-ivory-2 px-3 text-ink outline-none focus:border-emerald"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="demo-admin"
            required
          />
          <span className="mt-1 block font-normal">{t("demoHint")}</span>
        </label>
      )}
      {err && <p className="text-sm text-danger">{err}</p>}
      <button
        type="submit"
        disabled={busy}
        className="h-[52px] rounded-[4px] bg-saffron font-semibold text-on-saffron disabled:opacity-40"
      >
        {busy ? "…" : t("openDesk")}
      </button>
    </form>
  );
}
