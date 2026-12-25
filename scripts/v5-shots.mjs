// Fresh V5 screenshots and browser checks. Runs the real flow in Chromium:
// idea -> read -> linted prompt -> Start run -> working -> 1440 checkpoint -> send back round 2 -> accept -> 375 checkpoint -> accept -> done.
// Usage: node scripts/v5-shots.mjs  (BASE=http://... default http://127.0.0.1:3001)
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { EXAMPLES } from '../src/v3/extract.ts';

const BASE = process.env.BASE || 'http://127.0.0.1:3001';
const OUT = resolve('docs/screenshots/v5');
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];
const report = {};

async function loadAllImages(page) {
  await page.evaluate(async () => {
    await new Promise((done) => {
      let y = 0;
      const step = () => {
        y += 700;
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

async function runStats(page) {
  return page.evaluate(() => {
    const text = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const items = [...document.querySelectorAll('.v5-donelist li')];
    const changes = [...document.querySelectorAll('[data-testid="run-change"]')].map((el) => ({
      file: el.querySelector('.v5-change__file')?.textContent?.trim() ?? '',
      status: el.getAttribute('data-status'),
      badge: el.querySelector('.v5-change__status')?.textContent?.trim() ?? '',
      meta: el.querySelector('.v5-change__meta')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      hasTime: /\d\d:\d\d:\d\d/.test(el.querySelector('.v5-change__meta')?.textContent ?? ''),
      hasDiff: Boolean(el.querySelector('.v5-change__diff')),
      hasStill: Boolean(el.querySelector('.v5-change__still')),
      detail: el.querySelector('.v5-change__detail')?.textContent?.trim() ?? '',
    }));
    const agents = [...document.querySelectorAll('.v5-node, .v5-lead')].map((el) => {
      const state = ['idle', 'working', 'waiting', 'done', 'failed'].find((name) => el.classList.contains(`is-${name}`)) ?? 'none';
      return { name: el.querySelector('.v5-node__name')?.textContent?.trim() ?? '', state };
    });
    const doneBox = document.querySelector('[data-testid="run-done"]');
    return {
      percent: text('[data-testid="run-percent"]'),
      fraction: text('[data-testid="run-fraction"]'),
      source: text('[data-testid="run-source"]'),
      definitionOpen: Boolean(document.querySelector('[data-testid="done-definition"]')?.hasAttribute('open')),
      definitionSummary: text('.v5-definition summary'),
      doneItems: items.length,
      doneCount: items.filter((el) => el.classList.contains('is-done')).length,
      openCount: items.filter((el) => !el.classList.contains('is-done')).length,
      changes: changes.length,
      waitingChanges: changes.filter((change) => change.status === 'waiting').length,
      acceptedChanges: changes.filter((change) => change.status === 'accepted').length,
      allChangesHaveFileAndStatus: changes.every((change) => change.file.length > 2 && ['accepted', 'waiting'].includes(change.status)),
      allChangesHaveTime: changes.every((change) => change.hasTime),
      files: changes.map((change) => change.file),
      agents,
      workingAgents: agents.filter((agent) => agent.state === 'working').length,
      waitingAgents: agents.filter((agent) => agent.state === 'waiting').length,
      failedAgents: agents.filter((agent) => agent.state === 'failed').length,
      doneAgents: agents.filter((agent) => agent.state === 'done').length,
      stillVisible: Boolean(document.querySelector('.v5-stage .v5-still-svg')),
      stillText: text('.v5-stage .v5-still-svg'),
      stillCaption: text('.v5-still figcaption'),
      approvalVisible: Boolean(document.querySelector('[data-testid="run-approval"]')),
      approvalHead: text('.v5-approve__head'),
      approvalError: text('.v5-approve .v4-error'),
      noteValue: document.querySelector('#v5-note')?.value ?? null,
      waitTag: text('.v5-approve__tag'),
      narrHappened: text('.v5-narr__row:nth-child(1) p'),
      narrNext: text('.v5-narr__row:nth-child(2) p'),
      narrAsk: text('.v5-narr__row--ask p'),
      narrLog: document.querySelectorAll('.v5-narrlog li').length,
      doneVisible: Boolean(doneBox),
      doneText: doneBox ? doneBox.textContent.replace(/\s+/g, ' ').trim() : '',
      progressBars: document.querySelectorAll('progress, [role="progressbar"]').length,
      cards: document.querySelectorAll('.v2-card').length,
      brokenImages: [...document.querySelectorAll('img')].filter((img) => img.complete && img.naturalWidth === 0).length,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      fullHeight: document.documentElement.scrollHeight,
    };
  });
}

function log(label, info) {
  report[label] = info;
  console.log(label, JSON.stringify(info));
}

async function shotPanel(page, name) {
  const panel = page.locator('[data-testid="run-panel"]');
  await panel.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await panel.screenshot({ path: resolve(OUT, `${name}.png`) });
}

async function shotViewport(page, name) {
  await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="run-panel"]');
    if (panel) window.scrollTo(0, panel.getBoundingClientRect().top + window.scrollY - 12);
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: false });
}

async function openRun(width, height, ideaText, tag) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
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
  await page.waitForFunction(() => document.querySelectorAll('.v4-rule').length === 11 && [...document.querySelectorAll('.v4-rule')].every((el) => el.classList.contains('is-pass')), null, { timeout: 15000 });
  await page.waitForFunction(() => {
    const button = document.querySelector('#v5-start-run');
    return Boolean(button) && !button.disabled;
  }, null, { timeout: 8000 });
  return { context, page };
}

async function startRun(page) {
  await page.locator('#v5-start-run').click();
  await page.locator('[data-testid="run-panel"]').waitFor({ timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="run-source"]')?.textContent?.includes('Local demo run'), null, { timeout: 8000 });
}

async function openDefinition(page) {
  await page.locator('[data-testid="done-definition"] summary').click();
  await page.waitForFunction(() => document.querySelectorAll('.v5-donelist li').length === 10, null, { timeout: 3000 });
}

// 1) Desktop 1440: working -> 1440 checkpoint (definition open) -> send-back round 2 -> accept both -> done.
{
  const { context, page } = await openRun(1440, 900, EXAMPLES[0].text, '1440');
  await startRun(page);
  const startInfo = await runStats(page);
  log('1440-start', startInfo);
  if (startInfo.percent !== '0%') throw new Error(`expected 0% at start, got ${startInfo.percent}`);

  await page.waitForFunction(() => document.querySelector('[data-testid="run-percent"]')?.textContent === '50%' && document.querySelectorAll('[data-testid="run-change"]').length >= 3, null, { timeout: 15000 });
  const working = await runStats(page);
  log('1440-working', working);
  if (working.workingAgents < 1) throw new Error('expected a working agent during the build');
  await shotPanel(page, '1440-working');

  await openDefinition(page);
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="run-approval"]')), null, { timeout: 15000 });
  const checkpoint = await runStats(page);
  log('1440-checkpoint', checkpoint);
  if (checkpoint.percent !== '70%' || checkpoint.doneCount !== 7 || checkpoint.waitingChanges !== 1) {
    throw new Error(`unexpected checkpoint state: ${JSON.stringify({ percent: checkpoint.percent, doneCount: checkpoint.doneCount, waitingChanges: checkpoint.waitingChanges })}`);
  }
  if (!checkpoint.approvalVisible || checkpoint.waitTag !== 'WAITING ON YOU') throw new Error('approval box missing');
  if (checkpoint.waitingAgents < 2) throw new Error('expected QA and lead waiting at checkpoint');
  if (!checkpoint.stillVisible || !checkpoint.stillCaption.includes('not a screenshot of a built app')) throw new Error('checkpoint still or honest caption missing');
  await shotPanel(page, '1440-checkpoint');
  await shotViewport(page, '1440-checkpoint-viewport');

  // Empty note is rejected; one-line note is accepted and the run continues.
  await page.locator('#v5-send-back').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.v5-approve .v4-error')), null, { timeout: 3000 });
  const emptyNote = await runStats(page);
  log('1440-empty-note', { error: emptyNote.approvalError, stillWaiting: emptyNote.approvalVisible, waitingChanges: emptyNote.waitingChanges });
  await page.locator('#v5-note').fill('make the booking button larger');
  await page.locator('#v5-send-back').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.v5-node.is-failed')), null, { timeout: 3000 });
  const failed = await runStats(page);
  log('1440-sent-back', { failedAgents: failed.failedAgents, lastFile: failed.files[0], waitingChanges: failed.waitingChanges, acceptedChanges: failed.acceptedChanges });
  if (failed.failedAgents !== 1) throw new Error('expected QA failed right after send-back');

  await page.waitForFunction(() => document.querySelector('[data-testid="run-approval"]') && document.querySelector('.v5-approve__head')?.textContent?.includes('round 2'), null, { timeout: 10000 });
  const round2 = await runStats(page);
  log('1440-round2', { percent: round2.percent, approvalHead: round2.approvalHead, stillText: round2.stillText.slice(0, 140), files: round2.files.slice(0, 3) });
  if (round2.percent !== '70%') throw new Error('send-back must not change percent');
  if (!round2.stillText.includes('make the booking button larger')) throw new Error('round 2 still does not show the note');
  if (!round2.files.includes('notes/checkpoint-desktop-rework-1.md')) throw new Error('rework note change missing');
  await shotPanel(page, '1440-round2');

  await page.locator('#v5-accept-still').click();
  await page.waitForFunction(() => document.querySelector('.v5-approve__head')?.textContent?.includes('375 checkpoint'), null, { timeout: 10000 });
  const mobileCp = await runStats(page);
  log('1440-mobile-checkpoint', { percent: mobileCp.percent, doneCount: mobileCp.doneCount, approvalHead: mobileCp.approvalHead });
  if (mobileCp.percent !== '80%' || mobileCp.doneCount !== 8) throw new Error('expected 80% at mobile checkpoint');
  await shotPanel(page, '1440-mobile-checkpoint');

  await page.locator('#v5-accept-still').click();
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="run-done"]')), null, { timeout: 10000 });
  const done = await runStats(page);
  log('1440-done', { percent: done.percent, fraction: done.fraction, doneCount: done.doneCount, doneAgents: done.doneAgents, waitingChanges: done.waitingChanges, acceptedChanges: done.acceptedChanges, source: done.source, scroll: `${done.scrollWidth}/${done.clientWidth}` });
  if (done.percent !== '100%' || done.doneCount !== 10 || done.doneAgents !== 5) throw new Error('run did not finish at 100% with all agents done');
  if (done.waitingChanges !== 0 || done.approvalVisible) throw new Error('waiting items remain after done');
  if (done.progressBars !== 0) throw new Error('a fake progress bar is present');
  if (done.scrollWidth > done.clientWidth) throw new Error('sideways scroll at 1440');
  await shotPanel(page, '1440-done');
  await shotViewport(page, '1440-done-viewport');
  await context.close();
}

// 2) Phone 375: working -> 1440 checkpoint -> accept -> 375 checkpoint -> send back round 2 -> accept -> done.
{
  const { context, page } = await openRun(375, 812, EXAMPLES[0].text, '375');
  await startRun(page);
  await page.waitForFunction(() => document.querySelector('[data-testid="run-percent"]')?.textContent === '50%', null, { timeout: 15000 });
  const working = await runStats(page);
  log('375-working', { percent: working.percent, workingAgents: working.workingAgents, scroll: `${working.scrollWidth}/${working.clientWidth}` });
  if (working.scrollWidth > working.clientWidth) throw new Error('sideways scroll at 375 during working');
  await shotPanel(page, '375-working');

  await openDefinition(page);
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="run-approval"]')), null, { timeout: 15000 });
  const checkpoint = await runStats(page);
  log('375-checkpoint', { percent: checkpoint.percent, doneCount: checkpoint.doneCount, waitingChanges: checkpoint.waitingChanges, scroll: `${checkpoint.scrollWidth}/${checkpoint.clientWidth}` });
  if (checkpoint.percent !== '70%') throw new Error('expected 70% at first checkpoint on 375');
  await shotPanel(page, '375-checkpoint');

  await page.locator('#v5-accept-still').click();
  await page.waitForFunction(() => document.querySelector('.v5-approve__head')?.textContent?.includes('375 checkpoint'), null, { timeout: 10000 });
  const mobileCp = await runStats(page);
  if (mobileCp.percent !== '80%' || mobileCp.waitingChanges !== 1) throw new Error('expected 80% at 375 checkpoint');
  await page.locator('#v5-note').fill('bigger tap targets on the phone');
  await page.locator('#v5-send-back').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.v5-node.is-failed')), null, { timeout: 3000 });
  const failed = await runStats(page);
  log('375-sent-back', { failedAgents: failed.failedAgents, lastFile: failed.files[0] });
  await page.waitForFunction(() => document.querySelector('.v5-approve__head')?.textContent?.includes('round 2'), null, { timeout: 10000 });
  const round2 = await runStats(page);
  log('375-round2', { percent: round2.percent, approvalHead: round2.approvalHead, stillText: round2.stillText.slice(0, 140), scroll: `${round2.scrollWidth}/${round2.clientWidth}` });
  if (round2.percent !== '80%' || !round2.stillText.includes('bigger tap targets on the phone')) throw new Error('375 round 2 missing note or percent moved');
  await shotPanel(page, '375-round2');

  await page.locator('#v5-accept-still').click();
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="run-done"]')), null, { timeout: 10000 });
  const showAll = page.locator('#v2-show-all');
  if ((await showAll.count()) > 0) {
    await showAll.click();
    await page.waitForFunction(() => document.querySelectorAll('.v2-card').length === 71, null, { timeout: 10000 });
  }
  await loadAllImages(page);
  const done = await runStats(page);
  log('375-done', { percent: done.percent, fraction: done.fraction, doneAgents: done.doneAgents, cards: done.cards, brokenImages: done.brokenImages, waitingChanges: done.waitingChanges, scroll: `${done.scrollWidth}/${done.clientWidth}`, fullHeight: done.fullHeight });
  if (done.percent !== '100%' || done.doneCount !== 10 || done.doneAgents !== 5) throw new Error('375 run did not finish at 100%');
  if (done.cards !== 71) throw new Error(`expected 71 library cards, got ${done.cards}`);
  if (done.brokenImages !== 0) throw new Error(`broken images: ${done.brokenImages}`);
  if (done.scrollWidth > done.clientWidth) throw new Error('sideways scroll at 375 done');
  await shotPanel(page, '375-done');
  await shotViewport(page, '375-done-viewport');
  await context.close();
}

await browser.close();
if (errors.length > 0) {
  console.error('Console errors:', errors);
  process.exit(1);
}
console.log('V5_SHOTS_OK', JSON.stringify({ shots: ['1440-working', '1440-checkpoint', '1440-checkpoint-viewport', '1440-round2', '1440-mobile-checkpoint', '1440-done', '1440-done-viewport', '375-working', '375-checkpoint', '375-round2', '375-done', '375-done-viewport'], consoleErrors: errors.length }));
