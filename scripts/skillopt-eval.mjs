// SkillOpt proof harness: 10 fixed briefs through a simulated user session.
// Session actions: pick a card, mix its accent, edit one summary line, send one checkpoint back.
// Prints real rank quality before and after learning from the local JSON file. No made-up numbers.
// Usage: node scripts/skillopt-eval.mjs
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLES } from '../src/v3/extract.ts';
import { applySkillOptEvent, emptySkillOpt } from '../src/v2/skillopt.ts';
import { loadSkillOpt, saveSkillOpt } from '../src/v2/skilloptStore.ts';
import { guessCategory, rankLibrary } from '../src/v2/rank.ts';
import { inferLocal } from '../src/v2/infer.ts';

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

const tempDir = mkdtempSync(join(tmpdir(), 'vortex-skillopt-eval-'));
const file = join(tempDir, 'skillopt.json');

function rankOf(ranked, cardId) {
  const hit = ranked.find((entry) => entry.card.id === cardId);
  return hit ? hit.rank : ranked.length;
}

function printQuality(label, rows, key) {
  const total = rows.length;
  const top1 = rows.filter((row) => row[key] === 1).length;
  const top3 = rows.filter((row) => row[key] <= 3).length;
  const mrr = rows.reduce((sum, row) => sum + 1 / row[key], 0) / total;
  console.log(`${label}: top-1 ${top1}/${total}, top-3 ${top3}/${total}, MRR ${mrr.toFixed(3)}`);
  return { top1, top3, mrr };
}

const plans = BRIEFS.map((brief) => {
  const local = inferLocal(brief.raw);
  const baseline = rankLibrary(brief.raw, local.functions);
  // The simulated user prefers the second-ranked card, not the default top card.
  const target = baseline[1].card;
  const category = guessCategory(brief.raw);
  return { ...brief, local, baseline, target, category };
});

console.log('SkillOpt eval: 10 fixed briefs, simulated session per brief (pick, mix, edit summary, send back)');
console.log('Simulated preference: each brief picks the second-ranked card as the user choice.');
console.log('');

let learned = emptySkillOpt();
const rows = [];
let stamp = 0;
const at = () => new Date(Date.UTC(2026, 11, 25, 10, 0, stamp++)).toISOString();

plans.forEach((plan) => {
  const before = rankOf(plan.baseline, plan.target.id);
  const events = [
    { type: 'pick', cardId: plan.target.id, ideaCategory: plan.category, at: at() },
    { type: 'mix', cardId: plan.target.id, ideaCategory: plan.category, at: at() },
    { type: 'summary-edit', cardId: plan.target.id, stackId: plan.local.stackId, ideaCategory: plan.category, at: at() },
    { type: 'send-back', cardId: plan.target.id, stackId: plan.local.stackId, ideaCategory: plan.category, at: at() },
  ];
  events.forEach((event) => {
    learned = applySkillOptEvent(learned, event);
  });
  rows.push({
    id: plan.id,
    category: plan.category,
    target: plan.target.id,
    targetName: plan.target.name,
    before,
    after: 0,
    reason: '',
  });
});

// Plain JSON file round-trip, like a restart.
const saved = saveSkillOpt(learned, file);
const loaded = loadSkillOpt(file);
const fileText = readFileSync(file, 'utf8');
const parsed = JSON.parse(fileText);
const persistent = parsed.version === 1 && parsed.totalEvents === saved.totalEvents;

plans.forEach((plan, index) => {
  const afterRanked = rankLibrary(plan.raw, plan.local.functions, undefined, loaded);
  const after = rankOf(afterRanked, plan.target.id);
  const hit = afterRanked.find((entry) => entry.card.id === plan.target.id);
  rows[index].after = after;
  rows[index].reason = hit?.learnedReason ?? '';
});

console.log('Before learning (idea-match only):');
const beforeQ = printQuality('Before', rows, 'before');
console.log('After learning from the JSON file:');
const afterQ = printQuality('After', rows, 'after');
console.log('');
console.log('Per brief:');
rows.forEach((row) => {
  console.log(
    `  ${row.id.padEnd(10)} ${row.category.padEnd(10)} target ${row.target.padEnd(18)} rank ${row.before} -> ${row.after}  ${row.reason}`,
  );
});
console.log('');
const liftTop1 = afterQ.top1 - beforeQ.top1;
const liftTop3 = afterQ.top3 - beforeQ.top3;
const liftMrr = afterQ.mrr - beforeQ.mrr;
console.log(`Lift: top-1 ${liftTop1 >= 0 ? '+' : ''}${liftTop1} of ${rows.length}, top-3 ${liftTop3 >= 0 ? '+' : ''}${liftTop3} of ${rows.length}, MRR ${liftMrr >= 0 ? '+' : ''}${liftMrr.toFixed(3)}`);
if (liftTop1 === 0 && liftTop3 === 0 && Math.abs(liftMrr) < 0.0005) {
  console.log('Lift is zero on this fixed set. The simulated session did not change any rank.');
} else if (liftTop1 === 0) {
  console.log('Top-1 lift is zero on this fixed set. Check the per-brief ranks and MRR above for the real movement.');
}
console.log('');
console.log(`Weights file: ${statSync(file).size} bytes of plain JSON, reloaded after restart: ${persistent ? 'yes' : 'no'}`);
if (!persistent) process.exitCode = 1;
rmSync(tempDir, { recursive: true, force: true });
