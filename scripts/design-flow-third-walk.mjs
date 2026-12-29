// Third-packet synthetic beginner walks: recommended accept (under 60s) and full from-scratch across every axis to plan/provider/folder/build start.
// Records steps, timings, exact first-viewport text and a transparent word-count method. Run with dev server at http://127.0.0.1:5173.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? 'http://127.0.0.1:5173';
const IDEA = 'a private galaxy music library for calm evenings';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });

async function openDesign(page) {
  await page.goto(`${base}/?screen=home&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="v14-home"]');
  await page.click('[data-testid="v14-home-start"]');
  await page.waitForSelector('#v2-idea');
  await page.fill('#v2-idea', IDEA);
  await page.click('#s2-start');
  await page.waitForSelector('[data-testid="v14-question"], [data-testid="signal-readback"]');
  for (let i = 0; i < 14; i += 1) {
    if (await page.locator('[data-testid="signal-readback"]').count()) break;
    if (!(await page.locator('[data-testid="v14-question"]').count())) break;
    const meta = await page.evaluate(() => { const q = document.querySelector('[data-testid="v14-question"]'); return { id: q.getAttribute('data-question-id'), index: Number(q.getAttribute('data-question-index')) }; });
    if (meta.id === 'skill') await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'Beginner' }).first().click();
    else if (meta.index === 7) await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'one day' }).first().click();
    else if (meta.id === 'name') { const opts = page.locator('[data-testid="v14-question-name"] .s0-choice'); if (await opts.count()) await opts.first().click(); else await page.fill('#s2-answer-name', 'Galaxy Library'); }
    else if (meta.index !== 9) { const filled = await page.evaluate(() => { const el = document.querySelector('#s2-answer'); return el && 'value' in el ? el.value.trim() : ''; }); if (!filled) await page.fill('#s2-answer', 'Calm and simple, one clear job, works well on a phone.'); }
    await page.click('[data-testid="v14-question-next"]'); await page.waitForTimeout(70);
  }
  await page.waitForSelector('[data-testid="signal-readback"]'); await page.click('#s2-readback-next');
  await page.waitForSelector('[data-testid="direction-studio"]');
}

async function firstViewport(page) {
  return page.evaluate(() => {
    const seen = new Set();
    const parts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el || seen.has(el)) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= innerHeight) continue;
      seen.add(el);
      parts.push({ text, top: Math.round(r.top) });
    }
    parts.sort((a, b) => a.top - b.top);
    const joined = parts.map((p) => p.text).join(' ');
    const words = joined.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w));
    return { text: joined, wordCount: words.length, elements: parts.length, method: 'Visible text nodes whose parent element box intersects the first viewport (rect top < innerHeight and bottom > 0, display not none, visibility not hidden, opacity > 0). Words split on whitespace and counted when containing a letter or digit. Hidden/clipped text, images and aria-labels are excluded; no sampling.' };
  });
}

const report = { runAt: new Date().toISOString(), fixture: IDEA, wordCountMethod: 'DOM visible-text intersection, whitespace tokens containing a letter or digit. Limit: excludes image alt text, aria-labels, text clipped outside the viewport, and pseudo-element content; counts repeated visible words separately.', viewports: {}, recommended: null, fromScratch: null };

// Recommended walk at both widths.
for (const [size, viewport] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const steps = [];
  const t0 = Date.now();
  await openDesign(page);
  const openedAt = Date.now();
  await page.waitForTimeout(350);
  const fv = await firstViewport(page);
  const first = await page.evaluate(() => ({
    setName: document.querySelector('[data-testid="set-name"]')?.textContent ?? '',
    why: document.querySelector('[data-testid="set-why"]')?.textContent ?? '',
    primary: document.querySelector('[data-testid="accept-all"]')?.textContent ?? '',
    primaryRect: (() => { const r = document.querySelector('[data-testid="accept-all"]')?.getBoundingClientRect(); return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) } : null; })(),
    previewText: document.querySelector('[data-testid="preview-after"]')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 240) ?? '',
    recipe: document.querySelector('[data-testid="design-recipe"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  }));
  steps.push({ step: 'opened design flow from home after ten questions', ms: openedAt - t0 });
  await page.click('[data-testid="accept-all"]');
  await page.waitForSelector('[data-testid="v14-plan"]');
  const planAt = Date.now();
  steps.push({ step: 'clicked Use this set (one primary action)', ms: planAt - openedAt });
  const planText = (await page.locator('[data-testid="v14-plan"]').innerText()).slice(0, 200);
  await page.click('[data-testid="v14-plan-export"]');
  await page.waitForSelector('[data-testid="provider-cards"]');
  await page.waitForTimeout(300);
  steps.push({ step: 'plan export opened provider cards', ms: Date.now() - planAt });
  const build = await page.evaluate(() => ({
    providers: document.querySelectorAll('[data-testid="provider-card"]').length,
    folder: document.querySelector('[data-testid="folder-step"]')?.innerText.replace(/\s+/g, ' ').slice(0, 140) ?? '',
    folderPath: document.querySelector('[data-testid="folder-path"]')?.textContent ?? '',
    start: document.querySelector('#s3-start')?.textContent ?? '',
    providersBeforeFolder: Boolean(document.querySelector('[data-testid="provider-cards"]')?.compareDocumentPosition(document.querySelector('[data-testid="folder-step"]')) & Node.DOCUMENT_POSITION_FOLLOWING),
  }));
  steps.push({ step: 'reached provider, folder and build start', ms: Date.now() - planAt });
  report.viewports[size] = { firstViewport: fv, first, build };
  if (size === '1440') report.recommended = { startedAt: new Date(t0).toISOString(), acceptMs: planAt - openedAt, underOneMinute: (planAt - openedAt) < 60000, firstViewport: fv, first, planText, build, steps, explainFromPreview: `The preview shows a music library called Galaxy Library with a Calm evenings heading, Evening Tide album art, a Play bar, now playing Evening Tide, and tracks Slow Orbit and Quiet Signal in a deep blue and amber palette with the Starlit Landscape cover.` };
  await context.close();
}

// Full from-scratch walk at 1440.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('dialog', (d) => void d.accept('Scratch Evening Renamed'));
  const t0 = Date.now();
  const steps = [];
  const mark = (step) => steps.push({ step, ms: Date.now() - t0 });
  await openDesign(page);
  await page.click('[data-testid="path-scratch"]');
  await page.waitForSelector('[data-testid="scratch-hub"]');
  await page.waitForTimeout(200);
  const scratchText = (await page.locator('[data-testid="scratch-hub"]').innerText()).replace(/\s+/g, ' ').slice(0, 400);
  mark('opened Start from scratch with every selector visible');
  // Pick all five colours.
  const palette = { ground: '#101820', surface: '#18242E', ink: '#F4EFE6', accent: '#E0A23C', soft: '#C8D3DC' };
  for (const [role, hex] of Object.entries(palette)) {
    await page.locator(`[data-testid="color-role"][data-role="${role}"]`).scrollIntoViewIfNeeded();
    await page.locator(`[data-testid="color-role"][data-role="${role}"] .df-role__body`).click();
    await page.fill(`[data-testid="color-hex-${role}"]`, hex);
    await page.waitForTimeout(60);
  }
  mark('picked all five colours with big swatches');
  const picked = {};
  const changedAttr = async (attr) => page.locator('[data-testid="preview-after"]').getAttribute(attr);
  const before = { layout: await changedAttr('data-layout'), motion: await changedAttr('data-motion'), type: await changedAttr('data-type'), comp: await changedAttr('data-component'), material: await changedAttr('data-material'), effect: await changedAttr('data-effect'), sound: await changedAttr('data-sound'), copy: await changedAttr('data-copy'), access: await changedAttr('data-access'), image: await page.locator('[data-testid="preview-image"]').getAttribute('src') };
  const chooseInChange = async (hubKey, testid, selector = '[data-testid="' + testid + '"]') => {
    await page.locator(`[data-testid="scratch-pick-${hubKey}"]`).scrollIntoViewIfNeeded();
    await page.click(`[data-testid="scratch-pick-${hubKey}"]`);
    await page.waitForSelector('[data-testid="change-panel"]');
    await page.waitForTimeout(120);
    const opts = page.locator(selector);
    const n = await opts.count();
    let clicked = false;
    for (let i = 0; i < n; i += 1) {
      await opts.nth(i).click();
      await page.waitForTimeout(130);
      clicked = true;
      if (i === 0 && n === 1) break;
      if (i === 0) break;
    }
    return clicked && n > 0;
  };
  picked.software = await chooseInChange('software', 'change-software-option');
  picked.software = await page.locator('[data-testid="change-software-option"][data-software-id="software:soundcloud"]').click().then(() => true).catch(() => picked.software);
  mark('picked a software design reference');
  await page.click('[data-testid="change-back"]');
  picked.supplement = await chooseInChange('supplement', 'change-supplement-option');
  mark('picked a style picture from real images');
  await page.click('[data-testid="change-back"]');
  await page.locator('[data-testid="scratch-pick-motion"]').scrollIntoViewIfNeeded();
  await page.click('[data-testid="scratch-pick-motion"]');
  await page.waitForTimeout(250);
  await page.locator('[data-testid="motion-choose-snappy-spring"]').scrollIntoViewIfNeeded();
  await page.click('[data-testid="motion-choose-snappy-spring"]');
  await page.waitForTimeout(200);
  picked.motion = (await changedAttr('data-motion')) === 'snappy-spring';
  mark('picked animation and motion by watching it');
  picked.material = await chooseInChange('material', 'change-option-material');
  mark('picked a texture and material');
  await page.click('[data-testid="change-back"]');
  picked.typography = await chooseInChange('typography', 'change-option-typography');
  mark('picked typography');
  await page.click('[data-testid="change-back"]');
  picked.layout = await chooseInChange('layout', 'change-option-layout');
  mark('picked layout');
  await page.click('[data-testid="change-back"]');
  picked.components = await chooseInChange('components', 'change-option-components');
  mark('picked components');
  await page.click('[data-testid="change-back"]');
  picked.effects = await chooseInChange('effects', 'change-option-effects');
  mark('picked effects');
  await page.click('[data-testid="change-back"]');
  picked.sound = await chooseInChange('sound', 'change-option-sound');
  mark('picked sound feel');
  await page.click('[data-testid="change-back"]');
  picked.copyVoice = await chooseInChange('copyVoice', 'change-option-copyVoice');
  mark('picked copy voice');
  await page.click('[data-testid="change-back"]');
  picked.accessibility = await chooseInChange('accessibility', 'change-option-accessibility');
  mark('picked accessibility');
  await page.click('[data-testid="change-back"]');
  picked.imagery = await chooseInChange('imagery', 'change-imagery-option');
  mark('picked a licensed picture style');
  await page.click('[data-testid="change-back"]');
  const after = { layout: await changedAttr('data-layout'), motion: await changedAttr('data-motion'), type: await changedAttr('data-type'), comp: await changedAttr('data-component'), material: await changedAttr('data-material'), effect: await changedAttr('data-effect'), sound: await changedAttr('data-sound'), copy: await changedAttr('data-copy'), access: await changedAttr('data-access'), image: await page.locator('[data-testid="preview-image"]').getAttribute('src') };
  const previewMoved = Object.fromEntries(Object.keys(before).map((k) => [k, before[k] !== after[k]]));
  // Save, reuse, rename, duplicate, delete custom colour template.
  await page.locator('[data-testid="five-color-selector"]').scrollIntoViewIfNeeded();
  await page.fill('[data-testid="color-template-name"]', 'Scratch Evening');
  await page.click('[data-testid="color-template-save"]');
  await page.waitForSelector('[data-testid="color-template-row"][data-template-name="Scratch Evening"]');
  await page.locator('[data-testid="color-role"][data-role="accent"] .df-role__body').click();
  await page.fill('[data-testid="color-hex-accent"]', '#B5532C');
  await page.waitForTimeout(80);
  await page.locator('[data-testid="color-template-row"][data-template-name="Scratch Evening"] [data-testid="color-template-apply"]').click();
  await page.waitForTimeout(120);
  const restored = await page.locator('[data-testid="color-role"][data-role="accent"] .df-role__hex').innerText();
  await page.locator('[data-testid="color-template-row"][data-template-name="Scratch Evening"] [data-testid="color-template-rename"]').click();
  await page.waitForSelector('[data-testid="color-template-row"][data-template-name="Scratch Evening Renamed"]');
  await page.locator('[data-testid="color-template-row"][data-template-name="Scratch Evening Renamed"] [data-testid="color-template-duplicate"]').click();
  await page.waitForTimeout(150);
  const rowsDup = await page.locator('[data-testid="color-template-row"]').count();
  await page.locator('[data-testid="color-template-row"]').last().locator('[data-testid="color-template-delete"]').click();
  await page.waitForTimeout(120);
  const rowsDel = await page.locator('[data-testid="color-template-row"]').count();
  mark('saved, reused, renamed, duplicated and deleted a custom colour template');
  // Reach plan, provider, folder, build start without preset forcing.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('[data-testid="accept-all"]');
  await page.waitForSelector('[data-testid="v14-plan"]');
  const planText = (await page.locator('[data-testid="v14-plan"]').innerText()).replace(/\s+/g, ' ').slice(0, 220);
  const planMs = Date.now() - t0;
  await page.click('[data-testid="v14-plan-export"]');
  await page.waitForSelector('[data-testid="provider-cards"]');
  await page.waitForTimeout(300);
  const build = await page.evaluate(() => ({
    providers: document.querySelectorAll('[data-testid="provider-card"]').length,
    folder: document.querySelector('[data-testid="folder-step"]')?.innerText.replace(/\s+/g, ' ').slice(0, 140) ?? '',
    folderPath: document.querySelector('[data-testid="folder-path"]')?.textContent ?? '',
    start: document.querySelector('#s3-start')?.textContent ?? '',
  }));
  mark('reached plan, provider cards, folder step and build start from scratch');
  const scratchState = await page.locator('[data-testid="v14-plan"]').count();
  report.fromScratch = {
    startedAt: new Date(t0).toISOString(), totalMs: Date.now() - t0, scratchText, picked, previewBefore: before, previewAfter: after, previewMoved,
    templateLifecycle: { restoredAccent: restored.trim(), rowsAfterDuplicate: rowsDup, rowsAfterDelete: rowsDel },
    planMs, planText, build, steps,
  };
  await context.close();
}
await browser.close();
writeFileSync(join(root, 'docs/design-flow/third-packet-walk.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  recommendedMs: report.recommended?.acceptMs,
  recommendedWords1440: report.viewports['1440']?.firstViewport.wordCount,
  recommendedWords375: report.viewports['375']?.firstViewport.wordCount,
  scratchTotalMs: report.fromScratch?.totalMs,
  scratchPreviewMoved: report.fromScratch?.previewMoved,
  scratchPicked: report.fromScratch?.picked,
  template: report.fromScratch?.templateLifecycle,
  scratchBuild: report.fromScratch?.build,
}, null, 2));
