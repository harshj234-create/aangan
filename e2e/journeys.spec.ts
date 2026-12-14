import { expect, test, type Page } from '@playwright/test';

// Each test starts as a brand-new person: empty storage, intro already seen so it doesn't slow the run.
async function fresh(page: Page, path = '/') {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto(path);
}
const skipIntro = async (page: Page) => {
  // The first-open animation plays once; wait for the welcome screen behind it.
  await expect(page.getByText('Start exploring')).toBeVisible({ timeout: 20_000 });
};

async function signIn(page: Page, name = 'Riya') {
  await page.getByPlaceholder('98765 43210').fill('9876543210');
  await page.getByText('Send code').click();
  await expect(page.getByText(/agree/i).first()).toBeVisible(); // consent is required
  await page.getByRole('checkbox').click();
  await page.getByText('Send code').click();
  const code = page.getByRole('textbox').last();
  await code.fill('111111');
  await expect(page.getByText('That code isn’t right. Try again.')).toBeVisible();
  await code.fill('123456');
  await expect(page.getByText('Create your account').first()).toBeVisible();
  await expect(page.getByText('+91 98765 43210')).toBeVisible(); // the verified number, not editable
  await page.getByLabel('Full name').fill('A');
  await page.getByLabel('Email (optional)').fill('not-an-email');
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page.getByText('Enter your full name.')).toBeVisible();
  await expect(page.getByText('That email doesn’t look right.')).toBeVisible();
  await expect(page.getByText('Enter your 6-digit pincode.')).toBeVisible();
  await expect(page.getByText('Enter your flat or house number.')).toBeVisible();
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Email (optional)').fill('Asha@Example.com');
  await page.getByLabel('Pincode').fill('201014');
  await expect(page.getByText('Aangan is live in your area.')).toBeVisible();
  await expect(page.getByLabel('Area or locality')).toHaveValue('Indirapuram');
  await expect(page.getByLabel('City')).toHaveValue('Ghaziabad');
  await page.getByLabel('Flat or house number').fill('B-1204');
  await page.getByLabel('Society or building').fill('Krishna Vista');
  await page.getByRole('button', { name: 'Create your account' }).click();
  await expect(page.getByText('Create your account')).toHaveCount(0);
}

test('first open: welcome, browse without an account, search', async ({ page }) => {
  await fresh(page);
  await skipIntro(page);
  await page.getByText('Start exploring').click();
  await expect(page).toHaveURL(/\/buy/);
  await expect(page.getByText('Makers near you')).toBeVisible();
  await page.getByPlaceholder(/Cake, blouse/).fill('blouse');
  await expect(page.getByText('Shabnam Stitches')).toBeVisible();
  await expect(page.getByText("Anita's Kitchen")).toHaveCount(0);
});

test('Hindi works from the welcome screen', async ({ page }) => {
  await fresh(page);
  await skipIntro(page);
  await page.getByRole('button', { name: 'हिंदी में बदलें' }).click();
  await expect(page.getByText('देखना शुरू करें').or(page.getByText(/शुरू/).first())).toBeVisible();
});

test('visitor orders a cake: sign-in keeps the basket, order is placed, chat hides numbers', async ({ page }) => {
  await fresh(page);
  await skipIntro(page);
  await page.goto('/shop/shop_anita');
  await page.getByRole('button', { name: 'Add Chocolate truffle cake' }).click();
  await page.getByRole('button', { name: 'One more' }).click();
  await page.getByText(/Review order · ₹1,300/).click();
  await expect(page).toHaveURL(/sign-in/);
  await signIn(page);
  await expect(page).toHaveURL(/order\/new/);
  await expect(page).toHaveURL(/p_cake%22%3A2/); // basket survived sign-in
  await page.getByText(/Place order · ₹1,300/).click();
  await expect(page).toHaveURL(/\/order\/o_/);
  await expect(page.getByText('Order placed')).toBeVisible();

  await page.getByText('Chat', { exact: true }).last().click(); // the shop page underneath has a Chat button too
  await page.getByPlaceholder('Type a message').fill('call 98765 43210 or pay anita@okaxis');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(/call\s+••••••\s+or pay\s+••••••/)).toBeVisible();
  await expect(page.getByText(/98765/)).toHaveCount(0);
});

test('private pages send visitors to sign-in', async ({ page }) => {
  await fresh(page);
  await skipIntro(page);
  await page.goto('/order/new?shopId=shop_anita');
  await expect(page).toHaveURL(/sign-in/);
  await page.goto('/admin');
  await expect(page).not.toHaveURL(/\/admin$/);
});
