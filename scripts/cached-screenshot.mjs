#!/usr/bin/env node
// Screenshot cache with real keys and metadata checks. Usage:
// node scripts/cached-screenshot.mjs --route "/?screen=home&demo=1" --viewport 1440x900 --fixture galaxy-music-library --state home-default --sources src/v2/Slice2App.tsx,src/v14/r4-home.css --fonts docs/design-library/fonts/orbitron.woff2 --browser-version "Chromium 140" --device-scale 1 --reduced-motion no-preference --file docs/design-library/screenshots/swarm-r4/desktop/a01-home-1440x900.png --requirement V14-A01 [--record] [--force] [--capture-cmd "node scripts/capture-one.mjs"]
// A hit requires: matching key, sidecar metadata, existing PNG, matching sha256, matching dimensions,
// distinctness check not false, overflowPass true and non-empty requirementIds.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CACHE_ROOT,
  ROOT,
  ensureDir,
  parseArgs,
  readJson,
  screenshotKey,
  sha256,
  splitList,
  writeJson,
} from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
if (!flags.route || !flags.viewport || !flags.fixture || !flags.state || !flags.file) {
  console.error('Missing required flags: --route --viewport --fixture --state --file');
  process.exit(2);
}
const viewport = String(flags.viewport);
const match = viewport.match(/^(\d+)x(\d+)$/);
if (!match) {
  console.error('--viewport must look like 1440x900');
  process.exit(2);
}
const [width, height] = [Number(match[1]), Number(match[2])];
const file = String(flags.file);
const absFile = join(ROOT, file);
const keyInfo = screenshotKey({
  route: String(flags.route),
  viewport,
  fixtureId: String(flags.fixture),
  state: String(flags.state),
  sourceFiles: splitList(flags.sources),
  fontFiles: splitList(flags.fonts),
  browserVersion: String(flags['browser-version'] || 'unknown'),
  deviceScaleFactor: Number(flags['device-scale'] || 1),
  reducedMotion: String(flags['reduced-motion'] || 'no-preference'),
});
const dir = ensureDir(join(CACHE_ROOT, 'screenshots'));
const sidecarPath = join(dir, `${keyInfo.key}.json`);
const requirements = splitList(flags.requirement);

function pngInfo(path) {
  if (!existsSync(path)) return null;
  const bytes = readFileSync(path);
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), sha256: sha256(bytes), bytes: bytes.length };
}

function emit(result) {
  console.log(`SCREENSHOT_CACHE ${result.cached ? 'HIT' : 'MISS'} key=${result.key}`);
  console.log(`SCREENSHOT_CACHE_RESULT ${JSON.stringify(result)}`);
}

const sidecar = readJson(sidecarPath, null);
const info = pngInfo(absFile);
const metadataValid = Boolean(
  sidecar &&
    sidecar.key === keyInfo.key &&
    sidecar.file === file &&
    info &&
    sidecar.sha256 === info.sha256 &&
    sidecar.width === info.width &&
    sidecar.height === info.height &&
    sidecar.width === width &&
    sidecar.height === height &&
    sidecar.overflowPass === true &&
    sidecar.distinct === true &&
    Array.isArray(sidecar.requirementIds) &&
    sidecar.requirementIds.length > 0 &&
    requirements.every((req) => sidecar.requirementIds.includes(req)),
);

if (!flags.force && metadataValid) {
  emit({
    cached: true,
    key: keyInfo.key,
    whyKeyMatches: `current ${keyInfo.why}; sidecar metadata matches sha256/dimensions/overflow/distinct/requirements`,
    file,
    width: info.width,
    height: info.height,
    sha256: info.sha256,
    originalCommit: sidecar.commit || 'unknown',
    capturedAt: sidecar.capturedAt || null,
  });
  process.exit(0);
}

if (flags['capture-cmd']) {
  const run = spawnSync(String(flags['capture-cmd']), { cwd: ROOT, shell: true, encoding: 'utf8' });
  if (run.status !== 0) {
    console.error(run.stdout);
    console.error(run.stderr);
    process.exit(run.status ?? 1);
  }
}

const after = pngInfo(absFile);
if (!after) {
  console.error(`Screenshot file missing or not a PNG: ${file}`);
  process.exit(1);
}
const overflowPass = String(flags['overflow-pass'] ?? 'true') !== 'false';
const distinct = String(flags.distinct ?? 'true') !== 'false';
const requirementIds = requirements.length ? requirements : ['unassigned'];
const meta = {
  key: keyInfo.key,
  file,
  route: String(flags.route),
  viewport,
  fixtureId: String(flags.fixture),
  state: String(flags.state),
  width: after.width,
  height: after.height,
  sha256: after.sha256,
  bytes: after.bytes,
  requirements: requirementIds,
  requirementIds,
  overflowPass,
  distinct,
  browserVersion: String(flags['browser-version'] || 'unknown'),
  deviceScaleFactor: Number(flags['device-scale'] || 1),
  reducedMotion: String(flags['reduced-motion'] || 'no-preference'),
  commit: (() => {
    try {
      return spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim() || 'unknown';
    } catch {
      return 'unknown';
    }
  })(),
  capturedAt: new Date().toISOString(),
  whyKeyMatches: keyInfo.why,
};
writeJson(sidecarPath, meta);
emit({
  cached: false,
  key: keyInfo.key,
  whyKeyMatches: `miss: no valid sidecar/metadata; recorded fresh entry for ${keyInfo.key.slice(0, 16)}`,
  file,
  width: after.width,
  height: after.height,
  sha256: after.sha256,
  requirementIds,
});
