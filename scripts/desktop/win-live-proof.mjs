// Desktop live proof driver for Jatin's Windows machine (run through scripts/desktop/WINDOWS-LIVE-PROOF.ps1).
// Opens the real Electron window, walks Home -> build start with a real provider, then runs one edit and one Undo
// in the Iteration screen. Screenshots each step at 1440x900 and 375x812 and writes RESULT.md.
// Nothing here invents a live result: a provider row passes only when the real provider reports real events.
import { _electron as electron } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const OUT = join(ROOT, 'docs', 'live-verdict', `windows-live-proof-${stamp}`);
const SHOTS = join(OUT, 'screenshots');
mkdirSync(SHOTS, { recursive: true });

const rows = [];
const record = (row, status, detail) => {
  rows.push({ row, status, detail });
  console.log(`[${status}] ${row} - ${detail}`);
};
const IDEA = 'a private galaxy music library for calm evenings';
const SIZES = [['1440x900', 1440, 900], ['375x812', 375, 812]];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const app = await electron.launch({
  args: [
    ...(process.env.VORTEX_DESKTOP_HEADLESS === '1' ? ['--ozone-platform=headless'] : []),
    join(ROOT, 'desktop', 'electron', 'main.cjs'), `--idea=${IDEA}`, '--screen=home',
  ],
  cwd: ROOT,
  env: { ...process.env },
});
const page = await app.firstWindow();
page.on('pageerror', (err) => record('W-LIVE-ERROR', 'FAIL', `page error: ${String(err).slice(0, 200)}`));

async function resize(width, height) {
  await app.evaluate(({ BrowserWindow }, size) => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return;
    win.setResizable(true);
    win.setContentSize(size.width, size.height);
  }, { width, height });
  await sleep(450);
}
async function shootBoth(name) {
  const files = [];
  for (const [label, w, h] of SIZES) {
    await resize(w, h);
    const file = join(SHOTS, `${name}-${label}.png`);
    await page.screenshot({ path: file });
    files.push(file);
  }
  await resize(1440, 900);
  return files;
}

try {
  // 1. Home
  await page.waitForSelector('[data-testid="v14-home"]', { timeout: 30000 });
  await resize(1440, 900);
  await shootBoth('01-home');
  const home = await page.evaluate(() => ({
    line: document.querySelector('[data-testid="v14-home-empty-line"]')?.textContent?.trim() ?? '',
    primary: document.querySelectorAll('.v14-home__hero .s0-btn--primary').length,
  }));
  record('W-01 Home one line and one focal action', home.line.startsWith('No projects yet.') && home.primary === 1 ? 'PASS' : 'FAIL', JSON.stringify(home));

  // 2. Idea and Accept-all answers
  await page.click('[data-testid="v14-home-start"]');
  await page.waitForSelector('#v2-idea');
  await shootBoth('02-idea');
  await page.fill('#v2-idea', IDEA);
  await page.click('#s2-start');
  await page.waitForSelector('[data-testid="v14-question"], [data-testid="signal-readback"]');
  let qCount = 0;
  for (let i = 0; i < 14; i += 1) {
    if (await page.locator('[data-testid="signal-readback"]').count()) break;
    if (!(await page.locator('[data-testid="v14-question"]').count())) break;
    const meta = await page.evaluate(() => {
      const q = document.querySelector('[data-testid="v14-question"]');
      return { id: q.getAttribute('data-question-id'), index: Number(q.getAttribute('data-question-index')) };
    });
    if (qCount === 0) await shootBoth('03-question-first');
    if (meta.id === 'skill') {
      await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'Beginner' }).first().click();
    } else if (meta.index === 7) {
      await page.locator('[data-testid="v14-question"] .s0-choice', { hasText: 'one day' }).first().click();
    } else if (meta.id === 'name') {
      const opts = page.locator('[data-testid="v14-question-name"] .s0-choice');
      if (await opts.count()) await opts.first().click();
      else await page.fill('#s2-answer-name', 'Galaxy Library');
    } else if (meta.index !== 9) {
      const now = await page.evaluate(() => { const el = document.querySelector('#s2-answer'); return el && 'value' in el ? el.value.trim() : ''; });
      if (!now) await page.fill('#s2-answer', 'Calm and simple, one clear job, works well on a phone.');
    }
    qCount += 1;
    await page.click('[data-testid="v14-question-next"]');
    await page.waitForTimeout(150);
  }
  await page.waitForSelector('[data-testid="signal-readback"]');
  await shootBoth('04-readback');
  record('W-02 Accept-all answers reach readback', qCount >= 1 ? 'PASS' : 'FAIL', `${qCount} questions answered, readback shown`);
  await page.click('#s2-readback-next');
  await page.waitForSelector('[data-testid="direction-studio"], [data-testid="v14-plan"]');
  if (await page.locator('[data-testid="direction-studio"]').count()) {
    await shootBoth('05-look');
    await page.click('[data-testid="accept-all"]');
  }
  await page.waitForSelector('[data-testid="v14-plan"]');
  await shootBoth('06-plan');
  const planText = await page.locator('[data-testid="v14-plan"]').innerText();
  record('W-03 Plan has no score theater for a beginner', /Excellent|\/50|gates passed|Checked delta/.test(planText) ? 'FAIL' : 'PASS', 'no Excellent, no /50, no gate counts, no character counts');

  // 3. Build start with a real provider
  await page.click('[data-testid="v14-plan-export"]');
  await page.waitForSelector('[data-testid="provider-cards"]');
  await shootBoth('07-build-providers');
  const providers = await page.evaluate(() => [...document.querySelectorAll('[data-testid="provider-card"]')].map((card) => ({
    id: card.getAttribute('data-provider'),
    installed: card.getAttribute('data-installed'),
    signin: card.getAttribute('data-signin-state'),
    chosen: card.querySelector('[data-testid="provider-choose"]')?.getAttribute('aria-pressed') === 'true',
  })));
  console.log('providers:', JSON.stringify(providers));
  const isReady = (p) => p && p.id !== 'stub' && p.installed === 'true' && (p.signin === 'checked' || p.signin === 'needs-check');
  const chosenNow = providers.find((p) => p.chosen);
  const provider = isReady(chosenNow) ? chosenNow : providers.find(isReady);
  if (provider && !provider.chosen) {
    await page.locator(`[data-testid="provider-card"][data-provider="${provider.id}"] [data-testid="provider-choose"]`).click();
    await sleep(200);
  }
  record('W-04 Real provider installed and chosen', provider ? 'PASS' : 'NOT RUN', provider ? `provider=${provider.id} installed=${provider.installed} signin=${provider.signin}${provider.chosen ? '' : ' (chosen by this script)'}` : `no real provider installed on this machine; install one of OpenCode, Claude Code, Codex or Freebuff and sign in, then rerun. cards=${JSON.stringify(providers)}`);

  if (!provider) {
    record('W-05 Start real provider build', 'NOT RUN', 'no real provider available; install or sign in to OpenCode, Claude Code, Codex or Freebuff, then rerun');
    record('W-06 Live edit and Undo', 'NOT RUN', 'needs a finished live build from W-05');
  } else {
    // Folder: use an existing chosen folder, or create one with the in-app control (no native dialog automation).
    const folderReady = await page.evaluate(() => !/No folder chosen/.test(document.querySelector('[data-testid="folder-path"]')?.textContent ?? ''));
    if (!folderReady) {
      await page.fill('[data-testid="new-folder-name"]', 'vortex-live-proof');
      await page.click('[data-testid="folder-create"]');
      await sleep(800);
    }
    const disabled = await page.locator('[data-testid="build-disabled-reason"]').textContent().catch(() => null);
    const canStart = await page.locator('#s3-start').isEnabled();
    await shootBoth('08-build-ready');
    if (!canStart) {
      record('W-05 Start real provider build', 'FAIL', `Start build is disabled: ${disabled ?? 'unknown reason'}`);
      record('W-06 Live edit and Undo', 'NOT RUN', 'build did not start');
    } else {
      await page.click('#s3-start');
      await sleep(1500);
      await shootBoth('09-build-running');
      let liveEvents = 0;
      let finished = false;
      for (let i = 0; i < 120; i += 1) {
        const snap = await page.evaluate(() => ({
          events: document.querySelectorAll('[data-testid="build-graph-node"]').length,
          nodes: document.querySelectorAll('.s0-steps li').length,
          body: document.body.innerText,
        }));
        liveEvents = Math.max(liveEvents, snap.events, snap.nodes);
        if (/finished|Done|Complete|All steps/i.test(snap.body) && liveEvents > 0) { finished = true; break; }
        const stop = await page.locator('button', { hasText: /Stop build|Stop$/ }).count();
        if (!stop && liveEvents > 0) { finished = true; break; }
        await page.waitForTimeout(1000);
      }
      await shootBoth('10-build-result');
      record('W-05 Start real provider build', liveEvents > 0 ? 'PASS' : 'FAIL', `provider=${provider.id}; real build events seen=${liveEvents}; finished=${finished}`);
      // 4. One edit and one Undo in the Iteration screen.
      await page.locator('nav[aria-label="Vortex steps"] button', { hasText: 'Plan' }).click().catch(() => undefined);
      await page.waitForSelector('[data-testid="v14-plan-open-iteration"], [data-testid="v14-iteration"]', { timeout: 15000 }).catch(() => undefined);
      if (await page.locator('[data-testid="v14-plan-open-iteration"]').count()) await page.click('[data-testid="v14-plan-open-iteration"]');
      await page.waitForSelector('[data-testid="v14-iteration"]', { timeout: 15000 });
      await shootBoth('11-iteration-before');
      const beforeMarkers = await page.locator('[data-testid="v14-iteration-marker"]').count();
      await page.locator('[data-testid="v14-iteration-chip"]', { hasText: 'Add search box' }).first().click().catch(() => undefined);
      const ask = page.locator('[data-testid="v14-iteration-ask"]');
      if (await ask.count()) await ask.fill('Make the search box easier to find.');
      await sleep(300);
      await shootBoth('12-iteration-after-edit');
      const afterMarkers = await page.locator('[data-testid="v14-iteration-marker"]').count();
      await page.click('[data-testid="v14-iteration-keep"]');
      await sleep(300);
      const historyAfterKeep = await page.locator('[data-testid="v14-iteration-history"] li').count();
      await shootBoth('13-iteration-kept');
      await page.click('[data-testid="v14-iteration-undo"]');
      await sleep(300);
      await shootBoth('14-iteration-undone');
      const iterText = await page.locator('[data-testid="v14-iteration"]').innerText();
      record('W-06 One edit and one Undo (Iteration screen, local preview)', afterMarkers > beforeMarkers && historyAfterKeep >= 2 && /Undo restored|previous iteration/i.test(iterText) ? 'PASS' : 'FAIL', `markers ${beforeMarkers}->${afterMarkers}, history rows after Keep=${historyAfterKeep}, Undo note seen=${/Undo restored|previous iteration/i.test(iterText)}; live provider edit/undo is not proven by this row unless the provider build finished above`);
      record('W-07 Live provider edit and live provider undo', 'NOT PROVEN', 'the Iteration edit and Undo run on the local preview; a live provider edit turn and live revert need the separate live edit path on a finished build');
    }
  }
} catch (error) {
  record('W-ERROR', 'FAIL', String(error?.stack || error).slice(0, 600));
  try { await shootBoth('99-error'); } catch { /* window already closed */ }
} finally {
  await app.close().catch(() => undefined);
}

const passed = rows.filter((r) => r.status === 'PASS').length;
const failed = rows.filter((r) => r.status === 'FAIL').length;
const notRun = rows.filter((r) => r.status === 'NOT RUN' || r.status === 'NOT PROVEN').length;
const verdict = failed > 0 ? 'FAIL' : (notRun > 0 ? 'PARTIAL' : 'PASS');
const md = [
  '# Vortex Windows live proof - RESULT',
  '',
  `Run: ${new Date().toISOString()}`,
  `Verdict: ${verdict}`,
  `Rows: ${rows.length}; PASS ${passed}; FAIL ${failed}; NOT RUN or NOT PROVEN ${notRun}`,
  '',
  '| Row | Status | Evidence |',
  '| --- | --- | --- |',
  ...rows.map((r) => `| ${r.row} | ${r.status} | ${r.detail.replace(/\|/g, '/')} |`),
  '',
  '## Screenshots (each step at 1440x900 and 375x812)',
  '',
  'See the screenshots folder next to this file. Each captured step exists as <step>-1440x900.png and <step>-375x812.png.',
  '',
  '## What each verdict means',
  '',
  '- PASS: the step ran in the real desktop window and the check was seen.',
  '- NOT RUN: a required input was missing on this machine (for example no real provider installed or signed in).',
  '- NOT PROVEN: the step is not covered by this script (live provider edit turn and live revert are labelled local preview only).',
  '- FAIL: the step ran and the check did not hold; the evidence column names what was seen.',
].join('\n');
writeFileSync(join(OUT, 'RESULT.md'), md);
writeFileSync(join(ROOT, 'docs', 'live-verdict', 'WINDOWS-LIVE-RESULT-LATEST.md'), md);
console.log(`RESULT: ${verdict} -> ${join(OUT, 'RESULT.md')}`);
process.exitCode = verdict === 'PASS' ? 0 : (failed > 0 ? 1 : 2);
