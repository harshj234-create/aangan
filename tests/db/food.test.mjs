// Food ask-only, share-my-number and FSSAI check (020) against the real rules in an in-process Postgres.
// Run: node tests/db/food.test.mjs
import { boot } from './load.mjs';
const db = await boot();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const B = '11111111-1111-1111-1111-111111111111', M = '22222222-2222-2222-2222-222222222222', G = '44444444-4444-4444-4444-444444444444', S = '33333333-3333-3333-3333-333333333333';
await db.exec(`grant usage on schema public, auth to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant all on all sequences in schema public to anon, authenticated; grant execute on all functions in schema public, auth to anon, authenticated;`);
for (const [u, ph] of [[B, '+919811100001'], [M, '+919811100002'], [G, '+919811100003'], [S, '+919811100004']]) {
  await q(`insert into auth.users (id, phone) values ($1, $2)`, [u, ph]);
  await q(`insert into public.profiles (id, name, area) values ($1, 'x', 'Indirapuram') on conflict (id) do nothing`, [u]);
}
await q(`update public.profiles set is_admin = true where id = $1`, [S]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', name, extra); if (!ok) fail++; };
const as = async (uid, fn) => { await db.exec(`select set_config('test.uid', '${uid}', false); set role authenticated;`); try { return await fn(); } finally { await db.exec(`reset role; select set_config('test.uid', '', false);`); } };
const err = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };

const [cake] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, fssai) values ($1, 'Cakes', 'Anita', 'Indirapuram', 'cakes', '12345678901234') returning id`, [M]);
const [gift] = await q(`insert into public.shops (owner_id, name, owner_name, area, category) values ($1, 'Gifts', 'Kavita', 'Indirapuram', 'gifts') returning id`, [G]);

// 1. No food orders, whoever inserts them.
const order = (shop) => q(`insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, total) values ($1, $2, '[]', current_date + 5, 'evening', 'pickup', 500)`, [B, shop]);
check('food order refused', /Food orders open on Aangan soon/.test(await err(() => order(cake.id))));
check('non-food order not blocked by this rule', !/Food orders/.test(await err(() => order(gift.id))));

// 2. Share my number.
const askCake = `ask:${cake.id}:${B}`, askGift = `ask:${gift.id}:${B}`;
await as(B, () => q(`insert into public.messages (thread, from_id, text) values ($1, $2, 'Eggless cake for Saturday?')`, [askCake, B]));
const [m] = await as(B, () => q(`select * from public.share_my_number($1)`, [askCake]));
check('buyer shares own number with a food maker', m.text === '+919811100001' && m.shared_number && !m.hidden);
const [again] = await as(B, () => q(`select * from public.share_my_number($1)`, [askCake]));
check('sharing twice gives the same message', again.id === m.id);
check('not in a non-food chat', /only to arrange food/.test(await err(() => as(B, () => q(`select * from public.share_my_number($1)`, [askGift])))));
check('maker cannot share in buyer\'s place', /Not your chat/.test(await err(() => as(M, () => q(`select * from public.share_my_number($1)`, [askCake])))));
check('nobody else can share into the chat', /Not your chat/.test(await err(() => as(G, () => q(`select * from public.share_my_number($1)`, [askCake])))));
await as(B, () => q(`insert into public.messages (thread, from_id, text, shared_number) values ($1, $2, 'call me 9811100001', true)`, [askCake, B]));
const [plain] = await q(`select * from public.messages where thread = $1 order by at desc, id limit 1`, [askCake]);
const forged = (await q(`select * from public.messages where thread = $1 and text like 'call me%'`, [askCake]))[0];
check('a plain message cannot set shared_number, and its number is hidden', forged && !forged.shared_number && !/9811100001/.test(forged.text), plain?.text);

// 3. FSSAI checked.
const fssaiRow = () => q(`select fssai, fssai_checked from public.shops where id = $1`, [cake.id]).then((r) => r[0]);
await as(M, () => q(`update public.shops set fssai_checked = true where id = $1`, [cake.id]));
check('maker cannot tick their own FSSAI check', !(await fssaiRow()).fssai_checked);
await as(S, () => q(`update public.shops set fssai_checked = true where id = $1`, [cake.id]));
check('staff can tick it', (await fssaiRow()).fssai_checked);
await as(M, () => q(`update public.shops set fssai = '98765432109876' where id = $1`, [cake.id]));
check('a new number clears the tick', !(await fssaiRow()).fssai_checked);

console.log(fail ? `${fail} FAILED` : 'ALL PASS');
