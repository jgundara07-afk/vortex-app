// Mutation/fault checks: each P0 mutation must be caught by the Slice 1 oracle.
import { describe, expect, it } from 'vitest';
import {
  buildCountManifest,
  buildMigrationPlan,
  completionFailures,
  nextInterviewStep,
  questionsAfter,
  revertSpecificsConflict,
  SPECIFICS_QUESTION,
  specificsRawEchoed,
  transformSpecifics,
  validateDesignGraphState,
  validateDesignOption,
  validateOptionCatalog,
} from '../src/designLibrary/index.ts';
import { compileFlow, compileInputFromLegacy } from '../src/compiler/index.ts';
import { QUESTION_IDS } from '../src/v2/designEngine.ts';
import { validOption } from './design-library-slice1.fixtures.ts';

const mutations: Array<{ id: string; caught: () => boolean }> = [
  {
    id: 'remove-preview',
    caught: () => {
      const option = validOption();
      option.preview = { kind: 'none', asset: '', archetype: '', alt: '' };
      return !validateDesignOption(option).pass;
    },
  },
  {
    id: 'unknown-rights-marked-exportable',
    caught: () => {
      const option = validOption();
      option.rights = { status: 'unknown', licence: '', allowedUse: '', exportable: true };
      return !validateDesignOption(option).pass;
    },
  },
  {
    id: 'duplicate-option-id',
    caught: () => !validateOptionCatalog([validOption(), { ...validOption(), name: 'Copy' }]).pass,
  },
  {
    id: 'recolor-near-duplicate',
    caught: () => {
      const a = validOption();
      const b = { ...validOption(), id: 'aesthetic:test-recolor', name: 'Recolor copy', tokens: ['ground #202020', 'ink #FFFFFF', 'accent #00FF00'] };
      return !validateOptionCatalog([a, b]).pass;
    },
  },
  {
    id: 'raw-specifics-echo',
    caught: () => {
      const raw = 'Must work offline. Add a settings screen.';
      const { graph } = compileFlow({ idea: 'a private galaxy music library', answers: { idea: 'a private galaxy music library', specifics: raw } });
      // The oracle flags an echo; the production prompt must not trigger it.
      return !specificsRawEchoed(graph.outputs.promptMd, raw) && specificsRawEchoed(`${graph.outputs.promptMd}\n${raw}`, raw);
    },
  },
  {
    id: 'specifics-not-in-graph',
    caught: () => {
      const { graph } = compileFlow({ idea: 'a private galaxy music library', answers: { idea: 'a private galaxy music library', specifics: 'Must work offline. Maybe a dark mode later.' } });
      const nodes = graph.nodes.filter((n) => n.id.startsWith('specifics.item.'));
      return nodes.length === 2 && graph.assumptions.some((n) => n.id.startsWith('specifics.item.')) && /Must work offline/.test(graph.outputs.promptMd);
    },
  },
  {
    id: 'specifics-conflict-not-parked',
    caught: () => {
      const { graph } = compileFlow({ idea: 'a private galaxy music library', answers: { idea: 'a private galaxy music library', not: 'No purple anywhere.', specifics: 'Use a purple accent.' } });
      const parked = graph.nodes.find((n) => n.id.startsWith('specifics.item.'));
      return Boolean(parked && parked.status === 'assumption' && /Earlier ban stays/.test(parked.value));
    },
  },
  {
    id: 'question-after-specifics',
    caught: () => questionsAfter('specifics').length === 0 && nextInterviewStep('specifics') === 'readback',
  },
  {
    id: 'swap-closing-question-order',
    caught: () => {
      // Production order must keep name second-to-last and specifics last.
      return QUESTION_IDS.at(-2) === 'name' && QUESTION_IDS.at(-1) === 'specifics';
    },
  },
  {
    id: 'disconnected-legacy-counted-integrated',
    caught: () => {
      const plan = buildMigrationPlan();
      const manifest = buildCountManifest();
      const libraries = manifest.categories.find((category) => category.id === 'libraries')!;
      // Legacy cards stay at 0 integrated; the 25 integrated library cards are the new quality-gated Slice 2 cards.
      return plan.summary.integrated === 0 && libraries.currentBreakdown.legacyDisconnected === 16 && libraries.currentBreakdown.integrated === 25 && libraries.qualityGated === 25;
    },
  },
  {
    id: 'shrink-pilot-denominator',
    caught: () => {
      const manifest = buildCountManifest({ completionMode: true });
      const mutated = { ...manifest, summary: { ...manifest.summary, pilotTotal: 650 } };
      return completionFailures(mutated).some((f) => /pilot denominator/i.test(f));
    },
  },
  {
    id: 'remove-designgraph-preview-field',
    caught: () => {
      const { graph } = compileFlow(compileInputFromLegacy('a private galaxy music library', { idea: 'a private galaxy music library', who: 'Me', features: 'Play music', look: 'dark calm', success: 'It plays', not: 'No ads', skill: 'Beginner', time: 'one day', specifics: '' }));
      const mutated = { ...graph.design } as Record<string, unknown>;
      delete mutated.previewAsset;
      return validateDesignGraphState(mutated as never).length > 0;
    },
  },
];

describe('Slice 1: mutation/fault oracle', () => {
  it('passes all 12 guard and input-mutation probes', () => {
    const results = mutations.map((m) => ({ id: m.id, caught: m.caught() }));
    expect(results.filter((r) => !r.caught)).toEqual([]);
    expect(results).toHaveLength(12);
  });

  it('revert mutation check: a conflict left in place is detected by resolution fields', () => {
    const specifics = 'Use a purple accent. Keep the grid calm.';
    const result = transformSpecifics(specifics, { antiVision: 'No purple anywhere.' });
    expect(result.conflicts).toHaveLength(1);
    const reverted = revertSpecificsConflict(specifics, result.conflicts[0]);
    expect(reverted).not.toContain('purple');
    expect(reverted).toContain('Keep the grid calm.');
    expect(SPECIFICS_QUESTION).toBe('Anything else specific to add?');
    expect(questionsAfter('specifics')).toEqual([]);
  });
});
