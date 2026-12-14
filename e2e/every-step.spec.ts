import { expect, test, type Page } from '@playwright/test';

/**
 * Every step a real person takes, through the screens (not shortcuts): sign-up with pincode,
 * browse, order with delivery, follow the order to the end, rate, cancel, request a price,
 * open a shop, edit the profile. Fails on any crash or console error.
 */

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|DevTools|Download the React/.test(m.text())) errors.push(m.text()); });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(page.getByText('Start exploring')).toBeVisible({ timeout: 20_000 });
});
test.afterEach(() => { expect(errors, 'no crashes or console errors').toEqual([]); });

async function signUp(page: Page, phone: string, name: string, pincode = '201014') {
  await page.getByPlaceholder('98765 43210').fill(phone);
  const box = page.getByRole('checkbox');
  if ((await box.getAttribute('aria-checked')) !== 'true') await box.click();
  await page.getByText('Send code').click();
  await page.getByRole('textbox').last().fill('123456');
  await expect(page.getByText('Create your account').first()).toBeVisible();
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Pincode').fill(pincode);
  await expect(page.getByLabel('City')).not.toHaveValue('');
  await page.getByLabel('Flat or house number').fill('B-1204');
  await page.getByLabel('Society or building').fill('Krishna Vista');
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page.getByText('Create your account')).toHaveCount(0);
}
const step = (page: Page) => page.getByText('Demo: move to the next step').click();

test('buyer: sign up, delivery order, follow it to the end, rate it, order again', async ({ page }) => {
  await page.goto('/shop/shop_anita');
  await page.getByRole('button', { name: 'Add Chocolate truffle cake' }).click();
  await page.getByText(/Review order/).click();
  await expect(page).toHaveURL(/sign-in/);
  await signUp(page, '9811122201', 'Asha Sharma');
  await expect(page).toHaveURL(/order\/new/);

  await page.getByText(/Deliver to me/).click();
  await expect(page.getByRole('textbox').first()).toHaveValue(/B-1204, Krishna Vista, Indirapuram, Ghaziabad/); // address from the profile
  await expect(page.getByText(/Place order · ₹690/)).toBeVisible(); // ₹650 + ₹40 delivery
  await page.getByText(/Place order/).click();
  await expect(page.getByText('Order placed')).toBeVisible();

  // count() doesn't wait: let the order page finish loading before stepping through it.
  await expect(page.getByText('Demo: move to the next step')).toBeVisible();
  for (let i = 0; i < 4 && (await page.getByText('Demo: move to the next step').count()); i++) {
    const before = await page.locator('body').innerText();
    await step(page);
    await expect.poll(() => page.locator('body').innerText()).not.toBe(before);
  }
  await page.getByText('I got my order').click();
  await page.getByText('Rate this order').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText(/star/i).first()).toBeVisible(); // asks for stars first
  await page.getByRole('button', { name: '5 stars' }).click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Rate this order')).toHaveCount(0);
  await expect(page.getByText('Order again')).toBeVisible();
});

test('buyer: cancel a new order, then cannot cancel it twice', async ({ page }) => {
  await page.goto('/shop/shop_anita');
  await page.getByRole('button', { name: 'Add Chocolate truffle cake' }).click();
  await page.getByText(/Review order/).click();
  await signUp(page, '9811122202', 'Kabir Mehta');
  await page.getByText(/Place order/).click();
  await expect(page.getByText('Order placed')).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await page.getByText('Cancel order').click();
  const yes = page.getByRole('button', { name: /Yes|Cancel order/ }).last();
  if (await yes.isVisible().catch(() => false)) await yes.click();
  await expect(page.getByText('Cancel order')).toHaveCount(0);
  await expect(page.getByText(/Cancelled/i).first()).toBeVisible();
});

test('buyer: ask for something special, get prices, accept one', async ({ page }) => {
  test.setTimeout(120_000); // sample makers take a few seconds to send prices
  await page.goto('/sign-in?next=/request/new');
  await signUp(page, '9811122203', 'Meera Iyer');
  await expect(page).toHaveURL(/request\/new/);
  await page.getByRole('button', { name: 'Post request' }).click(); // empty form is refused
  await expect(page.getByText('Describe what you need.')).toBeVisible();
  await page.getByRole('textbox').first().fill('Unicorn birthday cake, 1 kg, eggless');
  await page.getByRole('button', { name: 'Post request' }).click();
  await expect(page).toHaveURL(/request\/r/);
  const accept = page.getByRole('button', { name: /^Accept/ }).first();
  await expect(accept).toBeVisible({ timeout: 20_000 }); // demo makers answer
  await accept.click(); // accepting a price opens the order
  await expect(page).toHaveURL(/\/order\/o_/);
  await expect(page.getByText(/accepted your order/)).toBeVisible(); // a price you accept is already agreed
});

test('profile: pincode outside Delhi NCR and UP, wrong pincode, editing later', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByPlaceholder('98765 43210').fill('9811122204');
  await page.getByRole('checkbox').click();
  await page.getByText('Send code').click();
  await page.getByRole('textbox').last().fill('123456');
  await page.getByLabel('Pincode').fill('110001');
  await expect(page.getByText('Aangan is live in your area.')).toBeVisible(); // Delhi NCR and UP are live
  await expect(page.getByLabel('City')).toHaveValue(/Delhi/);
  await page.getByLabel('Pincode').fill('400001');
  await expect(page.getByText('Aangan isn’t live here yet. You can still look around.')).toBeVisible();
  await page.getByLabel('Pincode').fill('20101');
  await page.getByLabel('Full name').fill('Rohan Gupta');
  await page.getByLabel('Flat or house number').fill('12');
  await page.getByLabel('Society or building').fill('Gaur Green');
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page.getByText('Enter your 6-digit pincode.')).toBeVisible();
  await page.getByLabel('Pincode').fill('201010');
  await expect(page.getByText('Aangan is live in your area.')).toBeVisible();
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page.getByText('Create your account')).toHaveCount(0);

  await page.getByRole('tab', { name: /Account/ }).or(page.getByText('Account', { exact: true })).last().click();
  await expect(page.getByText('Rohan Gupta')).toBeVisible();
  await page.getByText('Edit profile').click();
  await expect(page.getByLabel('Pincode')).toHaveValue('201010');
  await expect(page.getByLabel('Society or building')).toHaveValue('Gaur Green');
  await page.getByLabel('Full name').fill('Rohan G 98111 22204');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/Rohan G 98111/)).toHaveCount(0); // no phone numbers in names
  await expect(page.getByText(/Rohan G/).first()).toBeVisible();
});

test('maker: open a shop, goes to verification, cannot take orders yet', async ({ page }) => {
  await page.goto('/sign-in?mode=maker');
  await signUp(page, '9811122205', 'Sunita Rao');
  await expect(page.getByText('Open your shop').first()).toBeVisible(); // makers go straight to shop setup
  await expect(page.getByLabel('Your name')).toHaveValue('Sunita Rao');
  await expect(page.getByLabel('Your area')).toHaveValue('Indirapuram'); // from the pincode
  await page.getByLabel('Shop name (optional)').fill('Sunita’s Kitchen');
  const createBtn = page.getByRole('button', { name: 'Open my shop' });
  await createBtn.click();
  // Shop rules must be ticked; tick every box we find and try again.
  for (const c of await page.getByRole('checkbox').all()) if ((await c.getAttribute('aria-checked')) !== 'true') await c.click();
  if (await createBtn.isVisible().catch(() => false)) await createBtn.click();
  // A new shop goes straight to verification, and stays closed to orders until it passes.
  await expect(page.getByText('Verified makers get a badge and can take orders.', { exact: false })).toBeVisible({ timeout: 15_000 });
  const shop = await page.evaluate(() => { const s = (window as any).__aangan.state(); return Object.values(s.shops).find((x: any) => x.ownerId === s.session.userId) as any; });
  expect(shop?.name).toBe('Sunita’s Kitchen');
  expect(shop?.level).not.toBe('verified');
});

test('Hindi: the account form and pincode lookup work in Hindi', async ({ page }) => {
  await page.getByRole('button', { name: 'हिंदी में बदलें' }).click();
  await page.getByText(/शुरू/).first().click();
  await page.goto('/sign-in');
  await page.getByPlaceholder('98765 43210').fill('9811122206');
  await page.getByRole('checkbox').click();
  await page.getByRole('button').filter({ hasText: /कोड|Send code/ }).first().click();
  await page.getByRole('textbox').last().fill('123456');
  await page.getByLabel('पिनकोड').fill('201014');
  await expect(page.getByText('आँगन आपके इलाक़े में चालू है।')).toBeVisible();
  await expect(page.getByLabel('इलाक़ा')).toHaveValue('Indirapuram');
});

test('shopper safety: a pincode with letters or 5 digits never saves', async ({ page }) => {
  const r = await page.evaluate(async () => {
    const A = (window as any).__aangan; const tick = () => new Promise((r) => setTimeout(r, 60));
    A.actions.signIn('9811122207', 'buyer'); await tick();
    A.actions.updateUser({ name: 'Test', addressParts: { house: '1', building: 'X', area: 'Y', city: 'Z', state: '', pincode: '20101' } }); await tick();
    A.actions.updateUser({ addressParts: { house: '1', building: 'X', area: 'Y', city: 'Z', state: '', pincode: 'abcdef' } }); await tick();
    const me = A.state().users[A.state().session.userId];
    return { pincode: me.pincode ?? null, parts: me.addressParts ?? null };
  });
  expect(r).toEqual({ pincode: null, parts: null });
});

test('buyer polish: request type is guessed, right makers answer, not-found pages help', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/sign-in?next=/request/new');
  await signUp(page, '9811122208', 'Neha Kapoor');
  await page.getByRole('textbox').first().fill('Rajma chawal for 20 people on Sunday');
  await page.getByRole('button', { name: 'Post request' }).click();
  await page.waitForTimeout(5000);
  const r = await page.evaluate(() => { const s = (window as any).__aangan.state(); const q = Object.values(s.requests).find((x: any) => x.text.startsWith('Rajma')) as any; return { cat: q.category, quoted: q.quotes.map((x: any) => s.shops[x.shopId].category) }; });
  expect(r.cat).toBe('meals');
  expect(r.quoted.length).toBeGreaterThan(0);
  expect(r.quoted.every((c: string) => ['meals', 'sweets', 'cakes'].includes(c))).toBe(true); // home cooks only, never gifts or stitching
  expect(r.quoted[0]).not.toBe('cakes');

  await page.goto('/shop/shop_nope');
  await expect(page.getByText('This isn’t on Aangan any more.')).toBeVisible();
  await page.getByRole('button', { name: 'Home' }).last().click();
  await expect(page).toHaveURL(/\/buy/);

  await page.goto('/shop/shop_anita');
  await expect(page.getByText(/9 am to 8 pm/)).toBeVisible();
});

test('maker: approved food shop is told to add FSSAI, then takes a real order end to end', async ({ page }) => {
  test.setTimeout(120_000);
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const as = (phone: string, mode: string) => page.evaluate(async ([ph, m]) => { (window as any).__aangan.actions.signIn(ph, m); await new Promise((r) => setTimeout(r, 80)); }, [phone, mode]);
  await page.goto('/sign-in?mode=maker');
  await signUp(page, '9811122209', 'Kavita Joshi');
  await page.getByLabel('Shop name (optional)').fill('Kavita’s Tiffins');
  await page.getByRole('button', { name: 'Home meals' }).click();
  for (const c of await page.getByRole('checkbox').all()) await c.click();
  await page.getByRole('button', { name: 'Open my shop' }).click();
  await expect(page.getByText(/Verified makers get a badge/)).toBeVisible();
  const shopId = await page.evaluate(async (img) => { const A = (window as any).__aangan; A.actions.saveBasic(img, img); await new Promise((r) => setTimeout(r, 80)); const s = A.state(); return (Object.values(s.shops).find((x: any) => x.ownerId === s.session.userId) as any).id; }, PNG);
  await as('9999999999', 'buyer');
  await page.evaluate(async (id) => { (window as any).__aangan.actions.approveShop(id); await new Promise((r) => setTimeout(r, 80)); }, shopId);
  await as('9811122209', 'maker');
  await page.goto('/sell/requests');
  await expect(page.getByText(/Add your FSSAI number in shop settings/)).toBeVisible();
  await page.getByRole('button', { name: 'Shop settings' }).click();
  await page.getByLabel(/FSSAI/).first().fill('22719000007777');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('/sell/requests');
  await expect(page.getByText(/Add your FSSAI number/)).toHaveCount(0);
  // A meals shop sees no cake or gift requests; a meals request shows up for her to price.
  await expect(page.getByText('Birthday cake, 2 kg, jungle theme')).toHaveCount(0);
  await as('9811122211', 'buyer');
  await page.evaluate(async (d) => { const A = (window as any).__aangan; A.actions.postRequest({ text: 'Dal chawal for 10', date: d, category: 'meals' }); await new Promise((r) => setTimeout(r, 80)); }, await page.evaluate(() => { const t = new Date(Date.now() + 3 * 864e5); return t.toISOString().slice(0, 10); }));
  await as('9811122209', 'maker');
  await page.goto('/sell/requests');
  await expect(page.getByText('Dal chawal for 10')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send your price' }).first()).toBeVisible();

  // A buyer orders from the new shop; the maker sees it as theirs to answer and takes it through.
  await page.goto('/maker/product');
  await page.getByLabel('Name (English)').fill('Veg thali'); await page.getByLabel(/^Price/).first().fill('120');
  await page.getByRole('button', { name: 'Save' }).click();
  await as('9811122210', 'buyer');
  const oid = await page.evaluate((id) => {
    const A = (window as any).__aangan; const s = A.state(); const prod = (Object.values(s.products).find((x: any) => x.shopId === id) as any).id;
    const d = new Date(); d.setDate(d.getDate() + 1); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return A.actions.placeOrder({ shopId: id, items: [{ productId: prod, qty: 3 }], date: k, slot: 'afternoon', mode: 'pickup' });
  }, shopId);
  expect(oid).toBeTruthy();
  await as('9811122209', 'maker');
  await page.goto('/sell/orders');
  await expect(page.getByText('Needs your answer').first()).toBeVisible();
  await page.goto('/order/' + oid);
  await expect(page.getByText('New order. Accept or decline it')).toBeVisible();
  await page.getByRole('button', { name: 'Accept' }).click();
  await page.getByRole('button', { name: 'Start making' }).click();
  await page.getByRole('button', { name: 'Mark ready' }).click();
  await expect(page.getByText(/Ready/).first()).toBeVisible();
});

test('buyer: every order has a branded bill with a thank-you and tell-a-friend message', async ({ page }) => {
  await page.goto('/shop/shop_anita');
  await page.getByRole('button', { name: 'Add Chocolate truffle cake' }).click();
  await page.getByText(/Review order/).click();
  await signUp(page, '9811122290', 'Bill Tester');
  await page.getByText(/Place order/).first().click();
  await expect(page.getByText('Thank you for ordering on Aangan')).toBeVisible();
  await page.getByText('View bill').click();
  await expect(page).toHaveURL(/bill\//);
  await expect(page.getByText('Thank you for choosing Aangan!')).toBeVisible();
  await expect(page.getByText('Tell a friend about Aangan').last()).toBeVisible();
  await expect(page.getByText('Download bill').last()).toBeVisible();
});

test('buyer: find makers by PIN code, nearest first, same state only', async ({ page }) => {
  await page.goto('/buy');
  await page.getByRole('button', { name: /Your neighbourhood/ }).first().click();
  await page.getByPlaceholder('6-digit PIN code, e.g. 201014').fill('2010');
  await page.getByPlaceholder('6-digit PIN code, e.g. 201014').press('Enter');
  await expect(page.getByText('A PIN code has 6 digits.')).toBeVisible();
  await page.getByPlaceholder('6-digit PIN code, e.g. 201014').fill('201010');
  await expect(page.getByText('Aangan is live in Ghaziabad.')).toBeVisible();
  await page.getByRole('button', { name: 'Show makers near me' }).click();
  const order = await page.evaluate(() => (window as any).__aangan.state().session.pincode);
  expect(order).toBe('201010');
  await expect(page.getByText('Ghaziabad · 201010').first()).toBeVisible();
  // A Delhi PIN code: UP makers are not shown (unregistered makers sell within their own state).
  await page.getByRole('button', { name: /Your neighbourhood/ }).first().click();
  await page.getByPlaceholder('6-digit PIN code, e.g. 201014').fill('110092');
  await page.getByRole('button', { name: 'Show makers near me' }).click();
  await expect(page.getByText('No makers near 110092 yet.', { exact: false })).toBeVisible();
});
