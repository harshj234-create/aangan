import { boot } from './load.mjs';
const db = await boot();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const M = '11111111-1111-1111-1111-111111111111', B = '22222222-2222-2222-2222-222222222222', O = '33333333-3333-3333-3333-333333333333';
await db.exec(`grant usage on schema public, auth to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant all on all sequences in schema public to anon, authenticated; grant execute on all functions in schema public, auth to anon, authenticated;`);
for (const u of [M, B, O]) { await q(`insert into auth.users (id) values ($1)`, [u]); await q(`insert into public.profiles (id, name, area) values ($1, 'x', 'Indirapuram') on conflict (id) do nothing`, [u]); }
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', name, extra); if (!ok) fail++; };
const as = async (uid, fn) => { await db.exec(`select set_config('test.uid', '${uid}', false); set role authenticated;`); try { return await fn(); } finally { await db.exec(`reset role; select set_config('test.uid', '', false);`); } };

// A shop opened through the app gets the plan for its opening time (legacy before the 15 Dec cutoff, new from it),
// and the owner cannot change plan columns. Works on any date the test runs.
const [{ before }] = await q(`select now() < public.plan_cutoff() as before`);
const want = before ? 'legacy' : 'new', other = before ? 'new' : 'legacy';
await as(O, () => q(`insert into public.shops (owner_id, name, owner_name, area, category, pincode) values ($1, 'Old', 'Old', 'Indirapuram', 'gifts', '201014')`, [O]));
let [old] = await q(`select * from public.shops where owner_id = $1`, [O]);
check(`shop opened now is ${want}`, old.plan === want, old.plan);
await as(O, () => q(`update public.shops set plan = '${other}', paid_until = now() + interval '1 year', grace_until = now() where id = $1`, [old.id]));
[old] = await q(`select * from public.shops where id = $1`, [old.id]);
check('owner cannot change plan columns', old.plan === want && old.paid_until === null && old.grace_until === null);

// A new-plan maker who joined 40 days ago.
const [s] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, pincode, level, plan, created_at) values ($1, 'Kavita', 'Kavita', 'Indirapuram', 'gifts', '201014', 'verified', 'new', now() - interval '40 days') returning *`, [M]);
const [p] = await q(`insert into public.products (shop_id, name, price) values ($1, 'Rakhi', 100) returning id`, [s.id]);
const order = async (st) => (await q(`insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, total, status) values ($1, $2, '[]', current_date + 1, 'evening', 'pickup', 100, $3) returning id`, [B, s.id, st]))[0].id;
const ids = [];
for (let i = 0; i < 3; i++) ids.push(await order('delivered'));
const shop = async () => (await q(`select *, public.can_take_orders(shops) as can, public.shop_plan_ok(shops) as ok from public.shops where id = $1`, [s.id]))[0];
await q(`update public.orders set status = 'completed' where id = any($1)`, [ids.slice(0, 2)]);
check('2 completed: still free, no end date', (await shop()).free_until === null);
await q(`update public.orders set status = 'cancelled' where id = $1`, [await order('placed')]);
check('cancelled order does not count', (await shop()).free_until === null);
await q(`update public.orders set status = 'completed' where id = $1`, [ids[2]]);
let x = await shop();
const days = (d) => Math.round((new Date(d) - Date.now()) / 864e5);
check('3rd completed after day 30: free ends now, grace 7 days', days(x.free_until) === 0 && days(x.grace_until) === 7, `${x.free_until} ${x.grace_until}`);
check('in grace: can still take orders', x.can && x.ok);

// Refund one: back under 3.
await q(`insert into public.payments (kind, status, order_id, shop_id, amount_paise) values ('order', 'refunded', $1, $2, 10000)`, [ids[0], s.id]).catch((e) => console.log('payments insert:', e.message));
check('refunded order does not count', (await shop()).free_until === null);
await q(`delete from public.payments`);
await q(`select public.refresh_shop_plan($1)`, [s.id]);

// Joined 10 days ago: 30 days wins.
await q(`update public.shops set created_at = now() - interval '10 days' where id = $1`, [s.id]);
await q(`select public.refresh_shop_plan($1)`, [s.id]);
x = await shop();
check('busy first week: free for 30 days from joining', days(x.free_until) === 20 && days(x.grace_until) === 27, `${x.free_until}`);

// Grace over: lapsed.
await q(`update public.shops set created_at = now() - interval '60 days' where id = $1`, [s.id]);
await q(`update public.orders set completed_at = now() - interval '20 days' where id = any($1)`, [ids]);
await q(`select public.refresh_shop_plan($1)`, [s.id]);
x = await shop();
check('lapsed after grace', !x.ok && !x.can, `${x.grace_until}`);
const near = await as(B, () => q(`select id from public.shops_near('201014', 50)`));
check('lapsed shop leaves search', !near.some((r) => r.id === s.id) && near.some((r) => r.id === old.id) === false || !near.some((r) => r.id === s.id));
const page = await as(B, () => q(`select id from public.shops where id = $1`, [s.id]));
check('lapsed shop page still opens by link', page.length === 1);
let err = '';
await as(B, () => q(`insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, total) values ($1, $2, $3, current_date + 2, 'evening', 'pickup', 100)`, [B, s.id, JSON.stringify([{ productId: p.id, qty: 1 }])])).catch((e) => { err = e.message; });
check('lapsed shop cannot take an order', /not taking orders/.test(err), err);

// Pays: back on.
await q(`insert into public.subscriptions (shop_id, owner_id, status, current_period_end) values ($1, $2, 'active', now() + interval '30 days')`, [s.id, M]);
x = await shop();
check('subscription active: paid and open again', x.ok && x.can && days(x.paid_until) === 30);
err = '';
await as(B, () => q(`insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, total) values ($1, $2, $3, current_date + 2, 'evening', 'pickup', 100)`, [B, s.id, JSON.stringify([{ productId: p.id, qty: 1 }])])).catch((e) => { err = e.message; });
check('paid shop takes an order', err === '', err);
await q(`update public.subscriptions set status = 'cancelled' where shop_id = $1`, [s.id]);
x = await shop();
check('cancelled: stays paid until period end', x.ok && days(x.paid_until) === 30);
await q(`update public.subscriptions set current_period_end = now() - interval '1 day' where shop_id = $1`, [s.id]);
check('period over: lapsed again', !(await shop()).ok);
console.log(fail ? `${fail} FAILED` : 'ALL PASS');
