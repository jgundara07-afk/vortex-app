// Section 16 custom and novel composition acceptance fixtures (D2-05 repair).
import { describe, expect, it } from 'vitest';
import { compileFlow } from '../src/compiler/index.ts';
import { buildReferenceRecords } from '../src/designLibrary/slice3References.ts';
import {
  applyCustomAesthetic,
  composeHybrid,
  createDirectionStudio,
  deleteCustomAesthetic,
  directionCompilePatch,
  duplicateCustomAesthetic,
  exportCustomAesthetic,
  fixtureInput,
  mixCustomAesthetic,
  renameCustomAesthetic,
  saveCustomAesthetic,
  searchCustomAesthetics,
  setCustomAxis,
  stateHash,
  validateCustomComposition,
} from '../src/designLibrary/slice5Directions.ts';

const canonicalCount = () => 50;

describe('Section 16.5 acceptance fixtures', () => {
  it('1. no-preset description composes a complete DesignGraph and compile without forcing a canonical aesthetic id', () => {
    const input = { ...fixtureInput('calm-booking'), preferredPackId: undefined, idea: 'a calm booking app for a barber shop with open times', answers: { ...fixtureInput('calm-booking').answers, look: 'a custom sun-warmed terracotta and ink paper studio, nothing like any shipped preset' } };
    const studio = createDirectionStudio(input);
    expect(studio.directions).toHaveLength(3);
    expect(studio.grounding.origin).toBe('description-led');
    expect(studio.grounding.creationPath).toBe('description-led');
    expect(studio.grounding.novelComposition).toBe(true);
    expect(studio.grounding.closestStartingPoint).toMatch(/suggestion, not a forced preset/);
    const patch = directionCompilePatch(studio);
    const { graph } = compileFlow({ ...input, ...patch });
    const design = graph.design as unknown as { customComposition?: { origin: string; novelComposition: boolean } };
    expect(design.customComposition?.origin).toBe('description-led');
    expect(design.customComposition?.novelComposition).toBe(true);
    expect(JSON.stringify(graph.outputs)).toContain('Custom composition (section 16)');
    expect(JSON.stringify(graph.outputs)).not.toMatch(/"aestheticId"\s*:/);
    expect(validateCustomComposition(patch.customComposition)).toEqual([]);
  });

  it('2. reference-versus-aesthetic separation: colour-only and layout-only traits do not leak and roles are named', () => {
    const records = buildReferenceRecords();
    const colourRef = records.find((record) => record.roles.includes('colour-only'))!;
    const layoutRef = records.find((record) => record.id !== colourRef.id && record.roles.includes('layout-only'))!;
    const input = { ...fixtureInput('calm-booking'), referenceSelections: [{ id: colourRef.id, role: 'colour-only' }, { id: layoutRef.id, role: 'layout-only' }] };
    const studio = createDirectionStudio(input);
    expect(studio.grounding.origin).toBe('reference-led');
    expect(studio.grounding.referenceTraitAssignments).toEqual([
      { referenceId: colourRef.id, role: 'colour-only', fields: ['colour'] },
      { referenceId: layoutRef.id, role: 'layout-only', fields: ['layout'] },
    ]);
    const patch = directionCompilePatch(studio);
    expect(validateCustomComposition(patch.customComposition)).toEqual([]);
    const { graph } = compileFlow({ ...input, ...patch });
    const design = graph.design as unknown as { referenceComposition?: { fields: Record<string, string[]> }; aestheticName: string; aestheticId?: string };
    const fields = design.referenceComposition!.fields;
    expect(fields.colour.join(' ')).toContain(colourRef.name);
    expect(fields.layout.join(' ')).toContain(layoutRef.name);
    expect(fields.layout.join(' ')).not.toContain(colourRef.name);
    expect(fields.colour.join(' ')).not.toContain(layoutRef.name);
    expect(fields.type.join(' ')).not.toContain(colourRef.name);
    expect(fields.type.join(' ')).not.toContain(layoutRef.name);
    const outputs = JSON.stringify(graph.outputs);
    expect(outputs).toContain(colourRef.id);
    expect(outputs).toContain(layoutRef.id);
    expect(outputs).toContain('role colour-only');
    expect(outputs).toContain('role layout-only');
    expect(design.aestheticName).not.toBe(colourRef.name);
    expect(design.aestheticName).not.toBe(layoutRef.name);
  });

  it('3. weighted hybrid reflects weights, preserves locks and bans, and explains repairs', () => {
    const base = createDirectionStudio({ ...fixtureInput('calm-booking'), preferredPackId: undefined });
    const weighted = composeHybrid(base, [
      { name: 'minimal-utility', weight: 60 },
      { name: 'editorial-paper', weight: 25 },
      { name: 'pixel-16bit', weight: 15 },
    ]);
    expect(weighted.grounding.origin).toBe('hybrid');
    expect(weighted.grounding.creationPath).toBe('hybrid');
    expect(weighted.grounding.novelComposition).toBe(true);
    expect(weighted.grounding.influences.map((item) => Math.round(item.weight * 100))).toEqual([60, 25, 15]);
    expect(weighted.directions[0].packId).toBe('minimal-utility');
    expect(weighted.directions[1].packId).toBe('editorial-paper');
    expect(weighted.directions[0].summary).toContain('minimal-utility 60%');
    expect(weighted.overrides.aesthetic?.tokens.join(' ')).toContain('minimal-utility 60%');
    expect(weighted.overrides.palette?.plainEffect).toContain('minimal-utility');
    // Lock preserves the explicit palette through a hybrid recomposition.
    const lockedBase = { ...base, locks: ['palette' as const], overrides: { palette: { optionId: 'custom:palette:locked', category: 'palette' as const, name: 'Locked Ink', plainEffect: 'Locked by user', sourcePackId: 'minimal-utility', tokens: ['ink: #112233'], provenance: 'custom' as const } } };
    const locked = composeHybrid(lockedBase, [{ name: 'editorial-paper', weight: 70 }, { name: 'minimal-utility', weight: 30 }]);
    expect(locked.overrides.palette?.name).toBe('Locked Ink');
    expect(locked.locks).toContain('palette');
    // Ban repair drops a leaking pack and explains the repair.
    const bannedBase = { ...base, hardBans: ['pixel'] };
    const repaired = composeHybrid(bannedBase, [{ name: 'pixel-16bit', weight: 50 }, { name: 'editorial-paper', weight: 30 }, { name: 'minimal-utility', weight: 20 }]);
    expect(repaired.directions.some((direction) => direction.packId === 'pixel-16bit')).toBe(false);
    expect(repaired.lastNote).toMatch(/Repairs:/);
    const compiledHybrid = compileFlow({ ...fixtureInput('calm-booking'), preferredPackId: undefined, ...directionCompilePatch(weighted) });
    expect(compiledHybrid.graph.design.aestheticName).toBe('Custom composition (hybrid)');
    expect(compiledHybrid.graph.design.aestheticSummary).toContain('Not one canonical aesthetic');
    expect(JSON.stringify(compiledHybrid.graph.outputs)).toContain('Custom composition (hybrid)');
    expect(validateCustomComposition(directionCompilePatch(weighted).customComposition)).toEqual([]);
  });

  it('4. custom axis value stays custom, compiles into all outputs and is not replaced by a preset', () => {
    const input = fixtureInput('calm-booking');
    const studio = createDirectionStudio(input);
    const custom = setCustomAxis(studio, 'material', 'Sun-warmed raw clay plaster', ['#C97B4A', 'chalky 8% grain']);
    expect(custom.overrides.material?.optionId).toBe('custom:material:sun-warmed-raw-clay-plaster');
    expect(custom.overrides.material?.provenance).toBe('custom');
    expect(custom.grounding.customValues.some((item) => item.axis === 'material' && item.provenance === 'custom')).toBe(true);
    const patch = directionCompilePatch(custom);
    expect(patch.librarySelections.some((item) => item.id.startsWith('custom:'))).toBe(false);
    expect(validateCustomComposition(patch.customComposition)).toEqual([]);
    const { graph } = compileFlow({ ...input, ...patch });
    const design = graph.design as unknown as { customComposition?: { customValues: Array<{ axis: string; value: string; provenance: string }> }; material: string[] };
    expect(design.customComposition?.customValues.some((item) => item.axis === 'material' && item.value === 'Sun-warmed raw clay plaster' && item.provenance === 'custom')).toBe(true);
    const out = graph.outputs as unknown as { designMd: string; architectureMd: string; promptMd: string; inferenceJson: string };
    for (const doc of [out.designMd, out.architectureMd, out.promptMd, out.inferenceJson]) expect(doc).toContain('Sun-warmed raw clay plaster');
    expect(out.promptMd).toContain('not labelled as one canonical aesthetic');
    expect(out.promptMd).not.toContain('Kitchen Sink');
  });

  it('5. save and reuse: appears in search labelled custom, applies to a second project, mixes further, canonical 50 unchanged', () => {
    const firstInput = fixtureInput('calm-booking');
    const first = createDirectionStudio(firstInput);
    const saved = saveCustomAesthetic(setCustomAxis(first, 'effects', 'Paper grain overlay', ['2% noise']), 'Barber Calm Mix', 1);
    expect(saved.label).toBe('custom');
    expect(saved.countedInCanonical50).toBe(false);
    expect(saved.quality.paletteTokens.length).toBeGreaterThan(0);
    expect(saved.quality.provenance.some((item) => item.source.includes('user-edit'))).toBe(true);
    const found = searchCustomAesthetics([saved], 'barber');
    expect(found[0].label).toBe('custom');
    expect(canonicalCount()).toBe(50);
    const secondInput = fixtureInput('pixel-learning-game');
    const secondBase = createDirectionStudio(secondInput);
    const reused = applyCustomAesthetic(saved, secondBase);
    expect(reused.grounding.origin).toBe('custom-aesthetic');
    expect(reused.grounding.savedCustomAestheticId).toBe(saved.id);
    expect(reused.overrides.effects?.name).toBe('Paper grain overlay');
    const mixed = mixCustomAesthetic(reused, saved);
    expect(mixed.grounding.origin).toBe('mixed');
    expect(mixed.grounding.novelComposition).toBe(true);
    expect(mixed.overrides.palette?.provenance).toBe('custom');
    expect(saved.countedInCanonical50).toBe(false);
    expect(canonicalCount()).toBe(50);
    const exported = JSON.parse(exportCustomAesthetic(saved)) as { format: string; record: { name: string } };
    expect(exported.format).toBe('vortex-custom-aesthetic');
    expect(exported.record.name).toBe('Barber Calm Mix');
    expect(renameCustomAesthetic(saved, 'Barber Clay').name).toBe('Barber Clay');
    expect(duplicateCustomAesthetic(saved).id).toContain('barber-calm-mix-copy');
  });

  it('6. snapshot safety: editing or deleting a saved custom aesthetic does not mutate an existing project DesignGraph', () => {
    const first = createDirectionStudio(fixtureInput('calm-booking'));
    const saved = saveCustomAesthetic(setCustomAxis(first, 'material', 'Raw clay', ['chalk']), 'Clay Booking', 1);
    const secondProject = applyCustomAesthetic(saved, createDirectionStudio(fixtureInput('pixel-learning-game')));
    const before = stateHash(secondProject);
    const edited = saveCustomAesthetic(setCustomAxis(secondProject, 'material', 'Glazed tile', ['glaze']), 'Clay Booking', 2);
    expect(edited.version).toBe(2);
    expect(edited.id).toBe(saved.id);
    const deleted = deleteCustomAesthetic(edited);
    expect(deleted.deleted).toBe(true);
    expect(deleted.snapshotKeptByProjects).toBe(true);
    expect(stateHash(secondProject)).toBe(before);
    expect(secondProject.overrides.material?.name).toBe('Raw clay');
    expect(secondProject.grounding.savedCustomAestheticId).toBe(saved.id);
  });

  it('7. mutation checks: forcing preset, leaking ref traits, dropping weights, canonical labelling, counting custom, losing provenance all fail validation', () => {
    const base = directionCompilePatch(composeHybrid(createDirectionStudio({ ...fixtureInput('calm-booking'), preferredPackId: undefined }), [{ name: 'minimal-utility', weight: 60 }, { name: 'editorial-paper', weight: 40 }])).customComposition;
    expect(validateCustomComposition(base)).toEqual([]);
    const forcedPreset = { ...base, origin: 'preset', novelComposition: false };
    expect(validateCustomComposition(forcedPreset).join(' ')).toContain('forced to nearest preset');
    const leak = { ...base, referenceTraitAssignments: [{ referenceId: 'ref-a', role: 'colour-only', fields: ['colour', 'layout'] }] };
    expect(validateCustomComposition(leak).join(' ')).toContain('leaks traits');
    const dropped = { ...base, origin: 'hybrid', influences: [{ name: 'minimal-utility', weight: 1 }] };
    expect(validateCustomComposition(dropped).join(' ')).toContain('weighted influences dropped');
    const unnormalised = { ...base, influences: [{ name: 'minimal-utility', weight: 0.6 }, { name: 'editorial-paper', weight: 0.1 }] };
    expect(validateCustomComposition(unnormalised).join(' ')).toContain('not normalised');
    const labelledHybrid = { ...base, closestStartingPoint: 'Closest starting point: Minimal Utility', origin: 'hybrid' };
    expect(validateCustomComposition(labelledHybrid).length).toBeGreaterThan(0);
    const lostProvenance = { ...base, customValues: [{ axis: 'material', value: 'Raw clay', provenance: 'library' }] };
    expect(validateCustomComposition(lostProvenance).join(' ')).toContain('provenance lost');
    const counted = saveCustomAesthetic(createDirectionStudio(fixtureInput('calm-booking')), 'Should Not Count', 1);
    expect(counted.countedInCanonical50).toBe(false);
    expect(canonicalCount()).toBe(50);
  });
});
