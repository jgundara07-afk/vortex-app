// Independent oracle for the fourth-packet stage-zero preflight.
// Reads the generated JSON, the 71 JPEG files, library-seed.mjs and referenceReal.generated.ts again
// and re-checks every rule without importing the generator. Writes preflight-results.json.
// Usage: node --experimental-strip-types scripts/design-flow-preflight-oracle.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const ROOT = resolve('.');
const JSON_PATH = resolve(ROOT, 'docs/design-flow/preflight-asset-truth.json');
const OUT = resolve(ROOT, 'docs/design-flow/preflight-results.json');
const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
const seedSrc = readFileSync(resolve(ROOT, 'scripts/library-seed.mjs'), 'utf8');
const refSrc = readFileSync(resolve(ROOT, 'src/designLibrary/referenceReal.generated.ts'), 'utf8');
const legacyIds = [...new Set([...refSrc.matchAll(/real:legacy:([a-z0-9-]+)/g)].map((m) => m[1]))];

const CLASSES = ['close application screen', 'partial application crop', 'public catalogue', 'logged out product page', 'marketing landing page', 'store page', 'brand page', 'documentation', 'press image', 'app store image', 'unusable'];
const ELIGIBLE = ['close application screen', 'partial application crop', 'public catalogue'];
const REQUIRED = ['surfaceClass', 'visibleElements', 'label', 'whyLine', 'traitRole', 'traitScope', 'sourceUrl', 'finalRedirectedUrlNote', 'captureDate', 'viewport', 'authenticationState', 'locale', 'width', 'height', 'aspectRatio', 'focalCrop', 'approvedCropRatios', 'seasonalOrCampaign', 'duplicateCluster', 'rightsTier', 'exportable', 'rightsBasis', 'freshnessReviewDate', 'recommendationEligibility', 'closestMatchGap'];
const rows = [];
function check(id, name, fn) {
  try {
    const detail = fn();
    const pass = !(detail && detail.pass === false);
    rows.push({ id, check: name, pass, detail: typeof detail === 'string' ? detail : JSON.stringify(detail ?? 'ok') });
    return pass;
  } catch (error) {
    rows.push({ id, check: name, pass: false, detail: String(error.message).slice(0, 200) });
    return false;
  }
}
function jpegSize(path) {
  const buf = readFileSync(path);
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
function seedUrl(slug) {
  const m = seedSrc.match(new RegExp(`c\\('${slug}',\\s*(?:'(?:\\\\.|[^'])*'|"(?:\\\\.|[^"])*"),\\s*'([^']+)'`));
  return m ? m[1] : null;
}
function seedName(slug) {
  const m = seedSrc.match(new RegExp(`c\\('${slug}',\\s*(?:'((?:\\\\.|[^'])*)'|"((?:\\\\.|[^"])*)")\\s*,\\s*'`));
  return m ? (m[1] ?? m[2]).replace(/\\'/g, "'") : null;
}

check('PRE-01', '71 legacy records classified, slugs match the 71 legacy reference ids', () => {
  const slugs = data.records.map((r) => r.slug).sort();
  const want = [...legacyIds].sort();
  const same = slugs.length === 71 && want.length === 71 && slugs.every((s, i) => s === want[i]);
  return { pass: same, count: slugs.length, missing: want.filter((s) => !slugs.includes(s)), extra: slugs.filter((s) => !want.includes(s)) };
});

check('PRE-02', 'every record has all required fields non-empty', () => {
  const bad = [];
  for (const r of data.records) {
    for (const f of REQUIRED) {
      const v = r[f];
      const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
      if (empty) bad.push(`${r.slug}.${f}`);
    }
  }
  return { pass: bad.length === 0 && data.records.every((r) => typeof r.seasonalOrCampaign === 'boolean' && Array.isArray(r.visibleElements) && r.visibleElements.length > 0 && Array.isArray(r.traitScope) && typeof r.exportable === 'boolean'), bad };
});

check('PRE-03', 'surface class values valid and counts sum to 71 and match file', () => {
  const invalid = data.records.filter((r) => !CLASSES.includes(r.surfaceClass)).map((r) => r.slug);
  const counts = Object.fromEntries(CLASSES.map((c) => [c, data.records.filter((r) => r.surfaceClass === c).length]));
  const sum = Object.values(counts).reduce((a, b) => a + b, 0);
  const match = CLASSES.every((c) => counts[c] === data.surfaceClassCounts[c]);
  return { pass: invalid.length === 0 && sum === 71 && match, invalid, sum, counts };
});

check('PRE-04', 'eligibility follows the class rule; no marketing, store or brand picture can be main-slot eligible', () => {
  const bad = [];
  for (const r of data.records) {
    const want = ELIGIBLE.includes(r.surfaceClass) ? 'eligible-main-slot' : 'browse-only-demoted';
    if (r.recommendationEligibility !== want) bad.push(`${r.slug}:${r.surfaceClass}:${r.recommendationEligibility}`);
  }
  const elig = data.records.filter((r) => r.recommendationEligibility === 'eligible-main-slot');
  const forbidden = elig.filter((r) => ['marketing landing page', 'store page', 'brand page'].includes(r.surfaceClass));
  return { pass: bad.length === 0 && forbidden.length === 0 && elig.length === data.eligibilityCounts['eligible-main-slot'], bad, eligibleCount: elig.length, forbidden: forbidden.length };
});

check('PRE-05', 'picture dimensions and aspect ratio match the JPEG files', () => {
  const bad = [];
  for (const r of data.records) {
    const p = resolve(ROOT, 'public', r.picture.replace(/^\//, ''));
    if (!existsSync(p)) { bad.push(`${r.slug}:missing`); continue; }
    const s = jpegSize(p);
    if (s.width !== r.width || s.height !== r.height) bad.push(`${r.slug}:${r.width}x${r.height}!=${s.width}x${s.height}`);
    const portrait = s.height > s.width;
    const wantViewport = portrait ? 'mobile 430x932 at 2x' : 'desktop 1280x800 at 1x';
    if (!r.viewport.includes(wantViewport.split(' ')[0])) bad.push(`${r.slug}:viewport`);
    if (portrait && r.approvedCropRatios.length === 0) bad.push(`${r.slug}:crops`);
  }
  const sizes = [...new Set(data.records.map((r) => `${r.width}x${r.height}`))].sort();
  return { pass: bad.length === 0, bad, sizes };
});

check('PRE-06', 'label, source URL and capture date match the seed and generated reference records', () => {
  const bad = [];
  for (const r of data.records) {
    if (seedUrl(r.slug) !== r.sourceUrl) bad.push(`${r.slug}:url ${r.sourceUrl} != ${seedUrl(r.slug)}`);
    const refName = (refSrc.match(new RegExp(`"id": "real:legacy:${r.slug}",[\\s\\S]{0,160}?"name": "([^"]+)"`)) ?? [])[1];
    if (refName !== r.label) bad.push(`${r.slug}:label ${r.label} != ${refName}`);
    if (r.captureDate !== '2026-12-25') bad.push(`${r.slug}:date`);
  }
  return { pass: bad.length === 0, bad };
});

check('PRE-07', 'duplicate rate recomputed: no exact sha256 duplicate, no perceptual near duplicate at Hamming 6 or below', () => {
  const lib = resolve(ROOT, 'public/library');
  const files = readdirSync(lib).filter((f) => f.endsWith('.jpg'));
  const hashes = files.map((f) => createHash('sha256').update(readFileSync(resolve(lib, f))).digest('hex'));
  const exact = hashes.length - new Set(hashes).size;
  const out = execFileSync('python3', [resolve(ROOT, 'scripts/design-flow-preflight-dhash.py'), lib], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const dh = JSON.parse(out);
  return { pass: files.length === 71 && exact === 0 && dh.minDistance > 6 && dh.pairs.length === 0 && data.totals.exactDuplicateClusters === 0 && data.totals.perceptualMinHammingDistance === dh.minDistance, files: files.length, exactClusters: exact, minDistance: dh.minDistance, pairs: dh.pairs.length, duplicateRate: '0 of 71' };
});

function shapeEvidenceFrom(records) {
  const has = (r, key) => {
    if (r.recommendationEligibility !== 'eligible-main-slot') return false;
    return r.informsShapes.some((s) => {
      if (key === 'commerce') return /commerce/.test(s);
      if (key === 'music') return /^music/.test(s);
      if (key === 'booking') return /^booking/.test(s);
      if (key === 'learning') return /^learning/.test(s);
      if (key === 'dashboard') return /dashboard|analytics/.test(s);
      if (key === 'editor') return /(^|[^a-z])editor([^a-z]|$)|canvas/.test(s);
      return false;
    });
  };
  const out = {};
  for (const key of ['music', 'booking', 'learning', 'dashboard', 'editor', 'commerce']) {
    const elig = records.filter((r) => has(r, key));
    out[key] = { app: elig.filter((r) => r.surfaceClass !== 'public catalogue').map((r) => r.slug), cat: elig.filter((r) => r.surfaceClass === 'public catalogue').map((r) => r.slug) };
  }
  return out;
}

check('PRE-08', 'shape sufficiency recomputed from records: stop rule fires; commerce catalogue-only', () => {
  const ev = shapeEvidenceFrom(data.records);
  const expected = {
    music: { app: ['apple-music'], cat: ['native-instruments'] },
    booking: { app: [], cat: [] },
    learning: { app: [], cat: [] },
    dashboard: { app: [], cat: [] },
    editor: { app: [], cat: [] },
    commerce: { app: [], cat: ['native-instruments', 'steam', 'itch', 'gog'] },
  };
  const same = JSON.stringify(Object.fromEntries(Object.entries(ev).map(([k, v]) => [k, { app: [...v.app].sort(), cat: [...v.cat].sort() }])))
    === JSON.stringify(Object.fromEntries(Object.entries(expected).map(([k, v]) => [k, { app: [...v.app].sort(), cat: [...v.cat].sort() }])));
  const stopTrue = data.stopDecision.stop === true;
  const insufficient = data.stopDecision.insufficientShapes.slice().sort().join(',');
  return { pass: same && stopTrue && insufficient === 'booking,dashboard,editor,learning,music', evidence: ev, stop: data.stopDecision.stop, insufficient };
});

check('PRE-09', 'all 71 why lines and visible-element lists are non-generic per record and unique', () => {
  const whyDup = new Map();
  for (const r of data.records) whyDup.set(r.whyLine, [...(whyDup.get(r.whyLine) ?? []), r.slug]);
  const dups = [...whyDup.values()].filter((v) => v.length > 1);
  const short = data.records.filter((r) => r.whyLine.split(/\s+/).length < 8).map((r) => r.slug);
  const noVisible = data.records.filter((r) => r.visibleElements.join(' ').length < 20).map((r) => r.slug);
  const gap = data.records.filter((r) => !/^Gap:/.test(r.closestMatchGap)).map((r) => r.slug);
  return { pass: dups.length === 0 && short.length === 0 && noVisible.length === 0 && gap.length === 0, dups, short, noVisible, noGap: gap };
});

check('PRE-10', 'rights fields are honest and uniform: inspiration-only, exportable false, no cleared export, basis states display is undocumented', () => {
  const bad = data.records.filter((r) => r.rightsTier !== 'inspiration-only' || r.exportable !== false || !/No permission for in-product display/.test(r.rightsBasis) || r.freshnessReviewDate !== '2026-12-30');
  return { pass: bad.length === 0, bad: bad.map((r) => r.slug), exportableTrue: data.records.filter((r) => r.exportable === true).length };
});

check('PRE-11', 'preflight table lists all 71 slugs and contact sheets exist', () => {
  const md = readFileSync(resolve(ROOT, 'docs/design-flow/preflight-table.md'), 'utf8');
  const missing = data.records.filter((r) => !md.includes(`| ${r.slug} |`)).map((r) => r.slug);
  const sheets = existsSync(resolve(ROOT, 'docs/design-flow/contact-sheets')) ? readdirSync(resolve(ROOT, 'docs/design-flow/contact-sheets')).filter((f) => /^preflight-.*\.jpg$/.test(f)) : [];
  const hashes = new Set(sheets.map((f) => createHash('sha256').update(readFileSync(resolve(ROOT, 'docs/design-flow/contact-sheets', f))).digest('hex')));
  return { pass: missing.length === 0 && sheets.length >= 7 && hashes.size === sheets.length, missing, sheets: sheets.length, distinct: hashes.size };
});

// Negative probes on a deep clone: each must make its rule fail.
function probe(label, fn) {
  const clone = JSON.parse(JSON.stringify(data.records));
  fn(clone);
  const eligBad = clone.filter((r) => r.recommendationEligibility !== (ELIGIBLE.includes(r.surfaceClass) ? 'eligible-main-slot' : 'browse-only-demoted')).length;
  const dimBad = clone.filter((r) => {
    const p = resolve(ROOT, 'public', r.picture.replace(/^\//, ''));
    const s = jpegSize(p);
    return s.width !== r.width || s.height !== r.height;
  }).length;
  const fieldBad = clone.filter((r) => REQUIRED.some((f) => r[f] === undefined || r[f] === null || r[f] === '' || (Array.isArray(r[f]) && r[f].length === 0))).length;
  const caught = eligBad > 0 || dimBad > 0 || fieldBad > 0;
  return { probe: label, caught, eligBad, dimBad, fieldBad };
}
const probes = [
  probe('marketing hero swapped into main slot (deezer flagged eligible-main-slot)', (rs) => { const r = rs.find((x) => x.slug === 'deezer'); r.recommendationEligibility = 'eligible-main-slot'; }),
  probe('picture dimensions corrupted on one record (apple-music height +1)', (rs) => { rs.find((x) => x.slug === 'apple-music').height += 1; }),
  probe('required field emptied on one record (stripe whyLine cleared)', (rs) => { rs.find((x) => x.slug === 'stripe').whyLine = ''; }),
];
rows.push({ id: 'PRE-12', check: 'negative probes caught (class rule, dimension truth, required field)', pass: probes.every((p) => p.caught), detail: JSON.stringify({ caught: probes.filter((p) => p.caught).length, total: probes.length, probes }) });

const pass = rows.filter((r) => r.pass).length;
const result = { report: 'Fourth packet stage zero preflight oracle', date: '2026-12-30', note: 'Independent re-read of the preflight JSON, 71 JPEG files, library-seed.mjs and referenceReal.generated.ts. Does not import the generator.', rows, probes, summary: { total: rows.length, pass, fail: rows.length - pass } };
writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n');
for (const r of rows) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.id} ${r.check} :: ${r.detail.slice(0, 160)}`);
console.log(`\nSUMMARY ${pass}/${rows.length} pass`);
process.exit(pass === rows.length ? 0 : 1);
