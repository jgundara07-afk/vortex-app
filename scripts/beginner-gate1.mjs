// Synthetic beginner gate 1: Home -> idea -> Accept-all answers -> readback -> look -> plan -> build start -> iteration -> library previews.
// Captures every screen at 1440x900 and 375x812. Local preview only (no provider login, no live build).
// Usage: node scripts/beginner-gate1.mjs http://127.0.0.1:5173
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] || 'http://127.0.0.1:5173';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'docs/live-verdict/gate1');
mkdirSync(out, { recursive: true });
const IDEA = 'a private galaxy music library for calm evenings';
const rows = [];
const record = (row, ok, detail) => { rows.push({ row, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${row} ${detail}`); };

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
for (const [size, viewport] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(String(err)));
  const shots = [];
  const shot = async (name) => {
    const file = `gate1-${size}-${name}.png`;
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(out, file), fullPage: true });
    shots.push(file);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) record(`G1-LAYOUT-${size}`, false, `${name}: horizontal overflow ${overflow}px`);
  };

  // 1. Home
  await page.goto(`${base}/?screen=home&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="v14-home"]');
  await shot('home');
  const home = await page.evaluate(() => {
    const main = document.querySelector('[data-testid="v14-home"]');
    const text = main.innerText;
    const heroPrimary = main.querySelectorAll('.v14-home__hero .s0-btn--primary').length;
    return {
      emptyLine: document.querySelector('[data-testid="v14-home-empty-line"]')?.textContent?.trim() ?? '',
      heroPrimary,
      hasOldHistory: /Past compiled projects|Read from this computer|No compiled projects/.test(text),
      diskOpen: document.querySelector('[data-testid="disk-history"]')?.hasAttribute('open') ?? null,
    };
  });
  record('G1-01', home.emptyLine === 'No projects yet. Start a new build and it will show up here.' && home.heroPrimary === 1 && !home.hasOldHistory && home.diskOpen === false, `home one line, one focal action ${JSON.stringify(home)}`);

  // 2. Idea
  await page.click('[data-testid="v14-home-start"]');
  await page.waitForSelector('#v2-idea');
  await shot('idea');
  record('G1-02', (await page.locator('.s0-idea-actions .s0-btn--primary').count()) === 1, 'home start opens idea entry with one Start action');

  // 3. Questions (Accept-all: keep prefilled answers, fill only what is empty, accept suggested choices)
  await page.fill('#v2-idea', IDEA);
  await page.click('#s2-start');
  await page.waitForSelector('[data-testid="v14-question"], [data-testid="signal-readback"]');
  let qCount = 0; let filled = 0;
  for (let i = 0; i < 14; i += 1) {
    if (await page.locator('[data-testid="signal-readback"]').count()) break;
    if (!(await page.locator('[data-testid="v14-question"]').count())) break;
    const meta = await page.evaluate(() => {
      const q = document.querySelector('[data-testid="v14-question"]');
      return { id: q.getAttribute('data-question-id'), index: Number(q.getAttribute('data-question-index')) };
    });
    if (qCount === 0) await shot('question-first');
    if (meta.id === 'skill') {
      await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'Beginner' }).first().click();
      await shot('question-skill');
    } else if (meta.index === 7) {
      await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'one day' }).first().click();
    } else if (meta.id === 'name') {
      const opts = page.locator('[data-testid="v14-question-name"] .s0-choice');
      if (await opts.count()) await opts.first().click();
      else await page.fill('#s2-answer-name', 'Galaxy Library');
    } else if (meta.index === 9) {
      // Accept-all: specifics stay blank.
    } else {
      const filledNow = await page.evaluate(() => {
        const el = document.querySelector('#s2-answer');
        return el && 'value' in el ? el.value.trim() : '';
      });
      if (!filledNow) {
        await page.fill('#s2-answer', 'Calm and simple, one clear job, works well on a phone.');
        filled += 1;
      }
    }
    qCount += 1;
    await page.click('[data-testid="v14-question-next"]');
    await page.waitForTimeout(120);
  }
  record('G1-03', qCount >= 1 && qCount <= 10, `accept-all answered ${qCount} visible questions (${filled} typed for empty, rest prefilled/accepted)`);

  // 4. Readback
  await page.waitForSelector('[data-testid="signal-readback"]');
  await shot('readback');
  const readback = await page.evaluate(() => ({
    name: document.querySelector('[data-testid="readback-name"]')?.textContent?.trim() ?? '',
    hasIdea: document.querySelector('[data-testid="signal-readback"]')?.innerText.toLowerCase().includes('galaxy') ?? false,
  }));
  record('G1-04', readback.name.length > 0 && readback.hasIdea, `readback name "${readback.name}"`);
  await page.click('#s2-readback-next');
  await page.waitForSelector('[data-testid="direction-studio"], [data-testid="v14-plan"]');

  // 5. Look
  let reachedPlanFromLook = false;
  if (await page.locator('[data-testid="direction-studio"]').count()) {
    await shot('look');
    record('G1-05', (await page.locator('[data-testid="direction-preview"]').count()) === 3, 'look shows three direction previews');
    await page.click('[data-testid="accept-all"]');
    await page.waitForSelector('[data-testid="v14-plan"]');
    reachedPlanFromLook = true;
  }
  record('G1-06', reachedPlanFromLook, 'look accept-all leads to plan');

  // 6. Plan (beginner view)
  await page.waitForSelector('[data-testid="v14-plan"]');
  await shot('plan');
  const plan = await page.evaluate(() => {
    const rootEl = document.querySelector('[data-testid="v14-plan"]');
    const text = rootEl.innerText;
    const tools = rootEl.querySelector('[data-testid="v14-plan-tools"]');
    const firstInTools = tools ? tools.querySelector('textarea, button, input')?.getAttribute('data-testid') : null;
    const proTweaksOpen = rootEl.querySelector('[data-testid="v14-plan-pro-tweaks"]')?.hasAttribute('open') ?? null;
    return {
      text,
      firstInTools,
      hasScore: /Excellent|Needs work|\/50|gates passed|Checked delta|characters;/.test(text),
      hasProScore: !!rootEl.querySelector('[data-testid="plan-pro-score"]'),
      hasProNumbers: /gates passed/.test(text),
      proTweaksOpen,
      primaries: rootEl.querySelectorAll('.s0-btn--primary').length,
      exportVisible: !!rootEl.querySelector('[data-testid="v14-plan-export"]'),
    };
  });
  record('G1-07', !plan.hasScore && !plan.hasProScore && !plan.hasProNumbers && plan.firstInTools === 'v14-plan-stream-edit' && plan.exportVisible, `plan beginner view: no score theater, prompt stream first (first control ${plan.firstInTools})`);
  record('G1-08', plan.proTweaksOpen === false , `plan Pro tweaks collapsed (open=${plan.proTweaksOpen}), Pro numbers hidden for beginner=${!plan.hasProNumbers}`);

  // 7. Build start
  await page.click('[data-testid="v14-plan-export"]');
  await page.waitForSelector('[data-testid="provider-cards"]');
  await shot('build');
  const build = await page.evaluate(() => ({
    cards: document.querySelectorAll('[data-testid="provider-card"]').length,
    chosen: [...document.querySelectorAll('[data-testid="provider-choose"]')].filter((b) => b.getAttribute('aria-pressed') === 'true').length,
    startBtn: [...document.querySelectorAll('button')].some((b) => /Start build|Build now|Start the build/i.test(b.textContent ?? '')),
  }));
  record('G1-09', build.cards >= 2 && build.chosen === 1, `build start shows ${build.cards} provider cards with ${build.chosen} default choice (start button present: ${build.startBtn}); real provider run is not exercised here`);

  // 8. Iteration
  await page.goto(`${base}/?screen=iteration&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="v14-iteration"]');
  await shot('iteration');
  const iter = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="v14-iteration"]');
    const text = el.innerText;
    const before = document.querySelector('[data-testid="v14-iteration-before-mock"]');
    const after = document.querySelector('[data-testid="v14-iteration-after-mock"]');
    return {
      before: !!before, after: !!after,
      search: after?.getAttribute('data-search-box'),
      bigger: after?.getAttribute('data-bigger-heading'),
      purple: after?.getAttribute('data-purple'),
      markers: document.querySelectorAll('[data-testid="v14-iteration-marker"]').length,
      keep: !!el.querySelector('[data-testid="v14-iteration-keep"]'),
      sendBack: !!el.querySelector('[data-testid="v14-iteration-send-back"]'),
      undo: !!el.querySelector('[data-testid="v14-iteration-undo"]'),
      unproven: /not proven in this build/i.test(text),
      localOnly: /Local preview/i.test(text),
    };
  });
  record('G1-10', iter.before && iter.after && iter.search === 'true' && iter.bigger === 'true' && iter.purple === 'true' && iter.markers >= 3 && iter.keep && iter.sendBack && iter.undo, `iteration before/after with ${iter.markers} change markers, Keep/Send back/Undo present`);
  record('G1-11', iter.unproven && iter.localOnly, 'iteration labels local preview and says live provider edit and undo are not proven in this build');
  // Walk Keep / Send back / Undo on the local preview.
  await page.click('[data-testid="v14-iteration-keep"]');
  await page.waitForTimeout(150);
  const afterKeep = await page.locator('[data-testid="v14-iteration-history"] li').count();
  await page.click('[data-testid="v14-iteration-undo"]');
  await page.waitForTimeout(150);
  const iterNote = await page.locator('[data-testid="v14-iteration"]').innerText();
  record('G1-12', afterKeep >= 2 && /Undo restored|previous iteration/i.test(iterNote), `iteration Keep added a history row (rows=${afterKeep}), Undo restored the previous record in the local preview`);

  // 9. Library previews: every aesthetic and material card carries a real texture asset.
  await page.goto(`${base}/?screen=library&tab=aesthetics&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="design-library"]');
  await page.waitForTimeout(500);
  await shot('library-aesthetics');
  const collect = async (prefix, inner) => {
    const seen = new Map(); const bad = [];
    for (let guard = 0; guard < 12; guard += 1) {
      const pageRows = await page.evaluate(({ prefix, inner }) => {
        const out = [];
        for (const card of document.querySelectorAll(`[data-option-id^="${prefix}:"]`)) {
          const id = card.getAttribute('data-option-id');
          const el = card.querySelector(inner);
          if (!el) continue;
          const tex = el.getAttribute('data-texture');
          const bg = getComputedStyle(el, '::after').backgroundImage;
          out.push({ id, ok: !!tex && /textures\/[a-z-]+\.png/.test(bg), tex, bg });
        }
        return out;
      }, { prefix, inner });
      for (const row of pageRows) { seen.set(row.id, row); if (!row.ok) bad.push(row.id); }
      const nextBtn = page.locator('[data-testid="design-library"] .dl-pager button', { hasText: 'Next' });
      if (!(await nextBtn.count()) || (await nextBtn.isDisabled())) break;
      await nextBtn.click();
      await page.waitForTimeout(180);
    }
    return { cards: seen.size, withTex: [...seen.values()].filter((row) => row.ok).length, bad, rows: [...seen.values()] };
  };
  const ae = await collect('aesthetics', '.dl-ae');
  record('G1-13', ae.cards >= 50 && ae.withTex === ae.cards && ae.bad.length === 0, `aesthetics: ${ae.withTex}/${ae.cards} previews render a real texture background${ae.bad.length ? ` missing: ${ae.bad.join(', ')}` : ''}`);

  await page.goto(`${base}/?screen=library&tab=materials&idea=${encodeURIComponent(IDEA)}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="design-library"]');
  await page.waitForTimeout(500);
  await shot('library-materials');
  const mat = await collect('materials', '.dl-material');
  // Go back to page 1 for the named paper-grain and brushed-metal cards.
  while (!(await page.locator('.dl-pager button', { hasText: 'Previous' }).isDisabled())) {
    await page.locator('.dl-pager button', { hasText: 'Previous' }).click();
    await page.waitForTimeout(150);
  }
  const matNamed = await page.evaluate(() => {
    const paper = document.querySelector('[data-option-id="materials:paper-grain"] .dl-material');
    const metal = document.querySelector('[data-option-id="materials:brushed-metal"] .dl-material');
    return {
      paper: paper?.getAttribute('data-texture') ?? null,
      paperBg: paper ? getComputedStyle(paper, '::after').backgroundImage : '',
      metal: metal?.getAttribute('data-texture') ?? null,
    };
  });
  record('G1-14', mat.cards >= 40 && mat.withTex === mat.cards && mat.bad.length === 0, `materials: ${mat.withTex}/${mat.cards} previews render a real texture background${mat.bad.length ? ` missing: ${mat.bad.join(', ')}` : ''}`);
  record('G1-15', matNamed.paper === 'paper-grain' && /paper-grain\.png/.test(matNamed.paperBg) && matNamed.metal === 'brushed-metal', `paper grain preview shows ${matNamed.paper} (${matNamed.paperBg}); brushed metal shows ${matNamed.metal}`);

  record('G1-16', errors.length === 0, `console and page errors: ${errors.length ? errors.slice(0, 3).join(' | ') : 'none'}`);
  writeFileSync(join(root, `docs/live-verdict/gate1-${size}.json`), JSON.stringify({ size, shots, rows: rows.filter((r) => r.row.endsWith(`-${size}`) || (!r.row.endsWith('-1440') && !r.row.endsWith('-375'))) }, null, 2));
  await context.close();
}
await browser.close();
const failed = rows.filter((r) => !r.ok);
const bySize = { 1440: rows.slice(0, rows.findIndex((r, i) => i > 0 && r.row === 'G1-16') + 1), 375: rows.slice(rows.findIndex((r, i) => i > 0 && r.row === 'G1-16') + 1) };
writeFileSync(join(root, 'docs/live-verdict/gate1.md'), [
  '# Synthetic beginner gate 1 (local preview)',
  '',
  `Run: ${new Date().toISOString()}`,
  `Rows: ${rows.length}, passed: ${rows.length - failed.length}, failed: ${failed.length}`,
  '',
  '| Row | 1440x900 | 375x812 | Evidence |',
  '| --- | --- | --- | --- |',
  ...bySize[1440].map((row) => {
    const other = bySize[375].find((r) => r.row === row.row);
    return `| ${row.row} | ${row.ok ? 'PASS' : 'FAIL'} | ${other ? (other.ok ? 'PASS' : 'FAIL') : 'n/a'} | ${row.detail.replace(/\|/g, '/')}${other && other.detail !== row.detail ? ` / 375: ${other.detail.replace(/\|/g, '/')}` : ''} |`;
  }),
  '',
  'Screens: docs/live-verdict/gate1/gate1-{1440,375}-{home,idea,question-first,question-skill,readback,look,plan,build,iteration,library-aesthetics,library-materials}.png',
  '',
  'Not exercised here (needs Jatin\'s Windows machine): a real provider build start, a live provider edit turn, and live provider undo.',
].join('\n'));
console.log(`gate 1 rows: ${rows.length}, failed: ${failed.length}${failed.length ? ' -> ' + failed.map((r) => r.row).join(', ') : ''}`);
if (failed.length) process.exitCode = 1;
