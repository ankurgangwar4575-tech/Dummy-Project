import { chromium } from 'playwright-core';

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:5174';

const browser = await chromium.launch({ executablePath: EXE, headless: true });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();

await page.goto(BASE + '/', { waitUntil: 'networkidle' });
console.log('hero h2:', await page.locator('.hero h2').innerText());
console.log('hero tagline:', await page.locator('.hero .tagline').innerText());
console.log('steps:', await page.locator('.step').count());
console.log('hero buttons:', await page.locator('.hero .btn').allInnerTexts());

await page.goto(BASE + '/event/evt-friends-2026', { waitUntil: 'networkidle' });
console.log('badge:', await page.locator('.badge').innerText());
console.log('avatars:', await page.locator('.avatar').count());
console.log('copy btn:', await page.locator('.copy-btn').innerText());
await page.locator('.copy-btn').click();
await page.waitForTimeout(300);
console.log('copy btn after:', await page.locator('.copy-btn').innerText());

// draw then check reveal flip + chips
const drawBtn = page.getByRole('button', { name: 'Draw', exact: true });
if (await drawBtn.count()) await drawBtn.click();
await page.waitForTimeout(600);
await page.goto(BASE + '/event/evt-friends-2026/reveal', { waitUntil: 'networkidle' });
console.log('flip front text:', (await page.locator('.flip-front h2').innerText()).trim());
await page.locator('.flip-front').click();
await page.waitForTimeout(400);
console.log('flipped:', await page.locator('.flip-card').evaluate((el) => el.className));
console.log('receiver:', await page.locator('.receiver').innerText());
console.log('chips:', await page.locator('.chip').allInnerTexts());
console.log('confetti pieces:', await page.locator('.confetti-piece').count());

await browser.close();
