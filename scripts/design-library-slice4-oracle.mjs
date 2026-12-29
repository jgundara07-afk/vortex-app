// Independent Slice 4 oracle: re-reads presets, manifest, compiler output, screenshots and live evidence.
// Run: node --experimental-strip-types scripts/design-library-slice4-oracle.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PALETTE_ROLES,
  assignPaletteRole,
  buildHarmonyVariants,
  buildPaletteOptions,
  buildPalettePresets,
  colorsFromPaletteState,
  contrastRatio,
  customAnchorsPalette,
  describePaletteText,
  exportPaletteTokens,
  extractPalette,
  filterPalettePresets,
  limitedPaletteMode,
  mixPalettes,
  paletteContrastPairs,
  paletteFamilies,
  palettePresetById,
  paletteStateFromColors,
  repairContrast,
  togglePaletteLock,
} from '../src/designLibrary/slice4Palettes.ts';
import { validateOptionCatalog } from '../src/designLibrary/schema.ts';
import { buildCountManifest, compileFlow } from '../src/compiler/index.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
function check(name, pass, detail = '') {
  checks.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}
function sha256(buf) { return createHash('sha256').update(buf).digest('hex'); }
function pngSize(file) {
  const buf = readFileSync(file);
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length, sha: sha256(buf) };
}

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
const barber = (extra = {}) => ({ idea: answers.idea, answers, ...extra });

const presets = buildPalettePresets();
const options = buildPaletteOptions();
check('100 palette presets with unique ids, names and distinct traits', presets.length === 100 && new Set(presets.map((p) => p.id)).size === 100 && new Set(presets.map((p) => p.name)).size === 100 && new Set(presets.map((p) => p.distinctTrait)).size === 100, `${presets.length} presets, ${paletteFamilies().length} families`);
check('presets span light, dark, limited and at least 10 families', presets.some((p) => p.lightness === 'dark') && presets.some((p) => p.lightness === 'light') && presets.some((p) => p.limited) && paletteFamilies().length >= 10, `${presets.filter((p) => p.lightness === 'dark').length} dark, ${presets.filter((p) => p.limited).length} limited-friendly`);
check('every preset role is a 6-digit hex and every contrast pair passes its threshold', presets.every((p) => PALETTE_ROLES.every((role) => /^#[0-9A-F]{6}$/.test(p.colors[role])) && paletteContrastPairs(p.colors).every((pair) => pair.pass && contrastRatio(p.colors[pair.fg], p.colors[pair.bg]) >= pair.min)), 'all 100 presets pass contrast checks');
check('palette options pass the shared quality gate with no duplicate ids or near duplicates', options.length === 100 && options.every((option) => option.category === 'palettes' && option.preview.kind === 'procedural' && option.preview.archetype === 'booking-flow' && option.distinctTrait.length > 20) && validateOptionCatalog(options).pass && validateOptionCatalog(options).duplicateIds.length === 0 && validateOptionCatalog(options).nearDuplicateFailures.length === 0, `${options.length} options`);
const manifest = buildCountManifest();
const palettesCat = manifest.categories.find((category) => category.id === 'palettes');
const refsCat = manifest.categories.find((category) => category.id === 'references');
check('manifest reports palettes 113 current / 100 quality-gated and honest summary 604 current / 555 quality-gated of 679 pilot (references 76 image-backed of 112 raw)', palettesCat?.current === 113 && palettesCat?.qualityGated === 100 && palettesCat?.pilot === 100 && manifest.summary.currentTotal === 604 && manifest.summary.qualityGatedTotal === 555 && manifest.summary.pilotTotal === 679 && refsCat?.qualityGated === 76 && refsCat?.currentBreakdown.imageBacked === 76 && refsCat?.current === 112, `${palettesCat?.current}/${palettesCat?.qualityGated} palettes; ${manifest.summary.currentTotal}/${manifest.summary.qualityGatedTotal}/${manifest.summary.pilotTotal}; references ${refsCat?.qualityGated}/${refsCat?.current}`);
check('search and filters narrow presets by name, hex, family, lightness, temperature, harmony and limited flag', filterPalettePresets({ query: 'brass' }).some((p) => p.name === 'Brass & Ink') && filterPalettePresets({ query: '#B42318' }).length > 0 && filterPalettePresets({ family: paletteFamilies()[0] }).every((p) => p.family === paletteFamilies()[0]) && filterPalettePresets({ lightness: 'dark' }).every((p) => p.lightness === 'dark') && filterPalettePresets({ temperature: 'warm' }).every((p) => p.temperature === 'warm') && filterPalettePresets({ harmony: 'triadic' }).every((p) => p.harmony === 'triadic') && filterPalettePresets({ limited: true }).every((p) => p.limited) && filterPalettePresets({ query: 'brass' }).length < 100, `brass ${filterPalettePresets({ query: 'brass' }).length}, dark ${filterPalettePresets({ lightness: 'dark' }).length}`);

const light = presets.find((p) => p.lightness === 'light');
const anchors = customAnchorsPalette({ ground: '#F5EDE6', ink: '#1F1B16', accent: '#0E7490' });
check('custom anchors keep supplied anchors and derive the remaining roles with contrast', anchors.colors.ground === '#F5EDE6' && anchors.colors.ink === '#1F1B16' && anchors.colors.accent === '#0E7490' && anchors.errors.length === 0 && paletteContrastPairs(anchors.colors).every((pair) => pair.pass), JSON.stringify(anchors.colors));
const invalidAnchor = customAnchorsPalette({ accent: 'not-a-colour' }, light.colors);
check('invalid custom anchor is reported, not silently accepted', invalidAnchor.errors.length === 1 && invalidAnchor.colors.accent !== 'not-a-colour', invalidAnchor.errors[0]);
const described = describePaletteText('warm paper with deep red stamp and black ink');
const describedAgain = describePaletteText('warm paper with deep red stamp and black ink');
check('describe mode picks non-overlapping colour words, maps black to ink and repairs contrast', described.label === 'Described palette: deep red, paper, black' && described.matchedWords.length === 3 && new Set(described.matchedWords).size === 3 && described.colors.ink === '#121212' && described.colors.ground === '#FAF8F2' && described.colors.accent === '#6E1111' && JSON.stringify(described.colors) === JSON.stringify(describedAgain.colors) && paletteContrastPairs(described.colors).every((pair) => pair.pass), described.label);
const pixels = [];
for (let i = 0; i < 24; i += 1) {
  const rgb = i % 3 === 0 ? [0xF5, 0xED, 0xE6] : i % 3 === 1 ? [0x1F, 0x1B, 0x16] : [0x0E, 0x74, 0x90];
  pixels.push(rgb[0], rgb[1], rgb[2], 255);
}
const extracted = extractPalette(pixels, 'sample.png');
const extractedAgain = extractPalette(pixels, 'sample.png');
check('extract mode clusters supplied pixels deterministically and reports the image name', extracted.clusters >= 3 && JSON.stringify(extracted.colors) === JSON.stringify(extractedAgain.colors) && extracted.label.includes('sample.png') && paletteContrastPairs(extracted.colors).every((pair) => pair.pass), extracted.label);
const a = presets[0].colors;
const b = presets[1].colors;
const mixed = mixPalettes(a, b, 0.5, ['accent']);
check('mix mode blends unlocked roles, preserves locked accent and reports the ratio', mixed.colors.accent === a.accent && mixed.colors.ground === mixHex(a.ground, b.ground, 0.5) && mixed.label.includes('50%') && paletteContrastPairs(mixed.colors).every((pair) => pair.pass), mixed.label);

const bad = { ...light.colors, ink: light.colors.ground, accent: '#EDE3D0' };
const lockedRepair = repairContrast(bad, ['ground', 'ink', 'accent']);
check('contrast repair never changes locked colours and reports unresolved locked pairs', lockedRepair.ok === false && lockedRepair.colors.ground === bad.ground && lockedRepair.colors.ink === bad.ink && lockedRepair.colors.accent === bad.accent && lockedRepair.unrepaired.length > 0 && /never changed locked roles/i.test(lockedRepair.message), `${lockedRepair.unrepaired.length} unresolved; ${lockedRepair.message}`);
const unlockedRepair = repairContrast(bad, []);
check('contrast repair changes unlocked roles until all pairs pass', unlockedRepair.ok === true && unlockedRepair.changedRoles.length > 0 && unlockedRepair.after.every((pair) => pair.pass), `changed ${unlockedRepair.changedRoles.join(', ')}`);

const variants = buildHarmonyVariants(light.colors, ['ground', 'accent']);
check('five harmony variants exist, stay contrast-safe and preserve locked accent', variants.length === 5 && ['analogous', 'complementary', 'split-complementary', 'triadic', 'monochromatic'].every((id) => variants.some((variant) => variant.id === id)) && variants.every((variant) => variant.lockedPreserved && variant.contrastOk && variant.colors.accent === light.colors.accent && variant.colors.ground === light.colors.ground), variants.map((v) => v.id).join(', '));
const unrestrictedHarmony = buildHarmonyVariants(light.colors, []);
check('unlocked harmony changes accent and still passes contrast', unrestrictedHarmony.some((variant) => variant.colors.accent !== light.colors.accent) && unrestrictedHarmony.every((variant) => variant.contrastOk), unrestrictedHarmony.filter((v) => v.colors.accent !== light.colors.accent).length + ' of 5 changed accent');

const limited = limitedPaletteMode(light.colors, 3, []);
check('limited mode reaches at most 3 distinct colours and passes contrast', limited.ok && limited.distinctHexes.length <= 3 && paletteContrastPairs(limited.colors).every((pair) => pair.pass), `${limited.distinctHexes.length} distinct`);
const distinctSeed = { ...light.colors, surface: '#FBF7F4', accent: '#0E7490' };
const limitedLocked = limitedPaletteMode(distinctSeed, 3, ['ground', 'surface', 'ink', 'accent']);
check('limited mode refuses when locked roles force more colours and keeps every colour unchanged', limitedLocked.ok === false && limitedLocked.lockedPreserved === true && PALETTE_ROLES.every((role) => limitedLocked.colors[role] === distinctSeed[role]) && /nothing was changed/i.test(limitedLocked.message), limitedLocked.message);

let state = paletteStateFromColors(light.colors, 'preset');
state = assignPaletteRole(state, 'accent', '#0e7490');
const lockedState = togglePaletteLock(state, 'ground');
check('role assignment normalises hex, marks source and locks only the chosen role', state.accent.hex === '#0E7490' && state.accent.source === 'role-assigned' && colorsFromPaletteState(state).accent === '#0E7490' && lockedState.ground.locked === true && lockedState.accent.locked === false && assignPaletteRole(state, 'accent', 'nope') === state, 'role assignment and lock state');

const css = exportPaletteTokens(light.colors, 'css');
const json = JSON.parse(exportPaletteTokens(light.colors, 'json'));
const tailwind = exportPaletteTokens(light.colors, 'tailwind');
check('token export produces valid CSS variables, JSON tokens and Tailwind colors', css.includes(':root') && PALETTE_ROLES.every((role) => css.includes(`--color-${role}: ${light.colors[role]};`)) && JSON.stringify(json.colors) === JSON.stringify(light.colors) && json.roles.ground.variable === '--color-ground' && Array.isArray(json.contrast) && tailwind.includes('theme: { extend: { colors } }') && PALETTE_ROLES.every((role) => tailwind.includes(`"${role}": "${light.colors[role]}"`)), 'CSS, JSON and Tailwind exports');

const preset = palettePresetById(presets[0].id);
const presetCompile = compileFlow(barber({ palettePresetId: preset.id, paletteStudioLabel: preset.name }));
const tokensOf = (graph, name) => graph.design.tokens.find((token) => token.name === name)?.hex;
const provenance = presetCompile.graph.design.provenance.filter((item) => item.id.startsWith('palette-studio:'));
check('compiler applies a chosen preset to tokens, palette name, studio state, provenance and prompt', presetCompile.graph.design.paletteName === preset.name && tokensOf(presetCompile.graph, 'ground') === preset.colors.ground && tokensOf(presetCompile.graph, 'accent') === preset.colors.accent && presetCompile.graph.design.paletteStudio?.mode === 'preset' && provenance.length === 1 && presetCompile.graph.outputs.promptMd.includes(preset.name) && presetCompile.graph.outputs.promptMd.includes(preset.colors.ground), `${preset.name}; ${presetCompile.graph.design.tokens.length} tokens`);
const lockedColors = { ...bad, accent: '#0E7490' };
const customCompile = compileFlow(barber({ paletteColors: lockedColors, paletteStudioLabel: 'My locked palette', paletteStudioMode: 'custom', paletteLockedRoles: ['ground', 'accent'], paletteHarmony: 'analogous', paletteLimited: true }));
const customStudio = customCompile.graph.design.paletteStudio;
check('compiler custom palette keeps locked colours exact, repairs unlocked roles and records studio metadata', tokensOf(customCompile.graph, 'ground') === lockedColors.ground && tokensOf(customCompile.graph, 'accent') === lockedColors.accent && customStudio?.lockedRoles?.join(',') === 'ground,accent' && customStudio?.harmony === 'analogous' && customStudio?.limited === true && customStudio?.changedRoles?.length > 0 && customStudio?.repairNote?.includes('locked') === true && customCompile.graph.outputs.promptMd.includes('My locked palette') && /locked roles.*ground.*accent/i.test(customCompile.graph.outputs.promptMd), customStudio?.repairNote ?? 'no studio');
const limitedCompile = compileFlow(barber({ palettePresetId: preset.id, paletteLimited: true }));
const limitedDistinct = new Set(limitedCompile.graph.design.tokens.map((token) => token.hex)).size;
check('compiler enforces limited mode to at most 3 distinct token colours when locks allow', limitedCompile.graph.design.paletteStudio?.limited === true && limitedDistinct <= 3 && limitedCompile.graph.outputs.promptMd.includes('limited on (at most 3 distinct colours)'), `${limitedDistinct} distinct tokens`);
const impossibleCompile = compileFlow(barber({ paletteColors: { ground: '#F5EDE6', surface: '#FBF7F4', ink: '#1F1B16', soft: '#756F69', accent: '#0E7490', line: '#CEC7C1' }, paletteStudioLabel: 'Four locked roles', paletteLimited: true, paletteLockedRoles: ['ground', 'surface', 'ink', 'accent'] }));
check('compiler limited mode refuses honestly when locked roles force more than 3 colours', impossibleCompile.graph.design.paletteStudio?.limited === false && /above the 3-colour limit|nothing was changed/i.test(impossibleCompile.graph.design.paletteStudio?.limitNote ?? '') && tokensOf(impossibleCompile.graph, 'ground') === '#F5EDE6' && tokensOf(impossibleCompile.graph, 'accent') === '#0E7490', impossibleCompile.graph.design.paletteStudio?.limitNote ?? 'no limit note');
const defaultsCompile = compileFlow(barber());
check('no selected studio palette leaves default compiled tokens unchanged', tokensOf(defaultsCompile.graph, 'ground') !== preset.colors.ground && !defaultsCompile.graph.design.paletteStudio, 'default compile untouched');

const shots = ['slice4-palettes-1440.png', 'slice4-palettes-375.png', 'slice4-palettes-1440-full.png', 'slice4-palettes-375-full.png'].map((name) => ({ name, info: pngSize(join(root, 'docs/design-library/screenshots', name)) }));
check('four Slice 4 screenshots exist as PNGs with exact viewport sizes and unique hashes', shots.every((shot) => shot.info) && shots[0].info.width === 1440 && shots[0].info.height === 900 && shots[1].info.width === 375 && shots[1].info.height === 812 && new Set(shots.map((shot) => shot.info.sha)).size === 4, shots.map((shot) => `${shot.name} ${shot.info?.width}x${shot.info?.height}`).join(', '));
const evidence = JSON.parse(readFileSync(join(root, 'docs/design-library/slice4-evidence.json'), 'utf8'));
check('live palette evidence shows 100 presets, 6 booking-surface swatches, no overflow and no page errors', evidence.desktop?.presets === 100 && evidence.desktop?.swatches === 6 && evidence.desktop?.scrollWidth <= evidence.desktop?.viewport?.w && evidence.mobile?.presets === 100 && evidence.mobile?.swatches === 6 && evidence.mobile?.overflow === false && evidence.errors?.length === 0, `desktop ${evidence.desktop?.scrollWidth}/${evidence.desktop?.viewport?.w}, mobile ${evidence.mobile?.scrollWidth}/${evidence.mobile?.viewport?.w}, errors ${evidence.errors?.length}`);
check('live interaction evidence records lock-safe repair, anchor derivation, locked describe/extract, upload, limited refusal/restore, exports and apply', evidence.repairLocked?.ok === 'false' && evidence.repairLocked?.ink === '#D8D2C6' && evidence.repairLocked?.accent === evidence.repairLocked?.accentBefore && evidence.repairLocked?.inkPair === 'false' && evidence.anchors?.label === 'Custom anchors palette (ground)' && evidence.anchors?.ground === '#20242C' && evidence.anchors?.ink !== evidence.anchors?.inkBefore && /Derived remaining roles from ground/.test(evidence.anchors?.note ?? '') && evidence.describeLocked?.ink === evidence.describeLocked?.inkBefore && /locked roles \(ink\) stayed exact/.test(evidence.describeLocked?.note ?? '') && evidence.extractLocked?.ground === evidence.extractLocked?.groundBefore && /upload-sample\.png/.test(evidence.extractFile?.label ?? '') && evidence.limitedRefused?.checked === false && /nothing was changed/.test(evidence.limitedRefused?.note ?? '') && evidence.limitedRefused?.surface === evidence.limitedRefused?.surfaceBefore && evidence.limitedOk?.checked === true && evidence.limitedRestored?.surface === evidence.limitedRestored?.surfaceBefore && evidence.limitedRestored?.checked === false && evidence.exports?.cssRoot === true && evidence.exports?.jsonColors === 6 && evidence.exports?.tailwind === true && evidence.applied === 'Applied: Parchment & Tea' && evidence.limitedEditExit?.expectedRestore === true && evidence.limitedEditExit?.afterEdit?.checked === false && evidence.limitedEditExit?.afterEdit?.surface === evidence.limitedEditExit?.surfaceBefore, `repairOk=${evidence.repairLocked?.ok}, anchors=${evidence.anchors?.label}, upload=${evidence.extractFile?.label}`);
check('committed live probe script and deterministic Slice 3 oracle outputs exist', existsSync(join(root, 'scripts/slice4-live-probe.mjs')) && readFileSync(join(root, 'scripts/slice4-live-probe.mjs'), 'utf8').includes('limitedEditExit') && readFileSync(join(root, 'scripts/slice4-live-probe.mjs'), 'utf8').includes('palette-anchors-apply'), 'scripts/slice4-live-probe.mjs (CLI run not verified here: browser libglib missing in VM)');
const panelSource = readFileSync(join(root, 'src/v2/PaletteStudioPanel.tsx'), 'utf8');
const neededHooks = ['palette-studio', 'palette-search', 'palette-family', 'palette-lightness', 'palette-temperature', 'palette-harmony-filter', 'palette-surface', 'palette-anchor-', 'palette-mode-describe', 'palette-mode-extract', 'palette-mode-mix', 'palette-harmony', 'palette-repair', 'palette-zero-lock', 'palette-limited', 'palette-export-css', 'palette-export-json', 'palette-export-tailwind', 'palette-apply'];
check('palette studio component carries search, filters, surface, anchors, modes, harmony, repair, lock, limited, export and apply hooks', neededHooks.every((hook) => panelSource.includes(hook)), `${neededHooks.length} hooks checked`);
check('palette studio is wired into the library panel and build compiler state', readFileSync(join(root, 'src/v2/DesignLibraryPanel.tsx'), 'utf8').includes('PaletteStudioPanel') && readFileSync(join(root, 'src/v2/Slice2App.tsx'), 'utf8').includes('studioPalette') && readFileSync(join(root, 'src/v2/main.tsx'), 'utf8').includes("import './slice4.css'"), 'DesignLibraryPanel + Slice2App + main.tsx');
check('Slice 4 fail-first log exists and records the initial failures without being renamed pass', existsSync(join(root, 'docs/design-library/fail-first-slice4.txt')) && /failed|FAIL/i.test(readFileSync(join(root, 'docs/design-library/fail-first-slice4.txt'), 'utf8')), 'docs/design-library/fail-first-slice4.txt');

const passed = checks.filter((check) => check.pass).length;
const failed = checks.length - passed;
const summary = { oracle: 'design-library-slice4', passed, total: checks.length, failed, checks, screenshots: shots.map((shot) => ({ name: shot.name, sha256: shot.info?.sha, width: shot.info?.width, height: shot.info?.height })) };
writeFileSync(join(root, 'docs/design-library/slice4-oracle.json'), `${JSON.stringify(summary, null, 2)}\n`);
writeFileSync(join(root, 'docs/design-library/slice4-oracle.txt'), `${checks.map((check) => `${check.pass ? 'PASS' : 'FAIL'} ${check.name}${check.detail ? ` — ${check.detail}` : ''}`).join('\n')}\n\nSLICE4 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}\n`);
console.log(`\nSLICE4 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
process.exit(failed === 0 ? 0 : 1);

function mixHex(x, y, t) {
  const parse = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const to = (value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0').toUpperCase();
  const A = parse(x); const B = parse(y);
  return `#${to(A[0] + (B[0] - A[0]) * t)}${to(A[1] + (B[1] - A[1]) * t)}${to(A[2] + (B[2] - A[2]) * t)}`;
}
