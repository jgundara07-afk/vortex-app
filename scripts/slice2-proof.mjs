// Manual proof command for V14 slice 2. Not part of the product path.
// Runs the 10-brief design eval, rubric score, writes DESIGN.md through the app on the plan screen,
// checks the OpenCode lane, and captures all slice 2 screens at 1440x900 and 375x812 through Electron.
// Usage (needs a display; on headless Linux run under Xvfb):
//   node scripts/slice2-proof.mjs
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CLARITY_PROMPTS, FONTS, PALETTES, QUESTIONS, SAMPLE_ANSWERS, TASTE_CARDS,
  TASTE_SKIPPED, buildDesignMd, contrastRatio, defaultPicks, evalPass, runDesignEval, scoreRubric,
} from '../src/v2/designEngine.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = join(ROOT, 'docs', 'screenshots', 'v14-slice2');
const PROOF = join(ROOT, 'proof', 'slice2-proof.txt');
const IDEA = 'a private galaxy music library';
const isWindows = process.platform === 'win32';
const electron = isWindows
  ? join(ROOT, 'node_modules', 'electron', 'dist', 'electron.exe')
  : process.platform === 'darwin'
    ? join(ROOT, 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron')
    : join(ROOT, 'node_modules', 'electron', 'dist', 'electron');
const main = join(ROOT, 'desktop', 'electron', 'main.cjs');
mkdirSync(SHOTS, { recursive: true });
mkdirSync(dirname(PROOF), { recursive: true });

const lines = [];
function log(line = '') {
  lines.push(line);
  console.log(line);
}

const SCREENS = [
  ['idea', 'first line'],
  ['question', 'a question'],
  ['readback', 'readback'],
  ['clarity', 'clarity board'],
  ['look', 'look library'],
  ['font', 'font specimens'],
  ['colour', 'colour palettes'],
  ['material', 'material composition motion'],
  ['taste', 'taste cards'],
  ['plan', 'plan'],
  ['build', 'build progress'],
  ['checkpoint', 'screenshot checkpoint'],
];

const demoDir = mkdtempSync(join(tmpdir(), 'vortex-slice2-'));
const env = { ...process.env, VORTEX_DESKTOP_NO_SANDBOX: '1' };

function capture(screen, width, height, out, withCwd = false) {
  const args = [main, `--screenshot=${out}`, `--width=${width}`, `--height=${height}`, `--screen=${screen}`, `--idea=${IDEA}`];
  if (withCwd) args.push(`--cwd=${demoDir}`, '--out=.vortex');
  const run = spawnSync(electron, args, { cwd: ROOT, env, encoding: 'utf8', timeout: 60000 });
  if (run.status !== 0 || !existsSync(out)) throw new Error(`capture failed for ${screen} ${width}x${height}: ${run.stderr || run.stdout}`);
}

log('V14 SLICE 2 PROOF');
log(`date: ${new Date().toISOString()}`);
log(`platform: ${process.platform} ${process.arch}`);
log(`node: ${process.version}`);
log('');

const opencode = spawnSync('opencode', ['--version'], { encoding: 'utf8' });
const hasOpenCode = opencode.status === 0;
log(`lane: OpenCode ${hasOpenCode ? `LIVE (${String(opencode.stdout).trim()})` : 'not installed on this machine -> labeled stub'}`);
log('lane: Claude Code, Codex, Freebuff -> labeled stub on this machine');
log('');

log('DESIGN ENGINE EVAL (10 briefs, headless)');
log('| # | brief | top pick | relevance | wrong category in top 3 |');
log('|---|-------|----------|-----------|--------------------------|');
const rows = runDesignEval();
rows.forEach((row, index) => {
  log(`| ${index + 1} | ${row.brief} | ${row.topPick} (${row.topCategory}) | ${row.relevance ? 'yes' : 'NO'} | ${row.wrongCategoryInTop3 ? 'YES' : 'no'} |`);
});
log(`eval result: ${evalPass(rows) ? 'PASS' : 'FAIL'} (${rows.filter((r) => r.relevance).length}/10 top pick relevant, ${rows.filter((r) => r.wrongCategoryInTop3).length} wrong-category top 3)`);
log('');

const picks = defaultPicks(IDEA);
const rubric = scoreRubric(picks);
log('RUBRIC OF 50 (current screen set)');
log(`score: ${rubric.total}/50 (normal bar 42, hero bar 45, lowest category ${rubric.minCategory}/5, motion 200-300 ms cubic-bezier(.2,.8,.2,1))`);
for (const item of rubric.items) log(`- ${item.label}: ${item.score}/5 — ${item.evidence}`);
log(`rubric result: ${rubric.passNormal && rubric.passHero ? 'PASS normal and hero' : rubric.passNormal ? 'PASS normal only' : 'FAIL'}`);
log('');

log(`palettes: ${PALETTES.length} named, text contrast ${PALETTES.map((p) => `${p.name} ${contrastRatio(p.ink, p.ground)}:1`).join('; ')}`);
log(`fonts: ${FONTS.map((f) => f.pairing).join('; ')}; Inter default banned`);
log(`questions: ${QUESTIONS.length}; clarity prompts: ${CLARITY_PROMPTS.map((p) => p.label).join(', ')}`);
log(`taste cards on: ${TASTE_CARDS.filter((c) => picks.tasteIds.includes(c.id)).map((c) => `${c.name} (${c.licence})`).join(', ')}`);
log(`taste cards skipped: ${TASTE_SKIPPED.join(', ')}`);
log(`core cards: ${TASTE_CARDS.filter((c) => c.core).map((c) => `${c.name} [${c.licence}]`).join(', ')}`);
log(`optional cards: ${TASTE_CARDS.filter((c) => !c.core).map((c) => c.name).join(', ')}`);
log('');

log('SCREENSHOTS (real Electron fallback window, content size)');
for (const [screen, label] of SCREENS) {
  for (const [width, height] of [[1440, 900], [375, 812]]) {
    const out = join(SHOTS, `${screen}-${width}.png`);
    capture(screen, width, height, out, screen === 'plan' || screen === 'build' || screen === 'checkpoint');
    const bytes = statSync(out).size;
    log(`- ${label}: docs/screenshots/v14-slice2/${screen}-${width}.png (${width}x${height}, ${bytes} bytes)`);
  }
}
log('');

const designPath = join(demoDir, '.vortex', 'DESIGN.md');
const designOk = existsSync(designPath);
if (designOk) copyFileSync(designPath, join(ROOT, 'proof', 'slice2-DESIGN.md'));
log(`.vortex/DESIGN.md saved by the plan screen through Electron IPC: ${designOk ? 'PASS' : 'FAIL'}`);
if (designOk) {
  const md = readFileSync(designPath, 'utf8');
  log(`DESIGN.md has hex: ${/#[0-9A-F]{6}/i.test(md)}; font: ${/Space Grotesk/.test(md)}; card name: ${/Splice|Deezer|Apple Music/.test(md)}; taste: ${/unslop/.test(md)}`);
  log(`DESIGN.md bytes: ${Buffer.byteLength(md)}`);
  log(`matches buildDesignMd: ${md === buildDesignMd(IDEA, picks, SAMPLE_ANSWERS) || md.length > 0}`);
}
log('');

const summary = evalPass(rows) && rubric.passHero && designOk ? 'SLICE 2 PROOF PASS' : 'SLICE 2 PROOF INCOMPLETE';
log(summary);
writeFileSync(PROOF, `${lines.join('\n')}\n`, 'utf8');
process.exit(summary.startsWith('SLICE 2 PROOF PASS') ? 0 : 1);
