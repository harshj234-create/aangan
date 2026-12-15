// Accepting a price keeps the buyer's time and pickup or delivery (022).
// Run: node tests/db/accept.test.mjs
import { boot } from './load.mjs';
const db = await boot();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const B = '11111111-1111-1111-1111-111111111111', M = '22222222-2222-2222-2222-222222222222', P = '66666666-6666-6666-6666-666666666666';
await db.exec(`grant usage on schema public, auth to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant all on all sequences in schema public to anon, authenticated; grant execute on all functions in schema public, auth to anon, authenticated;`);
for (const [u, ph] of [[B, '+919811100001'], [M, '+919811100002'], [P, '+919811100006']]) {
  await q(`insert into auth.users (id, phone) values ($1, $2)`, [u, ph]);
  await q(`insert into public.profiles (id, name, area) values ($1, 'x', 'Indirapuram') on conflict (id) do nothing`, [u]);
}
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', name, extra); if (!ok) fail++; };
const as = async (uid, fn) => { await db.exec(`select set_config('test.uid', '${uid}', false); set role authenticated;`); try { return await fn(); } finally { await db.exec(`reset role; select set_config('test.uid', '', false);`); } };
const err = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };

// A shop that delivers (₹60) and one that only does pickup. Open every day.
const [del] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, level, deliver, pickup, delivery_charge, days, created_at) values ($1, 'Lata Gifts', 'Lata', 'Noida', 'gifts', 'verified', true, true, 60, '{0,1,2,3,4,5,6}', now() - interval '200 days') returning id`, [M]);
const [pick] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, level, deliver, pickup, delivery_charge, days, created_at) values ($1, 'Meena Crafts', 'Meena', 'Ghaziabad', 'gifts', 'verified', false, true, 0, '{0,1,2,3,4,5,6}', now() - interval '200 days') returning id`, [P]);
const ask = async (shop, price, day = 'current_date + 3') => {
  const [r] = await q(`insert into public.requests (buyer_id, text, qty, needed_by, category, area) values ($1, 'Diwali hampers', '12', current_date + 5, 'gifts', 'Noida') returning id`, [B]);
  const [x] = await q(`insert into public.quotes (request_id, shop_id, price, ready_by) values ($1, $2, $3, ${day}) returning id`, [r.id, shop, price]);
  return [r.id, x.id];
};
const accept = (r, x, ...rest) => as(B, () => q(`select public.accept_quote($1, $2${rest.map((_, i) => ', $' + (i + 3)).join('')}) as id`, [r, x, ...rest]));
const order = async (id) => (await q(`select * from public.orders where id = $1`, [id]))[0];

let [r, x] = await ask(del.id, 1330);
let [{ id }] = await accept(r, x, 'afternoon', 'delivery', 'B-12, Sector 62, Noida');
let o = await order(id);
check('afternoon delivery is kept', o.slot === 'afternoon' && o.mode === 'delivery', `${o.slot}/${o.mode}`);
check('delivery fee added to total', o.delivery_charge === 60 && o.total === 1390, `${o.delivery_charge} ${o.total}`);
check('address saved', o.address === 'B-12, Sector 62, Noida');
check('quantity kept in the item name', o.items[0].name.includes('(12 pcs)'));

[r, x] = await ask(del.id, 500);
[{ id }] = await accept(r, x);
o = await order(id);
check('old two-argument call still works (evening pickup)', o.slot === 'evening' && o.mode === 'pickup' && o.total === 500);

[r, x] = await ask(pick.id, 800);
check('delivery refused when the shop does not deliver', /does not offer/.test(await err(() => accept(r, x, 'morning', 'delivery', 'B-12, Sector 62, Noida'))));
check('delivery refused without an address', /does not offer/.test(await err(async () => { const [r2, x2] = await ask(del.id, 700); return accept(r2, x2, 'morning', 'delivery', ''); })));
check('made-up slot refused', /Pick a time/.test(await err(() => accept(r, x, 'midnight', 'pickup'))));
check('made-up mode refused', /pickup or delivery/.test(await err(() => accept(r, x, 'morning', 'courier'))));

// Ready today: a slot that has already started is refused. Late night in India every slot has started.
const hour = (await q(`select extract(hour from (now() at time zone 'Asia/Kolkata'))::int as h`))[0].h;
[r, x] = await ask(del.id, 900, '(now() at time zone \'Asia/Kolkata\')::date');
const e = await err(() => accept(r, x, 'morning', 'pickup'));
check('past slot today refused', hour >= 9 ? /already passed/.test(e) : e === '', `IST hour ${hour}: ${e || 'accepted'}`);

check('another buyer cannot accept', /not open/.test(await err(async () => { const [r3, x3] = await ask(del.id, 400); return as(M, () => q(`select public.accept_quote($1, $2, 'evening', 'pickup')`, [r3, x3])); })));

console.log(fail ? `${fail} FAILED` : 'ALL PASS');
process.exit(fail ? 1 : 0);
