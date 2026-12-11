"use client";

import { useMemo, useState } from "react";
import { useT } from "@/components/I18n";
import type { Key } from "@/lib/copy";
import { BULK_COLUMNS, type BulkMaker, type BulkRow, type BulkStatus, type ShopRow } from "@/lib/types";

const COL_KEYS: Record<BulkStatus, Key> = {
  new: "colNew",
  proposal: "colProposal",
  approved: "colApproved",
  production: "colProduction",
  delivered: "colDelivered",
  invoiced: "colInvoiced",
};

function needed(qty: string) {
  const n = parseInt(qty.replace(/\D/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

function allocated(makers: BulkMaker[]) {
  return makers.reduce((a, m) => a + (m.qty || 0), 0);
}

export function BulkKanban({ bulk: initial, shops }: { bulk: BulkRow[]; shops: ShopRow[] }) {
  const { t } = useT();
  const [rows, setRows] = useState(initial);
  const [split, setSplit] = useState<BulkRow | null>(null);

  async function save(id: string, patch: { status?: BulkStatus; makers?: BulkMaker[] }) {
    const res = await fetch(`/api/admin/bulk/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function onDrop(status: BulkStatus, e: React.DragEvent) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (id) void save(id, { status });
  }

  return (
    <>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="grid min-w-[960px] grid-cols-6 gap-3">
        {BULK_COLUMNS.map((col) => {
          const cards = rows.filter((r) => r.status === col.id);
          return (
            <section
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => onDrop(col.id, e)}
              className="min-h-[280px] rounded-[16px] border border-line bg-ivory-2/60 p-3 sm:min-h-[420px]"
            >
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-saffron-ink">{t(COL_KEYS[col.id])}</h2>
              <p className="mb-3 text-xs text-ink-subtle">{cards.length}</p>
              <div className="flex flex-col gap-2">
                {cards.map((c) => {
                  const need = needed(c.qty);
                  const got = allocated(c.makers);
                  return (
                    <article
                      key={c.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                      className="cursor-grab rounded-[12px] border border-line bg-panel p-3 shadow-[0_1px_3px_rgba(27,36,32,0.05)]"
                    >
                      <p className="font-semibold">{c.org}</p>
                      <p className="text-sm text-ink-muted">{c.qty}</p>
                      <p className="text-xs text-ink-subtle">{c.area}</p>
                      <p className="mt-2 text-xs">
                        {t("splitOf", { got, need: need || "?" })}
                      </p>
                      <button type="button" className="mt-2 min-h-11 text-xs text-emerald underline" onClick={() => setSplit(c)}>
                        {t("allocate")}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      </div>

      {split && (
        <SplitModal
          row={split}
          shops={shops}
          onClose={() => setSplit(null)}
          onSave={(makers) => {
            void save(split.id, { makers });
            setSplit(null);
          }}
        />
      )}
    </>
  );
}

function SplitModal({
  row,
  shops,
  onClose,
  onSave,
}: {
  row: BulkRow;
  shops: ShopRow[];
  onClose: () => void;
  onSave: (makers: BulkMaker[]) => void;
}) {
  const { t } = useT();
  const [makers, setMakers] = useState<BulkMaker[]>(row.makers);
  const need = needed(row.qty);
  const got = useMemo(() => allocated(makers), [makers]);
  const verified = shops.filter((s) => s.level === "verified");

  function upsert(shop: ShopRow, qty: number) {
    setMakers((list) => {
      const next = list.filter((m) => m.shop_id !== shop.id);
      if (qty > 0) next.push({ shop_id: shop.id, name: shop.name, qty });
      return next;
    });
  }

  return (
    <dialog open className="fixed inset-0 z-20 flex items-center justify-center bg-emerald-night/45">
      <div className="max-h-[80vh] w-[min(520px,calc(100vw-32px))] overflow-auto rounded-[16px] bg-panel p-6 shadow-[0_8px_24px_rgba(15,77,59,0.12)]">
        <h2 className="font-[family-name:var(--font-display)] text-[26px]">{t("splitBatch")}</h2>
        <p className="text-ink-muted">{row.org} · {row.qty}</p>
        <p className="mt-2 rounded-[8px] bg-emerald-tint px-3 py-2 text-sm">
          {t("allocated", { got, need: need || "?" })}
        </p>
        <ul className="mt-4 space-y-3">
          {verified.map((s) => {
            const cur = makers.find((m) => m.shop_id === s.id)?.qty ?? 0;
            return (
              <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line pb-2">
                <span>{s.name}</span>
                <input
                  type="number"
                  min={0}
                  className="h-11 w-24 rounded-[4px] border border-field-line bg-ivory-2 px-2"
                  value={cur}
                  onChange={(e) => upsert(s, parseInt(e.target.value, 10) || 0)}
                />
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex gap-2">
          <button type="button" className="h-11 flex-1 rounded-[4px] border border-line" onClick={onClose}>
            {t("cancel")}
          </button>
          <button type="button" className="h-11 flex-1 rounded-[4px] bg-saffron font-semibold text-on-saffron" onClick={() => onSave(makers)}>
            {t("saveAlloc")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
