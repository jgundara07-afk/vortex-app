#!/usr/bin/env node
// Captures V14-A10 labelled stub-run evidence at 1440x900 and 375x812.
// Demo only. No live agent, model or project folder is used. A10 stays PARTIAL.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const OUT = resolve('docs/v14/screenshots');
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];
const results = [];
try {
  for (const [width, height] of [[1440, 900], [375, 812]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('console', (message) => { if (message.type() === 'error') errors.push(`${width}: console: ${message.text()}`); });
    page.on('pageerror', (error) => errors.push(`${width}: pageerror: ${error.message}`));
    const idea = encodeURIComponent('a private galaxy music library');
    await page.goto(`${BASE}/?screen=stub-run&demo=1&idea=${idea}`, { waitUntil: 'networkidle' });
    for (const id of ['a10-stub-run', 'a10-demo-label', 'a10-percent', 'a10-open-percent', 'a10-stages', 'a10-log', 'a10-checkpoint', 'a10-blocked', 'a10-decision', 'a10-modes']) {
      await page.locator(`[data-testid="${id}"]`).waitFor({ state: 'visible', timeout: 15000 });
    }
    // Prove auto/manual and decision states react without a live run.
    await page.locator('[data-testid="a10-mode-manual"]').click();
    const manual = await page.locator('[data-testid="a10-mode-copy"]').textContent();
    await page.locator('[data-testid="a10-mode-auto"]').click();
    const auto = await page.locator('[data-testid="a10-mode-copy"]').textContent();
    await page.locator('[data-testid="a10-sendback"]').click();
    const afterDecision = await page.locator('[data-testid="a10-decision"]').textContent();
    await page.locator('[data-testid="a10-decision"] button', { hasText: 'Reset decision' }).click();
    const info = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
      demo: document.querySelector('[data-testid="a10-demo-label"]')?.textContent?.trim(),
      percent: document.querySelector('[data-testid="a10-percent"]')?.textContent?.trim(),
      stages: document.querySelectorAll('[data-testid="a10-stages"] li').length,
      logLines: document.querySelectorAll('[data-testid="a10-log"] li').length,
    }));
    if (info.sw > info.iw) errors.push(`${width}: sideways overflow ${info.sw} > ${info.iw}`);
    if (manual !== 'Manual: each stage waits for your approval before the next stage starts.') errors.push(`${width}: manual copy mismatch`);
    if (!auto?.startsWith('Auto:')) errors.push(`${width}: auto copy mismatch`);
    if (!afterDecision?.includes('Change noted in the demo state.')) errors.push(`${width}: decision state mismatch`);
    if (!info.demo?.includes('No live agent, model or project folder is used.')) errors.push(`${width}: demo label missing`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    if (info.sh > info.ih) errors.push(`${width}: page height ${info.sh} exceeds viewport ${info.ih}`);
    const file = `docs/v14/screenshots/a10-stub-run-${width}x${height}.png`;
    await page.screenshot({ path: resolve(file), fullPage: false });
    results.push({ viewport: `${width}x${height}`, file, ...info, fitsHeight: info.sh <= info.ih });
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ shots: results, errors }, null, 2));
if (errors.length) process.exit(1);
