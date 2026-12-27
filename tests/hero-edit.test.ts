import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  AGENT_NAMES, EXAMPLE_DUMP, EXAMPLE_REACTIONS, NEXT_FILE, REACTIONS, SENT_FILE,
  composeSentPrompt, deriveAgentBoard, hashProject, lintSentPrompt, nextMoves, queueNextMove, readHistory,
  restoreSnapshot, runBuild, splitDump, type BuildCtx,
} from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, TASTE_CARDS, buildDesignMd, defaultPicks, scoreRubric } from '../src/v2/designEngine.ts';

function project(): string {
  const dir = mkdtempSync(join(tmpdir(), 'vortex-hero-test-'));
  writeFileSync(join(dir, 'README.md'), '# My project\n', 'utf8');
  return dir;
}

function makeCtx(): BuildCtx {
  const picks = defaultPicks(SAMPLE_ANSWERS.idea);
  const rubric = scoreRubric(picks);
  return {
    idea: SAMPLE_ANSWERS.idea, answers: { ...SAMPLE_ANSWERS },
    designMd: buildDesignMd(SAMPLE_ANSWERS.idea, picks, SAMPLE_ANSWERS),
    readback: 'You want a private galaxy music library for yourself.',
    clarity: { clear: 'Private music library.', vague: 'Dark galaxy look.', missing: 'Import ten albums and reopen.' },
    selectedTaste: TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id)).map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
    plan: 'Build the first working screen for the private galaxy music library.',
    nextSteps: ['Step one', 'Step two', 'Step three'],
  };
}

function readyProject(): { dir: string; ctx: BuildCtx } {
  const dir = project();
  const ctx = makeCtx();
  mkdirSync(join(dir, '.vortex'), { recursive: true });
  writeFileSync(join(dir, '.vortex', 'DESIGN.md'), String(ctx.designMd), 'utf8');
  return { dir, ctx };
}

describe('V14 slice 4 ending, next moves and edit turn', () => {
  it('ending screen has the eight exact agent boxes and honest states on a fresh folder', () => {
    const dir = project();
    const board = deriveAgentBoard({ projectDir: dir });
    expect(board.ok).toBe(true);
    expect(board.agents.map((agent) => agent.name)).toEqual(AGENT_NAMES);
    expect(board.agents.map((agent) => agent.name)).toEqual(['Interviewer', 'Reference hunter', 'Architect', 'Design', 'Spec writer', 'Critic', 'Builder', 'Reviewer']);
    expect(board.fileCount).toBe(1);
    const states = board.agents.map((agent) => agent.state);
    expect(states).toContain('skipped');
    expect(states).toContain('waiting');
    expect(states).not.toContain('done');
    expect(states).not.toContain('working');
    expect(states).not.toContain('failed');
    for (const agent of board.agents) {
      expect(agent.line.length).toBeGreaterThan(10);
      expect(agent.line).not.toContain('%');
      expect(agent.line).not.toContain('✓');
    }
    expect(board.agents.find((agent) => agent.name === 'Builder')?.state).toBe('waiting');
    expect(board.agents.find((agent) => agent.name === 'Reviewer')?.line).toContain('Skipped:');
    expect(board.lastWrite.length).toBeGreaterThan(10);
  });

  it('ending screen reads real done, working, failed and skipped states from the folder', async () => {
    const { dir, ctx } = readyProject();
    await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    const doneBoard = deriveAgentBoard({ projectDir: dir, ctx });
    expect(doneBoard.agents.every((agent) => agent.state === 'done')).toBe(true);
    expect(doneBoard.agents.find((agent) => agent.name === 'Builder')?.line).toContain('Wrote 4 files');
    expect(doneBoard.agents.find((agent) => agent.name === 'Reviewer')?.line).toContain('check.mjs: check ok');
    expect(doneBoard.fileCount).toBe(5);

    const failDir = project();
    const failed = await runBuild({
      projectDir: failDir, lane: 'custom', ctx,
      customCommand: `${process.execPath} -e "process.exit(1)"`, delayMs: 0,
    });
    expect(failed.ok).toBe(false);
    const failBoard = deriveAgentBoard({ projectDir: failDir, ctx });
    expect(failBoard.agents.find((agent) => agent.name === 'Builder')?.state).toBe('failed');
    expect(failBoard.agents.find((agent) => agent.name === 'Builder')?.line).toContain('exited with code 1');
    expect(failBoard.agents.find((agent) => agent.name === 'Reviewer')?.state).toBe('skipped');
    expect(failBoard.agents.find((agent) => agent.name === 'Reviewer')?.line).toContain('Skipped:');

    const runDir = project();
    const controller = new AbortController();
    const pending = runBuild({
      projectDir: runDir, lane: 'custom', ctx, signal: controller.signal,
      customCommand: `${process.execPath} -e "setInterval(() => {}, 200)"`, delayMs: 0,
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    const liveBoard = deriveAgentBoard({ projectDir: runDir, ctx });
    expect(liveBoard.agents.find((agent) => agent.name === 'Builder')?.state).toBe('working');
    expect(liveBoard.agents.find((agent) => agent.name === 'Reviewer')?.state).toBe('waiting');
    controller.abort();
    await pending;
  });

  it('ending screen CSS uses 200-300ms cubic-bezier(.2,.8,.2,1) motion, one moving element, and reduced motion', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'v2', 'slice4.css'), 'utf8');
    expect(css).toContain('cubic-bezier(.2, .8, .2, 1)');
    expect(css).toContain('240ms');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('animation: none !important');
    expect(css.match(/@keyframes s4-pulse/g)).toHaveLength(1);
    // No artificial stagger delays on the agent boxes.
    expect(css).not.toMatch(/\.s4-agent[^{]*\{[^}]*animation-delay/);
    expect(css).not.toContain('nth-child');
  });

  it('next moves are ranked, capped at three, and a fresh folder never shows a failing test move', async () => {
    const fresh = project();
    const freshMoves = nextMoves({ projectDir: fresh });
    expect(freshMoves.moves.length).toBeGreaterThan(0);
    expect(freshMoves.moves.length).toBeLessThanOrEqual(3);
    expect(freshMoves.moves[0].title).toBe('Build the first screen');
    expect(freshMoves.moves[0].gap).toBe('missing screen');
    expect(freshMoves.moves.every((move) => !/failing/i.test(`${move.title} ${move.why}`))).toBe(true);
    expect(freshMoves.moves.map((move) => move.rank)).toEqual(freshMoves.moves.map((_, index) => index + 1));

    const failDir = project();
    const ctx = makeCtx();
    await runBuild({ projectDir: failDir, lane: 'custom', ctx, customCommand: `${process.execPath} -e "process.exit(1)"`, delayMs: 0 });
    const failMoves = nextMoves({ projectDir: failDir, ctx });
    expect(failMoves.moves[0].gap).toBe('failing test');
    expect(failMoves.moves[0].title).toBe('Fix the failing check from turn-001');
    expect(failMoves.moves[0].why).toContain('exited with code 1');

    const gapDir = project();
    writeFileSync(join(gapDir, 'index.html'), '<main></main>\n', 'utf8');
    writeFileSync(join(gapDir, 'styles.css'), ':root {}\n', 'utf8');
    writeFileSync(join(gapDir, 'app.js'), '// ok\n', 'utf8');
    writeFileSync(join(gapDir, 'check.mjs'), 'console.log("check ok");\n', 'utf8');
    const designMoves = nextMoves({ projectDir: gapDir });
    expect(designMoves.moves.some((move) => move.gap === 'unset design value')).toBe(true);
    expect(designMoves.moves.find((move) => move.gap === 'unset design value')?.why).toContain('.vortex/DESIGN.md');

    const { dir, ctx: readyCtx } = readyProject();
    await runBuild({ projectDir: dir, lane: 'stub', ctx: readyCtx, delayMs: 0 });
    const planMoves = nextMoves({ projectDir: dir, ctx: readyCtx });
    expect(planMoves.moves.length).toBeGreaterThan(0);
    expect(planMoves.moves[0].gap).toBe('plan item with no code');
    expect(planMoves.moves[0].why).toContain('no file in the folder mentions it yet');
    expect(existsSync(join(dir, 'index.html'))).toBe(true);
  });

  it('one click queues a next move into the next build turn prompt and the prompt carries the move', async () => {
    const { dir, ctx } = readyProject();
    await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    const move = nextMoves({ projectDir: dir, ctx }).moves[0];
    const queued = queueNextMove(dir, move);
    expect(queued.ok).toBe(true);
    expect(queued.path).toBe(NEXT_FILE);
    expect(readFileSync(join(dir, NEXT_FILE), 'utf8')).toContain(move.promptLine);
    const result = await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    expect(result.ok).toBe(true);
    const prompt = readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8');
    expect(prompt).toContain('## Next move chosen by the person');
    expect(prompt).toContain(move.promptLine);
    expect(existsSync(join(dir, NEXT_FILE))).toBe(false);
  });

  it('splits one dump into ordered parts and supports one reaction per part', () => {
    const parts = splitDump(EXAMPLE_DUMP);
    expect(parts).toHaveLength(5);
    expect(parts.map((part) => part.id)).toEqual(['part-1', 'part-2', 'part-3', 'part-4', 'part-5']);
    expect(parts[0].text).toBe('Keep the purple accent and the Space Grotesk font.');
    expect(parts[4].text).toBe('Drop the sample panel paragraph.');
    expect(REACTIONS).toEqual(['keep', 'bigger', 'calmer', 'different', 'drop']);
    expect(Object.values(EXAMPLE_REACTIONS).sort()).toEqual([...REACTIONS].sort());
    expect(splitDump('   ')).toEqual([]);
  });

  it('delta cards name change, target file or design value, and what will not change', async () => {
    const { dir, ctx } = readyProject();
    await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    const parts = splitDump(EXAMPLE_DUMP);
    const composed = composeSentPrompt({ projectDir: dir, dump: EXAMPLE_DUMP, selectedIds: parts.map((part) => part.id), reactions: EXAMPLE_REACTIONS });
    expect(composed.ok).toBe(true);
    expect(composed.deltas).toHaveLength(5);
    expect(composed.deltas.map((delta) => delta.reaction)).toEqual(['keep', 'bigger', 'calmer', 'different', 'drop']);
    for (const delta of composed.deltas) {
      expect(delta.change.length).toBeGreaterThan(10);
      expect(delta.unchanged.length).toBeGreaterThan(10);
      expect(delta.targetFile.length).toBeGreaterThan(2);
      expect(existsSync(join(dir, delta.targetFile))).toBe(true);
    }
    const keep = composed.deltas[0];
    expect(keep.targetFile).toBe('.vortex/DESIGN.md');
    expect(keep.targetLabel).toContain('accent #A855F7');
    expect(keep.targetLabel).toContain('font Space Grotesk');
    expect(composed.deltas[1].targetFile).toBe('styles.css');
    expect(composed.deltas[3].targetFile).toBe('index.html');
    expect(existsSync(join(dir, SENT_FILE))).toBe(true);
    expect(readFileSync(join(dir, SENT_FILE), 'utf8')).toBe(composed.prompt);
    expect(composed.path).toBe(SENT_FILE);
  });

  it('the sent prompt linter passes when every claim exists and fails on a claim that does not', async () => {
    const { dir, ctx } = readyProject();
    await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    const parts = splitDump(EXAMPLE_DUMP);
    const composed = composeSentPrompt({ projectDir: dir, dump: EXAMPLE_DUMP, selectedIds: parts.map((part) => part.id), reactions: EXAMPLE_REACTIONS });
    expect(composed.linter?.ok).toBe(true);
    expect(composed.linter?.total).toBe(5);
    expect(composed.linter?.passed).toBe(5);
    expect(composed.linter?.summary).toBe('5 of 5 claims point at something that exists.');
    expect(composed.prompt).toContain('- Target: styles.css');
    expect(composed.prompt).toContain('- Target: .vortex/DESIGN.md (accent #A855F7, font Space Grotesk)');

    const missingFile = lintSentPrompt(dir, '# edit\n- Target: src/does-not-exist.tsx\n');
    expect(missingFile.ok).toBe(false);
    expect(missingFile.failures[0].reason).toContain('does not exist in the folder');
    const missingValue = lintSentPrompt(dir, '# edit\n- Target: .vortex/DESIGN.md (accent #000000)\n');
    expect(missingValue.ok).toBe(false);
    expect(missingValue.failures[0].reason).toContain('has no accent #000000');
  });

  it('REQUIRED: an edit turn keeps a delta in history and Undo restores every file hash by snapshot', async () => {
    const { dir, ctx } = readyProject();
    const first = await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    expect(first.ok).toBe(true);
    const parts = splitDump(EXAMPLE_DUMP);
    const composed = composeSentPrompt({ projectDir: dir, dump: EXAMPLE_DUMP, selectedIds: parts.map((part) => part.id), reactions: EXAMPLE_REACTIONS });
    expect(composed.ok).toBe(true);
    const beforeTurn2 = hashProject(dir);
    const edit = await runBuild({
      projectDir: dir, lane: 'stub', ctx: { ...ctx, editTurn: true, sentPrompt: composed.prompt }, delayMs: 0,
      edit: { dump: EXAMPLE_DUMP, delta: composed.deltas.map((delta) => delta.change) },
    });
    expect(edit.ok).toBe(true);
    expect(edit.manifest?.turn).toBe('turn-002');
    expect(edit.diff?.filesChanged).toBe(2);
    expect(edit.diff?.changed.sort()).toEqual(['index.html', 'styles.css']);
    const prompt = readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8');
    expect(prompt).toContain('## Edit turn from .vortex/SENT.md');
    expect(prompt).toContain('Make bigger in styles.css');
    const history = readHistory(dir);
    const turn2 = history.find((entry) => entry.turn === 'turn-002');
    expect(turn2?.editTurn).toBe(true);
    expect(turn2?.sentPath).toBe(SENT_FILE);
    expect(turn2?.delta).toHaveLength(5);
    expect(turn2?.filesChanged).toBe(2);
    expect(turn2?.screenshots).toBe('snapshot before + files after');
    // Simulate a live agent edit after the turn, then Undo by hash.
    writeFileSync(join(dir, 'index.html'), `${readFileSync(join(dir, 'index.html'), 'utf8')}<!-- agent edit -->\n`, 'utf8');
    writeFileSync(join(dir, 'agent-extra.txt'), 'extra\n', 'utf8');
    const restore = restoreSnapshot(dir, 'turn-002');
    expect(restore.ok).toBe(true);
    expect(restore.mismatches).toEqual([]);
    expect(restore.restored).toBe(Object.keys(beforeTurn2).length);
    expect(restore.verified).toBe(Object.keys(beforeTurn2).length);
    expect(hashProject(dir)).toEqual(beforeTurn2);
    expect(existsSync(join(dir, 'agent-extra.txt'))).toBe(false);
  });
});
