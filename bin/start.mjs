#!/usr/bin/env node
// One command from a clone: install packages if missing, start the app, open the browser.
// Usage: npm start  (PowerShell, macOS, Linux)
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const npm = isWindows ? 'npm.cmd' : 'npm';
const major = Number(process.versions.node.split('.')[0]);

if (!Number.isFinite(major) || major < 20) {
  console.error(`Vortex needs Node 20 or newer. This machine has ${process.version}.`);
  process.exit(1);
}

const viteBin = join(root, 'node_modules', 'vite', 'bin', 'vite.js');
if (!existsSync(viteBin)) {
  console.log('Installing packages (one time, about 30 seconds)...');
  const install = spawnSync(npm, ['install', '--no-audit', '--no-fund'], {
    cwd: root,
    stdio: 'inherit',
    shell: isWindows,
  });
  if (install.status !== 0) {
    console.error('Package install failed. Check the network and run npm start again.');
    process.exit(install.status ?? 1);
  }
}

const port = process.env.PORT || '3000';
const args = [viteBin, '--host', '127.0.0.1', '--port', port];
if (!process.env.VORTEX_NO_OPEN) args.push('--open', '/');
console.log(`Vortex V4: http://localhost:${port}  (old app: http://localhost:${port}/legacy.html)`);
const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
