// WCAG contrast audit for Vortex v3, measured in a real browser.
// Every visible text pair on the seven screens plus the palette, change, session and delete dialogs,
// at 1440 and 375 (dark only). Also checks control borders and focus rings (target 3:1).
// Usage: node scripts/contrast-audit.mjs  (dev server must be running on :3000)
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { EXAMPLES } from '../src/v3/extract.ts';
import { applyStreamEdit } from '../src/v3/edit.ts';
import { emptySession } from '../src/v3/schema.ts';
import {
  addOwnAdd,
  advanceLoop,
  approveLoop,
  confirmExtraction,
  dumpInput,
  extractDump,
  goToLoop,
  goToStep,
  prefillFromRaw,
  runToNextCheckpoint,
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
const TEXT_MIN = 4.5;
const UI_MIN = 3;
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
function seedLook() {
  return { ...goToStep(seedShape(), 'look'), look: { reference: 'warm-ledger', accentFrom: 'swiss-grid' } };
}
function seedDecide() {
  return goToStep(seedShape(), 'decide');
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
  return runToNextCheckpoint(next);
}
function seedLoopMid() {
  let session = goToLoop(seedShip());
  for (let i = 0; i < 5; i += 1) session = advanceLoop(session);
  return session;
}

const STATES = [
  { id: '01-dump', session: seedDump() },
  { id: '02-shape', session: seedShape() },
  { id: '03-look', session: seedLook() },
  { id: '04-decide', session: seedDecide() },
  { id: '05-ship', session: seedShip() },
  { id: '06-loop-approval', session: seedLoopMid() },
  { id: '07-loop-done', session: completeLoop(seedShip()) },
  { id: '08-palette', session: seedShip(), action: 'palette', overlay: true },
  { id: '09-change', session: seedShip(), action: 'change', overlay: true },
  { id: '10-session', session: seedShip(), action: 'session', overlay: true },
  { id: '11-delete', session: seedShip(), action: 'delete', overlay: true },
];

function auditInPage(args) {
  const { measureFocus } = args;

  const parse = (value) => {
    if (!value) return null;
    const m = value.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  };
  const over = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  });
  const channel = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = (c) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
  const ratio = (a, b) => {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const round = (n) => Math.round(n * 100) / 100;
  const hex = (c) => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const pageBg = over(parse(body.backgroundColor) ?? parse(root.backgroundColor) ?? { r: 11, g: 11, b: 16, a: 1 }, {
    r: 255,
    g: 255,
    b: 255,
    a: 1,
  });

  const bgOf = (el) => {
    const chain = [];
    let node = el;
    while (node && node !== document.documentElement) {
      chain.push(node);
      node = node.parentElement;
    }
    let bg = pageBg;
    chain.reverse().forEach((item) => {
      const color = parse(getComputedStyle(item).backgroundColor);
      if (color && color.a > 0) bg = over(color, bg);
    });
    return bg;
  };

  const textRows = [];
  const addText = (label, fgRaw, bg, sample, size, disabled) => {
    const fg = parse(fgRaw);
    if (!fg || fg.a === 0) return;
    const fgOn = over(fg, bg);
    textRows.push({
      label,
      ratio: round(ratio(fgOn, bg)),
      fg: hex(fgOn),
      bg: hex(bg),
      size,
      disabled,
      sample: sample.replace(/\s+/g, ' ').slice(0, 44),
    });
  };

  const skip = (el) =>
    !el ||
    el.closest('.v3-sr') ||
    el.closest('.v3-skip') ||
    el.closest('option') ||
    el.closest('script, style, noscript, title') ||
    el.closest('svg');

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const text = (node.textContent ?? '').trim();
    const el = node.parentElement;
    if (text && el && !skip(el)) {
      const style = getComputedStyle(el);
      const rects = el.getClientRects();
      if (style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rects.length > 0) {
        const disabled = Boolean(el.closest('button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"]'));
        addText('text', style.color, bgOf(el), text, parseFloat(style.fontSize), disabled);
      }
    }
    node = walker.nextNode();
  }

  // Control borders (non-text, target 3:1 against what sits outside them). Disabled and hidden controls are exempt.
  const uiSelectors = [
    '.v3-well',
    '.v3-select',
    '.v3-btn--ghost:not(:disabled)',
    '.v3-chip-btn',
    '.v3-pick:not(:disabled)',
    '.v3-option:not(:disabled)',
    '.v3-refcard',
    '.v3-stack:not(:disabled)',
    '.v3-depth',
    '.v3-seg',
  ];
  const uiRows = [];
  const measureBorder = (label, el) => {
    const style = getComputedStyle(el);
    const border = parse(style.borderTopColor);
    if (!border || border.a === 0) return;
    const outside = bgOf(el.parentElement ?? el);
    const visible = over(border, outside);
    uiRows.push({
      selector: label,
      ratio: round(ratio(visible, outside)),
      border: hex(visible),
      against: hex(outside),
    });
  };
  uiSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el, index) => {
      if (el.disabled || el.closest('button:disabled')) return;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (rect.width === 0 || rect.height === 0 || style.display === 'none' || style.visibility === 'hidden') return;
      measureBorder(index === 0 ? selector : `${selector} [${index + 1}]`, el);
    });
  });

  // Focus rings and focused borders.
  if (measureFocus) {
    const focusTarget = document.querySelector('.v3-btn--primary:not(:disabled), .v3-btn--ghost:not(:disabled), button:not(:disabled)');
    if (focusTarget) {
      focusTarget.focus({ preventScroll: true });
      const style = getComputedStyle(focusTarget);
      const outline = parse(style.outlineColor);
      const width = parseFloat(style.outlineWidth);
      if (outline && outline.a > 0 && width > 0) {
        const outside = bgOf(focusTarget.parentElement ?? focusTarget);
        const visible = over(outline, outside);
        uiRows.push({
          selector: `focus ring (${focusTarget.className.split(' ')[0] || focusTarget.tagName.toLowerCase()})`,
          ratio: round(ratio(visible, outside)),
          border: hex(visible),
          against: hex(outside),
        });
      }
      focusTarget.blur();
    }
    [['.v3-well', 'focus border (.v3-well)'], ['.v3-select', 'focus border (.v3-select)']].forEach(([selector, label]) => {
      const el = document.querySelector(selector);
      if (!(el instanceof HTMLElement) || el.getBoundingClientRect().width === 0) return;
      el.focus({ preventScroll: true });
      const style = getComputedStyle(el);
      const border = parse(style.borderTopColor);
      const own = parse(style.backgroundColor);
      const parentBg = bgOf(el.parentElement ?? el);
      const bg = own && own.a > 0 ? over(own, parentBg) : parentBg;
      if (border) {
        const visible = over(border, bg);
        uiRows.push({
          selector: label,
          ratio: round(ratio(visible, bg)),
          border: hex(visible),
          against: hex(bg),
        });
      }
      el.blur();
    });
  }

  return { textRows, uiRows, placeholders: document.querySelectorAll('[placeholder]').length };
}

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const failures = [];
const seen = new Map();
let pages = 0;
let checkedPairs = 0;
let uiSamples = 0;
let uiLowest = Infinity;
let uiLowestWho = '';

for (const vp of [
  { width: 1440, height: 900 },
  { width: 375, height: 812 },
]) {
  const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const state of STATES) {
    await page.setViewportSize(vp);
    await page.goto(BASE + '/?app=v3');
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, state.session]);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    if (state.action === 'palette') await page.keyboard.press('Control+k');
    if (state.action === 'change') await page.locator('.v3-topbar').getByRole('button', { name: 'Change', exact: true }).click();
    if (state.action === 'session') await page.locator('.v3-topbar').getByRole('button', { name: 'Session', exact: true }).click();
    if (state.action === 'delete') {
      await page.locator('.v3-topbar').getByRole('button', { name: 'Session', exact: true }).click();
      await page.getByRole('dialog', { name: 'Session' }).getByRole('button', { name: 'Delete this session' }).click();
    }
    if (!state.overlay) await page.keyboard.press('Tab');
    await page.waitForTimeout(200);
    const result = await page.evaluate(auditInPage, { textMin: TEXT_MIN, uiMin: UI_MIN, measureFocus: !state.overlay });
    pages += 1;
    for (const row of result.textRows) {
      checkedPairs += 1;
      if (row.disabled) continue;
      const key = `${row.label}|${row.fg}|${row.bg}`;
      const prev = seen.get(key);
      if (!prev || row.ratio < prev.ratio) {
        seen.set(key, { ...row, width: vp.width, state: state.id });
      }
      if (row.ratio < TEXT_MIN) {
        failures.push({ width: vp.width, state: state.id, kind: row.label, ratio: row.ratio, fg: row.fg, bg: row.bg, sample: row.sample });
      }
    }
    for (const row of result.uiRows) {
      uiSamples += 1;
      if (row.ratio < uiLowest) {
        uiLowest = row.ratio;
        uiLowestWho = `${row.selector} (${vp.width}px ${state.id})`;
      }
      if (row.ratio < UI_MIN) {
        failures.push({ width: vp.width, state: state.id, kind: row.selector, ratio: row.ratio, fg: row.border, bg: row.against, sample: 'control/focus' });
      }
    }
  }
  await context.close();
}

await browser.close();

const rows = [...seen.values()].sort((a, b) => a.ratio - b.ratio);
console.log('TEXT PAIRS (unique, weakest first; target >= 4.5:1)');
console.log('width ratio  fg       bg       size  label        sample');
for (const row of rows.slice(0, 28)) {
  console.log(
    `${String(row.width).padEnd(5)} ${row.ratio.toFixed(2).padEnd(6)} ${row.fg} ${row.bg} ${String(row.size).padEnd(5)} ${row.label.padEnd(12)} ${row.sample}`,
  );
}
console.log(`\nScreens measured: ${pages}. Text nodes measured: ${checkedPairs}. Unique pairs: ${rows.length}. Minimum: ${rows[0]?.ratio ?? 'n/a'}:1.`);
console.log(
  `UI samples: ${uiSamples} control borders and focus indicators. Lowest: ${uiLowest === Infinity ? 'n/a' : `${uiLowest.toFixed(2)}:1 ${uiLowestWho}`} (target >= ${UI_MIN}:1).`,
);

if (failures.length > 0) {
  console.log(`\nFAIL — ${failures.length} pair(s) below threshold:`);
  const uniq = new Map();
  for (const f of failures) {
    const k = `${f.kind}|${f.fg}|${f.bg}`;
    if (!uniq.has(k)) uniq.set(k, f);
  }
  for (const f of uniq.values()) {
    console.log(`  ${f.width}px ${f.state}: ${f.kind} ${f.ratio.toFixed(2)}:1 (${f.fg} on ${f.bg}) "${f.sample}"`);
  }
  process.exit(1);
}
console.log(`CONTRAST PASS — every text pair is >= ${TEXT_MIN}:1 and every control border or focus ring is >= ${UI_MIN}:1.`);
