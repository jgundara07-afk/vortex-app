#!/usr/bin/env node
// Reviewer-side checker for docs/v14/live-proof/windows-<timestamp>.zip.
// Reads the zip and prints per-row verdicts for A02, A09, A10, A12, A13.
// Missing or empty artifacts => PARTIAL. Unreadable/invalid artifacts => FAIL.
// Never prints artifact contents or secrets.
import { readFileSync, existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';

const ROWS = ['A02', 'A09', 'A10', 'A12', 'A13'];
const MIN_SHOT = { width: 640, height: 480 };
const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9_-]{16,}/,
  /ghp_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/,
  /\b(?:api[_-]?key|secret|token|password)\s*[:=]\s*["']?[A-Za-z0-9_-]{16,}/i,
];

const GLOBAL_TEXT = ['RESULT.md', 'summary.json', 'logs/01-build.log', 'logs/01-install-adapters.log', 'logs/doctor.json'];
const CRC_TABLE = (() => {
  const table = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const ROW_SPECS = {
  A02: {
    files: ['screenshots/A02-host-slash.png', 'fixture-project/.vortex/VORTEX-PROMPT.md', 'logs/a02-launch.txt'],
    shots: [{ path: 'screenshots/A02-host-slash.png' }],
    steps: [
      { id: 'A02-adapters', ok: ['OK'] },
      { id: 'A02-host-slash', ok: ['CAPTURED'] },
      { id: 'A02-artifact', ok: ['OK'] },
      { id: 'A02-launch', ok: ['OK'] },
    ],
  },
  A09: {
    files: ['screenshots/A09-checkpoint.png', 'fixture-project/.vortex/SENT.md', 'fixture-project/.vortex/history.json', 'logs/a09-opencode-version.log'],
    shots: [{ path: 'screenshots/A09-checkpoint.png' }],
    steps: [
      { id: 'A09-checkpoint', ok: ['CAPTURED'] },
      { id: 'A09-OpenCode', ok: ['OK'] },
      { id: 'A09-SENT', ok: ['OK'] },
    ],
  },
  A10: {
    files: ['screenshots/A10-live-loop.png', 'logs/a10-loop.txt'],
    shots: [{ path: 'screenshots/A10-live-loop.png' }, { path: 'screenshots/A10-live-blocked.png', optional: true }],
    steps: [
      { id: 'A10-live-loop', ok: ['CAPTURED'] },
      { id: 'A10-loop', ok: ['OK'] },
    ],
  },
  A12: {
    files: ['screenshots/A12-galaxy-before.png', 'screenshots/A12-galaxy-after.png', 'galaxy/before-status.txt', 'galaxy/after-status.txt', 'galaxy/galaxy-diff.patch'],
    shots: [{ path: 'screenshots/A12-galaxy-before.png' }, { path: 'screenshots/A12-galaxy-after.png' }],
    steps: [
      { id: 'A12-screenshots', ok: ['CAPTURED'] },
      { id: 'A12-diff', ok: ['OK'] },
    ],
  },
  A13: {
    files: ['screenshots/A13-doctor.png', 'screenshots/A13-installed-app.png', 'fresh-clone/doctor.txt', 'fresh-clone/pack.txt', 'fresh-clone/desktop-dist-win.log'],
    shots: [{ path: 'screenshots/A13-doctor.png' }, { path: 'screenshots/A13-installed-app.png' }],
    steps: [
      { id: 'A13-NSIS', ok: ['BUILT'] },
      { id: 'A13-doctor.png', ok: ['CAPTURED'] },
      { id: 'A13-installed-app.png', ok: ['CAPTURED'] },
    ],
    installerGlob: { dir: 'fresh-clone/release/', prefix: 'vortex-setup-', suffix: '.exe', label: 'fresh-clone/release/Vortex-Setup-*.exe' },
  },
};
const A01 = {
  steps: [{ id: 'A01-window', ok: ['CAPTURED'] }],
  shots: [
    { path: 'screenshots/A01-window-1440x900.png', exact: { width: 1440, height: 900 } },
    { path: 'screenshots/A01-window-768x900.png', exact: { width: 768, height: 900 } },
  ],
};

function redact(text) {
  let out = String(text ?? '');
  for (const pattern of SECRET_PATTERNS) out = out.replace(new RegExp(pattern.source, `${pattern.flags.replace('g', '')}g`), '[redacted]');
  return out;
}

function fail(message) {
  console.error(redact(message));
  process.exit(2);
}

function parseArgs(argv) {
  let zip = '';
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--zip' || argv[i] === '-z') zip = argv[i + 1] ?? '';
    else if (!argv[i].startsWith('-') && !zip) zip = argv[i];
  }
  return { zip };
}

// Minimal safe ZIP reader for stored/deflated entries (PowerShell Compress-Archive and zip use both).
function readZip(file) {
  const buf = readFileSync(file);
  if (buf.length < 22) throw new Error('file is too small to be a zip');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip end record not found');
  const total = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  let pos = cdOffset;
  for (let i = 0; i < total; i += 1) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) throw new Error('bad zip central directory');
    const flags = buf.readUInt16LE(pos + 8);
    const method = buf.readUInt16LE(pos + 10);
    const expectedCrc = buf.readUInt32LE(pos + 16);
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    if (compSize === 0xffffffff || uncompSize === 0xffffffff || localOffset === 0xffffffff) throw new Error('zip64 archives are not supported');
    const rawName = buf.subarray(pos + 46, pos + 46 + nameLen);
    const name = (flags & 0x800 ? rawName.toString('utf8') : rawName.toString('latin1')).replace(/\\/g, '/');
    pos += 46 + nameLen + extraLen + commentLen;
    if (!name || name.endsWith('/')) continue;
    if (name.includes('\0') || name.split('/').includes('..')) continue;
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('bad zip local header');
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const data = buf.subarray(dataStart, dataStart + compSize);
    let out;
    if (method === 0) out = Buffer.from(data);
    else if (method === 8) out = inflateRawSync(data);
    else throw new Error(`unsupported zip compression method ${method} for ${name}`);
    if (out.length !== uncompSize) throw new Error('zip entry size mismatch');
    if (crc32(out) !== expectedCrc) throw new Error(`zip entry CRC mismatch for ${name}`);
    entries.set(name.replace(/^\.?\//, ''), out);
  }
  return entries;
}

function makeArchive(entries) {
  // Determine root prefix from RESULT.md: zip may hold files at root or under one windows-<timestamp>/ folder.
  const names = [...entries.keys()];
  let prefix = '';
  const resultName = names.find((name) => name === 'RESULT.md') || names.find((name) => name.toLowerCase().endsWith('/result.md'));
  if (resultName && resultName !== 'RESULT.md') prefix = resultName.slice(0, resultName.length - 'RESULT.md'.length);
  const files = new Map();
  for (const [name, data] of entries) {
    if (prefix && !name.startsWith(prefix)) continue;
    files.set(name.slice(prefix.length).toLowerCase(), { name: name.slice(prefix.length), data });
  }
  return {
    files,
    get(rel) {
      const hit = files.get(rel.toLowerCase());
      return hit ? hit.data : undefined;
    },
    list() {
      return [...files.values()].map((entry) => entry.name);
    },
  };
}

function parseResultTable(text) {
  const map = new Map();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith('|')) continue;
    const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
    if (cells.length < 2) continue;
    if (/^[-: ]+$/.test(cells[0]) || cells[0].toLowerCase() === 'item') continue;
    const id = cells[0].replace(/`/g, '');
    const status = (cells[1] ?? '').replace(/`/g, '').toUpperCase();
    if (!id) continue;
    if (!map.has(id)) map.set(id, []);
    map.get(id).push({ status, note: cells[2] ?? '' });
  }
  return map;
}

function parseSummary(text) {
  const parsed = JSON.parse(text);
  const list = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' && Array.isArray(parsed.results) ? parsed.results : [parsed];
  const map = new Map();
  for (const item of list) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
    if (!map.has(item.id)) map.set(item.id, []);
    map.get(item.id).push({ status: String(item.status ?? '').toUpperCase(), note: String(item.note ?? '') });
  }
  return map;
}

function readPng(data) {
  if (!data || data.length < 33) return null;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i += 1) if (data[i] !== sig[i]) return null;
  if (data.readUInt32BE(8) !== 13) return null;
  if (data.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (!width || !height) return null;
  return { width, height };
}

function checkSteps(steps, label, results, summary, missing, failed) {
  for (const step of steps) {
    const resultRows = results.get(step.id);
    if (!resultRows) missing.push(`${label} line ${step.id}`);
    else {
      const statuses = resultRows.map((entry) => entry.status);
      if (statuses.some((status) => status === 'FAILED')) failed.push(`${label} ${step.id} status FAILED`);
      else if (statuses.some((status) => status === 'MISSING' || status === 'SKIPPED')) missing.push(`${label} ${step.id} status ${statuses.find((s) => s === 'MISSING' || s === 'SKIPPED')}`);
      else if (!statuses.some((status) => step.ok.includes(status))) missing.push(`${label} ${step.id} status ${statuses.join('/')} (expected ${step.ok.join('/')})`);
    }
    const summaryRows = summary ? summary.get(step.id) : null;
    if (summary && !summaryRows) missing.push(`summary.json entry ${step.id}`);
    else if (summaryRows) {
      const badSummary = summaryRows.filter((entry) => !step.ok.includes(entry.status));
      if (badSummary.length) failed.push(`summary.json ${step.id} status ${badSummary.map((entry) => entry.status).join('/')} (expected ${step.ok.join('/')})`);
    }
  }
}

function checkShots(archive, shots, missing, failed, info) {
  for (const shot of shots) {
    const data = archive.get(shot.path);
    if (data === undefined) {
      if (!shot.optional) missing.push(shot.path);
      continue;
    }
    if (shot.optional && data.length === 0) continue;
    if (data.length === 0) { missing.push(`${shot.path} (empty)`); continue; }
    const png = readPng(data);
    if (!png) { failed.push(`${shot.path} unreadable PNG`); continue; }
    info.push(`${shot.path.split('/').pop()} ${png.width}x${png.height}`);
    if (shot.exact && (png.width !== shot.exact.width || png.height !== shot.exact.height)) {
      failed.push(`${shot.path} is ${png.width}x${png.height}, expected ${shot.exact.width}x${shot.exact.height}`);
    }
    if (!shot.exact && (png.width < MIN_SHOT.width || png.height < MIN_SHOT.height || png.width > 12000 || png.height > 12000)) {
      failed.push(`${shot.path} pixel size ${png.width}x${png.height} outside readable window bounds`);
    }
  }
}

function checkFiles(archive, files, missing) {
  for (const file of files) {
    const data = archive.get(file);
    if (data === undefined) missing.push(file);
    else if (data.length === 0 || (data.toString('utf8').trim() === '' && !file.toLowerCase().endsWith('.exe'))) missing.push(`${file} (empty)`);
  }
}

function textOf(archive, file) {
  const data = archive.get(file);
  return data ? data.toString('utf8') : '';
}

function hasRealDiff(text) {
  // Invoke-Logged logs always carry a COMMAND/CWD/EXIT header, so check for actual unified diff content.
  return /^diff --git /m.test(text) || (/^--- /m.test(text) && /^\+\+\+ /m.test(text));
}

function scanSecrets(archive, textFiles) {
  const flagged = [];
  for (const file of textFiles) {
    const data = archive.get(file);
    if (!data || data.length > 2_000_000) continue;
    const text = data.toString('utf8');
    if (SECRET_PATTERNS.some((pattern) => pattern.test(text))) flagged.push(file);
  }
  return flagged;
}

function review(archive) {
  const missingGlobal = [];
  const failedGlobal = [];
  const globalInfo = [];
  const resultText = textOf(archive, 'RESULT.md');
  if (!resultText.trim()) missingGlobal.push('RESULT.md');
  const results = parseResultTable(resultText);
  const summaryText = textOf(archive, 'summary.json');
  let summary = null;
  if (!summaryText.trim()) missingGlobal.push('summary.json');
  else {
    try {
      summary = parseSummary(summaryText);
      globalInfo.push('summary.json OK');
    } catch {
      failedGlobal.push('summary.json invalid JSON');
    }
  }
  for (const file of ['logs/01-build.log', 'logs/01-install-adapters.log', 'logs/doctor.json']) {
    const data = archive.get(file);
    if (data === undefined || data.length === 0) missingGlobal.push(file);
    else globalInfo.push(file.replace('logs/', '') + ' OK');
  }
  const a01Missing = [];
  const a01Failed = [];
  const a01Info = [];
  checkSteps(A01.steps, 'RESULT.md', results, summary, a01Missing, a01Failed);
  checkShots(archive, A01.shots, a01Missing, a01Failed, a01Info);
  const a01Verdict = a01Failed.length ? 'FAIL' : a01Missing.length ? 'PARTIAL' : 'PASS';

  const rows = [];
  for (const rowId of ROWS) {
    const spec = ROW_SPECS[rowId];
    const missing = [...missingGlobal];
    const failed = [...failedGlobal];
    const info = [];
    checkFiles(archive, spec.files, missing);
    checkShots(archive, spec.shots, missing, failed, info);
    checkSteps(spec.steps, 'RESULT.md', results, summary, missing, failed);
    if (spec.installerGlob) {
      const exe = archive.list().find((name) => {
        const lower = name.toLowerCase();
        return lower.startsWith(spec.installerGlob.dir) && lower.slice(spec.installerGlob.dir.length).startsWith(spec.installerGlob.prefix) && lower.endsWith(spec.installerGlob.suffix);
      });
      if (!exe) missing.push(spec.installerGlob.label);
      else {
        const data = archive.get(exe);
        if (!data || data.length === 0) missing.push(`${exe} (empty)`);
        else info.push(`${exe.split('/').pop()} ${data.length} bytes`);
      }
    }
    const special = [];
    if (rowId === 'A02') {
      const prompt = textOf(archive, 'fixture-project/.vortex/VORTEX-PROMPT.md');
      if (prompt && /^\s*CANCELLED\b/m.test(prompt)) failed.push('VORTEX-PROMPT.md says CANCELLED');
      if (prompt && prompt.trim().length < 20) failed.push('VORTEX-PROMPT.md has no prompt content');
      const launch = textOf(archive, 'logs/a02-launch.txt');
      if (launch && /^host\/slash:\s*$/m.test(launch)) missing.push('logs/a02-launch.txt host/slash empty');
    }
    if (rowId === 'A09') {
      const sent = textOf(archive, 'fixture-project/.vortex/SENT.md');
      if (sent) {
        for (const field of ['tool', 'folder', 'mechanism', 'session', 'text']) {
          const fieldPattern = new RegExp(`^-\\s*${field}:\\s*\\S.*$`, 'm');
          if (!fieldPattern.test(sent)) failed.push(`SENT.md missing ${field} field`);
        }
      }
      const history = textOf(archive, 'fixture-project/.vortex/history.json');
      if (history) {
        try { JSON.parse(history); } catch { failed.push('history.json invalid JSON'); }
      }
      const versionLog = textOf(archive, 'logs/a09-opencode-version.log');
      if (versionLog && !/EXIT:\s*0\b/.test(versionLog)) failed.push('logs/a09-opencode-version.log exit is not 0');
    }
    if (rowId === 'A12') {
      const patch = textOf(archive, 'galaxy/galaxy-diff.patch');
      if (patch && !hasRealDiff(patch)) failed.push('galaxy-diff.patch has no diff content');
      const before = archive.get('galaxy/before-status.txt');
      const after = archive.get('galaxy/after-status.txt');
      if (before && after) {
        const clean = (b) => b.toString('utf8').split(/\r?\n/).filter((line) => !/^(COMMAND|CWD|EXIT):/.test(line)).join('\n').trim();
        if (clean(before) === clean(after) && clean(before) === '') special.push('statuses clean');
      }
    }
    const secretFiles = [
      ...spec.files.filter((file) => !file.toLowerCase().endsWith('.png')),
      ...(rowId === 'A13' ? ['fresh-clone/tauri.log', 'logs/a13-desktop-dist-win.log'] : []),
      ...(rowId === 'A09' ? ['logs/A09-SENT.md', 'fixture-project/.vortex/VORTEX-PROMPT.md'] : []),
      ...(rowId === 'A12' ? ['galaxy/diff-stat.txt'] : []),
    ].filter((file) => archive.get(file) !== undefined);
    const secrets = scanSecrets(archive, secretFiles);
    for (const file of secrets) failed.push(`secret-like value redacted in ${file}`);

    const globalSecrets = scanSecrets(archive, GLOBAL_TEXT);
    for (const file of globalSecrets) if (!failed.includes(`secret-like value redacted in ${file}`)) failed.push(`secret-like value redacted in ${file}`);

    let verdict = 'CLOSED';
    let detail = '';
    if (failed.length) {
      verdict = 'FAIL';
      detail = failed.join('; ');
      if (missing.length) detail += `; missing: ${missing.join(', ')}`;
    } else if (missing.length) {
      verdict = 'PARTIAL';
      detail = `missing: ${missing.join(', ')}`;
    } else {
      detail = `checked ${spec.files.length} files, ${spec.shots.filter((shot) => !shot.optional).length} screenshots${info.length ? ` (${info.join(', ')})` : ''}`;
    }
    if (special.length && verdict === 'CLOSED') detail += `; ${special.join('; ')}`;
    rows.push({ rowId, verdict, detail: redact(detail) });
  }
  const a01Detail = a01Failed.length ? a01Failed.join('; ') : a01Missing.length ? `missing: ${a01Missing.join(', ')}` : `checked (${a01Info.join(', ')})`;
  return { rows, a01: { verdict: a01Verdict, detail: redact(a01Detail) }, globalInfo, globalSecrets: scanSecrets(archive, GLOBAL_TEXT) };
}

function main() {
  const { zip } = parseArgs(process.argv.slice(2));
  if (!zip) fail('usage: node scripts/review-windows-live-proof.mjs --zip <windows-<timestamp>.zip>');
  if (!existsSync(zip)) fail(`zip not found: ${basename(zip)}`);
  let archive;
  try {
    archive = makeArchive(readZip(resolve(zip)));
  } catch (error) {
    console.log('Windows live proof review');
    console.log(`Zip: ${basename(zip)}`);
    console.log('');
    console.log('| Row | Verdict | Details |');
    console.log('|---|---|---|');
    for (const rowId of ROWS) console.log(`| ${rowId} | FAIL | zip unreadable: ${redact(error.message)} |`);
    process.exit(2);
  }
  const result = review(archive);
  console.log('Windows live proof review');
  console.log(`Zip: ${basename(zip)}`);
  console.log(`A01 window (preflight): ${result.a01.verdict} — ${result.a01.detail}`);
  console.log(`Global: ${result.globalInfo.join(', ') || 'none'}${result.globalSecrets.length ? `; secret-like values redacted in ${result.globalSecrets.join(', ')}` : ''}`);
  console.log('');
  console.log('| Row | Verdict | Details |');
  console.log('|---|---|---|');
  for (const row of result.rows) console.log(`| ${row.rowId} | ${row.verdict} | ${row.detail.replace(/\|/g, '/')} |`);
  console.log('');
  const closed = result.rows.filter((row) => row.verdict === 'CLOSED').length;
  const partial = result.rows.filter((row) => row.verdict === 'PARTIAL').length;
  const failed = result.rows.filter((row) => row.verdict === 'FAIL').length;
  console.log(`Summary: ${closed} CLOSED, ${partial} PARTIAL, ${failed} FAIL. A row closes only when its verdict is CLOSED.`);
  process.exit(failed === 0 && partial === 0 ? 0 : 1);
}

main();
