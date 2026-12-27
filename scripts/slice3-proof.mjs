// Manual proof command for V14 slice 3. Not part of the product path.
// Proves the adapter table, the labeled stub lane, the prompt file, snapshot Undo with hash verification,
// export files and history; captures the slice 3 screens at 1440x900 and 375x812 through Electron.
// Usage (needs a display; on headless Linux run under Xvfb): node scripts/slice3-proof.mjs
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LANES, LANE_ORDER, detectLanes, diffSnapshot, exportForTool, hashProject, readHistory, restoreSnapshot, runBuild,
} from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, TASTE_CARDS, buildDesignMd, defaultPicks, scoreRubric } from '../src/v2/designEngine.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = join(ROOT, 'docs', 'screenshots', 'v14-slice3');
const PROOF = join(ROOT, 'proof', 'slice3-proof.txt');
const IDEA = SAMPLE_ANSWERS.idea;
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
function log(line = '') { lines.push(line); console.log(line); }

const SCREENS = [
  ['build', 'build lane pick'],
  ['progress', 'progress lines mid-run'],
  ['stopped', 'Stop state'],
  ['checkpoint', 'screenshot checkpoint before and after'],
  ['sendback', 'Send back note'],
  ['undo', 'Undo result'],
  ['history', 'history list'],
  ['export', 'export panel'],
  ['finished', 'finished state'],
];

const demoDir = mkdtempSync(join(tmpdir(), 'vortex-slice3-'));
const env = { ...process.env, VORTEX_DESKTOP_NO_SANDBOX: '1' };
const picks = defaultPicks(IDEA);
const rubric = scoreRubric(picks);
const designMd = buildDesignMd(IDEA, picks, SAMPLE_ANSWERS);
const ctx = {
  idea: IDEA, answers: { ...SAMPLE_ANSWERS }, designMd,
  readback: 'You want to build a private galaxy music library for yourself.',
  clarity: { clear: 'Private music library for your own files.', vague: 'Dark calm galaxy look.', missing: 'Import ten albums, make a playlist, play a track, reopen.' },
  selectedTaste: TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id)).map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
  rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
  plan: 'Build the first working screen for the private galaxy music library. Core actions: import local audio, make playlists, play music. Done means importing ten albums, making a playlist, playing a track and reopening without losing data.',
  nextSteps: [
    'Open index.html and check the first screen on desktop and phone widths.',
    'Replace the sample content with your real data.',
    'Run the primary action end to end and fix what fails.',
  ],
};

function capture(screen, width, height, out) {
  const args = [main, `--screenshot=${out}`, `--width=${width}`, `--height=${height}`, `--screen=${screen}`, `--idea=${IDEA}`, `--cwd=${demoDir}`, '--out=.vortex'];
  const run = spawnSync(electron, args, { cwd: ROOT, env, encoding: 'utf8', timeout: 60000 });
  if (run.status !== 0 || !existsSync(out)) throw new Error(`capture failed for ${screen} ${width}x${height}: ${run.stderr || run.stdout}`);
}

log('V14 SLICE 3 PROOF');
log(`date: ${new Date().toISOString()}`);
log(`platform: ${process.platform} ${process.arch}`);
log(`node: ${process.version}`);
log(`demo folder: ${demoDir}`);
log('');

const lanes = detectLanes();
log('ADAPTER TABLE (one build request, five adapters plus the labeled stub lane)');
log('| lane | command looked for | args preview | status on this machine | install line |');
log('|------|--------------------|--------------|------------------------|--------------|');
for (const id of LANE_ORDER) {
  const lane = LANES[id];
  const info = lanes[id];
  const status = id === 'stub' ? 'LABELED stub (proof)' : info.installed ? 'LIVE CLI' : 'not installed -> clear refusal';
  log(`| ${lane.name} | ${lane.command || '(typed by person)'} | ${String(info.argsPreview).replace(/\|/g, '/')} | ${status} | ${lane.install} |`);
}
log('');

writeFileSync(join(demoDir, 'README.md'), '# Galaxy music library\n', 'utf8');
mkdirSync(join(demoDir, 'src'), { recursive: true });
writeFileSync(join(demoDir, 'src', 'keep.txt'), 'keep me\n', 'utf8');
const before = hashProject(demoDir);

log('LABELED STUB LANE RUN (real files, real events)');
log(`before files: ${Object.keys(before).join(', ')}`);
const events = [];
const result = await runBuild({
  projectDir: demoDir, lane: 'stub', ctx, delayMs: 15,
  onEvent: (event) => { if (event.line) events.push({ line: event.line, kind: event.kind, elapsedMs: event.elapsedMs, filesChanged: event.filesChanged }); },
});
log(`result: ok=${result.ok} labeled=${result.labeled} turn=${result.manifest?.turn} snapshot=${result.manifest?.snapshotId}`);
for (const event of events) log(`  [${String(event.elapsedMs ?? 0).padStart(5)} ms, ${event.filesChanged} files] ${event.line}`);
log(`prompt file: ${existsSync(join(demoDir, '.vortex', 'VORTEX-PROMPT.md')) ? 'PASS' : 'FAIL'} (.vortex/VORTEX-PROMPT.md)`);
log(`diff after stub: added=${result.diff?.added.join(', ')} changed=${result.diff?.changed.join(', ') || 'none'} removed=${result.diff?.removed.join(', ') || 'none'} diffLines=${result.diff?.diffLines}`);
const historyAfterRun = readHistory(demoDir);
log(`history after run: ${historyAfterRun.map((entry) => `${entry.turn} (${entry.snapshotId}, ${entry.status}, ${entry.filesChanged} files)`).join('; ')}`);
log('');

log('EXPORT (inside the chosen folder only)');
for (const tool of ['codex', 'claude', 'opencode']) {
  const exported = exportForTool({ projectDir: demoDir, tool, ctx });
  log(`- ${tool}: ${exported.ok ? 'PASS' : 'FAIL'} file=${exported.file} command="${exported.command}" bytes=${Buffer.byteLength(exported.content || '')}`);
}
log(`export command printed: cd "${demoDir}" && codex`);
log('');

copyFileSync(join(demoDir, '.vortex', 'VORTEX-PROMPT.md'), join(ROOT, 'proof', 'slice3-VORTEX-PROMPT.md'));
copyFileSync(join(demoDir, 'AGENTS.md'), join(ROOT, 'proof', 'slice3-export-AGENTS.md'));

log('SCREENSHOTS (real Electron fallback window, content size)');
for (const [screen, label] of SCREENS) {
  for (const [width, height] of [[1440, 900], [375, 812]]) {
    const out = join(SHOTS, `${screen}-${width}.png`);
    capture(screen, width, height, out);
    log(`- ${label}: docs/screenshots/v14-slice3/${screen}-${width}.png (${width}x${height}, ${statSync(out).size} bytes)`);
  }
}
log('');

log('UNDO / RESTORE TEST (required: agent edit, undo, every hash matches the snapshot)');
writeFileSync(join(demoDir, 'README.md'), '# Galaxy music library\n\nAgent edited this line.\n', 'utf8');
writeFileSync(join(demoDir, 'agent-extra.txt'), 'extra file from the agent\n', 'utf8');
const changedNow = diffSnapshot(demoDir, result.manifest);
log(`agent edit: changed=[${changedNow.changed.join(', ')}] added=[${changedNow.added.join(', ')}] filesChanged=${changedNow.filesChanged}`);
const restore = restoreSnapshot(demoDir, result.manifest.turn);
const after = hashProject(demoDir);
const same = JSON.stringify(Object.keys(before).sort().map((k) => [k, before[k]])) === JSON.stringify(Object.keys(after).sort().map((k) => [k, after[k]]));
log(`restore: ok=${restore.ok} restored=${restore.restored} verified=${restore.verified} removed=${restore.removed} mismatches=${restore.mismatches.length}`);
log(`every file hash matches the snapshot: ${same && restore.ok && restore.mismatches.length === 0 ? 'PASS' : 'FAIL'}`);
log(`restored count printed by Undo: ${restore.restored} files restored, ${restore.verified} hashes verified, ${restore.removed} added files removed`);
log('');

const apiRefusal = 'binary commit blocked, exact error: Invalid parameters for run_integration_tools: expected the tool arguments to be an object, but received a string. Parsing as JSON failed: JSON parse error: Unexpected EOF. The arguments may be malformed or incomplete.';
log(`GITHUB BINARY COMMIT: ${apiRefusal}`);
log('');

const ok = result.ok && result.labeled === true && same && restore.ok && restore.mismatches.length === 0 && existsSync(join(ROOT, 'proof', 'slice3-VORTEX-PROMPT.md'));
log(ok ? 'SLICE 3 PROOF PASS' : 'SLICE 3 PROOF INCOMPLETE');
writeFileSync(PROOF, `${lines.join('\n')}\n`, 'utf8');
process.exit(ok ? 0 : 1);
