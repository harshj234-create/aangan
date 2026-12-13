import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Accessibility (WCAG 2.1 AA) scan of the main pages, phone and laptop. Run:
// npx playwright test e2e/a11y.spec.ts   (A11Y_REPORT=1 prints every issue instead of failing)
const pages = ['/', '/buy', '/shop/shop_anita', '/request/new', '/bulk', '/legal/privacy', '/legal/terms', '/sign-in'];
const signedIn = ['/chats', '/buy/orders', '/buy/requests', '/buy/account', '/maker/setup'];

async function scan(page: import('@playwright/test').Page, path: string, out: string[]) {
  await page.goto(path);
  await page.waitForTimeout(1500);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  for (const v of r.violations) out.push(`${path} [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(' ')} ${v.nodes[0]?.failureSummary?.split('\n')[1] ?? ''}`);
}

for (const width of [390, 1280]) {
  test(`accessibility at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    const out: string[] = [];
    await page.goto('/'); await page.evaluate(() => localStorage.clear());
    for (const p of pages) await scan(page, p, out);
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
    await page.waitForTimeout(1000);
    for (const p of signedIn) await scan(page, p, out);
    if (process.env.A11Y_REPORT) { console.log(out.join('\n')); return; }
    expect(out, out.join('\n')).toEqual([]);
  });
}
