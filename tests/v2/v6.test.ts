import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/v3/extract.ts';
import type { Session } from '../../src/v3/schema.ts';
import { STACKS } from '../../src/v3/stacks.ts';
import { compileV2, scopeLabels } from '../../src/v2/compileV2.ts';
import { inferLocal, sessionFromInfer } from '../../src/v2/infer.ts';
import { V2_CARDS, resolveCardTokens } from '../../src/v2/refcards.ts';
import { guessCategory, rankLibrary } from '../../src/v2/rank.ts';
import { advanceRun, buildRun, runStill, type RunEvent, type RunState } from '../../src/v2/run.ts';
import {
  applySkillOptEvent,
  bestLearnedStack,
  cardLearnedReason,
  cardLearnedScore,
  emptySkillOpt,
  stackLearnedReason,
} from '../../src/v2/skillopt.ts';
import { loadSkillOpt, recordSkillOptEvent, resetSkillOpt } from '../../src/v2/skilloptStore.ts';

const BARBER = EXAMPLES[0].text;
const MUSIC = 'A music app with playlists, albums and streaming for independent artists.';

function barber(): { session: Session; compiled: ReturnType<typeof compileV2> } {
  const session = sessionFromInfer(BARBER, inferLocal(BARBER));
  return { session, compiled: compileV2(session, 4) };
}

function step(run: RunState, event: RunEvent, session: Session, compiled: ReturnType<typeof compileV2>, second = 0): RunState {
  return advanceRun(run, event, session, compiled, new Date(2026, 11, 25, 10, 0, second));
}

describe('v6 SkillOpt: local learned scores in .vortex/', () => {
  it('learns a card score from picks, mixes, summary edits and send-backs, and names the signal', () => {
    let state = emptySkillOpt();
    state = applySkillOptEvent(state, { type: 'pick', cardId: 'deezer', ideaCategory: 'music' });
    state = applySkillOptEvent(state, { type: 'pick', cardId: 'deezer', ideaCategory: 'music' });
    state = applySkillOptEvent(state, { type: 'mix', cardId: 'deezer', ideaCategory: 'music' });
    state = applySkillOptEvent(state, { type: 'summary-edit', cardId: 'deezer', stackId: 'local-web', ideaCategory: 'music' });
    state = applySkillOptEvent(state, { type: 'send-back', cardId: 'deezer', stackId: 'local-web', ideaCategory: 'music' });

    expect(state.totalEvents).toBe(5);
    expect(state.cards.deezer.picks).toBe(2);
    expect(state.cards.deezer.clicks).toBe(2);
    expect(state.cards.deezer.mixes).toBe(1);
    expect(state.cards.deezer.edits).toBe(1);
    expect(state.cards.deezer.sendBacks).toBe(1);
    expect(state.stacks['local-web'].edits).toBe(1);
    expect(state.stacks['local-web'].sendBacks).toBe(1);
    expect(cardLearnedScore(state, 'deezer', 'music')).toBeGreaterThan(0);
    expect(cardLearnedReason(state, 'deezer', 'music')).toBe('picked twice for music ideas');
    expect(cardLearnedScore(state, 'deezer', 'booking')).toBeGreaterThan(0);
    expect(cardLearnedScore(state, 'unknown-card', 'music')).toBe(0);
    expect(cardLearnedReason(state, 'unknown-card', 'music')).toBe('');
  });

  it('moves card A up on screen 2 ranking after picking A over B for music ideas', () => {
    const baseline = rankLibrary(MUSIC, ['music', 'share']);
    const target = baseline.find((entry, index) => index > 0 && entry.card.category === 'music') ?? baseline[1];
    const beforeRank = baseline.find((entry) => entry.card.id === target.card.id)?.rank ?? 0;
    let state = emptySkillOpt();
    state = applySkillOptEvent(state, { type: 'pick', cardId: target.card.id, ideaCategory: guessCategory(MUSIC) });
    state = applySkillOptEvent(state, { type: 'pick', cardId: target.card.id, ideaCategory: guessCategory(MUSIC) });

    const after = rankLibrary(MUSIC, ['music', 'share'], undefined, state);
    const hit = after.find((entry) => entry.card.id === target.card.id);
    expect(hit).toBeTruthy();
    expect(hit!.rank).toBeLessThan(beforeRank);
    expect(hit!.learnedReason).toBe('picked twice for music ideas');
    expect(hit!.reasons[0]).toBe('picked twice for music ideas');

    const plain = rankLibrary(MUSIC, ['music', 'share']);
    expect(plain.find((entry) => entry.card.id === target.card.id)?.learnedReason).toBe('');
  });

  it('learns stack swaps and picks, explains the signal and recommends the learned stack', () => {
    let state = emptySkillOpt();
    state = applySkillOptEvent(state, { type: 'stack-swap', stackId: 'hosted-web', ideaCategory: 'booking' });
    state = applySkillOptEvent(state, { type: 'stack-swap', stackId: 'hosted-web', ideaCategory: 'booking' });
    state = applySkillOptEvent(state, { type: 'stack-tool-remove', stackId: 'hosted-web', ideaCategory: 'booking' });
    state = applySkillOptEvent(state, { type: 'stack-tool-add', stackId: 'hosted-web', ideaCategory: 'booking' });
    expect(state.stacks['hosted-web'].swaps).toBe(2);
    expect(state.stacks['hosted-web'].toolChanges).toBe(2);
    expect(stackLearnedReason(state, 'hosted-web', 'booking')).toBe('swapped in twice for booking ideas');
    const ids = STACKS.map((stack) => stack.id);
    expect(bestLearnedStack(state, 'booking', ids)?.id).toBe('hosted-web');
    expect(bestLearnedStack(state, 'music', ids)).toBeNull();
  });

  it('saves plain readable JSON inside .vortex/ and survives a reload; reset clears it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-skillopt-test-'));
    const file = join(dir, '.vortex', 'skillopt.json');
    try {
      recordSkillOptEvent({ type: 'pick', cardId: 'booksy', ideaCategory: 'booking' }, file);
      recordSkillOptEvent({ type: 'mix', cardId: 'booksy', ideaCategory: 'booking' }, file);
      const text = readFileSync(file, 'utf8');
      expect(text).toContain('\n  "cards": {');
      const parsed = JSON.parse(text) as { version: number; cards: { booksy: { picks: number; mixes: number } } };
      expect(parsed.version).toBe(1);
      expect(parsed.cards.booksy.picks).toBe(1);
      expect(parsed.cards.booksy.mixes).toBe(1);
      expect(loadSkillOpt(file).cards.booksy.mixes).toBe(1);

      const reset = resetSkillOpt(file);
      expect(reset.totalEvents).toBe(0);
      expect(reset.cards).toEqual({});
      expect(loadSkillOpt(file).cards).toEqual({});
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('v6 folded-in fixes', () => {
  it('checkpoint still is a readable code still of the files written so far', () => {
    const { session, compiled } = barber();
    let run = buildRun(session, compiled);
    for (let i = 0; i < 20 && run.status === 'running'; i += 1) run = step(run, { type: 'tick' }, session, compiled, i);
    expect(run.status).toBe('waiting');
    const still = runStill(run, session);
    expect(still?.codeFiles.length).toBeGreaterThan(1);
    const main = still?.codeFiles.find((file) => file.file === 'app/page.tsx');
    expect(main).toBeTruthy();
    expect(main!.lines.some((line) => line.includes('<main class='))).toBe(true);
    expect(main!.lines.some((line) => line.includes('<h1>'))).toBe(true);
    expect(main!.lines.some((line) => line.startsWith('+'))).toBe(false);
    expect(still?.codeFiles.some((file) => file.file === 'styles/tokens.css')).toBe(true);
  });

  it('uses one linter count everywhere: 11 checks in compile, done item and run narration', () => {
    const { session, compiled } = barber();
    expect(compiled.lintChecks).toBe(11);
    expect(compiled.lintPassed).toBe(11);
    expect(compiled.lintFailed).toEqual([]);
    const run = buildRun(session, compiled);
    expect(run.done.find((item) => item.id === 'accept')?.detail).toBe('Compiled prompt passed 11/11 checks.');
    const started = step(run, { type: 'tick' }, session, compiled, 1);
    expect(started.current.happened).toBe('Run started. The prompt passed 11 of 11 checks.');
  });

  it('scope names the real first action; generic scope is asked, not written into a run', () => {
    const { session, compiled } = barber();
    expect(compiled.prompt).not.toContain('Capture the main thing');
    expect(compiled.prompt).not.toMatch(/main task/i);
    expect(compiled.prompt).toContain('Book a cut and pay a deposit from their phone');
    expect(scopeLabels(session)).toContain('Payments');

    const raw = 'A simple reading list for my book club to track books we read';
    const local = inferLocal(raw);
    const readSession = sessionFromInfer(raw, local);
    const readPrompt = compileV2(readSession, 5).prompt;
    expect(readPrompt).not.toContain('Capture the main thing');
    expect(readPrompt).not.toContain('The main task');
    expect(readPrompt).toContain('Track books we read');
    const run = buildRun(readSession, compileV2(readSession, 5));
    expect(run.done.find((item) => item.id === 'scope')?.detail).not.toContain('The main task');

    const vague = inferLocal('An app');
    expect(vague.questions.some((question) => question.id === 'scope')).toBe(true);
    expect(vague.questions.some((question) => question.id === 'name')).toBe(true);
  });

  it('keeps ground, surface and ink as three separate real values for every card', () => {
    for (const card of V2_CARDS) {
      const tokens = resolveCardTokens(card.id);
      expect(tokens.ground.toLowerCase()).not.toBe(tokens.surface.toLowerCase());
      expect(tokens.ink.toLowerCase()).not.toBe(tokens.ground.toLowerCase());
      expect(tokens.ink.toLowerCase()).not.toBe(tokens.surface.toLowerCase());
      expect(tokens.ink.toLowerCase()).not.toBe('#000000');
    }
    const sample = V2_CARDS.find((card) => card.id === 'notion');
    expect(sample).toBeTruthy();
    expect(resolveCardTokens('notion').ground.toLowerCase()).not.toBe(resolveCardTokens('notion').surface.toLowerCase());
  });
});
