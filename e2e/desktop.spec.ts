import { expect, test, type Page } from '@playwright/test';

// Laptop layout (went live 13 Dec 2026): every page at three laptop widths, no crash, no console
// error, no sideways scroll. Run: npx playwright test -c playwright.desktop.config.ts e2e/desktop.spec.ts
const SHOTS = process.env.SHOTS_DIR;
const signedOut = ['/', '/buy', '/buy?q=cake', '/shop/shop_anita', '/shop/shop_nope', '/request/new', '/bulk', '/legal/privacy', '/legal/terms', '/sign-in', '/chats', '/buy/orders', '/buy/requests', '/buy/account', '/sell', '/admin', '/order/nope', '/no-such-page'];

async function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push('crash: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Download the React DevTools/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  return errors;
}
async function sideways(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

for (const width of [1024, 1280, 1440]) {
  test(`signed-out pages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    const errors = await watch(page);
    const bad: string[] = [];
    for (const path of signedOut) {
      await page.goto(path);
      await page.waitForTimeout(1500);
      const over = await sideways(page);
      if (over > 2) bad.push(`${path} scrolls sideways by ${over}px`);
      const body = await page.locator('body').innerText();
      if (body.trim().length < 20) bad.push(`${path} is blank`);
      if (SHOTS && width === 1280) await page.screenshot({ path: `${SHOTS}/out${path.replace(/[/?=]/g, '_') || '_home'}.png` });
    }
    expect(bad, bad.join('\n')).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('laptop buyer: sign up, ask a maker, numbers hidden, every buyer page opens', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const errors = await watch(page);
  await page.goto('/'); await page.evaluate(() => localStorage.clear());
  await page.goto('/sign-in');
  await page.getByPlaceholder('98765 43210').fill('9876543210');
  await page.getByRole('checkbox').click();
  await page.getByText('Send code').first().click();
  await page.getByRole('textbox').last().fill('123456');
  await page.getByLabel('Full name').fill('Riya Sharma');
  await page.getByLabel('Pincode', { exact: true }).fill('201014');
  await page.getByLabel('Flat or house number').fill('B-1204');
  await page.getByLabel('Society or building').fill('Gaur Green Avenue');
  await page.getByRole('button', { name: 'Create your account' }).click();
  await page.goto('/shop/shop_anita');
  await page.getByLabel('What do you need?').fill('1 kg eggless cake. Call me 9876543210');
  await page.getByText('Send to Anita').click();
  await expect(page).toHaveURL(/\/chat\/ask/);
  await expect(page.getByText('Call me ••••••').first()).toBeVisible();
  for (const path of ['/chats', '/request/new', '/buy/orders', '/buy/requests', '/buy/account', '/maker/setup']) {
    await page.goto(path);
    await page.waitForTimeout(1000);
    expect(await sideways(page), `${path} scrolls sideways`).toBeLessThanOrEqual(2);
  }
  expect(errors).toEqual([]);
});
