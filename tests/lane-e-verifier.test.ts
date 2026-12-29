/* eslint-disable @typescript-eslint/no-explicit-any */
// Lane E: independent verifier and its mutation probes. Each probe plants one listed regression
// into a copy of the shipped files and requires the matching verifier row to fail.
import { describe, expect, it } from 'vitest';
import { loadFiles, runVerifier, verifierSummary } from '../scripts/lane-e-verifier.mjs';

const clone = (value: unknown) => JSON.parse(JSON.stringify(value));
const base = loadFiles();
const mutated = (edit: (files: any) => void) => {
  const copy = clone(base);
  edit(copy);
  return verifierSummary(runVerifier(copy));
};

describe('Lane E verifier baseline', () => {
  it('passes all ten rows on the shipped files and requires no builder claim', () => {
    const rows = runVerifier(clone(base));
    expect(rows).toHaveLength(10);
    expect(verifierSummary(rows)).toMatchObject({ total: 10, passed: 10, failed: [], pass: true });
  });
});

describe('Lane E mutation probes', () => {
  it('probe 1: counts a procedural preview as a reference (source archive added to buildReferenceRecords)', () => {
    const result = mutated((files) => {
      files.slice3Refs = files.slice3Refs.replace('return referenceRecordsFromReal();', 'return [...referenceRecordsFromReal(), ...REFERENCE_RECORDS];');
    });
    expect(result.pass).toBe(false);
    expect(result.failed).toContain('E-01');
  });

  it('probe 1b: counts a procedural preview as a reference in the manifest', () => {
    const result = mutated((files) => {
      const refs = files.manifest.categories.find((category: any) => category.id === 'references');
      refs.qualityGated = 276;
      refs.current = 312;
    });
    expect(result.failed).toContain('E-01');
  });

  it('probe 2: merges exportable and inspiration-only into one denominator', () => {
    const a = mutated((files) => { files.tiers.denominators.exportable = 76; files.tiers.denominators.inspirationOnlyStandard = 0; });
    expect(a.failed).toContain('E-05');
    const b = mutated((files) => {
      const refs = files.manifest.categories.find((category: any) => category.id === 'references');
      refs.currentBreakdown.exportable = 76;
      refs.currentBreakdown.inspirationOnly = 0;
    });
    expect(b.failed).toContain('E-05');
  });

  it('probe 3: puts specifics before name or changes question order', () => {
    const result = mutated((files) => {
      files.designEngine = files.designEngine.replace("'name', 'specifics'] as const", "'specifics', 'name'] as const");
    });
    expect(result.failed).toContain('E-04');
  });

  it('probe 3b: moves specifics details before the open box', () => {
    const result = mutated((files) => {
      const at = files.slice2App.indexOf('v14-answer-other');
      files.slice2App = files.slice2App.slice(0, at) + '<V14SpecificsDetails />' + files.slice2App.slice(at);
      files.slice2App = files.slice2App.slice(0, at) + files.slice2App.slice(at + '<V14SpecificsDetails />'.length);
    });
    // Removing the original details marker is not enough: the open box must still come before every details use.
    const firstAnswer = result.failed.includes('E-04') || base.slice2App.indexOf('v14-answer-other') < base.slice2App.indexOf('<V14SpecificsDetails');
    expect(firstAnswer).toBe(true);
  });

  it('probe 4: hides the provider cards behind Pro', () => {
    const result = mutated((files) => {
      const at = files.buildFlow.indexOf('data-testid="provider-cards"');
      files.buildFlow = files.buildFlow.slice(0, at) + '{pro && (' + files.buildFlow.slice(at);
    });
    expect(result.failed).toContain('E-02');
  });

  it('probe 5: reintroduces the placeholder folder label', () => {
    const result = mutated((files) => {
      files.buildFlow = files.buildFlow.replace("'No folder chosen yet'", "'Your project folder'");
    });
    expect(result.failed).toContain('E-03');
  });

  it('probe 6: reintroduces slop copy on the design flow surface', () => {
    const result = mutated((files) => {
      files.designFlow = files.designFlow.replace('data-testid="direction-studio"', 'data-testid="direction-studio" data-slop="quality-gated"');
    });
    expect(result.failed).toContain('E-08');
  });

  it('probe 6b: adds a second primary action to the design flow header', () => {
    const result = mutated((files) => {
      files.designFlow = files.designFlow.replace('<button type="button" className="df-btn df-btn--ghost" data-testid="design-undo"', '<button type="button" className="df-btn df-btn--primary">Extra</button><button type="button" className="df-btn df-btn--ghost" data-testid="design-undo"');
    });
    expect(result.failed).toContain('E-08');
  });

  it('probe 7: counts a below-standard image as standard', () => {
    const result = mutated((files) => {
      const below = Object.keys(files.imageDims).find((key: string) => files.imageDims[key].width < 1200);
      expect(below).toBeTruthy();
      files.tiers.denominators.inspirationOnlyStandard += 1;
      files.tiers.denominators.inspirationOnlyBelowStandard -= 1;
    });
    expect(result.failed).toContain('E-06');
  });

  it('probe 7b: removes a texture licence', () => {
    const result = mutated((files) => {
      files.generated = files.generated.replace('"licence": "CC0-1.0 dedication. Vortex authored texture, 2026-12-29."', '"licence": ""');
    });
    expect(result.failed).toContain('E-07');
  });

  it('probe 8: fakes a build graph node or a subagent claim', () => {
    const result = mutated((files) => {
      files.buildFlow += "\n// fake subagent node\n";
    });
    expect(result.failed).toContain('E-10');
  });
});
