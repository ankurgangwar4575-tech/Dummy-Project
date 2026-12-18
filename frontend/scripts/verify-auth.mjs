import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:5173';
const OUT = 'C:\\Users\\anshk\\Dummy-Project\\.shots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: EXE, headless: true });

for (const [name, width] of [['360', 360], ['desktop', 1280]]) {
  const page = await (await browser.newContext({ viewport: { width: Number(width), height: 800 } })).newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}\\auth-${name}-signin.png`, fullPage: true });

  console.log(`--- ${name} sign-in ---`);
  console.log('brand name:', await page.locator('.auth-brand__name').innerText().catch(() => 'MISSING'));
  console.log('tagline:', await page.locator('.auth-brand__tagline').innerText().catch(() => 'MISSING'));
  console.log('route chip:', await page.locator('.auth-brand__route').innerText().catch(() => 'MISSING'));
  console.log('labels:', await page.locator('.amplify-label').allInnerTexts());
  console.log('username placeholder:', await page.locator('input[name="username"]').getAttribute('placeholder'));

  // go to sign-up
  const signUpLink = page.getByText(/create account|sign up/i).first();
  if (await signUpLink.count()) {
    await signUpLink.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}\\auth-${name}-signup.png`, fullPage: true });
    console.log('sign-up labels:', await page.locator('.amplify-label').allInnerTexts());
    console.log('email placeholder:', await page.locator('input[name="email"]').getAttribute('placeholder').catch(() => 'n/a'));
    console.log('password hint:', await page.locator('[data-amplify-authenticator-signup] .amplify-field:has(input[name="password"])').evaluate((el) => getComputedStyle(el, '::after').content).catch((e) => 'ERR ' + e.message));
  }
  console.log('errors:', errors.length ? errors.join(' | ') : 'none');
  await page.context().close();
}
await browser.close();
