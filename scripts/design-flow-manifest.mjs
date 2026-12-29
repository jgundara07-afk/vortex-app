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
  if (/first-view|opening|look-open/.test(file)) return 'Row 1 and 2 opening six cards';
  if (/p2-scratch|path-scratch/.test(file)) return 'Section 4 from scratch path';
  if (/p2-colors|colors-five-phone|colors-five/.test(file)) return 'Row 3 phone five colours and preview';
  if (/colors-open|colors-picked|colors-five/.test(file)) return 'Row 4 recommended five colours';
  if (/colors-|template/.test(file)) return 'Recommended template and five colour selector';
  if (/category|fine-tune|mix|imagery|material|custom/.test(file)) return 'Row 4 category visuals and customization';
  if (/motion/.test(file)) return 'Section 7 motion choices';
  if (/library/.test(file)) return 'Row 5 library Palettes tab cleanup';
  if (/mobile-preview/.test(file)) return 'Row 3 mobile preview';
  if (/plan|provider|folder|build/.test(file)) return 'Section 8 plan, provider, folder and build reachable';
  if (/worlds-rights|aesthetic-|look-worlds/.test(file)) return 'Row 2 labels that match pictures';
  return 'Section 8 required state';
};
const state = (file) => {
  if (/scratch/.test(file)) return 'from-scratch active, no preset world';
  if (/colors/.test(file)) return 'five colours open, preview visible';
  if (/motion/.test(file)) return 'motion selector open';
  if (/library/.test(file)) return 'library Palettes tab';
  if (/worlds-rights|aesthetic-lightbox/.test(file)) return 'aesthetic browsing, chosen or lightbox';
  if (/plan/.test(file)) return 'plan screen';
  if (/build/.test(file)) return 'build screen';
  return 'opening';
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
