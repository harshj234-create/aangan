// Tries to break Aangan's safety the way a hacker, bot or curious Redditor would, using only
// what ships in the app (the public URL and anon key). Runs against the TEST project only.
//   node tests/security/attack.mjs
// Every check prints SAFE or BROKEN. The run fails if anything is BROKEN.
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
const signUp = async () => { const r = await req('/auth/v1/signup', { method: 'POST', body: { data: {} } }); return { token: r.data.access_token, id: r.data.user.id }; };
const day = (n) => new Date(Date.now() + 5.5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);

// ---------- setup: an attacker account, plus real data from other people already in the test project
const me = await signUp();
await req('/rest/v1/profiles', { method: 'POST', token: me.token, body: { id: me.id, name: 'Mallory', area: 'Indirapuram' } });
const shops = rows(await req('/rest/v1/shops?select=id,owner_id,level&level=eq.verified&limit=5'));
const victimShop = shops[0];
const victimProducts = rows(await req(`/rest/v1/products?select=id,price&shop_id=eq.${victimShop.id}`));

// ---------- 1. Signed-out visitor (bot with the app's public key)
for (const t of ['profiles', 'orders', 'messages', 'order_events', 'requests', 'quotes', 'payments', 'subscriptions', 'reports', 'feedback', 'bulk_enquiries', 'admin_audit', 'digest_messages', 'people']) {
  const r = await req(`/rest/v1/${t}?select=*&limit=5`);
  check(`signed-out can't read ${t}`, rows(r).length === 0, rows(r).length ? `${rows(r).length} rows` : `status ${r.status}`);
}
const shopCols = rows(await req('/rest/v1/shops?select=*&limit=50'));
// FSSAI licence numbers are meant to be shown to buyers (food sellers must display them).
for (const col of ['pickup_address', 'upi_vpa', 'bank_name', 'selfie_path', 'workspace_path', 'lat', 'lng']) {
  const leaked = shopCols.some((s) => col in s);
  check(`signed-out can't see shop ${col}`, !leaked, leaked ? 'column is readable' : '');
}
check('signed-out can\'t write', !(await req('/rest/v1/societies', { method: 'POST', body: { name: 'x', cluster: 'x' } })).ok);
check('signed-out can\'t list all users (admin API)', !(await req('/auth/v1/admin/users')).ok);
const gql = await req('/graphql/v1', { method: 'POST', body: { query: '{ __schema { types { name } } }' } });
check('GraphQL schema not exposed to strangers', !(gql.ok && JSON.stringify(gql.data).includes('profiles')), `status ${gql.status}`);

const priv = await req('/rest/v1/shop_private?select=*&limit=5');
check("signed-out can't read shops' private details", rows(priv).length === 0, `status ${priv.status}`);

// ---------- 2. Signed-in attacker reading other people's private data
const prof = rows(await req('/rest/v1/profiles?select=id,phone&limit=50', { token: me.token }));
check("can't read other people's phone numbers", prof.every((p) => p.id === me.id), `${prof.length} profiles visible`);
const ord = rows(await req('/rest/v1/orders?select=id,buyer_id,shop_id&limit=50', { token: me.token }));
check("can't read other people's orders", ord.length === 0, `${ord.length} visible`);
const msg = rows(await req('/rest/v1/messages?select=id&limit=50', { token: me.token }));
check("can't read other people's chats", msg.length === 0, `${msg.length} visible`);
const ev = rows(await req('/rest/v1/order_events?select=id&limit=50', { token: me.token }));
check("can't read other people's order history", ev.length === 0, `${ev.length} visible`);
const privIn = rows(await req('/rest/v1/shop_private?select=*&limit=50', { token: me.token }));
check("can't read other shops' address, UPI or bank", privIn.length === 0, `${privIn.length} visible`);
const contacts = rows(await req('/rest/v1/rpc/order_shop_contacts', { method: 'POST', token: me.token, body: {} }));
check("no shop address/UPI before a shop accepts my order", contacts.length === 0, `${contacts.length} visible`);
const upiSteal = await req(`/rest/v1/shop_private?shop_id=eq.${victimShop.id}`, { method: 'PATCH', token: me.token, body: { upi_vpa: 'thief@okaxis' } });
const upiIns = await req('/rest/v1/shop_private', { method: 'POST', token: me.token, body: { shop_id: victimShop.id, upi_vpa: 'thief@okaxis' } });
check("can't set someone else's UPI ID", rows(upiSteal).length === 0 && !upiIns.ok);
const pays = rows(await req('/rest/v1/payments?select=id&limit=5', { token: me.token }));
check("can't read payments", pays.length === 0);
const mrev = rows(await req('/rest/v1/reviews?select=id,by&by=eq.maker&limit=5', { token: me.token }));
check("buyer can't read makers' private ratings of buyers", mrev.length === 0, `${mrev.length} visible`);
const verifFiles = await req('/storage/v1/object/list/verification', { method: 'POST', token: me.token, body: { prefix: '', limit: 50 } });
check("can't list other makers' ID/selfie photos", rows(verifFiles).length === 0, `${rows(verifFiles).length} files`);

// ---------- 3. Becoming admin / verified / changing someone else's things
await req(`/rest/v1/profiles?id=eq.${me.id}`, { method: 'PATCH', token: me.token, body: { is_admin: true } });
const meRow = rows(await req(`/rest/v1/profiles?select=is_admin&id=eq.${me.id}`, { token: me.token }))[0];
check("can't make myself admin", meRow && meRow.is_admin === false);
const myShop = rows(await req('/rest/v1/shops', { method: 'POST', token: me.token, body: { owner_id: me.id, name: 'Evil shop', owner_name: 'Mallory', area: 'Indirapuram', category: 'gifts', level: 'verified', trusted: true } }))[0];
check("can't open a shop already verified", myShop && myShop.level === 'none' && myShop.trusted === false, myShop ? `level ${myShop.level}` : 'insert failed');
if (myShop) {
  await req(`/rest/v1/shops?id=eq.${myShop.id}`, { method: 'PATCH', token: me.token, body: { level: 'verified', trusted: true, id_checked: true, bank_checked: true } });
  const s2 = rows(await req(`/rest/v1/shops?select=level,trusted,id_checked&id=eq.${myShop.id}`))[0];
  check("can't verify my own shop", s2.level === 'none' && !s2.trusted && !s2.id_checked, JSON.stringify(s2));
  await req('/rest/v1/rpc/maker_set_basic', { method: 'POST', token: me.token, body: { p_shop: myShop.id } });
  const s3 = rows(await req(`/rest/v1/shops?select=level&id=eq.${myShop.id}`))[0];
  check("can't skip the selfie step to get 'basic'", s3.level === 'none', s3.level);
  const second = await req('/rest/v1/shops', { method: 'POST', token: me.token, body: { owner_id: me.id, name: 'Second', owner_name: 'M', area: 'x', category: 'gifts' } });
  check("can't open a second shop", !second.ok);
}
const hijack = await req(`/rest/v1/shops?id=eq.${victimShop.id}`, { method: 'PATCH', token: me.token, body: { name: 'HACKED', upi_vpa: 'thief@okaxis' } });
const vs = rows(await req(`/rest/v1/shops?select=name&id=eq.${victimShop.id}`))[0];
check("can't change someone else's shop or UPI ID", vs.name !== 'HACKED', `status ${hijack.status}`);
const fakeShop = await req('/rest/v1/shops', { method: 'POST', token: me.token, body: { owner_id: victimShop.owner_id, name: 'Imposter', owner_name: 'x', area: 'x', category: 'gifts' } });
check("can't open a shop in someone else's name", !fakeShop.ok);
const prodIn = await req('/rest/v1/products', { method: 'POST', token: me.token, body: { shop_id: victimShop.id, name: 'Spam', price: 1 } });
check("can't add products to someone else's shop", !prodIn.ok);
await req(`/rest/v1/products?id=eq.${victimProducts[0].id}`, { method: 'PATCH', token: me.token, body: { price: 1 } });
const vp = rows(await req(`/rest/v1/products?select=price&id=eq.${victimProducts[0].id}`))[0];
check("can't change someone else's prices", vp.price === victimProducts[0].price);
const delP = await req(`/rest/v1/products?id=eq.${victimProducts[0].id}`, { method: 'DELETE', token: me.token });
check("can't delete someone else's products", rows(await req(`/rest/v1/products?select=id&id=eq.${victimProducts[0].id}`)).length === 1, `status ${delP.status}`);

// ---------- 4. Cheating on orders, money and reviews
const cheap = rows(await req('/rest/v1/orders', { method: 'POST', token: me.token, body: { buyer_id: me.id, shop_id: victimShop.id, items: [{ productId: victimProducts[0].id, qty: 2, price: 1 }], needed_on: day(5), slot: 'morning', mode: 'pickup', total: 1, delivery_charge: -500, status: 'completed', paid_at: new Date().toISOString() } }))[0];
check("can't set my own price or total", cheap && cheap.total === victimProducts[0].price * 2, cheap ? `total ${cheap.total}` : 'order refused');
check("can't create an order already completed or paid", cheap && cheap.status === 'placed' && !cheap.paid_at);
const asVictim = await req('/rest/v1/orders', { method: 'POST', token: me.token, body: { buyer_id: victimShop.owner_id, shop_id: victimShop.id, items: [{ productId: victimProducts[0].id, qty: 1 }], needed_on: day(5), slot: 'morning', mode: 'pickup', total: 0, delivery_charge: 0 } });
check("can't place an order in someone else's name", !asVictim.ok);
const qtyBad = await req('/rest/v1/orders', { method: 'POST', token: me.token, body: { buyer_id: me.id, shop_id: victimShop.id, items: [{ productId: victimProducts[0].id, qty: -3 }], needed_on: day(5), slot: 'morning', mode: 'pickup', total: 0, delivery_charge: 0 } });
check("can't order a negative quantity", !qtyBad.ok);
if (cheap) {
  await req(`/rest/v1/orders?id=eq.${cheap.id}`, { method: 'PATCH', token: me.token, body: { status: 'completed' } });
  const o2 = rows(await req(`/rest/v1/orders?select=status,total&id=eq.${cheap.id}`, { token: me.token }))[0];
  check("buyer can't jump an order to 'completed'", o2.status === 'placed', o2.status);
  await req(`/rest/v1/orders?id=eq.${cheap.id}`, { method: 'PATCH', token: me.token, body: { total: 1, paid_at: new Date().toISOString() } });
  const o3 = rows(await req(`/rest/v1/orders?select=total,paid_at&id=eq.${cheap.id}`, { token: me.token }))[0];
  check("can't mark an order paid or change its total later", o3.total === cheap.total && !o3.paid_at);
  const rv = await req('/rest/v1/reviews', { method: 'POST', token: me.token, body: { order_id: cheap.id, from_id: me.id, to_id: victimShop.id, by: 'buyer', stars: 1, comment: 'scam' } });
  check("can't review before the order is completed", !rv.ok);
  const spoof = await req('/rest/v1/messages', { method: 'POST', token: me.token, body: { thread: cheap.id, from_id: victimShop.owner_id, text: 'Pay me at thief@okaxis' } });
  check("can't send a chat message pretending to be the maker", !spoof.ok);
  const slip = await req('/rest/v1/messages', { method: 'POST', token: me.token, body: { thread: cheap.id, from_id: me.id, text: 'slip', slip: { item: 'Cake', price: 1 } } });
  check("buyer can't send a fake price slip", !slip.ok);
  const masked = rows(await req('/rest/v1/messages', { method: 'POST', token: me.token, body: { thread: cheap.id, from_id: me.id, text: 'call 98765 43210 or +91-98765-43210 or 9 8 7 6 5 4 3 2 1 0, upi me@okaxis' } }))[0];
  const leak = masked && /\d{5}\s?\d{5}|9 8 7 6|@okaxis/.test(masked.text);
  check('phone numbers and UPI IDs are hidden in chat', masked && !leak, masked ? masked.text : 'refused');
}
const otherOrders = rows(await req('/rest/v1/orders?select=id&limit=1'));
const anyOrderId = (await req(`/rest/v1/order_events?select=order_id&limit=1`, { token: me.token })).data;
const forged = await req('/rest/v1/payments', { method: 'POST', token: me.token, body: { kind: 'order', status: 'captured', amount_paise: 100, buyer_id: me.id } });
check("can't create a fake payment", !forged.ok);
const subFake = await req('/rest/v1/subscriptions', { method: 'POST', token: me.token, body: { shop_id: myShop?.id || victimShop.id, owner_id: me.id, status: 'active' } });
check("can't give myself a paid subscription", !subFake.ok);
const fakeReview = await req('/rest/v1/reviews', { method: 'POST', token: me.token, body: { order_id: '00000000-0000-0000-0000-000000000000', from_id: me.id, to_id: victimShop.id, by: 'buyer', stars: 1 } });
check("can't post a review with no order", !fakeReview.ok);
const soc = await req('/rest/v1/societies', { method: 'POST', token: me.token, body: { name: 'Fake', cluster: 'x' } });
check("can't add societies", !soc.ok);

// ---------- 5. Spam and flooding
let reqOk = 0;
for (let i = 0; i < 12; i++) { const r = await req('/rest/v1/requests', { method: 'POST', token: me.token, body: { buyer_id: me.id, text: 'Need cake ' + i, needed_by: day(3), category: 'cakes', area: 'x' } }); if (r.ok) reqOk++; }
check('request spam is capped (10 a day)', reqOk <= 10, `${reqOk} accepted`);
let fb = 0;
for (let i = 0; i < 22; i++) { const r = await req('/rest/v1/feedback', { method: 'POST', token: me.token, body: { by_id: me.id, kind: 'bug', text: 'spam ' + i }, headers: { Prefer: 'return=minimal' } }); if (r.ok) fb++; }
check('feedback spam is capped (20 a day)', fb <= 20, `${fb} accepted`);
const huge = await req('/rest/v1/requests', { method: 'POST', token: me.token, body: { buyer_id: me.id, text: 'x'.repeat(200000), needed_by: day(3), category: 'cakes', area: 'x' } });
check('huge text is cut or refused', !huge.ok || (rows(huge)[0]?.text?.length || 0) <= 2000, huge.ok ? `${rows(huge)[0]?.text?.length} chars kept` : 'refused');

// ---------- 6. Files
const html = await fetch(`${U}/storage/v1/object/photos/${me.id}/x.html`, { method: 'POST', headers: { apikey: K, Authorization: `Bearer ${me.token}`, 'Content-Type': 'text/html' }, body: '<script>alert(1)</script>' });
check("can't upload web pages (only photos) to the public bucket", !html.ok, `status ${html.status}`);
const other = await fetch(`${U}/storage/v1/object/photos/${victimShop.owner_id}/evil.jpg`, { method: 'POST', headers: { apikey: K, Authorization: `Bearer ${me.token}`, 'Content-Type': 'image/jpeg' }, body: 'x' });
check("can't upload into someone else's folder", !other.ok, `status ${other.status}`);
const big = await fetch(`${U}/storage/v1/object/photos/${me.id}/big.jpg`, { method: 'POST', headers: { apikey: K, Authorization: `Bearer ${me.token}`, 'Content-Type': 'image/jpeg' }, body: new Uint8Array(12 * 1024 * 1024) });
check("can't upload huge files (12 MB)", !big.ok, `status ${big.status}`);
const list = await req('/storage/v1/object/list/photos', { method: 'POST', body: { prefix: '', limit: 100 } });
check("strangers can't list everyone's photo folders", rows(list).length === 0, `${rows(list).length} entries`);

console.log(results.join('\n'));
console.log(`\n${safe} safe, ${broken} broken`);
process.exit(broken ? 1 : 0);
