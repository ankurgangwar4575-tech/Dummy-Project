import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
});
const page = await (await browser.newContext()).newPage();
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const html = await page.locator('[data-amplify-authenticator]').innerHTML();
console.log(html.slice(0, 4000));
console.log('--- auth-brand count:', await page.locator('.auth-brand').count());
console.log('--- headings:', await page.locator('.amplify-heading').allInnerTexts());
await browser.close();
