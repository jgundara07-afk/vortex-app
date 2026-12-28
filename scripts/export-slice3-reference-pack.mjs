// Exports the Slice 3 reference pack to .vortex/references, .vortex/REFERENCES.md and .vortex/references.json.
// Run: node --experimental-strip-types scripts/export-slice3-reference-pack.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReferenceRecords } from '../src/designLibrary/slice3References.ts';
import { writeReferencePack } from '../src/designLibrary/referencePackWriter.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const records = buildReferenceRecords();
const base = records.find((record) => record.id === 'reference:software-booking-flow-paper-calm' && record.exportable);
const accent = records.find((record) => record.id === 'reference:software-booking-flow-gloss-dark' && record.exportable);
if (!base || !accent) throw new Error('Expected base and accent reference records');
const result = writeReferencePack(root, {
  title: 'Chair & Comb — reference pack sample (calm booking, base + accent)',
  selections: [{ id: base.id, role: 'base' }, { id: accent.id, role: 'accent' }],
  palette: { ground: '#F4EFE6', surface: '#FFFDF8', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' },
  typography: { display: 'Georgia', body: 'system-ui', label: 'IBM Plex Mono' },
  material: 'Warm paper',
}, root);
console.log(JSON.stringify({
  outDir: result.outDir,
  manifestPath: result.manifestPath,
  referencesMdPath: result.referencesMdPath,
  files: result.files,
}, null, 2));
