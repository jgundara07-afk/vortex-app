#!/usr/bin/env node
// Package entry. In an installed package (node_modules) Node cannot strip TypeScript, so run the
// prebuilt JS CLI bundle in dist/cli. In a source checkout before a build, run the source CLI.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bundled = join(root, 'dist', 'cli', 'vortex.mjs');
const target = existsSync(bundled) ? bundled : join(root, 'bin', 'cli-src.mjs');
await import(pathToFileURL(target).href);
