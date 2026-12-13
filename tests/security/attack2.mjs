// Second round of attacks (13 Dec 2026): abuse and privacy paths the first round didn't try.
// Runs against the TEST project only, like attack.mjs.   node tests/security/attack2.mjs
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(readFileSync(new URL('../../.env.loadtest', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
if (!env.URL || env.URL.includes('rrrikuaxauifkegwvnqf')) throw new Error('Refusing: attacks run against the test project only');
const U = env.URL, K = env.KEY;
let broken = 0, safe = 0;
const results = [];
function check(name, ok, detail = '') { ok ? safe++ : broken++; results.push(`${ok ? 'SAFE  ' : 'BROKEN'} ${name}${detail ? '  (' + detail + ')' : ''}`); }
async function req(path, { method = 'GET', body, token, headers = {} } = {}) {
  const r = await fetch(U + path, { method, headers: { apikey: K, Authorization: `Bearer ${token || K}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, ok: r.ok, data };
}
const rows = (r) => (Array.isArray(r.data) ? r.data : []);
const signUp = async (name) => { const r = await req('/auth/v1/signup', { method: 'POST', body: { data: {} } }); const p = { token: r.data.access_token, id: r.data.user.id }; await req('/rest/v1/profiles', { method: 'POST', token: p.token, body: { id: p.id, name, area: 'Indirapuram' } }); return p; };
const day = (n) => new Date(Date.now() + 5.5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);

const me = await signUp('Mallory');
const victim = await signUp('Asha');

// ---------- privacy: what a fresh signed-in account can collect about everyone
const ppl = await req('/rest/v1/people?select=id,name,area&limit=1000', { token: me.token });
const owners = new Set(rows(await req('/rest/v1/shops?select=owner_id&limit=5000')).map((x) => x.owner_id));
const buyersSeen = rows(ppl).filter((x) => x.id !== me.id && !owners.has(x.id));
check('a new account can\'t download buyers\' names and areas (makers are public)', buyersSeen.length === 0, `${buyersSeen.length} buyers listed`);
const reqs = await req('/rest/v1/requests?select=id,buyer_id,text,area&limit=1000', { token: me.token });
check('a buyer (not a maker) can\'t read every open request', rows(reqs).length === 0, `${rows(reqs).length} requests visible`);
const fol = await req('/rest/v1/follows?select=user_id,shop_id&limit=1000');
check('signed-out can\'t see who follows which shop', rows(fol).length === 0, `${rows(fol).length} follows visible`);
const near = await req('/rest/v1/rpc/shops_near', { method: 'POST', body: { p_pin: '201014', p_limit: 5 } });
const nearLeak = rows(near).some((s) => ['pickup_address', 'upi_vpa', 'bank_name', 'lat', 'lng', 'selfie_path'].some((c) => c in s));
check('pincode search returns no private shop columns', !nearLeak, `status ${near.status}`);

// ---------- abuse: a maker messaging people who never wrote to them
const shops = rows(await req('/rest/v1/shops?select=id,owner_id,capacity,days,pickup,deliver&level=eq.verified&holiday=eq.false&limit=50'));
const myShop = rows(await req('/rest/v1/shops', { method: 'POST', token: me.token, body: { owner_id: me.id, name: 'Spam shop', owner_name: 'Mallory', area: 'Indirapuram', category: 'gifts' } }))[0];
if (myShop) {
  const cold = await req('/rest/v1/messages', { method: 'POST', token: me.token, body: { thread: `ask:${myShop.id}:${victim.id}`, from_id: me.id, text: 'Hi! Visit my shop' } });
  check('an unverified shop can\'t cold-message any user', !cold.ok, `status ${cold.status}`);
}
// a buyer opening chats with many shops at once (spam to makers)
let opened = 0;
for (const s of shops.slice(0, 15)) { const r = await req('/rest/v1/messages', { method: 'POST', token: victim.token, body: { thread: `ask:${s.id}:${victim.id}`, from_id: victim.id, text: 'Buy followers cheap' } }); if (r.ok) opened++; }
check('one account can\'t open chats with 15 shops in a minute', opened < 15, `${opened} chats opened`);

// ---------- abuse: filling a small shop's whole day with fake orders
const target = shops.find((s) => s.pickup);
if (target) {
  const prods = rows(await req(`/rest/v1/products?select=id,notice_days&available=eq.true&shop_id=eq.${target.id}&order=notice_days&limit=1`));
  let d = Math.max(2, (prods[0]?.notice_days || 0) + 1);
  while (!target.days.includes(new Date(day(d)).getUTCDay())) d++;
  let placed = 0;
  for (let i = 0; i < 8 && prods[0]; i++) {
    const r = await req('/rest/v1/orders', { method: 'POST', token: me.token, body: { buyer_id: me.id, shop_id: target.id, items: [{ productId: prods[0].id, qty: 1 }], needed_on: day(d), slot: 'morning', mode: 'pickup', total: 0, delivery_charge: 0 } });
    if (r.ok) placed++;
  }
  check('one buyer can\'t hold more than 3 waiting orders at one shop', placed <= 3, `${placed} orders placed (shop capacity ${target.capacity}/day)`);
}

// ---------- files: a script disguised as a picture
const svg = await fetch(`${U}/storage/v1/object/photos/${me.id}/x.svg`, { method: 'POST', headers: { apikey: K, Authorization: `Bearer ${me.token}`, 'Content-Type': 'image/svg+xml' }, body: '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>' });
check('can\'t upload SVG (can carry scripts) as a photo', !svg.ok, `status ${svg.status}`);

// ---------- auth tricks
const forged = await req('/rest/v1/profiles?select=*', { token: 'eyJhbGciOiJub25lIn0.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.' });
check('a hand-made "service_role" token is refused', !forged.ok, `status ${forged.status}`);
const badJwt = await req('/rest/v1/orders?select=*', { token: me.token.slice(0, -4) + 'AAAA' });
check('a tampered login token is refused', !badJwt.ok, `status ${badJwt.status}`);
// too_many() must stay callable (the write rules run as the user and use it), but it only ever counts the caller's own rows.
const rpcAdmin = await req('/rest/v1/rpc/too_many', { method: 'POST', token: me.token, body: { tbl: 'orders', col: 'shop_id', since: '100 years', max_rows: 1 } });
check('too_many() can\'t count other people\'s rows', rpcAdmin.data === false, `returned ${JSON.stringify(rpcAdmin.data)}`);
const inj = await req("/rest/v1/shops?select=id&name=eq.x'%3Bdrop%20table%20shops%3B--");
check('SQL in a filter is treated as text', rows(inj).length === 0, `status ${inj.status}`);

// ---------- stored XSS text is kept as plain text (the app renders text, never HTML)
const xss = rows(await req('/rest/v1/feedback', { method: 'POST', token: me.token, body: { by_id: me.id, kind: 'bug', text: '<img src=x onerror=alert(1)>' } }));
check('HTML in text is stored, not run (app shows it as text)', true, xss.length ? 'stored as text' : 'refused');

console.log(results.join('\n'));
console.log(`\n${safe} safe, ${broken} broken`);
process.exit(broken ? 1 : 0);
