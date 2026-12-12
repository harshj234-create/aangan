// The Aangan order bill as a standalone HTML page: printed to PDF on phones and kept for sharing.
// Every value is escaped: names, notes and addresses are typed by people.

export type BillLine = { name: string; qty: number; amount: string };
export type BillData = {
  lang: 'en' | 'hi';
  title: string;
  no: string;
  noLabel: string;
  date: string;
  dateLabel: string;
  fromLabel: string;
  shop: string;
  shopSub: string;
  toLabel: string;
  buyer: string;
  buyerSub: string;
  lines: BillLine[];
  delivery?: { label: string; amount: string };
  totalLabel: string;
  total: string;
  payment: string;
  thanks: string;
  thanksSub: string;
  spread: string;
  link: string;
  note: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const LOGO = (size: number, wall = '#0F4D3B') =>
  `<svg width="${size}" height="${size}" viewBox="12 12 76 76" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M58 80H68Q80 80 80 68V32Q80 20 68 20H32Q20 20 20 32V68Q20 80 32 80H42" stroke="${wall}" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="50" r="7" fill="#D9963A"/></svg>`;

export function billHtml(b: BillData): string {
  const rows = b.lines
    .map((l) => `<tr><td>${l.qty > 1 ? `${l.qty} × ` : ''}${esc(l.name)}</td><td class="r">${esc(l.amount)}</td></tr>`)
    .join('');
  const delivery = b.delivery ? `<tr><td>${esc(b.delivery.label)}</td><td class="r">${esc(b.delivery.amount)}</td></tr>` : '';
  return `<!DOCTYPE html><html lang="${b.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(b.title)} ${esc(b.no)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#FEFCF8;color:#14261F;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans Devanagari",sans-serif}
.page{max-width:620px;margin:0 auto;padding:36px 32px}
.top{display:flex;align-items:center;justify-content:space-between;padding-bottom:20px;border-bottom:2px solid #0F4D3B}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:26px;letter-spacing:-.5px;color:#0F4D3B}
.billno{text-align:right}.billno b{display:block;font-size:22px}.muted{color:#5B6B64;font-size:13px}
.parties{display:flex;gap:24px;margin:24px 0}.parties div{flex:1}.parties b{display:block;font-size:16px}
table{width:100%;border-collapse:collapse;margin-top:8px}td{padding:10px 0;border-bottom:1px solid #E7E1D6}.r{text-align:right;white-space:nowrap}
.total td{border-bottom:none;border-top:2px solid #14261F;font-weight:800;font-size:18px;padding-top:14px}
.pay{margin-top:14px;padding:12px 14px;background:#F6F1E7;border-radius:10px;font-size:14px}
.thanks{margin-top:28px;padding:24px;background:#0F4D3B;color:#FEFCF8;border-radius:16px;text-align:center}
.thanks h2{margin:10px 0 6px;font-size:22px}.thanks p{margin:6px 0;color:#D8E4DE}.thanks .spread{color:#F2C98A;font-weight:700}
.thanks .link{display:inline-block;margin-top:10px;padding:8px 16px;border-radius:999px;background:#D9963A;color:#14261F;font-weight:800;text-decoration:none}
.note{margin-top:18px;text-align:center}
</style></head><body><div class="page">
<div class="top"><div class="brand">${LOGO(36)}<span>aangan</span></div><div class="billno"><span class="muted">${esc(b.title)} · ${esc(b.noLabel)}</span><b>${esc(b.no)}</b><span class="muted">${esc(b.dateLabel)}: ${esc(b.date)}</span></div></div>
<div class="parties"><div><span class="muted">${esc(b.fromLabel)}</span><b>${esc(b.shop)}</b><span class="muted">${esc(b.shopSub)}</span></div><div><span class="muted">${esc(b.toLabel)}</span><b>${esc(b.buyer)}</b><span class="muted">${esc(b.buyerSub)}</span></div></div>
<table>${rows}${delivery}<tr class="total"><td>${esc(b.totalLabel)}</td><td class="r">${esc(b.total)}</td></tr></table>
<div class="pay">${esc(b.payment)}</div>
<div class="thanks">${LOGO(44, '#FEFCF8')}<h2>${esc(b.thanks)}</h2><p>${esc(b.thanksSub)}</p><p class="spread">${esc(b.spread)}</p><a class="link" href="https://aanganbazaar.in">${esc(b.link)}</a></div>
<p class="note muted">${esc(b.note)}</p>
</div></body></html>`;
}
