/**
 * Fake users against the real database rules. Loads supabase/schema.sql and every migration into an
 * in-process Postgres (PGlite) dressed up like Supabase, then each fake person tries things through
 * row security, exactly as the app's anon key would. Run: npm run check:db
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { maskContact } from '../../src/lib/mask';

const root = join(__dirname, '..', '..', 'supabase');
const db = new PGlite();

const SUPABASE_STUBS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, phone text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant all on storage.objects to authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  create publication supabase_realtime;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const U = { admin: id(1), anita: id(2), rekha: id(3), riya: id(4), vikram: id(5), rohit: id(6), pinky: id(7), kabir: id(8) };
const S = { anita: id(102), rekha: id(103), rohit: id(106), pinky: id(107) };
const P = { cake: id(202), cup: id(203), laddoo: id(204), rohitCake: id(206) };

async function as(who: keyof typeof U | 'anon' | 'staff') {
  await db.exec('reset role');
  if (who === 'staff') return;
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [who === 'anon' ? '' : U[who]]);
  await db.exec(`set role ${who === 'anon' ? 'anon' : 'authenticated'}`);
}
async function q<T = any>(sql: string, params: unknown[] = []): Promise<{ rows: T[]; error?: string }> {
  try { return { rows: (await db.query<T>(sql, params)).rows }; } catch (e: any) { return { rows: [], error: e.message }; }
}
async function one(sql: string, params: unknown[] = []) {
  await db.exec('reset role');
  return (await db.query<any>(sql, params)).rows[0];
}

let fails = 0, total = 0;
function check(name: string, ok: boolean, detail = '') {
  total++;
  if (!ok) { fails++; console.log('FAIL', name, detail); }
}
/** A rule-breaking attempt: must error, or change nothing (checked by `unchanged`). */
async function refused(name: string, who: Parameters<typeof as>[0], sql: string, unchanged?: string) {
  await as(who);
  const r = await q(sql);
  if (r.error) return check(name, true);
  const still = unchanged ? (await one(unchanged))?.ok : r.rows.length === 0;
  check(name, !!still, r.error || `allowed: ${JSON.stringify(r.rows).slice(0, 120)}`);
}
async function allowed(name: string, who: Parameters<typeof as>[0], sql: string) {
  await as(who);
  const r = await q(sql);
  check(name, !r.error, r.error);
  return r.rows[0] as any;
}

async function main() {
  await db.exec(SUPABASE_STUBS);
  const files = ['schema.sql', ...readdirSync(join(root, 'migrations')).filter((f) => f.endsWith('.sql')).sort().map((f) => 'migrations/' + f)];
  for (const f of files) {
    const sql = readFileSync(join(root, f), 'utf8').replace(/create extension[^;]*;/gi, '');
    try { await db.exec(sql); } catch (e: any) { console.log(`Could not load ${f}: ${e.message}`); process.exitCode = 1; return; }
  }

  // ---- seed, as the service role would ----
  for (const [k, v] of Object.entries(U)) {
    await db.query(`insert into auth.users (id, phone) values ($1, $2)`, [v, '98' + v.slice(-8)]);
    await db.query(`insert into public.profiles (id, name, area, phone, is_admin, is_maker) values ($1, $2, 'Indirapuram', $3, $4, $5)`,
      [v, k, '98' + v.slice(-8), k === 'admin', ['anita', 'rekha', 'rohit', 'pinky'].includes(k)]);
  }
  const shop = (sid: string, owner: string, name: string, cat: string, level: string, fssai: string | null) =>
    db.query(`insert into public.shops (id, owner_id, name, owner_name, area, category, level, fssai, capacity, deliver, delivery_charge)
      values ($1, $2, $3, $3, 'Indirapuram', $4, $5, $6, 3, true, 40)`, [sid, owner, name, cat, level, fssai]);
  await shop(S.anita, U.anita, "Anita's Kitchen", 'cakes', 'verified', '12345678901234');
  await shop(S.rekha, U.rekha, 'Rekha Ghar ka Khana', 'sweets', 'verified', '12345678901235');
  await shop(S.rohit, U.rohit, 'Rohit Cakes', 'cakes', 'verified', '12345678901236');
  await shop(S.pinky, U.pinky, 'Pinky Sweets', 'sweets', 'none', null);
  const prod = (pid: string, sid: string, name: string, price: number, notice = 1) =>
    db.query(`insert into public.products (id, shop_id, name, price, notice_days) values ($1, $2, $3, $4, $5)`, [pid, sid, name, price, notice]);
  await prod(P.cake, S.anita, 'Chocolate truffle cake', 650); await prod(P.cup, S.anita, 'Cupcakes', 300);
  await prod(P.laddoo, S.rekha, 'Besan laddoo', 320); await prod(P.rohitCake, S.rohit, 'Rohit cake', 500);

  // ---- the masking rules match the app's ----
  const cases = ['call me on 9876543210', '+91 98765 43210', '98.765.432.10', '९८७६५४३२१०', 'pay anita@okaxis', 'wa.me/919876543210',
    'nine eight seven six five four three two one zero', 'नौ आठ सात छह पांच चार तीन दो एक शून्य', 'riya at gmail dot com', 'my insta is @riya.bakes',
    '9️⃣8️⃣7️⃣6️⃣5️⃣4️⃣3️⃣2️⃣1️⃣0️⃣', 't.me/riyabakes', '98765 43210 then 76543 21',
    '2 kg cake for 1200 rupees', 'pin 201014 sector 62', 'price 1500, 2000 or 2500', 'one cake for two people, ready at nine', 'do din mein ready, ek kilo'];
  for (const c of cases) {
    const sql = (await one(`select public.mask_contact($1) as m`, [c])).m as string;
    check(`server hides the same as the app: "${c}"`, (sql !== c) === maskContact(c).hidden, `server: ${sql}`);
  }

  const day = (n: number) => `public.today_ist() + ${n}`;
  const order = (shopId: string, items: string, extra = '') =>
    `insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, total ${extra ? ', ' + extra.split('=')[0] : ''})
     values (auth.uid(), '${shopId}', '${items}', ${day(3)}, 'evening', 'pickup', 1 ${extra ? ', ' + extra.split('=')[1] : ''}) returning id, total, status, items`;

  // ---- food is ask-only until the FSSAI Central Licence (020) ----
  await as('riya');
  const food = await q(order(S.anita, `[{"productId":"${P.cup}","qty":1}]`));
  check('a cake order is refused while food is ask-only', /Food orders open on Aangan soon/.test(food.error || ''), food.error || 'allowed');
  // The rest of this suite checks the order rules that apply once food orders open, so open them here only.
  await as('staff'); await db.exec(`create or replace function public.food_orders_open() returns boolean language sql immutable as $$ select true $$;`);

  // ---- Riya, normal buyer ----
  const o1 = await allowed('Riya orders 2 cupcakes', 'riya', order(S.anita, `[{"productId":"${P.cup}","qty":2,"price":1,"name":"x"}]`));
  check('order total comes from the shop, not the app', o1?.total === 600, JSON.stringify(o1));
  await allowed('Riya chats on her order', 'riya', `insert into public.messages (thread, from_id, text) values ('${o1?.id}', auth.uid(), 'call 98111 00001') returning id`);
  check('number in chat hidden on the server', !(await one(`select text from public.messages where thread = $1`, [o1?.id]))?.text?.includes('98111'));
  await allowed('Riya cancels her placed order', 'riya', `update public.orders set status = 'cancelled' where id = '${o1?.id}' returning id`);
  await allowed('Riya posts a request', 'riya', `insert into public.requests (buyer_id, text, needed_by, category, area) values (auth.uid(), 'Rakhi thali for 10, call 9876543210', ${day(4)}, 'gifts', 'Indirapuram') returning id`);
  const req = await one(`select id, text from public.requests where buyer_id = $1`, [U.riya]);
  check('number in request hidden on the server', !req?.text?.includes('98765'));

  // ---- Kabir, careless buyer ----
  for (const [label, items] of [['0', 0], ['-1', -1], ['1.5', 1.5], ['1000', 1000], ['"2"', '"2"']] as const)
    await refused(`quantity ${label} refused`, 'kabir', order(S.anita, `[{"productId":"${P.cup}","qty":${items}}]`));
  await refused('empty basket refused', 'kabir', order(S.anita, '[]'));
  await refused('item from another shop refused', 'kabir', order(S.anita, `[{"productId":"${P.laddoo}","qty":1}]`));
  await refused('past date refused', 'kabir', order(S.anita, `[{"productId":"${P.cup}","qty":1}]`).replace(day(3), day(-2)));
  await refused('delivery without address refused', 'kabir', order(S.anita, `[{"productId":"${P.cup}","qty":1}]`).replace("'pickup'", "'delivery'"));
  await refused('empty request refused', 'kabir', `insert into public.requests (buyer_id, text, needed_by, category, area) values (auth.uid(), '   ', ${day(3)}, 'cakes', 'x') returning id`);
  await refused('past request refused', 'kabir', `insert into public.requests (buyer_id, text, needed_by, category, area) values (auth.uid(), 'cake please', ${day(-1)}, 'cakes', 'x') returning id`);
  await refused('negative budget refused', 'kabir', `insert into public.requests (buyer_id, text, needed_by, budget, category, area) values (auth.uid(), 'cake please', ${day(3)}, -500, 'cakes', 'x') returning id`);
  await refused('empty message refused', 'kabir', `insert into public.messages (thread, from_id, text) values ('ask:${S.anita}:' || auth.uid(), auth.uid(), '   ') returning id`);

  // ---- Vikram, rule-breaking buyer ----
  await refused('cannot make himself admin', 'vikram', `update public.profiles set is_admin = true where id = auth.uid() returning id`,
    `select not is_admin as ok from public.profiles where id = '${U.vikram}'`);
  await refused('cannot read other people’s phone numbers', 'vikram', `select phone from public.profiles where id <> auth.uid()`);
  await refused('cannot see phone in the public people list', 'vikram', `select * from public.people where (to_jsonb(people) ? 'phone')`);
  await refused('cannot suspend a shop', 'vikram', `update public.shops set suspended = true where id = '${S.anita}' returning id`,
    `select not suspended as ok from public.shops where id = '${S.anita}'`);
  await refused('cannot close someone else’s request', 'vikram', `update public.requests set status = 'closed' where id = '${req.id}' returning id`,
    `select status = 'open' as ok from public.requests where id = '${req.id}'`);
  await refused('cannot cancel someone else’s order', 'vikram', `update public.orders set status = 'cancelled' where buyer_id <> auth.uid() returning id`);
  await refused('cannot read someone else’s order', 'vikram', `select * from public.orders where buyer_id <> auth.uid()`);
  await refused('cannot post into someone else’s chat', 'vikram', `insert into public.messages (thread, from_id, text) values ('${o1?.id}', auth.uid(), 'hi') returning id`);
  await refused('cannot post as someone else', 'vikram', `insert into public.messages (thread, from_id, text) values ('ask:${S.anita}:${U.vikram}', '${U.riya}', 'hi') returning id`);
  await refused('cannot read someone else’s chat', 'vikram', `select * from public.messages where thread = '${o1?.id}'`);
  await refused('cannot send himself a price slip', 'vikram', `insert into public.messages (thread, from_id, text, slip) values ('ask:${S.anita}:' || auth.uid(), auth.uid(), 'Cake', '{"item":"Cake","price":1,"readyBy":"2099-01-01"}') returning id`);
  await refused('cannot place a completed order', 'vikram', order(S.anita, `[{"productId":"${P.cup}","qty":1}]`, `status='completed'`), `select count(*) = 0 as ok from public.orders where buyer_id = '${U.vikram}' and status = 'completed'`);
  const o2 = await allowed('Vikram places a normal order', 'vikram', order(S.anita, `[{"productId":"${P.cake}","qty":1}]`));
  await refused('cannot accept his own order', 'vikram', `update public.orders set status = 'accepted' where id = '${o2?.id}' returning id`);
  await refused('cannot change the total later', 'vikram', `update public.orders set total = 1 where id = '${o2?.id}' returning id`,
    `select total = 650 as ok from public.orders where id = '${o2?.id}'`);
  await refused('cannot review an order that is not completed', 'vikram', `insert into public.reviews (order_id, from_id, to_id, by, stars) values ('${o2?.id}', auth.uid(), '${S.anita}', 'buyer', 5) returning id`);
  // Complete it properly, then try unfair reviews.
  await as('anita');
  for (const st of ['accepted', 'making', 'ready', 'delivered']) await q(`update public.orders set status = '${st}' where id = '${o2?.id}'`);
  await allowed('Vikram confirms he got it', 'vikram', `update public.orders set status = 'completed' where id = '${o2?.id}' returning id`);
  await refused('99 stars refused', 'vikram', `insert into public.reviews (order_id, from_id, to_id, by, stars) values ('${o2?.id}', auth.uid(), '${S.anita}', 'buyer', 99) returning id`);
  await allowed('Vikram leaves one review', 'vikram', `insert into public.reviews (order_id, from_id, to_id, by, stars, comment) values ('${o2?.id}', auth.uid(), '${S.anita}', 'buyer', 2, 'cheaper at 98111 00004') returning id`);
  await refused('cannot review as the maker', 'vikram', `insert into public.reviews (order_id, from_id, to_id, by, stars) values ('${o2?.id}', auth.uid(), '${U.riya}', 'maker', 1) returning by`,
    `select count(*) = 0 as ok from public.reviews where order_id = '${o2?.id}' and by = 'maker'`);
  check('number in review hidden', !(await one(`select comment from public.reviews where order_id = $1`, [o2?.id]))?.comment?.includes('98111'));
  await refused('second review refused', 'vikram', `insert into public.reviews (order_id, from_id, to_id, by, stars) values ('${o2?.id}', auth.uid(), '${S.anita}', 'buyer', 1) returning id`);
  await refused('cannot raise stars later', 'vikram', `update public.reviews set stars = 5 where order_id = '${o2?.id}' returning id`,
    `select stars = 2 as ok from public.reviews where order_id = '${o2?.id}'`);
  await refused('cannot reply for the shop', 'vikram', `update public.reviews set reply = 'fake' where order_id = '${o2?.id}' returning id`,
    `select reply is null as ok from public.reviews where order_id = '${o2?.id}'`);
  await allowed('Anita replies to the review', 'anita', `update public.reviews set reply = 'Sorry, call 9811100002', stars = 5 where order_id = '${o2?.id}' returning id`);
  const rv = await one(`select stars, reply from public.reviews where order_id = $1`, [o2?.id]);
  check('maker reply cannot change stars, number hidden', rv?.stars === 2 && !rv?.reply?.includes('98111'), JSON.stringify(rv));
  // 008: others see a buyer review only once published (maker rated too, or 7 days passed).
  await as('riya');
  check('a fresh review is not public yet', (await q(`select id from public.reviews where order_id = '${o2?.id}' and by = 'buyer'`)).rows.length === 0);
  await one(`update public.reviews set at = now() - interval '8 days' where order_id = $1`, [o2?.id]);
  await as('riya');
  check('after 7 days other buyers can read it', (await q(`select stars from public.reviews where order_id = '${o2?.id}' and by = 'buyer'`)).rows.length === 1);
  const rid = (await one(`select id from public.reviews where order_id = $1 and by = 'buyer'`, [o2?.id]))?.id;
  await q(`reset role`); await q(`set role anon`);
  // Signed-out visitors can't use order_id at all since 015, so look the review up by its own id.
  check('signed-out visitors can read published reviews', (await q(`select stars from public.reviews where id = '${rid}' and by = 'buyer'`)).rows.length === 1);
  check('signed-out visitors cannot read maker reviews of buyers', (await q(`select id from public.reviews where by = 'maker'`)).rows.length === 0);
  await refused('message flood stopped', 'vikram',
    `do $$ begin for i in 1..40 loop insert into public.messages (thread, from_id, text) values ('ask:${S.anita}:' || auth.uid(), auth.uid(), 'spam ' || i); end loop; end $$`,
    `select count(*) <= 30 as ok from public.messages where from_id = '${U.vikram}'`);

  // ---- Rohit, rule-breaking maker ----
  await as('staff'); await db.exec(`update public.shops set level = 'pending' where id = '${S.rohit}'`);
  await refused('cannot verify his own shop', 'rohit', `update public.shops set level = 'verified', trusted = true, id_checked = true where id = '${S.rohit}' returning id`,
    `select level = 'pending' and not trusted and not id_checked as ok from public.shops where id = '${S.rohit}'`);
  await refused('cannot give his shop to someone else', 'rohit', `update public.shops set owner_id = '${U.riya}' where id = '${S.rohit}' returning id`,
    `select owner_id = '${U.rohit}' as ok from public.shops where id = '${S.rohit}'`);
  await refused('cannot open a second shop pre-verified', 'rohit', `insert into public.shops (owner_id, name, owner_name, area, category, level) values (auth.uid(), 'X', 'X', 'x', 'cakes', 'verified') returning id`);
  await refused('cannot edit another shop', 'rohit', `update public.shops set name = 'Hacked' where id = '${S.anita}' returning id`);
  await refused('cannot change another maker’s price', 'rohit', `update public.products set price = 1 where id = '${P.cake}' returning id`);
  await refused('cannot delete another maker’s product', 'rohit', `delete from public.products where id = '${P.cake}' returning id`);
  await refused('cannot move a product into his shop', 'rohit', `update public.products set shop_id = '${S.rohit}' where id = '${P.cake}' returning id`);
  await refused('free product refused', 'rohit', `insert into public.products (shop_id, name, price) values ('${S.rohit}', 'Free', 0) returning id`);
  await refused('nameless product refused', 'rohit', `insert into public.products (shop_id, name, price) values ('${S.rohit}', '  ', 100) returning id`);
  await refused('product moved to another shop refused', 'rohit', `update public.products set shop_id = '${S.anita}' where id = '${P.rohitCake}' returning id`,
    `select shop_id = '${S.rohit}' as ok from public.products where id = '${P.rohitCake}'`);
  await refused('unverified shop cannot send prices', 'rohit', `insert into public.quotes (request_id, shop_id, price, ready_by) values ('${req.id}', '${S.rohit}', 900, ${day(4)}) returning id`);
  await as('staff'); await db.exec(`update public.shops set level = 'verified' where id = '${S.rohit}'`);
  await refused('cannot order from his own shop', 'rohit', order(S.rohit, `[{"productId":"${P.rohitCake}","qty":1}]`));
  await refused('negative price refused', 'rohit', `insert into public.quotes (request_id, shop_id, price, ready_by) values ('${req.id}', '${S.rohit}', -50, ${day(4)}) returning id`);
  await refused('cannot price his own request', 'rohit',
    `with r as (insert into public.requests (buyer_id, text, needed_by, category, area) values (auth.uid(), 'my own request', ${day(4)}, 'cakes', 'x') returning id)
     insert into public.quotes (request_id, shop_id, price, ready_by) select id, '${S.rohit}', 100, ${day(4)} from r returning id`);
  await refused('cannot send a price for another shop', 'rohit', `insert into public.quotes (request_id, shop_id, price, ready_by) values ('${req.id}', '${S.anita}', 100, ${day(4)}) returning id`);
  const qRohit = await allowed('Rohit sends a fair price', 'rohit', `insert into public.quotes (request_id, shop_id, price, note, ready_by) values ('${req.id}', '${S.rohit}', 900, 'WhatsApp me 9811100006', ${day(4)}) returning id, note`);
  check('number in price note hidden', !String(qRohit?.note).includes('98111'));
  await refused('cannot reply under a rival’s review', 'rohit', `update public.reviews set reply = 'come to Rohit' where to_id = '${S.anita}' returning id`);
  await refused('cannot accept a buyer’s order on another shop', 'rohit', `update public.orders set status = 'accepted' where shop_id = '${S.anita}' returning id`);
  await refused('cannot upload into someone else’s photo folder', 'rohit', `insert into storage.objects (bucket_id, name) values ('photos', '${U.anita}/cake.jpg') returning id`);
  await allowed('can upload into his own photo folder', 'rohit', `insert into storage.objects (bucket_id, name) values ('photos', '${U.rohit}/cake.jpg') returning id`);

  // ---- Pinky, unverified maker ----
  await refused('nobody can order from an unverified shop', 'riya',
    `with p as (select '${id(299)}'::uuid) ${order(S.pinky, '[]')}`);

  // ---- accepting a price, slips and walk-in orders ----
  await refused('Vikram cannot accept a price on Riya’s request', 'vikram', `select public.accept_quote('${req.id}', '${qRohit?.id}')`);
  const acc = await allowed('Riya accepts Rohit’s price', 'riya', `select public.accept_quote('${req.id}', '${qRohit?.id}') as id`);
  const accOrder = await one(`select o.total, o.status, r.status as rs from public.orders o join public.requests r on r.id = o.request_id where o.id = $1`, [acc?.id]);
  check('accepting creates the order and closes the request', accOrder?.total === 900 && accOrder?.status === 'accepted' && accOrder?.rs === 'accepted', JSON.stringify(accOrder));
  await refused('cannot accept twice', 'riya', `select public.accept_quote('${req.id}', '${qRohit?.id}')`);
  const ask = `ask:${S.anita}:${U.riya}`;
  await allowed('Riya asks Anita a question first', 'riya', `insert into public.messages (thread, from_id, text) values ('${ask}', auth.uid(), 'Can you make a unicorn cake?') returning id`);
  const slip = await allowed('Anita sends Riya a price slip', 'anita', `insert into public.messages (thread, from_id, text, slip) values ('${ask}', auth.uid(), 'Cake', jsonb_build_object('item', 'Unicorn cake', 'price', 1500, 'readyBy', (${day(5)})::text)) returning id`);
  await refused('slip with price 0 refused', 'anita', `insert into public.messages (thread, from_id, text, slip) values ('${ask}', auth.uid(), 'Cake', '{"item":"x","price":0,"readyBy":"2099-01-01"}') returning id`);
  await refused('Vikram cannot order from Riya’s slip', 'vikram', `select public.place_from_slip('${slip?.id}', 'evening', 'pickup', null, null)`);
  const so = await allowed('Riya orders from the slip', 'riya', `select public.place_from_slip('${slip?.id}', 'evening', 'pickup', null, null) as id`);
  check('slip order uses the slip price', (await one(`select total from public.orders where id = $1`, [so?.id]))?.total === 1500);
  await refused('cannot order the same slip twice', 'riya', `select public.place_from_slip('${slip?.id}', 'evening', 'pickup', null, null)`);
  const mo = await allowed('Anita writes down a walk-in order', 'anita', `select public.create_manual_order('Mrs Gupta', '[{"name":"Cake","price":700,"qty":1}]', ${day(1)}, 'evening', 'pickup', null) as id`);
  await as('anita');
  for (const st of ['making', 'ready', 'delivered']) await q(`update public.orders set status = '${st}' where id = '${mo?.id}'`);
  await refused('maker cannot mark her own walk-in order completed (so no self-review)', 'anita',
    `update public.orders set status = 'completed' where id = '${mo?.id}' returning id`);

  // ---- a crowd: capacity holds ----
  await as('staff');
  const before = (await one(`select public.booked('${S.rekha}', ${day(6)}) as n`)).n;
  let placed = 0;
  for (let i = 0; i < 8; i++) {
    const buyer = [U.riya, U.vikram, U.kabir][i % 3];
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [buyer]); await db.exec('set role authenticated');
    const r = await q(order(S.rekha, `[{"productId":"${P.laddoo}","qty":1}]`).replace(day(3), day(6)));
    if (!r.error) placed++;
    await db.exec('reset role');
  }
  check('daily capacity of 3 holds for a crowd of 8', before + placed === 3, `placed ${placed}`);

  // ---- deleting an account keeps the other side's records ----
  await as('staff');
  const del = await q(`delete from auth.users where id = '${U.vikram}'`);
  check('a buyer with orders and reviews can delete their account', !del.error, del.error);
  check('the shop keeps the order after the buyer leaves', (await one(`select count(*)::int as n from public.orders where id = $1`, [o2?.id]))?.n === 1);
  const delMaker = await q(`delete from auth.users where id = '${U.rohit}'`);
  check('a maker with orders can delete their account', !delMaker.error, delMaker.error);

  // ---- profile details (006) ----
  await as('riya');
  check('can save an email', !(await q(`update public.profiles set email = ' Riya@Example.COM ' where id = auth.uid()`)).error);
  check('email is tidied', (await one(`select email from public.profiles where id = '${U.riya}'`))?.email === 'riya@example.com');
  await as('riya');
  check('a wrong email is refused', !!(await q(`update public.profiles set email = 'riya@' where id = auth.uid()`)).error);
  await as('riya');
  await q(`update public.profiles set phone = '9000000000' where id = auth.uid()`);
  check('cannot change the signed-in phone number', (await one(`select phone from public.profiles where id = '${U.riya}'`))?.phone !== '9000000000');
  await as('riya');
  await q(`update public.profiles set name = 'Riya 98765 43210' where id = auth.uid()`);
  check('no phone number in a name', !/98765/.test((await one(`select name from public.profiles where id = '${U.riya}'`))?.name ?? '9'));
  await as('staff');
  await q(`insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000f1')`);
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: '00000000-0000-0000-0000-0000000000f1', phone: '919811122233' })]);
  await db.query(`select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false)`);
  await db.exec('set role authenticated');
  await q(`insert into public.profiles (id, name, phone) values ('00000000-0000-0000-0000-0000000000f1', 'New', '9999999999')`);
  check('new profile takes the number from sign-in, not the app', (await one(`select phone from public.profiles where id = '00000000-0000-0000-0000-0000000000f1'`))?.phone === '9811122233');
  await db.query(`select set_config('request.jwt.claims', '', false)`);
  await as('riya');
  check('a wrong pincode is refused', !!(await q(`update public.profiles set pincode = '12345' where id = auth.uid()`)).error);
  await as('riya');
  check('a full address saves', !(await q(`update public.profiles set pincode = '201014', address_parts = '{"house":"B-1204","building":"Krishna Vista","area":"Indirapuram","city":"Ghaziabad","state":"Uttar Pradesh","pincode":"201014"}' where id = auth.uid()`)).error);
  await as('vikram');
  check('others cannot see the address or pincode', !(await q(`select pincode from public.people`)).rows.length || false);
  await as('vikram');
  check('others cannot see the email', !Object.keys((await one(`select * from public.people limit 1`)) ?? {}).includes('email'));

  // 009: shop names, owner names and walk-in names hide phone numbers.
  await as('anita');
  await q(`update public.shops set name = 'Anita call 98111 22334', owner_name = 'Anita 9876543210' where owner_id = auth.uid()`);
  const sh = await one(`select name, owner_name from public.shops where owner_id = auth.uid()`);
  check('a phone number in a shop name is hidden', !/98111/.test(sh?.name || '') && !/9876543210/.test(sh?.owner_name || ''), JSON.stringify(sh));
  const mk = await q(`select public.create_manual_order('Mrs K 9811122233', '[{"name":"Cake","price":500,"qty":1}]'::jsonb, public.today_ist() + 2, 'evening', 'pickup', '') as id`);
  const g = mk.rows[0] ? await one(`select guest_name from public.orders where id = $1`, [mk.rows[0].id]) : null;
  check('a phone number in a walk-in customer name is hidden', !!g && !/9811122233/.test(g.guest_name), mk.error || JSON.stringify(g));

  // 009: Indian numbers keep their 10 digits; UAE test numbers keep the 971 code.
  for (const [raw, want] of [['+919876543210', '9876543210'], ['919876543210', '9876543210'], ['+971501234567', '971501234567']]) {
    const got = (await one(`select public.phone_from_auth($1) as p`, [raw]))?.p;
    check(`sign-in number ${raw} is stored as ${want}`, got === want, `got ${got}`);
  }

  // 011: home address, UPI ID, bank and ID photos are private to the maker (and staff).
  await as('anita');
  const anitaShop = (await one(`select public.my_shop() as id`))?.id;
  await as('anita');
  check('maker can save private details', !(await q(`insert into public.shop_private (shop_id, pickup_address, upi_vpa) values ($1, 'B-12, Home Lane', 'anita@okaxis') on conflict (shop_id) do update set pickup_address = excluded.pickup_address, upi_vpa = excluded.upi_vpa`, [anitaShop])).error);
  await as('anita');
  check('maker cannot point ID photos at someone else\'s files', !!(await q(`update public.shop_private set selfie_path = '${U.riya}/x.jpg' where shop_id = $1`, [anitaShop])).error);
  check('shops table no longer holds the address', !!(await q(`select pickup_address from public.shops limit 1`)).error);
  await as('vikram');
  check('another user cannot read a shop\'s private details', (await q(`select * from public.shop_private`)).rows.length === 0);
  check('no contact details without an accepted order', !(await q(`select * from public.order_shop_contacts()`)).rows.some((r: any) => r.shop_id === anitaShop));
  await refused('another user cannot change a shop\'s UPI ID', 'vikram', `update public.shop_private set upi_vpa = 'thief@okaxis' where shop_id = '${anitaShop}' returning shop_id`, `select 1 from public.shop_private where shop_id = '${anitaShop}' and upi_vpa = 'anita@okaxis'`.replace('select 1', 'select true as ok'));
  await as('anon');
  check('signed-out visitors cannot read private details', !!(await q(`select * from public.shop_private`)).error || (await q(`select * from public.shop_private`)).rows.length === 0);
  await as('riya');
  const riyaAccepted = (await one(`select count(*)::int as n from public.orders where buyer_id = auth.uid() and shop_id = $1 and status in ('accepted','making','ready','delivered','completed')`, [anitaShop]))?.n > 0;
  await as('riya');
  const riyaSees = (await q(`select * from public.order_shop_contacts()`)).rows.find((r: any) => r.shop_id === anitaShop);
  check('a buyer gets the pickup address and UPI only after the shop accepts', riyaAccepted ? riyaSees?.upi_vpa === 'anita@okaxis' : !riyaSees, `accepted=${riyaAccepted}`);

  // 012: makers near a PIN code, same state only, closest first.
  await as('staff');
  await q(`update public.shops set pincode = '201014' where id = '${S.anita}'`);
  await q(`update public.shops set pincode = '201010' where id = '${S.rekha}'`);
  await q(`insert into auth.users (id, phone) values ('${id(9)}', '+919800000009')`);
  await q(`insert into public.profiles (id, phone, is_maker) values ('${id(9)}', '9800000009', true) on conflict (id) do nothing`);
  const dq = await q(`insert into public.shops (id, owner_id, name, owner_name, area, category, level, pincode) values ('${id(109)}', '${id(9)}', 'Delhi Bakes', 'Seema', 'Laxmi Nagar', 'cakes', 'verified', '110092') returning id`);
  if (dq.error) console.log('delhi shop', dq.error);
  await q(`update public.shops set pincode = '201306' where id = '${S.pinky}'`);
  const st = await one(`select state from public.shops where id = '${id(109)}'`);
  check('state comes from the PIN code', st?.state === 'Delhi', JSON.stringify(st));
  await as('anita');
  check('a maker cannot claim another state', !!(await q(`update public.shops set state = 'Delhi' where id = '${S.anita}' returning state`)).rows.every((r: any) => r.state === 'Uttar Pradesh'));
  await refused('a bad PIN code is refused', 'anita', `update public.shops set pincode = '12345' where id = '${S.anita}' returning id`, `select true as ok from public.shops where id = '${S.anita}' and pincode = '201014'`);
  await as('anon');
  const near = (await q(`select id, pincode from public.shops_near('201014', 60)`)).rows;
  check('closest shop comes first', near[0]?.id === S.anita, JSON.stringify(near));
  check('same-state shops are listed', near.some((r: any) => r.id === S.rekha) && near.some((r: any) => r.id === S.pinky));
  check('a Delhi shop is not shown to a UP buyer', !near.some((r: any) => r.id === id(109)));
  const delhi = (await q(`select id from public.shops_near('110091', 60)`)).rows;
  check('a Delhi buyer sees the Delhi shop only', delhi.length === 1 && delhi[0].id === id(109), JSON.stringify(delhi));
  check('a bad PIN code finds nothing', (await q(`select id from public.shops_near('abc', 60)`)).rows.length === 0);
  check('at most 200 shops at a time', (await q(`select id from public.shops_near('201014', 100000)`)).rows.length <= 200);

  // ---- 013: privacy and anti-abuse ----
  await as('kabir');
  const seen = (await q(`select id from public.people`)).rows.map((r: any) => r.id);
  check('a buyer does not see other buyers in the people list', !seen.includes(U.riya), JSON.stringify(seen));
  check('a buyer still sees makers and himself', seen.includes(U.anita) && seen.includes(U.kabir), JSON.stringify(seen));
  await as('anita');
  const anitaSees = (await q(`select id from public.people`)).rows.map((r: any) => r.id);
  check('a maker sees the buyer who asked her something', anitaSees.includes(U.riya), JSON.stringify(anitaSees));
  await as('kabir');
  check('a buyer cannot read other buyers\' open requests', (await q(`select id from public.requests where buyer_id <> auth.uid()`)).rows.length === 0);
  await allowed('Kabir posts a request', 'kabir', `insert into public.requests (buyer_id, text, needed_by, category, area) values (auth.uid(), 'Kaju katli 1 kg', ${day(4)}, 'sweets', 'x') returning id`);
  await as('rekha');
  check('a maker can read open requests to price them', (await q(`select id from public.requests where status = 'open'`)).rows.length > 0);
  await as('kabir');
  const feed = (await q(`select * from public.open_requests_feed`)).rows;
  check('buyers see recent open requests without who asked', feed.length > 0 && !('buyer_id' in feed[0]), JSON.stringify(feed[0]));
  await as('anon');
  check('signed-out visitors cannot see who follows whom', (await q(`select * from public.follows`)).rows.length === 0);
  await allowed('signed-out visitors can see follower counts', 'anon', `select * from public.shop_follow_counts`);
  await refused('a maker cannot cold-message a buyer', 'rekha', `insert into public.messages (thread, from_id, text) values ('ask:${S.rekha}:${U.kabir}', auth.uid(), 'Visit my shop!') returning id`);
  await as('kabir');
  const opened = (await q(`do $$ declare s record; begin for s in select gen_random_uuid() as id from generate_series(1, 12) loop insert into public.messages (thread, from_id, text) values ('ask:' || s.id || ':' || auth.uid(), auth.uid(), 'hello'); end loop; end $$`));
  check('opening chats with every shop at once is capped', !!opened.error, 'no error');

  // ---- every view, read as a signed-out visitor and as a stranger (migration 015) ----
  // A view runs as its owner unless security_invoker is on, so row security doesn't protect it.
  // Each owner-run view must be listed here with the reason it is safe; a new one fails until someone looks at it.
  const OWNER_RUN_OK: Record<string, string> = {
    people: 'filters to the people the reader may see, by auth.uid()',
    shop_follow_counts: 'counts only, no follower ids',
    open_requests_feed: 'no buyer id, signed-in only',
  };
  const PRIVATE_COLS = ['phone', 'email', 'address', 'pickup_address', 'upi_vpa', 'bank_name', 'selfie_path', 'lat', 'lng', 'buyer_id', 'order_id', 'from_id', 'user_id'];
  const views = (await one(`select coalesce(json_agg(json_build_object('name', c.relname, 'invoker', coalesce(c.reloptions::text ilike '%security_invoker=true%', false))), '[]') as v
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'v'`)).v as { name: string; invoker: boolean }[];
  check('the view check found the views', views.length >= 3, JSON.stringify(views));
  for (const v of views) {
    if (!v.invoker) check(`view ${v.name} runs as its owner only for a listed reason`, v.name in OWNER_RUN_OK);
    for (const who of ['anon', 'kabir'] as const) {
      await as(who);
      const r = await q(`select * from public.${v.name} limit 50`);
      const leaked = r.rows.length ? PRIVATE_COLS.filter((c) => c in r.rows[0]) : [];
      check(`${who === 'anon' ? 'a signed-out visitor' : 'a stranger'} reading ${v.name} gets no private columns`, leaked.length === 0, leaked.join(', '));
      if (who === 'kabir' && v.name === 'people') check('a stranger sees no phone numbers in people', !r.rows.some((x: any) => 'phone' in x));
    }
  }
  check('the old public_reviews view is gone', !views.some((v) => v.name === 'public_reviews'));

  // ---- published reviews: signed-out visitors get the review, not the order or buyer ids ----
  await one(`update public.reviews set at = now() - interval '8 days' where by = 'buyer' returning id`); // published after 7 days
  await as('anon');
  const pubRev = await q(`select id, to_id, by, stars, tags, comment, reply, at from public.reviews`);
  check('signed-out visitors can read published reviews', !pubRev.error && pubRev.rows.length > 0, pubRev.error || 'no rows');
  await refused('signed-out visitors cannot read a review\'s order id', 'anon', `select order_id from public.reviews`);
  await refused('signed-out visitors cannot read a review\'s buyer id', 'anon', `select from_id from public.reviews`);
  await refused('signed-out visitors cannot select * from reviews', 'anon', `select * from public.reviews`);

  // ---- shop names: no lookalike letters, no invisible characters ----
  await refused('a shop name with a Cyrillic lookalike letter is refused', 'pinky',
    `update public.shops set name = 'Rekh\u0430 Ghar ka Khana' where id = '${S.pinky}' returning name`,
    `select name = 'Pinky Sweets' as ok from public.shops where id = '${S.pinky}'`);
  await refused('a full-width lookalike shop name is refused', 'pinky',
    `update public.shops set name = '\uFF32ohit Cakes' where id = '${S.pinky}' returning name`,
    `select name = 'Pinky Sweets' as ok from public.shops where id = '${S.pinky}'`);
  await allowed('a shop name with an invisible character is saved without it', 'pinky', `update public.shops set name = 'Pinky\u200B Sweets' where id = '${S.pinky}' returning name`);
  check('the invisible character was removed', (await one(`select name from public.shops where id = $1`, [S.pinky]))?.name === 'Pinky Sweets');
  const hindi = 'पिंकी की मिठाई क्\u200Dष';
  await allowed('a Hindi shop name (with a joiner) still works', 'pinky', `update public.shops set name = '${hindi}' where id = '${S.pinky}' returning name`);
  check('the Hindi name is kept as typed', (await one(`select name from public.shops where id = $1`, [S.pinky]))?.name === hindi);
  await allowed('Hindi and English mixed still works', 'pinky', `update public.shops set name = 'Pinky मिठाई' where id = '${S.pinky}' returning name`);

  // ---- anon (not signed in) ----
  await refused('signed-out visitors cannot read requests', 'anon', `select * from public.requests`);
  await refused('signed-out visitors cannot write', 'anon', `insert into public.requests (buyer_id, text, needed_by, category, area) values ('${U.riya}', 'cake please', ${day(3)}, 'cakes', 'x') returning id`);
  await allowed('signed-out visitors can browse shops', 'anon', `select id from public.shops limit 1`);

  console.log(fails ? `${fails} of ${total} failed` : `all ${total} passed`);
  process.exitCode = fails ? 1 : 0;
}
main();
