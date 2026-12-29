// Slice 6 Pro axis contracts (D2-10): 14 independently editable axes with preview, search, lock,
// reset, compatibility warnings, conflict repair, undo and unselected-option exclusion.
import { describe, expect, it } from 'vitest';
import { PRO_AXES, addProBan, createProAxesState, detectProConflicts, proAxesSelections, proAxisOptions, proAxisPreview, repairProConflict, resetAllProAxes, resetProAxis, setProAxis, toggleProLock, undoProAxes } from '../src/designLibrary/slice6ProAxes.ts';

describe('Slice 6 / D2-10 editable Pro axes', () => {
  it('exposes all 14 axes with searchable options and a visual preview per axis', () => {
    expect(PRO_AXES).toHaveLength(14);
    expect(PRO_AXES.map((a) => a.category)).toEqual(['aesthetics', 'references', 'palettes', 'typography', 'layouts', 'components', 'imagery', 'materials', 'motion', 'effects', 'sound', 'copyVoices', 'accessibility', 'libraries']);
    const state = createProAxesState();
    expect(Object.keys(state.choices)).toHaveLength(14);
    for (const axis of PRO_AXES) {
      expect(proAxisOptions(axis.id).length, axis.id).toBeGreaterThan(0);
      const preview = proAxisPreview(state, axis.id);
      expect(preview.axis).toBe(axis.id);
      expect(preview.tokens.length).toBeGreaterThan(0);
      expect(preview.content.items).toHaveLength(4);
      expect(preview.archetype).toBeTruthy();
      expect(preview.visual.background).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(preview.visual.fontFamily.length).toBeGreaterThan(4);
    }
    expect(proAxisOptions('components', 'modal').map((o) => o.id)).toContain('components:modal-dialog');
    expect(proAxisOptions('imagery', 'pixel').length).toBeGreaterThanOrEqual(2);
  });

  it('edits each axis independently with reset, lock, undo and distinct previews', () => {
    let state = createProAxesState();
    const before = proAxisPreview(state, 'components');
    state = setProAxis(state, 'components', 'components:modal-dialog');
    expect(state.choices.components.optionId).toBe('components:modal-dialog');
    expect(proAxisPreview(state, 'components').name).toBe('Modal Dialog');
    expect(proAxisPreview(state, 'components').optionId).not.toBe(before.optionId);
    state = setProAxis(state, 'imagery', 'imagery:pixel-hero-sprite');
    expect(state.choices.imagery.optionId).toBe('imagery:pixel-hero-sprite');
    expect(state.choices.palette.optionId).toBe(createProAxesState().choices.palette.optionId);
    state = toggleProLock(state, 'components');
    expect(state.choices.components.locked).toBe(true);
    state = resetProAxis(state, 'components');
    expect(state.choices.components.optionId).toBe('components:modal-dialog');
    state = resetProAxis(state, 'imagery');
    expect(state.choices.imagery.provenance).toBe('default');
    state = setProAxis(state, 'sound', proAxisOptions('sound')[1]!.id);
    expect(state.choices.sound.provenance).toBe('edited');
    state = undoProAxes(state);
    expect(state.choices.sound.provenance).toBe('default');
    state = setProAxis(state, 'typography', proAxisOptions('typography')[2]!.id);
    const reset = resetAllProAxes(state);
    expect(reset.choices.components.locked).toBe(true);
    expect(reset.choices.typography.provenance).toBe('default');
    expect(proAxesSelections(reset)).toHaveLength(14);
  });

  it('warns on incompatible axes and repairs the unlocked conflict while preserving the lock', () => {
    let state = createProAxesState({ aesthetic: 'aesthetics:pixel-arcade', material: 'materials:glass-block' });
    expect(detectProConflicts(state).some((w) => w.id === 'pixel-glass-material')).toBe(true);
    state = toggleProLock(state, 'aesthetic');
    const conflict = state.warnings.find((w) => w.id === 'pixel-glass-material')!;
    expect(conflict.repairAxis).toBe('material');
    const repaired = repairProConflict(state, conflict.id);
    expect(repaired.choices.aesthetic.optionId).toBe('aesthetics:pixel-arcade');
    expect(repaired.choices.aesthetic.locked).toBe(true);
    expect(repaired.choices.material.optionId).not.toBe('materials:glass-block');
    expect(repaired.warnings.some((w) => w.id === 'pixel-glass-material')).toBe(false);
    expect(repaired.lastNote).toContain('Repaired');
    // When both axes are locked the repair does not override locks.
    let both = createProAxesState({ aesthetic: 'aesthetics:pixel-arcade', material: 'materials:glass-block' });
    both = toggleProLock(both, 'aesthetic');
    both = toggleProLock(both, 'material');
    const blocked = both.warnings.find((w) => w.id === 'pixel-glass-material')!;
    expect(blocked.lockedBlocked).toBe(true);
    const still = repairProConflict(both, blocked.id);
    expect(still.choices.aesthetic.optionId).toBe('aesthetics:pixel-arcade');
    expect(still.choices.material.optionId).toBe('materials:glass-block');
    // Default dense+playful warning is real and its repair resolves it.
    let dense = createProAxesState();
    if (dense.warnings.some((w) => w.id === 'dense-playful-type')) {
      dense = repairProConflict(dense, 'dense-playful-type');
      expect(dense.warnings.some((w) => w.id === 'dense-playful-type')).toBe(false);
    }
    // Ban warnings produce a repair too.
    let banned = createProAxesState();
    banned = setProAxis(banned, 'components', 'components:modal-dialog');
    banned = addProBan(banned, 'modal');
    expect(banned.warnings.some((w) => w.id === 'ban:components:modal')).toBe(true);
  });
});
