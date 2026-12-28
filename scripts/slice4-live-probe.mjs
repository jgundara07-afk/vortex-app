// Reproducible Slice 4 live probe for the palette studio.
// Usage: node scripts/slice4-live-probe.mjs <baseUrl> [evidenceJson] [screenshotDir]
// Requires a running Vortex preview URL and Playwright Chromium (npx playwright install chromium).
// The agent VM's CLI browser lacks libglib-2.0, so the committed transcript was produced through
// the same flow in the preview browser and this script is left for the verifier/CI to rerun.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const base = process.argv[2];
if (!base) {
  console.error('Usage: node scripts/slice4-live-probe.mjs <baseUrl> [evidenceJson] [screenshotDir]');
  process.exit(2);
}
const evidencePath = process.argv[3] || 'docs/design-library/slice4-evidence.json';
const shotDir = process.argv[4] || 'docs/design-library/screenshots';
const roles = ['ground', 'surface', 'ink', 'soft', 'accent', 'line'];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
const out = {};
const hex = (role) => page.locator(`[data-palette-hex="${role}"]`).inputValue();
async function setLocks(target) {
  for (const role of roles) {
    const loc = page.locator(`[data-testid="palette-lock-${role}"]`);
    const pressed = await loc.getAttribute('aria-pressed');
    if ((pressed === 'true') !== target.includes(role)) await loc.click({ noWaitAfter: true });
  }
}

await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-testid="palette-studio"]');
await page.waitForTimeout(500);
out.desktop = await page.evaluate(() => ({
  viewport: { w: innerWidth, h: innerHeight },
  scrollWidth: document.documentElement.scrollWidth,
  scrollHeight: document.documentElement.scrollHeight,
  presets: document.querySelectorAll('[data-testid="palette-preset"]').length,
  count: document.querySelector('[data-testid="palette-count"]')?.textContent,
  swatches: document.querySelectorAll('[data-testid="palette-surface-swatches"] span').length,
  headingColor: getComputedStyle(document.querySelector('.dl-pal__editor h3') || document.querySelector('.dl-pal__editor strong')).color,
  presetText: document.querySelector('[data-testid="palette-current-name"]')?.textContent,
}));
await page.screenshot({ path: join(shotDir, 'slice4-palettes-1440.png') });
await page.screenshot({ path: join(shotDir, 'slice4-palettes-1440-full.png'), fullPage: true });

// Repair regression: ink + accent locked, ink low contrast must report ok:false and keep both hexes.
await page.locator('[data-testid="palette-preset"]').first().click();
await setLocks(['ink', 'accent']);
const accent0 = await hex('accent');
await page.locator('[data-palette-hex="ink"]').fill('#D8D2C6');
await page.locator('[data-testid="palette-repair"]').click({ noWaitAfter: true });
await page.waitForTimeout(150);
out.repairLocked = {
  ok: await page.locator('[data-testid="palette-repair-result"]').getAttribute('data-repair-ok'),
  message: await page.locator('[data-testid="palette-repair-result"]').textContent(),
  ink: await hex('ink'), accent: await hex('accent'), accentBefore: accent0,
  inkPair: await page.locator('[data-contrast-pair="ink-ground"]').getAttribute('data-pass'),
  inkPairText: await page.locator('[data-contrast-pair="ink-ground"]').textContent(),
};

// Custom anchors derive remaining roles from the edited ground only.
await setLocks([]);
await page.locator('[data-testid="palette-preset"]').first().click();
await page.locator('[data-testid="palette-mode-custom"]').click();
const inkBeforeAnchor = await hex('ink');
await page.locator('[data-palette-hex="ground"]').fill('#20242C');
await page.locator('[data-testid="palette-anchors-apply"]').click({ noWaitAfter: true });
await page.waitForTimeout(150);
out.anchors = {
  label: await page.locator('[data-testid="palette-current-name"]').textContent(),
  note: await page.locator('[data-testid="palette-anchor-note"]').textContent(),
  ground: await hex('ground'), ink: await hex('ink'), inkBefore: inkBeforeAnchor, surface: await hex('surface'),
};

// Describe preserves locked ink.
await page.locator('[data-testid="palette-preset"]').first().click();
await setLocks(['ink']);
const inkLocked = await hex('ink');
await page.locator('[data-testid="palette-mode-describe"]').click();
await page.locator('[data-testid="palette-describe-text"]').fill('warm paper with a deep red stamp and black ink');
await page.locator('[data-testid="palette-describe-apply"]').click({ noWaitAfter: true });
await page.waitForTimeout(150);
out.describeLocked = {
  label: await page.locator('[data-testid="palette-current-name"]').textContent(),
  note: await page.locator('[data-testid="palette-describe-note"]').textContent(),
  ink: await hex('ink'), inkBefore: inkLocked,
  repairOk: await page.locator('[data-testid="palette-repair-result"]').getAttribute('data-repair-ok'),
};

// Extract sample preserves locked ground; upload path extracts real local pixels.
await setLocks([]);
await page.locator('[data-testid="palette-preset"]').first().click();
await setLocks(['ground']);
const groundLocked = await hex('ground');
await page.locator('[data-testid="palette-mode-extract"]').click();
await page.locator('[data-testid="palette-extract-sample"]').click({ noWaitAfter: true });
await page.waitForTimeout(150);
out.extractLocked = {
  label: await page.locator('[data-testid="palette-current-name"]').textContent(),
  note: await page.locator('[data-testid="palette-extract-note"]').textContent(),
  ground: await hex('ground'), groundBefore: groundLocked,
};
const fixture = readFileSync('public/references/editorial-print-album-sleeve-brutal-raw.png');
await page.locator('[data-testid="palette-extract-file"]').setInputFiles({ name: 'upload-sample.png', mimeType: 'image/png', buffer: fixture });
await page.waitForTimeout(600);
out.extractFile = {
  label: await page.locator('[data-testid="palette-current-name"]').textContent(),
  note: await page.locator('[data-testid="palette-extract-note"]').textContent(),
};

// Limited refusal with surface locked, success without locks, restore on uncheck, clean exit on edit.
await setLocks([]);
await page.locator('[data-testid="palette-preset"]').first().click();
const surface0 = await hex('surface');
await setLocks(['surface']);
await page.locator('[data-testid="palette-limited"]').click({ noWaitAfter: true });
await page.waitForTimeout(150);
out.limitedRefused = {
  note: await page.locator('[data-testid="palette-limited-result"]').textContent(),
  checked: await page.locator('[data-testid="palette-limited"]').isChecked(),
  surface: await hex('surface'), surfaceBefore: surface0,
};
await setLocks([]);
await page.locator('[data-testid="palette-limited"]').click({ noWaitAfter: true });
await page.waitForTimeout(150);
out.limitedOk = {
  note: await page.locator('[data-testid="palette-limited-result"]').textContent(),
  checked: await page.locator('[data-testid="palette-limited"]').isChecked(),
  surface: await hex('surface'),
};
await page.locator('[data-testid="palette-limited"]').click({ noWaitAfter: true });
await page.waitForTimeout(150);
out.limitedRestored = { surface: await hex('surface'), surfaceBefore: surface0, checked: await page.locator('[data-testid="palette-limited"]').isChecked() };
await page.locator('[data-testid="palette-limited"]').click({ noWaitAfter: true });
await page.waitForTimeout(100);
const limitedSurface = await hex('surface');
await page.locator('[data-palette-hex="accent"]').fill('#0E7490');
await page.waitForTimeout(150);
const afterEdit = {
  surface: await hex('surface'), accent: await hex('accent'),
  checked: await page.locator('[data-testid="palette-limited"]').isChecked(),
  notePresent: await page.locator('[data-testid="palette-limited-result"]').count(),
};
await page.locator('[data-testid="palette-limited"]').click({ noWaitAfter: true });
await page.waitForTimeout(100);
const secondOn = await hex('surface');
await page.locator('[data-testid="palette-limited"]').click({ noWaitAfter: true });
await page.waitForTimeout(100);
const secondOff = { surface: await hex('surface'), checked: await page.locator('[data-testid="palette-limited"]').isChecked() };
out.limitedEditExit = {
  surfaceBefore: surface0, limitedSurface, afterEdit, secondOn, secondOff,
  expectedRestore: afterEdit.surface === surface0 && afterEdit.checked === false && afterEdit.notePresent === 0 && secondOff.surface === surface0 && secondOff.checked === false,
};

// Exports and apply.
await page.locator('[data-testid="palette-export-css"]').click({ noWaitAfter: true });
const css = await page.locator('[data-testid="palette-export-output"]').textContent();
await page.locator('[data-testid="palette-export-json"]').click({ noWaitAfter: true });
const jsonText = await page.locator('[data-testid="palette-export-output"]').textContent();
await page.locator('[data-testid="palette-export-tailwind"]').click({ noWaitAfter: true });
const tw = await page.locator('[data-testid="palette-export-output"]').textContent();
out.exports = {
  cssRoot: css.trim().startsWith(':root'), cssHasGround: css.includes('--color-ground:'),
  jsonColors: Object.keys(JSON.parse(jsonText).colors).length,
  tailwind: tw.includes('theme: { extend: { colors } }'),
};
await page.locator('[data-testid="palette-apply"]').click({ noWaitAfter: true });
out.applied = await page.locator('[data-testid="palette-applied"]').textContent();
await page.locator('[data-testid="palette-preset"]').first().click();

// Mobile viewport.
await page.setViewportSize({ width: 375, height: 812 });
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-testid="palette-studio"]');
await page.waitForTimeout(500);
await page.evaluate(() => { const el = document.querySelector('[data-testid="palette-studio"]'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 12); });
await page.waitForTimeout(250);
await page.screenshot({ path: join(shotDir, 'slice4-palettes-375.png') });
await page.screenshot({ path: join(shotDir, 'slice4-palettes-375-full.png'), fullPage: true });
out.mobile = await page.evaluate(() => ({
  viewport: { w: innerWidth, h: innerHeight },
  scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight,
  presets: document.querySelectorAll('[data-testid="palette-preset"]').length,
  swatches: document.querySelectorAll('[data-testid="palette-surface-swatches"] span').length,
  overflow: document.documentElement.scrollWidth > innerWidth, scrollY: window.scrollY,
}));
out.errors = errors;
writeFileSync(evidencePath, `${JSON.stringify(out, null, 2)}\n`);
await browser.close();
console.log(`wrote ${evidencePath}`);
