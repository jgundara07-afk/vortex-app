// WCAG contrast audit for the current V14 app (Slice2App), measured in a real browser.
// Audits visible text pairs and control borders/focus indicators on ten primary screens at 1440 and 375.
// Run against the Vite dev server on :3000: node scripts/contrast-audit-v14.mjs
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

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

const BASE = process.env.V14_CONTRAST_BASE ?? 'http://127.0.0.1:3000';
const IDEA = encodeURIComponent('a private galaxy music library');
const TEXT_MIN = 4.5;
const UI_MIN = 3;
const SCREENS = ['home', 'idea', 'question', 'readback', 'clarity', 'look', 'plan', 'iteration', 'build', 'delta'];

function auditInPage() {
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
  const pageBg = over(parse(body.backgroundColor) ?? parse(root.backgroundColor) ?? { r: 11, g: 11, b: 16, a: 1 }, { r: 255, g: 255, b: 255, a: 1 });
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
  const addText = (fgRaw, bg, sample, size, disabled) => {
    const fg = parse(fgRaw);
    if (!fg || fg.a === 0) return;
    const fgOn = over(fg, bg);
    textRows.push({ ratio: round(ratio(fgOn, bg)), fg: hex(fgOn), bg: hex(bg), size, disabled, sample: sample.replace(/\s+/g, ' ').slice(0, 44) });
  };
  const skip = (el) => !el || el.closest('option, script, style, noscript, title, svg, [aria-hidden="true"]');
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
        addText(style.color, bgOf(el), text, parseFloat(style.fontSize), disabled);
      }
    }
    node = walker.nextNode();
  }

  const uiRows = [];
  const measureBorder = (label, el) => {
    const style = getComputedStyle(el);
    if (parseFloat(style.borderTopWidth) <= 0) return;
    const border = parse(style.borderTopColor);
    if (!border || border.a === 0) return;
    const outside = bgOf(el.parentElement ?? el);
    const visible = over(border, outside);
    uiRows.push({ selector: label, ratio: round(ratio(visible, outside)), border: hex(visible), against: hex(outside) });
  };
  const uiSelectors = ['.s0-input', '.s0-btn--ghost:not(:disabled)', '.s0-choice:not(:disabled)', '.s2-clarity-choice:not(:disabled)', '.v14-chip:not(:disabled)', '.v14-iteration__chip:not(:disabled)'];
  uiSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el, index) => {
      if (el.disabled || el.closest('button:disabled')) return;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (rect.width === 0 || rect.height === 0 || style.display === 'none' || style.visibility === 'hidden') return;
      measureBorder(index === 0 ? selector : `${selector} [${index + 1}]`, el);
    });
  });

  const focusTarget = document.querySelector('button:not(:disabled), summary, input:not(:disabled), select:not(:disabled)');
  if (focusTarget instanceof HTMLElement) {
    focusTarget.focus({ preventScroll: true });
    const style = getComputedStyle(focusTarget);
    const outline = parse(style.outlineColor);
    const width = parseFloat(style.outlineWidth);
    if (outline && outline.a > 0 && width > 0) {
      const outside = bgOf(focusTarget.parentElement ?? focusTarget);
      const visible = over(outline, outside);
      uiRows.push({ selector: 'focus ring', ratio: round(ratio(visible, outside)), border: hex(visible), against: hex(outside) });
    }
    focusTarget.blur();
  }
  return { textRows, uiRows };
}

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const failures = [];
const seen = new Map();
let pages = 0;
let checkedPairs = 0;
let uiSamples = 0;
let uiLowest = Infinity;
let uiLowestWho = '';

for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
  const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const screen of SCREENS) {
    await page.goto(`${BASE}/?screen=${screen}&demo=1&idea=${IDEA}`);
    await page.waitForTimeout(350);
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(auditInPage);
    pages += 1;
    for (const row of result.textRows) {
      checkedPairs += 1;
      if (row.disabled) continue;
      const key = `${row.fg}|${row.bg}`;
      const prev = seen.get(key);
      if (!prev || row.ratio < prev.ratio) seen.set(key, { ...row, width: vp.width, screen });
      if (row.ratio < TEXT_MIN) {
        failures.push({ width: vp.width, screen, kind: 'text', ratio: row.ratio, fg: row.fg, bg: row.bg, sample: row.sample });
      }
    }
    for (const row of result.uiRows) {
      uiSamples += 1;
      if (row.ratio < uiLowest) {
        uiLowest = row.ratio;
        uiLowestWho = `${row.selector} (${vp.width}px ${screen})`;
      }
      if (row.ratio < UI_MIN) failures.push({ width: vp.width, screen, kind: row.selector, ratio: row.ratio, fg: row.border, bg: row.against, sample: 'control/focus' });
    }
  }
  await context.close();
}
await browser.close();

const rows = [...seen.values()].sort((a, b) => a.ratio - b.ratio);
console.log('V14 TEXT PAIRS (unique, weakest first; target >= 4.5:1)');
console.log('width ratio  fg       bg       size  screen       sample');
for (const row of rows.slice(0, 20)) {
  console.log(`${String(row.width).padEnd(5)} ${row.ratio.toFixed(2).padEnd(6)} ${row.fg} ${row.bg} ${String(row.size).padEnd(5)} ${row.screen.padEnd(12)} ${row.sample}`);
}
console.log(`\nV14 screens measured: ${pages}. Text nodes measured: ${checkedPairs}. Unique pairs: ${rows.length}. Minimum: ${rows[0]?.ratio ?? 'n/a'}:1.`);
console.log(`V14 UI samples: ${uiSamples} control borders and focus indicators. Lowest: ${uiLowest === Infinity ? 'n/a' : `${uiLowest.toFixed(2)}:1 ${uiLowestWho}`} (target >= ${UI_MIN}:1).`);

if (failures.length > 0) {
  console.log(`\nFAIL — ${failures.length} pair(s) below threshold:`);
  const uniq = new Map();
  for (const f of failures) {
    const k = `${f.kind}|${f.fg}|${f.bg}`;
    if (!uniq.has(k)) uniq.set(k, f);
  }
  for (const f of uniq.values()) console.log(`  ${f.width}px ${f.screen}: ${f.kind} ${f.ratio.toFixed(2)}:1 (${f.fg} on ${f.bg}) "${f.sample}"`);
  process.exit(1);
}
console.log(`V14 CONTRAST PASS — every text pair is >= ${TEXT_MIN}:1 and every control border or focus ring is >= ${UI_MIN}:1.`);
