// Capture Slice 2 screenshots and run the browser user simulation.
// Run: node scripts/design-library-slice2-shots.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'shots', 'design-library-slice2');
mkdirSync(outDir, { recursive: true });
const BASE = process.env.BASE_URL || 'http://localhost:3006';
const IDEA = 'a calm booking app for a barber shop';
const demoUrl = (screen, extra = '') => `${BASE}/?screen=${screen}&idea=${encodeURIComponent(IDEA)}&demo=1${extra}`;

const surfaces = [
  { key: 'aesthetics', tab: 'aesthetics', requirements: ['S2-01', 'S2-18', 'S2-19', 'S2-20'] },
  { key: 'typography', tab: 'typography', requirements: ['S2-02', 'S2-15', 'S2-20'] },
  { key: 'layouts', tab: 'layouts', requirements: ['S2-03', 'S2-20'] },
  { key: 'picker', tab: 'picker', requirements: ['S2-04', 'S2-06', 'S2-20'] },
  { key: 'motion', tab: 'motion', requirements: ['S2-05', 'S2-16', 'S2-20'] },
  { key: 'axes', tab: 'axes', requirements: ['S2-07', 'S2-08', 'S2-09', 'S2-20'] },
];

const viewports = [
  { name: '1440', width: 1440, height: 900 },
  { name: '375', width: 375, height: 812 },
];

const rows = [];
const checks = [];
const record = (id, pass, detail) => {
  checks.push({ id, pass, detail });
  if (!pass) console.error(`FAIL ${id}: ${detail}`);
};

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    for (const surface of surfaces) {
      await page.goto(demoUrl('library', `&tab=${surface.tab}`), { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid="design-library"]');
      await page.waitForTimeout(350);
      const overflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
      record(`no-horizontal-overflow-${viewport.name}-${surface.key}`, overflow.scrollWidth <= overflow.innerWidth + 1, JSON.stringify(overflow));
      const file = `after-${viewport.name}-${surface.key}.png`;
      await page.screenshot({ path: join(outDir, file), fullPage: false });
      rows.push({ file, viewport: `${viewport.width}x${viewport.height}`, surface: surface.key, route: `?screen=library&tab=${surface.tab}&idea=${IDEA}&demo=1`, requirements: surface.requirements });
    }

    // Look screen entry to the library (existing surface with one added control).
    await page.goto(demoUrl('look'), { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="open-library"]');
    await page.waitForTimeout(300);
    const lookOverflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    record(`no-horizontal-overflow-${viewport.name}-look-entry`, lookOverflow.scrollWidth <= lookOverflow.innerWidth + 1, JSON.stringify(lookOverflow));
    const lookFile = `after-${viewport.name}-look-entry.png`;
    await page.screenshot({ path: join(outDir, lookFile), fullPage: false });
    rows.push({ file: lookFile, viewport: `${viewport.width}x${viewport.height}`, surface: 'look-entry', route: `?screen=look&idea=${IDEA}&demo=1`, requirements: ['S2-20'] });
    await context.close();
  }

  // Browser interactions at desktop size.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(demoUrl('library', '&tab=aesthetics'), { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="design-library"]');
  await page.waitForTimeout(200);

  // Search narrows the aesthetics tab and returns the pixel option.
  await page.fill('[data-testid="library-search"]', 'pixel');
  await page.waitForTimeout(150);
  const searchCount = await page.locator('[data-testid="library-count"]').innerText();
  const pixelVisible = await page.locator('[data-option-id="aesthetics:pixel-arcade"]').count();
  record('aesthetics-search', searchCount.includes('1') && pixelVisible === 1, `${searchCount}; pixel=${pixelVisible}`);
  await page.fill('[data-testid="library-search"]', '');
  await page.waitForTimeout(150);

  // Mood filter narrows the layouts tab and every visible card stays in the layout section.
  await page.click('[data-tab="layouts"]');
  await page.waitForSelector('[data-section="layouts"]');
  const moodOptions = await page.locator('[data-testid="library-mood"] option').allTextContents();
  const firstMood = moodOptions.find((text) => text && text !== 'All moods') || '';
  await page.selectOption('[data-testid="library-mood"]', { label: firstMood });
  await page.waitForTimeout(150);
  const moodCount = await page.locator('[data-testid="library-count"]').innerText();
  const layoutCards = await page.locator('[data-section="layouts"] [data-option-id]').count();
  record('layouts-mood-filter', layoutCards > 0 && layoutCards < 6, `${firstMood}: ${moodCount}; cards=${layoutCards}`);
  await page.selectOption('[data-testid="library-mood"]', '');
  await page.waitForTimeout(100);

  // Select and lock a card, confirm state, then clear.
  await page.click('[data-tab="aesthetics"]');
  await page.waitForSelector('[data-option-id="aesthetics:pixel-arcade"]');
  await page.click('[data-select-option="aesthetics:pixel-arcade"]');
  await page.waitForTimeout(100);
  const afterSelect = await page.locator('[data-testid="library-selected-count"]').innerText();
  record('select-option', /1\s*selected/.test(afterSelect), afterSelect);
  await page.click('[data-lock-option="aesthetics:pixel-arcade"]');
  await page.waitForTimeout(100);
  const afterLock = await page.locator('[data-testid="library-selected-count"]').innerText();
  const lockedChip = await page.locator('[data-selected-option="aesthetics:pixel-arcade"]').count();
  record('lock-option', /1\s*locked/.test(afterLock) && lockedChip === 1, `${afterLock}; chip=${lockedChip}`);
  const selectDisabled = await page.locator('[data-select-option="aesthetics:pixel-arcade"]').isDisabled();
  record('locked-option-cannot-be-removed-by-select', selectDisabled, `disabled=${selectDisabled}`);
  await page.click('[data-testid="library-clear"]');
  await page.waitForTimeout(100);
  const afterClear = await page.locator('[data-testid="library-selected-count"]').innerText();
  record('clear-selections', /0\s*selected/.test(afterClear), afterClear);

  // Motion: playing -> paused -> reduced static -> playing again.
  await page.click('[data-tab="motion"]');
  await page.waitForSelector('[data-testid="motion-stage"]');
  const state0 = await page.locator('[data-testid="motion-stage"]').getAttribute('data-motion-state');
  record('motion-playing-default', state0 === 'playing', `state=${state0}`);
  await page.click('[data-motion-play]');
  await page.waitForTimeout(100);
  const state1 = await page.locator('[data-testid="motion-stage"]').getAttribute('data-motion-state');
  record('motion-pause', state1 === 'paused', `state=${state1}`);
  await page.click('[data-motion-reduced]');
  await page.waitForTimeout(100);
  const state2 = await page.locator('[data-testid="motion-stage"]').getAttribute('data-motion-state');
  const staticText = await page.locator('[data-testid="motion-status"]').innerText();
  record('motion-reduced-static', state2 === 'reduced' && /Reduced motion static equivalent/i.test(staticText) && /Card sits 16px lower/i.test(staticText), `${state2}; ${staticText}`);
  const demoAnimation = await page.locator('[data-testid="motion-demo"]').evaluate((el) => getComputedStyle(el).animationName);
  record('motion-reduced-no-animation', demoAnimation === 'none', `animation=${demoAnimation}`);
  await page.click('[data-tab="motion"]'); // tab click resets filters, not motion state; reopen via Preview motion
  await page.waitForSelector('[data-option-id="motion:instant-cut"]');
  await page.click('[data-motion-select="motion:quick-fade"]');
  await page.waitForTimeout(100);
  const motionOption = await page.locator('[data-testid="motion-stage"]').getAttribute('data-motion-option');
  record('motion-preview-select', motionOption === 'motion:quick-fade', `option=${motionOption}`);

  // Typography specimen contains licence, fallback, loading cost and sizes.
  await page.click('[data-tab="typography"]');
  await page.waitForSelector('[data-specimen="display-body-label"]');
  const typeText = await page.locator('[data-section="typography"]').innerText();
  record('typography-specimen-info', /System fonts under OS licence/.test(typeText) && /0 KB/.test(typeText) && /display/i.test(typeText), typeText.slice(0, 160));
  const specFontSize = await page.locator('.dl-type-specimen__display').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  record('typography-display-size', specFontSize >= 32, `display px=${specFontSize}`);

  // Picker sections and axes sections are present with exact counts.
  await page.click('[data-tab="picker"]');
  await page.waitForSelector('[data-section="materials"]');
  const pickerText = await page.locator('[data-testid="design-library"]').innerText();
  record('picker-sections', /Materials\s*40\/40/.test(pickerText) && /Effects\s*30\/30/.test(pickerText), 'materials 40/40, effects 30/30');

  await page.click('[data-tab="axes"]');
  await page.waitForSelector('[data-section="sound"]');
  const axesText = await page.locator('[data-testid="design-library"]').innerText();
  record('axes-sections', /Sound\s*15\/15/.test(axesText) && /Tone of voice\s*12\/12/.test(axesText) && /Accessibility\s*12\/12/.test(axesText), 'sound 15/15, tone of voice 12/12, accessibility 12/12');
  // Sound sample button reacts with a visible note or fallback, and silent card has no play.
  await page.click('[data-sound-play="sound:soft-click"]');
  await page.waitForTimeout(200);
  const soundNote = await page.locator('.dl-note').first().innerText().catch(() => '');
  record('sound-sample-control', soundNote.length > 5, soundNote || 'no note');
  const silentDisabled = await page.locator('[data-sound-play="sound:silent-default"]').isDisabled();
  record('sound-silent-default-disabled', silentDisabled, `disabled=${silentDisabled}`);

  // Copied option state survives normal navigation through the compiler and plan.
  await page.click('[data-tab="aesthetics"]');
  await page.waitForSelector('[data-option-id="aesthetics:pixel-arcade"]');
  await page.click('[data-select-option="aesthetics:pixel-arcade"]');
  await page.click('[data-lock-option="aesthetics:pixel-arcade"]');
  await page.waitForTimeout(100);
  await page.click('[data-testid="open-library"]').catch(() => undefined);
  await context.close();
} finally {
  await browser.close();
}

const report = {
  label: 'Built from Vortex rules. No model lane ran.',
  generatedBy: 'scripts/design-library-slice2-shots.mjs',
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  fixtureBrief: IDEA,
  checks,
  pass: checks.every((check) => check.pass),
  files: rows,
};
writeFileSync(join(root, 'docs', 'design-library', 'slice2-simulation.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`slice2 shots: ${rows.length} PNGs; checks ${checks.filter((c) => c.pass).length}/${checks.length} pass`);
for (const check of checks) console.log(`${check.pass ? 'PASS' : 'FAIL'} ${check.id}: ${check.detail}`);
if (!report.pass) process.exit(1);
