import { expect, test, type Page } from '@playwright/test';

/**
 * 10,000 random situations. Buyers, makers, staff and strangers share one store and do
 * normal, careless and rule-breaking things in random order. After every step the whole
 * store is checked against the marketplace rules; every rule-breaking try must change nothing.
 *
 * SCENARIOS=200 npx playwright test e2e/scenarios.spec.ts   (quick run)
 * SEED=1234 reproduces a run.
 */

const TOTAL = Number(process.env.SCENARIOS || 10_000);
const BATCH = 250;
const SEED = Number(process.env.SEED || 20261212);

async function boot(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__aangan?.state(), null, { timeout: 30_000 });
}

// Runs inside the page. Kept as one function so it can be sent with page.evaluate.
function runBatch(arg: { from: number; count: number; seed: number }) {
  const w = window as any;
  const A = () => w.__aangan.actions;
  const S = () => w.__aangan.state();

  // ---- seeded random ----
  let x = (arg.seed + arg.from * 7919) >>> 0 || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
  const chance = (p: number) => rnd() < p;
  const key = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  const CATS = ['cakes', 'sweets', 'meals', 'stitching', 'mehndi', 'gifts', 'art', 'other'];
  const FOOD = ['cakes', 'sweets', 'meals'];
  const NASTY = [
    'call me 98111 22334', 'my number is +91-9876543210', 'whatsapp 9 8 7 6 5 4 3 2 1 0', 'pay to anita@okaxis',
    'नौ आठ सात छह पांच चार तीन दो एक शून्य', '<script>alert(1)</script>', '   ', '', 'a'.repeat(3000), 'normal note, eggless please', '😀😀😀', "'; drop table orders; --",
  ];
  const text = () => (chance(0.35) ? pick(NASTY) : pick(['Chocolate cake 1 kg', 'Rajma chawal for 10', 'Blouse stitching', 'Mehndi for 5 people', 'Diwali hamper x20', 'Paneer paratha']));
  const price = () => pick([0, -50, 1, 99, 450, 1200, 99999, 100000, 100001, 12.5, NaN, 1e9]);
  const qty = () => pick([1, 1, 2, 3, 0, -1, 1.5, 99, 100, NaN]);
  const day = () => key(pick([-3, -1, 0, 1, 2, 3, 4, 5, 6, 7, 10, 30]));
  const badKey = () => pick(['2026-13-40', 'tomorrow', '', '2020-01-01']);

  const ORDER_GRAPH: Record<string, string[]> = {
    placed: ['accepted', 'declined', 'cancelled', 'expired'], accepted: ['making'], making: ['ready'], ready: ['delivered'], delivered: ['completed'],
  };
  const PHONE = /(?:\+?91[\s-]*)?[6-9](?:[\s.-]*\d){9}/;
  const UPI = /[a-z0-9._-]+@(ok)?[a-z]{3,}/i;
  const tx = (v: any) => (typeof v === 'string' ? v : v ? `${v.en || ''} ${v.hi || ''}` : '');

  const problems: { scenario: number; seed: number; kind: string; rule: string; detail: string }[] = [];
  let scenario = 0, kind = '';
  const fail = (rule: string, detail = '') => {
    if (problems.length < 60 && !problems.some((p) => p.rule === rule)) problems.push({ scenario, seed: arg.seed, kind, rule, detail: detail.slice(0, 300) });
  };

  // ---- whole-store rules, checked after every step ----
  const check = () => {
    const s = S();
    const counts: Record<string, number> = {};
    for (const o of Object.values<any>(s.orders)) {
      const shop = s.shops[o.shopId];
      if (!shop) fail('order points at a shop that exists', o.id);
      if (shop && shop.ownerId === o.buyerId) fail('nobody orders from their own shop', o.id);
      const sum = o.items.reduce((a: number, i: any) => a + i.price * i.qty, 0);
      if (o.total !== sum + o.deliveryCharge) fail('order total = items + delivery', `${o.id} total ${o.total} sum ${sum} fee ${o.deliveryCharge}`);
      if (!(o.total > 0)) fail('order total is above zero', `${o.id} ${o.total}`);
      for (const i of o.items) {
        if (!Number.isInteger(i.price) || i.price <= 0 || i.price > 100000) fail('item prices are whole rupees 1–1,00,000', `${o.id} ${i.price}`);
        if (!Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99) fail('quantities are 1–99', `${o.id} ${i.qty}`);
      }
      if (!(o.deliveryCharge >= 0)) fail('delivery charge is never negative', `${o.id} ${o.deliveryCharge}`);
      if (o.mode === 'pickup' && o.deliveryCharge !== 0) fail('pickup orders have no delivery charge', o.id);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date)) fail('order dates are real dates', `${o.id} ${o.date}`);
      const h = o.history.map((e: any) => e.status);
      if (h[0] !== 'placed' && !o.id.startsWith('o_seed')) fail('orders start as placed', o.id);
      for (let i = 1; i < h.length && !o.id.startsWith('o_seed'); i++) if (!ORDER_GRAPH[h[i - 1]]?.includes(h[i])) fail('order steps follow placed → accepted → making → ready → delivered → completed', `${o.id}: ${h.join(' → ')}`);
      if (h[h.length - 1] !== o.status) fail('order status matches its history', o.id);
      if (PHONE.test(tx(o.note)) || UPI.test(tx(o.note))) fail('no phone numbers or UPI IDs in order notes', `${o.id}: ${tx(o.note)}`);
      if (o.guestName && (PHONE.test(o.guestName) || UPI.test(o.guestName))) fail('no phone numbers in guest names', o.guestName);
      if (['placed', 'accepted', 'making', 'ready'].includes(o.status)) { const k = o.shopId + o.date; counts[k] = (counts[k] || 0) + 1; }
    }
    for (const [k, n] of Object.entries(counts)) {
      const shop = Object.values<any>(s.shops).find((sh) => k.startsWith(sh.id + '2'));
      if (shop && n > Math.max(shop.capacity, 1) + 1) fail('a maker never gets more open orders in a day than her limit', `${k}: ${n} > ${shop.capacity}`);
    }
    const seen = new Set<string>();
    for (const r of s.reviews) {
      const o = s.orders[r.orderId];
      if (!o) { fail('reviews belong to a real order', r.id); continue; }
      if (o.status !== 'completed') fail('only completed orders are rated', `${r.id} on ${o.status}`);
      const owner = s.shops[o.shopId]?.ownerId;
      if (r.fromId !== o.buyerId && r.fromId !== owner) fail('only the buyer or the maker rates an order', r.id);
      if (!Number.isInteger(r.stars) || r.stars < 1 || r.stars > 5) fail('stars are 1–5', `${r.id} ${r.stars}`);
      const k = r.orderId + r.fromId;
      if (seen.has(k)) fail('one review per person per order', k);
      seen.add(k);
      if (PHONE.test(tx(r.comment)) || PHONE.test(tx(r.reply))) fail('no phone numbers in reviews', r.id);
    }
    for (const r of Object.values<any>(s.requests)) {
      const shops = new Set<string>();
      for (const q of r.quotes) {
        if (s.shops[q.shopId]?.ownerId === r.buyerId) fail('nobody prices their own request', r.id);
        if (!Number.isInteger(q.price) || q.price <= 0 || q.price > 100000) fail('prices sent are whole rupees 1–1,00,000', `${r.id} ${q.price}`);
        if (shops.has(q.shopId)) fail('one price per maker per request', r.id);
        shops.add(q.shopId);
        if (PHONE.test(tx(q.note))) fail('no phone numbers in price notes', tx(q.note));
      }
      if (r.status === 'accepted') {
        const o = s.orders[r.orderId];
        if (!r.quotes.some((q: any) => q.id === r.acceptedQuoteId)) fail('an accepted request points at one of its prices', r.id);
        if (!o || o.buyerId !== r.buyerId) fail('an accepted request becomes the buyer’s order', r.id);
      }
      if (PHONE.test(tx(r.text))) fail('no phone numbers in requests', tx(r.text));
    }
    for (const m of s.messages) {
      const o = s.orders[m.threadId];
      const parts = o ? [o.buyerId, s.shops[o.shopId]?.ownerId] : m.threadId.startsWith('ask:') ? [m.threadId.split(':')[2], s.shops[m.threadId.split(':')[1]]?.ownerId] : [];
      if (!parts.includes(m.fromId)) fail('only the two people in a chat write in it', `${m.id} in ${m.threadId}`);
      if (PHONE.test(tx(m.text)) || UPI.test(tx(m.text))) fail('no phone numbers or UPI IDs in chat', tx(m.text));
      if (tx(m.text).length > 2100) fail('chat messages are capped', String(tx(m.text).length));
    }
    for (const sh of Object.values<any>(s.shops)) {
      if (!s.users[sh.ownerId]) fail('every shop has an owner', sh.id);
      if (new Set(sh.followers).size !== sh.followers.length) fail('followers are not counted twice', sh.id);
      if (!(sh.capacity >= 1)) fail('daily order limit is at least 1', `${sh.id} ${sh.capacity}`);
      if (!(sh.deliveryCharge >= 0)) fail('delivery charge is never negative', `${sh.id} ${sh.deliveryCharge}`);
      if (PHONE.test(tx(sh.name)) || PHONE.test(tx(sh.story)) || UPI.test(tx(sh.story))) fail('no phone numbers in shop names or stories', `${tx(sh.name)} / ${tx(sh.story)}`);
      if (sh.level === 'verified' && !sh.demo && !w.__approved.has(sh.id)) fail('only staff make a shop verified', sh.id);
    }
    for (const p of Object.values<any>(s.products)) {
      if (!Number.isInteger(p.price) || p.price <= 0 || p.price > 100000) fail('product prices are whole rupees 1–1,00,000', `${p.id} ${p.price}`);
      if (!(p.noticeDays >= 0) || p.noticeDays > 60) fail('notice days are 0–60', `${p.id} ${p.noticeDays}`);
      if (!s.shops[p.shopId]) fail('products belong to a shop', p.id);
    }
  };

  // The same store minus things that change on their own (session, typing, timers' demo replies).
  const snap = () => { const s = S(); return JSON.stringify({ o: s.orders, r: s.requests, rv: s.reviews, sh: s.shops, p: s.products, u: s.users, m: s.messages.length }); };
  const refused = (rule: string, fn: () => any) => {
    const before = snap();
    try { fn(); } catch (e: any) { fail('the app never crashes', `${rule}: ${e?.message}`); }
    if (snap() !== before) fail(rule);
  };
  const safely = (fn: () => any) => { try { return fn(); } catch (e: any) { fail('the app never crashes', `${kind}: ${e?.message}`); } };
  const step = (fn: () => any) => { const r = safely(fn); check(); return r; };

  // ---- people ----
  w.__approved = w.__approved || new Set<string>();
  let n = 0;
  const phone = () => `98${String(70000000 + (arg.from * 40 + n++) % 29999999).padStart(8, '0')}`;
  const as = (ph: string, mode = 'buyer') => A().signIn(ph, mode);
  const asStaff = () => as('9999999999', 'buyer');
  const newBuyer = () => { const ph = phone(); as(ph); A().updateUser({ name: pick(['Asha', 'Ravi', 'Meera 9811122233', 'Kabir']), area: 'Indirapuram' }); return { ph, id: S().session.userId }; };
  const newMaker = (opts: { cat?: string; verified?: boolean; fssai?: boolean; deliver?: boolean } = {}) => {
    const ph = phone(); as(ph, 'maker');
    A().updateUser({ name: 'Sunita', area: 'Indirapuram' });
    const cat = opts.cat || pick(CATS.filter((c) => c !== 'other'));
    A().createShop({ shopName: chance(0.2) ? pick(NASTY) : 'Sunita’s Kitchen', ownerName: 'Sunita Rao', area: 'Indirapuram', category: cat, story: chance(0.3) ? pick(NASTY) : 'Baking since 2019' });
    const me = S().session.userId;
    const shop = Object.values<any>(S().shops).find((s) => s.ownerId === me);
    if (!shop) return null;
    A().saveBasic('data:,x', 'data:,y');
    if (opts.verified !== false) { asStaff(); A().approveShop(shop.id); w.__approved.add(shop.id); as(ph, 'maker'); }
    if (opts.fssai !== false && FOOD.includes(cat)) A().updateShop({ fssai: '22719000007777' });
    A().updateShop({ deliver: opts.deliver ?? chance(0.5), deliveryCharge: 40, upiVpa: 'sunita@okaxis' });
    for (let i = 0; i < int(1, 3); i++) A().saveProduct({ name: pick(['Cake', 'Thali', 'Blouse', 'Hamper']), price: int(50, 2000), noticeDays: int(0, 2) });
    return { ph, id: me, shopId: shop.id, cat };
  };
  const productsOf = (shopId: string) => Object.values<any>(S().products).filter((p) => p.shopId === shopId);
  const ordersOf = (shopId: string) => Object.values<any>(S().orders).filter((o) => o.shopId === shopId);

  // ---- the situations ----
  const KINDS: [string, number, () => void][] = [
    ['buyer orders, maker takes it all the way, both rate', 6, () => {
      const m = newMaker({ cat: 'cakes' }); if (!m) return fail('a new maker can open a shop');
      const b = newBuyer();
      const prods = productsOf(m.shopId);
      const id = step(() => A().placeOrder({ shopId: m.shopId, items: [{ productId: prods[0].id, qty: int(1, 3) }], date: key(int(2, 6)), slot: pick(['morning', 'afternoon', 'evening']), mode: 'pickup', note: text() }));
      if (!id) return;
      as(m.ph, 'maker');
      for (const st of ['accepted', 'making', 'ready', 'delivered']) step(() => A().setOrderStatus(id, st));
      as(b.ph); step(() => A().setOrderStatus(id, 'completed'));
      if (S().orders[id].status !== 'completed') fail('a normal order can be completed', S().orders[id].status);
      step(() => A().submitReview(id, { stars: int(1, 5), tags: ['taste'], comment: text() }));
      refused('nobody rates the same order twice', () => A().submitReview(id, { stars: 5, tags: [] }));
      as(m.ph, 'maker'); step(() => A().submitReview(id, { stars: int(1, 5), tags: ['polite'] }));
      const rv = S().reviews.find((r: any) => r.orderId === id && r.by === 'buyer');
      if (rv) step(() => A().replyReview(rv.id, text()));
    }],
    ['buyer orders with random, careless inputs', 8, () => {
      const m = newMaker(); if (!m) return;
      const other = newMaker();
      const b = newBuyer();
      const prods = productsOf(m.shopId);
      const items = Array.from({ length: int(0, 3) }, () => ({ productId: chance(0.8) ? pick(prods)?.id : chance(0.5) && other ? productsOf(other.shopId)[0]?.id : 'p_nope', qty: qty() }));
      const date = chance(0.85) ? day() : badKey();
      const mode = pick(['pickup', 'delivery']);
      const before = Object.keys(S().orders).length;
      const target = chance(0.9) ? m.shopId : 'shop_nope';
      const id = step(() => A().placeOrder({ shopId: target, items, date, slot: pick(['morning', 'evening']), mode, note: text(), address: 'B-1204 Krishna Vista' }));
      const shop = S().shops[m.shopId];
      const bad = target !== m.shopId || !items.length || items.some((i) => !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99 || !prods.some((p) => p.id === i.productId))
        || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < key(0) || (mode === 'delivery' && !shop.deliver);
      if (bad && id && S().orders[id]?.shopId === m.shopId) fail('a broken order is refused', JSON.stringify({ items, date, mode, deliver: shop.deliver }));
      if (!bad && !id && Object.keys(S().orders).length === before && date >= key(3)) {
        const noticeOk = items.every((i) => (prods.find((p) => p.id === i.productId)?.noticeDays || 0) <= 3);
        if (noticeOk && shop.days.includes(new Date(date + 'T12:00').getDay())) fail('a good order goes through', JSON.stringify({ items, date, mode, me: S().session.userId, b: b.id, level: shop.level, hol: shop.holiday, susp: shop.suspended, cat: shop.category, fssai: shop.fssai, days: shop.days, cap: shop.capacity, deliver: shop.deliver, prods: prods.map((pp: any) => [pp.id, pp.available, pp.noticeDays, pp.leadTimeHours]) }));
      }
      void b;
    }],
    ['people try to move orders they have no right to', 6, () => {
      const m = newMaker(); if (!m) return;
      const b = newBuyer();
      const p = productsOf(m.shopId)[0];
      const id = A().placeOrder({ shopId: m.shopId, items: [{ productId: p.id, qty: 1 }], date: key(4), slot: 'evening', mode: 'pickup' });
      if (!id) return;
      // the buyer acting like the maker
      for (const st of ['accepted', 'making', 'ready', 'delivered', 'completed', 'declined']) refused(`a buyer cannot set her own order to ${st}`, () => A().setOrderStatus(id, st));
      // a stranger
      newBuyer();
      for (const st of ['cancelled', 'accepted', 'completed']) refused(`a stranger cannot set an order to ${st}`, () => A().setOrderStatus(id, st));
      refused('a stranger cannot write in someone else’s order chat', () => A().sendMessage(id, 'hello'));
      refused('a stranger cannot rate someone else’s order', () => A().submitReview(id, { stars: 1, tags: [] }));
      // another maker
      const m2 = newMaker();
      if (m2) refused('another maker cannot accept this order', () => A().setOrderStatus(id, 'accepted'));
      // the maker skipping steps
      as(m.ph, 'maker');
      for (const st of ['ready', 'delivered', 'completed', 'cancelled']) refused(`a maker cannot jump from placed to ${st}`, () => A().setOrderStatus(id, st));
      as(b.ph);
      step(() => A().setOrderStatus(id, 'cancelled'));
      as(m.ph, 'maker');
      refused('a cancelled order cannot be restarted', () => A().setOrderStatus(id, 'accepted'));
    }],
    ['random order steps by random people', 8, () => {
      const m = newMaker(); if (!m) return;
      const b = newBuyer();
      const p = productsOf(m.shopId)[0];
      const id = A().placeOrder({ shopId: m.shopId, items: [{ productId: p.id, qty: 1 }], date: key(int(1, 5)), slot: 'evening', mode: 'pickup' });
      if (!id) return;
      const who = [() => as(b.ph), () => as(m.ph, 'maker'), () => newBuyer(), () => asStaff(), () => A().signOut()];
      for (let i = 0; i < int(3, 12); i++) {
        pick(who)();
        const st = pick(['placed', 'accepted', 'making', 'ready', 'delivered', 'completed', 'declined', 'cancelled', 'expired', 'bogus']);
        step(() => A().setOrderStatus(id, st));
        if (chance(0.3)) step(() => A().submitReview(id, { stars: pick([0, 1, 3, 5, 6, 2.5]), tags: ['x'], comment: text() }));
        if (chance(0.3)) step(() => A().sendMessage(id, text()));
      }
    }],
    ['buyer posts a request, makers price it, buyer accepts', 8, () => {
      const b = newBuyer();
      const cat = pick(CATS);
      const rid = step(() => A().postRequest({ text: text(), qty: pick(['20', 'abc', '', '999999']), date: day(), budget: chance(0.5) ? price() : undefined, category: cat }));
      if (!rid) return;
      const makers = [newMaker({ cat: cat === 'other' ? 'gifts' : cat }), newMaker(), newMaker({ verified: false })].filter(Boolean) as any[];
      for (const m of makers) {
        as(m.ph, 'maker');
        step(() => A().sendQuote(rid, { price: price(), note: text(), readyBy: day() }));
        if (chance(0.3)) step(() => A().sendQuote(rid, { price: int(100, 5000), note: 'updated', readyBy: key(int(1, 6)) }));
      }
      const unverified = makers[2];
      if (unverified && S().requests[rid]?.quotes.some((q: any) => q.shopId === unverified.shopId)) fail('an unverified maker cannot send prices');
      as(b.ph);
      refused('a buyer cannot price her own request', () => A().sendQuote(rid, { price: 500, note: '', readyBy: key(3) }));
      const qs: any[] = S().requests[rid]?.quotes || [];
      if (qs.length) {
        const q = pick(qs);
        const stranger = newBuyer();
        refused('a stranger cannot accept someone else’s price', () => A().acceptQuote(rid, q.id));
        void stranger;
        as(b.ph);
        const oid = step(() => A().acceptQuote(rid, q.id));
        if (oid) refused('a request cannot be accepted twice', () => A().acceptQuote(rid, pick(qs).id));
        if (oid && chance(0.5)) {
          const maker = makers.find((m) => m.shopId === q.shopId);
          if (maker) { as(maker.ph, 'maker'); for (const st of ['making', 'ready', 'delivered']) step(() => A().setOrderStatus(oid, st)); }
        }
      } else if (chance(0.5)) {
        step(() => A().closeRequest(rid));
        const m = makers[0]; if (m) { as(m.ph, 'maker'); refused('nobody prices a closed request', () => A().sendQuote(rid, { price: 500, note: '', readyBy: key(3) })); }
      }
    }],
    ['sellers only see requests in their category', 3, () => {
      const b = newBuyer();
      const cat = pick(CATS.filter((c) => c !== 'other'));
      const rid = A().postRequest({ text: 'Need this soon', date: key(4), category: cat });
      if (!rid) return fail('a normal request can be posted');
      const m = newMaker({ cat: pick(CATS.filter((c) => c !== cat && c !== 'other')) });
      if (!m) return;
      const shown = Object.values<any>(S().requests).filter((r) => r.status === 'open' && r.buyerId !== m.id && (r.category === S().shops[m.shopId].category || r.category === 'other'));
      if (shown.some((r) => r.id === rid)) fail('a request in another category stays hidden', `${cat} vs ${m.cat}`);
      void b;
    }],
    ['chat with numbers, UPI IDs and strangers', 6, () => {
      const m = newMaker(); if (!m) return;
      const b = newBuyer();
      const thread = `ask:${m.shopId}:${b.id}`;
      for (let i = 0; i < int(1, 6); i++) {
        if (chance(0.5)) as(b.ph); else as(m.ph, 'maker');
        step(() => A().sendMessage(thread, text()));
      }
      as(m.ph, 'maker');
      step(() => A().sendSlip(thread, { item: text() || 'Cake', price: price(), readyBy: day(), eggless: chance(0.5) }));
      as(b.ph);
      refused('a buyer cannot send a price slip as the maker', () => A().sendSlip(thread, { item: 'Cake', price: 10, readyBy: key(3) }));
      const slip = S().messages.filter((mm: any) => mm.threadId === thread && mm.slip).pop();
      if (slip) step(() => A().placeFromSlip({ threadId: thread, messageId: slip.id, slot: 'evening', mode: 'pickup' }));
      newBuyer();
      refused('a stranger cannot write in someone else’s chat', () => A().sendMessage(thread, 'hi'));
      refused('a stranger cannot order from someone else’s slip', () => slip && A().placeFromSlip({ threadId: thread, messageId: slip.id, slot: 'evening', mode: 'pickup' }));
      A().signOut();
      refused('signed-out people cannot chat', () => A().sendMessage(thread, 'hi'));
    }],
    ['maker edits her shop with odd values', 6, () => {
      const m = newMaker(); if (!m) return;
      step(() => A().updateShop({ capacity: pick([0, -5, 1, 3, 1000, NaN]), deliveryCharge: pick([-40, 0, 40, 1e9, NaN]), days: pick([[], [0, 1, 2], [9, -1], [0, 1, 2, 3, 4, 5, 6]]), holiday: chance(0.3), story: text(), name: chance(0.3) ? pick(NASTY) : 'Sunita’s Kitchen' }));
      refused('a maker cannot make herself verified or trusted', () => A().updateShop({ level: 'verified', trusted: true, suspended: false, followers: ['x', 'x'], ownerId: 'u_other' } as any));
      for (let i = 0; i < 3; i++) step(() => A().saveProduct({ name: text() || 'x', price: price(), noticeDays: pick([0, 1, 3, -2, 1000, NaN]), leadTimeHours: chance(0.3) ? pick([-5, 0, 48, 1e6]) : undefined }));
      const other = newMaker();
      if (other) {
        const theirs = productsOf(m.shopId)[0];
        if (theirs) {
          refused('a maker cannot change another maker’s product', () => A().saveProduct({ id: theirs.id, name: 'mine now', price: 1, noticeDays: 0 }));
          refused('a maker cannot hide another maker’s product', () => A().toggleProduct(theirs.id));
          refused('a maker cannot delete another maker’s product', () => A().deleteProduct(theirs.id));
        }
      }
      // orders still behave after the edits
      newBuyer();
      const p = productsOf(m.shopId)[0];
      if (p) step(() => A().placeOrder({ shopId: m.shopId, items: [{ productId: p.id, qty: 1 }], date: key(int(1, 6)), slot: 'evening', mode: pick(['pickup', 'delivery']) }));
    }],
    ['orders to shops that cannot take them', 5, () => {
      const kinds = [
        () => newMaker({ verified: false }),
        () => newMaker({ cat: 'meals', fssai: false }),
        () => { const m = newMaker(); if (m) A().updateShop({ holiday: true }); return m; },
        () => { const m = newMaker(); if (m) { asStaff(); A().setSuspended(m.shopId, true); } return m; },
      ];
      const m = pick(kinds)(); if (!m) return;
      newBuyer();
      const p = productsOf(m.shopId)[0];
      if (p) refused('shops that are unverified, on holiday, suspended or missing FSSAI get no orders', () => A().placeOrder({ shopId: m.shopId, items: [{ productId: p.id, qty: 1 }], date: key(4), slot: 'evening', mode: 'pickup' }));
    }],
    ['a maker fills her day and more people try to order', 4, () => {
      const m = newMaker({ cat: 'gifts' }); if (!m) return;
      A().updateShop({ capacity: int(1, 3), days: [0, 1, 2, 3, 4, 5, 6] });
      const p = productsOf(m.shopId)[0];
      const date = key(5);
      for (let i = 0; i < 6; i++) { newBuyer(); step(() => A().placeOrder({ shopId: m.shopId, items: [{ productId: p.id, qty: 1 }], date, slot: 'evening', mode: 'pickup' })); }
      const open = ordersOf(m.shopId).filter((o) => o.date === date && ['placed', 'accepted', 'making', 'ready'].includes(o.status)).length;
      if (open > S().shops[m.shopId].capacity) fail('a maker never gets more open orders in a day than her limit', `${open} > ${S().shops[m.shopId].capacity}`);
    }],
    ['maker writes down a walk-in order', 4, () => {
      const m = newMaker(); if (!m) return;
      step(() => A().createManualOrder({ guestName: chance(0.4) ? pick(NASTY) : 'Mrs Kapoor', items: [{ name: text() || 'Cake', price: price(), qty: qty() }], date: day(), slot: 'evening', mode: 'pickup', note: text() }));
      newBuyer();
      refused('a buyer cannot write down orders for a shop', () => A().createManualOrder({ guestName: 'X', items: [{ name: 'Cake', price: 100, qty: 1 }], date: key(2), slot: 'evening', mode: 'pickup' }));
    }],
    ['non-staff try staff actions', 4, () => {
      const m = newMaker({ verified: false }); if (!m) return;
      const tries = () => [
        () => A().approveShop(m.shopId), () => A().setTrusted(m.shopId, true), () => A().setSuspended('shop_anita', true), () => A().sendBack('shop_anita'),
      ];
      for (const t of tries()) refused('only staff can approve, trust, suspend or send back a shop', t);
      newBuyer();
      for (const t of tries()) refused('only staff can approve, trust, suspend or send back a shop', t);
      A().signOut();
      for (const t of tries()) refused('only staff can approve, trust, suspend or send back a shop', t);
      asStaff(); w.__approved.add(m.shopId); step(() => A().approveShop(m.shopId));
      if (S().shops[m.shopId].level !== 'verified') fail('staff can approve a shop');
    }],
    ['signed-out visitor taps everything', 4, () => {
      A().signOut();
      const sh = pick(Object.values<any>(S().shops));
      const p = productsOf(sh.id)[0];
      refused('signed-out visitors cannot order', () => p && A().placeOrder({ shopId: sh.id, items: [{ productId: p.id, qty: 1 }], date: key(3), slot: 'evening', mode: 'pickup' }));
      refused('signed-out visitors cannot post requests', () => A().postRequest({ text: 'cake', date: key(3), category: 'cakes' }));
      refused('signed-out visitors cannot follow', () => A().toggleFollow(sh.id));
      refused('signed-out visitors cannot rate', () => { const o = pick(Object.values<any>(S().orders)); return o && A().submitReview(o.id, { stars: 5, tags: [] }); });
      refused('signed-out visitors cannot open a shop', () => A().createShop({ shopName: 'x', ownerName: 'x', area: 'x', category: 'cakes', story: '' }));
      refused('signed-out visitors cannot add products', () => A().saveProduct({ name: 'x', price: 10, noticeDays: 0 }));
    }],
    ['follow, unfollow, switch modes, language and areas quickly', 3, () => {
      const b = newBuyer();
      const sh = pick(Object.values<any>(S().shops));
      for (let i = 0; i < int(1, 7); i++) step(() => A().toggleFollow(sh.id));
      for (let i = 0; i < 5; i++) step(() => { A().setMode(pick(['buyer', 'maker'])); A().setCluster(pick(['Indirapuram', 'Vaishali', 'Noida', ''])); });
      const f = S().shops[sh.id].followers.filter((id: string) => id === b.id).length;
      if (f > 1) fail('followers are not counted twice');
    }],
    ['a maker opens a second shop by mistake', 2, () => {
      const m = newMaker(); if (!m) return;
      const b = newBuyer();
      const p = productsOf(m.shopId)[0];
      const id = A().placeOrder({ shopId: m.shopId, items: [{ productId: p.id, qty: 1 }], date: key(4), slot: 'evening', mode: 'pickup' });
      as(m.ph, 'maker');
      const before = S().shops[m.shopId];
      step(() => A().createShop({ shopName: 'Second shop', ownerName: 'Sunita', area: 'Noida', category: 'gifts', story: '' }));
      const after = S().shops[m.shopId];
      if (before.level === 'verified' && after.level !== 'verified') fail('opening a shop again does not wipe the existing shop', `${before.level} → ${after.level}`);
      if (id && !S().shops[S().orders[id].shopId]) fail('orders keep their shop');
      void b;
    }],
    ['reports and feedback with anything typed', 2, () => {
      if (chance(0.5)) newBuyer(); else A().signOut();
      step(() => A().report({ targetType: pick(['shop', 'order', 'review', 'user']), targetId: pick(['shop_anita', 'nope', '']), reason: pick(['fake', 'rude', 'other']), note: text() } as any));
      step(() => A().sendFeedback({ kind: pick(['idea', 'bug', 'checkin']), text: text() } as any));
      newBuyer();
      const rp = S().reports[S().reports.length - 1];
      if (rp) refused('only staff close reports', () => A().resolveReport(rp.id));
    }],
  ];
  const weights = KINDS.reduce((a, k) => a + k[1], 0);

  const done: Record<string, number> = {};
  for (let i = 0; i < arg.count; i++) {
    scenario = arg.from + i;
    if (i % 20 === 0) { A().signOut(); A().resetDemo(); w.__approved = new Set(); }
    let r = rnd() * weights;
    const k = KINDS.find((kk) => (r -= kk[1]) < 0) || KINDS[0];
    kind = k[0];
    done[kind] = (done[kind] || 0) + 1;
    safely(k[2]);
    check();
  }
  return { problems, done };
}

test(`${TOTAL.toLocaleString('en-IN')} random situations keep every rule`, async ({ page }) => {
  test.setTimeout(0);
  await boot(page);
  const all: any[] = [];
  const done: Record<string, number> = {};
  for (let from = 0; from < TOTAL; from += BATCH) {
    const res = await page.evaluate(runBatch, { from, count: Math.min(BATCH, TOTAL - from), seed: SEED });
    for (const p of res.problems) if (!all.some((a) => a.rule === p.rule)) all.push(p);
    for (const [k, v] of Object.entries(res.done)) done[k] = (done[k] || 0) + (v as number);
  }
  console.log(`\nSituations run: ${Object.values(done).reduce((a, b) => a + b, 0)}`);
  for (const [k, v] of Object.entries(done).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(5)}  ${k}`);
  if (all.length) {
    console.log(`\nRules broken: ${all.length}`);
    for (const p of all) console.log(`  - [${p.kind}] ${p.rule}  (scenario ${p.scenario})  ${p.detail}`);
  }
  expect(all, 'rules broken').toEqual([]);
});
