// The Aangan order bill. One data shape feeds both the screen and the HTML page that becomes the PDF.
// Every value is escaped: names, notes and addresses are typed by people.

export type BillParty = { label: string; name: string; lines: string[] };
export type BillItem = { n: number; name: string; unit?: string; qty: number; rate: string; amount: string };
export type BillData = {
  lang: 'en' | 'hi';
  title: string;
  noLabel: string;
  no: string;
  dateLabel: string;
  date: string;
  seller: BillParty;
  buyer: BillParty;
  detailsTitle: string;
  details: [string, string][];
  cols: { n: string; item: string; qty: string; rate: string; amount: string };
  items: BillItem[];
  totals: [string, string][]; // the last row is the grand total
  words?: [string, string];
  note?: [string, string];
  payment: string;
  computer: string;
  legal: string;
  thanks: string;
  thanksSub: string;
  spread: string;
  link: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = (n: number) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`);
const three = (n: number) => [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : '', two(n % 100)].filter(Boolean).join(' ');

/** 1250 → "Rupees One Thousand Two Hundred Fifty only" (Indian lakh/crore grouping). */
export function rupeesInWords(amount: number): string {
  let n = Math.round(amount);
  if (n === 0) return 'Rupees Zero only';
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(`${three(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (n) parts.push(three(n));
  return `Rupees ${parts.join(' ')} only`;
}

const LOGO = (size: number, wall = '#0F4D3B') =>
  `<svg width="${size}" height="${size}" viewBox="12 12 76 76" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M58 80H68Q80 80 80 68V32Q80 20 68 20H32Q20 20 20 32V68Q20 80 32 80H42" stroke="${wall}" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="50" r="7" fill="#D9963A"/></svg>`;

const party = (p: BillParty) => `<div class="box"><div class="lbl">${esc(p.label)}</div><b>${esc(p.name)}</b>${p.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;

export function billHtml(b: BillData): string {
  const items = b.items
    .map((i) => `<tr><td class="c">${i.n}</td><td>${esc(i.name)}${i.unit ? `<div class="sub">${esc(i.unit)}</div>` : ''}</td><td class="c">${i.qty}</td><td class="r">${esc(i.rate)}</td><td class="r">${esc(i.amount)}</td></tr>`)
    .join('');
  const totals = b.totals
    .map(([l, v], k) => `<tr class="${k === b.totals.length - 1 ? 'grand' : ''}"><td>${esc(l)}</td><td class="r">${esc(v)}</td></tr>`)
    .join('');
  const details = b.details.map(([l, v]) => `<div class="kv"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('');
  return `<!DOCTYPE html><html lang="${b.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(b.title)} ${esc(b.no)}</title>
<style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}
body{margin:0;background:#fff;color:#14261F;font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans Devanagari",sans-serif}
.page{max-width:760px;margin:0 auto;padding:28px;border:1px solid #D9D2C4;border-radius:6px}
.head{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:16px;border-bottom:3px double #0F4D3B}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:26px;letter-spacing:-.5px;color:#0F4D3B}
.brand small{display:block;font-size:11px;font-weight:500;letter-spacing:0;color:#5B6B64}
.title{text-align:right}.title h1{margin:0;font-size:22px;letter-spacing:3px;text-transform:uppercase;color:#0F4D3B}
.kvr{display:flex;justify-content:flex-end;gap:8px;margin-top:2px}.kvr span{color:#5B6B64}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
.box{border:1px solid #E2DBCD;border-radius:6px;padding:12px 14px;color:#3D4D46}.box b{display:block;font-size:15px;color:#14261F;margin:2px 0}
.lbl{font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8A6A2E}
.details{border:1px solid #E2DBCD;border-radius:6px;padding:12px 14px;margin-bottom:18px}
.grid{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;row-gap:6px;margin-top:8px}
.kv{display:flex;justify-content:space-between;gap:10px;border-bottom:1px dotted #E2DBCD;padding-bottom:4px}.kv span{color:#5B6B64}.kv b{text-align:right}
table{width:100%;border-collapse:collapse}
.items th{background:#0F4D3B;color:#FEFCF8;font-size:11px;letter-spacing:1px;text-transform:uppercase;text-align:left;padding:8px 10px}
.items td{padding:9px 10px;border-bottom:1px solid #EEE8DC;vertical-align:top}.items tr:nth-child(even) td{background:#FBF8F2}
.c{text-align:center!important;width:44px}.r{text-align:right!important;white-space:nowrap}.items th.r,.items td.r{width:96px}
.sub{font-size:11px;color:#5B6B64}
.sum{display:flex;justify-content:space-between;gap:24px;margin-top:14px}
.words{flex:1;font-size:12px;color:#3D4D46}.words b{display:block;color:#14261F;font-size:13px}
.totals{width:280px}.totals td{padding:6px 10px}.totals .grand td{border-top:2px solid #14261F;border-bottom:2px solid #14261F;font-weight:800;font-size:16px;background:#F6F1E7}
.pay{margin-top:14px;padding:10px 12px;border-left:4px solid #D9963A;background:#FBF6EC}
.note{margin-top:10px}.foot{margin-top:18px;padding-top:12px;border-top:1px solid #E2DBCD;display:flex;justify-content:space-between;gap:16px;font-size:11px;color:#5B6B64}
.thanks{margin-top:20px;padding:20px;background:#0F4D3B;color:#FEFCF8;border-radius:10px;text-align:center}
.thanks h2{margin:8px 0 4px;font-size:18px}.thanks p{margin:4px 0;color:#D8E4DE}.thanks .spread{color:#F2C98A;font-weight:700}
.thanks a{display:inline-block;margin-top:8px;padding:6px 14px;border-radius:999px;background:#D9963A;color:#14261F;font-weight:800;text-decoration:none}
</style></head><body><div class="page">
<div class="head"><div class="brand">${LOGO(40)}<div>aangan<small>Home-made, near you · aanganbazaar.in</small></div></div>
<div class="title"><h1>${esc(b.title)}</h1><div class="kvr"><span>${esc(b.noLabel)}</span><b>${esc(b.no)}</b></div><div class="kvr"><span>${esc(b.dateLabel)}</span><b>${esc(b.date)}</b></div></div></div>
<div class="parties">${party(b.seller)}${party(b.buyer)}</div>
<div class="details"><div class="lbl">${esc(b.detailsTitle)}</div><div class="grid">${details}</div></div>
<table class="items"><thead><tr><th class="c">${esc(b.cols.n)}</th><th>${esc(b.cols.item)}</th><th class="c">${esc(b.cols.qty)}</th><th class="r">${esc(b.cols.rate)}</th><th class="r">${esc(b.cols.amount)}</th></tr></thead><tbody>${items}</tbody></table>
<div class="sum"><div class="words">${b.words ? `${esc(b.words[0])}<b>${esc(b.words[1])}</b>` : ''}</div><table class="totals">${totals}</table></div>
<div class="pay">${esc(b.payment)}</div>
${b.note ? `<div class="note"><span class="lbl">${esc(b.note[0])}</span><div>${esc(b.note[1])}</div></div>` : ''}
<div class="foot"><span>${esc(b.computer)}</span><span>${esc(b.legal)}</span></div>
<div class="thanks">${LOGO(40, '#FEFCF8')}<h2>${esc(b.thanks)}</h2><p>${esc(b.thanksSub)}</p><p class="spread">${esc(b.spread)}</p><a href="https://aanganbazaar.in">${esc(b.link)}</a></div>
</div></body></html>`;
}
