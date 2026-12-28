#!/usr/bin/env node
// Runs the repo build only when the dev toolchain is installed (normal git checkout / npm install).
// A global install from the packed tarball has the prebuilt dist/ and no TypeScript/Vite, so it skips cleanly.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hasTypeScript = existsSync(join(root, 'node_modules', 'typescript'));
const hasVite = existsSync(join(root, 'node_modules', 'vite'));
if (!hasTypeScript || !hasVite) {
  console.log('Vortex: using the prebuilt dist/; build tools are not installed here.');
  process.exit(0);
}
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const result = spawnSync(npm, ['run', 'build'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(result.status ?? 1);
