"use client";

import { useMemo, useState } from "react";
import { useT } from "@/components/I18n";
import type { ShopRow } from "@/lib/types";

type Tab = "pending" | "checks" | "approved";

export function VerificationQueue({ shops: initial }: { shops: ShopRow[] }) {
  const { t } = useT();
  const [shops, setShops] = useState(initial);
  const [tab, setTab] = useState<Tab>("pending");
  const [open, setOpen] = useState<ShopRow | null>(null);
  const [busy, setBusy] = useState(false);

  const lists = useMemo(() => {
    return {
      pending: shops.filter((s) => s.level === "none" || s.level === "basic"),
      checks: shops.filter((s) => s.level === "pending"),
      approved: shops.filter((s) => s.level === "verified"),
    };
  }, [shops]);

  const rows = lists[tab];

  async function act(id: string, action: "approve" | "send_back") {
    setBusy(true);
    const res = await fetch(`/api/admin/shops/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    if (!res.ok) return;
    setShops((all) =>
      all.map((s) =>
        s.id === id
          ? { ...s, level: action === "approve" ? "verified" : "basic", id_checked: action === "send_back" ? false : s.id_checked }
          : s,
      ),
    );
    setOpen(null);
  }

  return (
    <div className="flex flex-col gap-8 xl:flex-row">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["pending", `${t("tabPending")} (${lists.pending.length})`],
              ["checks", `${t("tabChecks")} (${lists.checks.length})`],
              ["approved", `${t("tabApproved")} (${lists.approved.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`h-11 rounded-[8px] px-4 text-sm font-semibold ${tab === id ? "bg-emerald text-ivory" : "border border-line bg-panel text-ink-muted"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-6 overflow-x-auto rounded-[16px] border border-line bg-panel shadow-[0_1px_3px_rgba(27,36,32,0.05)]">
          <table className="w-full min-w-[560px] text-left text-[15px] [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
            <thead>
              <tr className="border-b border-line text-[12px] font-semibold uppercase tracking-[0.12em] text-saffron-ink">
                <th className="px-5 py-3">{t("colMaker")}</th>
                <th className="px-5 py-3">{t("colCraft")}</th>
                <th className="px-5 py-3">{t("colCluster")}</th>
                <th className="px-5 py-3">{t("colFssai")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-4 font-medium">{s.name}</td>
                  <td className="px-5 py-4 text-ink-muted">{s.category}</td>
                  <td className="px-5 py-4">{s.area}</td>
                  <td className="px-5 py-4 font-mono text-sm">{s.fssai || "—"}</td>
                  <td className="px-5 py-4 text-right">
                    <button type="button" className="text-emerald underline underline-offset-4" onClick={() => setOpen(s)}>
                      {t("open")}
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center font-[family-name:var(--font-display)] text-ink-muted">
                    {t("emptyQueue")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <aside className="w-full shrink-0 rounded-[16px] border border-line bg-panel p-6 shadow-[0_1px_3px_rgba(27,36,32,0.05)] xl:w-[340px]">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-saffron-ink">{t("dossier")}</p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-[26px] leading-[32px]">{open.name}</h2>
          <p className="text-ink-muted">{open.owner_name} · {open.area}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Photo label={t("workSelfie")} src={open.workspace_url || open.selfie_url} empty={t("noPhoto")} />
            <Photo label={t("selfie")} src={open.selfie_url} empty={t("noPhoto")} />
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div>
              <dt className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{t("fssaiNumber")}</dt>
              <dd className="font-mono">{open.fssai || t("notSubmitted")}</dd>
            </div>
            <div>
              <dt className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{t("bankMatch")}</dt>
              <dd>{open.bank_name || t("notSubmitted")}</dd>
              <dd className="mt-1 rounded-[8px] bg-saffron-subtle px-2 py-1 text-saffron-ink">
                {t("bankPending")}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{t("idCheck")}</dt>
              <dd>{open.id_checked ? t("idDone") : t("idNot")}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-ink-muted">{t("neverSimulate")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => act(open.id, "send_back")}
              className="h-11 min-w-[120px] flex-1 rounded-[4px] border border-danger text-danger"
            >
              {t("sendBack")}
            </button>
            <button
              type="button"
              disabled={busy || open.level === "verified"}
              onClick={() => act(open.id, "approve")}
              className="h-11 min-w-[120px] flex-1 rounded-[4px] bg-saffron font-semibold text-on-saffron disabled:opacity-40"
            >
              {t("approve")}
            </button>
          </div>
          <button type="button" className="mt-3 min-h-11 text-sm text-ink-muted underline" onClick={() => setOpen(null)}>
            {t("close")}
          </button>
        </aside>
      )}
    </div>
  );
}

function Photo({ label, src, empty }: { label: string; src: string | null; empty: string }) {
  return (
    <figure>
      <div className="flex h-28 items-center justify-center overflow-hidden rounded-[12px] bg-ivory-2 text-xs text-ink-subtle">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          empty
        )}
      </div>
      <figcaption className="mt-1 text-xs text-ink-muted">{label}</figcaption>
    </figure>
  );
}
