// The server's mask_contact (023) gives the same answers as the app's src/lib/mask.ts.
// Run: node tests/db/mask.test.mjs
import { boot } from './load.mjs';
import fs from 'fs';
const db = await boot();
const src = fs.readFileSync(new URL('../mask.check.ts', import.meta.url), 'utf8');
// Reuse the app's cases so the two stay in step.
const cases = eval(src.match(/const cases[^=]*=\s*(\[[\s\S]*?\n\]);/)[1]);
const shown = eval(src.match(/const shown[^=]*=\s*(\[[\s\S]*?\n\]);/)[1]);
let fail = 0;
const mask = async (t) => (await db.query('select public.mask_contact($1) as m', [t])).rows[0].m;
for (const [t, want] of cases) { const m = await mask(t); if ((m !== t) !== want) { fail++; console.log('FAIL', JSON.stringify(t), '->', JSON.stringify(m)); } }
for (const [t, want] of shown) { const m = await mask(t); if (m !== want) { fail++; console.log('FAIL shown', JSON.stringify(t), '->', JSON.stringify(m)); } }
const extra = [['Can you do ₹1,200 for one hamper? Call me on 98111 00001', 'Can you do ₹1,200 for one hamper? Call me on ••••••'], ['', ''], ['ek kilo, do din', 'ek kilo, do din']];
for (const [t, want] of extra) { const m = await mask(t); if (m !== want) { fail++; console.log('FAIL extra', JSON.stringify(t), '->', JSON.stringify(m)); } }
console.log(fail ? `${fail} FAILED` : `ALL PASS (${cases.length + shown.length + extra.length})`);
process.exit(fail ? 1 : 0);
