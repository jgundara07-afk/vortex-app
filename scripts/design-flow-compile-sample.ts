// Compile one real design-flow selection through the shipped compiler and write the outputs as
// inspectable evidence in docs/design-flow/samples. Run:
//   node --experimental-strip-types scripts/design-flow-compile-sample.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFlow, compileInputFromLegacy } from '../src/compiler/index.ts';
import { defaultPicks } from '../src/v2/designEngine.ts';
import { aestheticById } from '../src/designFlow/data.ts';
import { buildPatch, type FlowState } from '../src/designFlow/patch.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs/design-flow/samples');
mkdirSync(outDir, { recursive: true });

const idea = 'a private galaxy music library for calm evenings';
const card = aestheticById('world:stained-glass-glow');
const flow: FlowState = {
  selectedAestheticId: card.id,
  rejectedAesthetics: ['world:vintage-trade-card'],
  likedAesthetics: [],
  lessAesthetics: [],
  referenceRole: 'base',
  imageryId: 'imagery:real:cottier-stained-glass-window',
  colors: { ground: '#101820', surface: '#18242E', ink: '#F4EFE6', soft: '#C8D3DC', accent: '#E0A23C', line: '#3B4A5C' },
  lockedRoles: ['accent'],
  harmonyMode: 'analogous',
  motionId: 'snappy-spring',
  motionIntensity: 80,
  motionLocked: true,
  motionRejected: ['tactile-press'],
  motionLiked: ['data-pulse'],
  motionLess: ['ambient-float'],
  reducedMotion: false,
  categoryPicks: { typography: '', layout: 'layouts:single-task', components: '', material: 'materials:paper-grain', effects: '', sound: '', copyVoice: '', accessibility: '', libraries: '' },
  categoryCustom: { copyVoice: 'Warm and plain, like a friend' },
  categoryLocks: ['layout'],
  categoryBans: { sound: ['coin-arcade'] },
  excludedTraits: ['Painted Trade Card'],
  templateName: 'Evening Glass',
  colorSource: 'template',
  colorSourceLabel: 'Evening Glass (Yours)',
};
const patch = buildPatch(flow);
const base = compileInputFromLegacy(
  idea,
  { idea, who: 'Jatin and friends', features: 'Save albums, play tracks, search the library', look: 'calm and warm', success: 'Calm evenings with favourite music', not: 'No ads', skill: 'Beginner', time: 'one day', name: 'Galaxy Library', specifics: '' },
  defaultPicks(idea),
  { value: 'Galaxy Library', status: 'explicit' },
);
const result = compileFlow({
  ...base,
  librarySelections: patch.librarySelections,
  referenceSelections: patch.referenceSelections,
  paletteColors: patch.palette.colors,
  paletteStudioLabel: patch.palette.label,
  paletteStudioMode: patch.palette.mode,
  ...(patch.palette.harmony ? { paletteHarmony: patch.palette.harmony } : {}),
  paletteLockedRoles: patch.palette.lockedRoles,
  customComposition: patch.customComposition,
});
const o = result.graph.outputs;
const files: Array<[string, string]> = [
  ['DESIGN.md', o.designMd],
  ['ARCHITECTURE.md', o.architectureMd],
  ['VORTEX-PROMPT.md', o.promptMd],
  ['INFERENCE.json', o.inferenceJson],
  ['REFERENCES.md', o.referencesMd],
  ['REFERENCES.json', o.referencesJson],
];
for (const [name, text] of files) writeFileSync(join(outDir, name), text);
writeFileSync(join(outDir, 'selection.json'), JSON.stringify({ idea, flow, patch }, null, 2));

// Second sample: an inspiration-only software world. Its reference stays inspiration only, never exported.
const softCard = aestheticById('world:soft-notebook-pages');
const softFlow: FlowState = {
  ...flow,
  selectedAestheticId: softCard.id,
  imageryId: softCard.imageryId,
  colors: { ...softCard.baseColors },
  lockedRoles: [],
  templateName: '',
  colorSource: 'aesthetic',
  colorSourceLabel: `${softCard.name} palette`,
};
const softPatch = buildPatch(softFlow);
const softResult = compileFlow({
  ...base,
  librarySelections: softPatch.librarySelections,
  referenceSelections: softPatch.referenceSelections,
  paletteColors: softPatch.palette.colors,
  paletteStudioLabel: softPatch.palette.label,
  paletteStudioMode: softPatch.palette.mode,
  paletteLockedRoles: softPatch.palette.lockedRoles,
  customComposition: softPatch.customComposition,
});
const so = softResult.graph.outputs;
const softDir = join(outDir, 'inspiration-only');
mkdirSync(softDir, { recursive: true });
const softFiles: Array<[string, string]> = [
  ['DESIGN.md', so.designMd],
  ['ARCHITECTURE.md', so.architectureMd],
  ['VORTEX-PROMPT.md', so.promptMd],
  ['INFERENCE.json', so.inferenceJson],
  ['REFERENCES.md', so.referencesMd],
  ['REFERENCES.json', so.referencesJson],
];
for (const [name, text] of softFiles) writeFileSync(join(softDir, name), text);
writeFileSync(join(softDir, 'selection.json'), JSON.stringify({ idea, flow: softFlow, patch: softPatch }, null, 2));

console.log(`WROTE ${files.length} outputs + selection.json to docs/design-flow/samples and the same set for ${softCard.id} to docs/design-flow/samples/inspiration-only`);
console.log(`lint: ${result.lint.checks.filter((c) => c.pass).length}/${result.lint.checks.length} checks pass; inspiration-only sample lint: ${softResult.lint.checks.filter((c) => c.pass).length}/${softResult.lint.checks.length}`);
