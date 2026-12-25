// V13 slice 4 proof: renders the Galaxy Music Library demo screen from the
// reference pack demo pages and captures 1440 and 375 screenshots.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const demo = resolve(root, 'proof/galaxy-demo');
const out = resolve(root, 'proof/screenshots');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
async function shot(file, name, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`file://${resolve(demo, file)}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
  await page.screenshot({ path: resolve(out, name), fullPage: false });
  const metrics = await page.evaluate(() => ({
    fonts: [...new Set([...document.fonts].filter((font) => font.status === 'loaded').map((font) => `${font.family} ${font.weight}`))],
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  await page.close();
  return { file, name, width, height, errors, ...metrics };
}

const results = [];
for (const [prefix, file] of [['before', 'before.html'], ['after', 'after.html']]) {
  results.push(await shot(file, `${prefix}-1440.png`, 1440, 900));
  results.push(await shot(file, `${prefix}-375.png`, 375, 812));
}
await browser.close();
console.log(JSON.stringify(results, null, 2));
