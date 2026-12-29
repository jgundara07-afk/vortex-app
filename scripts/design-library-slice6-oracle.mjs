// Independent Slice 6 oracle: re-reads library, manifest, Pro axes, compiler agreement,
// golden briefs, palette consolidation, UI hooks and evidence.
// Run: node --experimental-strip-types scripts/design-library-slice6-oracle.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAllCurrentOptions, buildCountManifest, buildSlice6Options, validateOptionCatalog, validateSlice6Catalog, SLICE6_COUNTS } from '../src/designLibrary/index.ts';
import { applyLockedLibrarySelections, unselectedLibraryLeakage } from '../src/compiler/libraryCompile.ts';
import { compileFlow } from '../src/compiler/index.ts';
import { PRO_AXES, createProAxesState, detectProConflicts, proAgreementReport, proAxesCompileInput, proAxesSelections, proAxisOptions, proAxisPreview, repairProConflict, resetAllProAxes, resetProAxis, setProAxis, toggleProLock } from '../src/designLibrary/slice6ProAxes.ts';
import { goldenBriefs, JATIN_TATTOO_BRIEF } from '../src/designLibrary/slice6Golden.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');
const checks = [];
function check(name, pass, detail = '') {
  checks.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

// 1. Library counts and manifest.
const all = buildAllCurrentOptions();
const slice6 = buildSlice6Options();
const catalog = validateOptionCatalog(all);
const s6 = validateSlice6Catalog(slice6);
const manifest = buildCountManifest();
const byId = Object.fromEntries(manifest.categories.map((c) => [c.id, c]));
check('60 component recipes and 30 imagery styles are full quality-gated records', slice6.filter((o) => o.category === 'components').length === 60 && slice6.filter((o) => o.category === 'imagery').length === 30 && s6.pass && catalog.duplicateIds.length === 0 && catalog.nearDuplicateFailures.length === 0 && catalog.qualityGateFailures.filter((f) => /^(components|imagery):/.test(f.id)).length === 0, `${slice6.length} slice6 records; ${SLICE6_COUNTS.components}+${SLICE6_COUNTS.imagery}`);
check('manifest reaches 728 current records and honest 679/679 quality-gated (references 200/200)', manifest.summary.currentTotal === 728 && manifest.summary.qualityGatedTotal === 679 && manifest.summary.pilotTotal === 679 && byId.components.qualityGated === 60 && byId.imagery.qualityGated === 30 && byId.references.qualityGated === 200 && manifest.mode === 'snapshot', JSON.stringify(manifest.summary));
const manifestOnDisk = JSON.parse(read('docs/design-library/count-manifest.json'));
check('checked-in count manifest equals the generated manifest', JSON.stringify(manifestOnDisk) === JSON.stringify(manifest));
const refs = byId.references;
check('reference split is restated separately: quality-gated 200 image-backed (full blind check passes), exportable 200 / inspiration-only 0', refs.qualityGated === 200 && refs.currentBreakdown.exportable === 200 && refs.currentBreakdown.inspirationOnly === 0 && refs.currentBreakdown.imageBacked === 200, `exportable ${refs.currentBreakdown.exportable} / inspiration-only ${refs.currentBreakdown.inspirationOnly}; quality-gated ${refs.qualityGated}/200; raw ${refs.current}`);

// 2. Pro axes editable, previews, search, lock, reset, warnings, repair.
let state = createProAxesState();
check('all 14 Pro axes have options and a distinct visual preview model', PRO_AXES.length === 14 && PRO_AXES.every((a) => proAxisOptions(a.id).length > 0 && proAxisPreview(state, a.id).tokens.length > 0 && proAxisPreview(state, a.id).content.items.length === 4 && proAxisPreview(state, a.id).archetype), `${PRO_AXES.length} axes`);
const beforePreview = proAxisPreview(state, 'components');
state = setProAxis(state, 'components', 'components:modal-dialog');
const searched = proAxisOptions('components', 'modal').map((o) => o.id);
const editedPreview = proAxisPreview(state, 'components');
check('each axis is independently editable and searchable with preview change', state.choices.components.optionId === 'components:modal-dialog' && searched.includes('components:modal-dialog') && editedPreview.optionId !== beforePreview.optionId && state.choices.palette.optionId === createProAxesState().choices.palette.optionId);
state = toggleProLock(state, 'components');
const lockedBeforeReset = resetProAxis(state, 'components');
state = setProAxis(state, 'imagery', 'imagery:pixel-hero-sprite');
const resetAll = resetAllProAxes(state);
check('lock, reset and reset-all preserve locked axes and reset unlocked axes', lockedBeforeReset.choices.components.optionId === 'components:modal-dialog' && lockedBeforeReset.choices.components.locked === true && resetAll.choices.components.locked === true && resetAll.choices.imagery.provenance === 'default');
let conflictState = createProAxesState({ aesthetic: 'aesthetics:pixel-arcade', material: 'materials:glass-block' });
conflictState = toggleProLock(conflictState, 'aesthetic');
const warned = detectProConflicts(conflictState).some((w) => w.id === 'pixel-glass-material');
const conflict = conflictState.warnings.find((w) => w.id === 'pixel-glass-material');
const repaired = repairProConflict(conflictState, conflict?.id ?? '');
check('compatibility warning and repair resolve the unlocked conflict while preserving the locked axis', warned && conflict?.repairAxis === 'material' && repaired.choices.aesthetic.optionId === 'aesthetics:pixel-arcade' && repaired.choices.material.optionId !== 'materials:glass-block' && !repaired.warnings.some((w) => w.id === 'pixel-glass-material'), repaired.choices.material.optionId);

// 3. Compiler agreement across four docs, INFERENCE tokens and reference pack; unselected exclusion.
function fullState() {
  let s = createProAxesState({}, ['neon']);
  const picks = { aesthetic: 'aesthetics:calm-booking', references: proAxisOptions('references')[2].id, palette: 'palette-preset:parchment-tea', typography: 'typography:technical-mono', layout: 'layouts:master-detail', components: 'components:modal-dialog', imagery: 'imagery:line-icon-set', material: 'materials:paper-grain', motion: proAxisOptions('motion')[2].id, effects: 'effects:flat-safe', sound: proAxisOptions('sound')[1].id, copyVoice: proAxisOptions('copyVoice')[1].id, accessibility: proAxisOptions('accessibility')[1].id, libraries: proAxisOptions('libraries')[1].id };
  for (const [axis, optionId] of Object.entries(picks)) s = setProAxis(s, axis, optionId);
  for (let i = 0; i < 6 && s.warnings.length; i += 1) s = repairProConflict(s, s.warnings[0].id);
  return s;
}
const proState = fullState();
const barber = goldenBriefs().find((g) => g.id === 'barber-booking').input;
const compiled = compileFlow(proAxesCompileInput(barber, proState));
const outputs = compiled.graph.outputs;
const report = proAgreementReport({ design: compiled.graph.design, outputs }, proState);
const inference = JSON.parse(outputs.inferenceJson);
const tokensAgree = compiled.graph.design.tokens.every((token) => inference.tokens.find((item) => item.name === token.name)?.hex === token.hex && outputs.designMd.toLowerCase().includes(token.hex.toLowerCase()));
const refChoice = proState.choices.references;
const refAgree = outputs.referencesMd.includes(refChoice.name) && outputs.referencesJson.includes(refChoice.optionId) && compiled.graph.design.referenceSelections?.some((item) => item.id === refChoice.optionId);
check('all 14 Pro axes agree across DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json, tokens and reference pack', report.failures.length === 0 && tokensAgree && refAgree && proAxesSelections(proState).every((pick) => inference.lockedAxes?.some((axis) => axis.id === pick.id)), report.failures.slice(0, 3).join(' | ') || `${proAxesSelections(proState).length} axes agree`);
const selectedIds = new Set(proAxesSelections(proState).map((p) => p.id));
const baseOutputs = compileFlow(barber).graph.outputs;
const baseText = `${baseOutputs.designMd}\n${baseOutputs.architectureMd}\n${baseOutputs.promptMd}\n${baseOutputs.inferenceJson}`.toLowerCase();
const distinctive = all.filter((o) => !selectedIds.has(o.id) && ['components', 'imagery', 'layouts', 'palettes'].includes(o.category) && o.name.length > 14 && !baseText.includes(o.name.toLowerCase()));
const leaks = unselectedLibraryLeakage({ design: compiled.graph.design, outputs }, distinctive);
check('unselected options stay out of the prompt and compiled documents', leaks.length === 0 && distinctive.every((o) => !outputs.promptMd.includes(o.id)) && outputs.promptMd.includes(proState.choices.components.name) && outputs.promptMd.includes(proState.choices.imagery.name), `${distinctive.length} unselected checked; leaks ${leaks.length}`);
const applied = applyLockedLibrarySelections(compileFlow(barber).graph.design, proAxesSelections(proState));
check('applyLockedLibrarySelections applies all 14 axes with no unsupported-axis conflict', applied.design.lockedAxes?.length === 14 && !applied.conflicts.some((c) => /unsupported/i.test(c.rule)), `${applied.design.lockedAxes?.length} applied`);

// 4. Golden briefs and Jatin's tattoo studio brief.
const briefs = goldenBriefs();
const jatin = briefs.find((b) => b.id === 'jatin-tattoo-studio');
const jatinGraph = compileFlow(jatin.input).graph;
const jatinAll = `${jatinGraph.outputs.designMd}\n${jatinGraph.outputs.architectureMd}\n${jatinGraph.outputs.promptMd}\n${jatinGraph.outputs.inferenceJson}`.toLowerCase();
check('golden briefs include learning game, Galaxy red-black-beige, barber booking, Avalanche outreach, held-out messy and Jatin tattoo studio', briefs.length === 6 && ['learning-game', 'galaxy-red-black-beige', 'barber-booking', 'avalanche-outreach', 'held-out-messy', 'jatin-tattoo-studio'].every((id) => briefs.some((b) => b.id === id)));
const jatinBrief = JATIN_TATTOO_BRIEF.toLowerCase();
check("Jatin's tattoo studio brief keeps one artist, two chairs, no online payment, single user and Pro", /tattoo/.test(jatinBrief) && /one artist/.test(jatinBrief) && /two chairs/.test(jatinBrief) && /no online payment/.test(jatinBrief) && /single user/.test(jatinBrief) && /pro level/.test(jatinBrief) && ['tattoo', 'one artist', 'two chairs', 'no online payment', 'single user', 'pro'].every((term) => jatinAll.includes(term)) && /payments are disabled by explicit ban|no checkout screen/.test(jatinAll) && !/implement stripe|add a paypal button/.test(jatinAll));
let goldenOk = true;
for (const b of briefs) {
  const g = compileFlow(b.input).graph;
  const out = g.outputs;
  const text = `${out.designMd}\n${out.architectureMd}\n${out.promptMd}\n${out.inferenceJson}`.toLowerCase();
  if (!(out.designMd.length > 500 && out.architectureMd.length > 500 && out.promptMd.length > 500 && JSON.parse(out.inferenceJson).tokens && text.includes(b.expect[0].toLowerCase()))) goldenOk = false;
}
const galaxy = compileFlow(briefs.find((b) => b.id === 'galaxy-red-black-beige').input).graph;
const avalanche = compileFlow(briefs.find((b) => b.id === 'avalanche-outreach').input).graph;
check('all 6 golden briefs compile with non-empty outputs, tokens and their brief signals; explicit packs hold', goldenOk && galaxy.design.packId === 'red-black-beige' && avalanche.design.packId === 'avalanche-ink');

// 5. UI, palette consolidation, fail-first, evidence.
const proPanel = read('src/v2/ProAxesPanel.tsx');
const app = read('src/v2/Slice2App.tsx');
check('Pro axes panel is wired into the app with edit/search/lock/reset/repair hooks', ['pro-axes-panel', 'pro-axis-preview', 'pro-axis-search', 'pro-axis-option', 'pro-axis-lock', 'pro-axis-reset', 'pro-axis-warning', 'pro-axis-repair', 'pro-axis-apply'].every((h) => proPanel.includes(`data-testid="${h}"`)) && app.includes('ProAxesPanel') && app.includes('proAxisSelections'));
const compilerPalette = read('src/compiler/palette.ts');
const studioPalette = read('src/designLibrary/slice4Palettes.ts');
check('palette engines consolidated: compiler palette delegates colour math to the Slice 4 studio', compilerPalette.includes("from '../designLibrary/slice4Palettes.ts'") && !/function hexToRgb|function rgbToHex|function lum\(/.test(compilerPalette) && /export function contrastRatio/.test(studioPalette) && /export function relativeLuminance/.test(studioPalette));
check('Slice 6 fail-first log exists and states its honest scope', existsSync(join(root, 'docs/design-library/fail-first-slice6.txt')) && /FAIL/.test(read('docs/design-library/fail-first-slice6.txt')) && /not claimed as full behavioral fail-first/i.test(read('docs/design-library/fail-first-slice6.txt')));
const spec = read('tests/e2e/direction-flow.spec.ts');
check('CI-runnable Playwright direction-flow DOM contract is committed', spec.includes('compare-toggle') && spec.includes('mix-by-category') && spec.includes('expect(fit.sw).toBeLessThanOrEqual(fit.iw)'));
const ev6 = JSON.parse(read('docs/design-library/slice6-evidence.json'));
const shots6 = ev6.screenshots;
const dims6 = shots6.length === 2 && shots6.every((s) => { const buf = readFileSync(join(root, s.file)); return buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}` === s.viewport && sha(buf) === s.sha256; });
check('Slice 6 browser evidence: 2 Pro-axis screenshots 1440x900 then 375x812, unique hashes, no overflow, 0 page errors', dims6 && shots6[0].viewport === '1440x900' && shots6[1].viewport === '375x812' && new Set(shots6.map((s) => s.sha256)).size === 2 && ev6.pageErrors.length === 0 && ev6.probe.mobileOverflow.sw <= ev6.probe.mobileOverflow.iw && ev6.probe.axes === 14 && ev6.probe.searchModalOptions === 1);
const ev5 = JSON.parse(read('docs/design-library/slice5-evidence.json'));
check('Slice 5 evidence and 18 screenshots remain present with unique hashes and 0 errors', ev5.screenshots.length === 18 && new Set(ev5.screenshots.map((s) => s.sha256)).size === 18 && ev5.pageErrors.length === 0 && ev5.screenshots.every((s) => existsSync(join(root, s.file))));

const failed = checks.filter((c) => !c.pass).length;
const passed = checks.length - failed;
const summary = { oracle: 'design-library-slice6', passed, total: checks.length, failed, checks };
writeFileSync(join(root, 'docs/design-library/slice6-oracle.json'), `${JSON.stringify(summary, null, 2)}\n`);
writeFileSync(join(root, 'docs/design-library/slice6-oracle.txt'), `${checks.map((c) => `${c.pass ? 'PASS' : 'FAIL'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`).join('\n')}\n\nSLICE6 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}\n`);
console.log(`\nSLICE6 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
process.exit(failed === 0 ? 0 : 1);
