// Captures the changed screens at 1440x900 and 375x812 from the local dev server.
// Usage: node scripts/lane-capture.mjs http://127.0.0.1:5173
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] || 'http://127.0.0.1:5173';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs/live-verdict/screens');
mkdirSync(out, { recursive: true });
const idea = encodeURIComponent('Private galaxy music library');
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
const problems = [];

async function shoot(page, name) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
  if (errors.length) problems.push(`${name}: ${errors.join(' | ')}`);
}

for (const [label, viewport] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', (error) => consoleErrors.push(String(error)));

  await page.goto(`${base}/?screen=look&demo=1&idea=${idea}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="direction-studio"]');
  await shoot(page, `look-${label}`);

  await page.goto(`${base}/?screen=library&tab=references&demo=1&idea=${idea}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="design-library"]');
  // Scroll through once so every lazy real image loads before the full-page shot.
  await page.evaluate(async () => {
    const step = Math.max(400, window.innerHeight - 100);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    window.scrollTo(0, 0);
    await new Promise((resolve) => setTimeout(resolve, 400));
  });
  await shoot(page, `references-${label}`);

  await page.goto(`${base}/?screen=build&demo=1&idea=${idea}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="provider-cards"]');
  await shoot(page, `build-${label}`);

  await page.goto(`${base}/?screen=question&demo=1&idea=${idea}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="v14-question"]');
  for (let i = 0; i < 9; i += 1) {
    const id = await page.getAttribute('[data-testid="v14-question"]', 'data-question-id');
    if (id === 'specifics') break;
    const text = page.locator('[data-testid="v14-question"] textarea, [data-testid="v14-question"] input[type="text"]').first();
    if (await text.count()) await text.fill('A calm booking page with three clear slots.');
    const next = page.locator('[data-testid="v14-question-next"]');
    if (await next.count()) await next.click();
    await page.waitForTimeout(150);
  }
  await shoot(page, `question-q10-${label}`);
  if (consoleErrors.length) problems.push(`${label} console: ${consoleErrors.slice(0, 3).join(' | ')}`);
  await context.close();
}
await browser.close();
console.log(`screens written to ${out}`);
if (problems.length) { console.log('problems:', problems.join('\n')); process.exitCode = 1; }
