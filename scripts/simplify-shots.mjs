// Simplification pass browser proof and screenshots.
// Checks order, collapsed acceptance, top 6 large look cards + show all 71, one primary action per state,
// no dot punctuation, no placeholder text, idea-derived stream edit example, full assumptions text.
// Usage: node scripts/simplify-shots.mjs  (BASE=http://... default http://127.0.0.1:3001)
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { EXAMPLES } from '../src/v3/extract.ts';

const BASE = process.env.BASE || 'http://127.0.0.1:3001';
const OUT = resolve('docs/screenshots/simplify');
await mkdir(OUT, { recursive: true });

const BARBER = EXAMPLES[0].text;
const MUSIC = 'A music app with playlists, albums and streaming for independent artists.';
const FORBIDDEN = ['Product name', 'What done looks like', 'Untitled build', 'Main capture', 'Who uses it', 'What it does'];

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
        if (y < document.documentElement.scrollHeight + 400) setTimeout(step, 30);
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

async function stats(page) {
  return page.evaluate((forbidden) => {
    const text = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top + window.scrollY), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height) };
    };
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    };
    const sectionIds = ['#v2-idea-label', '#v2-assume-label', '#v2-design-label', '#v2-stack-label', '#v2-prompt-label', '#v4-changes-label', '#v4-lint-label'];
    const order = sectionIds.map((id) => ({ label: text(id), top: Math.round(document.querySelector(id)?.getBoundingClientRect().top + window.scrollY) }));
    const bodyText = document.body.innerText;
    const cards = [...document.querySelectorAll('.v2-card')];
    const nameBad = cards.filter((card) => {
      const el = card.querySelector('.v2-card__line');
      const style = window.getComputedStyle(el);
      return el.scrollHeight > el.clientHeight + 1 || style.webkitLineClamp !== 'none' || style.textOverflow === 'ellipsis';
    }).length;
    const nameEllipsis = cards.filter((card) => {
      const el = card.querySelector('.v2-card__name');
      const style = window.getComputedStyle(el);
      return style.textOverflow === 'ellipsis' || style.whiteSpace === 'nowrap';
    }).length;
    const textareas = [...document.querySelectorAll('.v2-assume textarea')].map((el) => ({
      id: el.id,
      value: el.value,
      clipped: el.scrollHeight > el.clientHeight + 1,
      ellipsis: window.getComputedStyle(el).textOverflow === 'ellipsis',
      rows: Math.round(el.getBoundingClientRect().height),
    }));
    const ruleDetails = [...document.querySelectorAll('.v4-rule__details')];
    const openMatched = [...document.querySelectorAll('.v4-rule')].filter((el) => el.querySelector('details')?.open && el.querySelector('.v4-rule__matched')).length;
    const primary = [...document.querySelectorAll('.v2-btn--primary')].filter(visible).map((el) => el.textContent.replace(/\s+/g, ' ').trim());
    const cardsRect = rect('.v2-design .v2-cards');
    const mainRect = rect('main');
    const startRun = document.querySelector('#v5-start-run');
    return {
      order,
      orderOk: order.every((item, index) => item.top > 0 && (index === 0 || item.top > order[index - 1].top)),
      labels: order.map((item) => item.label),
      forbiddenVisible: forbidden.filter((word) => bodyText.includes(word)),
      dots: (bodyText.match(/·/g) ?? []).length,
      primary,
      primaryCount: primary.length,
      cards: cards.length,
      cardLinesTruncated: nameBad,
      cardNamesEllipsis: nameEllipsis,
      subtextSample: cards[0]?.querySelector('.v2-card__line')?.textContent ?? '',
      textareas,
      textareasClipped: textareas.filter((item) => item.clipped || item.ellipsis || !item.value).length,
      showAll: text('#v2-show-all'),
      editPlaceholder: document.querySelector('#v4-edit-input')?.getAttribute('placeholder') ?? '',
      lintMeta: text('[data-testid="lint-meta"]'),
      lintSummary: text('[data-testid="lint-summary"]'),
      rules: document.querySelectorAll('.v4-rule').length,
      failedRules: document.querySelectorAll('.v4-rule.is-fail').length,
      ruleDetailsOpen: ruleDetails.filter((el) => el.open).length,
      openMatched,
      startRunPresent: Boolean(startRun),
      startRunDisabled: startRun ? startRun.disabled : null,
      cardsRect,
      mainRect,
      usesFullWidth: Boolean(cardsRect && mainRect && Math.abs(cardsRect.right - mainRect.right) < 40 && cardsRect.width > 900),
      brokenImages: [...document.querySelectorAll('img')].filter((img) => img.complete && img.naturalWidth === 0).length,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      fullHeight: document.documentElement.scrollHeight,
    };
  }, FORBIDDEN);
}

function log(label, info, checks = {}) {
  report[label] = { ...info, checks };
  console.log(label, JSON.stringify({ orderOk: info.orderOk, primary: info.primary, cards: info.cards, forbiddenVisible: info.forbiddenVisible, dots: info.dots, textareasClipped: info.textareasClipped, ruleDetailsOpen: info.ruleDetailsOpen, fullHeight: info.fullHeight }));
  const bad = Object.entries(checks).filter(([, value]) => value !== true);
  if (bad.length > 0) throw new Error(`${label} failed: ${JSON.stringify(bad)}`);
}

async function openPage(width, height, tag) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${tag}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`${tag}: ${err.message}`));
  await page.goto(`${BASE}/?simplify=${Date.now()}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.localStorage.removeItem('vortex.v2.state'));
  await page.reload({ waitUntil: 'networkidle' });
  return { context, page };
}

async function readIdea(page, ideaText) {
  await page.locator('#v2-idea').fill(ideaText);
  await page.getByRole('button', { name: 'Read idea' }).click();
  await page.locator('[data-testid="prompt"]').waitFor({ timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll('.v4-rule').length === 11, null, { timeout: 15000 });
}

async function foldShot(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: false });
}

async function elementShot(page, selector, name) {
  await page.locator(selector).screenshot({ path: resolve(OUT, `${name}.png`) });
}

async function scrollShot(page, selector, name) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 12);
  }, selector);
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: false });
}

// 1) Music idea on 1440: thin idea must produce real name, scope, done line, derived edit example.
{
  const { context, page } = await openPage(1440, 900, '1440-music');
  await foldShot(page, '1440-before-read');
  const before = await stats(page);
  log('1440-music-before', before, {
    onePrimary: before.primaryCount === 1 && before.primary[0] === 'Read idea',
    noDots: before.dots === 0,
    noSideways: before.scrollWidth <= before.clientWidth,
  });
  await readIdea(page, MUSIC);
  await loadAllImages(page);
  const music = await stats(page);
  log('1440-music', music, {
    order: music.orderOk,
    noForbidden: music.forbiddenVisible.length === 0,
    noDots: music.dots === 0,
    onePrimary: music.primaryCount === 1 && music.primary[0] === 'Start run',
    topSix: music.cards === 6,
    fullSubtext: music.cardLinesTruncated === 0 && music.cardNamesEllipsis === 0,
    fullAssumptions: music.textareasClipped === 0,
    usesWidth: music.usesFullWidth,
    acceptanceCollapsed: music.rules === 11 && music.ruleDetailsOpen === 0 && music.openMatched === 0 && music.lintSummary.startsWith('11 of 11 checks pass'),
    editExampleFromIdea: /^For example: rename to /.test(music.editPlaceholder) && !/Comb|barber|loyalty/i.test(music.editPlaceholder) && music.editPlaceholder.includes('Music'),
    noBrokenImages: music.brokenImages === 0,
    noSideways: music.scrollWidth <= music.clientWidth,
  });
  await foldShot(page, '1440-music-fold');
  await elementShot(page, '.v2-design', '1440-music-look');
  await scrollShot(page, '.v4-promptpanel', '1440-music-prompt');
  await scrollShot(page, '.v4-lint', '1440-music-acceptance');

  // Acceptance row opens on click; matched text stays closed until then.
  await page.locator('.v4-rule details summary').first().click();
  const opened = await stats(page);
  log('1440-acceptance-open', opened, { openedOne: opened.ruleDetailsOpen === 1 });
  await page.locator('.v4-rule details summary').first().click();
  const closed = await stats(page);
  log('1440-acceptance-closed', closed, { closedAgain: closed.ruleDetailsOpen === 0 });

  // Show all reveals the full 71-card library; category tab filters; show top 6 returns.
  await page.locator('#v2-show-all').click();
  await page.waitForFunction(() => document.querySelectorAll('.v2-card').length === 71, null, { timeout: 8000 });
  await loadAllImages(page);
  const all = await stats(page);
  log('1440-show-all', all, {
    allCards: all.cards === 71,
    noBrokenImages: all.brokenImages === 0,
    fullSubtext: all.cardLinesTruncated === 0 && all.cardNamesEllipsis === 0,
  });
  await page.getByRole('button', { name: /^Music \d+$/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.v2-card').length > 0 && document.querySelectorAll('.v2-card').length <= 8, null, { timeout: 5000 });
  const musicTab = await stats(page);
  log('1440-music-tab', { cards: musicTab.cards, showAll: musicTab.showAll }, { categoryFilter: musicTab.cards === 6, showAllForRest: /^Show all \d+ cards$/.test(musicTab.showAll) });
  await page.getByRole('button', { name: /^All \d+$/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.v2-card').length === 6, null, { timeout: 5000 });
  const reset = await stats(page);
  log('1440-reset', { cards: reset.cards, primary: reset.primary }, { topSixAgain: reset.cards === 6, onePrimary: reset.primaryCount === 1 });
  await context.close();
}

// 2) Barber idea on 1440: full flow, pending edit primary, lint failure opens only the failed rule with matched text,
// one-click fix keeps corrected text visible.
{
  const { context, page } = await openPage(1440, 900, '1440-barber');
  await readIdea(page, BARBER);
  await loadAllImages(page);
  const barber = await stats(page);
  log('1440-barber', barber, {
    order: barber.orderOk,
    noForbidden: barber.forbiddenVisible.length === 0,
    noDots: barber.dots === 0,
    onePrimary: barber.primaryCount === 1 && barber.primary[0] === 'Start run',
    topSix: barber.cards === 6,
    fullAssumptions: barber.textareasClipped === 0,
    editExampleFromIdea: /^For example: rename to /.test(barber.editPlaceholder) && !/Comb|loyalty/i.test(barber.editPlaceholder) && barber.editPlaceholder.includes('Chair'),
    noSideways: barber.scrollWidth <= barber.clientWidth,
  });
  await foldShot(page, '1440-barber-fold');
  await elementShot(page, '.v2-design', '1440-barber-look');

  await page.locator('#v4-edit-input').fill('add SMS reminder 24 hours before each booking');
  await page.locator('#v4-apply-edit').click();
  await page.locator('.v4-delta.is-pending').waitFor({ timeout: 15000 });
  const pending = await stats(page);
  log('1440-barber-pending', { primary: pending.primary, startRunDisabled: pending.startRunDisabled }, {
    onePrimaryAccept: pending.primaryCount === 1 && pending.primary[0] === 'Accept change',
    startRunLocked: pending.startRunDisabled === true,
    noDots: pending.dots === 0,
  });
  await page.locator('#v4-accept-edit').click();
  await page.locator('.v4-delta.is-pending').waitFor({ state: 'detached', timeout: 5000 });

  await page.locator('#v4-edit-input').fill('make it feel modern and sleek');
  await page.locator('#v4-apply-edit').click();
  await page.locator('.v4-delta.is-pending').waitFor({ timeout: 15000 });
  await page.locator('#v4-accept-edit').click();
  await page.waitForFunction(() => document.querySelectorAll('.v4-rule.is-fail').length === 1, null, { timeout: 8000 });
  const fail = await stats(page);
  log('1440-barber-lint-fail', { failedRules: fail.failedRules, ruleDetailsOpen: fail.ruleDetailsOpen, primary: fail.primary, lintSummary: fail.lintSummary }, {
    onlyFailedOpen: fail.failedRules === 1 && fail.ruleDetailsOpen === 1 && fail.openMatched === 1,
    passCountFirst: fail.lintSummary.startsWith('10 of 11 checks pass'),
    noDots: fail.dots === 0,
  });
  await scrollShot(page, '.v4-lint', '1440-barber-lint-fail');
  await page.locator('[data-fix="no-vague-adjective"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="lint-meta"]')?.textContent?.includes('ALL 11 PASS'), null, { timeout: 8000 });
  const fixed = await stats(page);
  const correctedVisible = await page.locator('[data-corrected="no-vague-adjective"]').isVisible();
  log('1440-barber-fixed', { ruleDetailsOpen: fixed.ruleDetailsOpen, lintSummary: fixed.lintSummary, correctedVisible }, {
    fixedOnePrimary: fixed.primaryCount === 1 && fixed.primary[0] === 'Start run',
    correctedShown: correctedVisible,
    allClosedAgain: fixed.ruleDetailsOpen === 1,
  });
  await scrollShot(page, '.v4-lint', '1440-barber-acceptance');
  await context.close();
}

// 3) Music idea on 375: same checks, no sideways scroll, full assumptions text.
{
  const { context, page } = await openPage(375, 812, '375-music');
  await readIdea(page, MUSIC);
  await loadAllImages(page);
  const music = await stats(page);
  log('375-music', music, {
    order: music.orderOk,
    noForbidden: music.forbiddenVisible.length === 0,
    noDots: music.dots === 0,
    onePrimary: music.primaryCount === 1 && music.primary[0] === 'Start run',
    topSix: music.cards === 6,
    fullSubtext: music.cardLinesTruncated === 0 && music.cardNamesEllipsis === 0,
    fullAssumptions: music.textareasClipped === 0,
    acceptanceCollapsed: music.ruleDetailsOpen === 0 && music.openMatched === 0,
    editExampleFromIdea: /^For example: rename to /.test(music.editPlaceholder) && !/Comb|barber|loyalty/i.test(music.editPlaceholder),
    noBrokenImages: music.brokenImages === 0,
    noSideways: music.scrollWidth <= music.clientWidth,
  });
  await foldShot(page, '375-music-fold');
  await elementShot(page, '.v2-design', '375-music-look');
  await scrollShot(page, '.v4-promptpanel', '375-music-prompt');
  await scrollShot(page, '.v4-lint', '375-music-acceptance');
  await context.close();
}

// 4) Barber idea on 375: thin tolerance, full assumptions, no sideways scroll, show all 71.
{
  const { context, page } = await openPage(375, 812, '375-barber');
  await readIdea(page, BARBER);
  await loadAllImages(page);
  const barber = await stats(page);
  log('375-barber', barber, {
    order: barber.orderOk,
    noForbidden: barber.forbiddenVisible.length === 0,
    noDots: barber.dots === 0,
    onePrimary: barber.primaryCount === 1 && barber.primary[0] === 'Start run',
    topSix: barber.cards === 6,
    fullAssumptions: barber.textareasClipped === 0,
    acceptanceCollapsed: barber.ruleDetailsOpen === 0,
    noBrokenImages: barber.brokenImages === 0,
    noSideways: barber.scrollWidth <= barber.clientWidth,
  });
  await foldShot(page, '375-barber-fold');
  await page.locator('#v2-show-all').click();
  await page.waitForFunction(() => document.querySelectorAll('.v2-card').length === 71, null, { timeout: 8000 });
  await loadAllImages(page);
  const all = await stats(page);
  log('375-show-all', { cards: all.cards, brokenImages: all.brokenImages, scrollWidth: all.scrollWidth, clientWidth: all.clientWidth, fullHeight: all.fullHeight }, {
    allCards: all.cards === 71,
    noBrokenImages: all.brokenImages === 0,
    noSideways: all.scrollWidth <= all.clientWidth,
  });
  await context.close();
}

await browser.close();
if (errors.length > 0) {
  console.error('Console errors:', errors);
  process.exit(1);
}
console.log('SIMPLIFY_SHOTS_OK', JSON.stringify({ shots: ['1440-before-read', '1440-music-fold', '1440-music-look', '1440-music-prompt', '1440-music-acceptance', '1440-barber-fold', '1440-barber-look', '1440-barber-lint-fail', '1440-barber-acceptance', '375-music-fold', '375-music-look', '375-music-prompt', '375-music-acceptance', '375-barber-fold'], consoleErrors: errors.length }));
