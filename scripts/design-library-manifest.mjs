// Generate the design-library count manifest and legacy migration plan from data.
// Run: node --experimental-strip-types scripts/design-library-manifest.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCountManifest, buildMigrationPlan } from '../src/designLibrary/index.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'design-library');
mkdirSync(outDir, { recursive: true });
const manifest = buildCountManifest();
const migration = buildMigrationPlan();
writeFileSync(join(outDir, 'count-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(join(outDir, 'migration-plan.json'), `${JSON.stringify(migration, null, 2)}\n`);
const counts = manifest.categories.map((category) => `${category.id} ${category.current}/${category.pilot}`).join(', ');
console.log(`wrote count-manifest.json and migration-plan.json`);
console.log(`current ${manifest.summary.currentTotal} raw, quality-gated ${manifest.summary.qualityGatedTotal}/${manifest.summary.pilotTotal}; ${counts}`);
