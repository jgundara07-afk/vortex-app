// QA screenshots for Vortex v3: dark only, 1440 + 375, every screen and state:
// empty, one item, many items, validation error, import error, in-progress,
// keyboard focus and the mobile card stack. Plus two contact sheets composed in the browser.
// Usage: node scripts/qa-shots.mjs  (dev server must be running on :3000)
import { existsSync } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { EXAMPLES } from '../src/v3/extract.ts';
import { applyStreamEdit } from '../src/v3/edit.ts';
import { emptySession } from '../src/v3/schema.ts';
import {
  acceptDefaults,
  addOwnAdd,
  advanceLoop,
  answer,
  approveLoop,
  confirmExtraction,
  dumpInput,
  extractDump,
  goToLoop,
  goToStep,
  prefillFromRaw,
  runToNextCheckpoint,
  toggleFunction,
} from '../src/v3/workflow.ts';

// Sandbox shim: if browser libraries were staged in /tmp/pwlibs, expose them.
if (existsSync('/tmp/pwlibs/usr/lib/x86_64-linux-gnu')) {
  process.env.LD_LIBRARY_PATH = [
    '/tmp/pwlibs/usr/lib/x86_64-linux-gnu',
    '/tmp/pwlibs/lib/x86_64-linux-gnu',
    process.env.LD_LIBRARY_PATH,
  ]
    .filter(Boolean)
    .join(':');
  if (existsSync('/tmp/pwlibs/fonts.conf')) process.env.FONTCONFIG_FILE = '/tmp/pwlibs/fonts.conf';
}

const BASE = 'http://127.0.0.1:3000';
const KEY = 'vortex.v3.session';
const OUT = 'qa-shots/v3-2026-12-24-final';
const BARBER = EXAMPLES[0].text;

function seedDump() {
  return extractDump(dumpInput(emptySession(), BARBER, 'example'));
}

function seedShape() {
  let session = confirmExtraction(extractDump(dumpInput(emptySession(), BARBER, 'example')));
  const added = addOwnAdd(session, 'Text reminders 24 hours before each cut');
  if (added.session) session = added.session;
  return session;
}

function seedManyShape() {
  let session = confirmExtraction(extractDump(dumpInput(emptySession(), BARBER, 'example')));
  for (const id of ['search', 'uploads', 'admin', 'share']) {
    if (!session.functions.includes(id)) session = toggleFunction(session, id);
  }
  for (const line of [
    'Text reminders 24 hours before each cut',
    'Loyalty points for regulars',
    'Add a calendar download after booking',
    'Show a map and opening hours',
    'Let clients rebook in one tap',
    'Take a waiting-list sign-up',
  ]) {
    const result = addOwnAdd(session, line);
    if (result.session) session = result.session;
  }
  return session;
}

function seedLook() {
  const session = goToStep(seedShape(), 'look');
  return { ...session, look: { reference: 'warm-ledger', accentFrom: null } };
}

function seedDecide() {
  return goToStep(seedShape(), 'decide');
}

function seedDecideAnswered() {
  let session = acceptDefaults(seedDecide());
  session = answer(session, 'platform', 'phone');
  return session;
}

function seedShip() {
  let session = prefillFromRaw(BARBER, 'opencode');
  session = { ...session, look: { reference: 'warm-ledger', accentFrom: null } };
  const edit = applyStreamEdit(session, 'use Quiet paper');
  if (edit.ok) session = edit.session;
  return session;
}

function completeLoop(session) {
  let next = goToLoop(session);
  for (let i = 0; i < 5; i += 1) next = advanceLoop(next);
  next = approveLoop(next, 'approval-scope', 'approved');
  next = runToNextCheckpoint(next);
  next = approveLoop(next, 'approval-data', 'approved');
  next = runToNextCheckpoint(next);
  next = advanceLoop(next);
  next = approveLoop(next, 'approval-final', 'approved');
  next = runToNextCheckpoint(next);
  return next;
}

function seedLoopRunning() {
  return goToLoop(seedShip());
}

function seedLoopMid() {
  let session = goToLoop(seedShip());
  for (let i = 0; i < 5; i += 1) session = advanceLoop(session);
  return session;
}

function seedLoopDone() {
  return completeLoop(seedShip());
}

const STATES = [
  { id: '01-dump-empty', label: '01 Dump: empty', session: emptySession() },
  { id: '02-dump-confirm', label: '02 Dump: one idea read back', session: seedDump() },
  {
    id: '03-dump-short-error',
    label: '03 Dump: input too short (error)',
    session: emptySession(),
    act: async (page) => {
      await page.locator('#v3-raw').fill('hi');
      await page.keyboard.press('Control+Enter');
      await page.locator('.v3-dump .v3-error').waitFor();
    },
  },
  { id: '04-shape-one-item', label: '04 Shape: one own line', session: seedShape() },
  { id: '05-shape-many-items', label: '05 Shape: many own lines and cards', session: seedManyShape() },
  {
    id: '06-shape-error',
    label: '06 Shape: bad own line (error)',
    session: seedShape(),
    act: async (page) => {
      await page.locator('#v3-own-add').fill('x');
      await page.locator('#v3-own-add').press('Enter');
      await page.locator('.v3-shape-row .v3-error').waitFor();
    },
  },
  { id: '07-look', label: '07 Look + live preview', session: seedLook() },
  { id: '08-decide-open', label: '08 Decide: open questions', session: seedDecide() },
  { id: '09-decide-answered', label: '09 Decide: suggestions kept + one pick', session: seedDecideAnswered() },
  { id: '10-ship', label: '10 Ship + stream edit', session: seedShip() },
  {
    id: '11-import-error',
    label: '11 Session: bad import file (error)',
    session: seedShip(),
    grow: false,
    fullPage: false,
    act: async (page) => {
      await page.locator('.v3-topbar').getByRole('button', { name: 'Session', exact: true }).click();
      await page.locator('#v3-import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{not json', 'utf8') });
      await page.locator('.v3-modal .v3-error').waitFor();
    },
  },
  { id: '12-loop-running', label: '12 Loop: running (in progress)', session: seedLoopRunning() },
  { id: '13-loop-approval', label: '13 Loop: approval needed', session: seedLoopMid() },
  { id: '14-loop-done', label: '14 Loop: done', session: seedLoopDone() },
  {
    id: '15-keyboard-focus',
    label: '15 Dump: keyboard focus ring',
    session: seedDump(),
    act: async (page) => {
      await page.keyboard.press('Tab');
      await page.evaluate(() => document.querySelector('.v3-confirm .v3-btn--primary')?.focus());
      await page.waitForTimeout(120);
    },
  },
];

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 375, height: 812 },
];

function auditScript() {
  const iw = window.innerWidth;
  const sw = document.documentElement.scrollWidth;
  let min = 999;
  let minText = '';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const text = (node.textContent ?? '').trim();
    const el = node.parentElement;
    if (text && el && !el.closest('.v3-sr') && !el.closest('option') && !el.closest('svg') && !el.closest('.v3-skip')) {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && rect.width > 0 && rect.height > 0) {
        const size = parseFloat(style.fontSize);
        if (size < min) {
          min = size;
          minText = text.slice(0, 30);
        }
      }
    }
    node = walker.nextNode();
  }
  const focused = document.activeElement;
  const ring = focused && focused !== document.body ? getComputedStyle(focused).boxShadow : '';
  return {
    iw,
    sw,
    min,
    minText,
    h: document.documentElement.scrollHeight,
    bg: getComputedStyle(document.documentElement).backgroundColor,
    ring,
  };
}

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const report = [];
let failures = 0;

for (const vp of VIEWPORTS) {
  await mkdir(`${OUT}/${vp.width}`, { recursive: true });
  const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  for (const state of STATES) {
    await page.setViewportSize(vp);
    await page.goto(BASE + '/');
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, state.session]);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    if (state.act) await state.act(page);
    await page.waitForTimeout(150);
    // Full-page desktop shots: grow the viewport to page height so the sticky top bar stays at the top.
    if (vp.width === 1440 && state.grow !== false) {
      const fullH = await page.evaluate(() => document.documentElement.scrollHeight);
      if (fullH > vp.height) {
        await page.setViewportSize({ width: vp.width, height: fullH });
        await page.waitForTimeout(150);
      }
    }
    const audit = await page.evaluate(auditScript);
    const file = `${OUT}/${vp.width}/${state.id}.png`;
    await page.screenshot({ path: file, fullPage: state.fullPage !== false });
    const overflow = audit.sw > audit.iw;
    const tiny = audit.min < 11;
    const badBg = audit.bg !== 'rgb(11, 11, 16)';
    const errorText = errors.splice(0).join(' | ');
    if (overflow || tiny || badBg || errorText) failures += 1;
    report.push({
      width: vp.width,
      state: state.id,
      size: `${audit.iw}x${audit.h}`,
      overflow,
      min: audit.min,
      minText: audit.minText,
      dark: !badBg,
      errors: errorText ? 1 : 0,
      errorText,
      ring: audit.ring && audit.ring !== 'none' ? 'focus-ring' : '',
    });
  }
  await context.close();
}

// Contact sheets: composed in Chromium from the saved files.
const SHEETS = [
  { width: 1440, cols: 5, cell: 470, maxH: 900 },
  { width: 375, cols: 8, cell: 300, maxH: 1250 },
];
for (const sheet of SHEETS) {
  const totalW = sheet.cols * sheet.cell + (sheet.cols - 1) * 14 + 32;
  const figures = STATES.map(
    (state) =>
      `<figure><figcaption>${state.label}</figcaption><img src="${sheet.width}/${state.id}.png" alt="${state.label}"></figure>`,
  ).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#3A3A44;font-family:system-ui,sans-serif}.grid{display:grid;grid-template-columns:repeat(${sheet.cols},${sheet.cell}px);gap:14px;padding:16px;align-items:start}figure{margin:0}figcaption{color:#fff;font-size:12px;font-weight:600;line-height:1.6;padding:0 0 4px 2px}img{display:block;max-width:100%;max-height:${sheet.maxH}px;width:auto;height:auto}</style></head><body><div class="grid">${figures}</div></body></html>`;
  const htmlPath = resolve(`${OUT}/.sheet-${sheet.width}.html`);
  await writeFile(htmlPath, html, 'utf8');
  const sheetContext = await browser.newContext({ viewport: { width: totalW, height: 900 }, deviceScaleFactor: 1 });
  const sheetPage = await sheetContext.newPage();
  await sheetPage.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await sheetPage.evaluate(() =>
    Promise.all(
      Array.from(document.images).map((img) =>
        img.complete
          ? 0
          : new Promise((done) => {
              img.onload = done;
              img.onerror = done;
            }),
      ),
    ),
  );
  await sheetPage.screenshot({ path: `${OUT}/sheet-${sheet.width}.png`, fullPage: true });
  await sheetContext.close();
  await unlink(htmlPath);
}

await browser.close();

console.log('width state                size         overflow min  dark errors focus');
for (const row of report) {
  console.log(
    `${String(row.width).padEnd(5)} ${row.state.padEnd(20)} ${row.size.padEnd(12)} ${String(row.overflow).padEnd(8)} ${row.min.toFixed(1).padEnd(4)} ${row.dark ? 'ok' : 'NO'}   ${row.errors}${row.errorText ? ' ' + row.errorText : ''}${row.min < 11 ? ' LOW:' + row.minText : ''} ${row.ring}`,
  );
}
console.log(failures === 0 ? 'AUDIT PASS' : `AUDIT FAIL (${failures})`);
process.exit(failures === 0 ? 0 : 1);
