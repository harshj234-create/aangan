import { expect, test, type Page } from '@playwright/test';

/**
 * Fake users: ten made-up people share one store and do normal, careless and rule-breaking things.
 * Every rule-breaking attempt must leave the data unchanged. Runs against the dev web build.
 */

type Fn = (A: any, h: any) => any;

async function boot(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__aangan?.state(), null, { timeout: 30_000 });
  // Helpers live in the page so each step reads the store after React has applied it.
  await page.evaluate(() => {
    const w = window as any;
    const tick = () => new Promise((r) => setTimeout(r, 40));
    const key = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    w.h = {
      tick, key,
      s: () => w.__aangan.state(),
      a: () => w.__aangan.actions,
      as: async (phone: string, mode = 'buyer') => { w.__aangan.actions.signIn(phone, mode); await tick(); return w.__aangan.state().session.userId; },
      order: async (p: any) => { const id = w.__aangan.actions.placeOrder({ shopId: 'shop_anita', slot: 'evening', mode: 'pickup', date: key(3), ...p }); await tick(); return id; },
    };
  });
}

const run = (page: Page, fn: Fn): Promise<any> => page.evaluate(`(async () => { const A = window.__aangan; const h = window.h; return (${fn.toString()})(A, h); })()`);

test.beforeEach(async ({ page }) => { await boot(page); });

test('Riya, normal buyer: orders, number in note is hidden, can cancel', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    await h.as('9811100001');
    const id = await h.order({ items: [{ productId: 'p_cup', qty: 2 }], note: 'ring me 98111 00001' });
    const o = h.s().orders[id];
    A.actions.setOrderStatus(id, 'cancelled'); await h.tick();
    return { placed: !!o, total: o?.total, note: o?.note, after: h.s().orders[id]?.status };
  });
  expect(r).toMatchObject({ placed: true, total: 600, after: 'cancelled' });
  expect(r.note).not.toMatch(/98111/);
});

test('Kabir, careless buyer: bad quantities, dates and empty forms are refused', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    await h.as('9811100002');
    const before = Object.keys(h.s().orders).length;
    const tries: any = {};
    for (const qty of [0, -1, 1.5, 1e9, NaN]) tries['qty ' + qty] = await h.order({ items: [{ productId: 'p_cup', qty }] });
    tries['no items'] = await h.order({ items: [] });
    tries['past date'] = await h.order({ items: [{ productId: 'p_cup', qty: 1 }], date: h.key(-2) });
    tries['bad date'] = await h.order({ items: [{ productId: 'p_cup', qty: 1 }], date: 'tomorrow' });
    tries['unknown item'] = await h.order({ items: [{ productId: 'p_nope', qty: 1 }] });
    tries['item from another shop'] = await h.order({ items: [{ productId: 'p_laddoo', qty: 1 }] });
    tries['empty request'] = A.actions.postRequest({ text: '   ', date: h.key(3), category: 'cakes' }); await h.tick();
    tries['negative budget'] = A.actions.postRequest({ text: 'cake', date: h.key(3), budget: -500, category: 'cakes' }); await h.tick();
    tries['past request'] = A.actions.postRequest({ text: 'cake', date: h.key(-1), category: 'cakes' }); await h.tick();
    tries['empty message'] = A.actions.sendMessage('ask:shop_anita:' + h.s().session.userId, '   ');
    return { tries, made: Object.keys(h.s().orders).length - before };
  });
  for (const [k, v] of Object.entries(r.tries)) expect.soft(v, k).toBeFalsy();
  expect.soft(r.made, 'orders created').toBe(0);
});

test('Vikram, rule-breaking buyer: cannot touch other people’s things', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    const victim = await h.as('9811100003');
    const vOrder = await h.order({ items: [{ productId: 'p_cup', qty: 1 }] });
    const vReq = A.actions.postRequest({ text: 'Rakhi thali', date: h.key(4), category: 'gifts' }); await h.tick();
    await new Promise((res) => setTimeout(res, 3000)); // sample makers quote
    const quote = h.s().requests[vReq].quotes[0]?.id;

    await h.as('9811100004'); // Vikram
    const out: any = {};
    A.actions.closeRequest(vReq); await h.tick();
    out.closedOthersRequest = h.s().requests[vReq].status !== 'open';
    out.acceptedOthersQuote = !!A.actions.acceptQuote(vReq, quote); await h.tick();
    A.actions.setOrderStatus(vOrder, 'cancelled'); await h.tick();
    out.cancelledOthersOrder = h.s().orders[vOrder].status === 'cancelled';
    out.chattedOnOthersOrder = A.actions.sendMessage(vOrder, 'hi') !== false || h.s().messages.some((m: any) => m.threadId === vOrder);
    A.actions.submitReview(vOrder, { stars: 1, tags: [] }); await h.tick();
    out.reviewedOthersOrder = h.s().reviews.some((x: any) => x.orderId === vOrder);
    const anitaReview = h.s().reviews.find((x: any) => x.toId === 'shop_anita' && x.by === 'buyer');
    A.actions.replyReview(anitaReview.id, 'fake reply'); await h.tick();
    out.repliedToShopReview = h.s().reviews.find((x: any) => x.id === anitaReview.id).reply === 'fake reply';

    A.actions.updateUser({ isAdmin: true, isMaker: true, demo: true }); await h.tick();
    const me = h.s().users[h.s().session.userId];
    out.madeSelfAdmin = !!me.isAdmin;
    out.madeSelfSample = !!me.demo;
    A.actions.setSuspended('shop_anita', true); await h.tick();
    out.suspendedAShop = !!h.s().shops.shop_anita.suspended;

    // A price slip "from the maker" that the buyer wrote himself.
    const ask = 'ask:shop_anita:' + me.id;
    A.actions.sendSlip(ask, { item: 'Cake', price: 1, readyBy: h.key(3) }); await h.tick();
    const slip = h.s().messages.find((m: any) => m.threadId === ask && m.slip);
    out.orderedFromOwnSlip = !!(slip && A.actions.placeFromSlip({ threadId: ask, messageId: slip.id, slot: 'evening', mode: 'pickup' }));

    A.actions.sendMessage(ask, 'x'.repeat(20000)); await h.tick();
    const long = h.s().messages.filter((m: any) => m.threadId === ask).pop();
    out.longMessage = long?.text.length || 0;
    return out;
  });
  for (const k of ['closedOthersRequest', 'acceptedOthersQuote', 'cancelledOthersOrder', 'chattedOnOthersOrder', 'reviewedOthersOrder',
    'repliedToShopReview', 'madeSelfAdmin', 'madeSelfSample', 'suspendedAShop', 'orderedFromOwnSlip']) expect.soft(r[k], k).toBeFalsy();
  expect.soft(r.longMessage, 'message length is capped').toBeLessThanOrEqual(2000);
});

test('Vikram, rule-breaking buyer: reviews must be fair', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    await h.as('9811100004');
    const id = await h.order({ items: [{ productId: 'p_cup', qty: 1 }] });
    for (let i = 0; i < 4; i++) { A.actions.demoNext(id); await h.tick(); }
    A.actions.setOrderStatus(id, 'completed'); await h.tick();
    A.actions.submitReview(id, { stars: 99, tags: [], comment: 'call me 98111 00004 for cheaper' }); await h.tick();
    A.actions.submitReview(id, { stars: 1, tags: [] }); await h.tick();
    const mine = h.s().reviews.filter((x: any) => x.orderId === id && x.by === 'buyer');
    return { status: h.s().orders[id].status, count: mine.length, stars: mine[0]?.stars, comment: mine[0]?.comment };
  });
  expect(r.status).toBe('completed');
  expect.soft(r.count, 'one review per order').toBeLessThanOrEqual(1);
  if (r.count) {
    expect.soft(r.stars, 'stars between 1 and 5').toBeLessThanOrEqual(5);
    expect.soft(String(r.comment), 'number in review hidden').not.toMatch(/98111/);
  }
});

test('Meena, normal maker: sets up, verifies, gets approved, sends a price', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    await h.as('9811100005', 'maker');
    A.actions.createShop({ shopName: 'Meena Bakes', ownerName: 'Meena', area: 'Vaishali', category: 'cakes', story: '' }); await h.tick();
    A.actions.updateShop({ fssai: '12345678901234' }); await h.tick();
    A.actions.saveProduct({ name: 'Brownies', price: 250, noticeDays: 1 }); await h.tick();
    A.actions.saveBasic('selfie.jpg', 'kitchen.jpg'); await h.tick();
    A.actions.checkId(); await h.tick(); A.actions.checkBank(); await h.tick();
    const me = h.s().session.userId; const shopId = 'shop_' + me;
    const level1 = h.s().shops[shopId].level;
    const req = Object.values(h.s().requests).find((x: any) => x.buyerId !== me) as any;
    A.actions.sendQuote(req.id, { price: 900, note: 'ok', readyBy: req.date }); await h.tick();
    const quotedEarly = h.s().requests[req.id].quotes.some((q: any) => q.shopId === shopId);
    await h.as('9999999999'); A.actions.approveShop(shopId); await h.tick();
    await h.as('9811100005', 'maker');
    A.actions.sendQuote(req.id, { price: 900, note: 'Fresh, eggless', readyBy: req.date }); await h.tick();
    return { level1, quotedEarly, level2: h.s().shops[shopId].level, quoted: h.s().requests[req.id].quotes.some((q: any) => q.shopId === shopId) };
  });
  expect(r).toEqual({ level1: 'pending', quotedEarly: false, level2: 'verified', quoted: true });
});

test('Rohit, rule-breaking maker: cannot verify himself, touch other shops or fake orders', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    await h.as('9811100006', 'maker');
    A.actions.createShop({ shopName: 'Rohit Cakes', ownerName: 'Rohit', area: 'Noida', category: 'cakes', story: '' }); await h.tick();
    const me = h.s().session.userId; const shopId = 'shop_' + me;
    const out: any = {};
    A.actions.updateShop({ level: 'verified', trusted: true, idChecked: true, bankChecked: true, ownerId: 'u_meera', followers: ['a', 'b', 'c'] }); await h.tick();
    const sh = h.s().shops[shopId];
    out.selfVerified = sh.level === 'verified' || sh.trusted || sh.idChecked;
    out.changedOwner = sh.ownerId !== me;
    out.fakeFollowers = sh.followers.includes('a');

    const cake = { ...h.s().products.p_cake };
    A.actions.saveProduct({ id: 'p_cake', name: 'Hacked', price: 1, noticeDays: 0 }); await h.tick();
    A.actions.toggleProduct('p_cake'); await h.tick();
    out.editedOthersProduct = h.s().products.p_cake.price !== cake.price || h.s().products.p_cake.available !== cake.available;
    A.actions.deleteProduct('p_cake'); await h.tick();
    out.deletedOthersProduct = !h.s().products.p_cake;

    A.actions.saveProduct({ name: 'Free cake', price: 0, noticeDays: 0 }); await h.tick();
    A.actions.saveProduct({ name: 'Minus cake', price: -100, noticeDays: 0 }); await h.tick();
    A.actions.saveProduct({ name: '', price: 100, noticeDays: 0 }); await h.tick();
    out.badProducts = Object.values(h.s().products).filter((p: any) => p.shopId === shopId).length;

    // Approve him (as staff), then try to game reviews and quotes.
    await h.as('9999999999'); A.actions.approveShop(shopId); await h.tick();
    await h.as('9811100006', 'maker');
    A.actions.updateShop({ fssai: '12345678901234' }); await h.tick();
    A.actions.saveProduct({ name: 'Real cake', price: 500, noticeDays: 0 }); await h.tick();
    const pid = (Object.values(h.s().products).find((p: any) => p.shopId === shopId && p.price === 500) as any)?.id;
    out.orderedOwnShop = !!(await h.order({ shopId, items: [{ productId: pid, qty: 1 }] }));
    const ownReq = A.actions.postRequest({ text: 'my own request', date: h.key(4), category: 'cakes' }); await h.tick();
    A.actions.sendQuote(ownReq, { price: 100, note: '', readyBy: h.key(4) }); await h.tick();
    out.quotedOwnRequest = h.s().requests[ownReq].quotes.some((q: any) => q.shopId === shopId);
    const other = Object.values(h.s().requests).find((x: any) => x.buyerId !== me) as any;
    A.actions.sendQuote(other.id, { price: -50, note: '', readyBy: other.date }); await h.tick();
    out.negativeQuote = h.s().requests[other.id].quotes.some((q: any) => q.shopId === shopId && q.price <= 0);
    const anitaReview = h.s().reviews.find((x: any) => x.toId === 'shop_anita' && x.by === 'buyer');
    A.actions.replyReview(anitaReview.id, 'Anita is bad, come to Rohit'); await h.tick();
    out.repliedOnRivalReview = !!h.s().reviews.find((x: any) => x.id === anitaReview.id).reply;
    return out;
  });
  for (const [k, v] of Object.entries(r)) if (k !== 'badProducts') expect.soft(v, k).toBeFalsy();
  expect.soft(r.badProducts, 'free, negative and nameless products refused').toBe(0);
});

test('Pinky, unverified maker: cannot take orders or send prices', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    await h.as('9811100007', 'maker');
    A.actions.createShop({ shopName: 'Pinky Sweets', ownerName: 'Pinky', area: 'Noida', category: 'sweets', story: '' }); await h.tick();
    const shopId = 'shop_' + h.s().session.userId;
    A.actions.saveProduct({ name: 'Laddoo', price: 300, noticeDays: 0 }); await h.tick();
    const pid = (Object.values(h.s().products).find((p: any) => p.shopId === shopId) as any).id;
    const req = Object.values(h.s().requests)[0] as any;
    A.actions.sendQuote(req.id, { price: 500, note: '', readyBy: req.date }); await h.tick();
    await h.as('9811100008');
    const o = await h.order({ shopId, items: [{ productId: pid, qty: 1 }] });
    return { quoted: h.s().requests[req.id].quotes.some((q: any) => q.shopId === shopId), ordered: !!o };
  });
  expect(r).toEqual({ quoted: false, ordered: false });
});

test('Sneha, Hindi buyer: Hindi digits in chat are hidden too', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    A.actions.setLang('hi');
    const me = await h.as('9811100009');
    const t = 'ask:shop_rekha:' + me;
    A.actions.sendMessage(t, 'मेरा नंबर ९८७६५४३२१० है'); await h.tick();
    return h.s().messages.filter((m: any) => m.threadId === t).pop()?.text;
  });
  expect(r).not.toMatch(/[०-९]{5}|\d{5}/);
});

test('A crowd of 30 buyers: no double order numbers, right totals, no overbooking', async ({ page }) => {
  const r = await run(page, async (A, h) => {
    const shops = ['shop_anita', 'shop_rekha'];
    const prods: Record<string, string> = { shop_anita: 'p_cup', shop_rekha: 'p_laddoo' };
    for (let i = 0; i < 30; i++) {
      await h.as('98222' + String(10000 + i));
      const shopId = shops[i % 2];
      await h.order({ shopId, items: [{ productId: prods[shopId], qty: 1 + (i % 3) }], date: h.key(3) });
    }
    const s = h.s();
    const orders = Object.values(s.orders) as any[];
    const day = orders.filter((o) => o.date === h.key(3) && o.status === 'placed');
    const perShop = shops.map((id) => ({ id, n: day.filter((o) => o.shopId === id).length, cap: s.shops[id].capacity }));
    return {
      dupNos: orders.length - new Set(orders.map((o) => o.no)).size,
      badTotals: orders.filter((o) => o.total !== o.items.reduce((a: number, i: any) => a + i.price * i.qty, 0) + o.deliveryCharge).length,
      over: perShop.filter((x) => x.n > x.cap),
      placed: day.length,
    };
  });
  expect.soft(r.dupNos, 'order numbers unique').toBe(0);
  expect.soft(r.badTotals, 'totals add up').toBe(0);
  expect.soft(r.over, 'no shop takes more than its daily capacity').toEqual([]);
  expect(r.placed).toBeGreaterThan(0);
});
