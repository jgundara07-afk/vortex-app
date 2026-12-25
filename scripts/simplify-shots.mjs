// Simple UI four-screen browser proof and screenshots.
// Flow: idea -> designs -> summary -> live run, at 1440 and 375.
// Checks calm layout, real images, one primary action per state, editable one-line assumptions,
// quiet prompt check with details, blocking lint, clipboard copy, live loop and no console errors.
// Usage: node scripts/simplify-shots.mjs  (BASE=http://... default http://127.0.0.1:3001)
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { EXAMPLES } from '../src/v3/extract.ts';

const BASE = process.env.BASE || 'http://127.0.0.1:3001';
const OUT = resolve('docs/screenshots/simple');
await mkdir(OUT, { recursive: true });

const BARBER = EXAMPLES[0].text;
const MUSIC = 'A music app with playlists, albums and streaming for independent artists.';
const FORBIDDEN = ['Product name', 'What done looks like', 'Untitled build', 'Main capture', 'Who uses it', 'What it does', 'Coming soon', 'TODO'];

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];
const doneChecks = [];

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

function assert(label, checks) {
  doneChecks.push(label);
  const bad = Object.entries(checks).filter(([, value]) => value !== true);
  if (bad.length > 0) throw new Error(`${label} failed: ${JSON.stringify(bad)}`);
}

async function openPage(width, height, tag) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${tag}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`${tag}: ${err.message}`));
  await page.goto(`${BASE}/?simple=${Date.now()}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.localStorage.removeItem('vortex.v2.state'));
  await page.reload({ waitUntil: 'networkidle' });
  return { context, page };
}

async function shot(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: false });
}

async function shotAt(page, selector, name) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 12);
  }, selector);
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: false });
}

async function baseStats(page) {
  return page.evaluate((forbidden) => {
    const visible = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    };
    const bodyText = document.body.innerText;
    const primary = [...document.querySelectorAll('.v2-btn--primary')].filter(visible).map((el) => el.textContent.replace(/\s+/g, ' ').trim());
    const imgs = [...document.querySelectorAll('img')];
    return {
      screen: document.querySelector('.simple-main')?.getAttribute('class') ?? '',
      logo: Boolean(document.querySelector('.v2-mark') && document.querySelector('.v2-wordmark')),
      primary,
      primaryCount: primary.length,
      forbiddenVisible: forbidden.filter((word) => bodyText.includes(word)),
      dots: (bodyText.match(/·/g) ?? []).length,
      placeholders: document.querySelectorAll('[placeholder]').length,
      brokenImages: imgs.filter((img) => img.complete && img.naturalWidth === 0).length,
      images: imgs.length,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      fullHeight: document.documentElement.scrollHeight,
    };
  }, FORBIDDEN);
}

async function designStats(page) {
  const base = await baseStats(page);
  return page.evaluate((common) => {
    const text = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const cards = [...document.querySelectorAll('.simple-cards .v2-card')];
    const nameBad = cards.filter((card) => {
      const el = card.querySelector('.v2-card__line');
      const style = window.getComputedStyle(el);
      return el.scrollHeight > el.clientHeight + 1 || style.webkitLineClamp !== 'none' || style.textOverflow === 'ellipsis';
    }).length;
    const assumptions = [...document.querySelectorAll('.simple-assumptions input')].map((el) => ({
      id: el.id,
      value: el.value,
      tag: el.tagName,
      type: el.getAttribute('type'),
    }));
    return {
      ...common,
      title: text('.simple-title'),
      cards: cards.length,
      cardLinesTruncated: nameBad,
      cardReasons: cards.filter((card) => (card.querySelector('.v2-card__reason')?.textContent ?? '').trim().length > 0).length,
      cardImagesLoaded: cards.filter((card) => {
        const img = card.querySelector('img');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      }).length,
      choice: text('[data-testid="look-choice"]'),
      topCard: cards[0]?.getAttribute('data-card') ?? '',
      topReason: cards[0]?.querySelector('.v2-card__reason')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      tasteReasonCount: cards.filter((card) => /fits your taste|named in your taste/.test(card.querySelector('.v2-card__reason')?.textContent ?? '')).length,
      stackLine: text('.simple-stackline'),
      stackSelectVisible: Boolean(document.querySelector('#v2-stack')),
      category: document.querySelector('.simple-cat.is-on')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      assumptions,
      assumptionsFill: assumptions.filter((entry) => entry.value.trim().length > 0).length,
      assumptionTags: assumptions.every((entry) => entry.tag === 'INPUT' && entry.type === 'text'),
    };
  }, base);
}

async function summaryStats(page) {
  const base = await baseStats(page);
  return page.evaluate((common) => {
    const text = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const details = document.querySelector('[data-testid="lint-details"]');
    return {
      ...common,
      title: text('.simple-title'),
      rows: [...document.querySelectorAll('.simple-summary__row dt')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
      checks: document.querySelectorAll('.simple-checks li').length,
      tasteNotes: [...document.querySelectorAll('.simple-taste-note')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
      checkLine: text('.simple-check__summary'),
      checkMeta: text('.simple-check__meta'),
      checkOpen: Boolean(details?.open),
      rules: document.querySelectorAll('.simple-rule').length,
      cli: text('#v4-cli-line'),
      assumptionsFill: [...document.querySelectorAll('.simple-assumptions input')].filter((el) => el.value.trim().length > 0).length,
      buildDisabled: Boolean(document.querySelector('#simple-build')?.disabled),
      buildLabel: text('#simple-build'),
    };
  }, base);
}

async function runStats(page) {
  const base = await baseStats(page);
  return page.evaluate((common) => {
    const text = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const items = [...document.querySelectorAll('.v5-donelist li')];
    const changes = [...document.querySelectorAll('[data-testid="run-change"]')];
    const agents = [...document.querySelectorAll('.v5-node, .v5-lead')].map((el) => {
      const state = ['idle', 'working', 'waiting', 'done', 'failed'].find((name) => el.classList.contains(`is-${name}`)) ?? 'none';
      return { name: el.querySelector('.v5-node__name')?.textContent?.trim() ?? '', state };
    });
    return {
      ...common,
      percent: text('[data-testid="run-percent"]'),
      fraction: text('[data-testid="run-fraction"]'),
      source: text('[data-testid="run-source"]'),
      doneItems: items.length,
      doneCount: items.filter((el) => el.classList.contains('is-done')).length,
      changes: changes.length,
      waitingChanges: changes.filter((el) => el.getAttribute('data-status') === 'waiting').length,
      acceptedChanges: changes.filter((el) => el.getAttribute('data-status') === 'accepted').length,
      workingAgents: agents.filter((agent) => agent.state === 'working').length,
      waitingAgents: agents.filter((agent) => agent.state === 'waiting').length,
      doneAgents: agents.filter((agent) => agent.state === 'done').length,
      narration: text('[data-testid="run-narration"]'),
      acceptDetail: [...document.querySelectorAll('.v5-donelist li')].find((el) => el.textContent?.includes('Acceptance checks'))?.querySelector('em')?.textContent?.trim() ?? '',
      approvalVisible: Boolean(document.querySelector('[data-testid="run-approval"]')),
      approvalHead: text('.v5-approve__head'),
      stillVisible: Boolean(document.querySelector('.v5-stage .v5-still-svg')),
      stillCaption: text('.v5-still figcaption'),
      codeStillFiles: document.querySelectorAll('.v5-stage .v5-code-still__file').length,
      codeStillText: text('.v5-stage .v5-code-still'),
      doneVisible: Boolean(document.querySelector('[data-testid="run-done"]')),
      progressBars: document.querySelectorAll('progress, [role="progressbar"]').length,
    };
  }, base);
}

async function runFlow(width, height, tag) {
  const { context, page } = await openPage(width, height, tag);
  const p = `${tag}-`;

  // Screen 1: one big idea input, two small dials, collapsed pro options, one primary action.
  await page.locator('#v2-idea').waitFor({ timeout: 10000 });
  const s1 = await baseStats(page);
  const s1Extra = await page.evaluate(() => ({
    ideaTag: document.querySelector('#v2-idea')?.tagName ?? '',
    ideaHeight: Math.round(document.querySelector('#v2-idea')?.getBoundingClientRect().height ?? 0),
    dialGroups: document.querySelectorAll('.simple-dial').length,
    dialOptions: [...document.querySelectorAll('.simple-dial')].map((el) => el.querySelectorAll('.simple-seg button').length),
    proOpen: Boolean(document.querySelector('.simple-pro')?.open),
    proSummary: document.querySelector('.simple-pro summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  }));
  assert(`${p}screen1`, {
    onePrimary: s1.primaryCount === 1 && s1.primary[0] === 'Show designs',
    hasLogo: s1.logo,
    bigInput: s1Extra.ideaTag === 'TEXTAREA' && s1Extra.ideaHeight >= 160,
    twoDials: s1Extra.dialGroups === 2 && s1Extra.dialOptions.join(',') === '3,4',
    proCollapsed: s1Extra.proOpen === false && /stack, context, constraints/i.test(s1Extra.proSummary),
    noForbidden: s1.forbiddenVisible.length === 0,
    noDots: s1.dots === 0,
    noPlaceholders: s1.placeholders === 0,
    noSideways: s1.scrollWidth <= s1.clientWidth,
  });
  await shot(page, `${p}01-idea`);
  console.log(`${p}01-idea`, JSON.stringify({ primary: s1.primary, dials: s1Extra.dialGroups, proOpen: s1Extra.proOpen, height: s1.fullHeight }));

  // Reset lives only inside Pro options and asks before clearing.
  await page.locator('.simple-pro summary').click();
  await page.locator('#simple-clear-learning').waitFor({ timeout: 5000 });
  const clearAskBefore = await page.evaluate(() => ({
    text: document.querySelector('#simple-clear-learning')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    confirmHidden: !document.querySelector('#simple-clear-learning-yes'),
  }));
  await page.locator('#simple-clear-learning').click();
  await page.locator('#simple-clear-learning-yes').waitFor({ timeout: 5000 });
  const clearAsk = await page.evaluate(() => document.querySelector('.simple-confirm')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  await shotAt(page, '.simple-pro', `${p}01-pro-clear`);
  await page.locator('#simple-clear-learning-yes').click();
  await page.waitForFunction(() => document.querySelector('.simple-learn [role="status"]')?.textContent?.includes('Learned scores cleared'), null, { timeout: 5000 });
  const clearedBody = await page.evaluate(async () => {
    const reply = await fetch('/api/skillopt', { cache: 'no-store' });
    const data = await reply.json();
    return data?.state?.totalEvents ?? -1;
  });
  assert(`${p}reset-control`, {
    inPro: clearAskBefore.text === 'Clear what I have learned' && clearAskBefore.confirmHidden,
    asksFirst: /Clear all learned scores\?/.test(clearAsk) && /Yes, clear/.test(clearAsk),
    clearedFile: clearedBody === 0,
  });

  // Taste editor lives only inside Pro options: readable seed lines, add a line, remove a line.
  await page.waitForFunction(() => document.querySelectorAll('.simple-taste__list li').length >= 10, null, { timeout: 8000 });
  const tasteBefore = await page.evaluate(() => ({
    heading: document.querySelector('.simple-taste .simple-micro')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    count: document.querySelectorAll('.simple-taste__list li').length,
    seedLines: [...document.querySelectorAll('.simple-taste__list li')].filter((li) => li.querySelector('.simple-taste__source')?.textContent === 'seed').length,
    removeButtons: document.querySelectorAll('.simple-taste__remove').length,
    input: document.querySelector('#simple-taste-input')?.getAttribute('placeholder') ?? null,
    outsidePro: Boolean(document.querySelector('.simple-taste')) && !document.querySelector('.simple-pro')?.contains(document.querySelector('.simple-taste')),
  }));
  const TEST_TASTE = 'Use square corners on cards in this test.';
  await page.locator('#simple-taste-input').fill(TEST_TASTE);
  await page.locator('#simple-taste-add').click();
  await page.waitForFunction((text) => [...document.querySelectorAll('.simple-taste__list li')].some((li) => li.querySelector('.simple-taste__text')?.textContent === text), TEST_TASTE, { timeout: 8000 });
  const tasteAdded = await page.evaluate(async (text) => {
    const reply = await fetch('/api/taste', { cache: 'no-store' });
    const data = await reply.json();
    const line = (data?.taste?.lines ?? []).find((entry) => entry.text === text);
    return { fileHas: Boolean(line && /^you told me on \d{4}-\d{2}-\d{2}$/.test(line.source)), source: line?.source ?? '' };
  }, TEST_TASTE);
  await page.locator(`.simple-taste__remove[aria-label="Remove taste line: ${TEST_TASTE}"]`).click();
  await page.waitForFunction((text) => ![...document.querySelectorAll('.simple-taste__list li')].some((li) => li.querySelector('.simple-taste__text')?.textContent === text), TEST_TASTE, { timeout: 8000 });
  const tasteRemoved = await page.evaluate(async (text) => {
    const reply = await fetch('/api/taste', { cache: 'no-store' });
    const data = await reply.json();
    return { fileGone: !(data?.taste?.lines ?? []).some((entry) => entry.text === text), count: (data?.taste?.lines ?? []).length };
  }, TEST_TASTE);
  assert(`${p}taste-editor`, {
    inPro: tasteBefore.heading === 'What I know about your taste' && !tasteBefore.outsidePro,
    readableSeed: tasteBefore.count === 10 && tasteBefore.seedLines === 10 && tasteBefore.removeButtons === 10,
    addLine: tasteAdded.fileHas && /^you told me on \d{4}-\d{2}-\d{2}$/.test(tasteAdded.source),
    removeLine: tasteRemoved.fileGone && tasteRemoved.count === 10,
    noPlaceholder: tasteBefore.input === null,
  });
  await shotAt(page, '.simple-taste', `${p}01-pro-taste`);
  console.log(`${p}01-pro-taste`, JSON.stringify({ lines: tasteBefore.count, added: tasteAdded.source, removed: tasteRemoved.fileGone }));

  // Fill the local file to the 40 line cap, reload, and prove the full message shows and blocks adds.
  const capFill = await page.evaluate(async () => {
    let count = 0;
    for (let i = 1; i <= 30; i += 1) {
      const reply = await fetch('/api/taste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', text: `Cap test line ${i}.` }),
      });
      const data = await reply.json();
      if (data.added) count += 1;
    }
    const reply = await fetch('/api/taste', { cache: 'no-store' });
    const data = await reply.json();
    const extra = await fetch('/api/taste', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', text: 'One line past the cap.' }),
    });
    const extraData = await extra.json();
    return { count, lines: (data?.taste?.lines ?? []).length, refused: extraData.added === false && extraData.full === true, reason: extraData.reason ?? '' };
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.simple-pro summary').click();
  await page.locator('.simple-taste__full').waitFor({ timeout: 5000 });
  const capUi = await page.evaluate(() => ({
    text: document.querySelector('.simple-taste__full')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    inputDisabled: Boolean(document.querySelector('#simple-taste-input')?.disabled),
    addDisabled: Boolean(document.querySelector('#simple-taste-add')?.disabled),
  }));
  assert(`${p}taste-cap`, {
    cappedAtForty: capFill.lines === 40 && capFill.refused && capFill.reason === 'full',
    saysFull: capUi.text.includes('Taste file is full at 40 lines. Remove a line first.'),
    blocksAdd: capUi.inputDisabled && capUi.addDisabled,
  });
  console.log(`${p}taste-cap`, JSON.stringify({ lines: capFill.lines, refused: capFill.refused, message: capUi.text }));
  await page.evaluate(async () => {
    for (let i = 39; i >= 10; i -= 1) {
      await fetch('/api/taste', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'remove', index: i }) });
    }
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('.simple-pro')?.open === false, null, { timeout: 3000 });

  // Go to screen 2.
  await page.locator('#v2-idea').fill(BARBER);
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  await loadAllImages(page);
  const s2 = await designStats(page);
  assert(`${p}screen2`, {
    onePrimary: s2.primaryCount === 1 && s2.primary[0] === 'Bring it together',
    hasLogo: s2.logo,
    topSix: s2.cards === 6,
    imagesLoaded: s2.cardImagesLoaded === 6 && s2.brokenImages === 0,
    fullSubtext: s2.cardLinesTruncated === 0,
    reasonLines: s2.cardReasons === 6,
    tasteReason: /fits your taste|named in your taste/.test(s2.topReason) && s2.tasteReasonCount >= 1,
    stackLineVisible: /Stack/.test(s2.stackLine) && !s2.stackSelectVisible,
    assumptions: s2.assumptions.length === 4 && s2.assumptionsFill === 4 && s2.assumptionTags,
    noForbidden: s2.forbiddenVisible.length === 0,
    noDots: s2.dots === 0,
    noPlaceholders: s2.placeholders === 0,
    noSideways: s2.scrollWidth <= s2.clientWidth,
  });
  await shot(page, `${p}02-designs`);
  console.log(`${p}02-designs`, JSON.stringify({ primary: s2.primary, cards: s2.cards, images: s2.cardImagesLoaded, top: s2.topCard, reason: s2.topReason, choice: s2.choice }));

  // Learn on edit: a tone edit in the summary offers a taste line and waits for a click.
  const originalGoal = await page.locator('#design-goal').inputValue();
  await page.locator('#design-goal').fill(`${originalGoal} Use a calm tone and no gradients`);
  await page.locator('#design-goal').press('Tab');
  await page.locator('.simple-taste-offer').waitFor({ timeout: 8000 });
  const offerText = await page.locator('.simple-taste-offer').textContent();
  await shotAt(page, '.simple-taste-offer', `${p}02-designs-taste`);
  await page.locator('#design-taste-add').click();
  await page.waitForFunction(() => !document.querySelector('.simple-taste-offer'), null, { timeout: 8000 });
  const offeredTaste = await page.evaluate(async () => {
    const reply = await fetch('/api/taste', { cache: 'no-store' });
    const data = await reply.json();
    const line = (data?.taste?.lines ?? []).find((entry) => /calm tone and no gradients/.test(entry.text));
    return { saved: Boolean(line), source: line?.source ?? '', count: (data?.taste?.lines ?? []).length };
  });
  assert(`${p}taste-offer`, {
    asksFirst: /Add this to your taste\?/.test(offerText ?? '') && /calm tone and no gradients/.test(offerText ?? ''),
    notSilent: offeredTaste.saved && /^you told me on \d{4}-\d{2}-\d{2}$/.test(offeredTaste.source) && offeredTaste.count === 11,
  });
  console.log(`${p}02-designs-taste`, JSON.stringify({ offer: (offerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 120), source: offeredTaste.source }));

  // Stack stays one line until tapped. Mixing stays simple: pick base, mix accent, clear accent.
  await page.locator('#simple-stack-toggle').click();
  const stackSelect = await page.locator('#v2-stack').count();
  await page.locator('#simple-stack-toggle').click();
  const stackClosed = (await page.locator('#v2-stack').count()) === 0;
  await page.getByRole('tab', { name: /^Music \d+$/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-cards .v2-card').length > 0, null, { timeout: 5000 });
  const musicTabCards = await page.locator('.simple-cards .v2-card').count();
  await page.getByRole('tab', { name: /^All \d+$/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-cards .v2-card').length === 6, null, { timeout: 5000 });
  await page.locator('.simple-cards .v2-card:nth-child(2) .v2-card__pick').click();
  await page.locator('.simple-cards .v2-card:nth-child(3) .v2-card__mix').click();
  const mixed = await page.evaluate(() => document.querySelector('[data-testid="look-choice"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  await page.locator('.simple-cards .v2-card:nth-child(3) .v2-card__mix').click();
  await page.locator('.simple-cards .v2-card:nth-child(1) .v2-card__pick').click();
  const cleared = await page.evaluate(() => document.querySelector('[data-testid="look-choice"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  assert(`${p}screen2-interactions`, {
    stackAdjustsOnTap: stackSelect === 1 && stackClosed,
    categoryRevealsRest: musicTabCards > 0 && musicTabCards !== 6,
    accentMixClear: /Accent from/.test(mixed) && !/Accent from/.test(cleared),
  });

  // Screen 3: full summary, one primary Build, quiet prompt check with click details, CLI line, copy.
  await page.locator('#simple-to-summary').click();
  await page.locator('.simple-summary').waitFor({ timeout: 10000 });
  const s3 = await summaryStats(page);
  assert(`${p}screen3`, {
    onePrimary: s3.primaryCount === 1 && s3.primary[0] === 'Build',
    hasLogo: s3.logo,
    comprehensive: ['Product', 'Users', 'Scope', 'Design direction', 'Stack', 'Acceptance checks'].every((row) => s3.rows.includes(row)) && s3.checks === 10,
    quietCheck: s3.checkLine.startsWith('Prompt check passed') && s3.checkOpen === false,
    tasteDefaults: s3.tasteNotes.some((note) => note.includes('From your taste:') && note.includes('React, Vite or Next')) && s3.tasteNotes.some((note) => note.includes('No emoji in UI copy') && note.includes('No fake metrics or invented numbers')),
    oneCount: s3.checkMeta.includes('13 of 13 checks'),
    cliOnce: s3.cli === `node bin/vortex.mjs "${BARBER}" --tool opencode --out .vortex`,
    assumptions: s3.assumptionsFill === 4,
    noDots: s3.dots === 0,
    noPlaceholders: s3.placeholders === 0,
    noSideways: s3.scrollWidth <= s3.clientWidth,
  });
  await shot(page, `${p}03-summary`);
  console.log(`${p}03-summary`, JSON.stringify({ primary: s3.primary, checks: s3.checks, checkLine: s3.checkLine, cliOnce: s3.cli.length > 0 }));

  await page.locator('.simple-check__summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-rule').length === 13, null, { timeout: 5000 });
  const opened = await summaryStats(page);
  assert(`${p}prompt-check-details`, { detailsOnClick: opened.checkOpen && opened.rules === 13 });
  await page.locator('.simple-check__summary').click();

  await page.locator('#simple-copy-prompt').click();
  await page.waitForFunction(() => document.querySelector('#simple-copy-prompt')?.textContent?.includes('Copied'), null, { timeout: 5000 });
  const copied = await page.locator('#simple-copy-prompt').textContent();

  // Linter still blocks a bad prompt and still offers the one-click fix.
  const usersId = '#summary-users';
  const originalUsers = await page.locator(usersId).inputValue();
  await page.locator(usersId).fill(`${originalUsers} modern and sleek`);
  await page.waitForFunction(() => Boolean(document.querySelector('.simple-check__bad')), null, { timeout: 8000 });
  const blocked = await summaryStats(page);
  await page.locator('.simple-check__summary').click();
  await page.locator('[data-fix="no-vague-adjective"]').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.simple-check__ok')), null, { timeout: 8000 });
  const fixed = await summaryStats(page);
  assert(`${p}linter`, {
    copyWorked: copied?.includes('Copied') === true,
    badPromptBlocked: blocked.buildDisabled && /need|needs/.test(blocked.checkLine) && !blocked.checkLine.startsWith('Prompt check passed'),
    badPromptFixed: !fixed.buildDisabled && fixed.checkLine.startsWith('Prompt check passed'),
  });

  // Screen 4: Build starts the live run; watch working, checkpoint, accept, done.
  await page.locator('#simple-build').click();
  await page.locator('[data-testid="run-panel"]').waitFor({ timeout: 10000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="run-source"]')?.textContent?.includes('Local demo run'), null, { timeout: 8000 });
  await page.waitForFunction(() => {
    const pct = document.querySelector('[data-testid="run-percent"]')?.textContent;
    return pct === '50%' && document.querySelectorAll('[data-testid="run-change"]').length >= 3;
  }, null, { timeout: 15000 });
  const working = await runStats(page);
  assert(`${p}screen4-working`, {
    hasLogo: working.logo,
    liveLoop: working.workingAgents >= 1 && working.changes >= 3 && working.doneItems === 10,
    honestDemo: working.source.includes('Local demo run') && working.source.includes('no model configured'),
    oneCount: working.acceptDetail === 'Compiled prompt passed 13/13 checks.',
    noFakeBar: working.progressBars === 0,
    maxOnePrimary: working.primaryCount <= 1,
    noSideways: working.scrollWidth <= working.clientWidth,
  });
  await shotAt(page, '[data-testid="run-panel"]', `${p}04-run`);
  console.log(`${p}04-run`, JSON.stringify({ percent: working.percent, workingAgents: working.workingAgents, changes: working.changes, source: working.source }));

  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="run-approval"]')), null, { timeout: 15000 });
  const checkpoint = await runStats(page);
  assert(`${p}screen4-checkpoint`, {
    atSeventy: checkpoint.percent === '70%' && checkpoint.doneCount === 7 && checkpoint.waitingChanges === 1,
    stillShown: checkpoint.stillVisible && checkpoint.approvalVisible,
    codeStill: checkpoint.codeStillFiles >= 2 && checkpoint.codeStillText.includes('<main') && checkpoint.codeStillText.includes('styles/tokens.css'),
    stillWords: checkpoint.stillCaption.includes('Real files written so far') && checkpoint.stillCaption.includes('not a screenshot'),
    onePrimary: checkpoint.primaryCount === 1 && checkpoint.primary[0] === 'Accept still',
    noSideways: checkpoint.scrollWidth <= checkpoint.clientWidth,
  });
  await page.locator('#v5-accept-still').click();
  await page.waitForFunction(() => document.querySelector('.v5-approve__head')?.textContent?.includes('375 checkpoint'), null, { timeout: 10000 });
  await page.locator('#v5-accept-still').click();
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="run-done"]')), null, { timeout: 10000 });
  const done = await runStats(page);
  assert(`${p}screen4-done`, {
    finished: done.percent === '100%' && done.doneCount === 10 && done.doneAgents === 5,
    clean: done.waitingChanges === 0 && done.acceptedChanges > 0 && !done.approvalVisible,
    oneCount: done.acceptDetail === 'Compiled prompt passed 13/13 checks.',
    onePrimary: done.primaryCount === 1 && done.primary[0] === 'Run again',
    noSideways: done.scrollWidth <= done.clientWidth,
  });
  await shotAt(page, '[data-testid="run-panel"]', `${p}04-run-done`);
  await page.evaluate(async () => {
    const reply = await fetch('/api/taste', { cache: 'no-store' });
    const data = await reply.json();
    const index = (data?.taste?.lines ?? []).findIndex((entry) => /calm tone and no gradients/.test(entry.text));
    if (index >= 0) {
      await fetch('/api/taste', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'remove', index }) });
    }
  });
  await context.close();
}

async function thinIdeaCheck() {
  const { context, page } = await openPage(1440, 900, '1440-music');
  await page.locator('#v2-idea').fill(MUSIC);
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  const stats = await designStats(page);
  const values = Object.fromEntries(stats.assumptions.map((entry) => [entry.id, entry.value]));
  assert('1440-thin-idea', {
    noQuestionsLeft: stats.assumptionsFill === 4,
    realName: /Music/i.test(values['design-name'] ?? ''),
    realScope: (values['design-scope'] ?? '').length > 5,
    realDone: /Done when/i.test(values['design-goal'] ?? ''),
    realUsers: (values['design-users'] ?? '').length > 3,
    topSixMusic: stats.cards === 6 && stats.cardImagesLoaded === 6,
    noSideways: stats.scrollWidth <= stats.clientWidth,
  });
  console.log('1440-thin-idea', JSON.stringify(values));
  await shot(page, '1440-02-designs-music');
  await context.close();
}

const STACK_NAMES = { 'local-web': 'Local web app', 'hosted-web': 'Hosted Next.js app', 'cli-node': 'Node CLI tool' };

async function skilloptFlow(width, height, tag) {
  await fetch(`${BASE}/api/skillopt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reset' }) });
  const { context, page } = await openPage(width, height, tag);
  const p = `${tag}-`;
  await page.locator('#v2-idea').fill(MUSIC);
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  await loadAllImages(page);
  const targetId = await page.locator('.simple-cards .v2-card:nth-child(2)').getAttribute('data-card');
  await page.locator('.simple-cards .v2-card:nth-child(2) .v2-card__pick').click();
  await page.waitForTimeout(700);
  await page.locator('.simple-back').click();
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  // The learned top card is now the base. Pick another card, then pick the target again.
  await page.locator('.simple-cards .v2-card:nth-child(2) .v2-card__pick').click();
  await page.locator(`.simple-cards .v2-card[data-card="${targetId}"] .v2-card__pick`).click();
  await page.waitForFunction(
    (id) => document.querySelector(`.simple-cards .v2-card[data-card="${id}"] .v2-card__reason`)?.textContent?.includes('picked twice for music ideas'),
    targetId,
    { timeout: 8000 },
  );

  await page.locator('#simple-stack-toggle').click();
  const currentStack = await page.locator('#v2-stack').inputValue();
  const nextStack = currentStack === 'hosted-web' ? 'local-web' : 'hosted-web';
  await page.locator('#v2-stack').selectOption(nextStack);
  await page.waitForFunction(() => document.querySelector('.simple-stackline .simple-learned')?.textContent?.includes('swapped in once for music ideas'), null, { timeout: 8000 });

  await page.locator('.simple-back').click();
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  await loadAllImages(page);
  await page.waitForFunction((id) => document.querySelector('.simple-cards .v2-card')?.getAttribute('data-card') === id, targetId, { timeout: 8000 });
  const learned = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.simple-cards .v2-card')];
    const first = cards[0];
    return {
      top: first?.getAttribute('data-card') ?? '',
      topReason: first?.querySelector('.v2-card__reason')?.textContent?.trim() ?? '',
      reasonCount: cards.filter((card) => (card.querySelector('.v2-card__reason')?.textContent ?? '').trim().length > 0).length,
      stackLine: document.querySelector('.simple-stackline')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      dots: (document.body.innerText.match(/·/g) ?? []).length,
    };
  });
  assert(`${p}skillopt-learned`, {
    targetMovedUp: learned.top === targetId,
    reasonNamesSignal: learned.topReason.includes('picked twice for music ideas'),
    everyCardReason: learned.reasonCount === 6,
    stackLearned: learned.stackLine.includes(STACK_NAMES[nextStack]) && learned.stackLine.includes('swapped in once for music ideas'),
    noDots: learned.dots === 0,
    noSideways: learned.scrollWidth <= learned.clientWidth,
  });
  await shot(page, `${p}02-designs-learned`);
  console.log(`${p}02-designs-learned`, JSON.stringify({ top: learned.top, reason: learned.topReason, stack: learned.stackLine }));
  await context.close();
}

await runFlow(1440, 900, '1440');
await runFlow(375, 812, '375');
await thinIdeaCheck();
await skilloptFlow(1440, 900, '1440');
await skilloptFlow(375, 812, '375');

await browser.close();
if (errors.length > 0) {
  console.error('Console errors:', errors);
  process.exit(1);
}
console.log('SIMPLE_SHOTS_OK', JSON.stringify({
  shots: ['1440-01-idea', '1440-01-pro-clear', '1440-01-pro-taste', '1440-02-designs', '1440-02-designs-taste', '1440-02-designs-learned', '1440-03-summary', '1440-04-run', '1440-04-run-done', '1440-02-designs-music', '375-01-idea', '375-01-pro-clear', '375-01-pro-taste', '375-02-designs', '375-02-designs-taste', '375-02-designs-learned', '375-03-summary', '375-04-run', '375-04-run-done'],
  checks: doneChecks,
  consoleErrors: errors.length,
}));
