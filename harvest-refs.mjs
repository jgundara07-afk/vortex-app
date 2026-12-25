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

async function dismissOverlays(page) {
  const selectors = [
    '#onetrust-accept-btn-handler',
    '.onetrust-close-btn-handler',
    '#CybotCookiebotDialogBodyButtonAccept',
    '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll',
    '#truste-consent-button',
    '.truste-consent-button',
    'button[class*="SmartBanner_close" i]',
  ];
  for (const selector of selectors) {
    try {
      const locator = page.locator(selector).first();
      if ((await locator.count()) > 0 && (await locator.isVisible({ timeout: 150 }))) {
        await locator.click({ timeout: 900 });
        await page.waitForTimeout(220);
      }
    } catch {
      // Button absent or covered: the hide pass below handles the banner.
    }
  }
  const clicked = await page.evaluate(() => {
    const labels = /^(accept( all)?( cookies)?|allow( all)?( cookies)?|i accept|agree|got it|ok|okay|close|dismiss|no thanks|not now|maybe later|skip|continue|use app|open in app)$/i;
    const all = [];
    const walk = (root) => {
      for (const el of root.querySelectorAll('*')) {
        all.push(el);
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    };
    walk(document);
    let count = 0;
    for (const el of all) {
      if (!(el instanceof HTMLElement)) continue;
      const tag = el.tagName.toLowerCase();
      if (tag !== 'button' && tag !== 'a' && el.getAttribute('role') !== 'button') continue;
      const rawLabel = el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '';
      const label = rawLabel.replace(/\s+/g, ' ').trim();
      if (!labels.test(label) && !/close|dismiss/i.test(el.getAttribute('aria-label') || '')) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) continue;
      let node = el;
      let overlay = false;
      for (let depth = 0; depth < 9 && node; depth += 1) {
        const ns = getComputedStyle(node);
        const idc = `${node.id || ''} ${typeof node.className === 'string' ? node.className : ''} ${node.getAttribute('aria-label') || ''}`;
        if (
          (ns.position === 'fixed' || ns.position === 'sticky') &&
            /cookie|consent|gdpr|banner|promo|popup|modal|overlay|smartbanner|drawer|takeover/i.test(idc) ||
          node.getAttribute('role') === 'dialog' ||
          node.getAttribute('aria-modal') === 'true' ||
          tag === 'dialog' ||
          /cookie|consent|gdpr|onetrust|truste|cookiebot|smartbanner|promo|popup|modal|takeover/i.test(idc)
        ) {
          overlay = true;
        }
        node = node.parentElement || (node.getRootNode() instanceof ShadowRoot ? node.getRootNode().host : null);
      }
      if (!overlay) continue;
      try {
        el.click();
        count += 1;
      } catch {
        // Ignore detached or blocked button.
      }
    }
    return count;
  });
  if (clicked > 0) await page.waitForTimeout(550);
}

/** Removes cookie walls, promo bars, app-download bars, popups and seasonal sale bars from a capture. */
async function cleanPage(page) {
  await dismissOverlays(page);
  const hidden = await page.evaluate(() => {
    const vw = innerWidth;
    const vh = innerHeight;
    const all = [];
    const walk = (root) => {
      for (const el of root.querySelectorAll('*')) {
        all.push(el);
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    };
    walk(document);
    const COOKIE_KW = /cookie|consent|gdpr|ccpa|privacy preference|manage consent|we use cookies|uses cookies|similar tools/i;
    const PROMO_KW = /get the app|download the app|download on the app|open the .{0,24}app|use app|fastest, easiest way to airbnb|free app for iphone|app store|google play|send .{0,35} as a gift|gift card|% off|\boff\b|winter sale|cyber sale|countdown sale|holiday sale|end-of-year|end of season|limited time|shop now|passport|refer a friend|smart ?banner|qr code|scan to (download|get)|book with the .{0,30}app|subscribe|view channel|now on youtube|up to \d+% off/i;
    const HINT_KW = /cookie|consent|gdpr|onetrust|truste|cookiebot|promo|banner|smartbanner|revolving|usp|announcement|takeover|popup|modal|interstitial|newsletter|offer|sale|passport|qr|youtube|subscribe/i;
    const HERO_KW = /winter sale|cyber sale|countdown sale|end-of-year|end of season|holiday sale|up to \d+% off|black friday|year.?end sale/i;
    const desc = (el) => `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''} ${el.getAttribute('aria-label') || ''}`.slice(0, 180);
    let count = 0;
    for (const el of all) {
      if (!(el instanceof HTMLElement)) continue;
      const tag = el.tagName.toLowerCase();
      if (tag === 'iframe') {
        const src = `${el.getAttribute('src') || ''} ${el.id || ''} ${el.className || ''}`;
        if (/attn\.tv|attentive|klaviyo|optin|newsletter|popup|creatives|list-manager|hubspot|mailchimp|drift|intercom|zendesk|google_ads|googlesyndication|doubleclick|adservice|adsystem|advert|sponsor|taboola|outbrain/i.test(src)) {
          el.style.setProperty('display', 'none', 'important');
          const container = el.parentElement;
          if (container && container !== document.body && /google_ads|advert|ad-slot|banner|container/i.test(`${container.id || ''} ${typeof container.className === 'string' ? container.className : ''}`)) {
            container.style.setProperty('display', 'none', 'important');
          }
          count += 1;
        }
        continue;
      }
      if (tag === 'html' || tag === 'body' || tag === 'script' || tag === 'style' || tag === 'main' || tag === 'header' || tag === 'nav') continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 24 || rect.height < 8) continue;
      if (rect.bottom < 0 || rect.top > vh) continue;
      if (el.querySelector('main, header, nav, footer')) continue;
      if (rect.height > vh * 1.1) continue;
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      const hint = desc(el);
      const fixed = style.position === 'fixed' || style.position === 'sticky';
      const nearTop = rect.top < 190;
      const nearBottom = rect.bottom > vh - 190;
      const smallBar = rect.height <= 170 && rect.width >= Math.min(150, vw * 0.4);
      const cookieOverlay =
        (COOKIE_KW.test(text) || /cookie|consent|gdpr|onetrust|truste|cookiebot/i.test(hint)) &&
        (fixed || el.getAttribute('role') === 'dialog' || el.getAttribute('aria-modal') === 'true' || tag === 'dialog');
      const promoBar =
        (PROMO_KW.test(text) || /promo|banner|smartbanner|revolving|usp|announcement|passport|qr/i.test(hint)) &&
        ((smallBar && (nearTop || nearBottom)) || (fixed && rect.height <= 230 && rect.width <= vw * 0.99));
      const dialog = el.getAttribute('role') === 'dialog' || el.getAttribute('aria-modal') === 'true' || tag === 'dialog';
      const popup =
        (fixed || dialog) &&
        (HINT_KW.test(hint) || dialog || /get the app|download the app|book with/i.test(hint)) &&
        PROMO_KW.test(text) &&
        rect.top < vh &&
        rect.bottom > 0 &&
        rect.height <= vh * 0.95 &&
        rect.width <= vw * 0.99;
      const appCard =
        /get the app|download the app|scan to|qr code/i.test(text) &&
        rect.width <= 380 &&
        rect.height <= 380 &&
        (nearTop || nearBottom || fixed);
      const appBlock =
        /get more with the .{0,30}app|scan to download the app/i.test(text) &&
        rect.height >= 180 &&
        rect.height <= 560 &&
        rect.width >= vw * 0.7;
      const staticPromoBar =
        rect.height <= 110 &&
        rect.width >= vw * 0.45 &&
        text.length < 420 &&
        (PROMO_KW.test(text) || /promo|banner|announcement|subscribe|newsletter|youtube/i.test(hint));
      const promoHero =
        nearTop &&
        rect.height >= 90 &&
        rect.height <= 560 &&
        rect.width >= vw * 0.6 &&
        HERO_KW.test(text) &&
        !el.querySelector('main, header, nav, footer');
      const chatWidget =
        fixed &&
        rect.width <= 380 &&
        rect.height <= 170 &&
        nearBottom &&
        /need help|let's chat|chat now|chat with us|shop best sellers/i.test(`${text} ${hint}`);
      const adSlot =
        /google_ads|googlesyndication|doubleclick|ad-slot|advert|billboard|leaderboard|sponsored/i.test(hint) &&
        rect.height <= 650 &&
        text.length < 80;
      const accessWidget =
        fixed &&
        nearBottom &&
        rect.width <= 120 &&
        rect.height <= 120 &&
        /recite|userway|accessibility|enableRecite/i.test(hint);
      const feeNote =
        /prices include all fees/i.test(text) &&
        rect.height <= 80 &&
        rect.width <= 360 &&
        (nearBottom || fixed || style.position === 'absolute');
      if (!cookieOverlay && !promoBar && !popup && !appCard && !appBlock && !staticPromoBar && !promoHero && !chatWidget && !adSlot && !accessWidget && !feeNote) continue;
      el.style.setProperty('display', 'none', 'important');
      count += 1;
    }
    return count;
  });
  if (hidden > 0) await page.waitForTimeout(250);
  // One more pass catches late banners that appear after the first dismiss.
  const late = await page.evaluate(() => {
    const vh = innerHeight;
    const KW = /cookie|consent|gdpr|we use cookies|uses cookies|get the app|download the app|open the .{0,24}app|% off|\boff\b|winter sale|cyber sale|countdown sale|holiday sale|end-of-year|end of season|limited time|shop now|passport|as a gift|refer a friend|smart ?banner|qr code|scan to (download|get)/i;
    let count = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (!(el instanceof HTMLElement)) continue;
      const style = getComputedStyle(el);
      if (style.position !== 'fixed' && style.position !== 'sticky') continue;
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 24 || rect.height < 8 || rect.height > 430 || rect.bottom < 0 || rect.top > vh) continue;
      if (el.querySelector('main, header, nav')) continue;
      if (!KW.test((el.innerText || '').replace(/\s+/g, ' '))) continue;
      if (rect.top < 190 || rect.bottom > vh - 190) {
        el.style.setProperty('display', 'none', 'important');
        count += 1;
      }
    }
    return count;
  });
  if (late > 0) await page.waitForTimeout(200);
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
if (existsSync(STORE)) {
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
    await page.waitForTimeout(3600);
    await cleanPage(page);
    await page.waitForTimeout(700);
    await cleanPage(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    const tokens = await measure(page);
    await cleanPage(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await page.waitForTimeout(150);
    const file = resolve(OUT, `${entry.id}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 70, animations: 'disabled' });
    const { stat } = await import('node:fs/promises');
    let bytes = (await stat(file)).size;
    if (bytes > 380000) {
      await page.screenshot({ path: file, type: 'jpeg', quality: 48, animations: 'disabled' });
      bytes = (await stat(file)).size;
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
for (const [id, card] of prior) merged.set(id, card);
for (const id of drop) merged.delete(id);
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
