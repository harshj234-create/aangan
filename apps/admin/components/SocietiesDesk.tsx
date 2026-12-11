"use client";

import { useMemo, useState } from "react";
import { useT } from "@/components/I18n";
import type { ShopRow, SocietyRow } from "@/lib/types";

const CLUSTERS = ["Indirapuram", "Vaishali", "Noida", "Greater Noida West"];

export function SocietiesDesk({ societies: initial, shops }: { societies: SocietyRow[]; shops: ShopRow[] }) {
  const { t } = useT();
  const [societies, setSocieties] = useState(initial);
  const [sel, setSel] = useState(initial[0]?.id ?? "");
  const [modal, setModal] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [note, setNote] = useState("");
  const society = societies.find((s) => s.id === sel) ?? societies[0];

  const featured = useMemo(() => {
    if (!society) return [];
    return society.featured_shop_ids
      .map((id) => shops.find((s) => s.id === id))
      .filter(Boolean) as ShopRow[];
  }, [society, shops]);

  const text = useMemo(() => {
    if (!society) return "";
    const names = featured.map((m) => m.name).join(", ") || t("digestNearby");
    return t("digestTpl", { name: society.name, names, cluster: society.cluster });
  }, [society, featured, t]);

  async function saveFeatured(ids: string[]) {
    if (!society) return;
    const res = await fetch(`/api/admin/societies/${society.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured_shop_ids: ids }),
    });
    if (!res.ok) return;
    setSocieties((all) => all.map((s) => (s.id === society.id ? { ...s, featured_shop_ids: ids } : s)));
    setModal(false);
  }

  async function createSociety(form: Omit<SocietyRow, "id" | "featured_shop_ids">) {
    const res = await fetch("/api/admin/societies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) return;
    const json = (await res.json()) as { society: SocietyRow };
    setSocieties((all) => [...all, json.society]);
    setSel(json.society.id);
    setCreateOpen(false);
    setNote(t("societyCreated"));
  }

  async function updateSociety(form: Partial<SocietyRow>) {
    if (!society) return;
    const res = await fetch(`/api/admin/societies/${society.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) return;
    const json = (await res.json()) as { society: SocietyRow };
    setSocieties((all) => all.map((s) => (s.id === society.id ? json.society : s)));
    setEditOpen(false);
    setNote(t("societyUpdated"));
  }

  async function record(kind: "copy" | "approve") {
    if (!society) return;
    if (kind === "copy") await navigator.clipboard.writeText(text);
    await fetch("/api/admin/digest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        society_id: society.id,
        text,
        approved: kind === "approve",
        copied: kind === "copy",
      }),
    });
    setNote(kind === "copy" ? t("copiedNote") : t("approvedNote"));
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[1fr_360px]">
      <div>
        <div className="mb-4 flex flex-wrap gap-2">
          <button type="button" className="h-11 rounded-[4px] bg-saffron px-4 font-semibold text-on-saffron" onClick={() => setCreateOpen(true)}>
            {t("addSociety")}
          </button>
          {society && (
            <button type="button" className="h-11 rounded-[4px] border border-line px-4" onClick={() => setEditOpen(true)}>
              {t("editSociety")}
            </button>
          )}
        </div>

        {!society ? (
          <p className="text-ink-muted">{t("noSocieties")}</p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-[16px] border border-line bg-panel">
              <table className="w-full min-w-[560px] text-left text-[15px] [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
                <thead>
                  <tr className="border-b border-line text-[12px] font-semibold uppercase tracking-[0.12em] text-saffron-ink">
                    <th className="px-5 py-3">{t("colSociety")}</th>
                    <th className="px-5 py-3">{t("colCluster")}</th>
                    <th className="px-5 py-3">{t("colTowers")}</th>
                    <th className="px-5 py-3">{t("colMembers")}</th>
                    <th className="px-5 py-3">{t("colAmbassador")}</th>
                  </tr>
                </thead>
                <tbody>
                  {societies.map((s) => (
                    <tr
                      key={s.id}
                      className={`cursor-pointer border-b border-line last:border-0 ${s.id === society.id ? "bg-emerald-tint" : ""}`}
                      onClick={() => { setSel(s.id); setNote(""); }}
                    >
                      <td className="px-5 py-4 font-medium">{s.name}</td>
                      <td className="px-5 py-4">{s.cluster}</td>
                      <td className="px-5 py-4 text-ink-muted">{s.towers}</td>
                      <td className="px-5 py-4">{s.members}</td>
                      <td className="px-5 py-4">{s.ambassador || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="mt-4 text-emerald underline underline-offset-4" onClick={() => setModal(true)}>
              {t("editFeatured")}
            </button>
          </>
        )}
      </div>

      {society && (
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-saffron-ink">{t("waPreview")}</p>
          <div className="mt-3 rounded-[24px] bg-[#075E54] p-3">
            <div className="rounded-[16px] bg-[#DCF8C6] p-4 text-[15px] leading-6 text-[#111]">
              <pre className="whitespace-pre-wrap font-sans">{text}</pre>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" className="h-11 flex-1 rounded-[4px] border border-line" onClick={() => record("copy")}>
              {t("copyMsg")}
            </button>
            <button type="button" className="h-11 flex-1 rounded-[4px] bg-saffron font-semibold text-on-saffron" onClick={() => record("approve")}>
              {t("approveCopy")}
            </button>
          </div>
          {note && <p className="mt-3 text-sm text-emerald">{note}</p>}
        </div>
      )}

      {modal && society && (
        <FeaturedModal
          shops={shops.filter((s) => s.level === "verified")}
          selected={society.featured_shop_ids}
          onClose={() => setModal(false)}
          onSave={saveFeatured}
        />
      )}
      {createOpen && (
        <SocietyForm
          title={t("addSociety")}
          initial={{ name: "", cluster: CLUSTERS[0], towers: "", members: 0, ambassador: "" }}
          onClose={() => setCreateOpen(false)}
          onSave={(f) => createSociety(f)}
        />
      )}
      {editOpen && society && (
        <SocietyForm
          title={t("editSociety")}
          initial={{
            name: society.name,
            cluster: society.cluster,
            towers: society.towers,
            members: society.members,
            ambassador: society.ambassador || "",
          }}
          onClose={() => setEditOpen(false)}
          onSave={(f) => updateSociety(f)}
        />
      )}
    </div>
  );
}

function SocietyForm({
  title,
  initial,
  onClose,
  onSave,
}: {
  title: string;
  initial: { name: string; cluster: string; towers: string; members: number; ambassador: string };
  onClose: () => void;
  onSave: (f: { name: string; cluster: string; towers: string; members: number; ambassador: string }) => void;
}) {
  const { t } = useT();
  const [form, setForm] = useState(initial);
  return (
    <dialog open className="fixed inset-0 z-20 flex items-center justify-center bg-emerald-night/45">
      <div className="w-[min(480px,calc(100vw-32px))] rounded-[16px] bg-panel p-6">
        <h2 className="font-[family-name:var(--font-display)] text-[26px]">{title}</h2>
        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            {t("colSociety")}
            <input className="mt-1 h-11 w-full rounded-[4px] border border-line px-3" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="block text-sm">
            {t("colCluster")}
            <select className="mt-1 h-11 w-full rounded-[4px] border border-line px-3" value={form.cluster} onChange={(e) => setForm({ ...form, cluster: e.target.value })}>
              {CLUSTERS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            {t("colTowers")}
            <input className="mt-1 h-11 w-full rounded-[4px] border border-line px-3" value={form.towers} onChange={(e) => setForm({ ...form, towers: e.target.value })} placeholder="T1–T8" />
          </label>
          <label className="block text-sm">
            {t("colMembers")}
            <input className="mt-1 h-11 w-full rounded-[4px] border border-line px-3" type="number" min={0} value={form.members} onChange={(e) => setForm({ ...form, members: Number(e.target.value) || 0 })} />
          </label>
          <label className="block text-sm">
            {t("colAmbassador")}
            <input className="mt-1 h-11 w-full rounded-[4px] border border-line px-3" value={form.ambassador} onChange={(e) => setForm({ ...form, ambassador: e.target.value })} />
          </label>
        </div>
        <div className="mt-6 flex gap-2">
          <button type="button" className="h-11 flex-1 rounded-[4px] border border-line" onClick={onClose}>{t("cancel")}</button>
          <button
            type="button"
            className="h-11 flex-1 rounded-[4px] bg-saffron font-semibold text-on-saffron"
            onClick={() => { if (!form.name.trim()) return; onSave(form); }}
          >
            {t("save")}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function FeaturedModal({
  shops,
  selected,
  onClose,
  onSave,
}: {
  shops: ShopRow[];
  selected: string[];
  onClose: () => void;
  onSave: (ids: string[]) => void;
}) {
  const { t } = useT();
  const [ids, setIds] = useState(selected);
  return (
    <dialog open className="fixed inset-0 z-20 flex items-center justify-center bg-emerald-night/45">
      <div className="w-[min(480px,calc(100vw-32px))] rounded-[16px] bg-panel p-6">
        <h2 className="font-[family-name:var(--font-display)] text-[26px]">{t("featured")}</h2>
        <ul className="mt-4 max-h-72 space-y-2 overflow-auto">
          {shops.map((s) => {
            const on = ids.includes(s.id);
            return (
              <li key={s.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setIds((cur) => (on ? cur.filter((x) => x !== s.id) : [...cur, s.id]))}
                  />
                  {s.name} · {s.area}
                </label>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex gap-2">
          <button type="button" className="h-11 flex-1 rounded-[4px] border border-line" onClick={onClose}>
            {t("cancel")}
          </button>
          <button type="button" className="h-11 flex-1 rounded-[4px] bg-saffron font-semibold text-on-saffron" onClick={() => onSave(ids)}>
            {t("save")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
