// Independent Slice 3 oracle: re-reads disk artifacts, PNG bytes, stylesheet probes and compiled outputs.
// Run: node --experimental-strip-types scripts/design-library-slice3-oracle.mjs
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { inflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditLegacyReferences,
  buildReferenceRecords,
  composeReferenceRoles,
  handleUserReference,
  referenceRightsLedger,
} from '../src/designLibrary/slice3References.ts';
import { writeReferencePack } from '../src/designLibrary/referencePackWriter.ts';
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
function jpegInfo(file) {
  const buf = readFileSync(file);
  if (buf.subarray(0, 2).toString('hex') !== 'ffd8') return null;
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { sha: sha256(buf), height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7), bytes: buf.length };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
function pngInfo(file) {
  const buf = readFileSync(file);
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  return { sha: sha256(buf), width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

// 1. 76 image-backed records (12 exportable Met CC0 + 64 inspiration-only) + real images / hashes / distribution.
const records = buildReferenceRecords();
const ledger = referenceRightsLedger();
const dist = ledger.byDistribution;
check('76 image-backed records = 12 exportable + 64 inspiration-only', records.length === 76 && ledger.total === 76 && ledger.exportableTotal === 12 && ledger.inspirationOnlyTotal === 64, `${records.length} records; exportable ${ledger.exportableTotal} / inspiration-only ${ledger.inspirationOnlyTotal}`);
check('distribution 64 software / 0 games / 4 editorial-print / 8 other sums to 76', dist.software === 64 && dist.games === 0 && dist['editorial-print'] === 4 && dist['other-non-software'] === 8 && dist.software + dist.games + dist['editorial-print'] + dist['other-non-software'] === 76, JSON.stringify(dist));
check('separate denominators sum to 76 and are never merged', ledger.exportableTotal + ledger.inspirationOnlyTotal === 76 && ledger.byRightsClass['public-domain'] === 12 && ledger.byRightsClass['commercial-screenshot'] === 64, `exportable ${ledger.exportableTotal} / inspiration-only ${ledger.inspirationOnlyTotal}`);
check('all 76 full preview JPEGs exist with matching sha256 and at least 1200px long edge', records.every((record) => {
  const file = join(root, 'public', record.preview);
  if (!existsSync(file)) return false;
  const info = jpegInfo(file);
  return info && info.sha === record.imageHash && Math.max(info.width, info.height) >= 1200;
}), `${new Set(records.map((r) => r.imageHash)).size} unique hashes`);
check('all 76 thumbnails exist as JPEGs: 12 at 480px wide and 64 sharing the preview file', records.every((record) => {
  const file = join(root, 'public', record.thumb);
  if (!existsSync(file)) return false;
  const thumb = jpegInfo(file);
  if (!thumb) return false;
  return thumb.width === 480 || record.thumb === record.preview;
}) && records.filter((record) => jpegInfo(join(root, 'public', record.thumb))?.width === 480).length === 12 && records.filter((record) => record.thumb === record.preview).length === 64, `${records.filter((record) => jpegInfo(join(root, 'public', record.thumb))?.width === 480).length} at 480px wide, ${records.filter((record) => record.thumb === record.preview).length} sharing preview`);
check('every record carries source, date, rights class, exportability, licence, trait, tokens, do/do-not, roles', records.every((r) => r.sourceName.length > 2 && /^\d{4}-\d{2}-\d{2}$/.test(r.acquisitionDate) && r.rightsClass.length > 2 && typeof r.exportable === 'boolean' && r.licence.length > 2 && r.traitToTake.length > 10 && r.tokens.length >= 4 && r.doAdapt.length > 0 && r.doNot.length > 0 && r.roles.length > 0 && r.previewOption.archetype.length > 2 && r.imageHash.length === 64));
check('unknown/commercial rights never exportable', records.every((r) => !['unknown', 'commercial-screenshot'].includes(r.rightsClass) || r.exportable === false));
const requiredRoles = ['base', 'accent', 'colour-only', 'layout-only', 'type-only'];
check('roles cover base, accent, colour-only, layout-only, type-only', requiredRoles.every((role) => records.some((r) => r.roles.includes(role))));

// 2. Manifest truth.
const manifest = buildCountManifest();
const refs = manifest.categories.find((category) => category.id === 'references');
check('manifest references 76/200 quality-gated image-backed of 112 raw (12 exportable + 64 inspiration-only)', refs && refs.current === 112 && refs.qualityGated === 76 && refs.currentBreakdown.imageBacked === 76 && refs.currentBreakdown.exportable === 12 && refs.currentBreakdown.inspirationOnly === 64 && refs.currentBreakdown.textFixtures === 36 && refs.currentBreakdown.proceduralNotCounted === 200, `current ${refs?.current}, qualityGated ${refs?.qualityGated}, breakdown ${JSON.stringify(refs?.currentBreakdown)}`);
check('manifest pilot total stays 679 and honest summary is 604 current / 555 quality-gated of 679 (shortfall stated)', manifest.summary.pilotTotal === 679 && manifest.summary.currentTotal === 604 && manifest.summary.qualityGatedTotal === 555 && manifest.summary.qualityGatedTotal === manifest.categories.reduce((sum, category) => sum + category.qualityGated, 0), JSON.stringify(manifest.summary));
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
check('Gate 2 weight label matches R2-04: none until set, then weights pass to Gate 2 INFERENCE.json', !panelSource.includes('not passed to Gate 2') && !appSource.includes('not passed to Gate 2') && (appSource.includes('none (More/Less weights pass to Gate 2 when set)') || readFileSync(join(root, 'src/compiler/directions.ts'), 'utf8').includes('More/Less weights are passed to Gate 2 INFERENCE.json when set')));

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
  evidenceOk = evidence.desktop?.scrollWidth <= evidence.desktop?.innerWidth && evidence.mobile?.scrollWidth <= evidence.mobile?.innerWidth && evidence.desktop?.pageErrors?.length === 0 && evidence.mobile?.pageErrors?.length === 0 && evidence.desktop?.imagesLoaded === 12 && evidence.mobile?.imagesLoaded === 12 && evidence.desktop?.ledger === '200/200 exportable 200/200 inspiration-only 0/200' && evidence.desktop?.baseChips === 1 && evidence.mobile?.baseChips === 1 && evidence.roleReplacementProbe?.baseChipsAfterSecondAssign === 1 && /live browser probe/i.test(evidence.measuredBy || '');
  evidenceDetail = JSON.stringify({ desktop: evidence.desktop, mobile: evidence.mobile });
}
check('browser evidence: no horizontal overflow, no page errors, all 12 thumbnails loaded', evidenceOk, evidenceDetail);


// 6b. Visual distinctness, user upload export, single-base consistency and architecture composition.
function pngRaw(file) {
  const buf = readFileSync(file);
  let at = 8; const chunks = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at); const type = buf.subarray(at + 4, at + 8).toString('ascii');
    if (type === 'IDAT') chunks.push(buf.subarray(at + 8, at + 8 + len));
    at += 12 + len;
  }
  return inflateSync(Buffer.concat(chunks));
}
const rawA = pngRaw(join(root, 'public/references/software-music-player-paper-calm.png'));
const rawB = pngRaw(join(root, 'public/references/software-booking-flow-paper-calm.png'));
let differingBytes = 0;
for (let i = 0; i < Math.min(rawA.length, rawB.length); i += 1) if (rawA[i] !== rawB[i]) differingBytes += 1;
check('same-system previews differ beyond a tiny barcode marker (motif-level pixel difference)', differingBytes > 2000, `${differingBytes} decoded raw bytes differ between two paper-calm previews`);
const upload = handleUserReference({ mode: 'upload', fileName: 'my-shot.png', value: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==' });
const uploadRecord = upload.record;
const uploadPack = uploadRecord ? buildReferencePack({ title: 'User upload', selections: [{ id: uploadRecord.id, role: 'base' }], records: [uploadRecord] }) : null;
const uploadBase = uploadPack?.files.find((f) => f.path === '.vortex/references/base.png');
const uploadBytes = uploadRecord ? pngRawDataUrl(uploadRecord.preview) : null;
function pngRawDataUrl(dataUrl) { const binary = atob(dataUrl.slice(dataUrl.indexOf(',') + 1)); return Uint8Array.from(binary, (c) => c.charCodeAt(0)); }
check('user upload record has real sha256 and pack base.png uses dataUrl bytes (no publicdata path)', Boolean(uploadRecord && /^data:image\/png/.test(uploadRecord.preview) && uploadRecord.imageHash === sha256(uploadBytes) && uploadBase?.dataUrl === uploadRecord.preview && uploadBase?.sourcePath === undefined && uploadBase?.sha256 === uploadRecord.imageHash && (uploadBase?.bytes ?? 0) > 0), uploadRecord ? `hash ${uploadRecord.imageHash.slice(0, 12)}, bytes ${uploadBase?.bytes}` : 'upload rejected');
let uploadWriteOk = false; let uploadWriteDetail = '';
if (uploadRecord) {
  const temp = mkdtempSync(join(tmpdir(), 'vortex-ref-upload-'));
  try {
    const written = writeReferencePack(temp, { title: 'User upload', selections: [{ id: uploadRecord.id, role: 'base' }], records: [uploadRecord] }, root);
    const writtenBase = written.files.find((f) => f.path === '.vortex/references/base.png');
    uploadWriteOk = Boolean(writtenBase && existsSync(join(temp, '.vortex/references/base.png')) && writtenBase.sha256 === uploadRecord.imageHash);
    uploadWriteDetail = writtenBase ? `${writtenBase.bytes} bytes written and hashed` : 'base.png missing from writer output';
  } finally { rmSync(temp, { recursive: true, force: true }); }
}
check('user upload pack writer writes base.png with matching sha256', uploadWriteOk, uploadWriteDetail);
const firstBase = records.find((r) => r.roles.includes('base'));
const secondBase = records.find((r) => r.id !== firstBase.id && r.roles.includes('base'));
const twoBases = composeReferenceRoles([{ id: firstBase.id, role: 'base' }, { id: secondBase.id, role: 'base' }], records);
const twoBasePack = buildReferencePack({ title: 'Two bases', selections: [{ id: firstBase.id, role: 'base' }, { id: secondBase.id, role: 'base' }], records });
check('duplicate base input resolves to the same first base in composition and pack', twoBases.base?.id === firstBase.id && twoBases.weights[secondBase.id] > 0 && twoBasePack.referencesMd.includes(firstBase.name) && twoBasePack.files.find((f) => f.path.endsWith('/base.png'))?.sha256 === firstBase.imageHash, `compose ${twoBases.base?.id}, pack base hash ${twoBasePack.files.find((f) => f.path.endsWith('/base.png'))?.sha256?.slice(0, 12)}`);
check('ARCHITECTURE section 16 carries reference role composition inputs', out.architectureMd.includes('Reference role composition (section 16 composition inputs)') && out.architectureMd.includes(accent.name));
const described = handleUserReference({ mode: 'described', value: 'warm paper, red stamp, dense columns' });
const describedCompile = described.record ? compileFlow({ idea: answers.idea, answers, referenceSelections: [{ id: described.record.id, role: 'base' }], customReferences: [described.record] }).graph : null;
check('described custom reference flows into compiled reference composition', Boolean(describedCompile?.design.referenceSelections?.length === 1 && describedCompile.design.referenceComposition?.fields.colour.some((line) => line.includes('Describe') || line.includes('Described') || line.includes('warm paper'))), described.record?.id ?? 'not added');

const passed = checks.filter((check) => check.pass).length;
const failed = checks.length - passed;
const summary = { oracle: 'design-library-slice3', passed, total: checks.length, failed, checks };
writeFileSync(join(root, 'docs/design-library/slice3-oracle.json'), `${JSON.stringify(summary, null, 2)}\n`);
writeFileSync(join(root, 'docs/design-library/slice3-oracle.txt'), `${checks.map((c) => `${c.pass ? 'PASS' : 'FAIL'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`).join('\n')}\nSLICE3 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}\n`);
console.log(`SLICE3 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
process.exit(failed === 0 ? 0 : 1);
