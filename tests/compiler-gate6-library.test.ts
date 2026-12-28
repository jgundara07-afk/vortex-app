// Gate 6 turn 1: library lists, CLI pack output and Pro axes. Deterministic only; no model lane.
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildDirections,
  compileFlow,
  proAxesFor,
  SHIPPED_DOMAIN_PACKS,
  SHIPPED_STYLE_PACK_IDS,
  SHIPPED_STYLE_PACKS,
  STYLE_SPECS,
} from '../src/compiler/index.ts';
import { CORPUS_BRIEFS } from './compiler-gate5.fixtures.ts';

const ROOT = process.cwd();
const LANE_LABEL = 'Built from Vortex rules. No model lane ran.';

function avalancheRealBrief() {
  const brief = JSON.parse(readFileSync(join(ROOT, 'docs', 'dogfood', 'avalanche', 'BRIEF.json'), 'utf8'));
  return { idea: brief.answers.idea, answers: brief.answers, name: brief.name };
}

describe('Gate 6 library and Pro axes', () => {
  it('puts both new packs in the shared lists the app, compiler and CLI use', () => {
    expect(SHIPPED_DOMAIN_PACKS).toContain('campaign-outreach');
    expect(SHIPPED_STYLE_PACK_IDS).toContain('avalanche-ink');
    expect(SHIPPED_STYLE_PACKS).toContain('avalanche-ink');
    expect(STYLE_SPECS.some((spec) => spec.id === 'avalanche-ink' && spec.maxUiColors === 3)).toBe(true);
    // Every deep style spec is in the shipped id list without a per-project edit.
    for (const spec of STYLE_SPECS) expect(SHIPPED_STYLE_PACK_IDS).toContain(spec.id);
  });

  it('lists both packs from the real CLI command with the lane-off label', () => {
    const out = execFileSync(process.execPath, [join(ROOT, 'bin', 'vortex.mjs'), 'packs', '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 40000,
    });
    const payload = JSON.parse(out.trim()) as {
      lane: string;
      laneLabel: string;
      domainPacks: Array<{ id: string; description: string }>;
      stylePacks: Array<{ id: string; maxUiColors: number | null; colours: string[] }>;
    };
    expect(payload.lane).toBe('off');
    expect(payload.laneLabel).toBe(LANE_LABEL);
    expect(payload.domainPacks.map((p) => p.id)).toEqual([...SHIPPED_DOMAIN_PACKS]);
    expect(payload.domainPacks.find((p) => p.id === 'campaign-outreach')?.description).toContain('follow-up planning');
    expect(payload.stylePacks.map((p) => p.id)).toEqual([...SHIPPED_STYLE_PACK_IDS]);
    const ink = payload.stylePacks.find((p) => p.id === 'avalanche-ink');
    expect(ink?.maxUiColors).toBe(3);
    expect(ink?.colours).toEqual(['#EDE6D6', '#121212', '#1B4D6B']);
  });

  it('derives directions and Pro axes from the shipped values for the real Avalanche brief', () => {
    const { graph, lint } = compileFlow(avalancheRealBrief());
    expect(graph.domainPackIds).toEqual(['campaign-outreach']);
    expect(graph.stylePackIds).toEqual(['avalanche-ink']);
    expect(lint.pass).toBe(true);
    const { directions } = buildDirections(graph);
    expect(directions).toHaveLength(3);
    expect(directions.filter((d) => d.stylePackId === 'avalanche-ink')).toHaveLength(1);
    expect(new Set(directions.map((d) => d.stylePackId)).size).toBe(3);
    const pro = proAxesFor(graph.design);
    expect(pro.packId).toBe('avalanche-ink');
    expect(pro.axes.find((a) => a.id === 'colour-limit')?.value).toEqual(['Maximum 3 UI colours: #EDE6D6, #121212, #1B4D6B']);
    expect(pro.hidden).not.toContain('colour-limit');
    const generic = compileFlow(CORPUS_BRIEFS.find((b) => b.id === 'pipeline-job-search')!.input);
    expect(proAxesFor(generic.graph.design).axes.some((a) => a.id === 'colour-limit')).toBe(false);
  });
});
