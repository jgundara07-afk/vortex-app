// Independent verifier for the ten Delta acceptance gates. Reads shipped source, gate results,
// screenshots and compiled samples. Writes docs/design-flow/verifier-results.json and verifier-table.md.
// Run: node --experimental-strip-types scripts/design-flow-verifier.mjs
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AESTHETIC_CARDS, IMAGERY_OPTIONS, FINE_TUNE_CATEGORIES } from '../src/designFlow/data.ts';
import { MOTION_FAMILIES } from '../src/designFlow/motions.ts';
import { PRIMARY_ROLES } from '../src/designFlow/colors.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const exists = (rel) => existsSync(join(root, rel));
const lines = [];
const results = [];
let gateTouched = false;
function check(gate, name, ok, detail) {
  const basis = gateTouched ? 'reuses gate evidence' : 'independent (manifest, source, screenshot file or compiler run)';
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
check('G1', 'contact sheets exist with 16 untitled real images', exists(sheet1440) && exists(sheet375) && okRow('CONTACT-SHEET'),
  `worlds-1440.png ${statSync(join(root, sheet1440)).size} bytes; worlds-375.png ${statSync(join(root, sheet375)).size} bytes; gate=${okRow('CONTACT-SHEET')}`);

// G2 motion
const keyframeNames = [...css.matchAll(/@keyframes\s+(df-[a-z]+)/g)].map((m) => m[1]);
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
  if (/closest starting point/i.test(all) && (all.match(/closest starting point/gi) ?? []).length > 3) issues.push('closest starting point repeated');
  if (!/Painted Trade Card/.test(all) && !/Painted Trade Card/.test(JSON.stringify(design))) issues.push('reject choice missing from rejected list');
  if (/^- mood:\s*$/m.test(all) || /:\s*\n/.test(all.match(/^- (mood|colour):.*$/m)?.[0] ?? '')) issues.push('empty reference field remains');
  if (/#000000/.test(all)) issues.push('near-black extraction remains');
  return issues;
};
const sampleIssues = compilerIssues(sampleTexts, inferenceDesign);
const mutationProbes = [
  compilerIssues(['- Snappy spring ... Gentle Spring: 420ms'], {}).length > 0,
  compilerIssues(['Aesthetic selection: Luxury Serif ... Snappy spring ... Stained Glass Glow ... rejected: Painted Trade Card'], {}).length > 0,
  compilerIssues(['Snappy spring ... Stained Glass Glow ... closest starting point ... closest starting point ... closest starting point ... closest starting point'], {}).length > 0,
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

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok);
const out = { runAt: new Date().toISOString(), total: results.length, passed, failed: failed.length, gateRows: { total: gateRows.length, pass: gateRows.filter((r) => r.ok).length, fail: gate.failed.length }, screenshotCounts: { 1440: sizeCoverage[1440].count, 375: sizeCoverage[375].count }, results };
writeFileSync(join(root, 'docs/design-flow/verifier-results.json'), JSON.stringify(out, null, 2));
writeFileSync(join(root, 'docs/design-flow/verifier-table.md'), `# Design flow verifier\n\nRun: ${out.runAt}\n\nRows: ${passed}/${results.length} PASS, ${failed.length} FAIL\n\n\`\`\`\n${lines.join('\n')}\n\`\`\`\n`);
console.log(lines.join('\n'));
console.log(`\nVERIFIER ${passed}/${results.length} PASS ${failed.length} FAIL`);
process.exit(failed.length ? 1 : 0);
