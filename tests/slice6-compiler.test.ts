// Slice 6 compiler agreement contracts (D2-10 / D2-12): all 14 Pro axes agree across
// DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json, tokens and reference pack,
// and unselected options stay out of the prompt and compiled documents.
import { describe, expect, it } from 'vitest';
import { compileFlow } from '../src/compiler/index.ts';
import { applyLockedLibrarySelections, unselectedLibraryLeakage } from '../src/compiler/libraryCompile.ts';
import { buildAllCurrentOptions, buildSlice2Options } from '../src/designLibrary/index.ts';
import { createProAxesState, proAgreementReport, proAxesCompileInput, proAxesSelections, proAxisOptions, repairProConflict, setProAxis, toggleProLock } from '../src/designLibrary/slice6ProAxes.ts';
import { goldenBriefs } from '../src/designLibrary/slice6Golden.ts';

const barber = goldenBriefs().find((g) => g.id === 'barber-booking')!.input;

function allAxesChosen() {
  let state = createProAxesState({}, ['neon']);
  state = setProAxis(state, 'aesthetic', 'aesthetics:calm-booking');
  state = setProAxis(state, 'references', proAxisOptions('references')[2]!.id);
  state = setProAxis(state, 'palette', 'palette-preset:parchment-tea');
  state = setProAxis(state, 'typography', 'typography:technical-mono');
  state = setProAxis(state, 'layout', 'layouts:master-detail');
  state = setProAxis(state, 'components', 'components:modal-dialog');
  state = setProAxis(state, 'imagery', 'imagery:line-icon-set');
  state = setProAxis(state, 'material', 'materials:paper-grain');
  state = setProAxis(state, 'motion', proAxisOptions('motion')[2]!.id);
  state = setProAxis(state, 'effects', 'effects:flat-safe');
  state = setProAxis(state, 'sound', proAxisOptions('sound')[1]!.id);
  state = setProAxis(state, 'copyVoice', proAxisOptions('copyVoice')[1]!.id);
  state = setProAxis(state, 'accessibility', proAxisOptions('accessibility')[1]!.id);
  state = setProAxis(state, 'libraries', proAxisOptions('libraries')[1]!.id);
  return state;
}

describe('Slice 6 / D2-10 and D2-12 compiler agreement', () => {
  it('compiles all 14 selected Pro axes with agreement across four docs, INFERENCE tokens and references', () => {
    let state = allAxesChosen();
    // Repair any warnings by applying the offered repairs; all choices stay selected.
    for (let i = 0; i < 6 && state.warnings.length; i += 1) state = repairProConflict(state, state.warnings[0]!.id);
    const compiled = compileFlow(proAxesCompileInput(barber, state));
    const outputs = compiled.graph.outputs!;
    const report = proAgreementReport({ design: compiled.graph.design, outputs }, state);
    expect(report.failures).toEqual([]);
    expect(report.pass).toBe(true);
    const inference = JSON.parse(outputs.inferenceJson) as { tokens: Array<{ name: string; hex: string }>; librarySelections?: unknown[]; lockedAxes?: Array<{ id: string }>; referenceSelections?: Array<{ id: string }> };
    for (const pick of proAxesSelections(state)) {
      expect(inference.lockedAxes?.some((item) => item.id === pick.id), pick.id).toBe(true);
      for (const doc of [outputs.designMd, outputs.architectureMd, outputs.promptMd]) expect(doc, `${pick.id} in docs`).toContain(pick.name);
    }
    // Tokens agreement: same names and hex values in DESIGN.md and INFERENCE.json.
    for (const token of compiled.graph.design.tokens) {
      expect(inference.tokens.find((item) => item.name === token.name)?.hex).toBe(token.hex);
      expect(outputs.designMd).toContain(token.hex);
      expect(outputs.promptMd.toUpperCase()).toContain(token.hex.toUpperCase());
    }
    // Reference pack agreement: selected Pro reference appears in the reference pack files too.
    const refChoice = state.choices.references;
    expect(outputs.referencesMd).toContain(refChoice.name);
    expect(outputs.referencesMd).toContain(refChoice.optionId.replace('reference:', 'vortex://references/'));
    expect(outputs.referencesJson).toContain(refChoice.optionId);
    expect(outputs.referencesMd).toContain(refChoice.name);
    expect(compiled.graph.design.referenceSelections?.some((item) => item.id === refChoice.optionId)).toBe(true);
  });

  it('does not apply unselected options and reports leakage if one is injected', () => {
    const state = allAxesChosen();
    const compiled = compileFlow(proAxesCompileInput(barber, state));
    const outputs = compiled.graph.outputs!;
    const selectedIds = new Set(proAxesSelections(state).map((item) => item.id));
    const allOptions = buildAllCurrentOptions();
    const unselected = allOptions.filter((option) => !selectedIds.has(option.id) && ['components', 'imagery', 'layouts', 'palettes'].includes(option.category));
    const graphLike = { design: compiled.graph.design, outputs };
    // Ignore option names that are ordinary UI words already present before Pro picks.
    const baseOutputs = compileFlow(barber).graph.outputs!;
    const baseText = `${baseOutputs.designMd}\n${baseOutputs.architectureMd}\n${baseOutputs.promptMd}\n${baseOutputs.inferenceJson}`.toLowerCase();
    const distinctive = unselected.filter((option) => option.name.length > 14 && !baseText.includes(option.name.toLowerCase()));
    expect(distinctive.length).toBeGreaterThan(10);
    const leaks = unselectedLibraryLeakage(graphLike, distinctive);
    expect(leaks).toEqual([]);
    for (const option of unselected.slice(0, 20)) expect(outputs.promptMd).not.toContain(option.id);
    for (const option of distinctive.slice(0, 12)) {
      expect(outputs.promptMd).not.toContain(option.name);
      expect(outputs.designMd).not.toContain(option.name);
    }
    const injected = { ...graphLike, outputs: { ...outputs, promptMd: `${outputs.promptMd}\nLeaked: ${distinctive[0]!.name}` } };
    expect(unselectedLibraryLeakage(injected, distinctive).length).toBeGreaterThan(0);
    // Selected component/imagery names DO stay in the prompt.
    expect(outputs.promptMd).toContain(state.choices.components.name);
    expect(outputs.promptMd).toContain(state.choices.imagery.name);
  });

  it('keeps compiler agreement after a locked conflict repair and works through applyLockedLibrarySelections', () => {
    let state = createProAxesState({ aesthetic: 'aesthetics:pixel-arcade', material: 'materials:glass-block' });
    state = toggleProLock(state, 'aesthetic');
    const conflict = state.warnings.find((w) => w.id === 'pixel-glass-material')!;
    state = repairProConflict(state, conflict.id);
    const base = compileFlow(barber).graph.design;
    const applied = applyLockedLibrarySelections(base, proAxesSelections(state));
    expect(applied.design.lockedAxes?.length).toBe(14);
    expect(applied.design.typography[0]?.font).toBeTruthy();
    expect(applied.design.tokens.length).toBeGreaterThan(0);
    const compiled = compileFlow(proAxesCompileInput(barber, state));
    expect(proAgreementReport({ design: compiled.graph.design, outputs: compiled.graph.outputs! }, state).failures).toEqual([]);
    // Existing Slice 2 options still compile with their own selections.
    expect(buildSlice2Options().length).toBeGreaterThan(0);
  });
});
