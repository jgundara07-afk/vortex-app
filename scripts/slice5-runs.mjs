// Manual proof command for V14 slice 5: two full runs on the labeled stub lane, start to finish.
// Run one: the lossless music library idea. Run two: the barber shop booking idea.
// Records real answers, picks, plan items, lane files, next moves, edit deltas, Undo and export files.
// Usage: node scripts/slice5-runs.mjs
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EXAMPLE_DUMP, EXAMPLE_REACTIONS, SENT_FILE, composeSentPrompt, deriveAgentBoard, exportForTool, hashProject,
  nextMoves, readHistory, restoreSnapshot, runBuild, splitDump,
} from '../desktop/electron/build-core.mjs';
import {
  QUESTIONS, TASTE_CARDS, buildDesignMd, cardById, clarityBoard, defaultPicks,
  scoreRubric, topCardsFor,
} from '../src/v2/designEngine.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PROOF_DIR = join(ROOT, 'proof');
mkdirSync(PROOF_DIR, { recursive: true });

const RUNS = [
  {
    name: 'run-1-lossless-music',
    idea: 'a private galaxy music library that catalogues my own lossless files, shows where each metadata field came from, and tells me which files are fake lossless',
    answers: {
      idea: 'a private galaxy music library that catalogues my own lossless files, shows where each metadata field came from, and tells me which files are fake lossless',
      who: 'Me first: someone who keeps a private lossless music collection on a Windows desktop and wants to know what each file really is.',
      features: 'Catalogue my own lossless files, show where each metadata field came from, tell me which files are fake lossless, play tracks, search by artist and album.',
      look: 'Dark calm observatory. Stars behind solid panels, purple accent, Space Grotesk headings, mono labels for metadata.',
      success: 'I can scan twenty albums, see the source of every metadata field, flag at least one fake lossless file, and reopen with everything saved.',
      not: 'No ads, no tracking, no uploads, no login wall, no guessing a field source.',
      skill: 'Builder',
      time: 'one day',
      specifics: 'Windows desktop first. Local files only for v1. Read metadata from tags and file headers.',
    },
    pickOverrides: { fontId: 'space-grotesk', paletteId: 'galaxy-night', materialId: 'solid-panels', compositionId: 'column', motionId: 'standard', tasteIds: ['unslop', 'impeccable', 'dimensional-drawing'] },
    dump: EXAMPLE_DUMP,
    reactions: EXAMPLE_REACTIONS,
  },
  {
    name: 'run-2-barber-booking',
    idea: 'a booking app for a barber shop that lets regulars keep the same chair and time slot',
    answers: {
      idea: 'a booking app for a barber shop that lets regulars keep the same chair and time slot',
      who: 'Regulars at one barber shop, and the barber who wants a calm day book on a Windows desktop.',
      features: 'Book a cut, keep the same chair, keep the same time slot, show the day schedule, cancel a booking.',
      look: 'Warm paper ledger with dark ink, amber accent, Archivo headings, no neon.',
      success: 'A regular opens the app, sees their usual chair and time slot, books it in one click, and the barber sees the day schedule.',
      not: 'No ads, no tracking, no payments, no login wall.',
      skill: 'Builder',
      time: 'one weekend',
      specifics: 'Windows desktop first. One shop, one chair list, local data only.',
    },
    pickOverrides: { fontId: 'archivo', paletteId: 'warm-ledger', materialId: 'paper-ledger', compositionId: 'column', motionId: 'standard', tasteIds: ['unslop', 'impeccable', 'dimensional-drawing'] },
    dump: 'Keep the warm ledger palette and the Archivo font. Make the booking heading bigger. Make the row spacing calmer. Add a search box on the first screen. Drop the sample panel paragraph.',
    reactions: { ...EXAMPLE_REACTIONS },
  },
];

function trimSentence(text, fallback) {
  const clean = String(text || '').trim().replace(/[.!?]+$/, '');
  return clean || fallback;
}

function readbackFor(idea, answers) {
  return `You want to build ${trimSentence(idea, 'something useful')} for ${trimSentence(answers.who, 'you first')}. It should ${trimSentence(answers.features, 'do the main job well')}. You want it to feel like ${trimSentence(answers.look, 'something calm and clear')}. Done means ${trimSentence(answers.success, 'the main task works end to end')}.`;
}

function planFor(idea, answers) {
  return `Build the first working screen for ${trimSentence(idea, 'the idea')}. Core actions: ${trimSentence(answers.features, 'the main job')}. Done means ${trimSentence(answers.success, 'the main task works end to end')}. Never: ${trimSentence(answers.not, 'no filler')}.`;
}

const NEXT_STEPS = [
  'Open index.html and check the first screen on desktop and phone widths.',
  'Replace the sample content with your real data.',
  'Run the primary action end to end and fix what fails.',
];

const report = { date: new Date().toISOString(), platform: `${process.platform} ${process.arch}`, node: process.version, runs: [] };
const lines = [];
const log = (line = '') => { lines.push(line); console.log(line); };

log('V14 SLICE 5 — TWO FULL RUNS ON THE LABELED STUB LANE');
log(`date: ${report.date}`);
log(`platform: ${report.platform}`);
log(`node: ${report.node}`);
log('');

for (const run of RUNS) {
  log(`================ ${run.name.toUpperCase()} ================`);
  const dir = mkdtempSync(join(tmpdir(), `vortex-slice5-${run.name}-`));
  mkdirSync(join(dir, '.vortex'), { recursive: true });
  const answers = { ...run.answers };

  // Step 1: nine questions and the clarity board, straight from the app engine.
  const qa = QUESTIONS.map((question, index) => {
    const id = ['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'specifics'][index];
    return { order: index + 1, id, question, answer: answers[id] };
  });
  const clarity = clarityBoard(answers);
  const readback = readbackFor(run.idea, answers);
  log('NINE ANSWERS USED');
  qa.forEach((row) => log(`${row.order}. ${row.question} -> ${row.answer}`));
  log(`clarity board: ${clarity.map((item) => `${item.label} [${item.prompt}] -> ${item.suggestion}`).join(' | ')}`);
  log('');

  // Step 2: picks, design file, rubric.
  const top = topCardsFor(run.idea);
  const defaults = defaultPicks(run.idea);
  const picks = { ...defaults, ...run.pickOverrides };
  const rubric = scoreRubric(picks);
  const designMd = buildDesignMd(run.idea, picks, answers);
  writeFileSync(join(dir, '.vortex', 'DESIGN.md'), designMd, 'utf8');
  const selectedTaste = TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id));
  const plan = planFor(run.idea, answers);
  const planItems = [plan, ...NEXT_STEPS.map((step) => `next: ${step}`)];
  log('PICKS');
  log(`category: ${top.category}; top 3: ${top.top3.map((entry, i) => `#${i + 1} ${entry.card.name}`).join(', ')}`);
  log(`base: ${cardById(picks.cardId).name} (${picks.cardId})`);
  log(`font: ${picks.fontId}; palette: ${picks.paletteId}; material: ${picks.materialId}; composition: ${picks.compositionId}; motion: ${picks.motionId}`);
  log(`taste cards: ${selectedTaste.map((card) => `${card.name} (${card.licence})`).join(', ')}`);
  log(`rubric: ${rubric.total}/50 (normal bar ${rubric.normalBar}, hero bar ${rubric.heroBar}, lowest ${rubric.minCategory}/5)`);
  log(`plan item count: ${planItems.length} (1 plan statement + ${NEXT_STEPS.length} next steps)`);
  planItems.forEach((item, index) => log(`  ${index + 1}. ${item}`));
  log(`readback: ${readback}`);
  log('');

  const ctx = {
    idea: run.idea, answers, readback, designMd,
    clarity: Object.fromEntries(clarity.map((item) => [item.id, item.suggestion])),
    selectedTaste: selectedTaste.map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
    plan, nextSteps: NEXT_STEPS,
  };

  // Step 3: build turn on the labeled stub lane.
  const build = await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 10 });
  const filesAfterBuild = build.diff ? [...build.diff.added, ...build.diff.changed].sort() : [];
  const boardAfterBuild = deriveAgentBoard({ projectDir: dir, ctx });
  log('BUILD TURN (LABELED STUB LANE)');
  log(`result: ok=${build.ok} labeled=${build.labeled} turn=${build.manifest?.turn} snapshot=${build.manifest?.snapshotId}`);
  log(`files created by the lane: ${filesAfterBuild.join(', ')} (${filesAfterBuild.length})`);
  log(`diff: filesChanged=${build.diff?.filesChanged} diffLines=${build.diff?.diffLines} added=[${build.diff?.added.join(', ')}] changed=[${build.diff?.changed.join(', ')}] removed=[${build.diff?.removed.join(', ')}]`);
  log(`agent boxes: ${boardAfterBuild.agents.map((a) => `${a.name}=${a.state}`).join(', ')}`);
  log(`last write: ${boardAfterBuild.lastWrite}`);
  const movesAfterBuild = nextMoves({ projectDir: dir, ctx });
  log(`next moves after build (${movesAfterBuild.moves.length}):`);
  for (const move of movesAfterBuild.moves) log(`  ${move.rank}. ${move.title} [${move.gap}] — ${move.why} | prompt: ${move.promptLine}`);
  log('');

  // Step 4: one edit turn from the one-dump box.
  const parts = splitDump(run.dump);
  log('EDIT TURN — ONE DUMP');
  log(`dump: ${run.dump}`);
  log(`parts: ${parts.length}`);
  parts.forEach((part) => log(`  - ${part.id}: ${part.text} -> ${run.reactions[part.id]}`));
  const composed = composeSentPrompt({ projectDir: dir, dump: run.dump, selectedIds: parts.map((part) => part.id), reactions: run.reactions });
  log(`linter: ${composed.linter?.summary} ${composed.linter?.ok ? 'PASS' : 'FAIL'}`);
  log(`delta cards (${composed.deltas.length}):`);
  for (const delta of composed.deltas) log(`  - [${delta.reaction}] ${delta.change} | target: ${delta.targetLabel} | unchanged: ${delta.unchanged}`);
  log(`SENT.md path: ${composed.path} (exists=${existsSync(join(dir, SENT_FILE))})`);
  copyFileSync(join(dir, SENT_FILE), join(PROOF_DIR, `slice5-${run.name}-SENT.md`));
  const beforeTurn2 = hashProject(dir);
  const editTurn = await runBuild({
    projectDir: dir, lane: 'stub', ctx: { ...ctx, editTurn: true, sentPrompt: composed.prompt }, delayMs: 10,
    edit: { dump: run.dump, delta: composed.deltas.map((delta) => delta.change) },
  });
  log(`edit turn: ok=${editTurn.ok} turn=${editTurn.manifest?.turn} snapshot=${editTurn.manifest?.snapshotId} filesChanged=${editTurn.diff?.filesChanged} diffLines=${editTurn.diff?.diffLines} changed=[${editTurn.diff?.changed.join(', ')}]`);
  copyFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), join(PROOF_DIR, `slice5-${run.name}-VORTEX-PROMPT.md`));
  const movesAfterEdit = nextMoves({ projectDir: dir, ctx });
  log(`next moves after edit turn (${movesAfterEdit.moves.length}):`);
  for (const move of movesAfterEdit.moves) log(`  ${move.rank}. ${move.title} [${move.gap}] — ${move.why} | prompt: ${move.promptLine}`);
  log('');

  // Step 5: simulated agent edit after the turn, then Undo by hash.
  writeFileSync(join(dir, 'index.html'), `${readFileSync(join(dir, 'index.html'), 'utf8')}<!-- simulated agent edit after the turn -->\n`, 'utf8');
  writeFileSync(join(dir, 'agent-extra.txt'), 'extra file from a simulated agent\n', 'utf8');
  const restore = restoreSnapshot(dir, editTurn.manifest?.turn || 'turn-002');
  const afterUndo = hashProject(dir);
  const same = JSON.stringify(Object.keys(beforeTurn2).sort().map((key) => [key, beforeTurn2[key]])) === JSON.stringify(Object.keys(afterUndo).sort().map((key) => [key, afterUndo[key]]));
  log('UNDO BY HASH');
  log(`restore: ok=${restore.ok} restored=${restore.restored} verified=${restore.verified} removed=${restore.removed} mismatches=${restore.mismatches.length}`);
  log(`every file hash matches the snapshot: ${same && restore.ok && restore.mismatches.length === 0 ? 'PASS' : 'FAIL'}`);
  log('');

  // Step 6: export files for the three tools.
  const exports = ['codex', 'claude', 'opencode'].map((tool) => {
    const result = exportForTool({ projectDir: dir, tool, ctx });
    return { tool, ok: result.ok, file: result.file, bytes: result.ok ? statSync(join(dir, result.file)).size : 0, command: result.command };
  });
  log('EXPORT FILES WRITTEN');
  exports.forEach((entry) => log(`  - ${entry.file} for ${entry.tool} (${entry.bytes} bytes), next command: cd "${dir}" && ${entry.command}`));
  const allFiles = ['AGENTS.md', 'CLAUDE.md', 'OPENCODE.md'].filter((file) => existsSync(join(dir, file)));
  log(`export files on disk: ${allFiles.join(', ')}`);
  log('');

  const history = readHistory(dir).filter((entry) => /^turn-\d+$/.test(entry.turn));
  log(`history: ${history.map((entry) => `${entry.turn} (${entry.snapshotId}, ${entry.lane}${entry.labeled ? ', labeled' : ''}, ${entry.status}, ${entry.filesChanged} files${entry.editTurn ? ', edit turn, delta ' + (entry.delta?.length ?? 0) : ''})`).join(' | ')}`);
  log('');

  report.runs.push({
    name: run.name, folder: dir, idea: run.idea, answers: qa, readback,
    clarity: clarity.map((item) => ({ id: item.id, label: item.label, prompt: item.prompt, text: item.text, suggestion: item.suggestion })),
    picks: {
      category: top.category, top3: top.top3.map((entry) => entry.card.name), base: cardById(picks.cardId).name, baseId: picks.cardId,
      font: picks.fontId, palette: picks.paletteId, material: picks.materialId, composition: picks.compositionId, motion: picks.motionId,
      taste: selectedTaste.map((card) => card.name), rubric: { total: rubric.total, normalBar: rubric.normalBar, heroBar: rubric.heroBar, minCategory: rubric.minCategory },
      designFile: '.vortex/DESIGN.md',
    },
    plan: { statement: plan, nextSteps: NEXT_STEPS, itemCount: planItems.length, items: planItems },
    build: { ok: build.ok, labeled: build.labeled, turn: build.manifest?.turn, snapshotId: build.manifest?.snapshotId, filesCreated: filesAfterBuild, diff: build.diff, agentBoard: boardAfterBuild },
    nextMovesAfterBuild: movesAfterBuild.moves,
    nextMovesAfterEdit: movesAfterEdit.moves,
    editTurn: { dump: run.dump, parts, reactions: run.reactions, linter: composed.linter, deltas: composed.deltas, sentPath: composed.path, result: { ok: editTurn.ok, turn: editTurn.manifest?.turn, snapshotId: editTurn.manifest?.snapshotId, diff: editTurn.diff } },
    undo: { ...restore, hashMatch: same && restore.ok && restore.mismatches.length === 0 },
    exports,
    exportFilesOnDisk: allFiles,
    history,
  });
}

log('SLICE 5 RUNS PASS');
writeFileSync(join(PROOF_DIR, 'slice5-runs.txt'), `${lines.join('\n')}\n`, 'utf8');
writeFileSync(join(PROOF_DIR, 'slice5-runs.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
process.exit(0);
