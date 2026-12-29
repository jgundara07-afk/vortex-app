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
  designReferenceId: 'software:apple-music',
  designReferenceRole: 'base',
  softwareChosen: true,
  softwareLocked: true,
  softwareRejected: ['software:deezer'],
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

// Third sample: a painting style with a custom non-painting palette proves style and colour are separate.
const paintCard = aestheticById('world:woven-pattern-cloth');
const paintFlow: FlowState = {
  ...flow,
  selectedAestheticId: paintCard.id,
  imageryId: paintCard.imageryId,
  colors: { ground: '#F4E9D8', surface: '#FFFBF3', ink: '#1C2A2E', soft: '#5C6B6E', accent: '#C24B2A', line: '#D8C7B4' },
  lockedRoles: ['accent'],
  templateName: '',
  colorSource: 'custom',
  colorSourceLabel: 'Hand-picked colors',
  designReferenceId: 'software:apple-music',
  designReferenceRole: 'base',
  softwareChosen: true,
  referenceRole: 'base',
};
const paintPatch = buildPatch(paintFlow);
const paintResult = compileFlow({
  ...base,
  librarySelections: paintPatch.librarySelections,
  referenceSelections: paintPatch.referenceSelections,
  paletteColors: paintPatch.palette.colors,
  paletteStudioLabel: paintPatch.palette.label,
  paletteStudioMode: paintPatch.palette.mode,
  paletteLockedRoles: paintPatch.palette.lockedRoles,
  customComposition: paintPatch.customComposition,
});
const po = paintResult.graph.outputs;
const paintDir = join(outDir, 'painting-custom');
mkdirSync(paintDir, { recursive: true });
for (const [name, text] of [['DESIGN.md', po.designMd], ['ARCHITECTURE.md', po.architectureMd], ['VORTEX-PROMPT.md', po.promptMd], ['INFERENCE.json', po.inferenceJson], ['REFERENCES.md', po.referencesMd], ['REFERENCES.json', po.referencesJson]] as Array<[string, string]>) writeFileSync(join(paintDir, name), text);
writeFileSync(join(paintDir, 'selection.json'), JSON.stringify({ idea, flow: paintFlow, patch: paintPatch }, null, 2));

// Fourth sample: from scratch with no preset world, independent parts, and a novel prompt label.
const scratchFlow: FlowState = {
  ...flow,
  selectedAestheticId: paintCard.id,
  fromScratch: true,
  scratchWorldChosen: false,
  imageryId: 'imagery:real:tiffany-favrile-vase',
  referenceRole: 'blank',
  designReferenceId: 'software:soundcloud',
  designReferenceRole: 'base',
  softwareChosen: true,
  softwareLocked: false,
  softwareRejected: [],
  categoryPicks: { typography: 'typography:editorial-serif', layout: 'layouts:single-task', components: '', material: 'materials:paper-grain', effects: '', sound: '', copyVoice: '', accessibility: '', libraries: '' },
  colors: { ground: '#F7F6F2', surface: '#FFFFFF', ink: '#1E1E1E', soft: '#595959', accent: '#2F5D8A', line: '#D8D6D0' },
  lockedRoles: [],
  motionId: 'calm-fade',
  motionIntensity: 50,
  templateName: '',
  colorSource: 'custom',
  colorSourceLabel: 'Started from scratch: your colors',
  categoryPicks: { typography: '', layout: 'layouts:single-task', components: '', material: '', effects: '', sound: '', copyVoice: '', accessibility: '', libraries: '' },
  categoryCustom: { copyVoice: 'Plain and kind' },
  categoryLocks: [],
  categoryBans: {},
  rejectedAesthetics: ['world:vintage-trade-card'],
  excludedTraits: ['Painted Trade Card'],
  lockedAesthetics: [],
};
const scratchPatch = buildPatch(scratchFlow);
const scratchResult = compileFlow({
  ...base,
  librarySelections: scratchPatch.librarySelections,
  referenceSelections: scratchPatch.referenceSelections,
  paletteColors: scratchPatch.palette.colors,
  paletteStudioLabel: scratchPatch.palette.label,
  paletteStudioMode: scratchPatch.palette.mode,
  paletteLockedRoles: scratchPatch.palette.lockedRoles,
  customComposition: scratchPatch.customComposition,
});
const so2 = scratchResult.graph.outputs;
const scratchDir = join(outDir, 'from-scratch');
mkdirSync(scratchDir, { recursive: true });
for (const [name, text] of [['DESIGN.md', so2.designMd], ['ARCHITECTURE.md', so2.architectureMd], ['VORTEX-PROMPT.md', so2.promptMd], ['INFERENCE.json', so2.inferenceJson], ['REFERENCES.md', so2.referencesMd], ['REFERENCES.json', so2.referencesJson]] as Array<[string, string]>) writeFileSync(join(scratchDir, name), text);
writeFileSync(join(scratchDir, 'selection.json'), JSON.stringify({ idea, flow: scratchFlow, patch: scratchPatch }, null, 2));

for (const [label, res] of [['inspiration', softResult], ['main', result]] as const) { const bad = res.lint.checks.filter((c) => !c.pass); if (bad.length) console.log('LINT FAIL', label, bad.map((c) => `${c.id}: ${c.detail}`).join(' || ').slice(0, 500)); }
console.log(`WROTE ${files.length} outputs + selection.json to docs/design-flow/samples, plus inspiration-only, painting-custom and from-scratch sets`);
console.log(`lint: main ${result.lint.checks.filter((c) => c.pass).length}/${result.lint.checks.length}; inspiration ${softResult.lint.checks.filter((c) => c.pass).length}/${softResult.lint.checks.length}; painting-custom ${paintResult.lint.checks.filter((c) => c.pass).length}/${paintResult.lint.checks.length}; from-scratch ${scratchResult.lint.checks.filter((c) => c.pass).length}/${scratchResult.lint.checks.length}`);
