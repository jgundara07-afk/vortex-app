// Simple UI four-screen browser proof and screenshots.
// Flow: idea -> designs -> summary -> live run, at 1440 and 375.
// Checks calm layout, real images, one primary action per state, editable one-line assumptions,
// quiet prompt check with details, blocking lint, clipboard copy, live loop and no console errors.
// Usage: node scripts/simplify-shots.mjs  (BASE=http://... default http://127.0.0.1:3001)
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { EXAMPLES } from '../src/v3/extract.ts';

const BASE = process.env.BASE || 'http://127.0.0.1:3001';
const OUT = resolve('docs/screenshots/simple');
await mkdir(OUT, { recursive: true });

const BARBER = EXAMPLES[0].text;
const MUSIC = 'A music app with playlists, albums and streaming for independent artists.';
const VOICE_RAW = 'um, uh, so i want to book cuts for my barber shop, you know, from a phone';
const VOICE_CLEANED = 'So I want to book cuts for my barber shop, from a phone';

function fakeVoiceScript() {
  window.__voiceFake = { instances: [] };
  class FakeSpeechRecognition {
    constructor() {
      this.continuous = false;
      this.interimResults = false;
      this.lang = '';
      this.onstart = null;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      window.__voiceFake.instances.push(this);
    }
    start() {
      if (this.onstart) this.onstart();
    }
    stop() {
      if (this.onend) this.onend();
    }
    abort() {
      if (this.onend) this.onend();
    }
    emit(text, isFinal) {
      const result = { isFinal: Boolean(isFinal), 0: { transcript: text }, length: 1 };
      if (this.onresult) this.onresult({ resultIndex: 0, results: [result] });
    }
    fail(error) {
      if (this.onerror) this.onerror({ error });
      if (this.onend) this.onend();
    }
  }
  window.SpeechRecognition = FakeSpeechRecognition;
  window.webkitSpeechRecognition = FakeSpeechRecognition;
}

function noVoiceScript() {
  try {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true, writable: true });
  } catch {
    window.SpeechRecognition = undefined;
  }
  try {
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true, writable: true });
  } catch {
    window.webkitSpeechRecognition = undefined;
  }
}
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

async function openPage(width, height, tag, voiceMode = 'fake') {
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
  await page.addInitScript(voiceMode === 'fake' ? fakeVoiceScript : noVoiceScript);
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
      categoryTabs: document.querySelectorAll('.simple-cats, [role="tablist"]').length,
      seeAllSummary: text('#simple-seeall > summary'),
      seeAllOpen: Boolean(document.querySelector('#simple-seeall')?.open),
      seeAllCount: document.querySelectorAll('#simple-seeall .v2-card').length,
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
      editableLabels: [...document.querySelectorAll('.simple-assumptions .simple-assumption span')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
      checks: document.querySelectorAll('.simple-checks li').length,
      tasteNotes: [...document.querySelectorAll('.simple-taste-note')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
      checkLine: text('.simple-check__summary'),
      checkMeta: text('.simple-check__meta'),
      checkOpen: Boolean(details?.open),
      rules: document.querySelectorAll('.simple-rule').length,
      acceptanceHidden: (() => {
        const el = document.querySelector('[data-testid="acceptance-checks"]');
        return !el || el.checkVisibility?.() !== true;
      })(),
      cliBeforeCheck: Boolean((document.querySelector('.simple-cli')?.compareDocumentPosition(document.querySelector('.simple-check')) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING),
      buildAfterCli: Boolean((document.querySelector('.simple-cli')?.compareDocumentPosition(document.querySelector('.simple-buildrow')) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING),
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
    proSummary: document.querySelector('.simple-pro > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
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

  // Pro options opens with taste, team and Marketplace as one collapsed line each with a count.
  await page.locator('.simple-pro > summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-market__pack').length >= 5, null, { timeout: 8000 });
  const proFolds = await page.evaluate(() => ({
    team: document.querySelector('#simple-team-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    market: document.querySelector('#simple-market-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    taste: document.querySelector('#simple-taste-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    allClosed: ['#simple-team-fold', '#simple-market-fold', '#simple-taste-fold'].every((sel) => document.querySelector(sel)?.open === false),
    learnVisible: Boolean(document.querySelector('.simple-learn')?.getClientRects().length > 0),
  }));
  assert(`${p}pro-folds`, {
    teamLine: /^Team standards \(0 items\)$/.test(proFolds.team),
    marketLine: /^Marketplace \(5 packs\)$/.test(proFolds.market),
    tasteLine: /^What I know about your taste \(10 lines\)$/.test(proFolds.taste),
    allCollapsed: proFolds.allClosed && proFolds.learnVisible,
  });
  await shotAt(page, '.simple-pro', `${p}01-pro-collapsed`);
  console.log(`${p}01-pro-collapsed`, JSON.stringify(proFolds));

  // Reset lives only inside Pro options and asks before clearing.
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

  // Taste editor lives only inside Pro options: one click opens it; readable seed lines, add a line, remove a line.
  await page.locator('#simple-taste-fold > summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-taste__list li').length >= 10, null, { timeout: 8000 });
  const tasteBefore = await page.evaluate(() => ({
    heading: document.querySelector('#simple-taste-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    open: document.querySelector('#simple-taste-fold')?.open === true,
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
    inPro: tasteBefore.heading === 'What I know about your taste (10 lines)' && tasteBefore.open && !tasteBefore.outsidePro,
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
  await page.locator('.simple-pro > summary').click();
  await page.locator('#simple-taste-fold > summary').click();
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
    noCategoryTabs: s2.categoryTabs === 0,
    seeAllCollapsed: s2.seeAllSummary === 'See all 71' && s2.seeAllOpen === false && s2.seeAllCount === 0,
    assumptions: s2.assumptions.length === 4 && s2.assumptionsFill === 4 && s2.assumptionTags,
    noForbidden: s2.forbiddenVisible.length === 0,
    noDots: s2.dots === 0,
    noPlaceholders: s2.placeholders === 0,
    noSideways: s2.scrollWidth <= s2.clientWidth,
  });
  await shot(page, `${p}02-designs`);
  await shotAt(page, '#simple-seeall', `${p}02-designs-seeall`);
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
  await page.locator('#simple-seeall > summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-cards .v2-card').length === 71, null, { timeout: 5000 });
  const seeAllCards = await page.locator('.simple-cards .v2-card').count();
  await page.locator('#simple-seeall > summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-cards .v2-card').length === 6, null, { timeout: 5000 });
  const closedCards = await page.locator('.simple-cards .v2-card').count();
  await page.locator('.simple-cards .v2-card:nth-child(2) .v2-card__pick').click();
  await page.locator('.simple-cards .v2-card:nth-child(3) .v2-card__mix').click();
  const mixed = await page.evaluate(() => document.querySelector('[data-testid="look-choice"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  await page.locator('.simple-cards .v2-card:nth-child(3) .v2-card__mix').click();
  await page.locator('.simple-cards .v2-card:nth-child(1) .v2-card__pick').click();
  const cleared = await page.evaluate(() => document.querySelector('[data-testid="look-choice"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  assert(`${p}screen2-interactions`, {
    stackAdjustsOnTap: stackSelect === 1 && stackClosed,
    seeAllRevealsRest: seeAllCards === 71 && closedCards === 6,
    accentMixClear: /Accent from/.test(mixed) && !/Accent from/.test(cleared),
  });

  // Screen 3: full summary, one primary Build, quiet prompt check with click details, CLI line, copy.
  await page.locator('#simple-to-summary').click();
  await page.locator('.simple-summary').waitFor({ timeout: 10000 });
  const s3 = await summaryStats(page);
  assert(`${p}screen3`, {
    onePrimary: s3.primaryCount === 1 && s3.primary[0] === 'Build',
    hasLogo: s3.logo,
    oneSummary: ['Product', 'Users', 'Scope', 'Done'].every((label) => s3.editableLabels.includes(label)) && ['Design direction', 'Stack'].every((row) => s3.rows.includes(row)) && s3.rows.length === 2 && s3.checks === 10,
    quietCheck: s3.checkLine.startsWith('Prompt check passed') && s3.checkOpen === false && s3.acceptanceHidden,
    cliAboveBuild: s3.cliBeforeCheck && s3.buildAfterCli,
    tasteDefaults: s3.tasteNotes.some((note) => note.includes('From your taste:') && note.includes('React, Vite or Next')) && s3.tasteNotes.some((note) => note.includes('No emoji in UI copy') && note.includes('No fake metrics or invented numbers')),
    oneCount: s3.checkMeta.includes('13 of 13 checks'),
    cliOnce: s3.cli === `node bin/vortex.mjs "${BARBER}" --tool opencode --out .vortex`,
    assumptions: s3.assumptionsFill === 4,
    noDots: s3.dots === 0,
    noPlaceholders: s3.placeholders === 0,
    noSideways: s3.scrollWidth <= s3.clientWidth,
  });
  await shot(page, `${p}03-summary`);
  await shotAt(page, '.simple-check', `${p}03-summary-build`);
  console.log(`${p}03-summary`, JSON.stringify({ primary: s3.primary, checks: s3.checks, checkLine: s3.checkLine, cliOnce: s3.cli.length > 0 }));

  await page.locator('.simple-check__summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-rule').length === 13, null, { timeout: 5000 });
  const opened = await summaryStats(page);
  assert(`${p}prompt-check-details`, { detailsOnClick: opened.checkOpen && opened.rules === 13 && !opened.acceptanceHidden && opened.checks === 10 });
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
  await loadAllImages(page);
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
const TEAM_EXPORT = resolve('vortex-team.json');
const TEAM_LOCAL = resolve('.vortex', 'team.json');
const TASTE_LOCAL = resolve('.vortex', 'taste.md');
const SKILLOPT_LOCAL = resolve('.vortex', 'skillopt.json');

async function resetTeam() {
  await fetch(`${BASE}/api/team`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'remove' }) });
  rmSync(TEAM_EXPORT, { force: true });
}

async function voiceFlow(width, height, tag) {
  const p = `${tag}-`;
  // Listening and cleaned transcript states, with fake browser speech recognition.
  const { context, page } = await openPage(width, height, tag, 'fake');
  await page.locator('#v2-idea').waitFor({ timeout: 10000 });
  const voiceInitial = await page.evaluate(() => ({
    focused: document.activeElement?.id ?? '',
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    paste: Boolean(document.querySelector('#simple-voice-paste')),
    disclosure: Boolean(document.querySelector('[data-testid="voice-disclosure"]')),
  }));
  assert(`${p}voice-idle`, {
    inputFocused: voiceInitial.focused === 'v2-idea',
    micBesideInput: voiceInitial.mic && voiceInitial.paste,
    noDisclosureYet: !voiceInitial.disclosure,
  });
  await page.locator('#simple-voice-mic').click();
  await page.locator('[data-testid="voice-live"]').waitFor({ timeout: 5000 });
  await page.evaluate((text) => window.__voiceFake.instances.at(-1).emit(text, false), VOICE_RAW);
  await page.waitForFunction(() => document.querySelector('[data-testid="voice-live"] p')?.textContent?.includes('book cuts'), null, { timeout: 5000 });
  const voiceLive = await page.evaluate(() => ({
    text: document.querySelector('[data-testid="voice-live"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    stop: Boolean(document.querySelector('#simple-voice-stop')),
    disclosure: document.querySelector('[data-testid="voice-disclosure"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    hide: Boolean(document.querySelector('#simple-voice-hide')),
    value: document.querySelector('#v2-idea')?.value ?? '',
  }));
  assert(`${p}voice-listening`, {
    listeningState: /Listening/.test(voiceLive.text) && /book cuts for my barber shop/.test(voiceLive.text) && voiceLive.stop,
    emptyBeforeStop: voiceLive.value === '',
    audioLineAndHide: voiceLive.hide && /browser's speech service may send audio to the browser maker's servers/.test(voiceLive.disclosure) && /Do not use voice again/.test(voiceLive.disclosure),
  });
  await shot(page, `${p}01-voice-listening`);
  console.log(`${p}01-voice-listening`, JSON.stringify({ live: voiceLive.text, disclosure: voiceLive.disclosure }));
  await page.locator('#simple-voice-stop').click();
  await page.locator('[data-testid="voice-cleaned"]').waitFor({ timeout: 5000 });
  const voiceDone = await page.evaluate(() => ({
    value: document.querySelector('#v2-idea')?.value ?? '',
    cleaned: document.querySelector('[data-testid="voice-cleaned"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    undo: Boolean(document.querySelector('#simple-voice-undo')),
    screen: Boolean(document.querySelector('.simple-cards')),
  }));
  assert(`${p}voice-transcript`, {
    cleanedInBox: voiceDone.value === VOICE_CLEANED && !/\b(?:um|uh|you know)\b/i.test(voiceDone.value) && /^[A-Z]/.test(voiceDone.value),
    cleanedNoteWithUndo: voiceDone.cleaned.includes('Cleaned') && voiceDone.undo && voiceDone.cleaned.includes('Undo'),
    notAutoSent: !voiceDone.screen,
  });
  await shot(page, `${p}01-voice-transcript`);
  console.log(`${p}01-voice-transcript`, JSON.stringify({ value: voiceDone.value, note: voiceDone.cleaned }));
  await context.close();

  // Unsupported browser state: no mic button, one plain line, paste link still works.
  const noVoice = await openPage(width, height, `${tag}-voice-off`, 'off');
  await noVoice.page.locator('#v2-idea').waitFor({ timeout: 10000 });
  const unsupported = await noVoice.page.evaluate(() => ({
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    line: document.querySelector('[data-testid="voice-unsupported"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    paste: Boolean(document.querySelector('#simple-voice-paste')),
    focused: document.activeElement?.id ?? '',
  }));
  assert(`${p}voice-unsupported`, {
    noBrokenMic: !unsupported.mic && unsupported.paste && unsupported.focused === 'v2-idea',
    plainReason: /^Typing works\. The mic is off because this browser has no speech recognition\.$/.test(unsupported.line),
  });
  await shot(noVoice.page, `${p}01-voice-unsupported`);
  console.log(`${p}01-voice-unsupported`, JSON.stringify({ line: unsupported.line }));
  await noVoice.context.close();

  // Denied microphone state: mic hides and the reason stays plain.
  const deniedCtx = await openPage(width, height, `${tag}-voice-denied`, 'fake');
  await deniedCtx.page.locator('#v2-idea').waitFor({ timeout: 10000 });
  await deniedCtx.page.locator('#simple-voice-mic').click();
  await deniedCtx.page.locator('[data-testid="voice-live"]').waitFor({ timeout: 5000 });
  await deniedCtx.page.evaluate(() => window.__voiceFake.instances.at(-1).fail('not-allowed'));
  await deniedCtx.page.locator('[data-testid="voice-denied"]').waitFor({ timeout: 5000 });
  const denied = await deniedCtx.page.evaluate(() => ({
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    line: document.querySelector('[data-testid="voice-denied"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    paste: Boolean(document.querySelector('#simple-voice-paste')),
    live: Boolean(document.querySelector('[data-testid="voice-live"]')),
  }));
  assert(`${p}voice-denied`, {
    micOff: !denied.mic && !denied.live && denied.paste,
    plainReason: /^Typing works\. The mic is off because microphone access was denied\.$/.test(denied.line),
  });
  await shot(deniedCtx.page, `${p}01-voice-denied`);
  console.log(`${p}01-voice-denied`, JSON.stringify({ line: denied.line }));
  await deniedCtx.context.close();
}

async function teamFlow(width, height, tag) {
  await resetTeam();
  await fetch(`${BASE}/api/skillopt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reset' }) });
  const { context, page } = await openPage(width, height, tag);
  const p = `${tag}-team-`;
  await page.locator('#v2-idea').waitFor({ timeout: 10000 });
  await page.locator('.simple-pro > summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-market__pack').length >= 5, null, { timeout: 8000 });
  const teamFolds = await page.evaluate(() => ({
    team: document.querySelector('#simple-team-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    market: document.querySelector('#simple-market-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    taste: document.querySelector('#simple-taste-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    allClosed: ['#simple-team-fold', '#simple-market-fold', '#simple-taste-fold'].every((sel) => document.querySelector(sel)?.open === false),
  }));
  assert(`${p}pro-folds`, {
    counts: /^Team standards \(0 items\)$/.test(teamFolds.team) && /^Marketplace \(5 packs\)$/.test(teamFolds.market) && /^What I know about your taste \(10 lines\)$/.test(teamFolds.taste),
    collapsed: teamFolds.allClosed,
  });
  await page.locator('#simple-team-fold > summary').click();
  await page.locator('#simple-team-share').waitFor({ timeout: 5000 });

  // Export lives in Pro options only, writes root vortex-team.json, and holds only chosen items.
  const emptyTeam = await page.evaluate(async () => {
    const reply = await fetch('/api/team', { cache: 'no-store' });
    const data = await reply.json();
    return {
      inPro: Boolean(document.querySelector('.simple-team')) && Boolean(document.querySelector('.simple-pro')?.contains(document.querySelector('.simple-team'))),
      empty: document.querySelector('[data-testid="team-empty"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      items: (data?.team?.stackDefaults?.length ?? 0) + (data?.team?.referenceCards?.length ?? 0) + (data?.team?.hardRules?.length ?? 0),
      shareVisible: Boolean(document.querySelector('#simple-team-share')),
      loadVisible: Boolean(document.querySelector('#simple-team-load')),
    };
  });
  await page.locator('#simple-team-share').click();
  await page.locator('#simple-share-author').fill('Priya');
  await page.locator('input[data-share-stack="hosted-web"]').check();
  await page.locator('input[data-share-card="raycast"]').check();
  await page.locator('input[data-share-rule="no-emoji"]').check();
  await page.locator('input[data-share-rule="no-fake-metrics"]').check();
  await shotAt(page, '.simple-team-share', `${p}01-pro-team-share`);
  await page.locator('#simple-share-write').click();
  await page.waitForFunction(() => document.querySelector('.simple-team [role="status"]')?.textContent?.includes('Wrote vortex-team.json'), null, { timeout: 8000 });
  const exportExists = existsSync(TEAM_EXPORT);
  const exportRaw = exportExists ? readFileSync(TEAM_EXPORT, 'utf8') : '';
  const exportJson = exportExists ? JSON.parse(exportRaw) : null;
  const exportNotice = await page.evaluate(() => document.querySelector('.simple-team [role="status"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  rmSync(TEAM_EXPORT, { force: true });
  assert(`${p}team-export`, {
    inProOnly: emptyTeam.inPro && emptyTeam.shareVisible && emptyTeam.loadVisible && emptyTeam.items === 0 && /No team standards loaded/.test(emptyTeam.empty),
    wroteRootFile: exportExists && exportNotice.includes('vortex-team.json'),
    onlyChosen: Boolean(exportJson) && Object.keys(exportJson).sort().join(',') === 'author,date,hardRules,referenceCards,stackDefaults' && exportJson.author === 'Priya' && exportJson.stackDefaults.length === 1 && exportJson.stackDefaults[0].name === 'Hosted Next.js app' && exportJson.stackDefaults[0].stackId === 'hosted-web' && exportJson.referenceCards.length === 1 && exportJson.referenceCards[0].id === 'raycast' && exportJson.hardRules.length === 2 && exportJson.hardRules.every((rule) => ['no-emoji', 'no-fake-metrics'].includes(rule.id)),
    noPrivateData: !/taste|token|api[_-]?key|sk-|\/workspace\/|\/tmp\//i.test(exportRaw),
    rootExportGone: !existsSync(TEAM_EXPORT),
  });
  console.log(`${p}01-pro-team-share`, JSON.stringify({ bytes: exportRaw.length, keys: exportJson ? Object.keys(exportJson) : [], notice: exportNotice }));

  // Import with no author: preview shows no author, asks, and writes nothing before confirm.
  const priyaFile = JSON.stringify({
    date: '2026-12-25',
    stackDefaults: [{ name: 'Hosted Next.js app', stackId: 'local-web' }],
    referenceCards: [{ id: 'raycast', name: 'Raycast' }],
    hardRules: [
      { id: 'no-emoji', text: 'No emoji in any UI.' },
      { id: 'no-fake-metrics', text: 'No fake metrics or invented numbers.' },
    ],
  }, null, 2);
  const teamBeforeImport = existsSync(TEAM_LOCAL) ? readFileSync(TEAM_LOCAL, 'utf8') : '';
  await page.setInputFiles('#simple-team-file', { name: 'vortex-team.json', mimeType: 'application/json', buffer: Buffer.from(priyaFile) });
  await page.locator('.simple-team-preview').waitFor({ timeout: 8000 });
  const previewState = await page.evaluate(async () => {
    const reply = await fetch('/api/team', { cache: 'no-store' });
    const data = await reply.json();
    const preview = document.querySelector('.simple-team-preview');
    const apply = document.querySelector('#simple-team-apply');
    return {
      text: preview?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      fromNoAuthor: [...(preview?.querySelectorAll('.simple-team__from') ?? [])].every((el) => el.textContent?.trim() === 'from no author'),
      authorAsk: Boolean(document.querySelector('#simple-team-author-ask')),
      applyDisabled: Boolean(apply?.disabled),
      cancelVisible: Boolean(document.querySelector('#simple-team-cancel')),
      fileItems: (data?.team?.stackDefaults?.length ?? 0) + (data?.team?.referenceCards?.length ?? 0) + (data?.team?.hardRules?.length ?? 0),
    };
  });
  await shotAt(page, '.simple-team-preview', `${p}01-pro-team-preview`);
  const beforeApplyRaw = existsSync(TEAM_LOCAL) ? readFileSync(TEAM_LOCAL, 'utf8') : '';
  await page.locator('#simple-team-author-ask').fill('Priya');
  await page.waitForFunction(() => document.querySelector('#simple-team-apply')?.disabled === false, null, { timeout: 3000 });
  await page.locator('#simple-team-apply').click();
  await page.waitForFunction(() => document.querySelector('.simple-team [role="status"]')?.textContent?.includes('Team standards loaded'), null, { timeout: 8000 });
  const loadedTeam = await page.evaluate(async () => {
    const reply = await fetch('/api/team', { cache: 'no-store' });
    const data = await reply.json();
    const rows = [...document.querySelectorAll('.simple-team__list li')].map((li) => li.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    return {
      team: data?.team,
      rows,
      sectionText: document.querySelector('.simple-team')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      fromLines: [...document.querySelectorAll('.simple-team__from')].map((el) => el.textContent?.trim() ?? ''),
      notice: document.querySelector('.simple-team [role="status"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      fold: document.querySelector('#simple-team-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    };
  });
  const loadedRaw = readFileSync(TEAM_LOCAL, 'utf8');
  const loadedJson = JSON.parse(loadedRaw);
  await shotAt(page, '.simple-team', `${p}01-pro-team`);
  assert(`${p}team-import`, {
    previewSaysNoAuthor: /From no author/.test(previewState.text) && previewState.fromNoAuthor && previewState.authorAsk && previewState.applyDisabled && previewState.cancelVisible,
    nothingBeforeConfirm: previewState.fileItems === 0 && beforeApplyRaw === teamBeforeImport,
    savedWithAuthor: loadedJson.author === 'Priya' && loadedJson.date === '2026-12-25' && loadedJson.stackDefaults[0].author === 'Priya' && loadedJson.referenceCards[0].author === 'Priya' && loadedJson.hardRules.every((rule) => rule.author === 'Priya'),
    allLinesShowAuthor: loadedTeam.rows.length === 4 && loadedTeam.sectionText.includes('File author: Priya') && loadedTeam.fromLines.length === 4 && loadedTeam.fromLines.every((line) => line === 'from Priya'),
    foldCount: loadedTeam.fold === 'Team standards (4 items)',
    notice: loadedTeam.notice.includes('Team standards loaded'),
  });
  console.log(`${p}01-pro-team`, JSON.stringify({ author: loadedJson.author, rows: loadedTeam.rows.length, from: loadedTeam.fromLines }));

  // Hard rules show once in Pro options, inside team standards only. Personal taste holds only personal lines.
  await page.locator('#simple-taste-fold > summary').click();
  const rulesOnce = await page.evaluate(() => {
    const teamRows = [...document.querySelectorAll('.simple-team__list li')];
    const hardRules = teamRows.filter((row) => row.textContent?.includes('Hard rule:'));
    const tasteRows = [...document.querySelectorAll('.simple-taste__list li')];
    return {
      teamHardRules: hardRules.length,
      teamSources: hardRules.map((row) => row.querySelector('.simple-team__from')?.textContent?.trim() ?? ''),
      teamTexts: hardRules.map((row) => row.textContent?.replace(/\s+/g, ' ').trim() ?? ''),
      tasteTeamRows: document.querySelectorAll('.simple-taste__list-team').length,
      tasteMentionsRules: tasteRows.filter((row) => /Hard rule|No emoji in any UI|No fake metrics or invented numbers/.test(row.textContent ?? '')).length,
      personalTaste: tasteRows.length,
      personalRemove: document.querySelectorAll('.simple-taste__remove').length,
      tasteOpen: document.querySelector('#simple-taste-fold')?.open === true,
    };
  });
  await shotAt(page, '.simple-pro', `${p}01-pro-team-rules`);
  assert(`${p}team-hard-rules-once`, {
    shownOnceInTeam: rulesOnce.teamHardRules === 2 && rulesOnce.teamSources.every((source) => source === 'from Priya') && rulesOnce.teamTexts.some((text) => text.includes('No emoji in any UI.')),
    notRepeatedInTaste: rulesOnce.tasteTeamRows === 0 && rulesOnce.personalTaste === 10 && rulesOnce.tasteOpen,
    personalStays: rulesOnce.personalRemove === 10,
  });
  console.log(`${p}01-pro-team-rules`, JSON.stringify({ hardRulesInTeam: rulesOnce.teamHardRules, tasteTeamRows: rulesOnce.tasteTeamRows, personal: rulesOnce.personalTaste, sources: rulesOnce.teamSources }));

  // Screen 2 uses the team stack default and shared card ranking, with author and clash reason.
  await page.locator('#v2-idea').fill(BARBER);
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  await loadAllImages(page);
  const s2team = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.simple-cards .v2-card')];
    const raycast = cards.find((card) => card.getAttribute('data-card') === 'raycast');
    const teamLineEl = document.querySelector('.simple-stackline .simple-team-line');
    let teamLineRects = 0;
    if (teamLineEl) {
      const range = document.createRange();
      range.selectNodeContents(teamLineEl);
      teamLineRects = [...range.getClientRects()].filter((rect) => rect.width > 0).length;
    }
    return {
      stackLine: document.querySelector('.simple-stackline')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      teamLine: teamLineEl?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      teamLineRects,
      order: cards.map((card) => card.getAttribute('data-card')),
      raycastIndex: cards.findIndex((card) => card.getAttribute('data-card') === 'raycast'),
      sharedBadge: raycast?.querySelector('.v2-card__badge--shared')?.textContent?.trim() ?? '',
      sharedReason: raycast?.querySelector('.v2-card__reason')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });
  await page.locator('#simple-stack-toggle').click();
  const stackOptions = await page.evaluate(() => [...document.querySelectorAll('#v2-stack option')].map((el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? ''));
  await page.locator('#simple-stack-toggle').click();
  await shot(page, `${p}02-designs-team`);
  await shotAt(page, '.simple-cards .v2-card[data-card="raycast"]', `${p}02-designs-team-cards`);
  assert(`${p}team-screen2`, {
    stackLineTeam: /Hosted Next\.js app\./.test(s2team.stackLine) && /Stack from Priya wins over your default\./.test(s2team.stackLine) && !/Team default from|Builds with|Team wins/.test(s2team.stackLine),
    stackReasonOneLine: s2team.teamLine === 'Stack from Priya wins over your default.' && s2team.teamLineRects === 1,
    stackOptionTeam: stackOptions.some((line) => line.includes('Hosted Next.js app (from Priya)')),
    sharedCardVisible: s2team.raycastIndex >= 0 && s2team.sharedBadge === 'Shared from Priya' && s2team.sharedReason.includes('shared from Priya'),
    sharedCardInTopSix: s2team.raycastIndex >= 0 && s2team.raycastIndex < 6 && s2team.order.includes('raycast'),
    noSideways: s2team.scrollWidth <= s2team.clientWidth,
  });
  console.log(`${p}02-designs-team`, JSON.stringify({ stackLine: s2team.stackLine, raycastIndex: s2team.raycastIndex, badge: s2team.sharedBadge, reason: s2team.sharedReason }));

  // Make one real pick so SkillOpt has data to prove the remove path leaves it untouched.
  await page.locator('.simple-cards .v2-card[data-card="raycast"] .v2-card__pick').click();
  await page.waitForFunction(async () => {
    const reply = await fetch('/api/skillopt', { cache: 'no-store' });
    const data = await reply.json();
    return (data?.state?.totalEvents ?? 0) > 0;
  }, null, { timeout: 8000 });

  // Screen 3 shows team notes, 15 checks, and linter rules named team rule from Priya.
  await page.locator('#simple-to-summary').click();
  await page.locator('.simple-summary').waitFor({ timeout: 10000 });
  const s3team = await summaryStats(page);
  assert(`${p}team-screen3`, {
    teamStackNote: s3team.tasteNotes.some((note) => note === 'Stack from Priya wins over your default.') && s3team.tasteNotes.some((note) => note.includes('Team stack defaults: Hosted Next.js app from Priya')) && !s3team.tasteNotes.some((note) => /Team default from|Team wins/.test(note)) && !s3team.tasteNotes.some((note) => /^Stack from|^Team stack defaults/.test(note) && /Builds with/.test(note)),
    teamRulesNote: s3team.tasteNotes.some((note) => note.includes('Team rules:') && note.includes('from Priya') && note.includes('No emoji in any UI.')),
    checksCount: s3team.checkMeta.includes('15 of 15 checks'),
    quietPass: s3team.checkLine.startsWith('Prompt check passed') && s3team.checkOpen === false,
    noSideways: s3team.scrollWidth <= s3team.clientWidth,
  });
  await shot(page, `${p}03-summary-team`);
  await page.locator('.simple-check__summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-rule').length === 15, null, { timeout: 5000 });
  const rulesOpen = await page.evaluate(() => {
    const rules = [...document.querySelectorAll('.simple-rule')].map((el) => ({
      name: el.querySelector('.simple-rule__name')?.textContent?.trim() ?? '',
      pass: el.classList.contains('is-pass'),
      id: el.getAttribute('data-rule') ?? '',
    }));
    return { rules, teamRules: rules.filter((rule) => rule.name === 'team rule from Priya') };
  });
  await shotAt(page, '.simple-check', `${p}03-summary-team-rules`);
  assert(`${p}team-linter-rules`, {
    fifteenRules: rulesOpen.rules.length === 15 && rulesOpen.rules.every((rule) => rule.pass),
    twoTeamRules: rulesOpen.teamRules.length === 2 && rulesOpen.teamRules.every((rule) => rule.id.startsWith('team-rule-')),
  });
  console.log(`${p}03-summary-team`, JSON.stringify({ notes: s3team.tasteNotes.filter((note) => note.includes('Team') || note.includes('team')), meta: s3team.checkMeta }));
  await page.locator('.simple-check__summary').click();

  // Remove path: navigate back to screen 1, confirm twice, clear only team standards.
  await page.locator('.simple-back').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 10000 });
  await page.locator('.simple-back').click();
  await page.locator('#v2-idea').waitFor({ timeout: 10000 });
  const beforeRemove = await page.evaluate(async () => {
    const tasteReply = await fetch('/api/taste', { cache: 'no-store' });
    const taste = await tasteReply.json();
    const learnReply = await fetch('/api/skillopt', { cache: 'no-store' });
    const learn = await learnReply.json();
    return { tasteLines: taste?.taste?.lines?.length ?? -1, totalEvents: learn?.state?.totalEvents ?? -1 };
  });
  const tasteRawBefore = existsSync(TASTE_LOCAL) ? readFileSync(TASTE_LOCAL, 'utf8') : '';
  const skilloptRawBefore = existsSync(SKILLOPT_LOCAL) ? readFileSync(SKILLOPT_LOCAL, 'utf8') : '';
  await page.locator('.simple-pro > summary').click();
  await page.locator('#simple-team-fold > summary').click();
  await page.locator('#simple-team-remove').waitFor({ timeout: 5000 });
  await page.locator('#simple-team-remove').click();
  await page.locator('#simple-team-remove-yes').waitFor({ timeout: 3000 });
  const removeAsk = await page.evaluate(() => document.querySelector('.simple-team .simple-confirm')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  await shotAt(page, '.simple-team', `${p}01-pro-team-remove`);
  await page.locator('#simple-team-remove-no').click();
  await page.waitForFunction(() => !document.querySelector('#simple-team-remove-yes'), null, { timeout: 3000 });
  const afterCancel = JSON.parse(readFileSync(TEAM_LOCAL, 'utf8'));
  await page.locator('#simple-team-remove').click();
  await page.locator('#simple-team-remove-yes').click();
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="team-empty"]')), null, { timeout: 8000 });
  const afterRemove = await page.evaluate(async () => {
    const tasteReply = await fetch('/api/taste', { cache: 'no-store' });
    const taste = await tasteReply.json();
    const learnReply = await fetch('/api/skillopt', { cache: 'no-store' });
    const learn = await learnReply.json();
    const teamReply = await fetch('/api/team', { cache: 'no-store' });
    const team = await teamReply.json();
    return {
      tasteLines: taste?.taste?.lines?.length ?? -1,
      totalEvents: learn?.state?.totalEvents ?? -1,
      team,
      removeGone: !document.querySelector('#simple-team-remove'),
      emptyText: document.querySelector('[data-testid="team-empty"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      notice: document.querySelector('.simple-team [role="status"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    };
  });
  const cleared = JSON.parse(readFileSync(TEAM_LOCAL, 'utf8'));
  assert(`${p}team-remove`, {
    asksFirst: /Remove team standards\? Personal taste and learning stay\./.test(removeAsk) && /Yes, remove/.test(removeAsk) && /Cancel/.test(removeAsk),
    cancelKeeps: afterCancel.stackDefaults.length === 1 && afterCancel.referenceCards.length === 1 && afterCancel.hardRules.length === 2,
    clearedFile: cleared.stackDefaults.length === 0 && cleared.referenceCards.length === 0 && cleared.hardRules.length === 0 && cleared.author === '',
    uiCleared: afterRemove.removeGone && /No team standards loaded/.test(afterRemove.emptyText) && afterRemove.notice.includes('Team standards removed. Taste and learning stay.'),
    tasteUntouched: beforeRemove.tasteLines === 10 && afterRemove.tasteLines === 10 && (existsSync(TASTE_LOCAL) ? readFileSync(TASTE_LOCAL, 'utf8') : '') === tasteRawBefore,
    skilloptHasData: beforeRemove.totalEvents > 0,
    skilloptUntouched: beforeRemove.totalEvents > 0 && beforeRemove.totalEvents === afterRemove.totalEvents && (existsSync(SKILLOPT_LOCAL) ? readFileSync(SKILLOPT_LOCAL, 'utf8') : '') === skilloptRawBefore,
  });
  console.log(`${p}01-pro-team-remove`, JSON.stringify({ ask: removeAsk, tasteBefore: beforeRemove.tasteLines, tasteAfter: afterRemove.tasteLines, events: afterRemove.totalEvents }));
  await context.close();
}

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

async function marketFlow(width, height, tag) {
  await resetTeam();
  await fetch(`${BASE}/api/skillopt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reset' }) });
  const { context, page } = await openPage(width, height, tag);
  await page.locator('#v2-idea').waitFor({ timeout: 10000 });
  await page.locator('.simple-pro > summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.simple-market__pack').length >= 5, null, { timeout: 8000 });
  const marketFold = await page.evaluate(() => ({
    text: document.querySelector('#simple-market-fold > summary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    open: document.querySelector('#simple-market-fold')?.open === true,
  }));
  await page.locator('#simple-market-fold > summary').click();
  await page.locator('.simple-market').waitFor({ timeout: 8000 });
  assert(`${tag}-market-fold`, {
    collapsedLine: marketFold.text === 'Marketplace (5 packs)' && marketFold.open === false,
    opensInOneClick: (await page.locator('#simple-market-fold').evaluate((el) => el.open)) === true,
  });

  // Marketplace list lives in Pro options only, with name, description, author and counts.
  const marketList = await page.evaluate(() => {
    const packs = [...document.querySelectorAll('.simple-market > .simple-market__list > .simple-market__pack')];
    return {
      inPro: Boolean(document.querySelector('.simple-market')) && Boolean(document.querySelector('.simple-pro')?.contains(document.querySelector('.simple-market'))),
      count: packs.length,
      names: packs.map((pack) => pack.querySelector('.simple-market__name')?.textContent?.trim() ?? ''),
      descriptions: packs.map((pack) => pack.querySelector('.simple-market__desc')?.textContent?.trim() ?? ''),
      authors: packs.map((pack) => pack.querySelector('.simple-market__author')?.textContent?.trim() ?? ''),
      adds: packs.map((pack) => pack.querySelector('.simple-market__adds')?.textContent?.trim() ?? ''),
      previewButtons: packs.filter((pack) => pack.querySelector('[id^="market-preview-"]')).length,
      directInstall: packs.reduce((sum, pack) => sum + pack.querySelectorAll('[id^="market-install-"]').length, 0),
      text: document.querySelector('.simple-market')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    };
  });
  assert(`${tag}-market-list`, {
    inProOnly: marketList.inPro && marketList.count === 5 && marketList.previewButtons === 5 && marketList.directInstall === 0,
    authorsAllSeed: marketList.authors.length === 5 && marketList.authors.every((author) => author === 'by vortex seed'),
    realDescriptions: marketList.descriptions.length === 5 && marketList.descriptions.every((line) => line.length > 10 && !/rating|reviews?|users?|installs?|downloads?/i.test(line)),
    addsCounts: marketList.adds.length === 5 && marketList.adds.every((line) => /^Adds \d+ stacks?, \d+ cards?, \d+ rules?$/.test(line)),
    noEmojiOrEmDash: !/\p{Extended_Pictographic}|\u2014/u.test(marketList.text),
  });
  await shotAt(page, '.simple-market', `${tag}-01-pro-market`);
  console.log(`${tag}-01-pro-market`, JSON.stringify({ names: marketList.names, authors: marketList.authors, adds: marketList.adds }));

  // Preview a pack; nothing installs until the confirm button.
  await page.locator('#market-preview-static-portfolio').click();
  await page.locator('.simple-market .simple-team-preview').waitFor({ timeout: 8000 });
  const previewOne = await page.evaluate(async () => {
    const box = document.querySelector('.simple-market .simple-team-preview');
    const teamReply = await fetch('/api/team', { cache: 'no-store' });
    const teamData = await teamReply.json();
    const marketReply = await fetch('/api/marketplace', { cache: 'no-store' });
    const marketData = await marketReply.json();
    return {
      text: box?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      from: [...(box?.querySelectorAll('.simple-team__from') ?? [])].map((el) => el.textContent?.trim() ?? ''),
      events: [...(box?.querySelectorAll('.simple-team__events li') ?? [])].map((li) => ({ kind: li.getAttribute('data-kind'), text: li.textContent?.replace(/\s+/g, ' ').trim() ?? '' })),
      apply: document.querySelector('#simple-team-apply')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      cancel: Boolean(document.querySelector('#simple-team-cancel')),
      items: ['stackDefaults', 'referenceCards', 'hardRules'].reduce((sum, key) => sum + (teamData?.team?.[key]?.length ?? 0), 0),
      installed: (marketData?.installed ?? []).length,
    };
  });
  const previewOneClashes = previewOne.events.filter((event) => event.kind === 'clash');
  assert(`${tag}-market-preview`, {
    showsPack: /Pack preview/.test(previewOne.text) && /Static portfolio/.test(previewOne.text) && /From vortex seed/.test(previewOne.text) && /Nothing changes until you install/.test(previewOne.text),
    clashCopyShort: previewOneClashes.some((event) => event.text.includes('Clash on stack "Local web app". Pack wins over your default.')) && previewOneClashes.every((event) => !/vortex seed|Team wins|Team default from|Builds with|replaced|no author/.test(event.text)),
    itemsAndAuthor: previewOne.from.length === 5 && previewOne.from.every((line) => line === 'from vortex seed') && previewOne.text.includes('Stack default: Local web app') && previewOne.text.includes('Reference card: Savee') && previewOne.text.includes('Hard rule: Use real screenshots, not placeholders.'),
    staysUninstalled: previewOne.apply === 'Install pack' && previewOne.cancel && previewOne.items === 0 && previewOne.installed === 0,
  });
  await page.locator('.simple-market .simple-team-preview').scrollIntoViewIfNeeded();
  await shotAt(page, '.simple-market .simple-team-preview', `${tag}-01-pro-market-preview`);
  console.log(`${tag}-01-pro-market-preview`, JSON.stringify({ apply: previewOne.apply, from: previewOne.from, itemsBeforeConfirm: previewOne.items }));

  // Confirm install of the first pack.
  await page.locator('#simple-team-apply').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="market-notice"]')?.textContent?.includes('Installed Static portfolio'), null, { timeout: 8000 });
  const installedOne = await page.evaluate(async () => {
    const teamReply = await fetch('/api/team', { cache: 'no-store' });
    const teamData = await teamReply.json();
    const marketReply = await fetch('/api/marketplace', { cache: 'no-store' });
    const marketData = await marketReply.json();
    const pack = document.querySelector('.simple-market__pack[data-pack="seed-static-portfolio"]');
    return {
      mark: pack?.querySelector('.simple-market__mark')?.textContent?.trim() ?? '',
      uninstall: Boolean(pack?.querySelector('#market-uninstall-seed-static-portfolio')),
      notice: document.querySelector('[data-testid="market-notice"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      team: teamData?.team,
      installed: (marketData?.installed ?? []).map((entry) => entry.id),
      previewStillOpen: Boolean(document.querySelector('.simple-market .simple-team-preview')),
    };
  });
  assert(`${tag}-market-install`, {
    savedWithAuthor: installedOne.team.stackDefaults.length === 1 && installedOne.team.stackDefaults[0].author === 'vortex seed' && installedOne.team.referenceCards.length === 2 && installedOne.team.referenceCards.every((entry) => entry.author === 'vortex seed') && installedOne.team.hardRules.length === 2,
    markedInstalled: installedOne.mark === 'Installed' && installedOne.uninstall && installedOne.notice.includes('Installed Static portfolio') && !installedOne.previewStillOpen,
    stateRecorded: installedOne.installed.length === 1 && installedOne.installed[0] === 'seed-static-portfolio',
  });

  // Preview the second pack: the rule clash shows winner vortex seed before install.
  await page.locator('#market-preview-next-marketing').click();
  await page.locator('.simple-market .simple-team-preview').waitFor({ timeout: 8000 });
  const previewTwo = await page.evaluate(async () => {
    const box = document.querySelector('.simple-market .simple-team-preview');
    const teamReply = await fetch('/api/team', { cache: 'no-store' });
    const teamData = await teamReply.json();
    const marketReply = await fetch('/api/marketplace', { cache: 'no-store' });
    const marketData = await marketReply.json();
    return {
      text: box?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      events: [...(box?.querySelectorAll('.simple-team__events li') ?? [])].map((li) => ({ kind: li.getAttribute('data-kind'), text: li.textContent?.replace(/\s+/g, ' ').trim() ?? '' })),
      stacks: teamData?.team?.stackDefaults?.length ?? -1,
      installed: (marketData?.installed ?? []).length,
    };
  });
  const clashEvent = previewTwo.events.find((event) => event.kind === 'clash' && /no-gradient/.test(event.text));
  assert(`${tag}-market-clash-preview`, {
    clashShownWithWinner: Boolean(clashEvent) && /Clash on rule "no-gradient"\. New pack wins over earlier pack\./.test(clashEvent?.text ?? '') && /Next marketing site/.test(previewTwo.text),
    clashCopyShort: previewTwo.events.filter((event) => event.kind === 'clash').every((event) => !/vortex seed|Team wins|Team default from|Builds with|replaced|no author/.test(event.text)) && previewTwo.events.some((event) => event.kind === 'clash' && /Clash on stack "Hosted Next\.js app"\. Pack wins over your default\./.test(event.text)),
    stillUninstalled: previewTwo.stacks === 1 && previewTwo.installed === 1,
  });
  await shotAt(page, '.simple-market .simple-team-preview', `${tag}-01-pro-market-clash`);
  console.log(`${tag}-01-pro-market-clash`, JSON.stringify({ events: previewTwo.events }));

  // Confirm install of the second pack; stack line and shared card marks follow.
  await page.locator('#simple-team-apply').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="market-notice"]')?.textContent?.includes('Installed Next marketing site'), null, { timeout: 8000 });
  await page.locator('#v2-idea').fill(BARBER);
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  await loadAllImages(page);
  const marketScreen = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.simple-cards .v2-card')];
    const framer = cards.find((card) => card.getAttribute('data-card') === 'framer');
    const stripe = cards.find((card) => card.getAttribute('data-card') === 'stripe');
    const teamLineEl = document.querySelector('.simple-stackline .simple-team-line');
    let teamLineRects = 0;
    if (teamLineEl) {
      const range = document.createRange();
      range.selectNodeContents(teamLineEl);
      teamLineRects = [...range.getClientRects()].filter((rect) => rect.width > 0).length;
    }
    return {
      stackLine: document.querySelector('.simple-stackline')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      teamLine: teamLineEl?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      teamLineRects,
      order: cards.map((card) => card.getAttribute('data-card')),
      framerIndex: cards.findIndex((card) => card.getAttribute('data-card') === 'framer'),
      framerBadge: framer?.querySelector('.v2-card__badge--shared')?.textContent?.trim() ?? '',
      framerReason: framer?.querySelector('.v2-card__reason')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      stripeSeen: Boolean(stripe),
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });
  await shot(page, `${tag}-02-designs-market`);
  await shotAt(page, '.simple-cards .v2-card[data-card="framer"]', `${tag}-02-designs-market-card`);
  assert(`${tag}-market-screen2`, {
    stackLineInstalled: /Hosted Next\.js app\./.test(marketScreen.stackLine) && /Pack wins over your default\./.test(marketScreen.stackLine) && !/vortex seed|Team default from|Builds with|Team wins/.test(marketScreen.stackLine),
    stackReasonOneLine: marketScreen.teamLine === 'Pack wins over your default.' && marketScreen.teamLineRects === 1,
    sharedMarkAndAuthor: marketScreen.framerIndex >= 0 && marketScreen.framerBadge === 'Shared from vortex seed' && marketScreen.framerReason.includes('shared from vortex seed'),
    sharedCardInTopSix: marketScreen.framerIndex >= 0 && marketScreen.framerIndex < 6 && marketScreen.order.includes('framer'),
    noSideways: marketScreen.scrollWidth <= marketScreen.clientWidth,
  });
  console.log(`${tag}-02-designs-market`, JSON.stringify({ stackLine: marketScreen.stackLine, order: marketScreen.order, framerIndex: marketScreen.framerIndex, badge: marketScreen.framerBadge }));

  // Back to screen 1: uninstall the first pack only; the second pack stays.
  await page.locator('.simple-back').click();
  await page.locator('#v2-idea').waitFor({ timeout: 8000 });
  await page.locator('.simple-pro > summary').click();
  await page.locator('#simple-market-fold > summary').click();
  await page.waitForFunction(() => Boolean(document.querySelector('#market-uninstall-seed-static-portfolio')), null, { timeout: 8000 });
  await page.locator('.simple-market').scrollIntoViewIfNeeded();
  await shotAt(page, '.simple-market', `${tag}-01-pro-market-installed`);
  await page.locator('#market-uninstall-seed-static-portfolio').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="market-notice"]')?.textContent?.includes('Uninstalled Static portfolio'), null, { timeout: 8000 });
  const afterUninstall = await page.evaluate(async () => {
    const teamReply = await fetch('/api/team', { cache: 'no-store' });
    const teamData = await teamReply.json();
    const marketReply = await fetch('/api/marketplace', { cache: 'no-store' });
    const marketData = await marketReply.json();
    const staticPack = document.querySelector('.simple-market__pack[data-pack="seed-static-portfolio"]');
    const nextPack = document.querySelector('.simple-market__pack[data-pack="seed-next-marketing"]');
    return {
      team: teamData?.team,
      installed: (marketData?.installed ?? []).map((entry) => entry.id),
      staticMark: staticPack?.querySelector('.simple-market__mark')?.textContent?.trim() ?? '',
      nextMark: nextPack?.querySelector('.simple-market__mark')?.textContent?.trim() ?? '',
      notice: document.querySelector('[data-testid="market-notice"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    };
  });
  assert(`${tag}-market-uninstall`, {
    onlyFirstGone: afterUninstall.team.stackDefaults.length === 1 && afterUninstall.team.stackDefaults[0].name === 'Hosted Next.js app' && afterUninstall.team.referenceCards.map((entry) => entry.id).sort().join(',') === 'framer,stripe,vercel' && afterUninstall.team.hardRules.length === 1 && afterUninstall.team.hardRules[0].text === 'No decorative gradients behind copy.',
    otherPackStays: JSON.stringify(afterUninstall.installed) === JSON.stringify(['seed-next-marketing']) && afterUninstall.staticMark === '' && afterUninstall.nextMark === 'Installed' && afterUninstall.notice.includes('Uninstalled Static portfolio'),
  });
  console.log(`${tag}-01-pro-market-installed`, JSON.stringify({ stack: afterUninstall.team.stackDefaults.map((entry) => `${entry.name} from ${entry.author}`), cards: afterUninstall.team.referenceCards.map((entry) => entry.id), rules: afterUninstall.team.hardRules.map((rule) => rule.text), installed: afterUninstall.installed }));

  // Malformed bundle: one plain line with the pack name, nothing applied.
  const beforeBad = readFileSync(TEAM_LOCAL, 'utf8');
  await page.setInputFiles('#simple-market-file', { name: 'broken-pack.json', mimeType: 'application/json', buffer: Buffer.from('{ "name": "Broken pack", "author": "vortex seed", ') });
  await page.locator('[data-testid="market-error"]').waitFor({ timeout: 8000 });
  const badState = await page.evaluate(async () => {
    const marketReply = await fetch('/api/marketplace', { cache: 'no-store' });
    const marketData = await marketReply.json();
    const line = document.querySelector('[data-testid="market-error"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    return { line, errorCount: document.querySelectorAll('[data-testid="market-error"]').length, previewOpen: Boolean(document.querySelector('.simple-market .simple-team-preview')), installed: (marketData?.installed ?? []).length };
  });
  assert(`${tag}-market-malformed`, {
    onePlainLineWithPackName: badState.errorCount === 1 && /^Could not open broken-pack: This file is not valid JSON\. Nothing was applied\.$/.test(badState.line),
    appliesNothing: !badState.previewOpen && badState.installed === 1 && readFileSync(TEAM_LOCAL, 'utf8') === beforeBad,
  });
  console.log(`${tag}-market-malformed`, JSON.stringify({ line: badState.line, installed: badState.installed }));

  // Open a bundle file: same preview and install path, then uninstall the custom pack.
  const sentBundle = JSON.stringify({
    name: 'Sent bundle',
    description: 'A local bundle file with one stack, one card and one rule.',
    author: 'local bundle',
    date: '2026-12-25',
    stackDefaults: [{ name: 'Node CLI tool', stackId: 'cli-node' }],
    referenceCards: [{ id: 'plausible', name: 'Plausible' }],
    hardRules: [{ id: 'no-em-dash', text: 'No em dashes in copy.' }],
  }, null, 2);
  await page.setInputFiles('#simple-market-file', { name: 'sent-bundle.json', mimeType: 'application/json', buffer: Buffer.from(sentBundle) });
  await page.locator('.simple-market .simple-team-preview').waitFor({ timeout: 8000 });
  const sentPreview = await page.evaluate(() => {
    const box = document.querySelector('.simple-market .simple-team-preview');
    return {
      text: box?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      from: [...(box?.querySelectorAll('.simple-team__from') ?? [])].map((el) => el.textContent?.trim() ?? ''),
      apply: document.querySelector('#simple-team-apply')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    };
  });
  assert(`${tag}-market-file-preview`, {
    samePreviewPath: /Pack preview/.test(sentPreview.text) && /Sent bundle/.test(sentPreview.text) && /From local bundle/.test(sentPreview.text) && sentPreview.apply === 'Install pack',
    showsItems: sentPreview.from.length === 3 && sentPreview.from.every((line) => line === 'from local bundle') && sentPreview.text.includes('Stack default: Node CLI tool'),
  });
  await page.locator('#simple-team-apply').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="market-notice"]')?.textContent?.includes('Installed Sent bundle'), null, { timeout: 8000 });
  const sentInstalled = await page.evaluate(async () => {
    const marketReply = await fetch('/api/marketplace', { cache: 'no-store' });
    const marketData = await marketReply.json();
    const custom = document.querySelector('.simple-market__pack[data-pack="file-sent-bundle"]');
    return {
      customVisible: Boolean(custom) && Boolean(document.querySelector('.simple-market__custom')),
      author: custom?.querySelector('.simple-market__author')?.textContent?.trim() ?? '',
      uninstall: Boolean(custom?.querySelector('#market-uninstall-file-sent-bundle')),
      installed: (marketData?.installed ?? []).map((entry) => entry.id),
    };
  });
  assert(`${tag}-market-file-install`, {
    customPackShown: sentInstalled.customVisible && sentInstalled.author === 'by local bundle' && sentInstalled.uninstall && sentInstalled.installed.includes('file-sent-bundle'),
    secondPackStillInstalled: sentInstalled.installed.includes('seed-next-marketing'),
  });
  await page.locator('#market-uninstall-file-sent-bundle').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="market-notice"]')?.textContent?.includes('Uninstalled Sent bundle'), null, { timeout: 8000 });
  const afterFileUninstall = await page.evaluate(async () => {
    const teamReply = await fetch('/api/team', { cache: 'no-store' });
    const teamData = await teamReply.json();
    const marketReply = await fetch('/api/marketplace', { cache: 'no-store' });
    const marketData = await marketReply.json();
    return {
      stacks: teamData?.team?.stackDefaults?.map((entry) => entry.name) ?? [],
      cards: teamData?.team?.referenceCards?.map((entry) => entry.id) ?? [],
      rules: teamData?.team?.hardRules?.map((rule) => rule.id) ?? [],
      installed: (marketData?.installed ?? []).map((entry) => entry.id),
      customGone: !document.querySelector('[data-testid="market-custom"]'),
    };
  });
  assert(`${tag}-market-file-uninstall`, {
    customItemsGone: !afterFileUninstall.stacks.includes('Node CLI tool') && !afterFileUninstall.cards.includes('plausible') && !afterFileUninstall.rules.includes('no-em-dash'),
    otherPackIntact: afterFileUninstall.stacks.includes('Hosted Next.js app') && afterFileUninstall.cards.sort().join(',') === 'framer,stripe,vercel' && JSON.stringify(afterFileUninstall.installed) === JSON.stringify(['seed-next-marketing']) && afterFileUninstall.customGone,
  });
  console.log(`${tag}-market-file`, JSON.stringify({ preview: sentPreview.from, installed: sentInstalled.installed, after: afterFileUninstall.installed }));
  await context.close();
  await resetTeam();
}

await resetTeam();
await runFlow(1440, 900, '1440');
await runFlow(375, 812, '375');
await teamFlow(1440, 900, '1440');
await teamFlow(375, 812, '375');
await resetTeam();
await voiceFlow(1440, 900, '1440');
await voiceFlow(375, 812, '375');
await marketFlow(1440, 900, '1440');
await marketFlow(375, 812, '375');
await thinIdeaCheck();
await skilloptFlow(1440, 900, '1440');
await skilloptFlow(375, 812, '375');
rmSync(TEAM_EXPORT, { force: true });

await browser.close();
if (errors.length > 0) {
  console.error('Console errors:', errors);
  process.exit(1);
}
console.log('SIMPLE_SHOTS_OK', JSON.stringify({
  shots: ['1440-01-idea', '1440-01-pro-collapsed', '1440-01-pro-clear', '1440-01-pro-taste', '1440-01-pro-team-share', '1440-01-pro-team-preview', '1440-01-pro-team', '1440-01-pro-team-rules', '1440-01-pro-team-remove', '1440-01-voice-listening', '1440-01-voice-transcript', '1440-01-voice-unsupported', '1440-01-voice-denied', '1440-01-pro-market', '1440-01-pro-market-preview', '1440-01-pro-market-clash', '1440-02-designs-market', '1440-02-designs-market-card', '1440-01-pro-market-installed', '1440-02-designs', '1440-02-designs-seeall', '1440-02-designs-taste', '1440-02-designs-learned', '1440-02-designs-team', '1440-02-designs-team-cards', '1440-03-summary', '1440-03-summary-build', '1440-03-summary-team', '1440-03-summary-team-rules', '1440-04-run', '1440-04-run-done', '1440-02-designs-music', '375-01-idea', '375-01-pro-collapsed', '375-01-pro-clear', '375-01-pro-taste', '375-01-pro-team-share', '375-01-pro-team-preview', '375-01-pro-team', '375-01-pro-team-rules', '375-01-pro-team-remove', '375-01-voice-listening', '375-01-voice-transcript', '375-01-voice-unsupported', '375-01-voice-denied', '375-01-pro-market', '375-01-pro-market-preview', '375-01-pro-market-clash', '375-02-designs-market', '375-02-designs-market-card', '375-01-pro-market-installed', '375-02-designs', '375-02-designs-seeall', '375-02-designs-taste', '375-02-designs-learned', '375-02-designs-team', '375-02-designs-team-cards', '375-03-summary', '375-03-summary-build', '375-03-summary-team', '375-03-summary-team-rules', '375-04-run', '375-04-run-done'],
  checks: doneChecks,
  consoleErrors: errors.length,
}));
