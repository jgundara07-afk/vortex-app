import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const report = readFileSync(join(ROOT, 'docs/REPORT-V14.md'), 'utf8');
const acceptance = readFileSync(join(ROOT, 'docs/v14/V14-ACCEPTANCE.md'), 'utf8');
const context = JSON.parse(readFileSync(join(ROOT, 'docs/context/TURN-CONTEXT.json'), 'utf8')) as {
  vaultHead?: string;
  openRows?: Array<{ rowId: string; state: string }>;
};
const both = `${report}\n${acceptance}`;

const STALE_PHRASES = [
  'recorded in the R4 checkpoint',
  'contrast audit blocked only by missing VM browser library; e2e NOT RUN',
  'e2e NOT RUN',
  '80 files / 642 tests',
  'R5 merged main',
  'no Electron window launch in this VM',
  'Windows fresh clone, NSIS/Tauri and Electron window unproven',
  'still exits 1',
  'exits 1 on WebKit',
  'WebKit e2e limit named',
  'No Windows PowerShell/fresh clone run, no NSIS/Tauri build or Electron window launch',
  'full `npm run test:e2e` exits 1',
];

function row(doc: string, id: string): string {
  const line = doc.split('\n').find((text) => text.startsWith(`| ${id} |`));
  if (!line) throw new Error(`missing row ${id}`);
  return line;
}

describe('R7 report and acceptance truth guard', () => {
  it('contains no known-stale phrase in either document', () => {
    for (const phrase of STALE_PHRASES) expect(both, `stale phrase: ${phrase}`).not.toContain(phrase);
  });

  it('agrees on the current tally, test count and full e2e result', () => {
    expect(report).toContain('11 PASS / 5 PARTIAL / 0 FAIL across 16 rows');
    expect(report).toContain('11/16 = 68.75%');
    expect(report).toContain('85 files / 661 tests');
    expect(report).toContain('24/24 passed');
    expect(report).toContain('exit 0');
    expect(report).toContain('Chromium 8/8, Firefox 8/8, WebKit 8/8');
    expect(report).toContain('0 complete / 7 PARTIAL');
    expect(acceptance).toContain('**16 total — 11 PASS');
    expect(acceptance).toContain('5 PARTIAL (A02, A09, A10, A12, A13), 0 FAIL');
    expect(acceptance).toContain('85 files / 661 tests');
    expect(acceptance).toContain('24/24 passed');
    expect(acceptance).toContain('Chromium 8/8, Firefox 8/8, WebKit 8/8');
    expect(acceptance).toContain('0 complete / 7 PARTIAL');
  });

  it('states A13 stays PARTIAL with no Windows install and A14 carries its limit', () => {
    expect(row(acceptance, 'V14-A13')).toContain('PARTIAL');
    expect(row(acceptance, 'V14-A13')).toContain('no Windows fresh clone, no NSIS/Tauri installer run');
    expect(row(acceptance, 'V14-A13')).toContain('virtual display');
    expect(row(acceptance, 'V14-A13')).not.toContain('no Electron window launch');
    expect(row(acceptance, 'V14-A14')).toContain('PASS with disclosed limit');
    expect(row(acceptance, 'V14-A14')).toContain('verifier reran full `npm run test:e2e` exit 0');
    expect(row(acceptance, 'V14-A14')).toContain('/tmp/pwlibs');
    expect(report).toContain('**V14-A13** Install');
    expect(report).toContain('Stays PARTIAL');
    expect(report).toContain('| V14-A14 Code checks |');
    expect(report).toContain('/tmp/pwlibs');
  });

  it('does not claim the vault mirror hash is pending in an old checkpoint', () => {
    expect(report).toContain('vaultHead');
    expect(report).toContain('The-Valut `Freebuff messages/Vortex/REPORT-V14.md`');
    expect(context.vaultHead).toMatch(/^[0-9a-f]{40}$/);
    for (const id of ['V14-A02', 'V14-A09', 'V14-A10', 'V14-A12', 'V14-A13']) {
      expect(context.openRows?.find((entry) => entry.rowId === id)?.state, id).toBe('PARTIAL');
    }
  });
});
