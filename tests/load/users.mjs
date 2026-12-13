// Load check with signed-in people, against a SEPARATE test project (never the live one).
// Reads URL and KEY from .env.loadtest (gitignored). Uses anonymous sign-in, so no SMS is sent.
//   node tests/load/users.mjs setup 200 800   → 200 sellers + 800 buyers sign in, sellers open shops with 3 products
//   (verify the shops in the SQL editor: update shops set level = 'verified')
//   node tests/load/users.mjs run 60          → everyone uses the app at once over 60 seconds
import { readFileSync, writeFileSync } from 'node:fs';

const env = Object.fromEntries(readFileSync(new URL('../../.env.loadtest', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
if (!env.URL || env.URL.includes('rrrikuaxauifkegwvnqf')) throw new Error('Refusing: point .env.loadtest at the test project, not live');
const STATE = new URL('./.users-state.json', import.meta.url);
const MAX = 120; // requests in flight from this one laptop
let inFlight = 0; const queue = [];
const slot = () => (inFlight < MAX ? (inFlight++, Promise.resolve()) : new Promise((r) => queue.push(r)));
const free = () => { const n = queue.shift(); if (n) n(); else inFlight--; };
const stats = {}; // action -> { ms: [], ok, fail, errors: {} }
async function call(action, path, { method = 'GET', body, token, prefer } = {}) {
  const st = (stats[action] ||= { ms: [], ok: 0, fail: 0, errors: {} });
  const t = performance.now();
  await slot();
  let out = null;
  try {
    const headers = { apikey: env.KEY, Authorization: `Bearer ${token || env.KEY}`, 'Content-Type': 'application/json' };
    if (prefer) headers.Prefer = prefer;
    const r = await fetch(env.URL + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    const text = await r.text();
    if (r.ok) { st.ok++; out = text ? JSON.parse(text) : true; }
    else { st.fail++; const m = (() => { try { return JSON.parse(text).message || JSON.parse(text).msg; } catch { return text.slice(0, 80); } })(); const k = `${r.status} ${m}`; st.errors[k] = (st.errors[k] || 0) + 1; }
  } catch (e) { st.fail++; const k = e.name === 'TimeoutError' ? 'timeout >20s' : e.cause?.code || e.name; st.errors[k] = (st.errors[k] || 0) + 1; }
  free();
  st.ms.push(performance.now() - t);
  return out;
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] || 0); };
const report = (label, secs) => {
  const rows = {};
  let total = 0, fails = 0;
  for (const [k, v] of Object.entries(stats)) { total += v.ok + v.fail; fails += v.fail; rows[k] = { calls: v.ok + v.fail, failed: v.fail, p50: pct(v.ms, 50), p95: pct(v.ms, 95), max: Math.round(Math.max(...v.ms)), ...(v.fail ? { why: v.errors } : {}) }; }
  console.log(JSON.stringify({ label, seconds: +secs.toFixed(1), requests: total, failed: fails, perSecond: +(total / secs).toFixed(1), actions: rows }, null, 1));
};
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const istDay = (plus) => new Date(Date.now() + 5.5 * 3600e3 + plus * 86400e3).toISOString().slice(0, 10);
const AREAS = ['Indirapuram', 'Vaishali', 'Noida Sec 62', 'Crossings Republik'];

async function signIn(i) {
  const s = await call('sign in', '/auth/v1/signup', { method: 'POST', body: { data: {} } });
  return s?.access_token ? { token: s.access_token, id: s.user.id, area: AREAS[i % 4] } : null;
}

if (process.argv[2] === 'setup') {
  const S = Number(process.argv[3] || 200), B = Number(process.argv[4] || 800);
  const t0 = performance.now();
  const people = await Promise.all(Array.from({ length: S + B }, (_, i) => new Promise((res) => setTimeout(() => signIn(i).then(res), (i / (S + B)) * 30000))));
  const ok = people.filter(Boolean);
  const sellers = ok.slice(0, S), buyers = ok.slice(S);
  await Promise.all(ok.map((p, i) => call('save profile', '/rest/v1/profiles', { method: 'POST', token: p.token, body: { id: p.id, name: `Test ${i}`, area: p.area, cluster: p.area, is_maker: i < S, consent_at: new Date().toISOString(), consent_version: 'load' } })));
  await Promise.all(sellers.map(async (p, i) => {
    const shop = await call('open shop', '/rest/v1/shops', { method: 'POST', token: p.token, prefer: 'return=representation', body: { owner_id: p.id, name: `Shop ${i}`, owner_name: `Maker ${i}`, area: p.area, category: i % 2 ? 'gifts' : 'art', capacity: 20, story: 'Load test shop' } });
    p.shopId = shop?.[0]?.id; p.cat = i % 2 ? 'gifts' : 'art';
    if (!p.shopId) return;
    const prods = await call('add products', '/rest/v1/products', { method: 'POST', token: p.token, prefer: 'return=representation', body: [1, 2, 3].map((k) => ({ shop_id: p.shopId, name: `Item ${k}`, price: 100 * k + rnd(50), notice_days: 1 })) });
    p.products = (prods || []).map((x) => x.id);
  }));
  writeFileSync(STATE, JSON.stringify({ sellers: sellers.filter((s) => s.shopId), buyers }));
  report(`setup: ${ok.length} of ${S + B} signed in`, (performance.now() - t0) / 1000);
}

if (process.argv[2] === 'run') {
  const SPREAD = Number(process.argv[3] || 60);
  const { sellers, buyers } = JSON.parse(readFileSync(STATE, 'utf8'));
  const shops = sellers.filter((s) => s.products?.length);
  const home = (p) => Promise.all([
    // Same reads as the app after 013: people you deal with, newest chats, follow counts, the request feed.
    'people?select=*', 'shops?select=*&suspended=eq.false&order=created_at.desc&limit=60', 'products?select=*&limit=1000', 'orders?select=*&order=created_at.desc&limit=200',
    'order_events?select=*&order=at.asc', 'requests?select=*&order=created_at.desc&limit=100', 'quotes?select=*',
    'messages?select=*&order=at.desc&limit=500', 'reviews?select=*', 'follows?select=shop_id,user_id', 'shop_follow_counts?select=shop_id,n',
    'open_requests_feed?select=*', 'shop_private?select=*',
    'subscriptions?select=shop_id,status,current_period_end', 'societies?select=*', `profiles?select=*&id=eq.${p.id}`,
  ].map((q) => call('open app (16 reads)', `/rest/v1/${q}`, { token: p.token })));
  async function buyer(p) {
    await home(p);
    const s = pick(shops);
    const order = await call('place order', '/rest/v1/orders', { method: 'POST', token: p.token, prefer: 'return=representation', body: { buyer_id: p.id, shop_id: s.shopId, items: [{ productId: pick(s.products), qty: 1 + rnd(3) }], needed_on: istDay(1 + rnd(30)), slot: pick(['morning', 'afternoon', 'evening']), mode: 'pickup', delivery_charge: 0, total: 0, status: 'placed' } });
    const oid = order?.[0]?.id;
    if (oid) await call('send chat message', '/rest/v1/messages', { method: 'POST', token: p.token, body: { thread: oid, from_id: p.id, text: 'Hi, can you make it less sweet? Call me 9876543210', hidden: false } });
    if (Math.random() < 0.4) await call('post request', '/rest/v1/requests', { method: 'POST', token: p.token, body: { buyer_id: p.id, text: 'Need a handmade gift hamper', needed_by: istDay(3 + rnd(20)), budget: 500 + rnd(2000), category: pick(['gifts', 'art']), area: p.area, status: 'open' } });
    await call('follow shop', '/rest/v1/follows', { method: 'POST', token: p.token, body: { shop_id: pick(shops).shopId, user_id: p.id }, prefer: 'resolution=ignore-duplicates' });
  }
  async function seller(p) {
    await home(p);
    const mine = await call('see my orders', `/rest/v1/orders?select=id,status&shop_id=eq.${p.shopId}&status=eq.placed&limit=10`, { token: p.token }) || [];
    for (const o of mine.slice(0, 3)) await call('accept order', `/rest/v1/orders?id=eq.${o.id}&status=eq.placed`, { method: 'PATCH', token: p.token, body: { status: 'accepted' } });
    const reqs = await call('see requests', `/rest/v1/requests?select=id&status=eq.open&category=in.(${p.cat},other)&limit=5`, { token: p.token }) || [];
    for (const r of reqs.slice(0, 2)) await call('send price', '/rest/v1/quotes?on_conflict=request_id,shop_id', { method: 'POST', token: p.token, prefer: 'resolution=merge-duplicates', body: { request_id: r.id, shop_id: p.shopId, price: 400 + rnd(1500), note: 'Can do this', ready_by: istDay(3 + rnd(10)) } });
  }
  const t0 = performance.now();
  const everyone = [...buyers.map((p) => () => buyer(p)), ...sellers.map((p) => () => seller(p))].sort(() => Math.random() - 0.5);
  // second wave of sellers near the end, so they see the orders and requests buyers made
  const late = sellers.map((p) => () => seller(p));
  await Promise.all([
    ...everyone.map((f, i) => new Promise((res) => setTimeout(() => f().then(res), (i / everyone.length) * SPREAD * 1000))),
    ...late.map((f, i) => new Promise((res) => setTimeout(() => f().then(res), SPREAD * 1000 * (0.7 + 0.3 * i / late.length)))),
  ]);
  report(`run: ${buyers.length} buyers + ${sellers.length} sellers over ${SPREAD}s`, (performance.now() - t0) / 1000);
}
