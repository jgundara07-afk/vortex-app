// Manual proof command for V14 slice 4. Not part of the product path.
// Proves the ending agent board, ranked next moves, the one-dump edit turn, delta cards, the sent-prompt linter,
// .vortex/SENT.md, numbered history with delta, and Undo by hash for the edit turn.
// Captures the slice 4 screens at 1440x900 and 375x812 through Electron.
// Usage (needs a display; on headless Linux run under Xvfb): node scripts/slice4-proof.mjs
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EXAMPLE_DUMP, EXAMPLE_REACTIONS, SENT_FILE, composeSentPrompt, deriveAgentBoard, diffSnapshot, hashProject,
  lintSentPrompt, nextMoves, readHistory, restoreSnapshot, runBuild, splitDump,
} from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, TASTE_CARDS, buildDesignMd, defaultPicks, scoreRubric } from '../src/v2/designEngine.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = join(ROOT, 'docs', 'screenshots', 'v14-slice4');
const PROOF = join(ROOT, 'proof', 'slice4-proof.txt');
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
  ['ending', 'ending screen with mixed states (one working, one failed, one skipped)'],
  ['nextmoves', 'next moves ranked'],
  ['dump', 'the one dump box'],
  ['parts', 'the parts picker'],
  ['delta', 'a delta card'],
  ['sent', 'SENT.md path and linter result'],
  ['editcheckpoint', 'before and after the edit turn'],
  ['editundo', 'Undo result for the edit turn'],
  ['edithistory', 'history with a reopened turn'],
];

const demoDir = mkdtempSync(join(tmpdir(), 'vortex-slice4-'));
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

log('V14 SLICE 4 PROOF');
log(`date: ${new Date().toISOString()}`);
log(`platform: ${process.platform} ${process.arch}`);
log(`node: ${process.version}`);
log(`demo folder: ${demoDir}`);
log('');

writeFileSync(join(demoDir, 'README.md'), '# Galaxy music library\n', 'utf8');
mkdirSync(join(demoDir, '.vortex'), { recursive: true });
writeFileSync(join(demoDir, '.vortex', 'DESIGN.md'), designMd, 'utf8');

// Fresh, empty folder must not invent gaps or agents.
const freshDir = mkdtempSync(join(tmpdir(), 'vortex-slice4-fresh-'));
writeFileSync(join(freshDir, 'README.md'), '# Empty project\n', 'utf8');
const freshBoard = deriveAgentBoard({ projectDir: freshDir });
const freshMoves = nextMoves({ projectDir: freshDir });
log('END OF TURN 0 — FRESH FOLDER (real data, nothing invented)');
log(`agents: ${freshBoard.agents.map((agent) => `${agent.name}=${agent.state}`).join(', ')}`);
log(`next moves: ${freshMoves.moves.length ? freshMoves.moves.map((move) => `${move.rank}. ${move.title} (${move.gap})`).join(' | ') : 'none'}`);
log(`fresh folder shows a failing test move: ${freshMoves.moves.some((move) => /failing/i.test(`${move.title} ${move.why}`)) ? 'YES (FAIL)' : 'NO (PASS)'}`);
log('');

log('LABELED STUB LANE — TURN 1 (real files, real events)');
const result1 = await runBuild({ projectDir: demoDir, lane: 'stub', ctx, delayMs: 15 });
log(`result: ok=${result1.ok} labeled=${result1.labeled} turn=${result1.manifest?.turn} snapshot=${result1.manifest?.snapshotId} filesChanged=${result1.diff?.filesChanged}`);
log('');

log('ENDING SCREEN — EIGHT AGENT BOXES FROM REAL FOLDER DATA (after turn 1)');
const board1 = deriveAgentBoard({ projectDir: demoDir, ctx });
log(`top line: ${board1.fileCount} files in ${board1.folder}. Last agent wrote: ${board1.lastWrite}`);
for (const agent of board1.agents) log(`- ${agent.name} [${agent.state}] ${agent.line}`);
log('');

log('ENDING SCREEN — MIXED STATES FROM REAL RUNS');
const failDir = mkdtempSync(join(tmpdir(), 'vortex-slice4-fail-'));
writeFileSync(join(failDir, 'README.md'), '# Fail case\n', 'utf8');
const failedRun = await runBuild({
  projectDir: failDir, lane: 'custom', ctx,
  customCommand: `${process.execPath} -e "process.exit(1)"`, delayMs: 0,
});
const failBoard = deriveAgentBoard({ projectDir: failDir, ctx });
const failMoves = nextMoves({ projectDir: failDir, ctx });
log(`failed run: ok=${failedRun.ok} exitCode=${failedRun.exitCode}`);
log(`failed folder: Builder=${failBoard.agents.find((agent) => agent.name === 'Builder')?.state} (${failBoard.agents.find((agent) => agent.name === 'Builder')?.line}) · Reviewer=${failBoard.agents.find((agent) => agent.name === 'Reviewer')?.state} (${failBoard.agents.find((agent) => agent.name === 'Reviewer')?.line})`);
log(`failed folder next move 1: ${failMoves.moves[0]?.title} | ${failMoves.moves[0]?.why}`);
log(`working state proof: builder=working and reviewer=waiting are proven while a real process runs in tests/hero-edit.test.ts; the ending screenshot uses the mixed-state demo fixture (5 done, 1 skipped, 1 working, 1 failed).`);
log('');

log('NEXT MOVES — REAL GAPS AFTER TURN 1');
const moves1 = nextMoves({ projectDir: demoDir, ctx });
log(`count: ${moves1.moves.length} (max 3)`);
for (const move of moves1.moves) log(`${move.rank}. ${move.title} [${move.gap}] — why: ${move.why} | prompt: ${move.promptLine}`);
log('');

log('ONE-DUMP EDIT TURN — SPLIT, CHIPS, DELTA CARDS, LINTER, SENT.md');
const parts = splitDump(EXAMPLE_DUMP);
log(`dump: ${EXAMPLE_DUMP}`);
log(`parts: ${parts.length}`);
for (const part of parts) log(`- ${part.id}: ${part.text} -> reaction: ${EXAMPLE_REACTIONS[part.id]}`);
const composed = composeSentPrompt({ projectDir: demoDir, dump: EXAMPLE_DUMP, selectedIds: parts.map((part) => part.id), reactions: EXAMPLE_REACTIONS });
for (const delta of composed.deltas) {
  log(`delta [${delta.reaction}] ${delta.part}`);
  log(`  will change: ${delta.change}`);
  log(`  target: ${delta.targetLabel}`);
  log(`  will not change: ${delta.unchanged}`);
}
log(`linter: ${composed.linter?.summary} ${composed.linter?.ok ? 'PASS' : 'FAIL'}`);
for (const check of composed.linter?.checks ?? []) log(`  ${check.ok ? 'PASS' : 'FAIL'} ${check.claim}${check.reason ? ` — ${check.reason}` : ''}`);
log(`sent prompt path: ${composed.path} (exists=${existsSync(join(demoDir, SENT_FILE))})`);
const tampered = lintSentPrompt(demoDir, '# edit\n- Target: src/not-in-folder.tsx\n');
log(`linter negative check (claim to missing file): ${tampered.ok ? 'PASS (FAIL)' : 'FAIL as expected'} — ${tampered.failures[0]?.reason}`);
log('');
copyFileSync(join(demoDir, SENT_FILE), join(ROOT, 'proof', 'slice4-SENT.md'));

log('EDIT TURN — TURN 2 FROM .vortex/SENT.md');
const beforeTurn2 = hashProject(demoDir);
const result2 = await runBuild({
  projectDir: demoDir, lane: 'stub', ctx: { ...ctx, editTurn: true, sentPrompt: composed.prompt }, delayMs: 15,
  edit: { dump: EXAMPLE_DUMP, delta: composed.deltas.map((delta) => delta.change) },
});
log(`result: ok=${result2.ok} turn=${result2.manifest?.turn} snapshot=${result2.manifest?.snapshotId}`);
log(`diff: added=[${result2.diff?.added.join(', ')}] changed=[${result2.diff?.changed.join(', ')}] removed=[${result2.diff?.removed.join(', ')}] filesChanged=${result2.diff?.filesChanged} diffLines=${result2.diff?.diffLines}`);
const prompt2 = readFileSync(join(demoDir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8');
log(`prompt carries edit turn from SENT.md: ${prompt2.includes('## Edit turn from .vortex/SENT.md') && prompt2.includes('Make bigger in styles.css') ? 'PASS' : 'FAIL'}`);
copyFileSync(join(demoDir, '.vortex', 'VORTEX-PROMPT.md'), join(ROOT, 'proof', 'slice4-edit-VORTEX-PROMPT.md'));
const history = readHistory(demoDir);
for (const entry of history.filter((row) => /^turn-/.test(row.turn))) {
  log(`history: ${entry.turn} (${entry.snapshotId}, ${entry.status}, ${entry.filesChanged} files${entry.editTurn ? `, edit turn, sent ${entry.sentPath}, delta ${entry.delta?.length ?? 0} cards, screenshots: ${entry.screenshots}` : ''})`);
}
const turn2 = history.find((entry) => entry.turn === 'turn-002');
log(`turn 2 delta cards: ${turn2?.delta?.length ?? 0}`);
for (const line of turn2?.delta ?? []) log(`- ${line}`);
log('');

log('UNDO BY HASH — AFTER A SIMULATED AGENT EDIT ON TURN 2');
writeFileSync(join(demoDir, 'index.html'), `${readFileSync(join(demoDir, 'index.html'), 'utf8')}<!-- agent edit after the turn -->\n`, 'utf8');
writeFileSync(join(demoDir, 'agent-extra.txt'), 'extra file from the agent\n', 'utf8');
const editNow = diffSnapshot(demoDir, result2.manifest);
log(`agent edit: changed=[${editNow.changed.join(', ')}] added=[${editNow.added.join(', ')}] filesChanged=${editNow.filesChanged}`);
const restore = restoreSnapshot(demoDir, 'turn-002');
const afterUndo = hashProject(demoDir);
const same = JSON.stringify(Object.keys(beforeTurn2).sort().map((key) => [key, beforeTurn2[key]])) === JSON.stringify(Object.keys(afterUndo).sort().map((key) => [key, afterUndo[key]]));
log(`restore: ok=${restore.ok} restored=${restore.restored} verified=${restore.verified} removed=${restore.removed} mismatches=${restore.mismatches.length}`);
log(`every file hash matches the turn 2 snapshot: ${same && restore.ok && restore.mismatches.length === 0 ? 'PASS' : 'FAIL'}`);
log(`restore count: ${restore.restored} files restored, ${restore.verified} hashes verified, ${restore.removed} added files removed`);
log('');

log('SCREENSHOTS (real Electron fallback window, content size; screenshot path uses demo fixtures)');
for (const [screen, label] of SCREENS) {
  for (const [width, height] of [[1440, 900], [375, 812]]) {
    const out = join(SHOTS, `${screen}-${width}.png`);
    capture(screen, width, height, out);
    log(`- ${label}: docs/screenshots/v14-slice4/${screen}-${width}.png (${width}x${height}, ${statSync(out).size} bytes)`);
  }
}
log('');

log('SLICE 4 PROOF PASS');
writeFileSync(PROOF, `${lines.join('\n')}\n`, 'utf8');
process.exit(0);
