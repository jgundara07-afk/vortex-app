// Fresh V4 screenshots and browser checks. Runs the real flow in Chromium:
// idea -> read -> linted prompt -> stream edit -> accept -> lint fail -> one-click fix.
// Usage: node scripts/v2-shots.mjs  (BASE=http://... default http://127.0.0.1:3001)
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { EXAMPLES } from '../src/v3/extract.ts';

const BASE = process.env.BASE || 'http://127.0.0.1:3001';
const OUT = resolve('docs/screenshots/v4');
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];
const report = {};

async function loadAllImages(page) {
  await page.evaluate(async () => {
    await new Promise((done) => {
      let y = 0;
      const step = () => {
        y += 650;
        window.scrollTo(0, y);
        if (y < document.documentElement.scrollHeight + 400) setTimeout(step, 35);
        else {
          window.scrollTo(0, 0);
          setTimeout(done, 250);
        }
      };
      step();
    });
  });
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every((img) => img.complete), null, { timeout: 30000 });
}

async function stats(page, label) {
  await loadAllImages(page);
  const info = await page.evaluate(() => {
    const text = (sel) => document.querySelector(sel)?.textContent ?? '';
    const prompt = text('[data-testid="prompt"]');
    const copy = document.querySelector('#v4-copy-prompt');
    const download = document.querySelector('#v4-download-prompt');
    const cli = text('#v4-cli-line');
    const cards = [...document.querySelectorAll('.v2-card')];
    const names = [...document.querySelectorAll('.v2-card__name')].map((el) => el.textContent);
    return {
      promptChars: prompt.length,
      promptWords: prompt.split(/\s+/).filter(Boolean).length,
      hasTokens: /Colour tokens: ground #[0-9A-Fa-f]{6}/.test(prompt),
      hasAntiSlop: prompt.includes('Anti-slop law'),
      hasScreenshotLoop: prompt.includes('Screenshot delta loop'),
      hasStack: prompt.includes('Recipe box:'),
      hasCard: prompt.includes('Reference:'),
      lintMeta: text('[data-testid="lint-meta"]').trim(),
      rules: document.querySelectorAll('.v4-rule').length,
      failedRules: document.querySelectorAll('.v4-rule.is-fail').length,
      copyDisabled: copy ? copy.disabled : null,
      downloadDisabled: download ? download.disabled : null,
      lockVisible: Boolean(document.querySelector('[data-testid="copy-lock"]')),
      cli,
      cliLooksReal: /^node bin\/vortex\.mjs ".+" --tool (opencode|claude|codex|freebuff|chat) --out \.vortex$/.test(cli),
      deltas: document.querySelectorAll('.v4-delta').length,
      pending: document.querySelectorAll('.v4-delta.is-pending').length,
      diffAdds: document.querySelectorAll('.v4-diff .v4-diffline.is-add, .v4-diffline.is-add').length,
      diffDels: document.querySelectorAll('.v4-diffline.is-del').length,
      corrected: document.querySelectorAll('.v4-corrected code').length,
      cards: cards.length,
      cardImages: document.querySelectorAll('.v2-card img').length,
      brokenImages: [...document.querySelectorAll('img')].filter((img) => !img.complete || img.naturalWidth === 0).length,
      topCards: names.slice(0, 3),
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      fullHeight: document.documentElement.scrollHeight,
    };
  });
  report[label] = info;
  console.log(label, JSON.stringify(info));
  return info;
}

async function shot(page, name, { full = true } = {}) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelectorAll('.v4-changes, .v4-lint, .v4-prompt').forEach((el) => {
      el.scrollTop = 0;
    });
  });
  await page.locator('#v2-idea').evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(OUT, `${name}-fold.png`), fullPage: false });
  if (full) {
    await loadAllImages(page);
    await page.waitForTimeout(200);
    await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: true, scale: 'css' });
  }
}

async function openFlow(width, height, ideaText, tag) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, acceptDownloads: true });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${tag}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`${tag}: ${err.message}`));
  await page.goto(`${BASE}/?shot=${Date.now()}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.localStorage.removeItem('vortex.v2.state'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#v2-idea').fill(ideaText);
  await page.getByRole('button', { name: 'Read idea' }).click();
  await page.locator('[data-testid="prompt"]').waitFor({ timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll('.v4-rule').length === 11, null, { timeout: 15000 });
  await page.locator('#v2-idea').evaluate((el) => {
    el.scrollTop = 0;
  });
  return { context, page };
}

async function applyEdit(page, text) {
  await page.locator('#v4-edit-input').fill(text);
  await page.locator('#v4-apply-edit').click();
  await page.locator('.v4-delta.is-pending').waitFor({ timeout: 15000 });
}

// 1) Desktop: barber idea -> accepted stream edit -> all checks pass -> copy + download proof.
{
  const { context, page } = await openFlow(1440, 900, EXAMPLES[0].text, '1440');
  const before = await stats(page, '1440-read');
  await applyEdit(page, 'add SMS reminder 24 hours before each booking');
  const pendingInfo = await stats(page, '1440-pending-edit');
  await page.locator('#v4-accept-edit').click();
  await page.locator('.v4-delta.is-pending').waitFor({ state: 'detached', timeout: 5000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="lint-meta"]')?.textContent?.includes('ALL 11 PASS'), null, { timeout: 8000 });
  const after = await stats(page, '1440-accepted-edit');
  await page.locator('#v4-copy-prompt').click();
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  const copiedOk = clip.includes('Vortex build prompt') && clip.includes('SMS reminder 24 hours before each booking');
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator('#v4-download-prompt').click()]);
  download.suggestedFilename();
  const downloadName = download.suggestedFilename();
  report.copyAndDownload = { copiedOk, downloadName, beforeCopyDisabled: before.copyDisabled, pendingCopyDisabled: pendingInfo.copyDisabled, pendingLock: pendingInfo.lockVisible, afterCopyDisabled: after.copyDisabled };
  console.log('copyAndDownload', JSON.stringify(report.copyAndDownload));
  await shot(page, '1440');

  // 2) Lint failure from a vague edit, one-click fix, corrected text, copy unlocked.
  await applyEdit(page, 'make it feel modern and sleek');
  await page.waitForFunction(() => document.querySelectorAll('.v4-rule.is-fail').length === 1, null, { timeout: 8000 });
  const failInfo = await stats(page, '1440-lint-fail');
  await shot(page, '1440-lint-fail', { full: false });
  await page.locator('[data-fix="no-vague-adjective"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="lint-meta"]')?.textContent?.includes('ALL 11 PASS'), null, { timeout: 8000 });
  const fixedInfo = await stats(page, '1440-fixed');
  const correctedText = await page.locator('[data-corrected="no-vague-adjective"]').innerText();
  report.fix = { failedRule: failInfo.failedRules, copyLockedOnFail: failInfo.copyDisabled && failInfo.lockVisible, correctedVisible: fixedInfo.corrected > 0, correctedHasTokens: /ground #[0-9A-Fa-f]{6}/.test(correctedText), copyUnlockedAfterFix: fixedInfo.copyDisabled === false };
  console.log('fix', JSON.stringify(report.fix));
  await shot(page, '1440-fixed', { full: false });
  await context.close();
}

// 3) Revert proof: pending edit can be reverted back to the exact earlier prompt.
{
  const { context, page } = await openFlow(1440, 900, EXAMPLES[0].text, 'revert');
  const beforePrompt = await page.locator('[data-testid="prompt"]').innerText();
  await applyEdit(page, 'rename to Comb Studio');
  const changedPrompt = await page.locator('[data-testid="prompt"]').innerText();
  await page.locator('#v4-revert-edit').click();
  await page.locator('.v4-delta.is-pending').waitFor({ state: 'detached', timeout: 5000 });
  const revertedPrompt = await page.locator('[data-testid="prompt"]').innerText();
  report.revert = { changed: changedPrompt !== beforePrompt, restored: revertedPrompt === beforePrompt, deltas: await page.locator('.v4-delta').count() };
  console.log('revert', JSON.stringify(report.revert));
  await context.close();
}

// 4) Mobile 375: same flow with accepted edit, then lint fail + fix.
{
  const { context, page } = await openFlow(375, 812, EXAMPLES[0].text, '375');
  await stats(page, '375-read');
  await applyEdit(page, 'rename to Comb Studio');
  await page.locator('#v4-accept-edit').click();
  await page.locator('.v4-delta.is-pending').waitFor({ state: 'detached', timeout: 5000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="lint-meta"]')?.textContent?.includes('ALL 11 PASS'), null, { timeout: 8000 });
  await stats(page, '375-accepted-edit');
  await shot(page, '375');
  await applyEdit(page, 'make it feel modern and sleek');
  await page.waitForFunction(() => document.querySelectorAll('.v4-rule.is-fail').length === 1, null, { timeout: 8000 });
  await page.locator('[data-fix="no-vague-adjective"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="lint-meta"]')?.textContent?.includes('ALL 11 PASS'), null, { timeout: 8000 });
  await stats(page, '375-fixed');
  await shot(page, '375-fixed', { full: false });
  await context.close();
}

// 5) Same library ranked for a different idea (music) still works.
{
  const { context, page } = await openFlow(1440, 900, 'A music app with playlists, albums and streaming for independent artists.', '1440-music');
  await stats(page, '1440-music');
  await shot(page, '1440-music');
  await context.close();
}

await browser.close();
if (errors.length > 0) {
  console.error('Console errors:', errors);
  process.exit(1);
}
