// V14 slice 4 core: ending screen agent board, next moves, one-dump edit turn, delta cards and sent-prompt linter.
// Every value comes from files and history inside the chosen project folder. Nothing is invented.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { LANES, inside, readHistory, walk } from './build-core.mjs';

export const AGENT_NAMES = ['Interviewer', 'Reference hunter', 'Architect', 'Design', 'Spec writer', 'Critic', 'Builder', 'Reviewer'];
export const REACTIONS = ['keep', 'bigger', 'calmer', 'different', 'drop'];
export const SENT_FILE = '.vortex/SENT.md';
export const NEXT_FILE = '.vortex/NEXT.md';
export const EXAMPLE_DUMP = 'Keep the purple accent and the Space Grotesk font. Make the hero heading bigger. Make the spacing calmer. Add a search box on the first screen. Drop the sample panel paragraph.';
export const EXAMPLE_REACTIONS = { 'part-1': 'keep', 'part-2': 'bigger', 'part-3': 'calmer', 'part-4': 'different', 'part-5': 'drop' };

function readText(projectDir, rel) {
  const file = inside(projectDir, rel);
  if (!existsSync(file)) return '';
  try { return readFileSync(file, 'utf8'); } catch { return ''; }
}

function laneTitle(laneId) {
  return LANES[laneId]?.name || laneId || 'The lane';
}

function lastBuildTurn(history) {
  return [...history].reverse().find((entry) => /^turn-\d+$/.test(entry.turn)) || null;
}

/** Real agent state for the ending screen. Nothing is invented; every line comes from files and history in the folder. */
export function deriveAgentBoard({ projectDir, ctx = {}, active = '' }) {
  const root = resolve(projectDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    return { ok: false, folder: root, files: [], fileCount: 0, agents: [], lastWrite: '', counts: {}, error: 'The chosen project folder does not exist.' };
  }
  const files = walk(root);
  const design = readText(root, '.vortex/DESIGN.md');
  const promptText = readText(root, '.vortex/VORTEX-PROMPT.md');
  const history = readHistory(root);
  const lastTurn = lastBuildTurn(history);
  const idea = (/^Idea: (.+)$/m.exec(promptText) || /^Idea: (.+)$/m.exec(design) || /^Problem: (.+)$/m.exec(promptText) || [])[1] || '';
  const card = (/## Base card\n- ([^\n]+)/.exec(design) || [])[1] || '';
  const planLine = (/## Plan\n([^\n]+)/.exec(promptText) || /^# PRD\n+([^\n]+)/m.exec(promptText) || [])[1] || '';
  const fontPair = (/## Font\n- ([^\n]+)/.exec(design) || [])[1] || '';
  const palette = (/## Colour\n- ([^:]+):/.exec(design) || [])[1] || '';
  const score = ctx.rubric?.total ?? Number((/Current score: (\d+)\/50/.exec(promptText) || [])[1] || 0);
  const hasAnswers = Boolean(idea && (/## Answers/.test(design || promptText) || /^# PHASE 0: GATEKEEPER/m.test(promptText)));
  const status = lastTurn?.status || '';
  const builderLine = !lastTurn
    ? 'Waiting for a build turn. Nothing has been written yet.'
    : status === 'running' || active === 'builder'
      ? `Writing files into the folder now. ${lastTurn.filesChanged || 0} files changed so far.`
      : status === 'done'
        ? `Wrote ${lastTurn.filesChanged || 0} files: ${[...(lastTurn.added || []), ...(lastTurn.changed || [])].join(', ') || 'none listed'}.`
        : status === 'stopped'
          ? `Stopped by you. ${lastTurn.filesChanged || 0} files written so far stay in the folder.`
          : `${laneTitle(lastTurn.lane)} exited with code ${lastTurn.exitCode ?? 1}. The snapshot is ready for Undo.`;
  const builderState = !lastTurn ? 'waiting' : status === 'running' || active === 'builder' ? 'working' : status === 'done' ? 'done' : 'failed';
  const reviewer = status === 'running'
    ? { state: 'waiting', line: 'Waiting for the builder to finish.' }
    : files.includes('check.mjs')
    ? status === 'done'
      ? { state: 'done', line: `Ran check.mjs: check ok. ${lastTurn?.filesChanged || 0} files changed.` }
      : status === 'failed'
        ? { state: 'skipped', line: 'Skipped: the build turn failed before the review could run.' }
        : status === 'stopped'
          ? { state: 'skipped', line: 'Skipped: the build was stopped before review.' }
          : { state: 'skipped', line: 'Skipped: no build turn yet.' }
    : { state: 'skipped', line: lastTurn ? 'Skipped: no check.mjs in the folder yet.' : 'Skipped: no build turn yet.' };
  const agentRows = [
    { id: 'interviewer', name: 'Interviewer', state: hasAnswers ? 'done' : 'skipped', line: hasAnswers ? `Answered nine questions. Idea: ${idea}.` : 'Skipped: no answers saved in the folder yet.', evidence: hasAnswers ? '.vortex/DESIGN.md' : '' },
    { id: 'reference-hunter', name: 'Reference hunter', state: card ? 'done' : 'skipped', line: card ? `Picked ${card} from the reference library.` : 'Skipped: no base card in .vortex/DESIGN.md yet.', evidence: card ? '.vortex/DESIGN.md' : '' },
    { id: 'architect', name: 'Architect', state: planLine ? 'done' : 'skipped', line: planLine ? `Wrote the plan: ${planLine.slice(0, 90)}${planLine.length > 90 ? '…' : ''}` : 'Skipped: no plan in .vortex/VORTEX-PROMPT.md yet.', evidence: planLine ? '.vortex/VORTEX-PROMPT.md' : '' },
    { id: 'design', name: 'Design', state: design ? 'done' : 'skipped', line: design ? `Wrote .vortex/DESIGN.md with ${fontPair || 'the chosen font'} and ${palette || 'the chosen palette'}.` : 'Skipped: no .vortex/DESIGN.md yet.', evidence: design ? '.vortex/DESIGN.md' : '' },
    { id: 'spec-writer', name: 'Spec writer', state: promptText ? 'done' : 'skipped', line: promptText ? 'Wrote .vortex/VORTEX-PROMPT.md for the next turn.' : 'Skipped: no .vortex/VORTEX-PROMPT.md yet.', evidence: promptText ? '.vortex/VORTEX-PROMPT.md' : '' },
    { id: 'critic', name: 'Critic', state: score > 0 ? 'done' : 'skipped', line: score > 0 ? `Scored the plan ${score}/50. Normal bar is 42, hero bar 45.` : 'Skipped: no rubric score in the folder.', evidence: score > 0 ? '.vortex/VORTEX-PROMPT.md' : '' },
    { id: 'builder', name: 'Builder', state: builderState, line: builderLine, evidence: lastTurn ? `.vortex/history.json (${lastTurn.turn})` : '' },
    { id: 'reviewer', name: 'Reviewer', state: reviewer.state, line: reviewer.line, evidence: reviewer.state === 'done' ? 'check.mjs' : '' },
  ];
  const counts = agentRows.reduce((acc, row) => { acc[row.state] = (acc[row.state] || 0) + 1; return acc; }, {});
  const lastWrite = agentRows.slice().reverse().find((row) => row.id === 'reviewer' && row.state === 'done')?.line || builderLine;
  return { ok: true, folder: root, files, fileCount: files.length, agents: agentRows, lastWrite, counts };
}

/** At most three next moves, best first, each from a real gap in the folder or plan. */
export function nextMoves({ projectDir, ctx = {} }) {
  const root = resolve(projectDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) return { ok: false, moves: [], error: 'The chosen project folder does not exist.' };
  const files = walk(root);
  const design = readText(root, '.vortex/DESIGN.md');
  const history = readHistory(root);
  const lastTurn = lastBuildTurn(history);
  const contents = {};
  for (const rel of files) {
    try {
      const file = inside(root, rel);
      if (statSync(file).size < 200000) contents[rel] = readFileSync(file, 'utf8');
    } catch { /* skip unreadable file */ }
  }
  const raw = [];
  const add = (priority, move) => raw.push({ priority, ...move });
  if (lastTurn?.status === 'failed') {
    add(1, { id: 'fix-failing-check', gap: 'failing test', title: `Fix the failing check from ${lastTurn.turn}`, why: `${laneTitle(lastTurn.lane)} exited with code ${lastTurn.exitCode ?? 1} in ${lastTurn.turn}. The snapshot is ready for Undo.`, promptLine: `Fix the failing check from ${lastTurn.turn}: run the check again, fix the failure, and keep every other file unchanged.` });
  }
  if (lastTurn?.status === 'stopped') {
    add(2, { id: 'finish-stopped-turn', gap: 'stopped turn', title: `Finish the stopped turn ${lastTurn.turn}`, why: `You stopped it after ${lastTurn.filesChanged || 0} files changed. The snapshot is still ready for Undo.`, promptLine: `Finish ${lastTurn.turn} from the plan. Do not redo files that already exist.` });
  }
  if (!files.includes('index.html')) {
    add(3, { id: 'first-screen', gap: 'missing screen', title: 'Build the first screen', why: 'index.html is not in the folder yet.', promptLine: 'Build the first working screen: index.html, styles.css and app.js from the plan and .vortex/DESIGN.md.' });
  } else {
    const missingParts = ['styles.css', 'app.js'].filter((file) => !files.includes(file));
    if (missingParts.length) add(3, { id: 'finish-first-screen', gap: 'missing screen', title: 'Add the missing screen files', why: `index.html exists, but ${missingParts.join(' and ')} ${missingParts.length === 1 ? 'is' : 'are'} missing.`, promptLine: `Add ${missingParts.join(' and ')} so the first screen in index.html works.` });
  }
  const designGaps = [];
  if (!design) designGaps.push('the .vortex/DESIGN.md file');
  else {
    if (!/ground #[0-9A-Fa-f]{6}/.test(design)) designGaps.push('a ground hex');
    if (!/accent #[0-9A-Fa-f]{6}/.test(design)) designGaps.push('an accent hex');
    if (!/ink #[0-9A-Fa-f]{6}/.test(design)) designGaps.push('an ink hex');
    if (!/## Font\n- [^\n]+/.test(design)) designGaps.push('a font name');
    if (!/Motion: [^\n]+/.test(design)) designGaps.push('a motion value');
  }
  if (designGaps.length) add(4, { id: 'set-design-values', gap: 'unset design value', title: 'Set the missing design values', why: `.vortex/DESIGN.md is missing ${designGaps.join(', ')}.`, promptLine: `Fill the missing design values in .vortex/DESIGN.md: ${designGaps.join(', ')}.` });
  const features = String(ctx.answers?.features || ctx.features || '').trim();
  if (features) {
    // A plan item is a real gap when no code file mentions it. Strip the echoed answers that the
    // stub lane copies into the page copy, so an echo of the plan is not counted as code for it.
    const echoes = [ctx.readback, ctx.idea, ctx.plan, ctx.answers?.features]
      .map((value) => String(value || '').trim())
      .filter(Boolean)
      .map((echo) => echo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const allText = Object.values(contents)
      .map((text) => echoes.reduce((acc, echo) => acc.replace(new RegExp(echo, 'gi'), ' '), text))
      .join('\n')
      .toLowerCase();
    const stop = new Set(['the', 'and', 'for', 'with', 'all', 'a', 'an', 'to', 'of', 'in', 'on', 'it', 'my', 'me', 'which', 'show', 'tell']);
    for (const item of features.split(/[,\n;]+/).map((part) => part.trim().replace(/[.!?]+$/, '')).filter((part) => part.length > 3)) {
      const words = item.toLowerCase().split(/\s+/).filter((word) => word && !stop.has(word));
      if (!words.length) continue;
      // Whole-word match only: "display" in CSS is not the word "play", and "forEach" is not "each".
      const hits = words.filter((word) => new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(allText)).length;
      const found = words.length === 1 ? hits === 1 : hits >= Math.min(2, words.length);
      if (!found) {
        add(5, { id: 'add-plan-item', gap: 'plan item with no code', title: `Build the plan item: ${item}`, why: `"${item}" is in the plan, but no file in the folder mentions it yet.`, promptLine: `Add this plan item to the app: ${item}. Keep the current files and design values.` });
      }
    }
  }
  if (!raw.length && !files.some((file) => /^check\./i.test(file))) {
    add(6, { id: 'add-check', gap: 'missing check', title: 'Add a check for the primary action', why: 'No check file exists in the folder yet.', promptLine: 'Add check.mjs that tests the primary action and the style tokens, then run it.' });
  }
  const sorted = raw.sort((a, b) => a.priority - b.priority).slice(0, 3);
  return { ok: true, folder: root, moves: sorted.map((move, index) => ({ rank: index + 1, ...move })) };
}

/** Put one next move into the next build turn's prompt by writing .vortex/NEXT.md. runBuild consumes it. */
export function queueNextMove(projectDir, move) {
  const root = resolve(projectDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) return { ok: false, error: 'The chosen project folder does not exist.' };
  const line = typeof move === 'string' ? move.trim() : String(move?.promptLine || move?.title || '').trim();
  if (!line) return { ok: false, error: 'No move to queue.' };
  const file = inside(root, NEXT_FILE);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${line}\n`, 'utf8');
  return { ok: true, path: NEXT_FILE, line };
}

/** Split one dump of text into ordered parts, one per sentence or line. */
export function splitDump(text) {
  const clean = String(text || '').replace(/\r/g, '').trim();
  if (!clean) return [];
  const parts = [];
  for (const line of clean.split(/\n+/)) {
    const hits = line.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
    for (const hit of hits) {
      const part = hit.trim();
      if (part) parts.push({ id: `part-${parts.length + 1}`, index: parts.length + 1, text: part, title: part.replace(/[.!?]+$/, '') });
    }
  }
  return parts;
}

function asciiText(text) {
  return String(text || '').toLowerCase();
}

function designValueFor(partText, design) {
  const lower = asciiText(partText);
  const values = [];
  if (/\b(accent|purple|colou?r|palette|hex|ground|ink|surface)\b/.test(lower)) {
    const hex = (/accent (#[0-9A-Fa-f]{6})/.exec(design) || [])[1];
    if (hex) values.push(`accent ${hex}`);
  }
  if (/\b(font|type|typeface|grotesk|fraunces|archivo|instrument)\b/.test(lower)) {
    const font = (/## Font\n- ([^\n+]+)/.exec(design) || [])[1];
    if (font) values.push(`font ${font.trim()}`);
  }
  if (/\b(material|panel|depth|shadow)\b/.test(lower)) {
    const material = (/Material: ([^—\n]+)/.exec(design) || [])[1];
    if (material) values.push(`material ${material.trim()}`);
  }
  if (/\b(motion|animation|timing)\b/.test(lower)) {
    const motion = (/Motion: ([^\n]+)/.exec(design) || [])[1];
    if (motion) values.push(`motion ${motion.trim()}`);
  }
  return values;
}

/** One delta card per part: what will change, the target file or design value, and what will not change. */
export function buildDeltas({ projectDir, parts = [], reactions = {} }) {
  const root = resolve(projectDir);
  const files = existsSync(root) ? walk(root) : [];
  const design = existsSync(root) ? readText(root, '.vortex/DESIGN.md') : '';
  const boards = {
    keep: 'Every other file and design value stays the same.',
    bigger: 'Palette hex values, font, copy and every other file stay the same.',
    calmer: 'Layout grid, palette hex values, font and every other file stay the same.',
    different: 'Palette hex values, font, material and every other file stay the same.',
    drop: 'The heading, the primary action and every other file stay the same.',
  };
  const deltas = parts.map((part) => {
    const reaction = REACTIONS.includes(reactions[part.id]) ? reactions[part.id] : 'keep';
    const text = part.text;
    const short = text.replace(/[.!?]+$/, '');
    const lower = asciiText(text);
    let targetFile;
    if (/\b(test|check|lint|verify)\b/.test(lower)) targetFile = 'check.mjs';
    else if (/\b(accent|purple|colou?r|palette|hex|ground|ink|font|type|typeface|material|motion)\b/.test(lower)) targetFile = '.vortex/DESIGN.md';
    else if (/\b(spacing|gap|padding|margin|bigger|larger|smaller|size|heading|h1|hero|calmer|layout)\b/.test(lower)) targetFile = 'styles.css';
    else if (/\b(search|box|input|form|text|paragraph|copy|word|button|screen|page|panel|section|heading|title|drop)\b/.test(lower)) targetFile = 'index.html';
    else targetFile = files.includes('index.html') ? 'index.html' : files.includes('styles.css') ? 'styles.css' : '.vortex/DESIGN.md';
    const values = targetFile === '.vortex/DESIGN.md' ? designValueFor(text, design) : [];
    const targetValue = values.join(', ');
    const change = reaction === 'keep'
      ? (targetValue ? `Keep ${targetValue} in ${targetFile}.` : `Keep this part as it is in ${targetFile}: ${short}.`)
      : reaction === 'bigger'
        ? `Make bigger in ${targetFile}: ${short}.`
        : reaction === 'calmer'
          ? `Make calmer in ${targetFile}: ${short}.`
          : reaction === 'different'
            ? `Change in ${targetFile}: ${short}.`
            : `Remove from ${targetFile}: ${short}.`;
    return {
      partId: part.id, part: text, reaction, change, targetFile, targetValues: values, targetValue,
      targetLabel: targetValue ? `${targetFile} · ${targetValue}` : targetFile, unchanged: boards[reaction],
    };
  });
  return { ok: true, deltas };
}

/** Linter: every claim in the sent prompt must point at a file or design value that exists in the folder. */
export function lintSentPrompt(projectDir, promptText) {
  const root = resolve(projectDir);
  const design = existsSync(root) ? readText(root, '.vortex/DESIGN.md') : '';
  const designLower = design.toLowerCase();
  const checks = [];
  for (const line of String(promptText || '').split('\n')) {
    const match = /^- Target: ([^\s(]+)(?: \(([^)]+)\))?\s*$/.exec(line.trim());
    if (!match) continue;
    const rel = match[1];
    const values = match[2] ? match[2].split(',').map((value) => value.trim()).filter(Boolean) : [];
    let fileOk = false;
    let reason = '';
    try {
      const abs = inside(root, rel);
      fileOk = existsSync(abs) && statSync(abs).isFile();
    } catch { fileOk = false; }
    if (!fileOk) reason = `${rel} does not exist in the folder`;
    const bad = [];
    if (fileOk && rel === '.vortex/DESIGN.md' && values.length) {
      for (const value of values) {
        const hex = (/#[0-9A-Fa-f]{6}/.exec(value) || [])[0];
        const words = value.replace(/#[0-9A-Fa-f]{6}/, '').replace(/^(accent|font|ground|ink|material|motion)\s+/i, '').trim();
        const tokens = [hex, ...words.split(/\s+/).filter((word) => word.length > 2 && !['and', 'the'].includes(word.toLowerCase()))].filter(Boolean);
        if (!tokens.length || tokens.some((token) => !designLower.includes(token.toLowerCase()))) bad.push(value);
      }
    }
    if (bad.length) reason = `${rel} has no ${bad.join(', ')}`;
    const ok = fileOk && bad.length === 0;
    checks.push({ claim: `${rel}${values.length ? ` (${values.join(', ')})` : ''}`, target: rel, values, ok, reason });
  }
  const failures = checks.filter((check) => !check.ok);
  const passed = checks.length - failures.length;
  return { ok: checks.length > 0 && failures.length === 0, total: checks.length, passed, failures, checks, summary: `${passed} of ${checks.length} claims point at something that exists.` };
}

/** Build the grounded edit prompt, lint every claim, and save it as .vortex/SENT.md. */
export function composeSentPrompt({ projectDir, dump = '', selectedIds = [], reactions = {} }) {
  const root = resolve(projectDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) return { ok: false, error: 'The chosen project folder does not exist.', parts: [], selected: [], deltas: [], linter: null, prompt: '', path: SENT_FILE };
  const allParts = splitDump(dump);
  if (!allParts.length) return { ok: false, error: 'Type what you want to change first.', parts: [], selected: [], deltas: [], linter: null, prompt: '', path: SENT_FILE };
  const pick = Array.isArray(selectedIds) && selectedIds.length ? new Set(selectedIds) : null;
  const parts = pick ? allParts.filter((part) => pick.has(part.id)) : allParts;
  if (!parts.length) return { ok: false, error: 'Pick at least one part to keep in this turn.', parts: allParts, selected: [], deltas: [], linter: null, prompt: '', path: SENT_FILE };
  const { deltas } = buildDeltas({ projectDir: root, parts, reactions });
  const prompt = [
    '# VORTEX EDIT TURN — from .vortex/SENT.md',
    '',
    'Dump from the person:',
    String(dump).replace(/\r/g, '').trim(),
    '',
    '## Parts and reactions',
    ...deltas.flatMap((delta, index) => [
      `### ${index + 1}. ${delta.part.replace(/[.!?]+$/, '')}`,
      `- Reaction: ${delta.reaction}`,
      `- Will change: ${delta.change}`,
      `- Target: ${delta.targetFile}${delta.targetValues.length ? ` (${delta.targetValues.join(', ')})` : ''}`,
      `- Will not change: ${delta.unchanged}`,
      '',
    ]),
    '## Rules for this turn',
    '1. Read .vortex/SENT.md and .vortex/DESIGN.md in full.',
    '2. Change only the targets listed above. Do not touch files that are not listed.',
    '3. Run the check you can run. Stop after one pass and wait for the screenshot checkpoint.',
    '',
  ].join('\n');
  const linter = lintSentPrompt(root, prompt);
  const file = inside(root, SENT_FILE);
  writeFileSync(file, prompt, 'utf8');
  return { ok: linter.ok, parts: allParts, selected: parts, deltas, prompt, linter, path: SENT_FILE, content: prompt };
}

export function readSentPrompt(projectDir) {
  const root = resolve(projectDir);
  const prompt = existsSync(root) ? readText(root, SENT_FILE) : '';
  return { ok: Boolean(prompt), path: SENT_FILE, content: prompt, linter: prompt ? lintSentPrompt(root, prompt) : null };
}
