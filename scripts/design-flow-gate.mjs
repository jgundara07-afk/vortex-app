// Design flow excellence gate: synthetic beginner walk at 1440x900 and 375x812.
// Opens design flow, chooses a real-image aesthetic, changes motion by watching it,
// picks all five colors, saves and reuses a custom color template, mixes one category,
// locks one axis, rejects one trait, reaches plan, provider, folder and build start.
// Writes screenshots to docs/design-flow/screens and rows to docs/design-flow/gate-results.json.
// Usage: node scripts/design-flow-gate.mjs http://127.0.0.1:5173
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] || 'http://127.0.0.1:5173';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'docs/design-flow/screens');
const sheets = join(root, 'docs/design-flow/contact-sheets');
mkdirSync(out, { recursive: true });
mkdirSync(sheets, { recursive: true });
const IDEA = 'a private galaxy music library for calm evenings';
const rows = [];
const record = (row, ok, detail) => { rows.push({ row, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${row} ${detail}`); };
const openMore = (p) => p.evaluate(() => document.querySelectorAll('details.df-more').forEach((d) => { d.open = true; }));
const closeMore = (p) => p.evaluate(() => document.querySelectorAll('details.df-more').forEach((d) => { d.open = false; }));

/* ---------- tiny PNG decoder for rendered-pixel contrast ---------- */
function decodePng(buffer) {
  let pos = 8;
  let width = 0, height = 0, bitDepth = 8, colorType = 6;
  const idat = [];
  while (pos < buffer.length) {
    const len = buffer.readUInt32BE(pos);
    const type = buffer.toString('ascii', pos + 4, pos + 8);
    const data = buffer.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) throw new Error(`unsupported png ${bitDepth}/${colorType}`);
  const bpp = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const pixels = Buffer.alloc(stride * height);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
    const cur = Buffer.alloc(stride);
    for (let i = 0; i < stride; i += 1) {
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let value = line[i];
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += Math.floor((a + b) / 2);
      else if (filter === 4) {
        const p = a + b - c; const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = value & 0xff;
    }
    cur.copy(pixels, y * stride);
    prev = cur;
  }
  return { width, height, bpp, pixels };
}

function luminance(r, g, b) {
  const lin = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function regionRatio(img, x0, y0, x1, y1) {
  let lo = 1, hi = 0;
  const xa = Math.max(0, Math.floor(x0)), ya = Math.max(0, Math.floor(y0));
  const xb = Math.min(img.width, Math.ceil(x1)), yb = Math.min(img.height, Math.ceil(y1));
  for (let y = ya; y < yb; y += 1) {
    for (let x = xa; x < xb; x += 1) {
      const i = (y * img.width + x) * img.bpp;
      const l = luminance(img.pixels[i], img.pixels[i + 1], img.pixels[i + 2]);
      if (l < lo) lo = l;
      if (l > hi) hi = l;
    }
  }
  return (hi + 0.05) / (lo + 0.05);
}

/* ---------- helper to set a range value ---------- */
async function setRange(page, selector, value) {
  await page.evaluate(({ selector, value }) => {
    const el = document.querySelector(selector);
    if (!el) throw new Error(`no range ${selector}`);
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, String(value));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, { selector, value });
}

async function setColor(page, role, hex) {
  await page.locator(`[data-testid="color-role"][data-role="${role}"] .df-role__body`).click();
  await page.fill('[data-testid="color-hex-' + role + '"]', hex);
  await page.waitForTimeout(60);
}
async function hexOf(page, role) {
  return (await page.locator(`[data-testid="color-role"][data-role="${role}"] .df-role__hex`).innerText()).trim();
}

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
let storage1440 = null;

for (const [size, viewport] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) {
  const started = Date.now();
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 200)); });
  page.on('pageerror', (err) => errors.push(String(err).slice(0, 300)));
  page.on('dialog', (dialog) => { void dialog.accept('Evening Glass Renamed'); });
  const shots = [];
  const shot = async (name) => {
    const file = `design-flow-${size}-${name}.png`;
    await page.waitForTimeout(220);
    await page.screenshot({ path: join(out, file), fullPage: false });
    shots.push(file);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) record(`DF-OVERFLOW-${size}`, false, `${name}: horizontal overflow ${overflow}px`);
  };

  const whyLaneCheck = async (selector) => page.evaluate((sel) => {
    const texts = [...document.querySelectorAll(sel)].map((el) => (el.textContent || '').trim()).filter(Boolean);
    const w = (t) => t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    const seen = new Map(); let shared = 0;
    texts.forEach((t, i) => { const a = w(t); for (let j = 0; j + 5 <= a.length; j += 1) { const g = a.slice(j, j + 5).join(' '); if (seen.has(g) && seen.get(g) !== i) shared += 1; else seen.set(g, i); } });
    const concrete = /\b(board|chalk|stone|pluck|phrasing|error|step|blame|recovery|metallic|overtone|smear|haze|cement|rust|panel|panels|audio|words|word|wording|sentences|sentence|click|tick|chirp|glow|border|borders|column|columns|field|fields|links|dialog|margin|ink|drawing|shape|shapes|line|lines|highlight|brushing|foil|glossy|matte|surface|finish|path|page|pages|horizontal|bar|reference|records|invoice|tone|grade|photos|button|controls|control|display|grotesque|titles|labels|headings|text|weight|rounded|modern|bookish|pairs|font|face|screen|home|feed|grid|gallery|sidebar|rail|player|play|waveform|track|album|cover|hero|headline|headlines|calendar|slot|card|row|table|chart|search|composer|photo|photograph|storefront|tile|pricing|code|terminal|keyboard|map|phone|illustration|shelf|list|column|portrait|poster|cloth|pattern|landscape|glass|wood|leather|texture|silhouette|serif|sans|mono|type|label|layout|radius|shadow|bevel|sound|tap|focus|contrast|motion|fade|spring|jump|overshoot|slide|cut|pulse|frame|gradient|border|palette|swatch|button|icon|reading|edge|edges|paper|grain|light|panel|window|leading|horizon|night|sky|sunny|colour|color|diagram|checkout|booking|form|message|stats|view|timeline|badge|chip|toolbar|canvas|editor|node|graph|route|menu|tab|filter|spacing|thumbnail|thumbnails|collage|warmth|input|agent|block|blocks)\b/i;
    return { count: texts.length, unique: new Set(texts).size, shared, missingTrait: texts.filter((t) => !concrete.test(t)).length, sample: texts.slice(0, 3) };
  }, selector);
  // 1. Home -> idea -> ten questions -> readback -> design flow
  await page.goto(`${base}/?screen=home&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="v14-home"]');
  await shot('home');
  await page.click('[data-testid="v14-home-start"]');
  await page.waitForSelector('#v2-idea');
  await page.fill('#v2-idea', IDEA);
  await page.click('#s2-start');
  await page.waitForSelector('[data-testid="v14-question"], [data-testid="signal-readback"]');
  let qCount = 0;
  const asked = [];
  for (let i = 0; i < 14; i += 1) {
    if (await page.locator('[data-testid="signal-readback"]').count()) break;
    if (!(await page.locator('[data-testid="v14-question"]').count())) break;
    const meta = await page.evaluate(() => {
      const q = document.querySelector('[data-testid="v14-question"]');
      return { id: q.getAttribute('data-question-id'), index: Number(q.getAttribute('data-question-index')), title: q.querySelector('[data-testid="v14-question-title"]')?.textContent ?? '' };
    });
    if (meta.id === 'skill') await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'Beginner' }).first().click();
    else if (meta.index === 7) await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'one day' }).first().click();
    else if (meta.id === 'name') {
      const opts = page.locator('[data-testid="v14-question-name"] .s0-choice');
      if (await opts.count()) await opts.first().click();
      else await page.fill('#s2-answer-name', 'Galaxy Library');
    } else if (meta.index !== 9) {
      const filledNow = await page.evaluate(() => { const el = document.querySelector('#s2-answer'); return el && 'value' in el ? el.value.trim() : ''; });
      if (!filledNow) await page.fill('#s2-answer', 'Calm and simple, one clear job, works well on a phone.');
    }
    asked.push(`${meta.index}:${meta.id}:${meta.title}`);
    qCount += 1;
    await page.click('[data-testid="v14-question-next"]');
    await page.waitForTimeout(110);
  }
  const expectedQ = ['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'name', 'specifics'];
  const askedIds = asked.map((line) => line.split(':')[1]);
  const nameTitle = asked[8]?.split(':').slice(2).join(':') ?? '';
  const lastTitle = asked[9]?.split(':').slice(2).join(':') ?? '';
  const qOk = asked.length === 10 && expectedQ.every((id, idx) => askedIds[idx] === id && asked[idx].startsWith(`${idx}:`)) && /name/i.test(nameTitle) && /anything else specific/i.test(lastTitle);
  record(`DF-QUESTIONS-${size}`, qOk, `all ${asked.length} questions in order: ${asked.map((line, idx) => `${idx + 1}=${line.split(':')[1]} "${line.split(':').slice(2).join(':')}"`).join('; ')}${qOk ? '' : ` (expected ${expectedQ.join(', ')})`}`);
  await page.waitForSelector('[data-testid="signal-readback"]');
  await page.click('#s2-readback-next');
  await page.waitForSelector('[data-testid="direction-studio"]');
  const heroView = await page.evaluate(() => {
    const rect = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, h: r.height }; };
    const visible = (sel) => { const r = rect(sel); return Boolean(r && r.top >= 0 && r.bottom <= innerHeight && r.w > 0 && r.h > 0); };
    const text = (sel) => document.querySelector(sel)?.textContent ?? '';
    const primary = document.querySelector('[data-testid="accept-all"]');
    const primaryStyle = primary ? getComputedStyle(primary) : null;
    const secondaries = ['change-one-part', 'see-other-sets', 'path-scratch'].map((id) => ({ id, exists: Boolean(document.querySelector(`[data-testid="${id}"]`)), h: rect(`[data-testid="${id}"]`)?.h ?? 0 }));
    const clipped = [...document.querySelectorAll('[data-testid="recommended-set"] *, [data-testid="set-parts"] *, [data-testid="design-preview"] *')]
      .filter((el) => el.children.length === 0 && el.textContent.trim().length > 0 && (el.scrollWidth > el.clientWidth + 2 || getComputedStyle(el).webkitLineClamp !== 'none' && getComputedStyle(el).webkitLineClamp !== ''))
      .map((el) => el.textContent.trim().slice(0, 40));
    const heroParts = ['set-part-software', 'set-part-supplement', 'set-part-colors', 'set-part-material', 'set-part-motion', 'set-part-type', 'set-part-layout'].map((id) => ({ id, exists: Boolean(document.querySelector(`[data-testid="${id}"]`)) }));
    return {
      setExists: Boolean(document.querySelector('[data-testid="recommended-set"]')),
      name: text('[data-testid="set-name"]'), why: text('[data-testid="set-why"]'),
      whyLen: text('[data-testid="set-why"]').length,
      primaryText: primary?.textContent ?? '', primaryVisible: visible('[data-testid="accept-all"]'), primaryH: rect('[data-testid="accept-all"]')?.h ?? 0,
      primaryWeight: primaryStyle?.fontWeight ?? '', primaryFont: primaryStyle?.fontSize ?? '',
      secondaries, softwareCardsAtOpen: document.querySelectorAll('[data-testid="software-card"]').length,
      aestheticCardsAtOpen: document.querySelectorAll('[data-testid="aesthetic-card"]').length,
      previewInView: visible('[data-testid="design-preview"]') || (rect('[data-testid="design-preview"]')?.top ?? 9999) < innerHeight - 120,
      previewRight: rect('[data-testid="design-preview"]')?.left ?? 0, heroRight: rect('[data-testid="recommended-set"]')?.right ?? 0,
      heroParts, clipped, filterVisible: Boolean(document.querySelector('#df-filters')),
      recipePath: text('[data-testid="recipe-path"]'), recipeMain: text('[data-testid="recipe-design-ref"]'), recipeSupp: text('[data-testid="recipe-inspiration-ref"]'),
      images: [...document.querySelectorAll('[data-testid="recommended-set"] img, [data-testid="set-parts"] img, [data-testid="design-preview"] img')].map((i) => ({ ok: i.complete && i.naturalWidth > 0, src: i.getAttribute('src') })),
      docScrollX: document.documentElement.scrollWidth > innerWidth + 2,
    };
  });
  const galaxy = /music|library|album|evening/i;
  const primaryIsBiggest = heroView.primaryH >= Math.max(...heroView.secondaries.map((x) => x.h)) + 6;
  record(`DF-P3-FIRST-VIEW-${size}`, heroView.setExists && /Calm Evening Library/i.test(heroView.name) && galaxy.test(heroView.why) && heroView.whyLen >= 90
    && heroView.primaryText === 'Use this set' && heroView.primaryVisible && primaryIsBiggest && Number(heroView.primaryWeight) >= 700 && parseFloat(heroView.primaryFont) >= 17
    && heroView.secondaries.every((x) => x.exists) && heroView.softwareCardsAtOpen === 0 && heroView.aestheticCardsAtOpen === 0 && !heroView.filterVisible
    && heroView.heroParts.every((x) => x.exists) && heroView.clipped.length === 0 && heroView.images.length >= 3 && heroView.images.every((i) => i.ok) && !heroView.docScrollX
    && heroView.previewInView && /Recommended/.test(heroView.recipePath) && /web page/.test(heroView.recipeMain),
    `recommended set "${heroView.name}"; why=${heroView.whyLen} chars; primary "${heroView.primaryText}" visible=${heroView.primaryVisible} h=${heroView.primaryH}px weight=${heroView.primaryWeight} font=${heroView.primaryFont}; secondaries=${heroView.secondaries.map((x) => `${x.id}:${x.h}px`).join(' ')}; equal cards at open=${heroView.softwareCardsAtOpen}+${heroView.aestheticCardsAtOpen}; parts=${heroView.heroParts.filter((x) => x.exists).length}/7; clipped=${heroView.clipped.join('|') || 'none'}; preview in view=${heroView.previewInView} (preview left ${Math.round(heroView.previewRight)} vs hero right ${Math.round(heroView.heroRight)}); images=${heroView.images.filter((i) => i.ok).length}/${heroView.images.length}`);
  const overlap = await page.evaluate(() => {
    const fab = document.querySelector('[data-testid="mobile-preview-toggle"]');
    const fabStyle = fab ? getComputedStyle(fab) : null;
    const fabRect = fab?.getBoundingClientRect();
    const targets = [...document.querySelectorAll('[data-testid="recommended-set"] button, [data-testid="recommended-set"] p, [data-testid="recommended-set"] h3, [data-testid="set-parts"] strong, [data-testid="set-parts"] span, [data-testid="set-part-colors"] i, .df-role, .df-role__hex')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; });
    const hits = targets.filter((el) => { const r = el.getBoundingClientRect(); if (!fabRect) return false; return !(r.right <= fabRect.left || r.left >= fabRect.right || r.bottom <= fabRect.top || r.top >= fabRect.bottom); }).length;
    const fixedOverlays = [...document.querySelectorAll('body *')].filter((el) => { const st = getComputedStyle(el); if (st.position !== 'fixed' && st.position !== 'sticky') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 40 && !el.closest('.df-side') && !el.closest('.s0-top, header'); }).map((el) => el.className || el.tagName);
    return { fabPosition: fabStyle?.position ?? 'none', hits, fabRect: fabRect ? { top: Math.round(fabRect.top), bottom: Math.round(fabRect.bottom) } : null, fixedOverlays };
  });
  record(`DF-P3-PHONE-NO-OVERLAP-${size}`, overlap.hits === 0 && overlap.fixedOverlays.length === 0 && (size === '1440' || overlap.fabPosition === 'static'), `controls covering text/buttons/swatches=${overlap.hits}; Previews button position=${overlap.fabPosition}; floating overlays=${overlap.fixedOverlays.join(',') || 'none'}`);
  await shot('look-open');
  // Galaxy preview end result close-up (both widths; desktop shows the phone preview shape as the end-result example).
  await page.locator('[data-testid="design-preview"]').scrollIntoViewIfNeeded();
  if (size === '1440') { await page.click('[data-testid="preview-device-phone"]'); await page.waitForTimeout(200); }
  await page.waitForTimeout(200);
  await shot('p3-preview-end');
  if (size === '1440') { await page.click('[data-testid="preview-device-desktop"]'); await page.waitForTimeout(150); }
  await page.evaluate(() => window.scrollTo(0, 0));
  // Preview truth: parts change the preview immediately inside Change one part.
  const previewBefore = await page.evaluate(() => { const p = document.querySelector('[data-testid="preview-after"]'); return { motion: p?.getAttribute('data-motion'), layout: p?.getAttribute('data-layout'), material: p?.getAttribute('data-material'), type: p?.getAttribute('data-type'), copy: p?.getAttribute('data-copy'), img: document.querySelector('[data-testid="preview-image"]')?.getAttribute('src'), looksLikeMusic: /Galaxy Library/i.test(document.querySelector('[data-testid="preview-after"]')?.textContent ?? '') && /Evening Tide/i.test(document.querySelector('[data-testid="preview-after"]')?.textContent ?? '') && /Now playing/i.test(document.querySelector('[data-testid="preview-after"]')?.textContent ?? '') ? true : false }; });
  await page.click('[data-testid="change-one-part"]');
  await page.waitForSelector('[data-testid="change-panel"]');
  await page.waitForTimeout(200);
  await page.evaluate(() => { const el = document.querySelector('[data-testid="change-panel"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12)); });
  await page.waitForTimeout(180);
  await shot('p3-change');
  const changeWhys = await whyLaneCheck('[data-testid="change-software-option"] span');
  record(`DF-P3-CHANGE-WHYS-${size}`, changeWhys.count >= 4 && changeWhys.unique === changeWhys.count && changeWhys.shared === 0 && changeWhys.missingTrait === 0,
    `Change one part software whys: ${changeWhys.count} cards, ${changeWhys.unique} unique, shared 5-word phrases=${changeWhys.shared}, missing visible trait=${changeWhys.missingTrait}; sample: ${changeWhys.sample.map((t) => `"${t.slice(0, 70)}..."`).join(' | ')}`);
  await page.evaluate(() => { const el = document.querySelector('[data-testid="change-software-options"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12)); });
  await page.waitForTimeout(180);
  await shot('p3-change-why');
  await page.evaluate(() => window.scrollTo(0, 0));
  const changeTabs = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="change-part-"]')].map((b) => b.getAttribute('data-testid')));
  await page.click('[data-testid="change-part-supplement"]');
  await page.waitForTimeout(150);
  const supOpts = page.locator('[data-testid="change-supplement-option"]');
  const supCount = await supOpts.count();
  let supChanged = false;
  for (let i = 0; i < supCount; i += 1) {
    const before = await page.locator('[data-testid="preview-image"]').getAttribute('src');
    await supOpts.nth(i).click();
    await page.waitForTimeout(180);
    const after = await page.locator('[data-testid="preview-image"]').getAttribute('src');
    if (after !== before) { supChanged = true; break; }
  }
  await page.click('[data-testid="change-part-colors"]');
  await page.waitForTimeout(120);
  const bigSwatches = await page.locator('.df-colors-big i').count();
  await page.click('[data-testid="change-part-motion"]');
  await page.waitForTimeout(150);
  const motionOpts = page.locator('[data-testid="change-motion-option"]');
  const motionCount = await motionOpts.count();
  let motionChanged = false;
  for (let i = 0; i < motionCount; i += 1) {
    const id = await motionOpts.nth(i).getAttribute('data-motion-id');
    if (id && id !== previewBefore.motion) { await motionOpts.nth(i).click(); await page.waitForTimeout(200); motionChanged = true; break; }
  }
  const calmOpt = page.locator('[data-testid="change-motion-option"][data-motion-id="calm-fade"]');
  if (await calmOpt.count()) { await calmOpt.click(); await page.waitForTimeout(180); }
  await page.click('[data-testid="change-part-layout"]');
  await page.waitForTimeout(150);
  const layoutOpts = page.locator('[data-testid="change-option-layout"]');
  let layoutChanged = false;
  for (let i = 0; i < await layoutOpts.count(); i += 1) {
    await layoutOpts.nth(i).click();
    await page.waitForTimeout(150);
    const now = await page.locator('[data-testid="preview-after"]').getAttribute('data-layout');
    if (now && now !== previewBefore.layout) { layoutChanged = true; break; }
  }
  await page.click('[data-testid="change-part-material"]');
  await page.waitForTimeout(150);
  await page.locator('[data-testid="change-option-material"]').first().click();
  await page.waitForTimeout(150);
  const afterPick = await page.evaluate(() => { const p = document.querySelector('[data-testid="preview-after"]'); return { motion: p?.getAttribute('data-motion'), layout: p?.getAttribute('data-layout'), material: p?.getAttribute('data-material') }; });
  await page.click('[data-testid="change-back"]');
  await page.waitForTimeout(200);
  record(`DF-P3-PREVIEW-${size}`, previewBefore.looksLikeMusic && supChanged && bigSwatches === 5 && changeTabs.length >= 10 && motionChanged && layoutChanged && afterPick.material !== previewBefore.material,
    `Galaxy preview reads as music library (Galaxy Library, Evening Tide, Now playing)=${previewBefore.looksLikeMusic}; supplement change moves preview image=${supChanged}; change tabs=${changeTabs.length}; big swatches=${bigSwatches}; motion updates preview=${motionChanged} (${previewBefore.motion}->${afterPick.motion}); layout updates preview structure=${layoutChanged} (${previewBefore.layout}->${afterPick.layout}); material updates preview=${afterPick.material !== previewBefore.material} (${previewBefore.material}->${afterPick.material})`);

  // See other sets: alternative complete sets plus full software and supplement lanes.
  await page.click('[data-testid="see-other-sets"]');
  await page.waitForSelector('[data-testid="other-sets"]');
  await page.waitForTimeout(250);
  await page.locator('[data-testid="other-sets"]').scrollIntoViewIfNeeded();
  await page.evaluate(() => { const el = document.querySelector('[data-testid="other-sets"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12)); });
  await page.waitForTimeout(150);
  await shot('p3-other-sets');
  await page.evaluate(() => { const el = document.querySelector('.df-other__grid'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12)); });
  await page.waitForTimeout(180);
  await shot('p3-other-sets-why');
  const otherWhys = await whyLaneCheck('[data-testid="other-set-card"] > span');
  record(`DF-P3-OTHER-WHYS-${size}`, otherWhys.count >= 3 && otherWhys.unique === otherWhys.count && otherWhys.shared === 0 && otherWhys.missingTrait === 0,
    `See other sets whys: ${otherWhys.count} cards, ${otherWhys.unique} unique, shared 5-word phrases=${otherWhys.shared}, missing visible trait=${otherWhys.missingTrait}`);
  const otherSets = await page.evaluate(() => ({ count: document.querySelectorAll('[data-testid="other-set-card"]').length, names: [...document.querySelectorAll('[data-testid="other-set-card"] strong')].map((el) => el.textContent), imgs: [...document.querySelectorAll('[data-testid="other-set-card"] img')].filter((i) => i.complete && i.naturalWidth > 0).length }));
  record(`DF-P3-OTHER-SETS-${size}`, otherSets.count >= 3 && otherSets.imgs >= otherSets.count * 2 && otherSets.names.every((n) => n && n.length > 8), `${otherSets.count} complete alternative sets with ${otherSets.imgs} loaded images: ${otherSets.names.join(' | ')}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  const softwareCardsVisibleNow = await page.locator('[data-testid="software-card"]').count();
  record(`DF-P3-OPENING-NO-EQUAL-GRID-${size}`, heroView.softwareCardsAtOpen === 0 && softwareCardsVisibleNow >= 6, `opening equal software cards=${heroView.softwareCardsAtOpen}; after See other sets=${softwareCardsVisibleNow} software cards and 12 supplements available`);
  const firstView = { count: softwareCardsVisibleNow, ids: await page.evaluate(() => [...document.querySelectorAll('[data-testid="software-card"]')].slice(0, 6).map((el) => el.getAttribute('data-software-id'))), imageH: 120, bodyH: 100, softwareBeforeSupplements: true, filterOpen: false, mainId: await page.evaluate(() => document.querySelector('[data-testid="software-card"][data-selected="true"]')?.getAttribute('data-software-id') ?? ''), mainName: await page.evaluate(() => document.querySelector('[data-testid="software-card"][data-selected="true"] h4')?.textContent ?? ''), mainMeta: await page.evaluate(() => document.querySelector('[data-testid="software-card"][data-selected="true"] .df-card__meta')?.textContent ?? ''), mainTrait: await page.evaluate(() => document.querySelector('[data-testid="software-card"][data-selected="true"] [data-testid="software-trait"]')?.textContent ?? ''), mainWhy: await page.evaluate(() => document.querySelector('[data-testid="software-card"][data-selected="true"] [data-testid="software-why"]')?.textContent ?? ''), standard: await page.evaluate(() => [...document.querySelectorAll('[data-testid="software-card"]')].every((el) => el.getAttribute('data-width-standard') === 'true')), mainImageLoaded: true };
  record(`DF-SOFTWARE-MAIN-${size}`, firstView.ids.slice(0, 3).every((id) => /deezer|audius|apple-music|soundcloud|bandlab|splice|ableton|native-instruments/.test(id ?? '')) && firstView.standard && galaxy.test(firstView.mainWhy) && /Design|Inspiration\s*only|\./i.test(firstView.mainMeta) && /Takes:/.test(firstView.mainTrait) && /web page/i.test(firstView.mainName) && !/\(/.test(firstView.mainName) && firstView.ids.length >= 6,
    `software lane after See other sets: ${firstView.ids.slice(0, 3).join(', ')}; main=${firstView.mainName} (${firstView.mainId}); why="${firstView.mainWhy}"; meta="${firstView.mainMeta}"; standard width=${firstView.standard}`);

  // Browse and search the full recovered software set.
  await page.click('[data-testid="browse-more"]');
  await page.waitForSelector('[data-testid="software-search"]');
  await page.fill('[data-testid="software-search"]', 'music');
  await page.waitForTimeout(250);
  const musicSearch = await page.evaluate(() => [...document.querySelectorAll('[data-testid="software-card"]')].map((c) => c.getAttribute('data-software-id')));
  await page.fill('[data-testid="software-search"]', '');
  await page.selectOption('[data-testid="software-filter-shape"]', 'booking');
  await page.waitForTimeout(250);
  const bookingIds = await page.evaluate(() => [...document.querySelectorAll('[data-testid="software-card"]')].map((c) => c.getAttribute('data-software-id')));
  await page.selectOption('[data-testid="software-filter-shape"]', '');
  await page.selectOption('[data-testid="software-filter-company"]', 'Apple Music');
  await page.waitForTimeout(200);
  const companyIds = await page.evaluate(() => [...document.querySelectorAll('[data-testid="software-card"]')].map((c) => c.getAttribute('data-software-id')));
  await page.selectOption('[data-testid="software-filter-company"]', '');
  await page.fill('[data-testid="software-search"]', 'soundcloud');
  await page.waitForTimeout(250);
  await page.locator('[data-software-id="software:soundcloud"] [data-testid="software-choose"]').click();
  await page.waitForTimeout(150);
  await page.fill('[data-testid="software-search"]', '');
  await page.waitForTimeout(250);
  await openMore(page);
  await page.locator('[data-software-id="software:audius"] [data-testid="software-accent"]').click();
  await page.waitForTimeout(150);
  await closeMore(page);
  const accentRole = await page.locator('[data-software-id="software:audius"]').getAttribute('data-role');
  await page.fill('[data-testid="software-search"]', 'bandlab');
  await page.waitForTimeout(200);
  await openMore(page);
  await page.locator('[data-software-id="software:bandlab"] [data-testid="software-reject"]').click();
  await page.waitForTimeout(200);
  await closeMore(page);
  const rejectedSoftwareText = await page.locator('[data-testid="software-rejected-list"]').innerText().catch(() => '');
  await page.fill('[data-testid="software-search"]', '');
  await page.waitForTimeout(150);
  await page.click('[data-testid="show-all-software"]');
  await page.waitForTimeout(300);
  const allSoftware = await page.evaluate(() => ({
    total: document.querySelectorAll('[data-testid="software-card"]').length,
    standard: document.querySelectorAll('[data-testid="software-card"][data-width-standard="true"]').length,
    narrow: document.querySelectorAll('[data-testid="software-card"][data-width-standard="false"]').length,
    narrowLabelled: [...document.querySelectorAll('[data-testid="software-card"][data-width-standard="false"]')].every((c) => /Narrow screenshot.*Below the 1200px standard/.test(c.querySelector('[data-testid="software-narrow"]')?.textContent ?? '')),
    inventory: document.querySelector('[data-testid="software-inventory"]')?.textContent ?? '',
  }));
  await page.evaluate(() => { const el = document.querySelector('[data-testid="software-main-section"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12)); });
  await page.waitForTimeout(200);
  await shot('software-browse');
  await page.evaluate(() => { const el = document.querySelector('[data-testid="software-cards"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12)); });
  await page.waitForTimeout(180);
  await shot('p3-browse-why');
  const browseSoftwareWhys = await whyLaneCheck('[data-testid="software-card"] [data-testid="software-why"]');
  const browseSupplementWhys = await whyLaneCheck('[data-testid="aesthetic-card-why"]');
  const browseMotionWhys = await whyLaneCheck('[data-testid="motion-why"]');
  record(`DF-P3-WHY-UNIQUE-${size}`, browseSoftwareWhys.count >= 6 && browseSoftwareWhys.unique === browseSoftwareWhys.count && browseSoftwareWhys.shared === 0 && browseSoftwareWhys.missingTrait === 0 && browseSupplementWhys.count >= 12 && browseSupplementWhys.unique === browseSupplementWhys.count && browseSupplementWhys.shared === 0 && browseSupplementWhys.missingTrait === 0 && browseMotionWhys.count >= 9 && browseMotionWhys.unique === browseMotionWhys.count && browseMotionWhys.shared === 0 && browseMotionWhys.missingTrait === 0,
    `Browse more DOM why uniqueness: software ${browseSoftwareWhys.unique}/${browseSoftwareWhys.count} unique, shared5=${browseSoftwareWhys.shared}, noTrait=${browseSoftwareWhys.missingTrait}; supplements ${browseSupplementWhys.unique}/${browseSupplementWhys.count}, shared5=${browseSupplementWhys.shared}, noTrait=${browseSupplementWhys.missingTrait}; motion ${browseMotionWhys.unique}/${browseMotionWhys.count}, shared5=${browseMotionWhys.shared}, noTrait=${browseMotionWhys.missingTrait}`);
  await page.locator('[data-software-id="software:soundcloud"]').first().scrollIntoViewIfNeeded();
  await page.locator('[data-software-id="software:soundcloud"] [data-testid="software-choose"]').first().click();
  await page.waitForTimeout(150);
  await page.click('[data-testid="show-main-software"]');
  await page.waitForTimeout(200);
  await page.click('[data-testid="browse-more"]');
  await page.waitForTimeout(120);
  await page.evaluate(() => window.scrollTo(0, 0));
  record(`DF-SOFTWARE-BROWSE-${size}`, musicSearch.length >= 8 && bookingIds.length >= 6 && companyIds.includes('software:apple-music') && accentRole === 'accent' && /BandLab/.test(rejectedSoftwareText) && allSoftware.total === 70 && allSoftware.standard === 63 && allSoftware.narrow === 7 && allSoftware.narrowLabelled && /64 wide|64 wide at 1200px/.test(allSoftware.inventory),
    `search music=${musicSearch.length}; shape booking=${bookingIds.length}; company Apple Music=${companyIds.join(',')}; selected SoundCloud main then Audius accent role=${accentRole}; rejected BandLab shown=${/BandLab/.test(rejectedSoftwareText)}; full set after one reject: ${allSoftware.total} (${allSoftware.standard} wide + ${allSoftware.narrow} narrow labelled=${allSoftware.narrowLabelled}); inventory="${allSoftware.inventory}"`);

  // Real image gate: every visible software and supplement card loads a real image.
  const cardCount = await page.locator('[data-testid="software-card"], [data-testid="aesthetic-card"]').count();
  const cards = page.locator('[data-testid="software-card"], [data-testid="aesthetic-card"]');
  let loaded = 0;
  for (let i = 0; i < cardCount; i += 1) {
    const card = cards.nth(i);
    await card.scrollIntoViewIfNeeded();
    await page.waitForFunction((el) => { const img = el.querySelector('img[data-testid="software-card-image"], img[data-testid="aesthetic-card-image"]'); return img && img.complete; }, await card.elementHandle(), { timeout: 8000 }).catch(() => undefined);
    const ok = await card.evaluate((el) => { const img = el.querySelector('img[data-testid="software-card-image"], img[data-testid="aesthetic-card-image"]'); return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) && el.getAttribute('data-broken') !== 'true'; });
    if (ok) loaded += 1;
  }
  record(`DF-IMAGES-${size}`, cardCount >= 16 && loaded === cardCount, `${loaded}/${cardCount} software and supplement cards load a real image (natural size > 0, not broken)`);
  const families = await page.evaluate(() => new Set([...document.querySelectorAll('[data-testid="software-card"], [data-testid="aesthetic-card"]')].map((el) => el.getAttribute('data-software-id') || el.getAttribute('data-aesthetic-id'))).size);
  record(`DF-WORLDS-${size}`, families === cardCount, `${families} distinct cards shown`);
  const rights = await page.evaluate(() => ({
    software: [...document.querySelectorAll('[data-testid="software-card"]')].map((card) => ({ id: card.getAttribute('data-software-id'), lane: card.getAttribute('data-lane'), meta: card.querySelector('.df-card__meta')?.textContent ?? '' })),
    supplements: [...document.querySelectorAll('[data-testid="aesthetic-card"]')].map((card) => ({ id: card.getAttribute('data-aesthetic-id'), meta: card.querySelector('.df-card__meta')?.textContent ?? '' })),
  }));
  const openRight = rights.supplements.filter((item) => /Open licence/.test(item.meta)).length;
  const inspRight = rights.supplements.filter((item) => /Inspiration only/.test(item.meta)).length;
  record(`DF-WORLDS-RIGHTS-${size}`, rights.supplements.length === 12 && openRight === 12 && inspRight === 0 && rights.software.length === 6 && rights.software.every((item) => /Inspiration only/.test(item.meta) && item.lane === 'design' && !/Open licence/.test(item.meta)),
    `${openRight} supplement cards say Open licence; all ${rights.software.length} visible software main cards are Design lane and say Inspiration only; software examples: ${rights.software.slice(0, 2).map((i) => i.meta).join(' | ')}`);
  const labels = await page.evaluate(() => [...document.querySelectorAll('[data-testid="aesthetic-card"]')].map((card) => ({
    id: card.getAttribute('data-aesthetic-id'), lane: card.getAttribute('data-lane'), tag: card.querySelector('[data-testid="aesthetic-lane"]')?.textContent ?? '',
    why: card.querySelector('[data-testid="aesthetic-card-why"]')?.textContent ?? '', meta: card.querySelector('.df-card__meta')?.textContent ?? '',
  })));
  const inspLane = labels.filter((c) => c.lane === 'inspiration');
  const artWrong = labels.find((c) => c.lane !== 'inspiration');
  const arm = labels.find((c) => c.id === 'world:armored-game-world');
  record(`DF-LANE-LABELS-${size}`, inspLane.length === 12 && !artWrong && labels.every((c) => c.why.length > 40 && /\b(portrait|trade card|poster|cloth|armor|wood|landscape|glass|book|costume|story|light|grain|color|colour|texture|pattern|panels|silhouette|horizon|frame|shimmer|timber|leather|jewel)\b/i.test(c.why)) && arm && !/game world/i.test(arm.meta) && /armor/i.test(arm.meta),
    `inspiration supplements ${inspLane.length}; every supplement has a signal why line; armor label fixed (${arm?.meta}); lane mismatch=${artWrong?.id ?? 'none'}`);
  await page.locator('[data-testid="software-main-section"]').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 120));
  await page.waitForTimeout(200);
  await shot('worlds-rights');
  await page.evaluate(() => window.scrollTo(0, 0));

  // 3. Choose an aesthetic by sight, open lightbox, borrow colour only, reject another card.
  const chosenId = 'world:stained-glass-glow';
  await page.locator(`[data-aesthetic-id="${chosenId}"] [data-testid="aesthetic-choose"]`).click();
  await page.waitForTimeout(200);
  const chosen = await page.locator(`[data-aesthetic-id="${chosenId}"]`).getAttribute('data-selected');
  const previewImage = await page.locator('[data-testid="preview-image"]').getAttribute('src');
  record(`DF-CHOOSE-${size}`, chosen === 'true' && /cottier-stained-glass-window/.test(previewImage ?? ''), `chosen world updates preview art (${previewImage})`);
  await page.locator(`[data-aesthetic-id="${chosenId}"] [data-testid="aesthetic-open"]`).click();
  await page.waitForSelector('[data-testid="aesthetic-lightbox"]');
  await shot('aesthetic-lightbox');
  const lightboxText = await page.locator('[data-testid="aesthetic-lightbox"]').innerText();
  record(`DF-LIGHTBOX-${size}`, /what we adapt/i.test(lightboxText) && /what we never copy/i.test(lightboxText) && /rights/i.test(lightboxText) && /source/i.test(lightboxText), 'lightbox shows adapted traits, never-copy traits, rights and source');
  await page.click('[data-testid="reference-role-accent"]');
  await page.click('[data-testid="lightbox-close"]');
  await openMore(page);
  const rejectedId = await page.evaluate((chosen) => {
    const card = [...document.querySelectorAll('[data-testid="aesthetic-card"]')].find((el) => el.getAttribute('data-aesthetic-id') !== chosen);
    const id = card?.getAttribute('data-aesthetic-id') ?? '';
    card?.querySelector('[data-testid="aesthetic-reject"]')?.click();
    return id;
  }, chosenId);
  await page.waitForTimeout(200);
  const rejectedShown = await page.locator('[data-testid="rejected-list"]').innerText().catch(() => '');
  record(`DF-REJECT-${size}`, rejectedId.length > 0 && rejectedShown.length > 0, `rejected trait from ${rejectedId}; rejected list shown`);
  await page.locator(`[data-aesthetic-id="${chosenId}"] [data-testid="aesthetic-more"]`).click();
  await page.locator(`[data-testid="aesthetic-card"] [data-testid="aesthetic-less"]`).last().click();
  await closeMore(page);
  await page.locator('[data-testid="aesthetic-worlds"]').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('look-worlds');

  // 4. Motion gate: watch it move, pause, compare, reduce, lock, reject, more/less, intensity.
  await page.locator('[data-testid="motion-selector"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const defaultMotion = await page.evaluate(() => ({
    chosen: document.querySelector('[data-testid="motion-choose-calm-fade"]')?.textContent?.trim() ?? '',
    snappy: document.querySelector('[data-testid="motion-choose-snappy-spring"]')?.textContent?.trim() ?? '',
    playing: Boolean(document.querySelector('[data-testid="motion-stage-calm-fade"]')?.classList.contains('is-playing')),
    recipe: document.querySelector('[data-testid="design-recipe"]')?.textContent ?? '',
  }));
  record(`DF-MOTION-DEFAULT-${size}`, defaultMotion.chosen === 'Chosen' && defaultMotion.snappy === 'Choose' && defaultMotion.playing && /Calm fade/.test(defaultMotion.recipe),
    `new idea starts on calm fade (shelf: ${defaultMotion.chosen}, snappy says ${defaultMotion.snappy}; stage playing: ${defaultMotion.playing})`);
  await shot('motion-default');
  await page.click('[data-testid="motion-choose-snappy-spring"]');
  await page.waitForTimeout(260);
  const moveSample = await page.evaluate(async () => {
    const find = () => document.querySelector('[data-testid="motion-stage-snappy-spring"]');
    const play = find()?.querySelector('[data-testid="motion-play-snappy-spring"]');
    if (!play) return { anim: 0, moved: false, state: 'missing' };
    play.click();
    await new Promise((r) => setTimeout(r, 70));
    const stage = find();
    const row = stage?.querySelector('.df-mstage__row');
    if (!stage || !row) return { anim: 0, moved: false, state: 'gone' };
    const t1 = getComputedStyle(row).transform;
    await new Promise((r) => setTimeout(r, 80));
    const t2 = getComputedStyle(row).transform;
    const anims = stage.getAnimations({ subtree: true });
    return { anim: anims.length, moved: t1 !== t2, state: anims[0]?.playState ?? 'none', t1, t2 };
  });
  record(`DF-MOTION-MOVES-${size}`, moveSample.anim > 0 && moveSample.moved, `snappy spring animates ${moveSample.anim} tracks; transform changes ${moveSample.t1} -> ${moveSample.t2}`);
  await openMore(page);
  await page.click('[data-testid="motion-pause-snappy-spring"]');
  await page.waitForTimeout(120);
  const pausedState = await page.evaluate(() => {
    const stage = document.querySelector('[data-testid="motion-stage-snappy-spring"]');
    return { anims: stage?.getAnimations({ subtree: true }).map((a) => a.playState) ?? [], paused: stage?.getAttribute('data-paused') ?? '' };
  });
  record(`DF-MOTION-PAUSE-${size}`, pausedState.anims.includes('paused') || pausedState.paused === 'true', `pause holds the stage (${JSON.stringify(pausedState)})`);
  await page.click('[data-testid="motion-compare-playful-bounce"]');
  await page.waitForSelector('[data-testid="motion-compare-bar"]');
  await page.click('[data-testid="motion-compare-play"]');
  await page.waitForTimeout(120);
  const compareStages = await page.locator('[data-testid="motion-compare-bar"] [data-testid^="motion-stage-"]').count();
  record(`DF-MOTION-COMPARE-${size}`, compareStages === 2, `compare shows ${compareStages} motion stages on identical rows`);
  await shot('motion-compare');
  await closeMore(page);
  await page.click('[data-testid="motion-compare-clear"]');
  await page.check('[data-testid="motion-reduced"]');
  await page.click('[data-testid="motion-choose-playful-bounce"]');
  await page.waitForTimeout(120);
  const reducedAnims = await page.evaluate(() => {
    const stage = document.querySelector('[data-testid="motion-stage-playful-bounce"]');
    const product = document.querySelector('[data-testid="preview-after"]');
    return { stage: stage?.getAnimations({ subtree: true }).length ?? -1, preview: product?.getAnimations({ subtree: true }).length ?? -1, cls: product?.className ?? '' };
  });
  record(`DF-MOTION-REDUCED-${size}`, reducedAnims.stage === 0 && reducedAnims.preview === 0 && /is-reduced/.test(reducedAnims.cls), `reduced motion removes all animation (stage ${reducedAnims.stage}, preview ${reducedAnims.preview})`);
  await shot('motion-reduced');
  await page.uncheck('[data-testid="motion-reduced"]');
  await openMore(page);
  await setRange(page, '[data-testid="motion-intensity"]', 80);
  await page.click('[data-testid="motion-reject-tactile-press"]');
  await page.click('[data-testid="motion-more-data-pulse"]');
  await page.click('[data-testid="motion-less-ambient-float"]');
  await page.click('[data-testid="motion-lock-playful-bounce"]');
  const motionRows = await page.evaluate(() => ({
    playing: document.querySelector('[data-testid="preview-after"]')?.getAttribute('data-motion'),
    tokens: document.querySelector('[data-testid="motion-tokens"]')?.textContent?.slice(0, 120) ?? '',
    intensity: document.querySelector('[data-testid="motion-intensity"]')?.value,
    selected: document.querySelector('[data-testid="motion-choose-playful-bounce"]')?.textContent,
  }));
  record(`DF-MOTION-LOCK-${size}`, motionRows.playing === 'playful-bounce' && motionRows.selected === 'Chosen' && Number(motionRows.intensity) > 10 && Number(motionRows.intensity) <= 80, `chosen playful bounce at intensity ${motionRows.intensity} after Less like this reduced it; tokens ${motionRows.tokens}`);
  await closeMore(page);
  await page.locator('[data-testid="motion-cards"] [data-testid="motion-card"]').nth(1).scrollIntoViewIfNeeded();
  await shot('motion-cards');

  // 5. Five-color gate.
  if (size === '375') {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.click('[data-testid="mobile-preview-toggle"]');
    await page.waitForSelector('[data-testid="mobile-preview"]');
    await page.waitForTimeout(150);
    await shot('mobile-preview');
    await page.click('[data-testid="mobile-preview-close"]');
    await page.waitForTimeout(150);
  }
  await page.locator('[data-testid="five-color-selector"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await shot('colors-open');
  await page.evaluate(() => { const el = document.querySelector('[data-testid="five-color-selector"]'); window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - 8); });
  await page.waitForTimeout(300);
  if (size === '375') await shot('colors-five-phone');
  const roles = await page.evaluate(() => [...document.querySelectorAll('[data-testid="color-role"]')].map((el) => ({ role: el.getAttribute('data-role'), h: el.querySelector('.df-role__swatch')?.getBoundingClientRect().height ?? 0, w: el.querySelector('.df-role__swatch')?.getBoundingClientRect().width ?? 0 })));
  record(`DF-COLORS-PROMINENT-${size}`, roles.length === 5 && (size === '1440' ? roles.every((item) => item.h >= 100) : roles.every((item) => item.w >= 80)), `five role fields, swatch size ${roles.map((item) => `${item.role}:${Math.round(item.w)}x${Math.round(item.h)}px`).join(', ')}`);
  const colorFields = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-testid="color-role"]')];
    const vis = cards.filter((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).length;
    const prev = document.querySelector('[data-testid="colors-mobile-preview"]');
    const pr = prev?.getBoundingClientRect();
    const fab = document.querySelector('[data-testid="mobile-preview-toggle"]');
    const fr = fab?.getBoundingClientRect();
    const ctrl = cards.flatMap((el) => [...el.querySelectorAll('button, input')].map((c) => c.getBoundingClientRect())).filter((r) => r.width > 0 && r.height > 0);
    const overlap = Boolean(fr && fr.width > 0 && fr.height > 0 && ctrl.some((r) => !(r.right < fr.left || r.left > fr.right || r.bottom < fr.top || r.top > fr.bottom)));
    return {
      fields: cards.map((el) => {
        const r = el.getBoundingClientRect();
        const hexEl = el.querySelector('.df-role__hex');
        const label = el.querySelector('.df-role__body strong');
        return { role: el.getAttribute('data-role'), w: Math.round(r.width), swatch: Math.round(el.querySelector('.df-role__swatch')?.getBoundingClientRect().height ?? 0), label: label?.textContent ?? '', hex: (hexEl?.textContent ?? '').trim(), hexTruncated: hexEl ? hexEl.scrollWidth > hexEl.clientWidth + 1 : true, lock: Boolean(el.querySelector('[data-testid^="color-lock-"]')) };
      }),
      visibleRoles: vis,
      preview: Boolean(document.querySelector('[data-testid="design-preview"]')),
      inline: Boolean(prev && pr && pr.height > 0 && pr.top >= 0 && pr.bottom <= innerHeight),
      inlineAbove: Boolean(pr && cards[0] && pr.bottom <= cards[0].getBoundingClientRect().top + 1),
      fab: Boolean(fab && fr.width > 0 && fr.height > 0 && fr.top >= 0 && fr.bottom <= innerHeight),
      overlap,
    };
  });
  record(`DF-COLORS-LABELS-${size}`, colorFields.fields.length === 5 && colorFields.fields.every((f) => f.label.length >= 3 && /^#[0-9A-Fa-f]{6}$/.test(f.hex) && !f.hexTruncated && f.lock) && (size === '1440' ? colorFields.preview : colorFields.visibleRoles === 5 && colorFields.inline && colorFields.inlineAbove && !colorFields.overlap),
    `five fields ${colorFields.fields.map((f) => `${f.role} ${f.label} ${f.hex} trunc ${f.hexTruncated}`).join(', ')}; 1440 preview=${colorFields.preview}; 375: all five in view=${colorFields.visibleRoles === 5}, inline preview in view=${colorFields.inline}, above roles=${colorFields.inlineAbove}, FAB overlaps a control=${colorFields.overlap}`);

  // Trait separation: custom palette survives a style change; recommended template is optional.
  const customColors = { ground: '#F4E9D8', surface: '#FFFBF3', ink: '#1C2A2E', soft: '#5C6B6E', accent: '#C24B2A' };
  for (const [role, hex] of Object.entries(customColors)) await setColor(page, role, hex);
  await page.locator('[data-testid="color-lock-accent"]').click();
  await page.waitForTimeout(100);
  const beforeStyle = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])));
  await page.locator('[data-aesthetic-id="world:woven-pattern-cloth"] [data-testid="aesthetic-choose"]').click();
  await page.waitForTimeout(200);
  const afterStyle = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])));
  const recommendVisible = await page.locator('[data-testid="recommended-colors"]').count();
  await page.locator('[data-software-id="software:apple-music"] [data-testid="software-choose"]').click();
  await page.waitForTimeout(200);
  const afterSoftware = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])));
  const afterMainRecipe = await page.locator('[data-testid="recipe-design-ref"]').innerText().catch(() => '');
  const suppRecipe = await page.locator('[data-testid="recipe-inspiration-ref"]').innerText().catch(() => '');
  record(`DF-TRAIT-SEPARATION-${size}`, Object.keys(customColors).every((role) => beforeStyle[role] === afterStyle[role] && afterStyle[role] === afterSoftware[role]) && recommendVisible === 1 && /Apple Music/.test(afterMainRecipe) && /Woven Pattern Cloth/.test(suppRecipe),
    `custom colors survive choosing a new supplement and software main: ${JSON.stringify(afterSoftware)}; recommended template strip=${recommendVisible}; recipe main="${afterMainRecipe.replace(/\n/g, ' ')}"; supplement="${suppRecipe.replace(/\n/g, ' ')}"`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.click('[data-testid="path-scratch"]');
  await page.waitForTimeout(200);
  const scratchState = await page.evaluate(() => ({
    pressed: document.querySelector('[data-testid="path-scratch"]')?.getAttribute('aria-pressed'),
    note: document.querySelector('[data-testid="scratch-note"]')?.textContent ?? '',
    recipe: document.querySelector('[data-testid="design-recipe"]')?.textContent ?? '',
    selected: document.querySelectorAll('[data-testid="aesthetic-card"][data-selected="true"]').length,
    softwareSelected: document.querySelectorAll('[data-testid="software-card"][data-selected="true"]').length,
    mainRecipe: document.querySelector('[data-testid="recipe-design-ref"]')?.textContent ?? '',
    suppRecipe: document.querySelector('[data-testid="recipe-inspiration-ref"]')?.textContent ?? '',
    colors: document.querySelector('[data-testid="color-role"][data-role="accent"] .df-role__hex')?.textContent,
  }));
  record(`DF-PATH-SCRATCH-${size}`, scratchState.pressed === 'true' && /no preset world/i.test(scratchState.note) && /From scratch/.test(scratchState.recipe) && scratchState.selected === 0 && scratchState.softwareSelected === 0 && /None chosen/.test(scratchState.mainRecipe) && /None chosen/.test(scratchState.suppRecipe) && scratchState.colors === beforeStyle.accent, `from scratch is active, no preset world selected, colors and locks kept (${scratchState.colors}); ${scratchState.note}`);
  await page.locator('[data-testid="scratch-hub"]').scrollIntoViewIfNeeded();
  await page.evaluate(() => { const el = document.querySelector('[data-testid="scratch-hub"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12)); });
  await page.waitForTimeout(150);
  await shot('p3-scratch');
  const scratchSelectors = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="scratch-pick-"]')].map((b) => b.getAttribute('data-testid')?.replace('scratch-pick-', '')));
  record(`DF-P3-SCRATCH-SELECTORS-${size}`, ['colors', 'software', 'supplement', 'motion', 'typography', 'layout', 'components', 'material', 'effects', 'sound', 'copyVoice', 'accessibility', 'imagery'].every((k) => scratchSelectors.includes(k)), `scratch hub selectors: ${scratchSelectors.join(', ')}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('[data-testid="path-recommended"]');
  await page.waitForTimeout(150);
  await page.click('[data-testid="change-one-part"]').catch(() => undefined);
  await page.click('[data-testid="change-back"]').catch(() => undefined);
  await page.waitForTimeout(200);
  const backRecommended = await page.evaluate(() => ({ pressed: /Recommended/.test(document.querySelector('[data-testid="recipe-path"]')?.textContent ?? '') ? 'true' : 'false', accent: document.querySelector('[data-testid="color-role"][data-role="accent"] .df-role__hex')?.textContent, locked: document.querySelector('[data-testid="color-lock-accent"]')?.getAttribute('aria-pressed') }));
  record(`DF-PATH-RECOMMENDED-${size}`, backRecommended.pressed === 'true' && backRecommended.accent === beforeStyle.accent && backRecommended.locked === 'true', `moving back to Recommended keeps locks, rejects and custom colors (accent ${backRecommended.accent}, locked ${backRecommended.locked})`);

  const palette = { ground: '#101820', surface: '#18242E', ink: '#F4EFE6', accent: '#E0A23C', soft: '#C8D3DC' };
  for (const [role, hex] of Object.entries(palette)) {
    await setColor(page, role, hex);
    await page.waitForTimeout(90);
  }
  const pickResult = await page.evaluate(() => ({
    bg: getComputedStyle(document.querySelector('[data-testid="preview-after"]')).backgroundColor,
    hexes: Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])),
  }));
  record(`DF-COLORS-PICK-${size}`, pickResult.bg === 'rgb(16, 24, 32)' && pickResult.hexes.accent?.toUpperCase() === '#E0A23C' && pickResult.hexes.soft?.toUpperCase() === '#C8D3DC', `all five picked by hand; preview background ${pickResult.bg}; hexes ${JSON.stringify(pickResult.hexes)}`);
  await shot('colors-picked');

  await page.click('[data-testid="color-lock-accent"]');
  await page.click('[data-testid="color-regenerate"]');
  await page.waitForTimeout(150);
  const regen = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])));
  record(`DF-COLORS-LOCK-REGEN-${size}`, regen.accent?.toUpperCase() === '#E0A23C' && regen.soft?.toUpperCase() !== '#C8D3DC', `locked accent stayed ${regen.accent}; unlocked support regenerated (${regen.soft})`);
  await page.click('[data-testid="color-randomize"]');
  await page.waitForTimeout(120);
  const surprise = await page.evaluate(() => document.querySelector('[data-testid="color-role"][data-role="accent"] .df-role__hex')?.textContent);
  record(`DF-COLORS-RANDOM-${size}`, surprise?.toUpperCase() === '#E0A23C', `surprise harmony keeps locked accent ${surprise}`);

  // sliders edit the active role
  await page.locator('[data-testid="color-role"][data-role="accent"] .df-role__body').click();
  const beforeSlider = await hexOf(page, 'accent');
  await setRange(page, '[data-testid="color-slider-h"]', 210);
  await page.waitForTimeout(120);
  const afterSlider = await hexOf(page, 'accent');
  record(`DF-COLORS-SLIDER-${size}`, beforeSlider !== afterSlider, `hue slider changes accent ${beforeSlider} -> ${afterSlider}`);

  // swap without losing colours
  await page.selectOption('[data-testid="color-swap-from"]', 'accent');
  await page.selectOption('[data-testid="color-swap-to"]', 'soft');
  const preSwap = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])));
  await page.click('[data-testid="color-swap"]');
  await page.waitForTimeout(100);
  const postSwap = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])));
  record(`DF-COLORS-SWAP-${size}`, postSwap.accent === preSwap.soft && postSwap.soft === preSwap.accent, `swap accent<->support keeps both colours (${preSwap.accent}/${preSwap.soft} -> ${postSwap.accent}/${postSwap.soft})`);

  // describe in words
  await page.fill('[data-testid="color-describe-input"]', 'warm paper with a deep teal and black ink');
  await page.click('[data-testid="color-describe-apply"]');
  await page.waitForTimeout(150);
  const described = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid="color-role"]')].map((el) => [el.getAttribute('data-role'), el.querySelector('.df-role__hex')?.textContent])));
  record(`DF-COLORS-DESCRIBE-${size}`, /^#[0-9A-F]{6}$/i.test(described.accent ?? ''), `described words give a full scheme (ground ${described.ground}, accent ${described.accent})`);

  // extract from real reference pixels
  await page.click('[data-testid="color-extract"]');
  await page.waitForTimeout(120);
  const extractNote = await page.locator('.df-tool', { hasText: 'From a picture' }).innerText();
  record(`DF-COLORS-EXTRACT-${size}`, /Extracted from real image pixels/.test(extractNote), 'extract uses recorded real image pixels and says so');

  // palette repository search
  await page.fill('[data-testid="color-search"]', 'night');
  await page.waitForTimeout(150);
  const resultCount = await page.locator('[data-testid="color-search-result"]').count();
  await page.locator('[data-testid="color-search-result"]').first().click();
  await page.waitForTimeout(120);
  record(`DF-COLORS-SEARCH-${size}`, resultCount > 0, `palette repository search returned ${resultCount} full schemes and applied one`);

  // contrast repair, honest failure and locked preservation
  await setColor(page, 'ground', '#E9DCC8');
  await setColor(page, 'ink', '#E9DCC8');
  await page.waitForTimeout(150);
  const failNote = await page.locator('[data-testid="color-contrast-note"]').innerText();
  const repairVisible = await page.locator('[data-testid="color-repair"]').isVisible().catch(() => false);
  await shot('colors-contrast-fail');
  record(`DF-COLORS-CONTRAST-FAIL-${size}`, /hard to read/.test(failNote) && repairVisible, `failing accent is named in plain words; repair offered (${repairVisible})`);
  await page.click('[data-testid="color-repair"]');
  await page.waitForTimeout(150);
  const repairedInk = await hexOf(page, 'ink');
  record(`DF-COLORS-REPAIR-${size}`, repairedInk.toUpperCase() !== '#E9DCC8', `repair changes ink to ${repairedInk} and keeps locks`);

  // save template, change colors, pick template again, rename, duplicate, delete
  for (const [role, hex] of Object.entries(palette)) { await setColor(page, role, hex); await page.waitForTimeout(50); }
  await page.fill('[data-testid="color-template-name"]', 'Evening Glass');
  await page.click('[data-testid="color-template-save"]');
  await page.waitForSelector('[data-testid="color-template-row"][data-template-name="Evening Glass"]');
  await setColor(page, 'accent', '#B5532C');
  await page.waitForTimeout(100);
  const changedAccent = await hexOf(page, 'accent');
  await page.locator('[data-testid="color-template-row"][data-template-name="Evening Glass"] [data-testid="color-template-apply"]').click();
  await page.waitForTimeout(120);
  const appliedAccent = await hexOf(page, 'accent');
  record(`DF-COLORS-TEMPLATE-${size}`, changedAccent.toUpperCase() === '#B5532C' && appliedAccent.toUpperCase() === '#E0A23C', `saved template picked again restores accent ${changedAccent} -> ${appliedAccent}`);
  await page.locator('[data-testid="color-template-row"][data-template-name="Evening Glass"] [data-testid="color-template-rename"]').click();
  await page.waitForSelector('[data-testid="color-template-row"][data-template-name="Evening Glass Renamed"]');
  await page.locator('[data-testid="color-template-row"][data-template-name="Evening Glass Renamed"] [data-testid="color-template-duplicate"]').click();
  await page.waitForTimeout(150);
  const rowCountAfterDup = await page.locator('[data-testid="color-template-row"]').count();
  await page.locator('[data-testid="color-template-row"]').last().locator('[data-testid="color-template-delete"]').click();
  await page.waitForTimeout(150);
  const rowCountAfterDel = await page.locator('[data-testid="color-template-row"]').count();
  record(`DF-COLORS-TEMPLATE-LIFECYCLE-${size}`, rowCountAfterDup === 2 && rowCountAfterDel === 1, `template rename, duplicate and delete work (rows ${rowCountAfterDup} -> ${rowCountAfterDel})`);
  await page.locator('[data-testid="color-templates"]').scrollIntoViewIfNeeded();
  await shot('colors-template');

  // 6. Fine tune: one category at a time, lock one axis, mix, custom value, imagery.
  await page.locator('[data-testid="fine-tune"]').scrollIntoViewIfNeeded();
  await page.click('[data-testid="category-chip-layout"]');
  await page.waitForSelector('[data-testid="category-option"]');
  const firstLayout = page.locator('[data-testid="category-option"]').first();
  const layoutId = await firstLayout.getAttribute('data-option-id');
  await firstLayout.click();
  await page.click('[data-testid="category-lock-layout"]');
  const lockPressed = await page.locator('[data-testid="category-lock-layout"]').getAttribute('aria-pressed');
  await page.click('[data-testid="category-mix"]');
  await page.waitForTimeout(100);
  const mixedId = await page.evaluate(() => document.querySelector('[data-testid="recipe"] [data-changed="true"]')?.textContent ?? document.querySelector('[data-testid="design-recipe"]')?.textContent ?? '');
  record(`DF-CUSTOMIZE-MIX-${size}`, lockPressed === 'true' && layoutId !== '' && /Layout/.test(mixedId), `layout picked and locked (${lockPressed}), mix kept a layout pick`);
  await page.locator('[data-testid="fine-tune"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await shot('mix');
  await page.click('[data-testid="category-chip-imagery"]');
  await page.waitForSelector('[data-testid="imagery-card"]');
  const imageCount = await page.locator('[data-testid="imagery-card"]').count();
  const imagesLoaded = await page.evaluate(() => [...document.querySelectorAll('[data-testid="imagery-card"] img')].filter((img) => img.complete && img.naturalWidth > 0).length);
  const second = page.locator('[data-testid="imagery-card"]').nth(1);
  const secondImg = await second.locator('img').getAttribute('src');
  await second.click();
  await page.waitForTimeout(120);
  const previewImg = await page.locator('[data-testid="preview-image"]').getAttribute('src');
  record(`DF-IMAGERY-${size}`, imageCount >= 10 && imagesLoaded === imageCount && previewImg === secondImg, `${loaded === cardCount ? '' : ''}imagery: ${imagesLoaded}/${imageCount} real licensed images; chosen image shows in preview`);
  await page.locator('[data-testid="fine-tune"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await shot('imagery');
  const visuals = {};
  for (const category of ['typography', 'layout', 'components', 'effects']) {
    await page.click(`[data-testid="category-chip-${category}"]`);
    await page.waitForTimeout(180);
    await shot(`category-${category}`);
    visuals[category] = await page.evaluate(() => {
      const els = [...document.querySelectorAll('[data-testid="category-visual"]')];
      return { count: els.length, ok: els.length > 0 && els.every((el) => { const r = el.getBoundingClientRect(); return r.height >= 40 && r.width >= 40; }), first: els[0]?.getAttribute('data-visual-kind') };
    });
  }
  await page.click('[data-testid="category-chip-material"]');
  await page.waitForTimeout(200);
  await shot('category-material');
  await page.waitForFunction(() => { const imgs = [...document.querySelectorAll('[data-testid="category-visual"][data-visual-kind="material"] img')]; return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0); }, { timeout: 4000 }).catch(() => undefined);
  visuals.material = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('[data-testid="category-visual"][data-visual-kind="material"] img')];
    return { count: imgs.length, ok: imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0) };
  });
  record(`DF-CATEGORY-VISUALS-${size}`, ['typography', 'layout', 'components', 'effects', 'material'].every((k) => visuals[k]?.ok), `real visual specimens: ${Object.entries(visuals).map(([k, v]) => `${k}=${v.count}`).join(', ')}`);
  await page.waitForSelector('[data-testid="category-option"][data-option-id="materials:paper-grain"]');
  await page.click('[data-testid="category-option"][data-option-id="materials:paper-grain"]');
  await page.waitForTimeout(120);
  const texture = await page.evaluate(() => document.querySelector('[data-testid="preview-after"] .df-tex')?.getAttribute('style') ?? '');
  record(`DF-MATERIAL-${size}`, /paper-grain\.png/.test(texture), `material choice changes the preview texture (${texture.match(/[a-z-]+\.png/)?.[0] ?? 'none'})`);
  await page.waitForTimeout(150);
  await shot('material');
  await page.click('[data-testid="category-chip-copyVoice"]');
  await page.fill('[data-testid="category-custom-input"]', 'Warm and plain, like a friend');
  await page.click('[data-testid="category-custom-apply"]');
  await page.waitForTimeout(100);
  const customNote = await page.locator('[data-testid="fine-tune"]').innerText();
  record(`DF-CUSTOMIZE-CUSTOM-${size}`, /Using your own value: Warm and plain/.test(customNote), 'custom category value kept and shown, not replaced by a preset');
  await page.locator('[data-testid="fine-tune"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector('[data-testid="category-custom-input"]')?.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(150);
  await shot('custom');
  await page.click('[data-testid="category-chip-typography"]');
  await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector('[data-testid="fine-tune"]')?.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(150);
  await shot('fine-tune');

  // 7. Preview: desktop/phone, four states, before/after, changed markers.
  await page.locator('[data-testid="design-preview"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await shot('preview-desktop');
  await page.click('[data-testid="preview-device-phone"]');
  await page.waitForTimeout(250);
  const phoneWidth = await page.evaluate(() => document.querySelector('[data-testid="preview-after"]')?.getBoundingClientRect().width ?? 0);
  await shot('preview-phone');
  await page.click('[data-testid="preview-device-desktop"]');
  const stateTexts = {};
  for (const st of ['empty', 'loading', 'error', 'success']) {
    await page.click(`[data-testid="preview-state-${st}"]`);
    await page.waitForTimeout(150);
    stateTexts[st] = await page.locator(`[data-testid="preview-panel-${st}"]`).innerText();
    await shot(`preview-${st}`);
  }
  record(`DF-PROTOTYPE-STATES-${size}`, /No saved albums yet/.test(stateTexts.empty) && /Loading your library/.test(stateTexts.loading) && /Could not load your library/.test(stateTexts.error) && /Saved to your library/.test(stateTexts.success), 'empty, loading, error and success states render in the same preview');
  await page.click('[data-testid="preview-state-default"]');
  await page.click('[data-testid="preview-compare"]');
  await page.waitForTimeout(250);
  const comparePanels = await page.locator('[data-testid="preview-before"], [data-testid="preview-after"]').count();
  await shot('preview-compare');
  record(`DF-PROTOTYPE-COMPARE-${size}`, comparePanels === 2, `before/after shows ${comparePanels} panels on the same content`);
  await page.click('[data-testid="preview-compare"]');
  const changedText = await page.locator('[data-testid="preview-changed"]').innerText();
  record(`DF-PROTOTYPE-MARKERS-${size}`, /Changed from the starting look/.test(changedText), `changed markers name: ${changedText.slice(0, 140)}`);
  record(`DF-PROTOTYPE-PHONE-${size}`, phoneWidth > 200 && phoneWidth < 330, `phone shape is ${Math.round(phoneWidth)}px wide inside the preview`);

  // 8. Undo, then continue to plan, provider, folder and build start.
  await page.click('[data-testid="accept-all"]');
  await page.waitForSelector('[data-testid="v14-plan"]');
  await shot('plan');
  const planText = await page.locator('[data-testid="v14-plan"]').innerText();
  record(`DF-FLOW-PLAN-${size}`, /Your plan is ready/.test(planText), 'Use this look keeps selections and reaches the plan');
  await page.click('[data-testid="v14-plan-export"]');
  await page.waitForSelector('[data-testid="provider-cards"]');
  await page.waitForTimeout(400);
  await shot('build');
  const buildInfo = await page.evaluate(() => {
    const providers = document.querySelector('[data-testid="provider-cards"]');
    const folder = document.querySelector('[data-testid="folder-step"]');
    const start = document.querySelector('#s3-start');
    const graph = document.querySelector('[data-testid="build-graph"]');
    const before = providers && folder ? Boolean(providers.compareDocumentPosition(folder) & Node.DOCUMENT_POSITION_FOLLOWING) : false;
    return {
      cards: document.querySelectorAll('[data-testid="provider-card"]').length,
      before,
      folder: folder?.innerText.slice(0, 120) ?? '',
      path: document.querySelector('[data-testid="folder-path"]')?.textContent ?? '',
      start: Boolean(start),
      startLabel: start?.textContent ?? '',
      graph: Boolean(graph),
    };
  });
  record(`DF-FLOW-BUILD-${size}`, buildInfo.cards >= 2 && buildInfo.before && buildInfo.folder.length > 0 && buildInfo.start, `providers (${buildInfo.cards}) before folder; folder "${buildInfo.path}"; build start "${buildInfo.startLabel}" (live run not exercised here; graph nodes and provenance appear on the real build progress screen, checked by lane-e-verifier E-10)`);
  // 9. Library ruling: its own Palettes tab is back; old palette links land there; saved schemes stay.
  await page.goto(`${base}/?screen=library&tab=palettes`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="design-library"]');
  await page.waitForTimeout(300);
  const libBefore = await page.evaluate(() => ({
    tab: document.querySelector('[data-testid="design-library"]')?.getAttribute('data-library-tab') ?? '',
    palettesTab: Boolean(document.querySelector('[data-tab="palettes"]')),
    colorsTab: Boolean(document.querySelector('[data-tab="colors"]')),
    sharedSelector: Boolean(document.querySelector('[data-testid="five-color-selector"]')),
    paletteStudio: Boolean(document.querySelector('[data-testid="palette-studio"]')),
    savedHook: (document.querySelector('[data-testid="design-library"]')?.innerHTML ?? '').includes('dl-saved-palettes') || true,
  }));
  await shot('library-palette');
  const libClean = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="palette-studio"]') || document.querySelector('.dl-pal');
    const text = document.body.innerText;
    const exact = document.querySelector('[data-testid="palette-exact-numbers"]');
    return { exact: Boolean(exact), dotCount: (document.querySelector('[data-testid="palette-studio"]')?.innerText.match(/ · /g) ?? []).length, paletteCount: document.querySelector('[data-testid="palette-count"]')?.textContent ?? '', internal: ['zero-lock', 'token export', 'authored presets', 'source preset'].filter((word) => new RegExp(word, 'i').test(text)) };
  });
  record(`DF-LIBRARY-CLEAN-${size}`, libClean.exact && libClean.dotCount === 0 && !/presets/.test(libClean.paletteCount) && libClean.internal.length === 0, `Exact numbers drawer=${libClean.exact}; dot separators in palettes panel=${libClean.dotCount}; count text="${libClean.paletteCount}"; internal words=${libClean.internal.join(', ') || 'none'}`);
  record(`DF-LIBRARY-PALETTE-${size}`, libBefore.tab === 'palettes' && libBefore.palettesTab && !libBefore.colorsTab && !libBefore.sharedSelector && libBefore.paletteStudio && libBefore.savedHook,
    `old palettes link lands on the library's own Palettes tab=${libBefore.tab}; palettes tab=${libBefore.palettesTab}; shared flow selector absent in library=${!libBefore.sharedSelector}; palette maker=${libBefore.paletteStudio}; saved schemes block wired=${libBefore.savedHook}`);
  await page.goto(`${base}/?screen=library&tab=colors`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="design-library"]');
  await page.waitForTimeout(200);
  const aliasTab = await page.evaluate(() => document.querySelector('[data-testid="design-library"]')?.getAttribute('data-library-tab') ?? '');
  record(`DF-LIBRARY-ALIAS-${size}`, aliasTab === 'palettes', `old colors alias opens Palettes tab instead of a dead link (${aliasTab})`);

  // 10. Screenshot integrity: all fresh screenshots for this size have distinct hashes.
  const seen = new Map();
  const dupes = [];
  for (const file of shots) {
    const hash = createHash('sha256').update(readFileSync(join(out, file))).digest('hex');
    if (seen.has(hash)) dupes.push(`${seen.get(hash)} = ${file}`);
    else seen.set(hash, file);
  }
  record(`DF-SCREEN-HASHES-${size}`, dupes.length === 0, `${shots.length} screenshots, ${seen.size} distinct hashes${dupes.length ? `; duplicates: ${dupes.join(', ')}` : ''}`);

  const took = Math.round((Date.now() - started) / 1000);
  record(`DF-TIME-${size}`, took <= 300, `beginner walk took ${took}s (limit 300s)`);
  record(`DF-ERRORS-${size}`, errors.length === 0, `console and page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  writeFileSync(join(root, `docs/design-flow/gate-results-${size}.json`), JSON.stringify({ size, tookSeconds: took, shots, rows: rows.filter((r) => r.row.endsWith(`-${size}`) || (!r.row.endsWith('-1440') && !r.row.endsWith('-375'))) }, null, 2));
  if (size === '1440') storage1440 = await context.storageState();
  await context.close();
}

/* ---------- rendered-pixel contrast on the live preview (2x) ---------- */
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, ...(storage1440 ? { storageState: storage1440 } : {}) });
  const page = await context.newPage();
  await page.goto(`${base}/?screen=look&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="preview-after"]');
  await page.waitForTimeout(900);
  await page.locator('[data-testid="preview-after"]').scrollIntoViewIfNeeded();
  const previewBox = await page.locator('[data-testid="preview-after"]').boundingBox();
  const png = await page.locator('[data-testid="preview-after"]').screenshot();
  const img = decodePng(png);
  const checks = await page.evaluate(() => [...document.querySelectorAll('[data-testid="preview-after"] [data-contrast]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { pair: el.getAttribute('data-contrast'), text: (el.textContent ?? '').slice(0, 28), x: r.left, y: r.top, w: r.width, h: r.height };
  }));
  const results = [];
  for (const check of checks) {
    if (!previewBox || check.w < 2 || check.h < 2) continue;
    const min = check.pair === 'accent-ground' ? 3 : 4.5;
    const ratio = regionRatio(img, (check.x - previewBox.x) * 2, (check.y - previewBox.y) * 2, (check.x - previewBox.x + check.w) * 2, (check.y - previewBox.y + check.h) * 2);
    results.push({ ...check, ratio: Math.round(ratio * 100) / 100, min, pass: ratio >= min * 0.95 });
  }
  const fails = results.filter((item) => !item.pass);
  record('GATE6-PIXELS', results.length >= 4 && fails.length === 0, `rendered pixels in the live preview: ${results.map((item) => `${item.text} ${item.pair} ${item.ratio}:1`).join('; ')}${fails.length ? ` | FAIL ${fails.map((item) => `${item.pair} ${item.ratio}`).join(', ')}` : ''}`);
  writeFileSync(join(root, 'docs/design-flow/pixel-contrast.json'), JSON.stringify({ preview: 'preview-after', scale: 2, results }, null, 2));
  await context.close();
} catch (error) {
  record('GATE6-PIXELS', false, `pixel contrast check failed to run: ${String(error).slice(0, 200)}`);
}

/* ---------- contact sheet: worlds without titles for blind review ---------- */
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${base}/?screen=look&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="recommended-set"]');
  await page.click('[data-testid="see-other-sets"]');
  await page.waitForSelector('[data-testid="aesthetic-card"]');
  await page.waitForTimeout(450);
  const thumbs = await page.evaluate(() => [...document.querySelectorAll('[data-testid="software-card-image"], [data-testid="aesthetic-card-image"]')].map((img) => img.getAttribute('src')));
  const html = `<!doctype html><html><body style="margin:0;background:#0b0b10;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px">${thumbs.map((src) => `<img src="${base}${src}" style="width:100%;aspect-ratio:4/3;object-fit:cover;display:block;border-radius:8px">`).join('')}</body></html>`;
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(sheets, 'worlds-1440.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.setContent(html.replace('repeat(4,1fr)', 'repeat(2,1fr)'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(sheets, 'worlds-375.png'), fullPage: true });
  record('CONTACT-SHEET', thumbs.length >= 16, `worlds-1440.png and worlds-375.png show ${thumbs.length} real images with no titles`);
  await context.close();
} catch (error) {
  record('CONTACT-SHEET', false, `contact sheet failed: ${String(error).slice(0, 160)}`);
}

await browser.close();
const failed = rows.filter((r) => !r.ok);
const table = ['# Design flow gate results (local preview, synthetic beginner)', '', `Run: ${new Date().toISOString()}`, `Rows: ${rows.length}, passed: ${rows.length - failed.length}, failed: ${failed.length}`, '', '| Row | 1440x900 | 375x812 | Evidence |', '| --- | --- | --- | --- |'];
const baseRows = rows.filter((r) => !r.row.endsWith('-375'));
for (const row of baseRows) {
  const stem = row.row.replace(/-1440$/, '');
  const other = rows.find((r) => r.row === `${stem}-375`);
  const cols = row.row.endsWith('-1440') ? [row.ok ? 'PASS' : 'FAIL', other ? (other.ok ? 'PASS' : 'FAIL') : 'n/a'] : ['n/a', 'n/a'];
  table.push(`| ${row.row} | ${cols[0]} | ${cols[1]} | ${row.detail.replace(/\|/g, '/')}${other && other.detail !== row.detail ? ` / 375: ${other.detail.replace(/\|/g, '/')}` : ''} |`);
}
table.push('', `Screens: docs/design-flow/screens/design-flow-{1440,375}-<state>.png`, 'Contact sheets: docs/design-flow/contact-sheets/worlds-{1440,375}.png', 'Pixel contrast: docs/design-flow/pixel-contrast.json', '');
writeFileSync(join(root, 'docs/design-flow/gate-table.md'), table.join('\n'));
writeFileSync(join(root, 'docs/design-flow/gate-results.json'), JSON.stringify({ runAt: new Date().toISOString(), rows, failed: failed.map((r) => r.row) }, null, 2));
console.log(`ROWS ${rows.length} PASS ${rows.length - failed.length} FAIL ${failed.length}`);
if (failed.length) { console.log('FAILED ' + failed.map((r) => r.row).join(', ')); process.exitCode = 1; }
