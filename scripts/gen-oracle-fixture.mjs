#!/usr/bin/env node
// Oracle fixture generator. Produces a fixture with brief, signals, bans, expected graph fields,
// forbidden outputs, compiler agreement sample and mutation probes. Generated output still faces gates.
// Usage: node scripts/gen-oracle-fixture.mjs --name "Galaxy music" --brief "a private galaxy music library" --archetype music-library-player [--out path]
import { writeFileSync } from 'node:fs';
import { parseArgs } from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const name = String(flags.name || '').trim();
const brief = String(flags.brief || '').trim();
if (!name || !brief) {
  console.error('Missing --name and/or --brief');
  process.exit(2);
}
if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(name + brief)) {
  console.error('Emoji is banned in fixture names and briefs.');
  process.exit(2);
}
const archetype = String(flags.archetype || 'music-library-player');
const fixture = {
  id: `fixture:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
  name,
  brief,
  signals: [
    { id: 'local-first', text: 'own local files, calm library', expectedField: 'graph.audience' },
    { id: 'primary-action', text: 'import local audio and play playlists', expectedField: 'graph.jobs' },
    { id: 'scope', text: 'one-day build, Windows desktop', expectedField: 'graph.scope' },
  ],
  bans: ['no neon clutter', 'no generic filler', 'no emoji in UI', 'no dashboard layout for a music library'],
  expectedGraph: { archetype, safety: 'Safe', compositionMode: 'novel-composition', requiresNovelIdentity: true, designOnlyTiers: ['Safe', 'Bold', 'Wild'], paletteBefore: 'design' },
  forbiddenOutputs: ['generic filler headings', 'emoji in UI', 'Style pack: canonical preset when composition is novel', 'stylePackId on a novel composition patch', 'reference preview identical to another record'],
  compilerAgreement: { sample: true, minimumAgreement: 1, checks: ['graph.design.aestheticId === novel-composition', 'outputs.promptMd contains brief keywords', 'outputs.inferenceJson contains novel-composition'] },
  mutationProbes: [
    { id: 'canonical-stylePackId-leak', target: 'src/designLibrary/slice5Directions.ts', expectation: 'tests/r4-d2-05-identity.test.ts fails' },
    { id: 'reference-duplicate', target: 'src/designLibrary/slice3References.ts', expectation: 'reference gate or slice3 test fails' },
    { id: 'palette-duplicate', target: 'src/designLibrary/slice4Palettes.ts', expectation: 'palette oracle/test fails' },
  ],
  generatedBy: 'scripts/gen-oracle-fixture.mjs',
};
const text = `${JSON.stringify(fixture, null, 2)}\n`;
if (flags.out) { writeFileSync(String(flags.out), text); console.log(`wrote ${flags.out}`); }
else process.stdout.write(text);
