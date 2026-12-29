// Slice 1 executable contracts: schema, registry, data manifest, migration, DesignGraph state,
// closing questions, name propagation, specifics transformation, conflict diff and revert.
// These tests are written before implementation. Built from Vortex rules. No model lane ran.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CATEGORY_IDS,
  CATEGORY_REGISTRY,
  CLOSING_QUESTION_IDS,
  NAME_QUESTION,
  PILOT_TOTAL,
  SPECIFICS_QUESTION,
  buildCountManifest,
  buildCurrentOptions,
  buildMigrationPlan,
  completionFailures,
  detectSpecificsConflicts,
  groundedNameSuggestions,
  lockedPaletteChoice,
  nextInterviewStep,
  questionsAfter,
  revertSpecificsConflict,
  specificsRawEchoed,
  transformSpecifics,
  validateDesignGraphState,
  validateDesignOption,
  validateOptionCatalog,
} from '../src/designLibrary/index.ts';
import { QUESTIONS, QUESTION_IDS } from '../src/v2/designEngine.ts';
import { compileFlow, buildSignalReadback, compileInputFromLegacy } from '../src/compiler/index.ts';
import { validOption } from './design-library-slice1.fixtures.ts';

const GALAXY = {
  idea: 'a private galaxy music library',
  who: 'Me first: someone who owns local music files and wants a calm library on a Windows desktop.',
  features: 'Import local audio, make playlists, show album covers, play music, search tracks, keep all-time play counts.',
  look: 'Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings.',
  success: 'I can import ten albums, make a playlist, play a track, and restart the app without losing anything.',
  not: 'No ads, no tracking, no piracy, no login wall.',
  skill: 'Builder',
  time: 'one day',
  name: '',
  specifics: 'Windows desktop first. Local files only for v1.',
};

describe('Slice 1: category registry and pilot denominators', () => {
  it('lists 14 categories with the exact pilot counts from delta section 2 and sums to 679', () => {
    expect(CATEGORY_IDS).toHaveLength(14);
    expect(CATEGORY_REGISTRY.map((c) => c.id)).toEqual([...CATEGORY_IDS]);
    const counts = Object.fromEntries(CATEGORY_REGISTRY.map((c) => [c.id, c.pilot]));
    expect(counts).toEqual({
      aesthetics: 50,
      palettes: 100,
      references: 200,
      typography: 40,
      layouts: 30,
      components: 60,
      imagery: 30,
      materials: 40,
      motion: 35,
      effects: 30,
      sound: 15,
      copyVoices: 12,
      accessibility: 12,
      libraries: 25,
    });
    expect(PILOT_TOTAL).toBe(679);
    expect(CATEGORY_REGISTRY.reduce((sum, c) => sum + c.pilot, 0)).toBe(679);
  });
});

describe('Slice 1: count manifest generated from data', () => {
  it('shows current versus pilot for every category and matches live bundled data', () => {
    const manifest = buildCountManifest();
    expect(manifest.categories).toHaveLength(14);
    // Slice 2 adds 289 quality-gated options; the untouched legacy remainder is 49 records.
    const current = Object.fromEntries(manifest.categories.map((c) => [c.id, c.current]));
    expect(current).toEqual({
      aesthetics: 50,
      palettes: 113,
      references: 112,
      typography: 40,
      layouts: 30,
      components: 60,
      imagery: 30,
      materials: 40,
      motion: 35,
      effects: 30,
      sound: 15,
      copyVoices: 12,
      accessibility: 12,
      libraries: 25,
    });
    expect(manifest.summary.pilotTotal).toBe(679);
    expect(manifest.summary.currentTotal).toBe(604);
    expect(manifest.summary.qualityGatedTotal).toBe(555);
    expect(manifest.summary.integratedTotal).toBe(479);
    const refs = manifest.categories.find((c) => c.id === 'references')!;
    expect(refs.currentBreakdown.textFixtures).toBe(36);
    expect(refs.currentBreakdown.imageBacked).toBe(76);
    expect(refs.currentBreakdown.exportable).toBe(12);
    expect(refs.currentBreakdown.inspirationOnly).toBe(64);
    expect(refs.currentBreakdown.inspirationOnlyBelowStandard).toBe(7);
    expect(refs.currentBreakdown.proceduralNotCounted).toBe(200);
    expect(refs.currentBreakdown.legacyDisconnected).toBe(71);
    const libraries = manifest.categories.find((c) => c.id === 'libraries')!;
    expect(libraries.currentBreakdown.legacyDisconnected).toBe(16);
    expect(libraries.currentBreakdown.integrated).toBe(25);
    for (const category of manifest.categories) {
      expect(category.shortfall).toBe(Math.max(0, category.pilot - category.current));
      expect(category.qualityGateShortfall).toBe(Math.max(0, category.pilot - category.qualityGated));
      expect(category.meetsPilot).toBe(category.current >= category.pilot);
      expect(category.completionModePass).toBe(category.qualityGated >= category.pilot);
    }
  });

  it('completion mode stays false while real references are 76 of 200', () => {
    const manifest = buildCountManifest({ completionMode: true });
    expect(manifest.mode).toBe('completion');
    // Live-verdict redesign: references now count real images only (76), so completion is honestly false until 200 real references exist.
    expect(manifest.completionMode.pass).toBe(false);
    expect(manifest.completionMode.failures.some((f) => /references/.test(f))).toBe(true);
    expect(manifest.summary.pilotTotal).toBe(679);
    expect(manifest.summary.qualityGatedTotal).toBe(555);
    expect(manifest.categories.find((category) => category.id === 'components')!.qualityGated).toBe(60);
    expect(manifest.categories.find((category) => category.id === 'imagery')!.qualityGated).toBe(30);
    expect(manifest.categories.find((category) => category.id === 'references')!.qualityGated).toBe(76);
  });

  it('checked-in count manifest equals the generated data, with no duplicate ids or near duplicates', () => {
    const generated = buildCountManifest();
    const onDisk = JSON.parse(readFileSync('docs/design-library/count-manifest.json', 'utf8'));
    expect(onDisk).toEqual(generated);
    expect(generated.duplicateIds).toEqual([]);
    expect(generated.nearDuplicateFailures).toEqual([]);
    const options = buildCurrentOptions();
    expect(options).toHaveLength(604);
    expect(new Set(options.map((o) => o.id)).size).toBe(options.length);
  });
});

describe('Slice 1: design option schema quality gate', () => {
  it('accepts a complete option and rejects each named missing field', () => {
    const good = validOption();
    expect(validateDesignOption(good)).toEqual({ pass: true, failures: [] });
    const missing: Array<[string, () => unknown]> = [
      ['preview', () => { const { preview: _preview, ...rest } = good; void _preview; return rest; }],
      ['rights', () => { const { rights: _rights, ...rest } = good; void _rights; return rest; }],
      ['tokens', () => ({ ...good, tokens: [] })],
      ['compatibility', () => { const { compatibility: _compatibility, ...rest } = good; void _compatibility; return rest; }],
      ['implementation', () => ({ ...good, implementation: '   ' })],
      ['verification', () => { const { verification: _verification, ...rest } = good; void _verification; return rest; }],
    ];
    for (const [field, make] of missing) {
      const result = validateDesignOption(make() as never);
      expect(result.pass, field).toBe(false);
      expect(result.failures.join(' '), field).toMatch(new RegExp(field, 'i'));
    }
  });

  it('rejects a missing preview asset, unknown rights with export, empty tokens, missing conflicts, and near duplicates', () => {
    const noAsset = validOption();
    noAsset.preview = { kind: 'none', asset: '', archetype: '', alt: '' };
    expect(validateDesignOption(noAsset).failures.join(' ')).toMatch(/preview/i);

    const badRights = validOption();
    badRights.rights = { status: 'unknown', licence: '', allowedUse: '', exportable: true };
    expect(validateDesignOption(badRights).failures.join(' ')).toMatch(/rights/i);

    const badConflicts = validOption();
    badConflicts.conflicts = { conflictsWith: [], bans: [], repair: '' };
    expect(validateDesignOption(badConflicts).failures.join(' ')).toMatch(/conflicts/i);

    const duplicate = validOption();
    const duplicateId = { ...validOption(), name: 'Renamed copy', distinctTrait: 'A different trait but same id.' };
    expect(validateOptionCatalog([duplicate, duplicateId]).failures.join(' ')).toMatch(/duplicate id/i);

    const near = { ...validOption(), id: 'aesthetic:test-near', name: 'Recolored test copy', distinctTrait: validOption().distinctTrait };
    near.tokens = [...validOption().tokens];
    const nearResult = validateOptionCatalog([duplicate, near]);
    expect(nearResult.pass).toBe(false);
    expect(nearResult.failures.join(' ')).toMatch(/near duplicate|distinct trait/i);
  });
});

describe('Slice 1: legacy migration plan', () => {
  it('accounts for all 71 reference cards and 16 taste cards with dedupe and quality-gate status', () => {
    const plan = buildMigrationPlan();
    expect(plan.references.total).toBe(71);
    expect(plan.references.entries).toHaveLength(71);
    expect(plan.references.unique).toBe(71);
    expect(plan.references.duplicates).toBe(0);
    expect(plan.references.integrated).toBe(0);
    expect(plan.references.readyToMigrate).toBe(0);
    expect(plan.references.entries.every((e) => e.dedupe.status === 'unique' && e.dedupe.key.length > 0)).toBe(true);
    expect(plan.references.entries.every((e) => e.qualityGate.pass === false && e.qualityGate.failures.length > 0)).toBe(true);
    expect(plan.references.entries.every((e) => e.rights.status === 'unknown' && e.rights.exportable === false)).toBe(true);
    expect(plan.references.entries.every((e) => e.preview.image.startsWith('/library/'))).toBe(true);

    expect(plan.libraries.total).toBe(16);
    expect(plan.libraries.entries).toHaveLength(16);
    expect(plan.libraries.unique).toBe(16);
    expect(plan.libraries.duplicates).toBe(0);
    expect(plan.libraries.integrated).toBe(0);
    expect(plan.libraries.readyToMigrate).toBe(0);
    expect(plan.libraries.entries.every((e) => e.dedupe.status === 'unique')).toBe(true);
    expect(plan.libraries.entries.every((e) => e.qualityGate.pass === false)).toBe(true);
    expect(plan.libraries.entries.some((e) => e.rights.status === 'unknown')).toBe(true);
    expect(plan.libraries.entries.some((e) => e.rights.status === 'clear')).toBe(true);
    expect(plan.summary).toMatchObject({ total: 87, unique: 87, duplicates: 0, integrated: 0, readyToMigrate: 0 });

    const onDisk = JSON.parse(readFileSync('docs/design-library/migration-plan.json', 'utf8'));
    expect(onDisk).toEqual(plan);
  });
});

describe('Slice 1: DesignGraph state fields', () => {
  it('carries selected, locked, rejected, banned, provenance, conflicts and preview asset', () => {
    const { graph } = compileFlow({ idea: GALAXY.idea, answers: GALAXY, name: { value: '', status: 'working-title' } });
    const design = graph.design;
    expect(Array.isArray(design.selected)).toBe(true);
    expect(design.selected.length).toBeGreaterThan(0);
    expect(design.selected.some((id) => id.startsWith('aesthetic:'))).toBe(true);
    expect(Array.isArray(design.locked)).toBe(true);
    expect(Array.isArray(design.rejected)).toBe(true);
    expect(Array.isArray(design.banned)).toBe(true);
    expect(design.provenance.length).toBeGreaterThan(0);
    expect(design.provenance.every((entry) => entry.id.length > 0 && entry.source.length > 0 && entry.label.length > 0)).toBe(true);
    expect(Array.isArray(design.conflicts)).toBe(true);
    expect('previewAsset' in design).toBe(true);
    expect(validateDesignGraphState(design)).toEqual([]);
  });
});

describe('Slice 1: closing question order and name flow', () => {
  it('puts name at question 9 and anything-else-specific at question 10, with no question after specifics', () => {
    expect(QUESTIONS).toHaveLength(10);
    expect(QUESTION_IDS).toHaveLength(10);
    expect(QUESTION_IDS[8]).toBe('name');
    expect(QUESTION_IDS[9]).toBe('specifics');
    expect(QUESTIONS[8]).toBe(NAME_QUESTION);
    expect(QUESTIONS[9]).toBe(SPECIFICS_QUESTION);
    expect(NAME_QUESTION).toBe('What would you like the name to be?');
    expect(SPECIFICS_QUESTION).toBe('Anything else specific to add?');
    expect(CLOSING_QUESTION_IDS).toEqual(['name', 'specifics']);
    expect(nextInterviewStep('name')).toBe('specifics');
    expect(nextInterviewStep('specifics')).toBe('readback');
    expect(questionsAfter('specifics')).toEqual([]);
    expect(questionsAfter('name')).toEqual(['specifics']);
  });

  it('offers three grounded suggestions, with the recommended working title first', () => {
    const workingTitle = 'Private Galaxy Music Library';
    const suggestions = groundedNameSuggestions(GALAXY.idea, workingTitle);
    expect(suggestions).toHaveLength(3);
    expect(suggestions[0]).toBe(workingTitle);
    expect(new Set(suggestions).size).toBe(3);
    const ideaWords = new Set(GALAXY.idea.toLowerCase().match(/[a-z0-9]+/g) ?? []);
    for (const suggestion of suggestions) {
      for (const word of suggestion.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
        expect(ideaWords.has(word), `${suggestion} word ${word}`).toBe(true);
      }
    }
  });

  it('skip name uses the working title in readback and never blocks the build', () => {
    const input = compileInputFromLegacy(GALAXY.idea, GALAXY, undefined, { value: '', status: 'skipped' });
    const { graph, lint } = compileFlow(input);
    expect(graph.name.provenance).toBe('skipped');
    expect(graph.name.value).toBe('Private Galaxy Music Library');
    expect(graph.name.slug).toBe('private-galaxy-music-library');
    expect(lint.pass).toBe(true);
    expect(lint.blockingFailures).toEqual([]);
    expect(graph.outputs.promptMd).toMatch(/working title/i);
    expect(graph.outputs.promptMd).toContain('FULL VORTEX PROMPT: Private Galaxy Music Library');
    const readback = buildSignalReadback(graph);
    const nameLines = [...readback.understood, ...readback.assumed, ...readback.unknown].filter((line) => line.label === 'Name');
    expect(nameLines).toHaveLength(1);
    expect(nameLines[0].value).toBe('Private Galaxy Music Library');
    expect(`${nameLines[0].provenance} ${nameLines[0].detail}`).toMatch(/working|skipped/i);
  });

  it('typed name and accepted suggestion propagate to prompt title, title screen, share title and slug', () => {
    const typed = compileInputFromLegacy(GALAXY.idea, { ...GALAXY, name: 'Galaxy Shelf' }, undefined, { value: 'Galaxy Shelf', status: 'explicit' });
    const { graph, lint } = compileFlow(typed);
    expect(graph.name.provenance).toBe('explicit');
    expect(graph.name.value).toBe('Galaxy Shelf');
    expect(graph.name.slug).toBe('galaxy-shelf');
    expect(graph.outputs.promptMd).toContain('FULL VORTEX PROMPT: Galaxy Shelf');
    expect(graph.outputs.promptMd).toContain('Galaxy Shelf logo');
    expect(graph.outputs.promptMd).toContain('share title Galaxy Shelf');
    expect(graph.outputs.promptMd).toContain('folder galaxy-shelf');
    expect(graph.outputs.architectureMd).toContain('Product: Galaxy Shelf (explicit)');
    expect(graph.outputs.designMd).toContain('Galaxy Shelf');
    expect(lint.pass).toBe(true);

    const accepted = compileInputFromLegacy(GALAXY.idea, { ...GALAXY, name: 'Galaxy Music Library' }, undefined, { value: 'Galaxy Music Library', status: 'suggested-accepted' });
    const acceptedGraph = compileFlow(accepted).graph;
    expect(acceptedGraph.name.provenance).toBe('suggested-accepted');
    expect(acceptedGraph.outputs.promptMd).toMatch(/accepted suggestion/i);
    expect(acceptedGraph.outputs.promptMd).toContain('FULL VORTEX PROMPT: Galaxy Music Library');
    expect(acceptedGraph.outputs.promptMd).toContain('folder galaxy-music-library');
    expect(acceptedGraph.outputs.promptMd).toMatch(/share title Galaxy Music Library/i);
    expect(acceptedGraph.outputs.promptMd).toMatch(/title screen Galaxy Music Library logo/i);

    const renamed = compileInputFromLegacy(GALAXY.idea, { ...GALAXY, name: 'Star Shelf' }, undefined, { value: 'Star Shelf', status: 'explicit' });
    const renamedGraph = compileFlow(renamed).graph;
    expect(renamedGraph.outputs.promptMd).toContain('Star Shelf');
    expect(renamedGraph.outputs.promptMd).not.toContain('Galaxy Shelf');
    expect(renamedGraph.name.slug).toBe('star-shelf');
  });
});

describe('Slice 1: specifics transformation, conflict diff, revert and no raw echo', () => {
  const raw = 'Must work offline. Add a settings screen. No ads. If a file fails, show an error. Test that reload keeps data. Maybe a dark mode later.';

  it('turns a specifics dump into typed items with exact quotes, reasons and affected stages', () => {
    const result = transformSpecifics(raw);
    expect(result.raw).toBe(raw);
    expect(result.rawEchoed).toBe(false);
    expect(result.items.length).toBeGreaterThanOrEqual(6);
    const kinds = new Set(result.items.map((item) => item.kind));
    expect(kinds.has('constraint')).toBe(true);
    expect(kinds.has('screen')).toBe(true);
    expect(kinds.has('non-goal')).toBe(true);
    expect(kinds.has('edge-case')).toBe(true);
    expect(kinds.has('test')).toBe(true);
    expect(kinds.has('parked')).toBe(true);
    for (const item of result.items) {
      expect(raw).toContain(item.quote);
      expect(item.value.length).toBeGreaterThan(2);
      expect(item.reason.length).toBeGreaterThan(8);
      expect(item.provenance).toBe('specifics-dump');
      expect(item.affectedStages.length).toBeGreaterThan(0);
    }
    expect(result.assumptions.some((a) => /dark mode/i.test(a.value) && a.provenance === 'specifics-dump')).toBe(true);
    expect(result.affectedStages.length).toBeGreaterThan(0);
  });

  it('never echoes the raw specifics dump into the compiled prompt', () => {
    const { graph, lint } = compileFlow({ idea: GALAXY.idea, answers: { ...GALAXY, specifics: raw } });
    expect(specificsRawEchoed(graph.outputs.promptMd, raw)).toBe(false);
    expect(graph.outputs.promptMd).not.toContain(raw);
    expect(graph.outputs.promptMd).not.toContain('- Optional specifics:');
    expect(graph.outputs.promptMd).toContain('Parked specifics item');
    expect(graph.outputs.promptMd).toMatch(/Specifics transformed/i);
    expect(lint.pass).toBe(true);
    expect(specificsRawEchoed(`${graph.outputs.promptMd}\n${raw}`, raw)).toBe(true);
  });

  it('wires typed specifics into graph nodes, parked assumptions and compiled outputs with matching counts and conflict resolution', () => {
    const specifics = 'Use a purple accent for the hero. Must work offline. Maybe a dark mode later.';
    const { graph, lint } = compileFlow({
      idea: GALAXY.idea,
      answers: { ...GALAXY, not: 'No purple anywhere.', specifics },
      name: { value: '', status: 'skipped' },
    });
    const specificNodes = graph.nodes.filter((n) => n.id.startsWith('specifics.item.'));
    const parked = specificNodes.filter((n) => n.status === 'assumption');
    expect(specificNodes).toHaveLength(3);
    expect(parked).toHaveLength(2);
    expect(specificNodes.every((n) => n.source === 'explicit' && n.evidence[0]?.answerId === 'anythingElseSpecific')).toBe(true);
    expect(specificNodes.some((n) => /purple accent/i.test(n.value) && /Earlier ban stays/i.test(n.value))).toBe(true);
    expect(graph.assumptions.filter((n) => n.id.startsWith('specifics.item.'))).toHaveLength(2);
    expect(graph.outputs.promptMd).toContain('Must work offline');
    expect(graph.outputs.promptMd).toContain('dark mode later');
    expect(graph.outputs.promptMd).toMatch(/3 typed items, 2 parked assumptions/);
    expect(graph.outputs.promptMd).toContain('### Specifics from the final dump');
    expect(graph.outputs.architectureMd).toContain('Specifics from the final dump');
    expect(graph.outputs.architectureMd).toContain('Must work offline');
    const readback = buildSignalReadback(graph);
    const specificsLine = readback.understood.find((line) => line.answerId === 'anythingElseSpecific');
    expect(specificsLine?.detail).toMatch(/3 typed items and 2 parked assumptions/);
    expect(specificsRawEchoed(graph.outputs.promptMd, specifics)).toBe(false);
    expect(lint.pass).toBe(true);
  });

  it('surfaces a conflict diff for an earlier ban and a locked choice, and revert removes the incoming clause', () => {
    const specifics = 'Use a purple accent for the hero. Keep the grid calm.';
    const banConflicts = detectSpecificsConflicts(specifics, { antiVision: 'No purple anywhere. No glass blur.' });
    expect(banConflicts).toHaveLength(1);
    expect(banConflicts[0]).toMatchObject({ kind: 'ban-conflict', term: 'purple' });
    expect(banConflicts[0].earlier).toMatch(/No purple/i);
    expect(banConflicts[0].incoming).toContain('purple');
    expect(banConflicts[0].resolution).toMatch(/earlier ban stays|keeps the earlier ban/i);
    expect(banConflicts[0].revertLabel.length).toBeGreaterThan(4);
    expect(revertSpecificsConflict(specifics, banConflicts[0])).toBe('Keep the grid calm.');

    const lockedConflicts = detectSpecificsConflicts('Use a violet accent.', {
      locked: [{ id: 'palette:red-black-beige', label: 'Palette', value: 'Red-black-beige', incompatible: ['purple', 'violet'] }],
    });
    expect(lockedConflicts).toHaveLength(1);
    expect(lockedConflicts[0]).toMatchObject({ kind: 'locked-pick-conflict', term: 'violet' });
    expect(lockedConflicts[0].resolution).toMatch(/Locked Palette.*stays/i);
    expect(revertSpecificsConflict('Use a violet accent.', lockedConflicts[0])).toBe('');

    const all = transformSpecifics(specifics, { antiVision: 'No purple anywhere.' });
    expect(all.conflicts).toHaveLength(1);
    expect(all.items.some((item) => /purple/i.test(item.value) && item.kind === 'parked')).toBe(true);

    const liveLock = lockedPaletteChoice({ id: 'red-black-beige', name: 'Red-black-beige', mood: 'Warm paper, red and black', hexes: ['#F4EDE0', '#141414', '#C62828'] });
    expect(liveLock.incompatible).toContain('purple');
    expect(liveLock.incompatible).toContain('violet');
    expect(liveLock.incompatible).not.toContain('red');
    expect(liveLock.incompatible).not.toContain('black');
    const liveLockConflicts = transformSpecifics('Use a purple accent for the hero. Keep the grid calm.', { locked: [liveLock] });
    expect(liveLockConflicts.conflicts).toHaveLength(1);
    expect(liveLockConflicts.conflicts[0]).toMatchObject({ kind: 'locked-pick-conflict' });
    expect(liveLockConflicts.items.some((item) => item.kind === 'parked' && /purple/i.test(item.value))).toBe(true);
  });
});

describe('Slice 1: manifest completion guard', () => {
  it('reports explicit completion failures, including a changed denominator mutation', () => {
    const manifest = buildCountManifest({ completionMode: true });
    const failures = completionFailures(manifest);
    expect(failures.some((f) => /pilot denominator|679/i.test(f))).toBe(false);
    const shrunk = { ...manifest, summary: { ...manifest.summary, pilotTotal: 650 }, completionMode: { ...manifest.completionMode } };
    expect(completionFailures(shrunk).join(' ')).toMatch(/pilot denominator/i);
  });
});
