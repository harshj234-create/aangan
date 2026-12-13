/**
 * Retention job and marketing consent (migration 016) against the real schema in PGlite.
 * Run: npx tsx tests/db/retention.db.ts
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', '..', 'supabase');
const db = new PGlite();
const stubs = readFileSync(join(__dirname, 'fake-users.db.ts'), 'utf8').match(/const SUPABASE_STUBS = `([\s\S]*?)`;/)![1];
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let fails = 0, total = 0;
const check = (name: string, ok: boolean, detail = '') => { total++; if (!ok) { fails++; console.log('FAIL', name, detail); } };
const one = async (sql: string, p: unknown[] = []) => (await db.query<any>(sql, p)).rows[0];

async function main() {
  await db.exec(stubs);
  const files = ['schema.sql', ...readdirSync(join(root, 'migrations')).filter((f) => f.endsWith('.sql')).sort().map((f) => 'migrations/' + f)];
  for (const f of files) await db.exec(readFileSync(join(root, f), 'utf8').replace(/create extension[^;]*;/gi, ''));

  const [buyer, maker, shop] = [id(1), id(2), id(10)];
  for (const u of [buyer, maker]) {
    await db.query(`insert into auth.users (id, phone) values ($1, '9800000000')`, [u]);
    await db.query(`insert into public.profiles (id, name, area, phone, is_maker) values ($1, 'x', 'Meerut', '9800000000', $2)`, [u, u === maker]);
  }
  await db.query(`insert into public.shops (id, owner_id, name, owner_name, area, category, level) values ($1, $2, 'S', 'S', 'Meerut', 'cakes', 'verified')`, [shop, maker]);

  // ---- marketing consent ----
  check('offers are off for a new person', (await one(`select marketing_opt_in, marketing_opt_in_at from public.profiles where id = $1`, [buyer])).marketing_opt_in === false);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [buyer]);
  await db.exec('set role authenticated');
  await db.query(`update public.profiles set marketing_opt_in = true, marketing_opt_in_at = '2000-01-01' where id = $1`, [buyer]);
  await db.exec('reset role');
  const on = await one(`select marketing_opt_in, marketing_opt_in_at from public.profiles where id = $1`, [buyer]);
  check('a person can turn offers on', on.marketing_opt_in === true);
  check('the time of the yes is stamped by the server, not the app', new Date(on.marketing_opt_in_at).getFullYear() > 2020, String(on.marketing_opt_in_at));
  await db.query(`update public.profiles set name = 'y' where id = $1`, [buyer]);
  check('other edits keep the consent time', String((await one(`select marketing_opt_in_at t from public.profiles where id = $1`, [buyer])).t) === String(on.marketing_opt_in_at));

  // ---- retention ----
  const order = (status: string, ago: string, addr = 'H 12, Saraswati Lok') =>
    one(`insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, address, note, total, status, created_at, completed_at)
         values ($1, $2, '[]', current_date, 'evening', 'delivery', $3, 'ring twice', 100, $4, now() - $5::interval, now() - $5::interval)
         returning id`, [buyer, shop, addr, status, ago]);
  const oldDone = await order('completed', '100 days');
  const newDone = await order('completed', '10 days');
  const oldOpen = await order('making', '100 days');
  await db.query(`insert into public.messages (thread, from_id, text, at) values ('t', $1, 'old', now() - interval '400 days'), ('t', $1, 'new', now())`, [buyer]);
  const req = (status: string, ago: string) => one(`insert into public.requests (buyer_id, text, needed_by, category, area, status, created_at)
      values ($1, 'r', (now() - $2::interval)::date, 'cakes', 'Meerut', $3, now() - $2::interval) returning id`, [buyer, ago, status]);
  const deadReq = await req('closed', '200 days');
  const usedReq = await req('accepted', '200 days');
  await db.query(`update public.orders set request_id = $1 where id = $2`, [usedReq.id, newDone.id]);
  const freshReq = await req('closed', '20 days');

  check('people cannot run the purge themselves', await (async () => {
    await db.exec('set role authenticated');
    try { await db.query('select public.purge_old_data()'); return false; } catch { return true; } finally { await db.exec('reset role'); }
  })());

  const out = await one(`select public.purge_old_data() r`);
  const o = async (oid: string) => one(`select address, note, total from public.orders where id = $1`, [oid]);
  check('old finished order loses its address and note', (await o(oldDone.id)).address === null && (await o(oldDone.id)).note === null, JSON.stringify(out.r));
  check('old finished order is kept for tax', (await o(oldDone.id)).total === 100);
  check('recent order keeps its address', (await o(newDone.id)).address !== null);
  check('an order still being made keeps its address', (await o(oldOpen.id)).address !== null);
  const msgs = (await db.query<any>(`select text from public.messages`)).rows.map((r) => r.text);
  check('chats older than a year go, new ones stay', msgs.join() === 'new', msgs.join());
  const reqs = (await db.query<any>(`select id from public.requests`)).rows.map((r) => r.id);
  check('dead old request is removed', !reqs.includes(deadReq.id));
  check('request that became an order stays', reqs.includes(usedReq.id));
  check('recent request stays', reqs.includes(freshReq.id));

  console.log(fails ? `${fails} of ${total} failed` : `all ${total} passed`);
  if (fails) process.exitCode = 1;
}
main();
