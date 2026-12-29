import { spawnSync } from 'node:child_process';
import { deflateRawSync } from 'node:zlib';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SCRIPT = join(ROOT, 'scripts/review-windows-live-proof.mjs');
const FIXTURE = join(ROOT, 'tests/fixtures/live-proof/windows-synthetic');

function collect(dir: string, base = dir, out = new Map<string, Buffer>()): Map<string, Buffer> {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) collect(full, base, out);
    else out.set(relative(base, full).split(sep).join('/'), readFileSync(full));
  }
  return out;
}

const CRC_TABLE = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Minimal deflated ZIP writer (PowerShell Compress-Archive uses deflate too).
function makeZip(entries: Map<string, Buffer>, prefix = ''): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [rel, data] of entries) {
    const name = Buffer.from(prefix ? `${prefix}/${rel}` : rel, 'utf8');
    const comp = deflateRawSync(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, comp);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc32(data), 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += local.length + name.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.size, 8);
  eocd.writeUInt16LE(entries.size, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}

function runZip(entries: Map<string, Buffer>, prefix = '') {
  const dir = mkdtempSync(join(tmpdir(), 'vortex-live-review-'));
  try {
    const zip = join(dir, 'windows-synthetic.zip');
    writeFileSync(zip, makeZip(entries, prefix));
    const proc = spawnSync(process.execPath, [SCRIPT, '--zip', zip], { cwd: ROOT, encoding: 'utf8' });
    return { status: proc.status, stdout: proc.stdout, stderr: proc.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function verdict(stdout: string, row: string): string {
  const line = stdout.split('\n').find((text) => text.startsWith(`| ${row} |`));
  if (!line) throw new Error(`no verdict line for ${row}`);
  return line;
}

describe('R7 reviewer-side Windows live proof checker', () => {
  it('returns five CLOSED verdicts on the committed synthetic zip fixture', () => {
    const zip = join(ROOT, 'tests/fixtures/live-proof/windows-synthetic.zip');
    const proc = spawnSync(process.execPath, [SCRIPT, '--zip', zip], { cwd: ROOT, encoding: 'utf8' });
    expect(proc.status, proc.stdout + proc.stderr).toBe(0);
    for (const row of ['A02', 'A09', 'A10', 'A12', 'A13']) expect(verdict(proc.stdout, row), row).toContain(`| ${row} | CLOSED |`);
    expect(proc.stdout).toContain('Summary: 5 CLOSED, 0 PARTIAL, 0 FAIL');
    expect(proc.stdout).toContain('A13-installed-app.png 1440x900');
  });

  it('closes A02, A09, A10, A12 and A13 on the synthetic zip with real PNG sizes and RESULT lines', () => {
    const result = runZip(collect(FIXTURE), 'windows-20261229-120000');
    expect(result.status, result.stdout + result.stderr).toBe(0);
    for (const row of ['A02', 'A09', 'A10', 'A12', 'A13']) expect(verdict(result.stdout, row), row).toContain(`| ${row} | CLOSED |`);
    expect(result.stdout).toContain('| A02 | CLOSED |');
    expect(result.stdout).toContain('A02-host-slash.png 1366x768');
    expect(result.stdout).toContain('A09-checkpoint.png 1440x900');
    expect(result.stdout).toContain('A10-live-loop.png 1440x900');
    expect(result.stdout).toContain('A13-installed-app.png 1440x900');
    expect(result.stdout).toContain('A01 window (preflight): PASS');
    expect(result.stdout).toContain('Summary: 5 CLOSED, 0 PARTIAL, 0 FAIL');
    expect(result.stdout).not.toContain('http');
  });

  it('does not close rows on missing or empty artifacts; names the exact missing artifact', () => {
    const entries = collect(FIXTURE);
    entries.delete('screenshots/A10-live-loop.png');
    entries.delete('logs/a02-launch.txt');
    entries.set('logs/a10-loop.txt', Buffer.alloc(0));
    const result = runZip(entries);
    expect(result.status).toBe(1);
    expect(verdict(result.stdout, 'A10')).toContain('| A10 | PARTIAL |');
    expect(verdict(result.stdout, 'A10')).toContain('missing: screenshots/A10-live-loop.png');
    expect(verdict(result.stdout, 'A10')).toContain('logs/a10-loop.txt (empty)');
    expect(verdict(result.stdout, 'A02')).toContain('| A02 | PARTIAL |');
    expect(verdict(result.stdout, 'A02')).toContain('missing: logs/a02-launch.txt');
    expect(verdict(result.stdout, 'A02')).not.toContain('CLOSED');
    expect(verdict(result.stdout, 'A09')).toContain('| A09 | CLOSED |');
  });

  it('fails unreadable or invalid artifacts instead of closing the row', () => {
    const entries = collect(FIXTURE);
    entries.set('screenshots/A09-checkpoint.png', Buffer.from('not a png'));
    entries.set('galaxy/galaxy-diff.patch', Buffer.from('COMMAND: git diff\nCWD: C:\\work\\vortex-app\nEXIT: 0\n\n'));
    const result = runZip(entries);
    expect(result.status).toBe(1);
    expect(verdict(result.stdout, 'A09')).toContain('| A09 | FAIL |');
    expect(verdict(result.stdout, 'A09')).toContain('A09-checkpoint.png unreadable PNG');
    expect(verdict(result.stdout, 'A12')).toContain('| A12 | FAIL |');
    expect(verdict(result.stdout, 'A12')).toContain('galaxy-diff.patch has no diff content');
    expect(result.stdout).toContain('Summary: 3 CLOSED, 0 PARTIAL, 2 FAIL');
  });

  it('requires SENT.md fields and matching RESULT/summary statuses', () => {
    const entries = collect(FIXTURE);
    entries.set('fixture-project/.vortex/SENT.md', Buffer.from('# Sent commands\n\n- tool: opencode\n- folder: C:\\work\n'));
    const resultText = entries.get('RESULT.md')!.toString('utf8').replace('| A13-NSIS | BUILT |', '| A13-NSIS | FAILED |');
    entries.set('RESULT.md', Buffer.from(resultText));
    const result = runZip(entries);
    expect(result.status).toBe(1);
    expect(verdict(result.stdout, 'A09')).toContain('| A09 | FAIL |');
    expect(verdict(result.stdout, 'A09')).toContain('SENT.md missing mechanism field');
    expect(verdict(result.stdout, 'A09')).toContain('SENT.md missing session field');
    expect(verdict(result.stdout, 'A09')).toContain('SENT.md missing text field');
    expect(verdict(result.stdout, 'A13')).toContain('| A13 | FAIL |');
    expect(verdict(result.stdout, 'A13')).toContain('A13-NSIS status FAILED');
  });

  it('fails a summary.json status mismatch even when RESULT.md looks correct', () => {
    const entries = collect(FIXTURE);
    const summary = JSON.parse(entries.get('summary.json')!.toString('utf8')) as Array<{ id: string; status: string; note: string }>;
    const row = summary.find((entry) => entry.id === 'A13-NSIS');
    if (!row) throw new Error('fixture summary row missing');
    row.status = 'CAPTURED';
    entries.set('summary.json', Buffer.from(JSON.stringify(summary, null, 2) + '\n'));
    const result = runZip(entries);
    expect(result.status).toBe(1);
    expect(verdict(result.stdout, 'A13')).toContain('| A13 | FAIL |');
    expect(verdict(result.stdout, 'A13')).toContain('summary.json A13-NSIS status CAPTURED (expected BUILT)');
    expect(result.stdout).not.toContain('Summary: 5 CLOSED');
  });

  it('rejects a zip whose entry CRC does not match', () => {
    const zip = readFileSync(join(ROOT, 'tests/fixtures/live-proof/windows-synthetic.zip'));
    const name = Buffer.from('logs/a02-launch.txt', 'utf8');
    const at = zip.indexOf(name);
    if (at < 0) throw new Error('zip entry name not found');
    const corrupted = Buffer.from(zip);
    corrupted[at + name.length + 2] ^= 0xff;
    const dir = mkdtempSync(join(tmpdir(), 'vortex-live-crc-'));
    try {
      const badZip = join(dir, 'windows-crc-bad.zip');
      writeFileSync(badZip, corrupted);
      const proc = spawnSync(process.execPath, [SCRIPT, '--zip', badZip], { cwd: ROOT, encoding: 'utf8' });
      expect(proc.status).toBe(2);
      for (const row of ['A02', 'A09', 'A10', 'A12', 'A13']) expect(verdict(proc.stdout, row), row).toContain(`| ${row} | FAIL |`);
      expect(proc.stdout + proc.stderr).not.toContain('CLOSED');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('never prints secret-like values found in the zip', () => {
    const entries = collect(FIXTURE);
    const token = ['sk', 'synthetic', 'SecretValue1234567890abcdef'].join('-');
    entries.set('logs/a02-launch.txt', Buffer.from(`host/slash: opencode /vortex\ntoken: ${token}\n`));
    const result = runZip(entries);
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).not.toContain(token);
    expect(result.stdout + result.stderr).not.toContain('syntheticSecretValue1234567890abcdef');
    expect(verdict(result.stdout, 'A02')).toContain('| A02 | FAIL |');
    expect(verdict(result.stdout, 'A02')).toContain('secret-like value redacted in logs/a02-launch.txt');
  });
});
