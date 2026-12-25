// V7 taste memory proof harness: 10 fixed briefs, ranked and compiled twice.
// Run A has no profile. Run B has the seeded .vortex/taste.md profile.
// Prints what changed in ranking, top card and compiled prompt. Honest numbers only.
// Also proves the hard-rule linter flags emoji, em dashes and fake metrics by rule name.
// Usage: node scripts/taste-eval.mjs
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLES } from '../src/v3/extract.ts';
import { inferLocal, sessionFromInfer } from '../src/v2/infer.ts';
import { guessCategory, rankLibrary } from '../src/v2/rank.ts';
import { compileV2 } from '../src/v2/compileV2.ts';
import { lintPrompt } from '../src/v2/lint.ts';
import { emptyTasteProfile, seedTasteProfile, TASTE_LIMIT } from '../src/v2/taste.ts';
import { addTaste, loadTaste, removeTaste, saveTaste } from '../src/v2/tasteStore.ts';

const BRIEFS = [
  { id: 'barber', raw: EXAMPLES[0].text },
  { id: 'ledger', raw: EXAMPLES[1].text },
  { id: 'noteclip', raw: EXAMPLES[2].text },
  { id: 'music', raw: 'A music app with playlists, albums and streaming for independent artists.' },
  { id: 'recipes', raw: 'A community recipe box where cooks save recipes and share them with friends.' },
  { id: 'shop', raw: 'A small shop storefront with products, cart and checkout payments.' },
  { id: 'crm', raw: 'A dashboard for a small sales team to track leads, deals and reports.' },
  { id: 'game', raw: 'A browser game with levels, a score board and a tournament leaderboard.' },
  { id: 'portfolio', raw: 'A photography portfolio with galleries and case studies for a designer.' },
  { id: 'mobile', raw: 'A mobile app for a running habit: track workouts, routes and budgets.' },
];

const tempDir = mkdtempSync(join(tmpdir(), 'vortex-taste-eval-'));
const file = join(tempDir, '.vortex', 'taste.md');
const seed = seedTasteProfile();
const empty = emptyTasteProfile();

function diffLines(before, after) {
  const beforeSet = new Set(before.split('\n'));
  const afterSet = new Set(after.split('\n'));
  const added = after.split('\n').filter((line) => line.trim().length > 0 && !beforeSet.has(line));
  const removed = before.split('\n').filter((line) => line.trim().length > 0 && !afterSet.has(line));
  return { added, removed };
}

console.log('V7 taste eval: 10 fixed briefs, ranked and compiled without and with .vortex/taste.md');
console.log('Without profile: empty taste list. With profile: seeded local taste file. No network.');
console.log('');

// The seed file is plain Markdown and reloads with its sources.
saveTaste(seed, file);
const loadedSeed = loadTaste(file);
const seedText = readFileSync(file, 'utf8');
const seededSources = loadedSeed.lines.filter((line) => line.source === 'seed').length;
const added = addTaste('Prefer calm tone in summary copy.', 'you told me on 2026-12-25', file);
const toldSource = added.profile.lines[added.profile.lines.length - 1]?.source ?? '';
const removed = removeTaste(added.profile.lines.length - 1, file);
console.log(`Seed file: ${TASTE_LIMIT} line cap, ${loadedSeed.lines.length} lines, ${seededSources} marked seed, ${statSync(file).size} bytes, Markdown: ${seedText.startsWith('# Taste profile') ? 'yes' : 'no'}`);
console.log(`Add and remove: added source "${toldSource}", removed: ${removed.removed ? 'yes' : 'no'}, lines after remove: ${loadTaste(file).lines.length}`);
console.log('');

const rows = [];
for (const brief of BRIEFS) {
  const local = inferLocal(brief.raw);
  const session = sessionFromInfer(brief.raw, local);
  const category = guessCategory(brief.raw);
  const withoutRank = rankLibrary(brief.raw, local.functions);
  const withRank = rankLibrary(brief.raw, local.functions, undefined, null, seed);
  const withoutRankOf = new Map(withoutRank.map((entry) => [entry.card.id, entry.rank]));
  const moved = withRank.filter((entry) => withoutRankOf.get(entry.card.id) !== entry.rank).length;
  const topBefore = withoutRank[0];
  const topAfter = withRank[0];
  const topChanged = topBefore.card.id !== topAfter.card.id;

  const withoutPrompt = compileV2(session, 4, empty).prompt;
  const withPrompt = compileV2(session, 4, seed).prompt;
  const promptDiff = diffLines(withoutPrompt, withPrompt);
  const promptChanged = promptDiff.added.length > 0 || promptDiff.removed.length > 0;

  rows.push({
    id: brief.id,
    category,
    moved,
    topChanged,
    promptChanged,
    added: promptDiff.added.length,
    removed: promptDiff.removed.length,
    topBefore: topBefore.card.name,
    topAfter: topAfter.card.name,
    tasteReason: topAfter.tasteReason ?? '',
    movedCount: withRank.length,
  });

  console.log(`${brief.id} (${category})`);
  console.log(`  ranking: ${moved === 0 ? 'unchanged' : `${moved} of ${withRank.length} cards moved`}; top ${topBefore.card.name} -> ${topAfter.card.name}${topAfter.tasteReason ? `; reason: ${topAfter.tasteReason}` : ''}`);
  console.log(`  prompt: ${promptChanged ? `+${promptDiff.added.length} lines, -${promptDiff.removed.length} lines` : 'unchanged'}`);
  if (promptChanged) {
    promptDiff.added.slice(0, 3).forEach((line) => console.log(`    + ${line.length > 150 ? `${line.slice(0, 147)}...` : line}`));
    if (promptDiff.added.length > 3) console.log(`    + ${promptDiff.added.length - 3} more added lines`);
    promptDiff.removed.slice(0, 2).forEach((line) => console.log(`    - ${line.length > 150 ? `${line.slice(0, 147)}...` : line}`));
  }
}
console.log('');
const rankChanged = rows.filter((row) => row.moved > 0).length;
const topChanged = rows.filter((row) => row.topChanged).length;
const promptChanged = rows.filter((row) => row.promptChanged).length;
const totalAdded = rows.reduce((sum, row) => sum + row.added, 0);
const totalRemoved = rows.reduce((sum, row) => sum + row.removed, 0);
console.log(`Summary: rank changed in ${rankChanged}/10 briefs; top card changed in ${topChanged}/10 briefs; prompt changed in ${promptChanged}/10 briefs.`);
console.log(`Prompt lines: +${totalAdded}, -${totalRemoved} across the 10 briefs.`);
if (promptChanged === 0) console.log('The compiled prompt did not change in any brief.');
if (rankChanged === 0) console.log('The ranking did not change in any brief.');
for (const row of rows) {
  if (row.moved === 0 && !row.promptChanged) console.log(`Unchanged brief: ${row.id}`);
}
console.log('');

// Hard taste rules: the linter must name each rule on a prompt that breaks it.
const barber = BRIEFS[0];
const baseSession = sessionFromInfer(barber.raw, inferLocal(barber.raw));
const basePrompt = compileV2(baseSession, 4, seed).prompt;
const baseLint = lintPrompt(basePrompt, {});
console.log(`Linter checks with taste profile: ${baseLint.checks}; base compiled prompt failed: ${baseLint.failed.length === 0 ? 'none' : baseLint.failed.join(', ')}`);
const trials = [
  { label: 'emoji', line: '- Welcome music lovers 🚀', expect: 'no-emoji' },
  { label: 'em dash', line: '- Fast — calm — clear.', expect: 'no-em-dash' },
  { label: 'fake metric', line: '- Trusted by 10,000 happy users.', expect: 'no-fake-metrics' },
];
for (const trial of trials) {
  const badPrompt = basePrompt.replace('## Assumptions', `${trial.line}\n## Assumptions`);
  const report = lintPrompt(badPrompt, {});
  const hit = report.rules.find((rule) => rule.id === trial.expect);
  const flagged = Boolean(hit && !hit.pass);
  console.log(`Hard rule ${trial.label}: ${flagged ? `flagged by "${hit.name}" (${hit.id})` : `NOT flagged (${trial.expect})`}`);
  if (!flagged) process.exitCode = 1;
}
rmSync(tempDir, { recursive: true, force: true });
