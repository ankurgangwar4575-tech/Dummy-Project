import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:5174';
const OUT = 'C:\\Users\\anshk\\Dummy-Project\\.shots';
mkdirSync(OUT, { recursive: true });

const pages = [
  ['home', '/'],
  ['create', '/create'],
  ['join', '/join'],
  ['event', '/event/evt-friends-2026'],
  ['wishlist', '/event/evt-friends-2026/wishlist'],
  ['reveal', '/event/evt-friends-2026/reveal'],
];

const browser = await chromium.launch({ executablePath: EXE, headless: true });

for (const [name, width] of [['360', 360], ['desktop', 1280]]) {
  const ctx = await browser.newContext({
    viewport: { width: Number(width), height: 800 },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  for (const [label, path] of pages) {
    errors.length = 0;
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}\\${name}-${label}.png`, fullPage: true });
    console.log(`${name} ${label}: ${errors.length ? 'ERRORS -> ' + errors.join(' | ') : 'ok'}`);
  }

  // Extra: on desktop, draw the event then flip the reveal card.
  if (name === 'desktop') {
    errors.length = 0;
    await page.goto(BASE + '/event/evt-friends-2026', { waitUntil: 'networkidle' });
    const drawBtn = page.getByRole('button', { name: 'Draw', exact: true });
    if (await drawBtn.count()) {
      await drawBtn.click();
      await page.waitForTimeout(800);
    }
    await page.goto(BASE + '/event/evt-friends-2026/reveal', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const flip = page.locator('.flip-front');
    if (await flip.count()) {
      await flip.click();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}\\desktop-reveal-flipped.png`, fullPage: true });
    }
    console.log(`desktop draw+flip: ${errors.length ? 'ERRORS -> ' + errors.join(' | ') : 'ok'}`);
  }
  await ctx.close();
}

await browser.close();
console.log('done');
