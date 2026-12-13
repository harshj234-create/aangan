// Third round (13 Dec 2026), from the "20 ways a stranger hacks your vibecoded app" check:
// views that skip row security, review ids shown to signed-out visitors, and lookalike shop names.
// Runs against the TEST project only, like attack.mjs.   node tests/security/attack3.mjs
import { readFileSync, readdirSync } from 'node:fs';

const env = Object.fromEntries(readFileSync(new URL('../../.env.loadtest', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
if (!env.URL || env.URL.includes('rrrikuaxauifkegwvnqf')) throw new Error('Refusing: attacks run against the test project only');
const U = env.URL, K = env.KEY;
let broken = 0, safe = 0;
const results = [];
function check(name, ok, detail = '') { ok ? safe++ : broken++; results.push(`${ok ? 'SAFE  ' : 'BROKEN'} ${name}${detail ? '  (' + detail + ')' : ''}`); }
async function req(path, { method = 'GET', body, token } = {}) {
  const r = await fetch(U + path, { method, headers: { apikey: K, Authorization: `Bearer ${token || K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, ok: r.ok, data };
}
const rows = (r) => (Array.isArray(r.data) ? r.data : []);
const signUp = async (name) => { const r = await req('/auth/v1/signup', { method: 'POST', body: { data: {} } }); const p = { token: r.data.access_token, id: r.data.user.id }; await req('/rest/v1/profiles', { method: 'POST', token: p.token, body: { id: p.id, name, area: 'Indirapuram' } }); return p; };

// Every table and view the database files create, so a new one is attacked without anyone adding it here.
const dir = new URL('../../supabase/', import.meta.url);
const sql = [readFileSync(new URL('schema.sql', dir), 'utf8'), ...readdirSync(new URL('migrations/', dir)).filter((f) => f.endsWith('.sql')).sort().map((f) => readFileSync(new URL('migrations/' + f, dir), 'utf8'))].join('\n');
const dropped = new Set([...sql.matchAll(/drop (?:view|table) if exists public\.(\w+)/gi)].map((m) => m[1]));
const relations = [...new Set([...sql.matchAll(/create (?:or replace )?(?:table|view) (?:if not exists )?public\.(\w+)/gi)].map((m) => m[1]))].filter((n) => !dropped.has(n));

const PRIVATE = ['phone', 'email', 'address', 'pickup_address', 'upi_vpa', 'bank_name', 'bank_account', 'ifsc', 'selfie_path', 'lat', 'lng', 'buyer_id', 'order_id', 'from_id', 'user_id'];
const me = await signUp('Mallory');
const mine = (row) => ['id', 'buyer_id', 'user_id', 'from_id', 'owner_id', 'by_id'].some((c) => row[c] === me.id);

// ---------- 1. every table and view, read signed out and as a brand-new stranger
for (const name of relations) {
  for (const [who, token] of [['signed-out', undefined], ['stranger', me.token]]) {
    const r = await req(`/rest/v1/${name}?select=*&limit=50`, { token });
    const leaks = rows(r).filter((x) => !mine(x)).flatMap((x) => PRIVATE.filter((c) => c in x && x[c] != null));
    check(`${who} reading ${name} gets no private columns`, leaks.length === 0, [...new Set(leaks)].join(', '));
  }
}
check('the old public_reviews view is gone', (await req('/rest/v1/public_reviews?select=*&limit=1')).status === 404);

// ---------- 2. published reviews: the review, not who wrote it or which order
const pub = await req('/rest/v1/reviews?select=id,to_id,stars,tags,comment,reply,at&by=eq.buyer&limit=5');
check('signed-out visitors can still read published reviews', pub.ok, `status ${pub.status}`);
for (const col of ['order_id', 'from_id', '*']) {
  const r = await req(`/rest/v1/reviews?select=${col}&limit=5`);
  check(`signed-out visitors can't read reviews.${col}`, !r.ok, `status ${r.status}`);
}
const byOrder = await req('/rest/v1/reviews?select=id&order_id=not.is.null&limit=5');
check('signed-out visitors can\'t filter reviews by order to fish for them', !byOrder.ok, `status ${byOrder.status}`);

// ---------- 3. lookalike shop names
const fake = await req('/rest/v1/shops', { method: 'POST', token: me.token, body: { owner_id: me.id, name: 'Shаrma Sweets', owner_name: 'Mallory', area: 'Indirapuram', category: 'sweets' } });
check('a shop name with a Cyrillic lookalike letter is refused', !fake.ok, `status ${fake.status}`);
const wide = await req('/rest/v1/shops', { method: 'POST', token: me.token, body: { owner_id: me.id, name: 'Ｓharma Sweets', owner_name: 'Mallory', area: 'Indirapuram', category: 'sweets' } });
check('a full-width lookalike shop name is refused', !wide.ok, `status ${wide.status}`);
const hidden = await req('/rest/v1/shops', { method: 'POST', token: me.token, body: { owner_id: me.id, name: 'Sharma​ Sweets‮', owner_name: 'Mallory', area: 'Indirapuram', category: 'sweets' } });
check('invisible characters are taken out of a shop name', rows(hidden)[0]?.name === 'Sharma Sweets', JSON.stringify(rows(hidden)[0]?.name ?? hidden.data));
if (rows(hidden)[0]) {
  const hindi = 'शर्मा मिठाई क्‍ष Sweets';
  const h = await req(`/rest/v1/shops?id=eq.${rows(hidden)[0].id}`, { method: 'PATCH', token: me.token, body: { name: hindi } });
  check('a Hindi + English shop name (with a joiner) still saves as typed', rows(h)[0]?.name === hindi, JSON.stringify(rows(h)[0]?.name ?? h.data));
}

console.log(results.join('\n'));
console.log(`\n${safe} safe, ${broken} broken (${relations.length} tables and views attacked)`);
process.exitCode = broken ? 1 : 0;
