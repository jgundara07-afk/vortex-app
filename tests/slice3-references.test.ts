// Slice 3 reference repository contracts. Declared before implementation.
// Built from Vortex rules. No model lane ran.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCountManifest, buildSlice2Options, compileFlow } from '../src/compiler/index.ts';
import { buildReferencePack } from '../src/designLibrary/referencePack.ts';
import {
  auditLegacyReferences,
  buildReferenceRecords,
  composeReferenceRoles,
  handleUserReference,
  referenceRightsLedger,
} from '../src/designLibrary/slice3References.ts';
import { cssTraitContractFailures, CSS_TRAIT_REQUIREMENTS } from '../src/designLibrary/aestheticCssContract.ts';

const root = join(import.meta.dirname, '..');
const barberInput = (extra: Record<string, unknown> = {}) => {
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
};

describe('Slice 3 / D2-06 reference repository contracts', () => {
  it('count manifest counts real references only: 76 standard real images with separate exportable (12) and inspiration-only (64) denominators', () => {
    const manifest = buildCountManifest();
    const refs = manifest.categories.find((category) => category.id === 'references');
    expect(refs).toBeDefined();
    expect(refs!.pilot).toBe(200);
    expect(refs!.current, 'current records including tagged remainder').toBe(112);
    expect(refs!.qualityGated, 'quality-gated references').toBe(76);
    expect(refs!.currentBreakdown.imageBacked, 'image-backed').toBe(76);
    expect(refs!.currentBreakdown.exportable + refs!.currentBreakdown.inspirationOnly).toBe(76);
    expect(refs!.currentBreakdown.exportable, 'exportable denominator').toBe(12);
    expect(refs!.currentBreakdown.inspirationOnly, 'inspiration-only denominator').toBe(64);
    expect(refs!.currentBreakdown.inspirationOnlyBelowStandard, 'below 1200px').toBe(7);
    expect(refs!.currentBreakdown.proceduralNotCounted, 'procedural never counted').toBe(200);
    expect(manifest.summary.pilotTotal).toBe(679);
  });

  it('rights ledger lists source, date, rights class and exportability on every record; unknown/commercial cannot export', () => {
    const ledger = referenceRightsLedger();
    expect(ledger.total).toBe(76);
    expect(ledger.records).toHaveLength(76);
    expect(ledger.exportableTotal).toBe(12);
    expect(ledger.exportableTotal + ledger.inspirationOnlyTotal).toBe(76);
    const ids = new Set<string>();
    for (const record of ledger.records) {
      expect(ids.has(record.id), `duplicate ${record.id}`).toBe(false);
      ids.add(record.id);
      expect(record.sourceName.length, record.id).toBeGreaterThan(2);
      expect(record.acquisitionDate, record.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(record.rightsClass.length, record.id).toBeGreaterThan(2);
      expect(typeof record.exportable, record.id).toBe('boolean');
      expect(record.licence.length, record.id).toBeGreaterThan(2);
      expect(record.allowedUse.length, record.id).toBeGreaterThan(4);
      expect(record.attribution.length, record.id).toBeGreaterThan(2);
      expect(record.expiryNote.length, record.id).toBeGreaterThan(2);
      expect(record.imageHash, record.id).toMatch(/^[a-f0-9]{64}$/);
      if (record.rightsClass === 'unknown' || record.rightsClass === 'commercial-screenshot') {
        expect(record.exportable, `${record.id} rights class`).toBe(false);
      }
      if (record.exportable) {
        expect(['user-supplied', 'licensed', 'public-domain']).toContain(record.rightsClass);
      }
    }
  });

  it('has 76 standard real-image records with real JPEG files, sources, licences, traits, do/do-not, tokens and roles', () => {
    const records = buildReferenceRecords();
    const ledger = referenceRightsLedger();
    expect(records).toHaveLength(76);
    const byDistribution = ledger.byDistribution;
    expect(byDistribution.software).toBe(64);
    expect(byDistribution['editorial-print']).toBe(4);
    expect(byDistribution['other-non-software']).toBe(8);
    expect(byDistribution.software + byDistribution.games + byDistribution['editorial-print'] + byDistribution['other-non-software']).toBe(76);
    const hashes = new Set<string>();
    for (const record of records) {
      expect(record.preview, `${record.id} preview path`).toMatch(/^\/(references-real|library)\/[a-z0-9-]+\.jpg$/);
      expect(record.preview, `${record.id} never procedural`).not.toMatch(/^\/references\//);
      const previewFile = join(root, 'public', record.preview);
      const thumbFile = join(root, 'public', record.thumb);
      expect(existsSync(previewFile), `${record.id} preview file`).toBe(true);
      expect(existsSync(thumbFile), `${record.id} thumb file`).toBe(true);
      const preview = readFileSync(previewFile);
      expect(preview.subarray(0, 3).toString('hex'), `${record.id} JPEG signature`).toBe('ffd8ff');
      expect(record.sourceUrl.startsWith('https://'), `${record.id} source url`).toBe(true);
      expect(record.licence.length, `${record.id} licence`).toBeGreaterThan(8);
      expect(hashes.has(record.imageHash), `${record.id} duplicate image hash`).toBe(false);
      hashes.add(record.imageHash);
      expect(record.traitToTake.length, record.id).toBeGreaterThan(10);
      expect(record.doAdapt.length, record.id).toBeGreaterThan(0);
      expect(record.doNot.length, record.id).toBeGreaterThan(0);
      expect(record.tokens.length, record.id).toBeGreaterThanOrEqual(4);
      expect(record.roles.length, record.id).toBeGreaterThan(0);
      expect(record.role.length, record.id).toBeGreaterThan(1);
      expect(record.traits.paletteAnchors.length, record.id).toBeGreaterThan(0);
      expect(record.traits.typeFeel.length, record.id).toBeGreaterThan(2);
      expect(record.compatibility.productTypes.length, record.id).toBeGreaterThan(0);
      expect(record.rightsStatus, record.id).toBe(record.exportable ? 'clear' : record.rightsStatus);
    }
  });

  it('audits the legacy 87 references (71 library images + 16 taste cards) and reports passed vs failed with reasons', () => {
    const audit = auditLegacyReferences();
    expect(audit.attempted).toBe(87);
    expect(audit.entries).toHaveLength(87);
    expect(audit.passed + audit.failed).toBe(87);
    expect(audit.entries.filter((entry) => entry.source === 'library')).toHaveLength(71);
    expect(audit.entries.filter((entry) => entry.source === 'taste-card')).toHaveLength(16);
    for (const entry of audit.entries) {
      expect(entry.pass, entry.id).toBe(entry.rightsPass && entry.previewPass && entry.traitPass);
      if (!entry.pass) expect(entry.blockers.length, entry.id).toBeGreaterThan(0);
    }
    expect(audit.passed, 'legacy entries lacking clear rights/product preview/traits').toBe(0);
    expect(audit.failed).toBe(87);
  });

  it('maps base, accent, reject and role-only references into section 16 composition without requiring an aestheticId', () => {
    const records = buildReferenceRecords();
    const base = records.find((record) => record.roles.includes('base'))!;
    const accent = records.find((record) => record.id !== base.id && record.roles.includes('accent'))!;
    const layout = records.find((record) => record.id !== base.id && record.roles.includes('layout-only'))!;
    const reject = records.find((record) => ![base.id, accent.id, layout.id].includes(record.id) && record.roles.includes('reject'))!;
    const result = composeReferenceRoles([
      { id: base.id, role: 'base' },
      { id: accent.id, role: 'accent' },
      { id: layout.id, role: 'layout-only' },
      { id: reject.id, role: 'reject' },
    ], records);
    expect(result.presetIdentityRequired).toBe(false);
    expect(result.base?.id).toBe(base.id);
    expect(result.accent?.id).toBe(accent.id);
    expect(result.reject).toContain(reject.id);
    expect(result.weights[base.id]).toBeGreaterThan(result.weights[accent.id]!);
    expect(result.weights[layout.id]).toBeGreaterThan(0);
    expect(result.weights[reject.id] ?? 0).toBe(0);
    expect(result.fields.layout.some((line) => line.includes(layout.name))).toBe(true);
    expect(result.fields.colour.some((line) => line.includes(accent.name))).toBe(true);
    const serialized = JSON.stringify({ records: records.map((record) => ({ id: record.id, traits: record.traits, tokens: record.tokens })), result });
    expect(serialized).not.toContain('aestheticId');
  });

  it('wires reference selections into DesignGraph, compiled prompt, REFERENCES.md and INFERENCE.json, and rejects inspiration-only files from export', () => {
    const records = buildReferenceRecords();
    const base = records.find((record) => record.roles.includes('base'))!;
    const accent = records.find((record) => record.id !== base.id && record.roles.includes('accent'))!;
    const reject = records.find((record) => ![base.id, accent.id].includes(record.id) && record.roles.includes('mood-only')) ?? records[2];
    const { graph } = compileFlow(barberInput({ referenceSelections: [
      { id: base.id, role: 'base' },
      { id: accent.id, role: 'accent' },
      { id: reject.id, role: 'reject' },
    ] }));
    const design = graph.design as unknown as { referenceSelections?: unknown[]; referenceComposition?: { fields?: { colour?: string[] } } };
    expect(design.referenceSelections?.length).toBe(3);
    expect(design.referenceComposition?.fields?.colour?.some((line) => line.includes(accent.name))).toBe(true);
    const outputs = graph.outputs as unknown as { referencesMd?: string; promptMd: string; inferenceJson: string; designMd: string; architectureMd: string };
    expect(outputs.referencesMd, 'REFERENCES.md output').toBeTypeOf('string');
    expect(outputs.referencesMd!).toContain(base.name);
    expect(outputs.referencesMd!).toContain(base.traitToTake);
    expect(outputs.referencesMd!).toContain('Do not');
    expect(outputs.referencesMd!).toContain('vision unavailable');
    expect(outputs.promptMd).toContain('view every image');
    expect(outputs.promptMd).toContain('vision unavailable');
    expect(outputs.referencesMd!).not.toContain(reject.name);
    expect(outputs.inferenceJson).toContain(base.id);
    expect(outputs.inferenceJson).toContain(accent.id);
    expect(outputs.inferenceJson).toContain('"role":"accent"');
    for (const text of [outputs.designMd, outputs.architectureMd, outputs.promptMd, outputs.inferenceJson, outputs.referencesMd!]) {
      expect(text, 'no canonical aestheticId requirement').not.toMatch(/requires? (an? )?aestheticId/i);
    }
  });

  it('exports a reference pack with five required files, vision instructions, hashes and a degraded no-vision label', () => {
    const records = buildReferenceRecords();
    const base = records.find((record) => record.roles.includes('base') && record.exportable)!;
    const accent = records.find((record) => record.id !== base.id && record.roles.includes('accent') && record.exportable)!;
    const pack = buildReferencePack({
      title: 'Chair & Comb',
      selections: [{ id: base.id, role: 'base' }, { id: accent.id, role: 'accent' }],
      visionAvailable: false,
      palette: { ground: '#F4EFE6', surface: '#FFFDF8', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' },
      typography: { display: 'Georgia', body: 'system-ui', label: 'IBM Plex Mono' },
      material: 'Warm paper',
    });
    for (const required of ['.vortex/references/base.png', '.vortex/references/accent.png', '.vortex/references/font-specimen.png', '.vortex/references/palette.png', '.vortex/references/material.png', '.vortex/REFERENCES.md', '.vortex/references.json']) {
      expect(pack.files.some((file) => file.path === required), required).toBe(true);
    }
    expect(pack.files.find((file) => file.path === '.vortex/references/base.png')?.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(pack.files.find((file) => file.path === '.vortex/references/base.png')?.sha256).toBe(base.imageHash);
    expect(pack.visionInstruction).toContain('view every image');
    expect(pack.visionInstruction).toContain('vision unavailable');
    expect(pack.degradedLabel.length).toBeGreaterThan(10);
    expect(pack.degradedLabel.toLowerCase()).toContain('degraded');
    expect(pack.degradedLabel.toLowerCase()).toContain('token-only');
    expect(pack.referencesMd).toContain(base.name);
    expect(pack.referencesMd).toContain(base.rightsClass);
    expect(pack.referencesMd).toContain(base.sourceName);
    expect(pack.referencesJson).toContain(base.id);
    const manifest = JSON.parse(pack.referencesJson) as { files?: Array<{ path: string; sha256: string }>; degraded?: string };
    expect(manifest.files?.some((file) => file.path === '.vortex/references/base.png')).toBe(true);
    expect(manifest.degraded?.toLowerCase()).toContain('degraded');
  });

  it('handles user upload, link, paste image, named and described modes with honest failure labels and no scraping', () => {
    const upload = handleUserReference({ mode: 'upload', fileName: 'my-shot.png', value: 'data:image/png;base64,AAAA' });
    expect(upload.ok).toBe(true);
    expect(upload.record?.rightsClass).toBe('user-supplied');
    expect(upload.record?.exportable).toBe(true);
    expect(upload.record?.preview).toContain('data:image');
    const link = handleUserReference({ mode: 'link', value: 'https://example.com/page' });
    expect(link.ok).toBe(false);
    expect(link.label.toLowerCase()).toMatch(/not fetched|local|link/);
    const badImage = handleUserReference({ mode: 'paste-image', value: 'not-an-image' });
    expect(badImage.ok).toBe(false);
    expect(badImage.label.toLowerCase()).toMatch(/decode|image|invalid/);
    const named = handleUserReference({ mode: 'named', value: 'Airport wayfinding board' });
    expect(named.ok).toBe(true);
    expect(named.label.toLowerCase()).toMatch(/traits|named|assumed/);
    expect(named.record?.rightsClass).toBe('unknown');
    expect(named.record?.exportable).toBe(false);
    const described = handleUserReference({ mode: 'described', value: 'warm paper, red stamp, dense columns' });
    expect(described.ok).toBe(true);
    expect(described.label.toLowerCase()).toMatch(/described|no image|token/);
    expect(described.record?.rightsClass).toBe('user-supplied');
    expect(described.record?.exportable).toBe(false);
    const source = readFileSync(join(root, 'src', 'designLibrary', 'slice3References.ts'), 'utf8') + readFileSync(join(root, 'src', 'designLibrary', 'referencePack.ts'), 'utf8');
    expect(source).not.toMatch(/fetch\(|axios|mobbin|cosmos|refero|awwwards/i);
  });

  it('closes the CSS trait gate with a stylesheet contract and rule-deletion probes; ranker copy is not duplicated and Gate 2 label stays honest', () => {
    const css = readFileSync(join(root, 'src', 'v2', 'slice2.css'), 'utf8');
    expect(CSS_TRAIT_REQUIREMENTS.length).toBeGreaterThanOrEqual(3);
    expect(cssTraitContractFailures(css)).toEqual([]);
    const editorial = css.replace(/\.dl-ae-columns\s*\{[^}]*\}/, '.dl-ae-columns { display: block; }');
    expect(cssTraitContractFailures(editorial).join(' | ')).toMatch(/editorial/i);
    const pixel = css.replace(/(\.dl-ae--pixel\s*\{[^}]*?)background-size:\s*8px 8px;?/, '$1');
    expect(cssTraitContractFailures(pixel).join(' | ')).toMatch(/pixel/i);
    const brutalist = css.replace(/(\.dl-ae--brutalist\s*\{[^}]*?)border-radius:\s*0;?/, '$1');
    expect(cssTraitContractFailures(brutalist).join(' | ')).toMatch(/brutalist/i);
    const panelSource = readFileSync(join(root, 'src', 'v2', 'DesignLibraryPanel.tsx'), 'utf8');
    expect(panelSource).not.toContain('data-rank-summary');
    expect(panelSource).not.toContain('not passed to Gate 2');
    expect(panelSource).toContain('they carry into the plan and the build prompt');
    expect(buildSlice2Options().length).toBe(289);
  });
});
