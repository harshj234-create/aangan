// The server keeps a quote's previous price so buyers see "Price changed from ₹…" (024).
// Run: node tests/db/quote.test.mjs
import { boot } from './load.mjs';
const db = await boot();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const B = '11111111-1111-1111-1111-111111111111', M = '22222222-2222-2222-2222-222222222222';
await db.exec(`grant usage on schema public, auth to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant all on all sequences in schema public to anon, authenticated; grant execute on all functions in schema public, auth to anon, authenticated;`);
for (const [u, ph] of [[B, '+919811100001'], [M, '+919811100002']]) {
  await q(`insert into auth.users (id, phone) values ($1, $2)`, [u, ph]);
  await q(`insert into public.profiles (id, name, area) values ($1, 'x', 'Indirapuram') on conflict (id) do nothing`, [u]);
}
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', name, extra); if (!ok) fail++; };
const as = async (uid, fn) => { await db.exec(`select set_config('test.uid', '${uid}', false); set role authenticated;`); try { return await fn(); } finally { await db.exec(`reset role; select set_config('test.uid', '', false);`); } };

const [shop] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, level, deliver, pickup, days, created_at) values ($1, 'Lata Gifts', 'Lata', 'Noida', 'gifts', 'verified', true, true, '{0,1,2,3,4,5,6}', now() - interval '20 days') returning id`, [M]);
const [r] = await q(`insert into public.requests (buyer_id, text, qty, needed_by, category, area) values ($1, 'Diwali hampers', '12', current_date + 5, 'gifts', 'Noida') returning id`, [B]);

// The maker sends a price the way the app does: an upsert on (request, shop). prev_price in the insert is ignored.
const send = (price, note = '', prev) => as(M, () => q(
  `insert into public.quotes (request_id, shop_id, price, note, ready_by${prev != null ? ', prev_price' : ''}) values ($1, $2, $3, $4, current_date + 3${prev != null ? ', ' + prev : ''})
   on conflict (request_id, shop_id) do update set price = excluded.price, note = excluded.note, ready_by = excluded.ready_by returning *`, [r.id, shop.id, price, note]));
const row = async () => (await q(`select * from public.quotes where request_id = $1 and shop_id = $2`, [r.id, shop.id]))[0];

let [x] = await send(1620, '', 999);
check('on insert prev_price is null, even if sent', x.prev_price === null, String(x.prev_price));
[x] = await send(1800);
check('maker changes the price: prev_price is the old price', x.prev_price === 1620, String(x.prev_price));
[x] = await send(1800, 'With a small card');
check('changing only the note keeps prev_price', x.prev_price === 1620 && x.note === 'With a small card', String(x.prev_price));
await as(M, () => q(`update public.quotes set prev_price = 5000 where id = $1`, [x.id]));
check('maker cannot set prev_price by hand', (await row()).prev_price === 1620, String((await row()).prev_price));
await as(M, () => q(`update public.quotes set price = 1700, prev_price = 99 where id = $1`, [x.id]));
check('a new price with a made-up prev_price keeps the real old price', (await row()).prev_price === 1800, String((await row()).prev_price));
const vis = await as(B, () => q(`select prev_price from public.quotes where id = $1`, [x.id]));
check('the buyer can read prev_price', vis[0]?.prev_price === 1800, JSON.stringify(vis));

// Running 024 again changes nothing.
const fs = await import('node:fs');
await db.exec(fs.readFileSync(new URL('../../supabase/migrations/024_quote_prev_price.sql', import.meta.url), 'utf8'));
check('024 can run twice', (await row()).prev_price === 1800);

console.log(fail ? `${fail} FAILED` : 'ALL PASS');
process.exit(fail ? 1 : 0);
