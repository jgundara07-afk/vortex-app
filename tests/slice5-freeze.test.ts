import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { doctorChecks } from '../src/v13/adapters.ts';
import { nextMoves, runBuild, type BuildCtx } from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, TASTE_CARDS, buildDesignMd, defaultPicks, scoreRubric } from '../src/v2/designEngine.ts';

function tempDir(prefix = 'vortex-slice5-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function ctxFor(idea: string, features: string): BuildCtx {
  const picks = defaultPicks(idea);
  const rubric = scoreRubric(picks);
  const answers = { ...SAMPLE_ANSWERS, idea, features };
  return {
    idea, answers, readback: `You want to build ${idea}.`, designMd: buildDesignMd(idea, picks, answers),
    clarity: {}, selectedTaste: TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id)).map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
    plan: `Build the first working screen for ${idea}.`, nextSteps: ['One', 'Two', 'Three'],
  };
}

describe('V14 slice 5 freeze: doctor rows and real ranked plan gaps', () => {
  it('doctor has PASS, MISSING and BLOCKED rows with a fix line for node, folder, lanes, design file, snapshots and last turn', () => {
    const home = tempDir('vortex-s5-home-');
    const cwd = tempDir('vortex-s5-cwd-');
    const fresh = doctorChecks({ cwd, home, version: 'v24.22.1' });
    for (const check of fresh) {
      expect(['PASS', 'MISSING', 'BLOCKED']).toContain(check.status);
      expect(check.fix.length).toBeGreaterThan(3);
      expect(check.pass).toBe(check.status === 'PASS');
    }
    expect(fresh.find((check) => check.name === 'Build folder')?.status).toBe('PASS');
    expect(fresh.find((check) => check.name === 'Design file (.vortex/DESIGN.md)')?.status).toBe('MISSING');
    expect(fresh.find((check) => check.name === 'Snapshot folder (.vortex/snapshots)')?.status).toBe('MISSING');
    expect(fresh.find((check) => check.name === 'Last turn')?.status).toBe('MISSING');
    for (const lane of ['OpenCode', 'Claude Code', 'Codex', 'Freebuff']) {
      const row = fresh.find((check) => check.name.startsWith(`CLI lane: ${lane}`));
      expect(row).toBeTruthy();
      expect(['PASS', 'MISSING']).toContain(row?.status);
      expect(row?.fix).toMatch(/Install:|No fix needed\./);
    }
    const old = doctorChecks({ cwd, home, version: 'v20.11.0' });
    expect(old[0].status).toBe('BLOCKED');
    const missing = doctorChecks({ cwd: join(cwd, 'not-a-folder'), home, version: 'v24.22.1' });
    expect(missing.find((check) => check.name === 'Build folder')?.status).toBe('BLOCKED');

    mkdirSync(join(cwd, '.vortex', 'snapshots', 'turn-001'), { recursive: true });
    writeFileSync(join(cwd, '.vortex', 'DESIGN.md'), '# design\n', 'utf8');
    writeFileSync(join(cwd, '.vortex', 'history.json'), JSON.stringify({ turns: [
      { turn: 'turn-001', snapshotId: 'snap-1', lane: 'stub', labeled: true, status: 'done', filesChanged: 4 },
      { turn: 'turn-002', snapshotId: 'snap-2', lane: 'stub', labeled: true, status: 'done', filesChanged: 2, editTurn: true },
    ] }), 'utf8');
    const ready = doctorChecks({ cwd, home, version: 'v24.22.1' });
    expect(ready.find((check) => check.name === 'Design file (.vortex/DESIGN.md)')?.status).toBe('PASS');
    expect(ready.find((check) => check.name === 'Snapshot folder (.vortex/snapshots)')?.detail).toContain('turn-001');
    const last = ready.find((check) => check.name === 'Last turn');
    expect(last?.status).toBe('PASS');
    expect(last?.detail).toContain('turn-002');
    expect(last?.detail).toContain('edit turn');

    writeFileSync(join(cwd, '.vortex', 'history.json'), '{not json', 'utf8');
    const bad = doctorChecks({ cwd, home, version: 'v24.22.1' });
    expect(bad.find((check) => check.name === 'Last turn')?.status).toBe('BLOCKED');
  });

  it('next moves lists up to three real plan-item gaps and does not count the echoed plan copy as code', async () => {
    const idea = 'a private galaxy music library that catalogues my own lossless files, shows where each metadata field came from, and tells me which files are fake lossless';
    const ctx = ctxFor(idea, 'Catalogue my own lossless files, show where each metadata field came from, tell me which files are fake lossless, play tracks, search by artist and album.');
    const dir = tempDir('vortex-s5-moves-');
    mkdirSync(join(dir, '.vortex'), { recursive: true });
    writeFileSync(join(dir, '.vortex', 'DESIGN.md'), String(ctx.designMd), 'utf8');
    const build = await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0 });
    expect(build.ok).toBe(true);
    const moves = nextMoves({ projectDir: dir, ctx }).moves;
    expect(moves).toHaveLength(3);
    expect(moves.map((move) => move.gap)).toEqual(['plan item with no code', 'plan item with no code', 'plan item with no code']);
    expect(moves[0].title).toBe('Build the plan item: Catalogue my own lossless files');
    expect(moves[1].title).toBe('Build the plan item: show where each metadata field came from');
    expect(moves[2].title).toBe('Build the plan item: tell me which files are fake lossless');
    expect(moves.every((move) => move.why.includes('no file in the folder mentions it yet'))).toBe(true);
    expect(existsSync(join(dir, 'index.html'))).toBe(true);
    expect(readFileSync(join(dir, 'index.html'), 'utf8')).toContain('catalogues my own lossless files');
  });
});
