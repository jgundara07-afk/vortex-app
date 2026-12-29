#!/usr/bin/env node
// Row packet generator. Reads docs/context/TURN-CONTEXT.json and emits a deterministic packet for one row.
// Usage: node scripts/gen-row-packet.mjs --row V14-A01 [--planned "..."] [--forbidden "..."] [--out path] [--json]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, parseArgs, readJson } from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const rowId = String(flags.row || '');
if (!rowId) {
  console.error('Missing --row <rowId>');
  process.exit(2);
}
const ctx = readJson(join(ROOT, 'docs', 'context', 'TURN-CONTEXT.json'));
const row = ctx?.openRows?.find((item) => item.rowId === rowId);
if (!row) {
  console.error(`Row ${rowId} is not an open row in TURN-CONTEXT.json`);
  process.exit(1);
}
const planned = String(flags.planned || 'Smallest implementation that satisfies the contract test. Update TURN-CONTEXT.json in the same row commit.');
const forbidden = String(flags.forbidden || 'No generic filler, no emoji in UI, no design-library tokens outside the library, no weakening tests/oracles, no fake live-host claim. A slower turn that weakens proof fails.');
const packet = {
  rowId: row.rowId,
  source: row.source,
  section: row.section,
  requirement: row.requirement,
  denominator: row.denominator,
  state: row.state,
  plannedChange: planned,
  files: row.files,
  tests: row.testIds,
  screenshots: row.screenshotIds,
  forbiddenOutcome: forbidden,
  verifierPrompt: `Independently verify ${row.rowId} from the row packet and cited delta sections only. You receive no builder reasoning or pass claims. Classify PASS, PARTIAL or FAIL, name the strongest counterexample, check denominator/cache honesty (key match, invalidation, screenshot state, incremental oracle scope), and issue a repair row at top priority if any claim fails.`,
  receiptFields: [
    'Wall-clock start/end, active time, idle time with cause',
    'Rows attempted, closed, partial, failed, blocked, with denominators',
    'Commits per row and merge commits (combined commits named as defects)',
    'Startup time: packet load, cited-section reads, full-spec rereads with reason',
    'Test time: affected, cached hits with key hit rate, full-suite runs with reason, slowest 3',
    'Screenshot time: captured, reused with hit rate, oracle run/cached/skipped',
    'Verifier lag: evidence packet to classification, concurrent vs end-loaded',
    'Rework: reopened rows, mutation probes survived, cache invalidations, merge conflicts',
    'Next rows started without waiting, by lane',
  ],
  context: {
    vortexAppHead: ctx.vortexAppHeadShort,
    vaultActiveDeltaCommit: ctx.vaultActiveDeltaCommit,
    lane: row.lane,
    blocker: row.blocker,
    lastEvidenceCommit: row.lastEvidenceCommit,
  },
};
if (flags.json) {
  const text = `${JSON.stringify(packet, null, 2)}\n`;
  if (flags.out) writeFileSync(String(flags.out), text);
  else process.stdout.write(text);
  process.exit(0);
}
const lines = [
  `# Row packet — ${packet.rowId}`,
  '',
  `- Source: ${packet.source} (${packet.section})`,
  `- Denominator: ${packet.denominator}`,
  `- Current state: ${packet.state}`,
  `- Lane: ${packet.context.lane}; blocker: ${packet.context.blocker}`,
  `- Last evidence commit: ${packet.context.lastEvidenceCommit}; context HEAD: ${packet.context.vortexAppHead}`,
  `- Requirement: ${packet.requirement}`,
  '',
  '## Planned change',
  packet.plannedChange,
  '',
  '## Files likely touched',
  ...packet.files.map((file) => `- ${file}`),
  '',
  '## Acceptance tests',
  ...(packet.tests.length ? packet.tests.map((test) => `- ${test}`) : ['- None listed; add contract test first.']),
  '',
  '## Screenshots',
  ...(packet.screenshots.length ? packet.screenshots.map((shot) => `- ${shot}`) : ['- None listed; capture changed states only.']),
  '',
  '## Forbidden outcome',
  packet.forbiddenOutcome,
  '',
  '## Verifier prompt (no builder reasoning or pass claims)',
  packet.verifierPrompt,
  '',
  '## Receipt fields required in the row commit',
  ...packet.receiptFields.map((field) => `- ${field}`),
  '',
];
const text = lines.join('\n');
if (flags.out) writeFileSync(String(flags.out), text);
else process.stdout.write(text);
