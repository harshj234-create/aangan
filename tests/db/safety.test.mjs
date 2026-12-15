// Payment safety (021) against the real rules in an in-process Postgres: UPI checked by staff, UTR and
// maker-confirmed payment, new-maker limits and complaint numbers.
// Run: node tests/db/safety.test.mjs
import { boot } from './load.mjs';
const db = await boot();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const B = '11111111-1111-1111-1111-111111111111', M = '22222222-2222-2222-2222-222222222222', O = '55555555-5555-5555-5555-555555555555', X = '44444444-4444-4444-4444-444444444444', S = '33333333-3333-3333-3333-333333333333';
await db.exec(`grant usage on schema public, auth to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant all on all sequences in schema public to anon, authenticated; grant execute on all functions in schema public, auth to anon, authenticated;`);
for (const [u, ph] of [[B, '+919811100001'], [M, '+919811100002'], [O, '+919811100005'], [X, '+919811100003'], [S, '+919811100004']]) {
  await q(`insert into auth.users (id, phone) values ($1, $2)`, [u, ph]);
  await q(`insert into public.profiles (id, name, area) values ($1, 'x', 'Indirapuram') on conflict (id) do nothing`, [u]);
}
await q(`update public.profiles set is_admin = true where id = $1`, [S]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', name, extra); if (!ok) fail++; };
const as = async (uid, fn) => { await db.exec(`select set_config('test.uid', '${uid}', false); set role authenticated;`); try { return await fn(); } finally { await db.exec(`reset role; select set_config('test.uid', '', false);`); } };
const err = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };

// A brand-new gift shop, and one opened 200 days ago.
const [fresh] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, level) values ($1, 'New Gifts', 'Kavita', 'Indirapuram', 'gifts', 'verified') returning id`, [M]);
const [old] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, level, created_at) values ($1, 'Old Gifts', 'Pooja', 'Noida', 'gifts', 'verified', now() - interval '200 days') returning id`, [O]);
await q(`insert into public.shop_private (shop_id, upi_vpa) values ($1, 'kavita@okaxis'), ($2, 'pooja@okaxis')`, [fresh.id, old.id]);
const order = async (shop, total, status = 'accepted') => (await q(`insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, total, status) values ($1, $2, '[]', current_date + 5, 'evening', 'pickup', $3, $4) returning *`, [B, shop, total, status]))[0];
const row = async (id) => (await q(`select * from public.orders where id = $1`, [id]))[0];
const shopRow = async (id) => (await q(`select upi_checked, limits_end from public.shops where id = $1`, [id]))[0];

// 1. UPI checked by staff.
await as(M, () => q(`update public.shops set upi_checked = true, limits_end = now() - interval '1 day' where id = $1`, [fresh.id]));
check('maker cannot tick their own UPI check or end their own limits', !(await shopRow(fresh.id)).upi_checked && (await shopRow(fresh.id)).limits_end === null);
await as(S, () => q(`update public.shops set upi_checked = true where id = $1`, [fresh.id]));
check('staff can tick UPI checked', (await shopRow(fresh.id)).upi_checked);
await as(M, () => q(`update public.shop_private set upi_vpa = 'kavita2@okhdfc' where shop_id = $1`, [fresh.id]));
check('a new UPI ID clears the tick', !(await shopRow(fresh.id)).upi_checked);
await as(S, () => q(`update public.shops set upi_checked = true where id = $1`, [fresh.id]));

// 3. New-maker limits.
const big = await order(fresh.id, 2000);
const small = await order(fresh.id, 1500);
const oldBig = await order(old.id, 2000);
check('new shop, over ₹1,500: pay at handover', big.pay_on_handover === true);
check('new shop, ₹1,500 or less: pay any time', small.pay_on_handover === false);
check('old shop with no completed orders is still new', oldBig.pay_on_handover === true);
for (let i = 0; i < 5; i++) {
  const o = await order(old.id, 300, 'delivered');
  await q(`update public.orders set status = 'completed' where id = $1`, [o.id]);
}
const le = (await shopRow(old.id)).limits_end;
check('5 completed orders and 30 days end the limits', le !== null && new Date(le) <= new Date());
check('then big orders can be paid before handover', (await order(old.id, 2000)).pay_on_handover === false);
for (let i = 0; i < 5; i++) {
  const o = await order(fresh.id, 300, 'delivered');
  await q(`update public.orders set status = 'completed' where id = $1`, [o.id]);
}
const leFresh = (await shopRow(fresh.id)).limits_end;
check('5 orders in the first days: limits last until day 30', leFresh !== null && new Date(leFresh) > new Date(Date.now() + 28 * 86400e3));
check('so the new shop still pays at handover', (await order(fresh.id, 1600)).pay_on_handover === true);

// UPI ID reaches the buyer only when checked and payable now.
const contacts = async () => Object.fromEntries((await as(B, () => q(`select * from public.order_shop_contacts()`))).map((c) => [c.shop_id, c.upi_vpa]));
check('checked UPI ID shown for a payable order', (await contacts())[fresh.id] === 'kavita2@okhdfc');
await as(M, () => q(`update public.shop_private set upi_vpa = 'kavita3@okicici' where shop_id = $1`, [fresh.id]));
check('unchecked UPI ID is never sent to buyers', (await contacts())[fresh.id] === null);
check('old shop UPI never checked: not sent', (await contacts())[old.id] === null);
await as(S, () => q(`update public.shops set upi_checked = true where id = $1`, [fresh.id]));

// 2. UTR and paid.
check('UTR must be 12 digits', /12-digit/.test(await err(() => as(B, () => q(`select public.set_order_utr($1, '12345')`, [small.id])))));
check('only the buyer can add a UTR', /Not your order/.test(await err(() => as(X, () => q(`select public.set_order_utr($1, '123456789012')`, [small.id])))));
check('no UTR before handover on a pay-at-handover order', /can't be paid yet/.test(await err(() => as(B, () => q(`select public.set_order_utr($1, '123456789012')`, [big.id])))));
await as(B, () => q(`select public.set_order_utr($1, '4321 5678 9012')`, [small.id]));
check('buyer adds a UTR', (await row(small.id)).utr === '432156789012');
const direct = await err(() => as(B, () => q(`update public.orders set paid_at = now() where id = $1`, [small.id])));
check('buyer cannot mark their own order paid', !!direct && !(await row(small.id)).paid_at, direct);
check('buyer cannot use the maker\'s paid button', /Only the maker/.test(await err(() => as(B, () => q(`select public.confirm_order_paid($1)`, [small.id])))));
check('another maker cannot mark it paid', /Only the maker/.test(await err(() => as(O, () => q(`select public.confirm_order_paid($1)`, [small.id])))));
await as(M, () => q(`select public.confirm_order_paid($1)`, [small.id]));
check('maker marks it paid', !!(await row(small.id)).paid_at);
check('no UTR change after the maker confirmed', /already marked/.test(await err(() => as(B, () => q(`select public.set_order_utr($1, '999999999999')`, [small.id])))));
const placed = await order(fresh.id, 400, 'placed');
check('nothing to pay before the maker accepts', /can't be paid/.test(await err(() => as(M, () => q(`select public.confirm_order_paid($1)`, [placed.id])))));
await q(`update public.orders set status = 'delivered' where id = $1`, [big.id]);
await as(B, () => q(`select public.set_order_utr($1, '111122223333')`, [big.id]));
check('after handover the buyer can add a UTR', (await row(big.id)).utr === '111122223333');

// 4. Complaint numbers.
const [r1] = await as(B, () => q(`insert into public.reports (by_id, type, target_id, reason, no) values ($1, 'order', $2, 'noshow', 7) returning no`, [B, small.id]));
check('a report gets its own number, not one the app sends', Number(r1.no) >= 1001, String(r1.no));
const [r2] = await as(X, () => q(`insert into public.reports (by_id, type, target_id, reason) values ($1, 'shop', $2, 'fake') returning no`, [X, fresh.id]));
check('numbers go up', Number(r2.no) > Number(r1.no));
const mine = await as(B, () => q(`select no from public.reports`));
check('a reporter sees only their own reports', mine.length === 1 && Number(mine[0].no) === Number(r1.no));

console.log(fail ? `${fail} FAILED` : 'ALL PASS');
