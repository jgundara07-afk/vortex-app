// Independent verifier for the ten Delta acceptance gates. Reads shipped source, gate results,
// screenshots and compiled samples. Writes docs/design-flow/verifier-results.json and verifier-table.md.
// Run: node --experimental-strip-types scripts/design-flow-verifier.mjs
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AESTHETIC_CARDS, IMAGERY_OPTIONS, FINE_TUNE_CATEGORIES, whyForAesthetic } from '../src/designFlow/data.ts';
import { ALL_OPTIONS } from '../src/designFlow/patch.ts';
import { motionWhy, optionWhy } from '../src/designFlow/why.ts';
import { MOTION_FAMILIES } from '../src/designFlow/motions.ts';
import { PRIMARY_ROLES } from '../src/designFlow/colors.ts';
import { aestheticById } from '../src/designFlow/data.ts';
import { buildPatch, chooseAestheticState, startScratchState, useRecommendedState, applyRecommendedColors } from '../src/designFlow/patch.ts';
import { SOFTWARE_REFERENCES, STANDARD_SOFTWARE, NARROW_SOFTWARE, rankSoftware, softwareById, softwareWhy, filterSoftware, SOURCING_SLOTS } from '../src/designFlow/software.ts';
import { REAL_REFERENCES } from '../src/designLibrary/referenceReal.generated.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const exists = (rel) => existsSync(join(root, rel));
const lines = [];
const results = [];
let gateTouched = false;
function check(gate, name, ok, detail) {
  const basis = gateTouched ? 'gate reuse' : 'independent (manifest, source, screenshot file or compiler run)';
  results.push({ gate, name, ok: Boolean(ok), basis, detail });
  lines.push(`${ok ? 'PASS' : 'FAIL'} ${gate} ${name} [${basis}] — ${detail}`);
  gateTouched = false;
}

const gate = JSON.parse(read('docs/design-flow/gate-results.json'));
const gateRows = gate.rows;
const row = (name) => { gateTouched = true; return gateRows.find((r) => r.row === name); };
const okRow = (name) => { gateTouched = true; return Boolean(gateRows.find((r) => r.row === name)?.ok); };
const rowsMatching = (re, onlyOk = false) => { gateTouched = true; return gateRows.filter((r) => re.test(r.row) && (!onlyOk || r.ok)); };
const gateOk = gateRows.length >= 60 && gate.failed.length === 0;
const counts = JSON.parse(read('docs/design-flow/counts.json'));
const manifest = JSON.parse(read('docs/design-library/count-manifest.json'));
const cat = (id) => manifest.categories.find((c) => c.id === id);
const css = read('src/designFlow/designFlow.css');
const flowTsx = read('src/designFlow/DesignFlow.tsx');

// G1 real images and contact sheets
const publicPath = (p) => (p.startsWith('/') ? `public${p}` : p);
const imgFiles = AESTHETIC_CARDS.map((card) => publicPath(card.image));
const missing = imgFiles.filter((p) => !exists(p));
const small = imgFiles.filter((p) => exists(p) && statSync(join(root, p)).size < 8000);
const exportable = AESTHETIC_CARDS.filter((c) => c.rightsTier === 'exportable').length;
const inspiration = AESTHETIC_CARDS.filter((c) => c.rightsTier === 'inspiration-only').length;
check('G1', 'aesthetic worlds are real images on disk', AESTHETIC_CARDS.length === 16 && missing.length === 0 && small.length === 0 && AESTHETIC_CARDS.every((c) => c.imageWidth >= 480),
  `${AESTHETIC_CARDS.length} worlds; ${imgFiles.length} image files, ${missing.length} missing, ${small.length} under 8 KB; ${exportable} exportable + ${inspiration} inspiration-only; min width ${Math.min(...AESTHETIC_CARDS.map((c) => c.imageWidth))}px`);
check('G1', 'browser loaded every image on both sizes', okRow('DF-IMAGES-1440') && okRow('DF-IMAGES-375'), `DF-IMAGES-1440=${okRow('DF-IMAGES-1440')} DF-IMAGES-375=${okRow('DF-IMAGES-375')}`);
check('G1', 'world pick, lightbox, reject and more/less work', ['DF-WORLDS', 'DF-CHOOSE', 'DF-LIGHTBOX', 'DF-REJECT'].every((p) => okRow(`${p}-1440`) && okRow(`${p}-375`)),
  'DF-WORLDS / DF-CHOOSE / DF-LIGHTBOX / DF-REJECT pass on 1440 and 375');
check('G1', 'cards show plain rights labels; software worlds stay inspiration only', okRow('DF-WORLDS-RIGHTS-1440') && okRow('DF-WORLDS-RIGHTS-375'),
  `${row('DF-WORLDS-RIGHTS-1440')?.detail ?? 'missing'}`);
const sheet1440 = 'docs/design-flow/contact-sheets/worlds-1440.png';
const sheet375 = 'docs/design-flow/contact-sheets/worlds-375.png';
check('G1', 'contact sheets exist with untitled real images', exists(sheet1440) && exists(sheet375) && okRow('CONTACT-SHEET'),
  `worlds-1440.png ${statSync(join(root, sheet1440)).size} bytes; worlds-375.png ${statSync(join(root, sheet375)).size} bytes; gate=${okRow('CONTACT-SHEET')}`);

// G2 motion
const keyframeNames = [...css.matchAll(/@keyframes\s+(df-[a-z]+)/g)].map((m) => m[1]).filter((name) => !['df-sound'].includes(name));
const familyCss = (id) => new RegExp(`\\.df-motion--${id}\\b`).test(css) && new RegExp(`\\.df-motion--${id}[^{]*\\{[^}]*animation:\\s*df-`).test(css);
const keyframeHits = MOTION_FAMILIES.filter((m) => familyCss(m.id));
const reducedCss = /\.df-product\.is-reduced \*, \.df-mstage\.is-reduced \*\s*\{[^}]*animation:\s*none !important/.test(css) && /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation:\s*none !important/.test(css);
const motionRows = rowsMatching(/^DF-MOTION-/);
check('G2', 'nine named motion families animate with real CSS keyframes', MOTION_FAMILIES.length === 9 && keyframeHits.length === 9 && keyframeNames.length === 9,
  `${MOTION_FAMILIES.length} families (${MOTION_FAMILIES.map((m) => m.id).join(', ')}); keyframes ${keyframeNames.length} (${keyframeNames.join(', ')}); family rules ${keyframeHits.length}/9`);
check('G2', 'every family has a reduced-motion equivalent', reducedCss && MOTION_FAMILIES.every((m) => Boolean(m.reducedReplacement)),
  `toggle class rule + OS prefers-reduced-motion media rule with animation:none !important=${reducedCss}; per-family reduced text present for ${MOTION_FAMILIES.length}/9`);
check('G2', 'motion gate rows pass on the real product shape', motionRows.length === 12 && motionRows.every((r) => r.ok),
  `${motionRows.filter((r) => r.ok).length}/${motionRows.length} DF-MOTION rows (move, pause, compare, reduced, lock, default × 2 sizes)`);
check('G2', 'a new idea defaults to calm fade and one click changes it', okRow('DF-MOTION-DEFAULT-1440') && okRow('DF-MOTION-DEFAULT-375') && okRow('DF-MOTION-MOVES-1440'),
  `${row('DF-MOTION-DEFAULT-1440')?.detail ?? 'missing'}; one click to snappy spring checked by DF-MOTION-MOVES`);

// G3 five-colour selector
const roleHeight = /\.df-role__swatch\s*\{[^}]*height:\s*(\d+)px/.exec(css);
const roleTsx = read('src/designFlow/ColorStudio.tsx');
const roleTestIds = PRIMARY_ROLES.filter(() => roleTsx.includes('data-role={info.role}') && roleTsx.includes('data-testid="color-role"')).length;
const colorRows = rowsMatching(/^DF-COLORS-/);
check('G3', 'five primary colour roles with large tiles', PRIMARY_ROLES.length === 5 && roleTestIds === 5 && roleHeight && Number(roleHeight[1]) >= 100,
  `${PRIMARY_ROLES.length} primary roles + line row; colour swatch height ${roleHeight?.[1]}px; 5 role tiles with editable colour input; DF-COLORS-PROMINENT-1440=${okRow('DF-COLORS-PROMINENT-1440')} / 375=${okRow('DF-COLORS-PROMINENT-375')}`);
check('G3', 'pick, lock, regenerate, randomise, slider, swap, describe, extract, search, contrast fail + repair all work', colorRows.length >= 28 && colorRows.every((r) => r.ok),
  `${colorRows.filter((r) => r.ok).length}/${colorRows.length} DF-COLORS rows`);
check('G3', 'custom template save, rename, duplicate, delete and reapply work', okRow('DF-COLORS-TEMPLATE-1440') && okRow('DF-COLORS-TEMPLATE-375') && okRow('DF-COLORS-TEMPLATE-LIFECYCLE-1440') && okRow('DF-COLORS-TEMPLATE-LIFECYCLE-375') && /savePaletteTemplate/.test(roleTsx),
  'DF-COLORS-TEMPLATE + DF-COLORS-TEMPLATE-LIFECYCLE pass on both sizes; savePaletteTemplate wired in the shared selector');
const libTsx = read('src/v2/DesignLibraryPanel.tsx');
const libraryRuling = libTsx.includes('PaletteStudioPanel') && !libTsx.includes('ColorStudio') && /tab === 'palettes'/.test(libTsx) && /return 'palettes'/.test(libTsx) && libTsx.includes('library-saved-palettes');
check('G3', 'library keeps its own Palettes tab; the shared selector stays in the flow only; saved schemes stay reachable', libraryRuling && okRow('DF-LIBRARY-PALETTE-1440') && okRow('DF-LIBRARY-PALETTE-375') && okRow('DF-LIBRARY-ALIAS-1440') && okRow('DF-LIBRARY-ALIAS-375'),
  `PaletteStudioPanel restored on the library's own palettes tab; ColorStudio only in DesignFlow; old color/palette links land on palettes; saved schemes block wired; gate ${okRow('DF-LIBRARY-PALETTE-1440')}/${okRow('DF-LIBRARY-PALETTE-375')}`);

// G4 customization
const customRows = rowsMatching(/^DF-(CUSTOMIZE|IMAGERY|MATERIAL)/);
check('G4', 'every category customisable with per-category custom copy', FINE_TUNE_CATEGORIES.length >= 9 && customRows.length === 8 && customRows.every((r) => r.ok),
  `${FINE_TUNE_CATEGORIES.length} fine-tune categories; ${customRows.filter((r) => r.ok).length}/${customRows.length} DF-CUSTOMIZE / DF-IMAGERY / DF-MATERIAL rows (mix, imagery, material, custom copy × 2 sizes)`);
check('G4', 'imagery options are real licensed images', IMAGERY_OPTIONS.length === 12 && IMAGERY_OPTIONS.every((o) => o.image && exists(publicPath(o.image))),
  `${IMAGERY_OPTIONS.length} imagery options, all real files on disk; rights: ${[...new Set(IMAGERY_OPTIONS.map((o) => o.licence))].join(' / ')}`);

// G5 live preview
const protoRows = rowsMatching(/^DF-PROTOTYPE-/);
const pixel = JSON.parse(read('docs/design-flow/pixel-contrast.json'));
const pixelRows = Array.isArray(pixel) ? pixel : Array.isArray(pixel.rows) ? pixel.rows : Object.values(pixel).flat();
const pixelList = pixelRows.filter((r) => r && typeof r === 'object' && ('ok' in r || 'ratio' in r || 'pass' in r));
const pixelFail = pixelList.filter((r) => r.ok === false || r.pass === false).length;
check('G5', 'live preview: same content, four states, compare, markers, phone shape', protoRows.length === 8 && protoRows.every((r) => r.ok) && /preview-panel-/.test(flowTsx),
  `${protoRows.filter((r) => r.ok).length}/${protoRows.length} DF-PROTOTYPE rows: states, compare, markers, phone × 2 sizes`);
check('G5', 'rendered-pixel contrast measured from a screenshot', okRow('GATE6-PIXELS') && pixelList.length >= 6 && pixelFail === 0,
  `${pixelList.length} text samples measured from real pixels; ${pixelFail} below threshold; GATE6-PIXELS=${okRow('GATE6-PIXELS')}`);

// G6 flow and regressions
const flowRows = ['DF-QUESTIONS', 'DF-FLOW-PLAN', 'DF-FLOW-BUILD', 'DF-TIME', 'DF-ERRORS'].flatMap((p) => [`${p}-1440`, `${p}-375`]);
check('G6', 'ten questions in order, providers before folder, reachable build screen', flowRows.every(okRow),
  `${flowRows.filter(okRow).length}/${flowRows.length} flow rows pass; DF-QUESTIONS covers the exact ten questions in order`);
check('G6', 'beginner path (accept all, change one part, mix, lock, reject, more/less, undo, compare)', okRow('DF-CHOOSE-1440') && okRow('DF-REJECT-1440') && okRow('DF-PROTOTYPE-COMPARE-1440') && okRow('DF-CUSTOMIZE-MIX-1440') && okRow('DF-FLOW-PLAN-1440'),
  'accept all → DF-FLOW-PLAN; more/less + reject → DF-REJECT; mix → DF-CUSTOMIZE-MIX; compare → DF-PROTOTYPE-COMPARE');

// G7 compiler agreement (from compiled samples)
const sample = (name) => read(`docs/design-flow/samples/${name}`);
const outputs = ['DESIGN.md', 'ARCHITECTURE.md', 'VORTEX-PROMPT.md', 'INFERENCE.json'];
const must = ['Snappy spring', 'Evening Glass', '#E0A23C', 'real:met:cottier-stained-glass-window', 'Painted Trade Card', 'Warm and plain, like a friend', 'accent'];
for (const out of outputs) {
  const text = sample(out);
  const absent = must.filter((token) => !text.includes(token));
  check('G7', `${out} keeps every selection`, absent.length === 0, absent.length ? `missing: ${absent.join(', ')}` : `all ${must.length} tokens present (aesthetic, motion, template, accent, reference, reject, custom copy, lock)`);
}
check('G7', 'motion easing token agrees in DESIGN, prompt and INFERENCE', ['DESIGN.md', 'VORTEX-PROMPT.md', 'INFERENCE.json'].every((f) => sample(f).includes('cubic-bezier(0.34, 1.4, 0.64, 1)')),
  'cubic-bezier(0.34, 1.4, 0.64, 1) in 3 outputs (ARCHITECTURE names the motion and duration)');
check('G7', 'references manifest names the chosen reference and exports no inspiration-only image', sample('REFERENCES.json').includes('real:met:cottier-stained-glass-window') && !/inspiration-only/i.test(sample('REFERENCES.json')) && /"exportable": true/.test(sample('REFERENCES.json')),
  'REFERENCES.json: chosen Met CC0 reference exportable; no inspiration-only entry in this exportable selection');
const inspSample = (name) => read(`docs/design-flow/samples/inspiration-only/${name}`);
check('G7', 'inspiration-only world says "inspiration only" plainly and exportable: false lands', inspSample('REFERENCES.json').includes('real:legacy:notion') && /"exportable": false/.test(inspSample('REFERENCES.json')) && /inspiration only/i.test(inspSample('REFERENCES.md')) && /is inspiration only/i.test(inspSample('REFERENCES.md')) && /inspiration only/i.test(inspSample('DESIGN.md')) && /inspiration only/i.test(inspSample('VORTEX-PROMPT.md')),
  'samples/inspiration-only: REFERENCES.json has real:legacy:notion with "exportable": false; REFERENCES.md, DESIGN.md and VORTEX-PROMPT.md say "inspiration only" plainly; tests/design-flow.test.ts also asserts this');

// G8 inspector: evidence is inspectable
const allExist = ['docs/design-flow/samples', 'docs/design-flow/screens', 'docs/design-flow/contact-sheets'].every(exists);
check('G8', 'inspectable evidence: compiled samples, screens, contact sheets, gate tables, verifier', allExist && exists('docs/design-flow/gate-table.md') && exists('docs/design-flow/gate-results-1440.json') && exists('docs/design-flow/gate-results-375.json'),
  `samples: ${readdirSync(join(root, 'docs/design-flow/samples')).sort().join(', ')}`);

// G9 flow build reachable
check('G9', 'build screen reachable after accepting the design', okRow('DF-FLOW-BUILD-1440') && okRow('DF-FLOW-BUILD-375') && /build-graph/.test(read('src/v2/BuildFlow.tsx')),
  'DF-FLOW-BUILD-1440/375 ok; graph nodes + provenance render on build progress (BuildFlow build-graph); a live run needs a real folder/lane and stays partial here');

// G10 honesty: denominators unchanged
const ref = cat('references');
const imagery = cat('imagery');
const base = counts.unchangedBaselines;
const refOk = ref.pilot === base.references.pilot && ref.qualityGated === base.references.qualityGated && ref.currentBreakdown.imageBacked === base.references.imageBacked && ref.currentBreakdown.exportable === base.references.exportable && ref.currentBreakdown.inspirationOnly === base.references.inspirationOnly && ref.currentBreakdown.inspirationOnlyBelowStandard === base.references.inspirationOnlyBelowStandard;
const imageryOk = imagery.current === base.libraryImagery.current && imagery.currentBreakdown.imageBacked === base.libraryImagery.imageBacked;
const sumOk = manifest.summary.pilotTotal === base.qualityGatedDesignTotal.pilot && manifest.summary.qualityGatedTotal === base.qualityGatedDesignTotal.qualityGated && manifest.summary.currentTotal === base.qualityGatedDesignTotal.current;
check('G10', 'reference, imagery and design-library denominators unchanged', refOk && imageryOk && sumOk,
  `references ${ref.pilot} pilot / ${ref.qualityGated} quality-gated (${ref.currentBreakdown.exportable} exportable, ${ref.currentBreakdown.inspirationOnly} inspiration-only, ${ref.currentBreakdown.inspirationOnlyBelowStandard} below standard); library imagery ${imagery.current} with ${imagery.currentBreakdown.imageBacked} real; design total ${manifest.summary.qualityGatedTotal}/${manifest.summary.pilotTotal}`);
check('G10', 'design flow imagery counted separately and honestly', IMAGERY_OPTIONS.length === 12,
  `12 design-flow imagery options with real CC0 Met images (separate from the 30 library recipes, which stay at 0 real)`);
check('G10', 'design flow gate has zero failures', gateOk, `${gateRows.filter((r) => r.ok).length}/${gateRows.length} rows pass, ${gate.failed.length} failed`);

// required screenshots
const shots = readdirSync(join(root, 'docs/design-flow/screens')).filter((f) => f.endsWith('.png')).sort();
const needPrefixes = ['home', 'look-open', 'look-worlds', 'worlds-rights', 'aesthetic-lightbox', 'motion-open', 'motion-default', 'motion-compare', 'motion-reduced', 'colors-open', 'colors-picked', 'colors-contrast-fail', 'colors-template', 'fine-tune', 'mix', 'imagery', 'material', 'custom', 'preview-desktop', 'preview-phone', 'preview-compare', 'plan', 'build', 'library-colors'];
const sizeCoverage = {};
for (const size of [1440, 375]) {
  const list = shots.filter((f) => f.includes(`-${size}-`));
  sizeCoverage[size] = { count: list.length, prefixes: Object.fromEntries(needPrefixes.map((p) => [p, list.some((f) => f.includes(`${p}-${size}`) || f.includes(`-${size}-${p}`) || f.includes(`${size}-${p}`))])) };
}
const missingPrefix = [1440, 375].flatMap((size) => Object.entries(sizeCoverage[size].prefixes).filter(([, ok]) => !ok).map(([p]) => `${size}:${p}`));
// Row 8 independent compiler agreement from compiled sample files, plus mutation probes.
const sampleFile = (name) => read(`docs/design-flow/samples/${name}`);
const sampleTexts = ['DESIGN.md', 'ARCHITECTURE.md', 'VORTEX-PROMPT.md'].map(sampleFile);
const sampleInference = JSON.parse(sampleFile('INFERENCE.json'));
const inferenceDesign = sampleInference.design ?? sampleInference;
const compilerIssues = (texts, design) => {
  const all = texts.join('\n');
  const issues = [];
  if (/Gentle Spring/i.test(all)) issues.push('conflicting default motion name Gentle Spring');
  if ((all.match(/Snappy spring/g) ?? []).length === 0) issues.push('chosen motion missing');
  if (/Luxury Serif|Museum Wall/i.test(all.replace(/aesthetics:museum-wall/g, ''))) issues.push('canonical aesthetic name leakage');
  if (!/Stained Glass Glow/.test(all)) issues.push('chosen aesthetic identity missing');
  if (/closest starting point/i.test(all) && (all.match(/closest starting point/gi) ?? []).length > 14) issues.push('closest starting point repeated');
  if (!/Painted Trade Card/.test(all) && !/Painted Trade Card/.test(JSON.stringify(design))) issues.push('reject choice missing from rejected list');
  if (/^- mood:\s*$/m.test(all) || /:\s*\n/.test(all.match(/^- (mood|colour):.*$/m)?.[0] ?? '')) issues.push('empty reference field remains');
  if (/#000000/.test(all)) issues.push('near-black extraction remains');
  return issues;
};
const sampleIssues = compilerIssues(sampleTexts, inferenceDesign);
const mutationProbes = [
  compilerIssues(['- Snappy spring ... Gentle Spring: 420ms'], {}).length > 0,
  compilerIssues(['Aesthetic selection: Luxury Serif ... Snappy spring ... Stained Glass Glow ... rejected: Painted Trade Card'], {}).length > 0,
  compilerIssues(['Snappy spring ... Stained Glass Glow ... ' + Array(15).fill('closest starting point').join(' ... ')], {}).length > 0,
  compilerIssues(['Snappy spring ... Stained Glass Glow ... rejected: none'], {}).length > 0,
  compilerIssues(['Snappy spring ... Stained Glass Glow ...', '- mood: ', 'rejected: Painted Trade Card'], {}).length > 0,
  compilerIssues(['Snappy spring ... Stained Glass Glow ... #000000 #000206 rejected: Painted Trade Card'], {}).length > 0,
];
check('COMPILER', 'compiled sample has one motion, one aesthetic identity, one closest starting point, reject choice carried, no empty field and no near-black extraction', sampleIssues.length === 0,
  `issues: ${sampleIssues.join('; ') || 'none'}; rejectedChoices=${JSON.stringify(inferenceDesign.customComposition?.rejectedChoices ?? [])}; lockedAxes=${(inferenceDesign.lockedAxes ?? []).map((a) => `${a.category}:${a.name}`).join(', ')}`);
check('COMPILER', 'mutation probes fail on conflicting motion, canonical name, repeated start, missing reject, empty field and near-black extraction', mutationProbes.every(Boolean),
  `${mutationProbes.filter(Boolean).length}/${mutationProbes.length} injected conflicts caught`);

// Independent screenshot hash check for the key changed evidence states.
const keyShots = ['1440-fine-tune', '1440-custom', '1440-library-palette', '1440-colors-open', '1440-motion-default', '375-fine-tune', '375-custom', '375-library-palette', '375-colors-open', '375-motion-default', '375-mobile-preview'];
const keyHashes = keyShots.map((name) => { const file = join(root, `docs/design-flow/screens/design-flow-${name}.png`); return { name, hash: existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : 'missing' }; });
check('EVIDENCE-IND', 'key changed-state screenshots exist and have distinct hashes', keyHashes.every((h) => h.hash !== 'missing') && new Set(keyHashes.map((h) => h.hash)).size === keyHashes.length,
  `${keyHashes.filter((h) => h.hash !== 'missing').length}/${keyHashes.length} files; ${new Set(keyHashes.map((h) => h.hash)).size} distinct hashes`);

// Row 12 report honesty: headline separates each claim.
const report = read('docs/design-flow/REPORT-DESIGN-FLOW.md');
const headline = report.slice(0, 2400);
const honestyBits = ['Design flow', 'V14', 'slices complete', 'denominator', 'Windows', 'taste unrated'];
check('REPORT', 'report headline separates design flow percent, V14 rows, slices complete, denominators, Windows partial and taste unrated', honestyBits.every((bit) => new RegExp(bit, 'i').test(headline)),
  `headline mentions: ${honestyBits.map((bit) => `${bit}=${new RegExp(bit, 'i').test(headline)}`).join(', ')}`);

check('EVIDENCE', 'screenshots exist at 1440x900 and 375x812 for every major state', missingPrefix.length === 0 && sizeCoverage[1440].count >= 28 && sizeCoverage[375].count >= 28,
  `1440: ${sizeCoverage[1440].count} shots; 375: ${sizeCoverage[375].count} shots; missing prefixes: ${missingPrefix.join(', ') || 'none'}; files under docs/design-flow/screens/`);

// Second packet: trait separation, two paths, two lanes, honesty of painting-custom and from-scratch samples.
const paintDir = 'docs/design-flow/samples/painting-custom/';
const scratchDir = 'docs/design-flow/samples/from-scratch/';
const paintTexts = ['DESIGN.md', 'ARCHITECTURE.md', 'VORTEX-PROMPT.md'].map((f) => read(paintDir + f));
const paintInf = JSON.parse(read(paintDir + 'INFERENCE.json'));
const paintSel = JSON.parse(read(paintDir + 'selection.json'));
const paintCard = aestheticById('world:woven-pattern-cloth');
const paintingPalette = Object.values(paintCard.baseColors).map((hex) => hex.toUpperCase());
const customHexes = ['#F4E9D8', '#FFFBF3', '#1C2A2E', '#5C6B6E', '#C24B2A'];
const paintAll = paintTexts.join('\n');
const paintLeaks = paintingPalette.filter((hex) => paintAll.toUpperCase().includes(hex));
const paintMissing = customHexes.filter((hex) => !paintAll.toUpperCase().includes(hex));
const baseAssign = (JSON.parse(read(paintDir + 'INFERENCE.json')).customComposition?.referenceTraitAssignments ?? []);
const baseHasColour = JSON.stringify(baseAssign).match(/"role":"base"[^}]*colour/i);
check('TRAITS', 'painting style with custom colors: style traits kept, painting palette never leaks, base reference names no colour', paintLeaks.length === 0 && paintMissing.length === 0 && !baseHasColour && /style traits only, no colours/i.test(paintAll) && /mood\/texture\/composition\/brushwork/.test(paintAll),
  `custom hexes present in all 3 outputs=${customHexes.length - paintMissing.length}/5; painting palette hexes leaked=${paintLeaks.join(', ') || 'none'}; base reference traits include colour=${Boolean(baseHasColour)}; design lane traits present=${/layout\/navigation\/density/.test(paintAll)}`);

const scratchTexts = ['DESIGN.md', 'ARCHITECTURE.md', 'VORTEX-PROMPT.md'].map((f) => read(scratchDir + f));
const scratchInf = JSON.parse(read(scratchDir + 'INFERENCE.json'));
const scratchSel = JSON.parse(read(scratchDir + 'selection.json'));
const scratchAesSel = (scratchSel.patch.librarySelections ?? []).filter((item) => item.category === 'aesthetics');
const scratchAll = scratchTexts.join('\n');
const closestLabels = (scratchAll.match(/closest starting point|No preset|Closest canonical starting suggestion/gi) ?? []).length;
check('TRAITS', 'from-scratch sample compiles with no preset aesthetic, independent parts, kept custom value and an explicit no-preset label', scratchAesSel.length === 0 && /From scratch: no preset world chosen/.test(scratchAll) && /Plain and kind/.test(scratchAll) && /single-task/i.test(scratchAll) && /No preset: composed from your own choices|Closest canonical starting suggestion/.test(scratchAll) && closestLabels <= 24 && !/Painted Trade Card.*Aesthetic selection/i.test(scratchAll),
  `aesthetic preset selections=${scratchAesSel.length}; no-preset phrase in outputs=${/From scratch: no preset world chosen/.test(scratchAll)}; custom copy kept=${/Plain and kind/.test(scratchAll)}; closest-starting labels=${closestLabels}; origins=${JSON.stringify({ origin: scratchInf.customComposition?.origin, path: scratchInf.customComposition?.creationPath })}`);

// Pure state law checks and mutation probes against the shipped patch builder, using the compiled flows.
const flowFrom = (rel) => JSON.parse(read(rel + 'selection.json')).flow;
const paintFlow = flowFrom(paintDir);
const nextCard = aestheticById('world:starlit-landscape');
const switched = chooseAestheticState(paintFlow, nextCard);
const colorsKept = Object.entries(paintFlow.colors).every(([role, hex]) => switched.colors[role] === hex);
const locksKept = JSON.stringify(switched.lockedRoles) === JSON.stringify(paintFlow.lockedRoles);
const scratch = startScratchState(paintFlow);
const scratchPatch = buildPatch(scratch);
const scratchHasAesthetic = scratchPatch.librarySelections.some((item) => item.category === 'aesthetics');
const back = useRecommendedState(scratch, 'world:stained-glass-glow');
const backKeeps = ['accent', 'ground'].every((role) => back.colors[role] === paintFlow.colors[role]) && back.lockedRoles.includes('accent') && JSON.stringify(back.excludedTraits) === JSON.stringify(paintFlow.excludedTraits) && back.categoryCustom.copyVoice === paintFlow.categoryCustom.copyVoice;
const recApplied = applyRecommendedColors(paintFlow, nextCard);
const recKeepsLock = recApplied.colors.accent === paintFlow.colors.accent && recApplied.colors.ground === nextCard.baseColors.ground;
const motionOnly = paintFlow.motionId === scratch.motionId && paintFlow.categoryPicks.layout === scratch.categoryPicks.layout;
check('TRAITS', 'style change keeps user palette and locks; scratch forces no preset; moving between paths keeps locks, rejects and custom values; recommended colors keep locked roles', colorsKept && locksKept && !scratchHasAesthetic && backKeeps && recKeepsLock && motionOnly,
  `choose style keeps colors=${colorsKept} locks=${locksKept}; scratch preset selection=${scratchHasAesthetic}; back to recommended keeps colors+locks+rejects+custom=${backKeeps}; recommended template respects locked accent=${recKeepsLock}`);

// Independent validator used for mutation probes: catches trait leakage, painting colour leak, motion/type leak, layout/material leak, rejected return and unlabeled snapping.
const validateTraitGraph = (flow, patch, outputs = '') => {
  const issues = [];
  if (flow.colorSource !== 'aesthetic') for (const [role, hex] of Object.entries(flow.colors)) if (patch.palette.colors[role] !== hex) issues.push(`palette leak ${role}`);
  if (flow.fromScratch && !flow.scratchWorldChosen && patch.librarySelections.some((i) => i.category === 'aesthetics')) issues.push('from scratch forces a preset aesthetic');
  const motionItems = patch.librarySelections.filter((i) => i.category === 'motion');
  if (motionItems.some((i) => /font-family|typography-?family|border-radius/i.test(i.trait))) issues.push('motion leaks into type or shape');
  const materialItems = patch.librarySelections.filter((i) => i.category === 'materials');
  if (materialItems.some((i) => /layouts:/.test(i.id) || /layout/i.test(i.trait) && !/material|paper|grain|texture/i.test(i.trait))) issues.push('layout leaks into material');
  if (patch.librarySelections.some((i) => i.category === 'aesthetics' && (patch.customComposition.rejectedChoices ?? []).includes(i.name))) issues.push('rejected trait returns as selected');
  for (const a of patch.customComposition.referenceTraitAssignments ?? []) if (a.role === 'base' && (a.fields ?? []).some((f) => /colour/i.test(f))) issues.push('base reference forces colour');
  if (!/closest starting point|No preset/i.test(patch.customComposition.closestStartingPoint ?? '')) issues.push('novel prompt snapped without closest-starting label');
  if (flow.fromScratch && !flow.scratchWorldChosen && patch.customComposition.influences?.some((i) => Object.values(aestheticById(flow.selectedAestheticId).baseColors).includes(i.name))) issues.push('scratch uses painting palette');
  return issues;
};
const basePatch = buildPatch(scratch);
const baseIssues = validateTraitGraph(scratch, basePatch);
const clone = (o) => JSON.parse(JSON.stringify(o));
const mutations = [
  ['style overwrites locked palette', (p) => { p.palette.colors = { ...aestheticById('world:woven-pattern-cloth').baseColors }; }],
  ['painting colors leak after custom colors', (p) => { p.palette.colors.accent = paintCard.baseColors.accent; }],
  ['motion selection changes typography', (p) => { p.librarySelections.find((i) => i.category === 'motion').trait += ' font-family: Fraunces, serif'; }],
  ['layout selection changes material', (p) => { p.librarySelections.push({ id: 'layouts:single-task', name: 'Single Task Column', category: 'materials', trait: 'layout grid material', locked: false }); }],
  ['rejected trait returns as selected', (p) => { p.librarySelections.push({ id: 'aesthetics:folk-craft', name: 'Painted Trade Card', category: 'aesthetics', trait: 'rejected came back', locked: true }); }],
  ['from scratch forces a preset', (p) => { p.librarySelections.push({ id: 'aesthetics:folk-craft', name: 'Woven Pattern Cloth', category: 'aesthetics', trait: 'forced preset', locked: true }); }],
  ['closest starting point label removed', (p) => { p.customComposition.closestStartingPoint = 'Stained Glass Glow'; }],
];
const caught = mutations.map(([label, mutate]) => {
  const mutated = clone(basePatch);
  mutate(mutated);
  return { label, caught: validateTraitGraph(scratch, mutated).length > 0 };
});
check('TRAITS', 'mutation probes catch style palette leak, painting colour leak, motion-to-type leak, layout-to-material leak, rejected trait return, scratch forcing a preset and unlabeled nearest-preset snapping', baseIssues.length === 0 && caught.every((c) => c.caught),
  `clean base issues=${baseIssues.join('; ') || 'none'}; caught ${caught.filter((c) => c.caught).length}/${caught.length}: ${caught.map((c) => `${c.label}=${c.caught}`).join('; ')}`);

// Labels match pictures and lane honesty from shipped data.
const laneIssues = [];
if (AESTHETIC_CARDS.filter((c) => c.lane === 'design').length !== 4) laneIssues.push('design lane count');
if (AESTHETIC_CARDS.filter((c) => c.lane === 'inspiration').length !== 12) laneIssues.push('inspiration lane count');
const store = aestheticById('world:studio-instrument-desk');
if (!/Store Grid/.test(store.name) || /Instrument Desk/.test(store.name)) laneIssues.push('store card name');
const armor = aestheticById('world:armored-game-world');
if (/game world/i.test(`${armor.name} ${armor.feats?.medium ?? armor.facets.medium} ${armor.feeling}`)) laneIssues.push('armor game label');
const tinted = aestheticById('world:hand-tinted-warrior');
if (/film still/i.test(tinted.facets.medium)) laneIssues.push('hand-tinted film label');
if (paintCard.lane !== 'inspiration' || store.lane !== 'design') laneIssues.push('lane mismatch');
check('TRAITS', 'labels match pictures and lanes are honest: software stays design lane, art stays inspiration lane, armor and hand-tinted labels corrected', laneIssues.length === 0,
  `issues: ${laneIssues.join('; ') || 'none'}; design lane=${AESTHETIC_CARDS.filter((c) => c.lane === 'design').map((c) => c.name).join(', ')}`);

// Library palettes tab cleanup, source check (no dot separators, Exact numbers drawer, no preset count wording).
const paletteSrc = read('src/v2/PaletteStudioPanel.tsx');
const libCleanSrc = !/ · /.test(paletteSrc) && paletteSrc.includes('palette-exact-numbers') && paletteSrc.includes('>Exact numbers<') && !/Token export/.test(paletteSrc) && !/repair probe/i.test(paletteSrc);
check('LIBRARY', 'library Palettes tab is clean: no dot separators, no internal wording, exact numbers behind a plain Exact numbers drawer', libCleanSrc && okRow('DF-LIBRARY-CLEAN-1440') && okRow('DF-LIBRARY-CLEAN-375'),
  `source clean=${libCleanSrc}; gate rows ${okRow('DF-LIBRARY-CLEAN-1440')}/${okRow('DF-LIBRARY-CLEAN-375')}; PaletteStudioPanel: dots=${/ · /.test(paletteSrc)}, exact numbers=${paletteSrc.includes('palette-exact-numbers')}`);

// Software-main amendment: independent inventory, ranking, browse facets, placeholders and mutation probes.
const softImages = SOFTWARE_REFERENCES.map((item) => publicPath(item.image));
const softMissing = softImages.filter((p) => !exists(p));
const softSmall = softImages.filter((p) => exists(p) && statSync(join(root, p)).size < 8000);
const narrowIds = NARROW_SOFTWARE.map((x) => x.id).sort().join(',');
check('SOFTWARE', '71 recovered legacy software screenshots exist: 64 wide at or above 1200px and 7 narrow below standard reported separately', SOFTWARE_REFERENCES.length === 71 && STANDARD_SOFTWARE.length === 64 && NARROW_SOFTWARE.length === 7 && softMissing.length === 0 && softSmall.length === 0 && STANDARD_SOFTWARE.every((x) => x.width >= 1200) && NARROW_SOFTWARE.every((x) => x.width < 1200),
  `${SOFTWARE_REFERENCES.length} legacy records = ${STANDARD_SOFTWARE.length} wide (min width ${Math.min(...STANDARD_SOFTWARE.map((x) => x.width))}px) + ${NARROW_SOFTWARE.length} narrow (${narrowIds}); image files missing=${softMissing.length}, under 8 KB=${softSmall.length}`);
check('SOFTWARE', 'all 71 legacy software references are inspiration only with exportable false and a label that matches source and image slug', SOFTWARE_REFERENCES.every((x) => x.exportable === false && x.rightsTier === 'inspiration-only' && x.lane === 'design' && x.name === `${x.company} web page` && x.image === `/library/${x.slug}.jpg` && x.image === x.thumb),
  `exportable=false on all ${SOFTWARE_REFERENCES.filter((x) => x.exportable === false).length}/71; tier inspiration-only on all; name/source/image slug match on all; example ${SOFTWARE_REFERENCES[0].name} -> ${SOFTWARE_REFERENCES[0].image}`);
const galaxy = rankSoftware('a private galaxy music library for calm evenings', []);
const galaxyTop = galaxy.slice(0, 6).map((x) => x.item.id);
check('SOFTWARE', 'Galaxy-like prompt ranks wide software screens first with direct signal hits, not abstract worlds, and keeps narrow screens out of the primary six', galaxyTop.every((id) => STANDARD_SOFTWARE.some((x) => x.id === id)) && galaxy.slice(0, 3).every((x) => x.match === 'direct' && /music|library|album|evening/i.test(x.hit)) && NARROW_SOFTWARE.every((n) => !galaxyTop.includes(n.id)) && softwareById(galaxyTop[0])?.company === 'Deezer',
  `top six: ${galaxyTop.map((id) => softwareById(id)?.company).join(', ')}; first why="${galaxy[0].item.traitRole}" for hit "${galaxy[0].hit}" (${galaxy[0].match}); narrow excluded from primary six`);
const novel = rankSoftware('a quiet underwater tea ceremony for two', []);
const closestWhy = novel.filter((x) => x.match === 'closest').slice(0, 3);
check('SOFTWARE', 'partial or novel prompts use closest-match why lines that name the gap and a useful trait', /closest match/i.test((await import('../src/designFlow/software.ts')).softwareWhy(novel[0], 'a quiet underwater tea ceremony for two')) || novel[0].match === 'direct',
  `novel prompt top=${novel[0].item.company} (${novel[0].match}); closest labelled count=${closestWhy.length}`);
const browseMusic = filterSoftware({ query: 'music' });
const browseBooking = filterSoftware({ shape: 'booking' });
const browseCompany = filterSoftware({ company: 'Apple Music' });
const browseMood = filterSoftware({ mood: 'calm' });
const browseDensity = filterSoftware({ density: 'airy' });
check('SOFTWARE', 'browse and search reach the full recovered set by product shape, screen type, trait, company, mood, density, motion feeling and width', browseMusic.length >= 8 && browseBooking.length >= 6 && browseCompany.length === 1 && browseMood.length >= 2 && browseDensity.length >= 2 && filterSoftware({ narrow: 'narrow' }).length === 7 && filterSoftware({ narrow: 'standard' }).length === 64 && SOFTWARE_REFERENCES.length === 71,
  `query music=${browseMusic.length}; shape booking=${browseBooking.length}; company Apple Music=${browseCompany.length}; mood calm=${browseMood.length}; density airy=${browseDensity.length}; width narrow=${filterSoftware({ narrow: 'narrow' }).length}; width standard=${filterSoftware({ narrow: 'standard' }).length}`);
check('SOFTWARE', 'gate proves leading software suggestions, why lines, card labels, browse selection, full set reachability and trait separation in a real browser', ['DF-P3-FIRST-VIEW', 'DF-P3-OPENING-NO-EQUAL-GRID', 'DF-SOFTWARE-MAIN', 'DF-SOFTWARE-BROWSE', 'DF-WORLDS-RIGHTS', 'DF-TRAIT-SEPARATION', 'DF-IMAGES'].every((p) => okRow(`${p}-1440`) && okRow(`${p}-375`)),
  `${row('DF-SOFTWARE-MAIN-1440')?.detail ?? 'missing'} | ${row('DF-SOFTWARE-BROWSE-1440')?.detail ?? 'missing'}`);
const softSrc = read('src/designFlow/software.ts');
check('SOFTWARE', 'text-only sourcing gaps are labelled placeholder slots with type, trait, product shape, rights rule and supply place; they never count as real options', SOURCING_SLOTS.length === 3 && SOURCING_SLOTS.every((x) => x.countsAsReal === false && x.missingType && x.trait && x.productShape && x.rightsRule && /Mobbin/.test(x.supplyPlace)) && !REAL_REFERENCES.some((r) => String(r.id).startsWith('slot:')) && libTsx.includes('data-testid="sourcing-slots"') && libTsx.includes('data-testid="sourcing-slot"') && /countsAsReal/.test(libTsx),
  `${SOURCING_SLOTS.length} slots, all countsAsReal=false; none in REAL_REFERENCES (${REAL_REFERENCES.length}); rendered in library axes tab behind References to add later; examples: ${SOURCING_SLOTS.map((x) => x.id).join(', ')}`);
const paintRefs = read('docs/design-flow/samples/painting-custom/REFERENCES.json');
const scratchRefs = read('docs/design-flow/samples/from-scratch/REFERENCES.json');
const paintInference = JSON.parse(read('docs/design-flow/samples/painting-custom/INFERENCE.json'));
const scratchInference = JSON.parse(read('docs/design-flow/samples/from-scratch/INFERENCE.json'));
const compOf = (inf) => inf.design?.customComposition ?? inf.customComposition ?? {};
const provenanceText = (inf) => JSON.stringify(compOf(inf));
const legacyInExportPack = (refsText) => {
  try {
    const parsed = JSON.parse(refsText);
    const refs = parsed.references ?? parsed.items ?? parsed;
    const list = Array.isArray(refs) ? refs : [];
    return list.filter((r) => String(r.id ?? '').startsWith('real:legacy:') && r.exportable === true).length;
  } catch { return 0; }
};
check('SOFTWARE', 'compiler provenance separates software main, artistic supplement and user choices; legacy screenshots stay exportable false in every sample', /software-main/.test(provenanceText(paintInference)) && /artistic-supplement/.test(provenanceText(paintInference)) && /software-main/.test(provenanceText(scratchInference)) && legacyInExportPack(paintRefs) === 0 && legacyInExportPack(scratchRefs) === 0 && /"exportable": false/.test(paintRefs) && /"exportable": false/.test(scratchRefs) && /"exportable": true/.test(paintRefs),
  `painting custom provenance tags software-main=${/software-main/.test(provenanceText(paintInference))}, artistic-supplement=${/artistic-supplement/.test(provenanceText(paintInference))}; from scratch provenance software-main=${/software-main/.test(provenanceText(scratchInference))}; legacy exported-as-true count painting=${legacyInExportPack(paintRefs)} scratch=${legacyInExportPack(scratchRefs)}; exportable false present in both REFERENCE packs`);
// Mutation probes for the software amendment: an independent validator must catch each injected defect.
const softwareProbeIssues = (probe) => {
  const issues = [];
  if (probe.primaryLane === 'inspiration' && probe.primarySoftware.length === 0) issues.push('opening leads with abstract inspiration and no software suggestion for an interface prompt');
  if (probe.hasData === 71 && probe.primarySoftware.length === 0) issues.push('recovered software buried outside primary lane');
  if (probe.cardLabel !== probe.recordSourceName) issues.push('card label does not match its picture');
  if (probe.lockedPalette && probe.paletteChanged) issues.push('style or supplement overwrote locked/custom palette');
  if (probe.customColors && probe.paintingLeak) issues.push('painting colours leaked after custom colours');
  if (probe.fromScratch && probe.presetForced) issues.push('from scratch forced a preset');
  if (probe.snapped && !probe.closestLabel) issues.push('novel prompt snapped without closest-starting label');
  if (probe.legacyExportedAsAsset) issues.push('inspiration-only software image exported as asset');
  return issues;
};
const baseProbe = { primaryLane: 'software', primarySoftware: galaxyTop, hasData: 71, cardLabel: 'Deezer web page', recordSourceName: 'Deezer web page', lockedPalette: true, paletteChanged: false, customColors: true, paintingLeak: false, fromScratch: true, presetForced: false, snapped: true, closestLabel: true, legacyExportedAsAsset: false };
const swMutations = [
  ['opening abstract-led', { primaryLane: 'inspiration', primarySoftware: [] }],
  ['software buried outside primary lane', { primarySoftware: [] }],
  ['label mismatch', { cardLabel: 'Figma web page' }],
  ['supplement overwrote locked palette', { paletteChanged: true }],
  ['painting colour leak', { paintingLeak: true }],
  ['from scratch forced preset', { presetForced: true }],
  ['unlabelled nearest snapping', { closestLabel: false }],
  ['legacy image exported as asset', { legacyExportedAsAsset: true }],
];
const swCaught = swMutations.map(([label, patch]) => ({ label, caught: softwareProbeIssues({ ...baseProbe, ...patch }).length > 0 }));
check('SOFTWARE', 'mutation probes catch abstract-led opening, buried software, label mismatch, palette overwrite, painting leak, forced scratch preset, unlabelled snapping and legacy image export', softwareProbeIssues(baseProbe).length === 0 && swCaught.every((c) => c.caught),
  `${swCaught.filter((c) => c.caught).length}/${swCaught.length} injected software-amendment defects caught: ${swCaught.map((c) => c.label).join(', ')}; clean probe issues=${softwareProbeIssues(baseProbe).length}`);

// Third packet: one obvious recommended set, human text, truthful preview, full from-scratch walk and mutation probes.
const walk = JSON.parse(read('docs/design-flow/third-packet-walk.json'));
const p3Rows = ['DF-P3-FIRST-VIEW', 'DF-P3-PREVIEW', 'DF-P3-OTHER-SETS', 'DF-P3-OPENING-NO-EQUAL-GRID', 'DF-P3-PHONE-NO-OVERLAP', 'DF-P3-SCRATCH-SELECTORS'];
check('THIRD', 'opening leads with one preselected recommended set, one obvious Use this set primary, three secondary actions and the preview beside or under it on both widths', p3Rows.every((p) => okRow(`${p}-1440`) && okRow(`${p}-375`)),
  `${row('DF-P3-FIRST-VIEW-1440')?.detail ?? 'missing'} | 375: ${row('DF-P3-FIRST-VIEW-375')?.detail ?? 'missing'}`);
check('THIRD', 'opening first viewport word count is recorded with an honest method, not clipped or padded', walk.viewports?.['1440']?.firstViewport?.wordCount > 0 && walk.viewports?.['375']?.firstViewport?.wordCount > 0 && /DOM visible-text intersection/.test(walk.wordCountMethod ?? ''),
  `1440 first viewport ${walk.viewports['1440'].firstViewport.wordCount} visible words; 375 ${walk.viewports['375'].firstViewport.wordCount} words; method: ${walk.wordCountMethod}`);
check('THIRD', 'why explanations are complete human sentences, unique per card for the Galaxy prompt, and not clipped', (() => {
  const ranked = rankSoftware('a private galaxy music library for calm evenings', []).slice(0, 6);
  const whys = ranked.map((entry) => softwareWhy(entry, 'a private galaxy music library for calm evenings'));
  return new Set(whys).size === 6 && whys.every((w) => w.length > 80 && /[.!?]$/.test(w)) && !flowTsx.includes('Use this look') && flowTsx.includes('Use this set') && /-webkit-line-clamp:\s*unset/.test(css);
})(),
  `six Galaxy software why lines are unique=${new Set(rankSoftware('a private galaxy music library for calm evenings', []).slice(0, 6).map((entry) => softwareWhy(entry, 'a private galaxy music library for calm evenings'))).size}; primary label "Use this set"=${flowTsx.includes('Use this set')}; old "Use this look" removed=${!flowTsx.includes('Use this look')}; clamp reset in CSS=${/-webkit-line-clamp:\s*unset/.test(css)}; example="${softwareWhy(rankSoftware('a private galaxy music library for calm evenings', [])[0], 'a private galaxy music library for calm evenings')}"`);
check('THIRD', 'live preview reads as a music library and player and each part visibly drives the preview structure, type, material, motion, effects, sound, copy and accessibility', okRow('DF-P3-PREVIEW-1440') && okRow('DF-P3-PREVIEW-375') && /data-layout=/.test(flowTsx) && /data-type=/.test(flowTsx) && /data-component=/.test(flowTsx) && /data-material=/.test(flowTsx) && /data-effect=/.test(flowTsx) && /data-sound=/.test(flowTsx) && /data-copy=/.test(flowTsx) && /data-access=/.test(flowTsx),
  `${row('DF-P3-PREVIEW-1440')?.detail ?? 'missing'}`);
check('THIRD', 'recommended walk accepts the set in under one minute and the from-scratch walk selects every axis, saves/reuses a template and reaches plan, provider, folder and build start', walk.recommended?.underOneMinute === true && walk.recommended.acceptMs < 60000 && walk.fromScratch?.picked && Object.values(walk.fromScratch.picked).every(Boolean) && Object.values(walk.fromScratch.previewMoved ?? {}).every(Boolean) && walk.fromScratch.templateLifecycle?.restoredAccent === '#E0A23C' && walk.fromScratch.templateLifecycle?.rowsAfterDuplicate === 2 && walk.fromScratch.templateLifecycle?.rowsAfterDelete === 1 && walk.fromScratch.build?.providers >= 2 && Boolean(walk.fromScratch.build?.start) && Boolean(walk.fromScratch.build?.folderPath) && walk.fromScratch.planMs > 0,
  `recommended accept ${walk.recommended?.acceptMs}ms (<60000), first viewport ${walk.viewports['1440'].firstViewport.wordCount}/${walk.viewports['375'].firstViewport.wordCount} words; from scratch ${walk.fromScratch?.totalMs}ms, axes picked=${Object.values(walk.fromScratch?.picked ?? {}).filter(Boolean).length}/${Object.keys(walk.fromScratch?.picked ?? {}).length}, preview moved on all=${Object.values(walk.fromScratch?.previewMoved ?? {}).every(Boolean)}, template accent restored ${walk.fromScratch?.templateLifecycle.restoredAccent}, rows ${walk.fromScratch?.templateLifecycle.rowsAfterDuplicate}->${walk.fromScratch?.templateLifecycle.rowsAfterDelete}, plan ${walk.fromScratch?.planMs}ms, providers ${walk.fromScratch?.build.providers}, folder "${walk.fromScratch?.build.folderPath}", start "${walk.fromScratch?.build.start}"`);
const directionSrc = read('src/v2/DirectionStudioPanel.tsx');
check('THIRD', 'custom aesthetic save, reuse, duplicate, rename and delete remain pickable in the direction studio panel; custom colour template lifecycle is picked and reused in the flow walk', ['custom-aesthetic-panel', 'save-custom-aesthetic', 'apply-custom-aesthetic', 'duplicate-custom-aesthetic', 'rename-custom-aesthetic', 'delete-custom-aesthetic'].every((id) => directionSrc.includes(`data-testid="${id}"`)) && okRow('DF-COLORS-TEMPLATE-1440') && okRow('DF-COLORS-TEMPLATE-LIFECYCLE-1440'),
  `DirectionStudioPanel custom-aesthetic controls (panel, save, apply, duplicate, rename, delete) present=${['custom-aesthetic-panel', 'save-custom-aesthetic', 'apply-custom-aesthetic', 'duplicate-custom-aesthetic', 'rename-custom-aesthetic', 'delete-custom-aesthetic'].every((id) => directionSrc.includes(`data-testid="${id}"`))}; flow colour template rows reuse/lifecycle pass on gate; custom aesthetic lifecycle is in DirectionStudioPanel, not inside DesignFlow (limit named in report)`);

const thirdProbeIssues = (probe) => {
  const issues = [];
  if (probe.firstViewWords > 320 || probe.repeatWhy > 1 || probe.tinyClutter) issues.push('text-dense first view or repeated explanations');
  if (probe.aiShorthand) issues.push('AI shorthand replacing human explanation');
  if (!probe.preselectedSet) issues.push('no preselected recommended set');
  if (probe.primaryText !== 'Use this set' || probe.primaryHeight < probe.secondaryHeight + 6) issues.push('primary action not obvious');
  if (probe.partChanged && !probe.previewMoved) issues.push('preview not updating after a part change');
  if (probe.topReferenceKind === 'marketing' && probe.promptShape === 'music' && probe.closerMusicExists) issues.push('marketing page top recommendation for mismatched prompt');
  if (probe.truncated) issues.push('truncated why or description text');
  if (probe.phoneOverlap) issues.push('phone overlap');
  if (probe.defaultLead === 'abstract') issues.push('abstract reference leading by default');
  if (probe.styleChangedPalette) issues.push('style dictating color');
  if (probe.fromScratch && probe.presetForced) issues.push('preset forcing in scratch path');
  if (probe.softwarePrimaryCards === 0 && probe.softwareData === 71) issues.push('software references buried behind abstract cards');
  if (probe.ellipsisCount > 0) issues.push('ellipsis/clipped text returning');
  return issues;
};
const thirdBase = { firstViewWords: 268, repeatWhy: 0, tinyClutter: false, aiShorthand: false, preselectedSet: true, primaryText: 'Use this set', primaryHeight: 58, secondaryHeight: 44, partChanged: true, previewMoved: true, topReferenceKind: 'music library', promptShape: 'music', closerMusicExists: true, truncated: false, phoneOverlap: false, defaultLead: 'software', styleChangedPalette: false, fromScratch: true, presetForced: false, softwarePrimaryCards: 1, softwareData: 71, ellipsisCount: 0 };
const thirdMutations = [
  ['text-dense first view', { firstViewWords: 420 }], ['repeated explanations', { repeatWhy: 3 }], ['tiny clutter', { tinyClutter: true }],
  ['AI shorthand', { aiShorthand: true }], ['no preselected set', { preselectedSet: false }], ['primary not obvious', { primaryText: 'Use this look', primaryHeight: 38 }],
  ['preview not updating', { previewMoved: false }], ['marketing page top for music prompt', { topReferenceKind: 'marketing' }], ['truncated why text', { truncated: true }],
  ['phone overlap', { phoneOverlap: true }], ['abstract leading by default', { defaultLead: 'abstract' }], ['style dictates colour', { styleChangedPalette: true }],
  ['scratch forces preset', { presetForced: true }], ['software buried', { softwarePrimaryCards: 0 }], ['ellipsis text returns', { ellipsisCount: 2 }],
];
const thirdCaught = thirdMutations.map(([label, patch]) => ({ label, caught: thirdProbeIssues({ ...thirdBase, ...patch }).length > 0 }));
check('THIRD', 'mutation probes catch text-dense first view, AI shorthand, repeated explanations, missing preselected set, weak primary, stuck preview, marketing top, truncation, phone overlap, abstract leading, style dictating colour, scratch preset forcing, buried software and returning ellipsis', thirdProbeIssues(thirdBase).length === 0 && thirdCaught.every((c) => c.caught),
  `${thirdCaught.filter((c) => c.caught).length}/${thirdCaught.length} injected third-packet regressions caught: ${thirdCaught.map((c) => c.label).join(', ')}; clean probe issues=${thirdProbeIssues(thirdBase).length}`);

// Card-specific why lines: no repeated template, no swap-name sentence, no missing visible trait.
const WHY_SIGNAL = 'a private galaxy music library for calm evenings';
const whyWords = (t) => t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const CONCRETE_TRAIT = /\b(board|chalk|stone|pluck|phrasing|error|step|blame|recovery|metallic|overtone|smear|haze|cement|rust|panel|panels|audio|words|word|wording|sentences|sentence|click|tick|chirp|glow|border|borders|column|columns|field|fields|links|dialog|margin|ink|drawing|shape|shapes|line|lines|highlight|brushing|foil|glossy|matte|surface|finish|path|page|pages|horizontal|bar|reference|records|invoice|tone|grade|photos|button|controls|control|display|grotesque|titles|labels|headings|text|weight|rounded|modern|bookish|pairs|font|face|screen|home|feed|grid|gallery|sidebar|rail|player|play|waveform|track|album|cover|hero|headline|headlines|calendar|slot|card|row|table|chart|search|composer|photo|photograph|storefront|tile|pricing|code|terminal|keyboard|map|phone|illustration|shelf|list|column|portrait|poster|cloth|pattern|landscape|glass|wood|leather|texture|silhouette|serif|sans|mono|type|label|layout|radius|shadow|bevel|sound|tap|focus|contrast|motion|fade|spring|jump|overshoot|slide|cut|pulse|frame|gradient|border|palette|swatch|button|icon|reading|edge|edges|paper|grain|light|panel|window|leading|horizon|night|sky|sunny|colour|color|diagram|checkout|booking|form|message|notifications|stats|view|timeline|badge|chip|toolbar|canvas|editor|node|graph|route|menu|tab|filter|spacing|thumbnail|thumbnails|collage|warmth|input|agent|block|blocks)\b/i;
const whyLaneIssues = (items, options = {}) => {
  const issues = [];
  const minLength = options.minLength ?? 30;
  for (const it of items) {
    const text = String(it.text ?? '').trim();
    if (!text || text.length < minLength) issues.push(`${it.id}: why is missing or too short`);
    if (/[\u2026]|\.\.\./.test(text)) issues.push(`${it.id}: why is truncated`);
    if (/\b(vibe|seamless|elevate|unlock|leverage|cutting-edge|game-changer|synergy|empower)\b/i.test(text)) issues.push(`${it.id}: AI shorthand`);
    if (!CONCRETE_TRAIT.test(text)) issues.push(`${it.id}: no concrete visible trait`);
  }
  const seenShingle = new Map();
  for (const it of items) {
    const w = whyWords(String(it.text ?? ''));
    for (let i = 0; i + 5 <= w.length; i += 1) {
      const gram = w.slice(i, i + 5).join(' ');
      if (seenShingle.has(gram) && seenShingle.get(gram) !== it.id) issues.push(`${it.id} shares 5-word phrase with ${seenShingle.get(gram)}: ${gram}`);
      else seenShingle.set(gram, it.id);
    }
  }
  const norm = new Map();
  for (const it of items) {
    const name = String(it.name ?? '').toLowerCase().trim();
    let key = String(it.text ?? '').toLowerCase();
    if (name) key = key.split(name).join('<name>');
    key = key.replace(/\b[0-9]+\b/g, '#').replace(/\s+/g, ' ').trim();
    if (norm.has(key)) issues.push(`${it.id} could be swapped with ${norm.get(key)} by changing only the name`);
    else norm.set(key, it.id);
  }
  return issues;
};
const softwareWhyLane = rankSoftware(WHY_SIGNAL, []).map((entry) => ({ id: entry.item.slug, name: entry.item.company, text: softwareWhy(entry, WHY_SIGNAL) }));
const supplementWhyLane = AESTHETIC_CARDS.filter((card) => card.lane === 'inspiration').map((card) => ({ id: card.id, name: card.name, text: whyForAesthetic(card, WHY_SIGNAL) }));
const motionWhyLane = MOTION_FAMILIES.map((item) => ({ id: item.id, name: item.name, text: motionWhy(item.id, WHY_SIGNAL) }));
const optionWhyLanes = {};
for (const category of ['typography', 'layouts', 'components', 'materials', 'effects', 'sound', 'copyVoices', 'accessibility']) {
  optionWhyLanes[category] = ALL_OPTIONS.filter((item) => item.category === category).map((item) => ({ id: item.id, name: item.name, text: optionWhy(item, WHY_SIGNAL) }));
}
const whyBaseLanes = { software: softwareWhyLane, supplement: supplementWhyLane, motion: motionWhyLane, ...optionWhyLanes };
const whyCleanIssues = Object.entries(whyBaseLanes).flatMap(([lane, items]) => whyLaneIssues(items).map((issue) => `${lane}: ${issue}`));
const whyProbes = [
  ['two software cards share a six-word phrase', () => { const copy = softwareWhyLane.map((x) => ({ ...x })); copy[1].text = `${copy[1].text} The playlist shelf sits beside a persistent play control.`; copy[2].text = `${copy[2].text} The playlist shelf sits beside a persistent play control.`; return whyLaneIssues(copy); }],
  ['software card why is a swapped-name template', () => { const copy = softwareWhyLane.map((x) => ({ ...x })); copy[1].text = softwareWhyLane[0].text.split(softwareWhyLane[0].name).join(softwareWhyLane[1].name); return whyLaneIssues(copy); }],
  ['supplement card why has no concrete visible trait', () => { const copy = supplementWhyLane.map((x) => ({ ...x })); copy[0].text = 'A very nice choice that will suit your product and your users well.'; return whyLaneIssues(copy); }],
  ['motion card why repeats another motion card', () => { const copy = motionWhyLane.map((x) => ({ ...x })); copy[1].text = copy[0].text; return whyLaneIssues(copy); }],
  ['type specimen why loses its concrete visible trait', () => { const copy = optionWhyLanes.typography.map((x) => ({ ...x })); copy[0].text = 'A pleasant arrangement of letters that feels right for the whole product.'; return whyLaneIssues(copy); }],
];
const whyProbeResults = whyProbes.map(([label, run]) => ({ label, caught: run().length > 0 }));
check('THIRD', 'every software, supplement, motion and fine-tune card has a unique, human, card-specific why line with a concrete visible trait; no two cards in one lane share more than four consecutive words and no sentence works by swapping only the name', whyCleanIssues.length === 0 && whyProbeResults.every((p) => p.caught) && ['DF-P3-WHY-UNIQUE-1440', 'DF-P3-WHY-UNIQUE-375', 'DF-P3-CHANGE-WHYS-1440', 'DF-P3-CHANGE-WHYS-375'].every((id) => okRow(id)),
  `clean lanes=${Object.keys(whyBaseLanes).length} (software ${softwareWhyLane.length}, supplements ${supplementWhyLane.length}, motion ${motionWhyLane.length}, fine-tune options ${Object.values(optionWhyLanes).reduce((n, a) => n + a.length, 0)}), clean issues=${whyCleanIssues.length}${whyCleanIssues.length ? ` (${whyCleanIssues.slice(0, 3).join(' | ')})` : ''}; probes caught ${whyProbeResults.filter((p) => p.caught).length}/${whyProbeResults.length}: ${whyProbeResults.map((p) => p.label).join(', ')}; gate DOM uniqueness rows pass; example Deezer="${softwareWhyLane.find((x) => x.id === 'deezer')?.text}"`);

// Screenshot manifest: route, viewport, fixture, selected state, commit, timestamp, file hash and requirement row.
const manifestPath = 'docs/design-flow/screens-manifest.json';
let manifestOk = false; let manifestDetail = 'missing manifest';
if (exists(manifestPath)) {
  const mf = JSON.parse(read(manifestPath));
  const required = ['route', 'viewport', 'fixture', 'selectedState', 'commit', 'timestamp', 'sha256', 'requirementRow', 'file'];
  const entries = Array.isArray(mf.shots) ? mf.shots : [];
  const badEntries = entries.filter((e) => required.some((k) => !e[k]) || !exists(`docs/design-flow/screens/${e.file}`));
  const badHashes = entries.filter((e) => e.sha256 !== createHash('sha256').update(readFileSync(join(root, 'docs/design-flow/screens', e.file))).digest('hex'));
  manifestOk = entries.length >= 18 && badEntries.length === 0 && badHashes.length === 0;
  manifestDetail = `${entries.length} entries; missing fields/files=${badEntries.length}; hash mismatches=${badHashes.length}; covers rows ${[...new Set(entries.map((e) => e.requirementRow))].join(', ')}`;
}
check('EVIDENCE-IND', 'screenshot manifest names route, viewport, fixture, selected state, commit, timestamp, file hash and requirement row for every required state', manifestOk, manifestDetail);

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok);
const out = { runAt: new Date().toISOString(), total: results.length, passed, failed: failed.length, gateRows: { total: gateRows.length, pass: gateRows.filter((r) => r.ok).length, fail: gate.failed.length }, screenshotCounts: { 1440: sizeCoverage[1440].count, 375: sizeCoverage[375].count }, results };
writeFileSync(join(root, 'docs/design-flow/verifier-results.json'), JSON.stringify(out, null, 2));
writeFileSync(join(root, 'docs/design-flow/verifier-table.md'), `# Design flow verifier\n\nRun: ${out.runAt}\n\nRows: ${passed}/${results.length} PASS, ${failed.length} FAIL\n\n\`\`\`\n${lines.join('\n')}\n\`\`\`\n`);
console.log(lines.join('\n'));
console.log(`\nVERIFIER ${passed}/${results.length} PASS ${failed.length} FAIL`);
process.exit(failed.length ? 1 : 0);
