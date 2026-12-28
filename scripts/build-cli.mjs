#!/usr/bin/env node
// Builds the single-file JavaScript CLI into dist/cli/vortex.mjs from bin/cli-src.mjs.
// Node 24 refuses to strip TypeScript inside node_modules, so the packed package entry needs plain JS.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outfile = join(root, 'dist', 'cli', 'vortex.mjs');
mkdirSync(dirname(outfile), { recursive: true });
await build({
  entryPoints: [join(root, 'bin', 'cli-src.mjs')],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  legalComments: 'none',
  logLevel: 'warning',
});
console.log(`Built CLI bundle: ${outfile}`);
