// Harvests real public page screenshots + measured design tokens for the Vortex reference library.
// No login, no paid service. Public homepages only.
// Writes public/library/<id>.jpg and src/v2/library.generated.ts.
// Usage: node scripts/harvest-refs.mjs [--only id1,id2] [--workers 4]
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { CATEGORIES, SEED } from './library-seed.mjs';

const OUT = resolve('public/library');
await mkdir(OUT, { recursive: true });

const args = process.argv.slice(2);
const onlyArg = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const only = onlyArg ? new Set(onlyArg.split(',')) : null;
const dropArg = args.includes('--drop') ? args[args.indexOf('--drop') + 1] : null;
const drop = dropArg ? new Set(dropArg.split(',')) : new Set();
const STORE = resolve('scripts/library-harvest.json');
const workersArg = args.includes('--workers') ? Number(args[args.indexOf('--workers') + 1]) : 4;
const workers = Math.min(6, Math.max(1, workersArg || 4));
const targets = SEED.filter((entry) => !only || only.has(entry.id));

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UA_MOBILE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

if (existsSync('/tmp/pwlibs/usr/lib/x86_64-linux-gnu')) {
  process.env.LD_LIBRARY_PATH = ['/tmp/pwlibs/usr/lib/x86_64-linux-gnu', '/tmp/pwlibs/lib/x86_64-linux-gnu', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  if (existsSync('/tmp/pwlibs/fonts.conf')) process.env.FONTCONFIG_FILE = '/tmp/pwlibs/fonts.conf';
}

async function acceptCookies(page) {
  const labels = [/^accept all$/i, /^accept all cookies$/i, /^allow all$/i, /^i accept$/i, /^accept$/i, /^agree$/i, /^got it$/i];
  for (const name of labels) {
    try {
      const button = page.getByRole('button', { name }).first();
      if ((await button.count()) > 0) {
        await button.click({ timeout: 1200 });
        await page.waitForTimeout(400);
        return;
      }
    } catch {
      // Button absent or not clickable: keep going.
    }
  }
}

async function measure(page) {
  return page.evaluate(() => {
    const hex = (value) => {
      if (!value) return null;
      const m = String(value).match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/);
      if (!m) return null;
      if (m[4] !== undefined && parseFloat(m[4]) < 0.15) return null;
      return `#${[1, 2, 3].map((i) => Number(m[i]).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    };
    const parts = (color) => {
      if (!color) return null;
      return { r: parseInt(color.slice(1, 3), 16), g: parseInt(color.slice(3, 5), 16), b: parseInt(color.slice(5, 7), 16) };
    };
    const chroma = (color) => {
      const p = parts(color);
      return p ? Math.max(p.r, p.g, p.b) - Math.min(p.r, p.g, p.b) : 0;
    };
    const luma = (color) => {
      const p = parts(color);
      return p ? 0.2126 * p.r + 0.7152 * p.g + 0.0722 * p.b : 0;
    };
    const mix = (a, b, weight) => {
      const pa = parts(a);
      const pb = parts(b);
      if (!pa || !pb) return a;
      const out = [pa.r * weight + pb.r * (1 - weight), pa.g * weight + pb.g * (1 - weight), pa.b * weight + pb.b * (1 - weight)];
      return `#${out.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    };
    const body = getComputedStyle(document.body);
    const html = getComputedStyle(document.documentElement);
    let bg = hex(body.backgroundColor) || hex(html.backgroundColor);
    if (!bg) {
      const wrap = document.querySelector('main, #root > div, #__next > div, body > div');
      bg = wrap ? hex(getComputedStyle(wrap).backgroundColor) : null;
    }
    if (!bg) bg = '#FFFFFF';
    const dark = luma(bg) < 110;

    const bgCounts = new Map();
    const accentCounts = new Map();
    const borderCounts = new Map();
    let h1 = document.querySelector('h1');
    if (!h1) h1 = document.querySelector('[class*="hero"] h1, [class*="title"]');
    const h1Style = h1 ? getComputedStyle(h1) : null;
    const p = document.querySelector('p');
    const pStyle = p ? getComputedStyle(p) : null;
    let ink = h1Style ? hex(h1Style.color) : null;
    if (!ink || luma(ink) === luma(bg)) ink = hex(body.color);
    if (!ink || luma(ink) === luma(bg)) ink = dark ? '#F2F0EA' : '#111114';

    let mono = 'IBM Plex Mono';
    const els = Array.from(document.querySelectorAll('body *')).slice(0, 1600);
    let buttonH = 0;
    let buttonCount = 0;
    const radii = [];
    for (const el of els) {
      const rect = el.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 12 || rect.bottom < 0 || rect.top > 800) continue;
      const s = getComputedStyle(el);
      const ownBg = hex(s.backgroundColor);
      if (ownBg) {
        bgCounts.set(ownBg, (bgCounts.get(ownBg) || 0) + 1);
        if (chroma(ownBg) > 38 && luma(ownBg) < 235) accentCounts.set(ownBg, (accentCounts.get(ownBg) || 0) + 1);
      }
      const fg = hex(s.color);
      if (fg && chroma(fg) > 56) accentCounts.set(fg, (accentCounts.get(fg) || 0) + 1);
      if (parseFloat(s.borderTopWidth) >= 1 && s.borderTopStyle !== 'none') {
        const bc = hex(s.borderTopColor);
        if (bc && bc !== bg) borderCounts.set(bc, (borderCounts.get(bc) || 0) + 1);
      }
      if (/mono|code|courier|consolas/i.test(s.fontFamily)) {
        const first = s.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
        if (first && first.length < 24) mono = first;
      }
      const isButton = el.tagName === 'BUTTON' || el.tagName === 'A';
      if (isButton && rect.height >= 28 && rect.height <= 72 && rect.width >= 56) {
        const r = parseFloat(s.borderBottomLeftRadius) || 0;
        radii.push(Math.round(r));
        if (ownBg && !/rgba\(0, 0, 0, 0\)/.test(s.backgroundColor)) {
          buttonH += rect.height;
          buttonCount += 1;
        }
      }
    }
    const topBg = [...bgCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c2]) => c2);
    let surface = topBg.find((c2) => c2 !== bg && Math.abs(luma(c2) - luma(bg)) > 6) || (dark ? '#1A1B22' : '#F5F4F1');
    if (luma(ink) < luma(bg) && luma(surface) < luma(bg)) surface = mix(bg, '#FFFFFF', 0.94);
    let accent = [...accentCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c2]) => c2)[0];
    if (!accent || luma(accent) < 18) accent = dark ? '#A855F7' : '#7B2D8E';
    const line = [...borderCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c2]) => c2)[0] || mix(bg, ink, 0.14);
    const soft = mix(ink, bg, 0.64);
    const fontDisplay = h1Style ? h1Style.fontFamily.split(',')[0].replace(/['"]/g, '').trim().slice(0, 40) : 'system-ui';
    const fontText = body.fontFamily.split(',')[0].replace(/['"]/g, '').trim().slice(0, 40) || 'system-ui';
    const displayPx = Math.min(72, Math.max(28, Math.round(parseFloat(h1Style?.fontSize || '44'))));
    const bodyPx = Math.min(20, Math.max(14, Math.round(parseFloat(pStyle?.fontSize || body.fontSize || '16'))));
    const radiiSorted = radii.sort((a, b) => a - b);
    const radius = radiiSorted.length ? radiiSorted[Math.floor(radiiSorted.length / 2)] : 4;
    return {
      ground: bg,
      surface,
      ink,
      soft,
      accent,
      line,
      fontDisplay,
      fontText,
      fontLabel: mono,
      displayPx,
      bodyPx,
      phoneDisplayPx: Math.max(24, Math.round(displayPx * 0.78)),
      phoneBodyPx: Math.max(14, bodyPx - 1),
      radius: Math.min(24, Math.max(0, radius)),
      spacing: 4,
      buttonHeight: buttonCount ? Math.min(56, Math.max(36, Math.round(buttonH / buttonCount))) : 44,
    };
  });
}

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const results = [];
const failed = [];
const prior = new Map();
if (only && existsSync(STORE)) {
  try {
    const old = JSON.parse(readFileSync(STORE, 'utf8'));
    for (const card of old.cards || []) prior.set(card.id, card);
  } catch {
    // Fresh start if the store is unreadable.
  }
}

async function capture(entry) {
  const mobile = entry.category === 'mobile';
  const context = await browser.newContext({
    viewport: mobile ? { width: 430, height: 932 } : { width: 1280, height: 800 },
    deviceScaleFactor: mobile ? 2 : 1,
    userAgent: mobile ? UA_MOBILE : UA,
    isMobile: mobile,
    hasTouch: mobile,
    locale: 'en-US',
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  try {
    await page.goto(entry.url, { waitUntil: 'domcontentloaded', timeout: 22000 });
    await page.waitForTimeout(3200);
    await acceptCookies(page);
    await page.waitForTimeout(600);
    const tokens = await measure(page);
    const file = resolve(OUT, `${entry.id}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 70, animations: 'disabled' });
    const size = (await import('node:fs/promises')).stat(file).then((s) => s.size);
    let bytes = await size;
    if (bytes > 380000) {
      await page.screenshot({ path: file, type: 'jpeg', quality: 48, animations: 'disabled' });
      bytes = (await import('node:fs/promises')).stat(file).then((s) => s.size);
      bytes = await bytes;
    }
    const card = {
      ...entry,
      image: `/library/${entry.id}.jpg`,
      bytes,
      tokens,
      harvestedAt: new Date().toISOString().slice(0, 10),
    };
    results.push(card);
    console.log(`ok ${entry.category.padEnd(9)} ${entry.id.padEnd(20)} ${Math.round(bytes / 1024)} KB  ${tokens.ground} ${tokens.accent} ${tokens.fontDisplay}`);
  } catch (error) {
    failed.push({ id: entry.id, url: entry.url, error: error instanceof Error ? error.message.split('\n')[0].slice(0, 140) : 'error' });
    console.log(`FAIL ${entry.category.padEnd(9)} ${entry.id.padEnd(20)} ${failed[failed.length - 1].error}`);
  } finally {
    await context.close();
  }
}

let cursor = 0;
async function worker() {
  while (cursor < targets.length) {
    const entry = targets[cursor];
    cursor += 1;
    await capture(entry);
  }
}
await Promise.all(Array.from({ length: workers }, () => worker()));
await browser.close();

const merged = new Map();
if (only) {
  for (const [id, card] of prior) merged.set(id, card);
  for (const id of drop) merged.delete(id);
}
for (const card of results) merged.set(card.id, card);
const finalCards = [...merged.values()];
results.length = 0;
results.push(...finalCards);
const seedOrder = new Map(SEED.map((s, i) => [s.id, i]));
const catOrder = new Map(CATEGORIES.map((c, i) => [c, i]));
results.sort((a, b) => {
  const ci = (catOrder.get(a.category) ?? 99) - (catOrder.get(b.category) ?? 99);
  return ci !== 0 ? ci : (seedOrder.get(a.id) ?? 999) - (seedOrder.get(b.id) ?? 999);
});
await writeFile(STORE, JSON.stringify({ cards: results }, null, 2));

const lines = [
  '// Generated by scripts/harvest-refs.mjs. Do not edit by hand.',
  '// Screenshots: public/library/<id>.jpg. Tokens: measured from the public page on harvest date.',
  'export interface HarvestedCard {',
  '  id: string; name: string; url: string; category: string; layout: string; components: string; stack: string; why: string;',
  '  tags: string[]; image: string; bytes: number; harvestedAt: string;',
  '  tokens: { ground: string; surface: string; ink: string; soft: string; accent: string; line: string; fontDisplay: string; fontText: string; fontLabel: string; displayPx: number; bodyPx: number; phoneDisplayPx: number; phoneBodyPx: number; radius: number; spacing: number; buttonHeight: number };',
  '}',
  `export const HARVESTED: HarvestedCard[] = ${JSON.stringify(results, null, 2)};`,
  '',
];
await writeFile(resolve('src/v2/library.generated.ts'), lines.join('\n'));
await writeFile(resolve('scripts/library-harvest-report.json'), JSON.stringify({ ok: results.length, failed, totalBytes: results.reduce((sum, r) => sum + (r.bytes || 0), 0) }, null, 2));
console.log(`\nHarvested ${results.length} cards, ${failed.length} failed.`);
if (failed.length) console.log('Failed:', failed.map((f) => f.id).join(', '));
