#!/usr/bin/env node
// Component recipe generator. Emits a design-library-shaped recipe record; generated output still faces quality gates.
// Usage: node scripts/gen-component-recipe.mjs --name "Track row" --category components --archetype music-library-player [--id custom:track-row] [--out path]
import { writeFileSync } from 'node:fs';
import { parseArgs } from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const category = String(flags.category || 'components');
if (!['components', 'imagery'].includes(category)) {
  console.error('--category must be components or imagery');
  process.exit(2);
}
const name = String(flags.name || '').trim();
if (!name) {
  console.error('Missing --name');
  process.exit(2);
}
if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(name)) {
  console.error('Emoji is banned in recipe names and UI copy.');
  process.exit(2);
}
const slug = String(flags.id || `${category === 'components' ? 'custom-component' : 'custom-imagery'}:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`);
const archetype = String(flags.archetype || 'music-library-player');
const recipe = {
  id: slug,
  name,
  category,
  archetype,
  tokens: ['surface', 'surface-raised', 'ink', 'muted', 'accent', 'border'],
  states: ['default', 'hover', 'focus-visible', 'active', 'disabled'],
  variants: [{ id: 'default', when: 'always' }, { id: 'selected', when: 'aria-pressed=true' }],
  doNot: ['no emoji', 'no generic filler copy', 'no tokens outside design library', 'no unlabeled controls', 'no motion without prefers-reduced-motion'],
  previewFixture: { archetype, fixture: 'a private galaxy music library', route: '/?screen=look&demo=1&idea=a%20private%20galaxy%20music%20library', selectedState: `recipe:${slug}` },
  screenshotHook: { route: '/?screen=look&demo=1', viewports: ['1440x900', '375x812'], afterRowCommit: true },
  compilerFields: { recipeId: slug, anatomy: ['root', 'label', 'control', 'status'], states: ['default', 'hover', 'focus-visible', 'active', 'disabled'], accessibility: ['role/name', 'focus-visible 2px ring', 'reduced-motion'], performance: { motion: 'transform/opacity only', reducedMotion: 'none' } },
  qualityGates: ['distinct trait from nearest neighbour', 'no duplicate id', 'preview asset non-blank', 'aria/alt complete', 'token-only styling'],
  generatedBy: 'scripts/gen-component-recipe.mjs',
};
const text = `${JSON.stringify(recipe, null, 2)}\n`;
if (flags.out) { writeFileSync(String(flags.out), text); console.log(`wrote ${flags.out}`); }
else process.stdout.write(text);
