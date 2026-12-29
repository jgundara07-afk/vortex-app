// Builds docs/design-flow/screens-manifest.json from the fresh screenshots in docs/design-flow/screens.
// Every entry names route, viewport, fixture, selected state, commit, timestamp, sha256 and requirement row.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs/design-flow/screens');
const IDEA = 'a private galaxy music library for calm evenings';
const commit = execSync('git rev-parse HEAD', { cwd: root }).toString().trim();
const rule = (file) => {
  if (/software-painting-custom/.test(file)) return 'Amendment row 3 software main plus painting supplement with custom palette';
  if (/p3-opening|look-open/.test(file)) return 'Third row 1 recommended set first view with preview and Use this set';
  if (/p3-change/.test(file)) return 'Third row Change one part';
  if (/p3-other-sets/.test(file)) return 'Third row See other sets';
  if (/p3-scratch|path-scratch/.test(file)) return 'Third row Start from scratch selectors';
  if (/p3-preview-end/.test(file)) return 'Third row Galaxy preview end result';
  if (/p2-opening|first-view/.test(file)) return 'Amendment row 1 opening: software main first, then supplements';
  if (/software-browse/.test(file)) return 'Amendment row 2 browse and search over recovered software';
  if (/worlds-rights/.test(file)) return 'Amendment row 1 card labels and rights tiers';
  if (/p2-scratch|path-scratch/.test(file)) return 'Amendment row 4 from scratch path, no preset required';
  if (/p2-colors|colors-five-phone|colors-five/.test(file)) return 'Row 3 phone five colours and preview';
  if (/colors-open|colors-picked/.test(file)) return 'Row 4 recommended five colours';
  if (/colors-|template/.test(file)) return 'Recommended template and five colour selector';
  if (/category|fine-tune|mix|imagery|material|custom/.test(file)) return 'Amendment row 5 category substance states';
  if (/motion/.test(file)) return 'Section 7 motion choices';
  if (/library/.test(file)) return 'Row 6 library Palettes tab cleanup';
  if (/mobile-preview/.test(file)) return 'Row 3 mobile preview';
  if (/plan|provider|folder|build/.test(file)) return 'Amendment row 7 plan, provider, folder and build reachable';
  if (/aesthetic-|lightbox/.test(file)) return 'Supplement picking, lightbox and reject';
  return 'Section 8 required state';
};
const state = (file) => {
  if (/p3-opening|look-open/.test(file)) return 'opening: one recommended set selected, Use this set visible, preview beside/under it';
  if (/p3-change/.test(file)) return 'Change one part open with visual choices';
  if (/p3-other-sets/.test(file)) return 'See other sets: alternative complete sets';
  if (/p3-scratch/.test(file)) return 'Start from scratch hub with every selector';
  if (/p3-preview-end/.test(file)) return 'Galaxy music library preview end result';
  if (/software-painting-custom/.test(file)) return 'software main, painting supplement, custom colours locked in preview';
  if (/software-browse/.test(file)) return 'browse all recovered software references, narrow labelled separately';
  if (/look-open|p2-opening/.test(file)) return 'opening: top ranked software main selected, supplements below';
  if (/scratch/.test(file)) return 'from-scratch active, no preset world or software main';
  if (/colors/.test(file)) return 'five colours open, preview visible';
  if (/motion/.test(file)) return 'motion selector open';
  if (/library/.test(file)) return 'library Palettes tab';
  if (/worlds-rights/.test(file)) return 'software main and supplement cards with rights labels';
  if (/aesthetic-lightbox/.test(file)) return 'supplement lightbox open';
  if (/plan/.test(file)) return 'plan, provider and folder screen';
  if (/build/.test(file)) return 'build screen';
  return 'recommended path, software main selected';
};
const shots = readdirSync(dir).filter((f) => /^design-flow-(1440|375)-.*\.png$/.test(f)).sort().map((file) => {
  const full = join(dir, file);
  const size = file.includes('-1440-') ? '1440x900' : '375x812';
  return {
    file,
    route: /library/.test(file) ? '/?screen=library&tab=palettes' : /plan|build/.test(file) ? '/?screen=plan or /?screen=build' : '/?screen=look',
    viewport: size,
    fixture: IDEA,
    selectedState: state(file),
    commit,
    timestamp: new Date(statSync(full).mtimeMs).toISOString(),
    sha256: createHash('sha256').update(readFileSync(full)).digest('hex'),
    requirementRow: rule(file),
  };
});
const rows = [...new Set(shots.map((s) => s.requirementRow))];
writeFileSync(join(root, 'docs/design-flow/screens-manifest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), commit, fixture: IDEA, total: shots.length, rows, shots }, null, 2));
console.log(`MANIFEST ${shots.length} shots; rows: ${rows.join(' | ')}; commit ${commit.slice(0, 7)}`);
