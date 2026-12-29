#!/usr/bin/env node
// Verifier packet generator. Excludes builder reasoning and builder pass claims by construction.
// Usage: node scripts/gen-verifier-packet.mjs [--row V14-A01] [--commit hash] [--out path]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, parseArgs, readJson } from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const ctx = readJson(join(ROOT, 'docs', 'context', 'TURN-CONTEXT.json'));
if (!ctx) {
  console.error('Missing docs/context/TURN-CONTEXT.json');
  process.exit(1);
}
let commit = String(flags.commit || '');
if (!commit) {
  try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { commit = 'unknown'; }
}
const requested = flags.row ? String(flags.row).split(',').map((s) => s.trim()) : null;
const rows = requested ? ctx.openRows.filter((row) => requested.includes(row.rowId)) : ctx.openRows;
if (requested && rows.length !== requested.length) {
  console.error(`Unknown row(s) in ${requested.join(',')}`);
  process.exit(1);
}
const lines = [
  '# Verifier packet (independent classification input)',
  '',
  `- Commit under verification: ${commit}`,
  `- Vortex app context head: ${ctx.vortexAppHeadShort}; vault active delta: ${ctx.vaultActiveDeltaCommit}`,
  '- Builder reasoning: EXCLUDED by construction.',
  '- Builder pass claims / completion percentages: EXCLUDED by construction.',
  '- Verifier must be a non-builder on every row listed here and must start from this packet.',
  '',
  '## Delta sections and traceability',
  ...ctx.activeDeltas.flatMap((delta) => [`- ${delta.file} (${delta.vaultCommit}): ${delta.sections.map((s) => `section ${s.section} ${s.id} ${s.title}`).join('; ')}`]),
  '',
  '## Row classification table',
  '| Row ID | Requirement (plain) | Denominator | Blocker state | Strongest counterexample to find | Classification (verifier fills) |',
  '|---|---|---|---|---|---|',
  ...rows.map((row) => `| ${row.rowId} | ${row.requirement.replace(/\|/g, '/')} | ${row.denominator.replace(/\|/g, '/')} | ${row.blocker.replace(/\|/g, '/')} | Pick the strongest counterexample against the claimed state |  |`),
  '',
  '## Fixtures, tests and screenshots',
  ...rows.flatMap((row) => [
    `### ${row.rowId}`,
    `- Tests: ${row.testIds.join(', ') || 'none listed'}`,
    `- Screenshots: ${row.screenshotIds.join(', ') || 'none listed'}`,
    `- Likely files: ${row.files.join(', ')}`,
    `- Last evidence commit: ${row.lastEvidenceCommit}`,
    '',
  ]),
  '## Evidence paths (from context packet)',
  `- Checkpoint: ${ctx.evidenceIndex.latestCheckpoint}`,
  `- Latest verifier: ${ctx.evidenceIndex.latestVerifier}`,
  '- Acceptance: docs/v14/V14-ACCEPTANCE.md (row table only; builder percentages excluded)',
  `- Manifest: ${ctx.evidenceIndex.manifest}`,
  `- Screenshot oracle: ${ctx.evidenceIndex.screenshotOracle}`,
  `- Test summary: ${ctx.evidenceIndex.testSummary}`,
  '',
  '## Strongest-counterexample prompt',
  'For each row, try to disprove the claimed state. Check cache honesty (key match, invalidation, original run commit, duration), screenshot state/dimensions/distinctness, denominator honesty, incremental oracle run/cached/skipped scope, and whether a required check was hidden. If a row fails, issue a repair row at top priority in the owning lane without halting unrelated lanes. A same row failing twice needs a root-cause note and a different approach; a third identical attempt is banned.',
  '',
  '## Cache keys and oracle scope required from builder',
  '- Test cache keys: from TURN-CONTEXT cacheIndex.tests; hit must name original run commit and why the key matches.',
  '- Screenshot keys: from TURN-CONTEXT cacheIndex.screenshots; hit must show metadata proof.',
  '- Incremental oracle: run/cached/skipped counts, denominator, skipped reasons; planted probe must be caught.',
  '',
];
const text = lines.join('\n');
if (flags.out) { writeFileSync(String(flags.out), text); console.log(`wrote ${flags.out}`); }
else process.stdout.write(text);
