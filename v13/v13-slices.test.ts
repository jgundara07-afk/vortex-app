import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANTI_SLOP, V13_VERSION, answersFromIdea, compileV13, type V13Answers } from '../../src/v13/core.ts';
import { buildBoard } from '../../src/v13/board.ts';
import { writeReferencePack } from '../../src/v13/pack.ts';
import { iterationContext, translateAsk } from '../../src/v13/iterate.ts';
import { createInitialState, handleKey, render, tokenToKey } from '../../src/v13/tui.ts';

const BARBER = 'A barber booking app for my barber shop. Clients book a cut and pay a deposit from their phone. No ads or tracking. Done when a client books in under two minutes.';
const GALAXY =
  'build a private music app to own music, import local audio files and YouTube links into owned files, instant stream, playlists, album covers, metrics and all-time streams, intuitive as Spotify or Apple, desktop app, not piracy, beginner, one day, Navidrome heard of as reference, look like space, dark calm galaxy cluster of stars holding music that glows, private only, Windows for now, YouTube allowed, budget 1000 MP3s, offline phone nice later, metadata fixing yes, galaxy theme not main view, metrics private, custom build easiest standalone';

function tempDir(prefix = 'vortex13-slice-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function visible(line: string): string {
  return line.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g'), '');
}

function typeText(text: string): string[] {
  return text.split('').map((ch) => (ch === ' ' ? 'space' : ch));
}

function galaxyAnswers(): V13Answers {
  const a = answersFromIdea(GALAXY);
  a.who = 'music lovers who want to own their music';
  a.features = 'import local audio files and allowed YouTube links into owned files, instant stream, playlists, album covers, search and sort, private metrics and all-time streams, metadata fixing';
  a.look = 'space, dark calm galaxy cluster of stars holding music that glows';
  a.success = 'easily play, add, find and sort loved music in one day, budget 1000 MP3s';
  a.not = 'piracy, public sharing, social feed, recommendation algorithm';
  a.skill = 'Beginner';
  a.time = 'one day';
  return a;
}

describe('V13 slice 2 clarity board', () => {
  it('Galaxy beginner board shows 6 groups, max 3 choices each, selected collapsed with check and clarity reasons', () => {
    const a = galaxyAnswers();
    const compiled = compileV13(a);
    const board = buildBoard(a, compiled.recommendations, a.skill);
    expect(board.skill).toBe('Beginner');
    expect(board.groups.length).toBeLessThanOrEqual(6);
    expect(board.allGroups.length).toBeGreaterThan(board.groups.length);
    expect(board.counts.shown).toBe(6);
    expect(board.counts.expanded).toBeGreaterThan(0);
    expect(board.counts.collapsed).toBeGreaterThan(0);
    expect(board.counts.maxChoices).toBe(3);
    expect(board.counts.choices).toBeLessThanOrEqual(18);
    for (const group of board.groups) {
      expect(group.clarityReason.length).toBeGreaterThan(10);
      expect(group.why.length).toBeGreaterThan(5);
      expect(group.source.length).toBeGreaterThan(2);
      expect(group.selected.length).toBeGreaterThan(0);
      expect(group.choices.length).toBeLessThanOrEqual(3);
      expect(group.changeLabel.length).toBeGreaterThan(0);
    }
    const font = board.allGroups.find((group) => group.id === 'font');
    expect(font?.selected[0]).toBe('space-grotesk');
    expect(font?.choices.some((choice) => choice.id === 'inter-explicit')).toBe(false);
    expect(board.fonts.length).toBe(3);
    expect(board.fonts.map((entry) => entry.id)).not.toContain('inter-explicit');
    expect(font?.choices[0].id).not.toBe('inter-explicit');
    const material = board.allGroups.find((group) => group.id === 'material');
    expect(material?.selected[0]).toBe('star-depth');
    const look = board.allGroups.find((group) => group.id === 'look');
    expect(look?.choices.length).toBeLessThanOrEqual(3);
    expect(look?.choices[0].id).toBe(compiled.recommendations.references[0].card.id);
  });

  it('Barber board puts booking references top, keeps 6 groups for Beginner and lists Inter last', () => {
    const a = answersFromIdea(BARBER);
    a.skill = 'Beginner';
    const compiled = compileV13(a);
    expect(compiled.category).toBe('booking');
    const board = buildBoard(a, compiled.recommendations, a.skill);
    const look = board.allGroups.find((group) => group.id === 'look');
    expect(look).toBeTruthy();
    expect(board.groups.length).toBeLessThanOrEqual(6);
    const topRef = compiled.recommendations.references[0].card;
    expect(topRef.category).toBe('booking');
    expect(look?.selected[0]).toBe(topRef.id);
    for (const group of board.groups) {
      expect(group.choices.length).toBeLessThanOrEqual(3);
      expect(group.selected.length).toBeGreaterThan(0);
    }
    const fullFonts = board.fonts.map((entry) => entry.id);
    expect(fullFonts.length).toBe(3);
    expect(fullFonts).not.toContain('inter-explicit');
    expect(board.allGroups.find((group) => group.id === 'font')?.choices.some((choice) => choice.id === 'inter-explicit')).toBe(false);
    expect(board.counts.shown).toBe(6);
  });

  it('TUI board renders collapsed and expanded groups, accepts 1-3 choice, accepts all, skips all and shows all groups', () => {
    let s = createInitialState({ cwd: tempDir(), idea: GALAXY, width: 120, height: 40, color: false });
    let guard = 0;
    while (s.stage !== 'recs' && guard < 120) {
      guard += 1;
      s = handleKey(s, { name: 'enter' }, {});
    }
    expect(s.stage).toBe('recs');
    const out = render(s, { color: false, width: 120 }).join('\n');
    expect(out).toContain('Recommendations:');
    expect(out).toContain('selected shown collapsed');
    expect(out).toContain('clarity');
    expect(out).toContain('[x]');
    const visibleFontRow = s.board?.groups.findIndex((group) => group.id === 'font') ?? -1;
    expect(visibleFontRow).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < visibleFontRow; i += 1) s = handleKey(s, { name: 'down' }, {});
    if (!(s.boardExpanded.font ?? false)) s = handleKey(s, { name: 'enter' }, {});
    const beforeFont = s.fontId;
    s = handleKey(s, { name: '2', ch: '2' }, {});
    expect(s.fontId).not.toBe(beforeFont);
    expect(render(s, { color: false, width: 120 }).join('\n')).toContain('Specimen');
    s = handleKey(s, { name: 'v', ch: 'v' }, {});
    expect(s.showAllGroups).toBe(true);
    expect(render(s, { color: false, width: 120 }).join('\n')).toContain('See all is on');
    s = handleKey(s, { name: 'a', ch: 'a' }, {});
    expect(s.stage).toBe('plan');
    let skip = createInitialState({ cwd: tempDir(), idea: GALAXY, width: 120, color: false });
    guard = 0;
    while (skip.stage !== 'recs' && guard < 120) {
      guard += 1;
      skip = handleKey(skip, { name: 'enter' }, {});
    }
    skip = handleKey(skip, { name: 's', ch: 's' }, {});
    expect(skip.stage).toBe('plan');
    expect(skip.recSelected.upgrades).toEqual([]);
    expect(skip.recSelected.inspiration).toEqual([]);
  });

  it('Recommendation screen fits narrow 60 width without overflow', () => {
    let s = createInitialState({ cwd: tempDir(), idea: GALAXY, width: 60, height: 40, color: false });
    let guard = 0;
    while (s.stage !== 'recs' && guard < 120) {
      guard += 1;
      s = handleKey(s, { name: 'enter' }, {});
    }
    const lines = render(s, { color: false, width: 60 });
    lines.forEach((line) => expect(visible(line).length).toBeLessThanOrEqual(62));
  });
});

describe('V13 slice 3 reference pack', () => {
  it('writes base, accent, font specimen, palette, material PNGs, references.json, REFERENCES.md and a user attach', () => {
    const dir = tempDir();
    const compiled = compileV13(galaxyAnswers());
    mkdirSync(join(dir, '.vortex'), { recursive: true });
    for (const [name, content] of Object.entries(compiled.files)) {
      if (content !== undefined) writeFileSync(join(dir, '.vortex', name), `${content}\n`, 'utf8');
    }
    const attach = join(dir, 'my-shot.png');
    writeFileSync(attach, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]));
    const pack = writeReferencePack({ cwd: dir, outDir: '.vortex', compiled, attaches: [attach] });
    for (const name of ['base.png', 'accent.png', 'font-specimen.png', 'palette.png', 'material.png', 'user-attach-1.png']) {
      const path = join(dir, '.vortex', 'references', name);
      expect(existsSync(path)).toBe(true);
      const bytes = readFileSync(path);
      expect([...bytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    }
    const manifest = JSON.parse(readFileSync(join(dir, '.vortex', 'references.json'), 'utf8'));
    expect(manifest.images.length).toBe(6);
    expect(manifest.images.some((image: { file: string }) => image.file.includes('user-attach-1.png'))).toBe(true);
    const refMd = readFileSync(join(dir, '.vortex', 'REFERENCES.md'), 'utf8');
    expect(refMd).toContain('references/base.png');
    expect(refMd).toContain('user-attach-1.png');
    expect(pack.files.length).toBeGreaterThanOrEqual(6);
    const promptText = compiled.files['VORTEX-PROMPT.md'] ?? '';
    expect(promptText).toContain('Before coding, view every image in .vortex/references/');
    expect(promptText).toContain('state what you see');
    expect(promptText).toContain('vision unavailable');
  });
});

function builtProject(idea: string): string {
  const dir = tempDir();
  const a = answersFromIdea(idea);
  a.who = 'main user';
  a.features = 'core task';
  a.look = idea.includes('barber') ? 'dark warm' : 'space, dark calm galaxy cluster';
  a.success = 'core task works';
  a.not = 'ads';
  const compiled = compileV13(a);
  const outDir = join(dir, '.vortex');
  mkdirSync(outDir, { recursive: true });
  for (const [name, content] of Object.entries(compiled.files)) {
    if (content !== undefined) writeFileSync(join(outDir, name), `${content}\n`, 'utf8');
  }
  writeFileSync(join(outDir, 'vortex-session.json'), JSON.stringify({
    version: V13_VERSION,
    title: compiled.title,
    category: compiled.category,
    tool: 'opencode',
    words: compiled.wordCount,
    lintPass: compiled.lint.pass,
    lintPassed: compiled.lint.passed,
    lintTotal: compiled.lint.total,
    lintFailed: compiled.lint.failed,
    acceptance: compiled.acceptance.length,
    reference: compiled.card.id,
    palette: compiled.palette.name,
    stack: compiled.stackName,
    answers: a,
    assumptions: compiled.readback.assumptions,
    clarifying: compiled.readback.clarifying,
    picks: { palette: 0, cardId: compiled.card.id, accentCardId: null, screens: compiled.screens.map((screen) => screen.name), upgrades: [], inspiration: [] },
    createdAt: new Date().toISOString(),
  }, null, 2) + '\n', 'utf8');
  return dir;
}

describe('V13 slice 5 iteration loop', () => {
  it('translates a one-line Galaxy ask into one specific delta with keep and do-not-touch lists', () => {
    const dir = builtProject(GALAXY);
    const ctx = iterationContext(dir);
    expect(ctx.existing).toBe(true);
    const ask = { notLike: 'the galaxy view is distracting', change: 'make the list calmer', add: 'sort by most played', talk: '', category: '', detail: '', attaches: [] };
    const delta = translateAsk(ctx, ask);
    expect(delta.lintPass).toBe(true);
    expect(delta.lintPassed).toBe(delta.lintTotal);
    expect(delta.deltaPrompt).toContain('Not like: the galaxy view is distracting');
    expect(delta.deltaPrompt).toContain('Keep exactly');
    expect(delta.deltaPrompt).toContain('Do not touch');
    expect(delta.keep.length).toBeGreaterThanOrEqual(3);
    expect(delta.doNotTouch.length).toBeGreaterThanOrEqual(3);
    expect(delta.summary).toContain('Galaxy Theme');
    expect(delta.summary).toContain('calm the rhythm');
    expect(delta.summary).toContain('Most played');
    expect(delta.deltaPrompt).toContain('Twinkle period 5s to 8s');
    expect(delta.deltaPrompt).toContain('star alpha range .18 to .65');
    expect(delta.deltaPrompt).toContain('ORDER BY COUNT(plays.id) DESC');
    expect(delta.deltaPrompt).toContain('src/features/library/SortControl.tsx');
    expect(delta.deltaPrompt).toContain(ANTI_SLOP);
    expect(delta.deltaPrompt).toContain('percentage before and after');
    expect(delta.acceptance.length).toBeGreaterThanOrEqual(3);
    expect(delta.questionOnly).toBe(false);
  });

  it('translates a one-line Barber ask into two-step form and opt-in reminder specifics with cost and consent', () => {
    const dir = builtProject(BARBER);
    const ctx = iterationContext(dir);
    expect(ctx.category).toBe('booking');
    const ask = { notLike: 'the booking form is too long', change: 'make it fewer steps', add: 'add a text reminder', talk: '', category: '', detail: '', attaches: [] };
    const delta = translateAsk(ctx, ask);
    expect(delta.lintPass).toBe(true);
    expect(delta.deltaPrompt).toContain('reduce to 2 steps');
    expect(delta.deltaPrompt).toContain('BookingForm.tsx');
    expect(delta.deltaPrompt).toContain('opt-in text reminder');
    expect(delta.deltaPrompt).toContain('STOP');
    expect(delta.deltaPrompt).toContain('cost');
    expect(delta.deltaPrompt).toContain('Keep exactly');
    expect(delta.deltaPrompt).toContain('Do not touch');
    expect(delta.acceptance.length).toBeGreaterThanOrEqual(4);
  });

  it('pushes back once on slop asks and answers questions without sending a build command', () => {
    const ctx = iterationContext(builtProject(GALAXY));
    const slop = translateAsk(ctx, { notLike: '', change: 'make it flashy with glassmorphism and gradients', add: '', talk: '', category: '', detail: '', attaches: [] });
    expect(slop.pushback).toContain('anti-slop');
    expect(slop.lintPass).toBe(true);
    const question = translateAsk(ctx, { notLike: '', change: '', add: '', talk: 'How does the import rollback work?', category: '', detail: '', attaches: [] });
    expect(question.questionOnly).toBe(true);
    expect(question.pushback).toBeNull();
  });

  it('TUI opens Iteration mode in an existing project, sends a delta, saves snapshot/history, and undo restores it', () => {
    const dir = builtProject(GALAXY);
    const promptBefore = readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8');
    let s = createInitialState({ cwd: dir, width: 100, height: 36, color: false });
    expect(s.stage).toBe('iterate');
    expect(s.iterateMode).toBe(true);
    const home = render(s, { color: false, width: 100 }).join('\n');
    expect(home).toContain('Iteration mode');
    expect(home).toContain('What do you not like?');
    expect(home).toContain('What do you want to change?');
    expect(home).toContain('What do you want to add or improve?');
    expect(home).toContain('More specific [closed]');
    for (const token of typeText('galaxy view distracting')) s = handleKey(s, tokenToKey(token), {});
    s = handleKey(s, { name: 'enter' }, {});
    expect(s.iterateRow).toBe(1);
    for (const token of typeText('make list calmer')) s = handleKey(s, tokenToKey(token), {});
    s = handleKey(s, { name: 'enter' }, {});
    for (const token of typeText('sort by most played')) s = handleKey(s, tokenToKey(token), {});
    s = handleKey(s, { name: 'tab' }, {});
    expect(s.iterateMoreOpen).toBe(true);
    const openText = render(s, { color: false, width: 100 }).join('\n');
    expect(openText).toContain('Design look');
    expect(openText).toContain('More specific [open]');
    s = handleKey(s, { name: 'tab' }, {});
    expect(s.iterateMoreOpen).toBe(false);
    s = handleKey(s, { name: 's', ch: 's', ctrl: true }, {});
    expect(s.stage).toBe('iterate-result');
    expect(s.iterateRecord?.n).toBe(1);
    const resultText = render(s, { color: false, width: 100 }).join('\n');
    expect(resultText).toContain('What the agent receives');
    expect(resultText).toContain('Keep exactly');
    expect(resultText).toContain('Do not touch');
    expect(resultText).toContain('Before 70%');
    expect(resultText).toContain('01-delta.md');
    expect(existsSync(join(dir, '.vortex', 'iterations', '01-ask.md'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'iterations', '01-delta.md'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'iterations', '01-before', 'VORTEX-PROMPT.md'))).toBe(true);
    const store = JSON.parse(readFileSync(join(dir, '.vortex', 'iterations.json'), 'utf8'));
    expect(store.iterations.length).toBe(1);
    expect(store.iterations[0].sentMessage).toContain('Send delta: apply .vortex/iterations/01-delta.md');
    expect(existsSync(join(dir, '.vortex', 'SENT.md'))).toBe(true);
    const sentLog = readFileSync(join(dir, '.vortex', 'SENT.md'), 'utf8');
    expect(sentLog).toContain('iterations/01-delta.md');
    writeFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'changed by agent', 'utf8');
    s = handleKey(s, { name: 'u', ch: 'u', ctrl: true }, {});
    expect(readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8')).toBe(promptBefore);
    expect(s.iterateUndoNote).toContain('Reverted iteration 1');
    expect(existsSync(join(dir, '.vortex', 'iterations', '01-undo.md'))).toBe(true);
    const storeAfter = JSON.parse(readFileSync(join(dir, '.vortex', 'iterations.json'), 'utf8'));
    expect(storeAfter.iterations[0].undone).toBe(true);
    s = handleKey(s, { name: 'd', ch: 'd', ctrl: true }, {});
    expect(s.stage).toBe('done');
    expect(s.message).toContain('Done');
  });

  it('TUI iteration pushback needs a second Ctrl+S and attach mode records an existing file', () => {
    const dir = builtProject(GALAXY);
    const shot = join(dir, 'shot.png');
    writeFileSync(shot, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    let s = createInitialState({ cwd: dir, width: 90, height: 32, color: false });
    for (const token of typeText('make it flashy with gradients')) s = handleKey(s, tokenToKey(token), {});
    s = handleKey(s, { name: 's', ch: 's', ctrl: true }, {});
    expect(s.stage).toBe('iterate');
    expect(s.message).toContain('Pushback');
    expect(s.iterateOverride).toBe(true);
    s = handleKey(s, { name: 's', ch: 's', ctrl: true }, {});
    expect(s.stage).toBe('iterate-result');
    s = handleKey(s, { name: 'enter' }, {});
    expect(s.stage).toBe('iterate');
    s = handleKey(s, { name: 'a', ch: 'a', ctrl: true }, {});
    expect(s.iterateAttachMode).toBe(true);
    for (const token of typeText('shot.png')) s = handleKey(s, tokenToKey(token), {});
    s = handleKey(s, { name: 'enter' }, {});
    expect(s.iterateAsk.attaches).toEqual(['shot.png']);
    for (const token of typeText('make list calmer')) s = handleKey(s, tokenToKey(token), {});
    s = handleKey(s, { name: 's', ch: 's', ctrl: true }, {});
    expect(s.stage).toBe('iterate-result');
    expect(s.iterateRecord?.n).toBe(2);
    expect(s.iterateDelta?.deltaPrompt).toContain('Attached: shot.png');
  });

  it('narrow 60 render fits Iteration mode and iterate-result', () => {
    const dir = builtProject(BARBER);
    let s = createInitialState({ cwd: dir, width: 60, height: 34, color: false });
    render(s, { color: false, width: 60 }).forEach((line) => expect(visible(line).length).toBeLessThanOrEqual(62));
    for (const token of typeText('booking form too long')) s = handleKey(s, tokenToKey(token), {});
    s = handleKey(s, { name: 's', ch: 's', ctrl: true }, {});
    expect(s.stage).toBe('iterate-result');
    render(s, { color: false, width: 60 }).forEach((line) => expect(visible(line).length).toBeLessThanOrEqual(62));
  });
});
