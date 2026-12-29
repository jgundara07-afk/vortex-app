// Delta Turn A R2 contracts. Written after the pre-code R2 matrix and before implementation.
// Built from Vortex rules. No model lane ran.
import { describe, expect, it } from 'vitest';
import {
  SLICE2_ADVERSARIAL_BRIEFS,
  SLICE2_BRIEFS,
  SLICE2_EVAL_BRIEFS,
  SLICE2_HELD_OUT_BRIEFS,
  aestheticTraitAssertions,
  buildSlice2Options,
  findOption,
  rankAesthetics,
  slice2RuleFailures,
  validateSlice2Catalog,
} from '../src/designLibrary/index.ts';
import { failedRenderedAestheticTraitAssertions, renderedAestheticTraitAssertions } from '../src/designLibrary/aestheticPreviewGate.ts';
import { aestheticPreviewTree } from '../src/designLibrary/aestheticPreviewTree.ts';
import { applyLockedLibrarySelections, unselectedLibraryLeakage } from '../src/compiler/libraryCompile.ts';
import { buildInferenceJson, compileFlow } from '../src/compiler/index.ts';
import type { DesignOption } from '../src/designLibrary/schema.ts';
import type { DesignGraph } from '../src/compiler/types.ts';

const optionById = (id: string): DesignOption => findOption(id)!;

function barberInput(extra: Record<string, unknown> = {}) {
  const answers = {
    idea: 'a calm booking app for a barber shop with open times',
    build: 'a calm booking app for a barber shop with open times',
    who: 'People booking beard trims at one barber shop',
    features: 'Pick a service, see open times and book a slot.',
    look: 'calm, warm paper, no neon',
    success: 'A booking takes under a minute.',
    antiVision: 'No neon, no clutter.',
    skill: 'Beginner',
    time: 'one day',
    name: 'Chair & Comb',
    anythingElseSpecific: 'Nothing else.',
  };
  return { idea: answers.idea, answers, ...extra };
}

describe('R2-03 resolved-style preview trait gate', () => {
  it('asserts resolved style and palette/type/material/forbidden traits for all 50 aesthetics', () => {
    const aesthetics = buildSlice2Options().filter((option) => option.category === 'aesthetics');
    for (const option of aesthetics) {
      const tree = aestheticPreviewTree(option);
      const rendered = renderedAestheticTraitAssertions(option, tree);
      const ids = rendered.map((assertion) => assertion.id);
      for (const required of ['rendered-style', 'palette-roles', 'palette-limit', 'type-stance', 'material-treatment', 'forbidden-trait']) {
        expect(ids, `${option.id} missing ${required}`).toContain(required);
      }
      expect(rendered.filter((assertion) => !assertion.pass), option.id).toEqual([]);
      const all = aestheticTraitAssertions(option);
      for (const required of ['palette-roles', 'palette-limit', 'type-stance', 'material-treatment', 'forbidden-trait']) {
        expect(all.find((assertion) => assertion.id === required)?.pass, `${option.id} trait ${required}`).toBe(true);
      }
      expect(slice2RuleFailures(option), option.id).toEqual([]);
    }
  });

  it('fails when resolved style is removed from the preview tree: pixel grid, editorial columns, brutalist border, hardware panel', () => {
    const cases: Array<[string, (tree: ReturnType<typeof aestheticPreviewTree>) => void, RegExp]> = [
      ['aesthetics:pixel-arcade', (tree) => { if (tree.style) delete tree.style.backgroundSize; }, /rendered-style/],
      ['aesthetics:pixel-arcade', (tree) => {
        const stack = [tree];
        while (stack.length > 0) {
          const item = stack.pop()!;
          if ((item.className ?? '').split(/\s+/).includes('dl-ae-sprite') && item.style) delete item.style.boxShadow;
          if (Array.isArray(item.children)) for (const child of item.children) if (typeof child !== 'string') stack.push(child);
        }
      }, /rendered-style/],
      ['aesthetics:editorial-broadsheet', (tree) => {
        const columns = tree.children?.[0] && typeof tree.children[0] !== 'string' ? tree.children[0].children?.find((node) => typeof node !== 'string' && node.className === 'dl-ae-columns') : null;
        if (columns && typeof columns !== 'string' && columns.style) delete columns.style.gridTemplateColumns;
      }, /rendered-style/],
      ['aesthetics:brutalist-web', (tree) => {
        const inner = tree.children?.[0] && typeof tree.children[0] !== 'string' ? tree.children[0] : null;
        const raw = inner && typeof inner !== 'string' ? inner.children?.find((node) => typeof node !== 'string' && node.dataTrait === 'raw-blocks') : null;
        if (raw && typeof raw !== 'string' && raw.style) delete raw.style.border;
      }, /rendered-style/],
      ['aesthetics:analog-synth', (tree) => { if (tree.style) delete tree.style.backgroundImage; }, /rendered-style/],
    ];
    for (const [id, mutate, pattern] of cases) {
      const option = optionById(id);
      const tree = aestheticPreviewTree(option);
      mutate(tree);
      const failures = failedRenderedAestheticTraitAssertions(option, tree).join(' | ');
      expect(failures, `${id}: ${failures}`).toMatch(pattern);
    }
  });

  it('fails palette role, palette limit, type stance, material treatment and forbidden-trait checks when mutated', () => {
    const pixel = optionById('aesthetics:pixel-arcade');
    const noAccent: DesignOption = { ...pixel, tokens: pixel.tokens.filter((token) => !/^preview-accent:/i.test(token)) };
    expect(slice2RuleFailures(noAccent).join(' | ')).toMatch(/palette-roles/);
    const badLimit: DesignOption = { ...pixel, tokens: pixel.tokens.map((token) => (/^preview-palette-limit:/i.test(token) ? 'preview-palette-limit: 9' : token)) };
    expect(slice2RuleFailures(badLimit).join(' | ')).toMatch(/palette-limit/);
    const bannedTrait: DesignOption = { ...pixel, tokens: [...pixel.tokens, 'finish: photoreal'] };
    expect(slice2RuleFailures(bannedTrait).join(' | ')).toMatch(/forbidden-trait/);
    const noType: DesignOption = { ...pixel, tokens: pixel.tokens.filter((token) => !/^preview-type-stance:/i.test(token)) };
    expect(slice2RuleFailures(noType).join(' | ')).toMatch(/type-stance/);
    const noMaterial: DesignOption = { ...pixel, tokens: pixel.tokens.filter((token) => !/^texture:/i.test(token)) };
    expect(slice2RuleFailures(noMaterial).join(' | ')).toMatch(/material-treatment/);
  });

  it('drops an aesthetic from the quality-gated manifest when it fails its own assertions', () => {
    const options = buildSlice2Options();
    const baseline = validateSlice2Catalog();
    expect(baseline.pass).toBe(true);
    const pixel = optionById('aesthetics:pixel-arcade');
    const broken: DesignOption = { ...pixel, tokens: pixel.tokens.filter((token) => !/^preview-accent:/i.test(token)) };
    const mutated = options.map((option) => (option.id === pixel.id ? broken : option));
    const result = validateSlice2Catalog(mutated);
    expect(result.pass).toBe(false);
    const failing = result.qualityGateFailures.filter((entry) => entry.id === pixel.id);
    expect(failing.length).toBe(1);
    expect(failing[0].failures.join(' | ')).toMatch(/palette-roles/);
    const passed = mutated.filter((option) => !result.qualityGateFailures.some((entry) => entry.id === option.id));
    expect(passed.some((option) => option.id === pixel.id)).toBe(false);
    expect(passed.filter((option) => option.category === 'aesthetics').length).toBe(49);
  });
});

describe('R2-04 ranking proof', () => {
  it('has at least 21 fixtures: 7 named plus at least 14 held-out or adversarial briefs', () => {
    expect(SLICE2_BRIEFS).toHaveLength(7);
    expect(SLICE2_HELD_OUT_BRIEFS.length + SLICE2_ADVERSARIAL_BRIEFS.length).toBeGreaterThanOrEqual(14);
    expect(SLICE2_EVAL_BRIEFS.length).toBeGreaterThanOrEqual(21);
    const ids = new Set(SLICE2_EVAL_BRIEFS.map((brief) => brief.id));
    expect(ids.size).toBe(SLICE2_EVAL_BRIEFS.length);
  });

  it('ranks every fixture with zero leakage and lists every failure by brief', () => {
    let totalRanked = 0;
    let totalLeaks = 0;
    const failures: string[] = [];
    for (const brief of SLICE2_EVAL_BRIEFS) {
      const ranked = rankAesthetics(brief.brief, { bans: brief.bans, limit: 3 });
      expect(ranked.length, brief.id).toBeGreaterThanOrEqual(1);
      if (brief.expectedTop) expect(ranked[0].option.id, `${brief.id}: ${ranked.map((row) => row.option.id).join(', ')}`).toBe(brief.expectedTop);
      for (const row of ranked) {
        totalRanked += 1;
        totalLeaks += row.reason.banFiltering.leaked.length;
        if (row.reason.banFiltering.leaked.length || row.reason.signals.length === 0 || row.reason.traitsMatched.length === 0 || !row.reason.runnerUp || row.reason.summary.length < 25) failures.push(`${brief.id}:${row.option.id}`);
        const haystack = `${row.option.name} ${row.option.distinctTrait} ${row.option.tokens.join(' ')}`.toLowerCase();
        for (const ban of brief.bans) if (haystack.includes(ban.toLowerCase())) failures.push(`${brief.id}:${row.option.id}:leaks ${ban}`);
      }
    }
    expect(failures).toEqual([]);
    expect(totalLeaks).toBe(0);
    expect(totalRanked).toBeGreaterThanOrEqual(30);
  });

  it('shows direction score, runner-up margin and More/Less weight changes in cards and INFERENCE.json', () => {
    const base = compileFlow(barberInput());
    const baseDirections = buildInferenceJson(base.graph).ranking.directions;
    expect(baseDirections).toHaveLength(3);
    for (const direction of baseDirections) {
      expect(Number.isFinite(direction.score), direction.name).toBe(true);
      expect(direction.runnerUp?.margin, direction.name).toBeTypeOf('number');
      expect(Array.isArray(direction.weightChanges), direction.name).toBe(true);
      expect(direction.summary, direction.name).toMatch(/Runner-up:/);
    }
    const weighted = compileFlow(barberInput({ rankingWeights: { 'minimal-utility': 2.5 } }));
    const weightedDirections = buildInferenceJson(weighted.graph).ranking.directions;
    const withWeight = weightedDirections.find((direction) => direction.stylePackId === 'minimal-utility');
    const baseMinimal = baseDirections.find((direction) => direction.stylePackId === 'minimal-utility');
    expect(withWeight, 'minimal-utility direction exists').toBeDefined();
    expect(withWeight!.weightChanges).toEqual([{ trait: 'minimal-utility', delta: 2.5 }]);
    expect(withWeight!.score).toBeCloseTo(baseMinimal!.score + 2.5, 2);
    expect(withWeight!.summary).toMatch(/\+2\.5 minimal-utility/);
    expect(buildInferenceJson(weighted.graph).ranking.weights).toEqual([{ trait: 'minimal-utility', delta: 2.5 }]);
    expect(buildInferenceJson(weighted.graph).ranking.directions.find((direction) => direction.stylePackId === 'minimal-utility')?.weightChanges).toEqual([{ trait: 'minimal-utility', delta: 2.5 }]);
  });
});

describe('R2-05 locked axes compile by replacement or named merge, never silent append', () => {
  const categories: Array<{ category: string; id: string }> = [
    { category: 'typography', id: 'typography:editorial-georgia' },
    { category: 'layouts', id: 'layouts:split-calendar' },
    { category: 'materials', id: 'materials:brushed-metal' },
    { category: 'motion', id: 'motion:instant-cut' },
    { category: 'effects', id: 'effects:hard-offset' },
    { category: 'sound', id: 'sound:silent-default' },
    { category: 'copyVoices', id: 'copyVoices:plain-direct' },
    { category: 'accessibility', id: 'accessibility:contrast-text' },
    { category: 'libraries', id: 'libraries:local-form-kit' },
  ];

  it('applies a locked pick in every Slice 2 category by replace or named merge with no silent append', () => {
    const baseGraph = compileFlow(barberInput()).graph;
    const selections = categories.map(({ id, category }) => {
      const option = optionById(id);
      return { id: option.id, name: option.name, category, trait: option.distinctTrait, locked: true };
    });
    const result = applyLockedLibrarySelections(baseGraph.design, selections);
    expect(result.applied.map((item) => item.category).sort()).toEqual(categories.map((item) => item.category).sort());
    for (const item of result.applied) {
      expect(['replace', 'merge', 'conflict'], item.category).toContain(item.mode);
      expect(item.rule.length, item.category).toBeGreaterThan(4);
      expect(item.category, 'silent append is forbidden').not.toBe('append');
    }
    expect(result.design.typography[0].font).toContain('Newsreader');
    expect(result.design.layout.join(' ')).toMatch(/split|5fr 7fr/);
    expect(result.design.material.join(' ')).toMatch(/brushed|aluminium+horizontal/i);
    expect(result.design.motion.join(' ')).toMatch(/0ms|instant/i);
    expect(result.design.effects.join(' ')).toMatch(/4px 4px 0|hard offset/i);
    expect(result.design.sound.join(' ')).toMatch(/silent|muted/i);
    expect((result.design as DesignGraph & { copyVoice?: unknown }).copyVoice).toBeDefined();
    expect(result.design.accessibility.join(' ')).toMatch(/WCAG 2\.2 AA|4\.5:1/);
    expect(result.design.librarySelections?.some((item) => item.id === 'libraries:local-form-kit')).toBe(true);
  });

  it('compiler outputs agree on preset origin, locked axes and selected ids; unselected options do not leak', () => {
    const selections = categories.map(({ id, category }) => {
      const option = optionById(id);
      return { id: option.id, name: option.name, category, trait: option.distinctTrait, locked: true };
    });
    const { graph } = compileFlow(barberInput({ librarySelections: selections }));
    const inference = buildInferenceJson(graph);
    const designMd = graph.outputs.designMd;
    const architectureMd = graph.outputs.architectureMd;
    const promptMd = graph.outputs.promptMd;
    const inferenceText = graph.outputs.inferenceJson;
    for (const selection of selections) {
      expect(designMd, `DESIGN.md ${selection.id}`).toContain(selection.name);
      expect(architectureMd, `ARCHITECTURE.md ${selection.id}`).toContain(selection.name);
      expect(promptMd, `VORTEX-PROMPT.md ${selection.id}`).toContain(selection.name);
      expect(inferenceText, `INFERENCE.json ${selection.id}`).toContain(selection.id);
    }
    expect(inference.tokens, 'INFERENCE.json tokens').toEqual(graph.design.tokens);
    expect(JSON.stringify(inference.tokens), 'tokens output').toContain(graph.design.tokens[0].hex);
    for (const selection of selections) {
      expect(architectureMd, `ARCHITECTURE effects ${selection.id}`).toContain('4px 4px 0');
      expect(promptMd, `PROMPT effects ${selection.id}`).toContain('4px 4px 0');
      expect(inferenceText, `INFERENCE effects ${selection.id}`).toContain('4px 4px 0');
    }
    const unselected = optionById('layouts:three-pane');
    const unselectedName = unselected.name;
    expect(unselectedLibraryLeakage(graph, buildSlice2Options())).toEqual([]);
    expect(designMd).not.toContain(unselectedName);
    expect(promptMd).not.toContain(unselectedName);
    const mutated = { ...graph, outputs: { ...graph.outputs, promptMd: `${promptMd}\nLeaked: ${unselectedName}` } };
    expect(unselectedLibraryLeakage(mutated, buildSlice2Options()).length).toBeGreaterThan(0);
    expect(inference.ranking).toBeDefined();
  });

  it('records a locked-axis conflict in readback with revert path when two picks fight for the same axis', () => {
    const first = optionById('layouts:split-calendar');
    const second = optionById('layouts:three-pane');
    const base = compileFlow(barberInput()).graph.design;
    const result = applyLockedLibrarySelections(base, [
      { id: first.id, name: first.name, category: 'layouts', trait: first.distinctTrait, locked: true },
      { id: second.id, name: second.name, category: 'layouts', trait: second.distinctTrait, locked: true },
    ]);
    expect(result.conflicts.length).toBeGreaterThan(0);
    expect(result.conflicts[0].resolution).toMatch(/revert|winner|replace/i);
    expect(result.applied.some((item) => item.mode === 'conflict')).toBe(true);
  });
});
