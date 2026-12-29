// Property checks for Slice 1. Deterministic pseudo-random inputs, no model lane.
import { describe, expect, it } from 'vitest';
import {
  buildCountManifest,
  CATEGORY_REGISTRY,
  PILOT_TOTAL,
  questionsAfter,
  specificsRawEchoed,
  transformSpecifics,
  validateDesignOption,
} from '../src/designLibrary/index.ts';
import { compileFlow, compileInputFromLegacy } from '../src/compiler/index.ts';
import { QUESTION_IDS } from '../src/v2/designEngine.ts';
import { validOption } from './design-library-slice1.fixtures.ts';

function prng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const IDEAS = [
  'a private galaxy music library',
  'a bookings app for a barber shop',
  'a weekly meal planner for two',
  'a small shop that sells handmade ceramics',
  'a study quest game for hard subjects',
];

describe('Slice 1: property checks', () => {
  it('randomized names always propagate to prompt, architecture, design and slug', () => {
    const rand = prng(28);
    for (let i = 0; i < 40; i += 1) {
      const idea = IDEAS[i % IDEAS.length];
      const name = `Test ${Math.floor(rand() * 9000 + 1000)} Project`;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const input = compileInputFromLegacy(idea, { idea, who: 'Me', features: 'Save items', look: 'calm', success: 'It saves', not: 'No ads', skill: 'Beginner', time: 'one day', name, specifics: '' }, undefined, { value: name, status: 'explicit' });
      const { graph } = compileFlow(input);
      expect(graph.name.value).toBe(name);
      expect(graph.name.slug).toBe(slug);
      expect(graph.outputs.promptMd).toContain(name);
      expect(graph.outputs.promptMd).toContain(slug);
      expect(graph.outputs.architectureMd).toContain(name);
      expect(graph.outputs.designMd).toContain(name);
    }
  });

  it('randomized specifics clauses keep exact quotes, reasons and never echo raw text', () => {
    const rand = prng(679);
    const clauses = [
      'Must work offline',
      'Add a search screen',
      'No tracking',
      'If save fails, show an error',
      'Test that reload keeps data',
      'Maybe a theme editor later',
      'Store playlists in local storage',
      'The export must stay under 200 KB',
    ];
    for (let i = 0; i < 30; i += 1) {
      const count = 1 + Math.floor(rand() * 4);
      const picked = [...clauses].sort(() => rand() - 0.5).slice(0, count);
      const raw = `${picked.join('. ')}.`;
      const result = transformSpecifics(raw);
      expect(result.items.length).toBeGreaterThanOrEqual(count);
      for (const item of result.items) {
        expect(raw).toContain(item.quote);
        expect(item.reason.length).toBeGreaterThan(8);
        expect(item.affectedStages.length).toBeGreaterThan(0);
      }
      const input = compileInputFromLegacy('a private galaxy music library', { idea: 'a private galaxy music library', who: 'Me', features: 'Play music', look: 'dark calm', success: 'It plays', not: 'No ads', skill: 'Beginner', time: 'one day', specifics: raw });
      const { graph } = compileFlow(input);
      expect(specificsRawEchoed(graph.outputs.promptMd, raw)).toBe(false);
    }
  });

  it('manifest invariants hold: 14 categories, exact pilot total, no negative shortfalls, no duplicate ids', () => {
    const manifest = buildCountManifest({ completionMode: true });
    expect(manifest.categories.map((c) => c.id)).toEqual(CATEGORY_REGISTRY.map((c) => c.id));
    expect(manifest.categories.reduce((sum, c) => sum + c.pilot, 0)).toBe(PILOT_TOTAL);
    expect(manifest.categories.reduce((sum, c) => sum + c.current, 0)).toBe(manifest.summary.currentTotal);
    expect(manifest.categories.every((c) => c.shortfall >= 0 && c.qualityGateShortfall >= 0)).toBe(true);
    // Live-verdict redesign: 200 procedural previews are no longer counted as references, so
    // completionMode.pass is honestly false until the references row is filled with real assets.
    expect(manifest.completionMode.pass).toBe(false);
    expect(manifest.categories.find((c) => c.id === 'references')?.shortfall ?? 0).toBeGreaterThan(0);
    expect(manifest.completionMode.failures.length).toBeGreaterThan(0);
    expect(manifest.completionMode.failures.join(' | ')).toContain('references');
    expect(manifest.duplicateIds).toEqual([]);
  });

  it('closing order invariants hold and no question follows specifics', () => {
    expect(QUESTION_IDS.slice(-2)).toEqual(['name', 'specifics']);
    expect(questionsAfter('specifics')).toEqual([]);
    for (const id of QUESTION_IDS.slice(0, -1)) {
      expect(questionsAfter(id).at(-1)).toBe('specifics');
    }
  });

  it('schema validator rejects each required field group when removed from a valid option', () => {
    const groups = ['preview', 'rights', 'tokens', 'appliesTo', 'compatibility', 'conflicts', 'accessibility', 'performance', 'implementation', 'verification', 'provenance', 'distinctTrait', 'nearestNeighbor', 'states'] as const;
    for (const group of groups) {
      const option = { ...validOption() } as Record<string, unknown>;
      delete option[group];
      expect(validateDesignOption(option as never).pass, group).toBe(false);
    }
  });
});
