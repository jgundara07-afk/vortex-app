// Independent Slice 3 oracle: re-reads disk artifacts, PNG bytes, stylesheet probes and compiled outputs.
// Run: node --experimental-strip-types scripts/design-library-slice3-oracle.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditLegacyReferences,
  buildReferenceRecords,
  referenceRightsLedger,
} from '../src/designLibrary/slice3References.ts';
import { cssTraitContractFailures } from '../src/designLibrary/aestheticCssContract.ts';
import { buildReferencePack } from '../src/designLibrary/referencePack.ts';
import { buildCountManifest, compileFlow } from '../src/compiler/index.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
function check(name, pass, detail = '') {
  checks.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}
function sha256(buf) { return createHash('sha256').update(buf).digest('hex'); }
function pngInfo(file) {
  const buf = readFileSync(file);
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  return { sha: sha256(buf), width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

// 1. 200 image-backed records + real PNGs / hashes / distribution.
const records = buildReferenceRecords();
const ledger = referenceRightsLedger();
const dist = ledger.byDistribution;
check('200 image-backed records', records.length === 200 && ledger.total === 200, `${records.length} records`);
check('distribution limits 80/30/30/60', dist.software === 80 && dist.games === 30 && dist['editorial-print'] === 30 && dist['other-non-software'] === 60, JSON.stringify(dist));
check('separate denominators sum to 200', ledger.exportableTotal + ledger.inspirationOnlyTotal === 200, `exportable ${ledger.exportableTotal} / inspiration-only ${ledger.inspirationOnlyTotal}`);
check('all 200 preview PNG files exist with matching sha256 and 360x240 size', records.every((record) => {
  const file = join(root, 'public', record.preview);
  if (!existsSync(file)) return false;
  const info = pngInfo(file);
  return info && info.sha === record.imageHash && info.width === 360 && info.height === 240;
}), `${new Set(records.map((r) => r.imageHash)).size} unique hashes`);
check('all 200 thumbnails exist as 180x120 PNGs', records.every((record) => {
  const file = join(root, 'public', record.thumb);
  if (!existsSync(file)) return false;
  const info = pngInfo(file);
  return info && info.width === 180 && info.height === 120;
}));
check('every record carries source, date, rights class, exportability, licence, trait, tokens, do/do-not, roles', records.every((r) => r.sourceName.length > 2 && /^\d{4}-\d{2}-\d{2}$/.test(r.acquisitionDate) && r.rightsClass.length > 2 && typeof r.exportable === 'boolean' && r.licence.length > 2 && r.traitToTake.length > 10 && r.tokens.length >= 4 && r.doAdapt.length > 0 && r.doNot.length > 0 && r.roles.length > 0 && r.previewOption.archetype.length > 2 && r.imageHash.length === 64));
check('unknown/commercial rights never exportable', records.every((r) => !['unknown', 'commercial-screenshot'].includes(r.rightsClass) || r.exportable === false));
const requiredRoles = ['base', 'accent', 'colour-only', 'layout-only', 'type-only'];
check('roles cover base, accent, colour-only, layout-only, type-only', requiredRoles.every((role) => records.some((r) => r.roles.includes(role))));

// 2. Manifest truth.
const manifest = buildCountManifest();
const refs = manifest.categories.find((category) => category.id === 'references');
check('manifest references 200/200 quality-gated and image-backed', refs && refs.qualityGated === 200 && refs.currentBreakdown.imageBacked === 200 && refs.currentBreakdown.exportable + refs.currentBreakdown.inspirationOnly === 200, `current ${refs?.current}, qualityGated ${refs?.qualityGated}, breakdown ${JSON.stringify(refs?.currentBreakdown)}`);
check('manifest pilot total stays 679 and summary totals 538 current / 489 quality-gated', manifest.summary.pilotTotal === 679 && manifest.summary.currentTotal === 538 && manifest.summary.qualityGatedTotal === 489, JSON.stringify(manifest.summary));
const onDiskManifest = JSON.parse(readFileSync(join(root, 'docs/design-library/count-manifest.json'), 'utf8'));
check('checked-in count-manifest equals generated manifest', JSON.stringify(onDiskManifest) === JSON.stringify(manifest));

// 3. Legacy 87 audit.
const legacy = auditLegacyReferences();
check('legacy audit 87 = 71 library + 16 taste, 0 passed / 87 failed', legacy.attempted === 87 && legacy.passed === 0 && legacy.failed === 87 && legacy.entries.filter((e) => e.source === 'library').length === 71 && legacy.entries.filter((e) => e.source === 'taste-card').length === 16, `passed ${legacy.passed} / failed ${legacy.failed}`);
check('every failed legacy entry names a blocker', legacy.entries.every((e) => e.pass || e.blockers.length > 0));

// 4. CSS contract + deletion probes.
const css = readFileSync(join(root, 'src/v2/slice2.css'), 'utf8');
check('shipped CSS passes trait contract', cssTraitContractFailures(css).length === 0, `${cssTraitContractFailures(css).join(' | ') || 'no failures'}`);
const probes = [
  ['editorial columns grid', css.replace(/\.dl-ae-columns\s*\{[^}]*\}/, '.dl-ae-columns { display: block; }'), /editorial/i],
  ['pixel 8px background-size', css.replace(/(\.dl-ae--pixel\s*\{[^}]*?)background-size:\s*8px 8px;?/, '$1'), /pixel/i],
  ['brutalist zero radius', css.replace(/(\.dl-ae--brutalist\s*\{[^}]*?)border-radius:\s*0;?/, '$1'), /brutalist/i],
];
for (const [name, mutated, expected] of probes) {
  const failures = cssTraitContractFailures(mutated);
  check(`rule-deletion probe fails: ${name}`, failures.length > 0 && expected.test(failures.join(' | ')), failures.join(' | '));
}

// 5. Ranker copy and Gate 2 label.
const panelSource = readFileSync(join(root, 'src/v2/DesignLibraryPanel.tsx'), 'utf8');
const appSource = readFileSync(join(root, 'src/v2/Slice2App.tsx'), 'utf8');
check('ranker duplicate summary paragraph removed', !panelSource.includes('data-rank-summary'));
check('Gate 2 weight label reads none and does not imply weights considered', panelSource.includes('not passed to Gate 2') && appSource.includes('none (library ranker weights are local and not passed to Gate 2)'));

// 6. Reference pack export on disk and inspiration-only exclusion.
const packInput = {
  title: 'Chair & Comb',
  selections: [{ id: records.find((r) => r.roles.includes('base') && r.exportable).id, role: 'base' }, { id: records.find((r) => r.roles.includes('accent') && r.exportable).id, role: 'accent' }],
  palette: { ground: '#F4EFE6', surface: '#FFFDF8', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' },
  typography: { display: 'Georgia', body: 'system-ui', label: 'IBM Plex Mono' },
  material: 'Warm paper',
};
const pack = buildReferencePack(packInput);
const baseFile = pack.files.find((f) => f.path === '.vortex/references/base.png');
const baseRecord = records.find((r) => r.id === packInput.selections[0].id);
check('pack contains 7 required files and base hash equals record imageHash', pack.requiredFiles.every((path) => pack.files.some((f) => f.path === path)) && baseFile?.sha256 === baseRecord.imageHash);
const degraded = buildReferencePack({ ...packInput, visionAvailable: false });
check('no-vision pack carries degraded token-only label and vision unavailable rule', degraded.degradedLabel.toLowerCase().includes('degraded') && degraded.degradedLabel.toLowerCase().includes('token-only') && pack.visionInstruction.includes('view every image') && pack.visionInstruction.includes('vision unavailable'));
const inspirationOnly = { ...baseRecord, exportable: false, rightsClass: 'commercial-screenshot', rights: { ...baseRecord.rights, status: 'unknown', exportable: false }, previewOption: { ...baseRecord.previewOption } };
const restrictedPack = buildReferencePack({ title: 'Restricted', selections: [{ id: inspirationOnly.id, role: 'base' }], records: [inspirationOnly] });
check('inspiration-only image does not leak into pack files but trait instructions stay', !restrictedPack.files.some((f) => f.path.endsWith('/base.png')) && !restrictedPack.files.some((f) => f.path.endsWith('/accent.png')) && restrictedPack.referencesMd.includes('Inspiration-only base'));
const onDiskPackManifestPath = join(root, '.vortex/references.json');
let onDiskPackOk = false;
let onDiskDetail = 'missing .vortex/references.json';
if (existsSync(onDiskPackManifestPath)) {
  const onDisk = JSON.parse(readFileSync(onDiskPackManifestPath, 'utf8'));
  const rows = onDisk.files || [];
  onDiskPackOk = rows.length >= 5 && rows.every((row) => {
    const file = join(root, row.path);
    return existsSync(file) && sha256(readFileSync(file)) === row.sha256;
  }) && existsSync(join(root, '.vortex/REFERENCES.md'));
  onDiskDetail = `${rows.length} manifest files verified against disk sha256`;
}
check('exported .vortex pack files match manifest hashes and REFERENCES.md exists', onDiskPackOk, onDiskDetail);

// 7. Compiler integration and no aestheticId requirement.
const answers = { idea: 'a calm booking app for a barber shop with open times', build: 'a calm booking app for a barber shop with open times', who: 'People booking beard trims at one barber shop', features: 'Pick a service, see open times and book a slot.', look: 'calm, warm paper, no neon', success: 'A booking takes under a minute.', antiVision: 'No neon, no clutter.', skill: 'Beginner', time: 'one day', name: 'Chair & Comb', anythingElseSpecific: 'Nothing else.' };
const base = records.find((r) => r.roles.includes('base'));
const accent = records.find((r) => r.id !== base.id && r.roles.includes('accent'));
const reject = records.find((r) => ![base.id, accent.id].includes(r.id) && r.roles.includes('base'));
const { graph } = compileFlow({ idea: answers.idea, answers, referenceSelections: [{ id: base.id, role: 'base' }, { id: accent.id, role: 'accent' }, { id: reject.id, role: 'reject' }] });
const out = graph.outputs;
const inference = JSON.parse(out.inferenceJson);
check('compiled graph carries 3 reference selections and composition colour field', graph.design.referenceSelections?.length === 3 && graph.design.referenceComposition?.fields.colour.some((line) => line.includes(accent.name)));
check('compiled REFERENCES.md has base trait/do-not/vision rule and excludes rejected name', out.referencesMd.includes(base.name) && out.referencesMd.includes(base.traitToTake) && out.referencesMd.includes('Do not') && out.referencesMd.includes('vision unavailable') && !out.referencesMd.includes(reject.name));
check('compiled prompt carries reference vision rule and no-vision stop', out.promptMd.includes('view every image') && out.promptMd.includes('vision unavailable'));
check('INFERENCE.json carries reference ids, role pairs and composition', out.inferenceJson.includes(base.id) && out.inferenceJson.includes(accent.id) && out.inferenceJson.includes('"role":"accent"') && inference.referenceComposition?.fields?.colour?.length > 0);
check('no output requires an aestheticId', ![out.designMd, out.architectureMd, out.promptMd, out.inferenceJson, out.referencesMd].some((text) => /requires? (an? )?aestheticId/i.test(text)));

// 8. Screenshots: exact viewport sizes, full-page captures, unique hashes, no-overflow evidence.
const shotDir = join(root, 'docs/design-library/screenshots');
const shots = ['slice3-references-1440.png', 'slice3-references-375.png', 'slice3-references-1440-full.png', 'slice3-references-375-full.png'];
const infos = shots.map((name) => ({ name, info: existsSync(join(shotDir, name)) ? pngInfo(join(shotDir, name)) : null }));
check('screenshots 1440x900 first then 375x812 exist', infos[0].info?.width === 1440 && infos[0].info?.height === 900 && infos[1].info?.width === 375 && infos[1].info?.height === 812, infos.map((x) => `${x.name} ${x.info ? `${x.info.width}x${x.info.height}` : 'missing'}`).join(', '));
check('full-page screenshots match content width (1425 desktop / 360 mobile scrollWidth) and are taller than viewport', infos[2].info?.width === 1425 && infos[2].info?.height > 900 && infos[3].info?.width === 360 && infos[3].info?.height > 812, infos.slice(2).map((x) => `${x.name} ${x.info ? `${x.info.width}x${x.info.height}` : 'missing'}`).join(', '));
check('all four screenshot hashes are unique', new Set(infos.map((x) => x.info?.sha)).size === 4, infos.map((x) => x.info?.sha?.slice(0, 12)).join(', '));
const evidencePath = join(root, 'docs/design-library/slice3-evidence.json');
let evidenceOk = false;
let evidenceDetail = 'missing';
if (existsSync(evidencePath)) {
  const evidence = JSON.parse(readFileSync(evidencePath, 'utf8'));
  evidenceOk = evidence.desktop?.scrollWidth <= evidence.desktop?.innerWidth && evidence.mobile?.scrollWidth <= evidence.mobile?.innerWidth && evidence.desktop?.pageErrors?.length === 0 && evidence.mobile?.pageErrors?.length === 0 && evidence.desktop?.imagesLoaded === 12 && evidence.mobile?.imagesLoaded === 12 && evidence.desktop?.ledger === '200/200 exportable 200/200 inspiration-only 0/200';
  evidenceDetail = JSON.stringify({ desktop: evidence.desktop, mobile: evidence.mobile });
}
check('browser evidence: no horizontal overflow, no page errors, all 12 thumbnails loaded', evidenceOk, evidenceDetail);

const passed = checks.filter((check) => check.pass).length;
const failed = checks.length - passed;
const summary = { oracle: 'design-library-slice3', passed, total: checks.length, failed, checks };
writeFileSync(join(root, 'docs/design-library/slice3-oracle.json'), `${JSON.stringify(summary, null, 2)}\n`);
writeFileSync(join(root, 'docs/design-library/slice3-oracle.txt'), `${checks.map((c) => `${c.pass ? 'PASS' : 'FAIL'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`).join('\n')}\nSLICE3 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}\n`);
console.log(`SLICE3 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
process.exit(failed === 0 ? 0 : 1);
