// Gate 3 proof screenshots: no UI changed this turn; show the current plan screen with the lane off.
import { chromium } from '../node_modules/@playwright/test/index.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'shots', 'compiler-gate3');
mkdirSync(OUT, { recursive: true });
const PORT = process.argv[2] ?? '3001';
const BASE = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const [w, h] of [[1440, 900], [375, 812]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await context.newPage();
  await page.goto(`${BASE}?screen=plan&idea=${encodeURIComponent('a private reading tracker for my own books')}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const body = await page.evaluate(() => document.body.innerText);
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('p, span, div, li')].find((node) => node.children.length === 0 && /Compiler check:/.test(node.textContent ?? ''));
    if (el) el.scrollIntoView({ block: 'center' });
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/${w}-plan-lane-off.png` });
  const line = body.split('\n').find((l) => /Built from Vortex rules|Compiler check:/.test(l)) ?? '';
  console.log(w, 'plan screen shown:', /Your plan is ready/.test(body), '|', line.slice(0, 180));
  await context.close();
}
await browser.close();
