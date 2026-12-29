// Shared cache-key and hashing helpers for Vortex turn-speed infrastructure.
// Keys are real content hashes. A cache hit is valid only when every input hash,
// runtime flag, lockfile hash and command matches the stored entry.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE_ROOT = process.env.VORTEX_CACHE_DIR || join(ROOT, '.cache');

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function ensureDir(dir) {
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function readJson(path, fallback = null) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return fallback;
  }
}

export function writeJson(path, value) {
  ensureDir(dirname(path));
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

export function listFiles(path) {
  const abs = resolve(ROOT, path);
  if (!existsSync(abs)) return [];
  const stat = statSync(abs);
  if (stat.isFile()) return [path];
  const out = [];
  for (const name of readdirSync(abs).sort()) {
    if (name === '.cache' || name === 'node_modules' || name === '.git') continue;
    out.push(...listFiles(join(path, name)));
  }
  return out.sort();
}

export function hashFile(path) {
  const abs = resolve(ROOT, path);
  if (!existsSync(abs)) return { path, exists: false, sha256: null };
  return { path, exists: true, sha256: sha256(readFileSync(abs)) };
}

export function hashPaths(paths = []) {
  const rows = [];
  for (const item of [...new Set(paths.flatMap((p) => listFiles(p)))].sort()) {
    rows.push(hashFile(item));
  }
  return { digest: sha256(rows.map((r) => `${r.path}:${r.sha256 ?? 'missing'}`).join('\n')), files: rows };
}

export function dependencyFingerprint() {
  const lock = hashFile('package-lock.json');
  const pkg = readJson(join(ROOT, 'package.json'), {});
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  return {
    packageLock: lock.sha256,
    packageJson: hashFile('package.json').sha256,
    dependencies: Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b))),
    node: process.version,
    platform: `${process.platform}-${process.arch}`,
  };
}

export function runtimeFingerprint(env = {}) {
  const cleanEnv = Object.fromEntries(Object.entries(env).sort(([a], [b]) => a.localeCompare(b)));
  return { ...dependencyFingerprint(), env: cleanEnv };
}

export function makeKey(payload) {
  const sortDeep = (value) => {
    if (Array.isArray(value)) return value.map(sortDeep);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortDeep(value[key])]));
    }
    return value;
  };
  return sha256(JSON.stringify(sortDeep(payload)));
}

export function testKey({ files = [], fixtures = [], testFiles = [], env = {}, command = [], testCode = [] } = {}) {
  const source = hashPaths([...files, ...fixtures, ...testFiles, ...testCode]);
  const runtime = runtimeFingerprint(env);
  const payload = {
    kind: 'test',
    schema: 1,
    command: Array.isArray(command) ? command : String(command),
    sourceDigest: source.digest,
    runtime,
  };
  return {
    key: makeKey(payload),
    why: `source digest ${source.digest.slice(0, 12)} + package-lock ${String(runtime.packageLock).slice(0, 12)} + node ${runtime.node} + env ${JSON.stringify(runtime.env)} + command`,
    inputs: source.files,
    runtime,
  };
}

export function screenshotKey({
  route,
  viewport,
  fixtureId,
  state,
  sourceFiles = [],
  fontFiles = [],
  browserVersion = 'unknown',
  deviceScaleFactor = 1,
  reducedMotion = 'no-preference',
} = {}) {
  const source = hashPaths(sourceFiles);
  const fonts = hashPaths(fontFiles);
  const payload = {
    kind: 'screenshot',
    schema: 1,
    route,
    viewport,
    fixtureId,
    state,
    sourceDigest: source.digest,
    fontDigest: fonts.digest,
    browserVersion,
    deviceScaleFactor,
    reducedMotion,
  };
  return {
    key: makeKey(payload),
    why: `route ${route} + viewport ${viewport} + fixture ${fixtureId} + state ${state} + source ${source.digest.slice(0, 12)} + fonts ${fonts.digest.slice(0, 12)} + browser ${browserVersion} + dpr ${deviceScaleFactor} + reduced-motion ${reducedMotion}`,
    inputs: [...source.files, ...fonts.files],
    payload,
  };
}

export function gitHead() {
  try {
    return readFileSync(join(ROOT, '.git', 'HEAD'), 'utf8').trim();
  } catch {
    return 'unknown';
  }
}

export function quarantineList() {
  const data = readJson(join(ROOT, 'docs', 'context', 'QUARANTINE.json'), { rows: [], tests: [] });
  return { rows: Array.isArray(data.rows) ? data.rows : [], tests: Array.isArray(data.tests) ? data.tests : [] };
}

export function isQuarantined({ row = '', tests = [] } = {}) {
  const q = quarantineList();
  const reasons = [];
  for (const item of q.rows) {
    if ((row && item.rowId === row) || tests.some((test) => item.test === test)) {
      reasons.push(`row ${item.rowId}: ${item.reason || 'quarantined'} (reruns ${item.reruns ?? 'n/a'})`);
    }
  }
  for (const item of q.tests) {
    if (tests.includes(item.test)) reasons.push(`test ${item.test}: ${item.reason || 'quarantined'} (reruns ${item.reruns ?? 'n/a'})`);
  }
  return { quarantined: reasons.length > 0, reasons };
}

export function parseArgs(argv) {
  const flags = {};
  const rest = [];
  let afterDoubleDash = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') {
      afterDoubleDash = true;
      continue;
    }
    if (afterDoubleDash) {
      rest.push(arg);
      continue;
    }
    if (!arg.startsWith('--')) continue;
    const eq = arg.indexOf('=');
    if (eq > 0) {
      flags[arg.slice(2, eq)] = arg.slice(eq + 1);
    } else {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        flags[arg.slice(2)] = next;
        i += 1;
      } else {
        flags[arg.slice(2)] = true;
      }
    }
  }
  return { flags, rest };
}

export function splitList(value) {
  if (!value || value === true) return [];
  return String(value).split(',').map((s) => s.trim()).filter(Boolean);
}

export function relToRoot(path) {
  return relative(ROOT, resolve(ROOT, path));
}
