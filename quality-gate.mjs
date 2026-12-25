#!/usr/bin/env node
/**
 * Quality gate: 20 messy one-line ideas through the real local flow, a raw one-line
 * baseline per idea, objective rubric scores, question mapping proof and blind pairs.
 *
 * Usage:
 *   node scripts/quality-gate.mjs --round 1 [--write-blind]
 *   node scripts/quality-gate.mjs --round 1 --blind-results qa-quality/blind-results-round1.json
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUALITY_BRIEFS, RUBRIC, buildQualityReport } from '../src/v3/quality.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'qa-quality');
mkdirSync(outDir, { recursive: true });

const args = process.argv.slice(2);
function flag(name) {
  return args.includes(`--${name}`);
}
function option(name) {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : '';
}

const round = option('round') || '1';
const report = buildQualityReport();
const blindKeyPath = join(outDir, `blind-key-round${round}.json`);
const promptsPath = join(outDir, `report-round${round}.json`);

// Objective summary
const n = report.length;
const sum = (list) => list.reduce((total, value) => total + value, 0);
const round1 = (value) => Math.round(value * 100) / 100;
const vortexTotals = report.map((row) => row.deterministic.vortex.total);
const baselineTotals = report.map((row) => row.deterministic.baseline.total);
const criteriaIds = RUBRIC.map((item) => item.id);

const objective = {
  briefs: n,
  vortexTotalMean: round1(sum(vortexTotals) / n),
  baselineTotalMean: round1(sum(baselineTotals) / n),
  wins: report.filter((row) => row.deterministic.vortex.total > row.deterministic.baseline.total).length,
  ties: report.filter((row) => row.deterministic.vortex.total === row.deterministic.baseline.total).length,
  losses: report.filter((row) => row.deterministic.vortex.total < row.deterministic.baseline.total).length,
  criteria: Object.fromEntries(
    criteriaIds.map((id) => [
      id,
      {
        vortexMean: round1(sum(report.map((row) => row.deterministic.vortex.criteria[id])) / n),
        baselineMean: round1(sum(report.map((row) => row.deterministic.baseline.criteria[id])) / n),
      },
    ]),
  ),
  orphanQuestions: sum(report.map((row) => row.questions.filter((q) => !q.maps).length)),
  notExpectedHits: sum(report.map((row) => row.notExpectedHit.length)),
  expectedMissed: sum(report.map((row) => row.expectedMissed.length)),
  lift: round1((sum(vortexTotals) - sum(baselineTotals)) / n),
};

console.log(`\nQUALITY GATE — round ${round} — ${n} briefs`);
console.log(`Vortex prompt (objective rubric): ${objective.vortexTotalMean}/14   Raw one-line baseline: ${objective.baselineTotalMean}/14   Lift: +${objective.lift}`);
console.log(`Wins ${objective.wins} · Ties ${objective.ties} · Losses ${objective.losses}`);
console.log('Per criterion (Vortex vs baseline, 0–2):');
criteriaIds.forEach((id) => {
  console.log(`  ${id.padEnd(10)} ${objective.criteria[id].vortexMean.toFixed(2)}  vs  ${objective.criteria[id].baselineMean.toFixed(2)}`);
});
console.log(`Orphan mappings: ${objective.orphanQuestions} · unexpected questions asked: ${objective.notExpectedHits} · expected questions missed: ${objective.expectedMissed}`);

console.log('\nPer brief:');
console.log('id        kind                      fn/stack               V  B  missing constraints        bad-asked  missed-asked');
report.forEach((row) => {
  console.log(
    `${row.id.padEnd(9)} ${row.kind.padEnd(25)} ${row.functions.length}/${row.stack.padEnd(16)} ${String(row.deterministic.vortex.total).padStart(2)} ${String(row.deterministic.baseline.total).padStart(2)}  ${(row.constraintsMissing.join(',') || '—').padEnd(25)} ${(row.notExpectedHit.join(',') || '—').padEnd(10)} ${row.expectedMissed.join(',') || '—'}`,
  );
});

// Question mapping proof table
console.log('\nQuestion mapping proof (asked rule -> PRD section / prompt part):');
report.forEach((row) => {
  const bad = row.questions.filter((q) => !q.maps);
  const list = row.questions.map((q) => `${q.id}→${q.prdExists && q.promptExists ? 'ok' : 'ORPHAN'}`).join(', ');
  console.log(`  ${row.id.padEnd(9)} ${row.questions.length} asked  ${list || '(none)'}${bad.length ? `  !!! ${bad.length} ORPHAN` : ''}`);
});

const serial = (rows) =>
  rows.map((row) => ({
    id: row.id,
    title: row.title,
    kind: row.kind,
    hiddenConstraint: row.hiddenConstraint,
    words: row.words,
    baselineWords: row.baselineWords,
    functions: row.functions,
    stack: row.stack,
    constraintsMet: row.constraintsMet,
    constraintsMissing: row.constraintsMissing,
    notExpectedHit: row.notExpectedHit,
    expectedMissed: row.expectedMissed,
    questions: row.questions,
    deterministic: row.deterministic,
    prompt: row.prompt,
    baseline: row.baseline,
  }));

writeFileSync(promptsPath, JSON.stringify({ round, generatedAt: new Date().toISOString(), objective, briefs: serial(report) }, null, 2));

// Blind batches: 4 pairs per batch, A/B order from a deterministic hash so labels hide the source.
if (flag('write-blind')) {
  const blindDir = join(outDir, 'blind');
  mkdirSync(blindDir, { recursive: true });
  function hash(text) {
    let value = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      value ^= text.charCodeAt(i);
      value = Math.imul(value, 16777619);
    }
    return Math.abs(value);
  }
  const key = {};
  const pairs = report.map((row) => {
    const vortexFirst = hash(`${round}:${row.id}:vortex`) % 2 === 0;
    const a = vortexFirst ? row.prompt : row.baseline;
    const b = vortexFirst ? row.baseline : row.prompt;
    key[row.id] = vortexFirst ? 'A' : 'B';
    return { pair: row.id, idea: QUALITY_BRIEFS.find((brief) => brief.id === row.id)?.raw ?? '', A: a, B: b };
  });
  writeFileSync(blindKeyPath, JSON.stringify({ round, key }, null, 2));
  const size = 4;
  const batches = Math.ceil(pairs.length / size);
  for (let batch = 0; batch < batches; batch += 1) {
    const slice = pairs.slice(batch * size, batch * size + size);
    const content = {
      round,
      instructions:
        'Score Prompt A and Prompt B for each pair against the rubric below. Judge only the text. Do not guess which system or source produced a prompt; A/B order is randomized per pair. Be strict and consistent. Return integers 0, 1 or 2 for each criterion and a total out of 14.',
      rubric: RUBRIC,
      pairs: slice,
    };
    writeFileSync(join(blindDir, `round${round}-batch-${batch + 1}.json`), JSON.stringify(content, null, 2));
  }
  console.log(`\nWrote blind batches: ${batches} files in qa-quality/blind/ and key qa-quality/blind-key-round${round}.json`);
}

// Merge blind reviewer results when present
const blindPath = option('blind-results');
if (blindPath && existsSync(join(root, blindPath))) {
  const data = JSON.parse(readFileSync(join(root, blindPath), 'utf8'));
  const key = JSON.parse(readFileSync(blindKeyPath, 'utf8')).key;
  const rows = data.results ?? data;
  let vTotal = 0;
  let bTotal = 0;
  let wins = 0;
  let ties = 0;
  let losses = 0;
  const perCriterion = Object.fromEntries(criteriaIds.map((id) => [id, { v: 0, b: 0 }]));
  const merged = [];
  rows.forEach((row) => {
    const vKey = key[row.pair];
    const bKey = vKey === 'A' ? 'B' : 'A';
    const v = row[vKey];
    const b = row[bKey];
    if (!v || !b) return;
    const total = (entry) => criteriaIds.reduce((acc, id) => acc + Number(entry[id] ?? 0), 0);
    const vt = total(v);
    const bt = total(b);
    vTotal += vt;
    bTotal += bt;
    if (vt > bt) wins += 1;
    else if (vt === bt) ties += 1;
    else losses += 1;
    criteriaIds.forEach((id) => {
      perCriterion[id].v += Number(v[id] ?? 0);
      perCriterion[id].b += Number(b[id] ?? 0);
    });
    merged.push({ pair: row.pair, vortex: vt, baseline: bt, vortexScores: v, baselineScores: b });
  });
  const count = merged.length;
  const blindSummary = {
    pairs: count,
    vortexMean: round1(vTotal / count),
    baselineMean: round1(bTotal / count),
    wins,
    ties,
    losses,
    criteria: Object.fromEntries(
      criteriaIds.map((id) => [id, { vortexMean: round1(perCriterion[id].v / count), baselineMean: round1(perCriterion[id].b / count) }]),
    ),
  };
  const mergedPath = join(outDir, `blind-results-round${round}.json`);
  writeFileSync(mergedPath, JSON.stringify({ round, summary: blindSummary, pairs: merged }, null, 2));
  console.log(`\nBLIND REVIEWER — ${count} pairs`);
  console.log(`Vortex prompt: ${blindSummary.vortexMean}/14   Raw one-line baseline: ${blindSummary.baselineMean}/14`);
  console.log(`Wins ${wins} · Ties ${ties} · Losses ${losses}`);
  criteriaIds.forEach((id) => {
    console.log(`  ${id.padEnd(10)} ${blindSummary.criteria[id].vortexMean.toFixed(2)}  vs  ${blindSummary.criteria[id].baselineMean.toFixed(2)}`);
  });
  console.log(`Wrote ${mergedPath}`);
}
