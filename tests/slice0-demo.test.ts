import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runBuild, type BuildCtx } from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, TASTE_CARDS, buildDesignMd, defaultPicks, scoreRubric } from '../src/v2/designEngine.ts';
import { DEMO_BUILD_DIFF, DEMO_EDIT_DIFF, diffCounts } from '../src/v2/demoFixtures.ts';

function ctxFor(): BuildCtx {
  const picks = defaultPicks(SAMPLE_ANSWERS.idea);
  const rubric = scoreRubric(picks);
  return {
    idea: SAMPLE_ANSWERS.idea,
    answers: { ...SAMPLE_ANSWERS },
    readback: 'PLAN COPY ECHO must not appear in the built page.',
    designMd: buildDesignMd(SAMPLE_ANSWERS.idea, picks, SAMPLE_ANSWERS),
    clarity: {},
    selectedTaste: TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id)).map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
    plan: `Build the first working screen for ${SAMPLE_ANSWERS.idea}.`,
    nextSteps: ['One', 'Two', 'Three'],
  };
}

describe('V14 slice 0: demo diff counts match real stub data and the stub does not echo plan copy', () => {
  it('uses the real diff of one stub build turn and one stub edit turn, and writes no plan copy into the page', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-s0-'));
    mkdirSync(join(dir, '.vortex'), { recursive: true });
    const ctx = ctxFor();
    writeFileSync(join(dir, '.vortex', 'DESIGN.md'), String(ctx.designMd), 'utf8');

    const first = await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    expect(first.ok).toBe(true);
    expect(first.diff?.filesChanged).toBe(DEMO_BUILD_DIFF.filesChanged);
    expect(first.diff?.diffLines).toBe(DEMO_BUILD_DIFF.diffLines);
    expect([...(first.diff?.added ?? []), ...(first.diff?.changed ?? []), ...(first.diff?.removed ?? [])].sort()).toEqual(
      [...DEMO_BUILD_DIFF.added, ...DEMO_BUILD_DIFF.changed, ...DEMO_BUILD_DIFF.removed].sort(),
    );
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    expect(html).not.toContain('PLAN COPY ECHO');
    expect(html).toContain('Your list');

    const edit = await runBuild({ projectDir: dir, lane: 'stub', ctx: { ...ctx, sentPrompt: 'edit turn' }, edit: { dump: 'd', delta: [] }, delayMs: 0 });
    expect(edit.ok).toBe(true);
    expect(edit.diff?.filesChanged).toBe(DEMO_EDIT_DIFF.filesChanged);
    expect(edit.diff?.diffLines).toBe(DEMO_EDIT_DIFF.diffLines);
    expect(edit.diff?.changed).toEqual(DEMO_EDIT_DIFF.changed);
  });

  it('counts files from the list and never invents diff lines when no diff was measured', () => {
    expect(diffCounts(null)).toEqual({ files: 0, lines: null });
    expect(diffCounts({ changed: ['a', 'b'] })).toEqual({ files: 2, lines: null });
    expect(diffCounts({ filesChanged: 2, added: [], changed: ['a', 'b'], removed: [], diffLines: 49 })).toEqual({ files: 2, lines: 49 });
  });
});
