// Gate 3 blind held-out eval harness, end to end. Default mode = fixture candidates (not model reasoning).
// Use --live to attempt a real endpoint; if none is reachable the script prints BLOCKED honestly.
// Writes docs/compiler-gate3/blind-eval-<mode>.{md,json} and prints the shuffled order + scorecard.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compileFlow, compileWithLane, makeFixtureProvider, runBlindEval, scoreOutput,
} from '../src/compiler/index.ts';
import { HELD_OUT, MUSIC_PICKS } from '../tests/compiler-slice2.fixtures.ts';
import { loadModelLaneSettings } from '../src/compiler/modelLaneNode.ts';
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'docs', 'compiler-gate3');
mkdirSync(out, { recursive: true });
const liveMode = process.argv.includes('--live');
const seed = 20261228;
const BRIEFS = [
  { id: 'heldout-music-vinyl', input: { ...HELD_OUT.find((f) => f.id === 'heldout-music-vinyl').input, picks: MUSIC_PICKS } },
  { id: 'heldout-booking-barber', input: HELD_OUT.find((f) => f.id === 'heldout-booking-barber').input },
  { id: 'heldout-non-software-cinema', input: HELD_OUT.find((f) => f.id === 'heldout-non-software-cinema').input },
  {
    id: 'reading-tracker-single',
    input: {
      idea: 'a private reading tracker for my own books',
      answers: { idea: 'a private reading tracker for my own books', who: 'Me, one reader on my own laptop', features: 'Add books, log pages read each day, keep notes and quotes, show a finished shelf and reading streak.', look: 'minimal utility, paper and ink, calm', success: 'I log a book and three reading sessions, reload and nothing is lost.', antiVision: 'No accounts, no social feed, no cloud sync, no purple banners.', skill: 'Beginner', time: 'one day', anythingElseSpecific: 'Saved on this device only, no login.' },
    },
  },
  {
    id: 'team-board-multi-user',
    input: {
      idea: 'a team task board where 500 people sign in and upload files with realtime comments',
      answers: { idea: 'a team task board where 500 people sign in and upload files with realtime comments', who: 'our team of 500 people across three offices', features: 'Create tasks, assign owners, upload attachments, comment in realtime, filter by project and see an activity feed.', look: 'minimal utility, calm and clear', success: 'Fifty people use it at the same time and every task change appears for everyone within two seconds.', antiVision: 'No ads, no tracking.', skill: 'Builder', time: 'one day', anythingElseSpecific: 'Every person has an account; data is shared per workspace.' },
    },
  },
  {
    id: 'recipe-box-single',
    input: {
      idea: 'a recipe box for my own family favourites',
      answers: { idea: 'a recipe box for my own family favourites', who: 'Me and my partner at home', features: 'Save recipes with ingredients and steps, scale servings, make a weekly meal plan, build a shopping list and search by ingredient.', look: 'handmade, warm, editorial paper', success: 'I add five recipes, plan three dinners and print one shopping list.', antiVision: 'No ads, no accounts, no social feed.', skill: 'Beginner', time: 'one weekend', anythingElseSpecific: 'Saved on this device only.' },
    },
  },
];

// Live attempt: only when env enables the lane. Otherwise report the honest blocked state.
let liveBlocked = false;
let liveReason = '';
if (liveMode) {
  const settings = loadModelLaneSettings();
  if (!settings.enabled) {
    liveBlocked = true;
    liveReason = 'lane off: no VORTEX_MODEL_LANE=on and no home settings file';
  } else {
    const probe = await compileWithLane(BRIEFS[0].input, { settings });
    if (probe.lane.status !== 'ran') {
      liveBlocked = true;
      liveReason = probe.lane.reason ?? 'no endpoint reachable';
    }
  }
}

const entries = [];
const lines = [];
lines.push(`# Gate 3 blind held-out eval (${liveMode && !liveBlocked ? 'LIVE MODEL' : 'FIXTURE candidate'})`);
lines.push('');
lines.push(`Mode: ${liveMode && !liveBlocked ? 'live model output vs deterministic' : 'FIXTURE candidate vs deterministic (fixture providers; not model reasoning)'}`);
lines.push(`Seed: ${seed}; labels stripped before scoring: yes; order shuffled by seed.`);
lines.push('');
if (liveMode && liveBlocked) {
  lines.push(`Live attempt result: BLOCKED, no model endpoint reachable (${liveReason}).`);
  lines.push('Gate 3 is NOT passed. The kill decision cannot be made without a real model run. The fixture scorecard below is shown only to prove the harness runs end to end.');
  lines.push('');
}
for (const brief of BRIEFS) {
  const base = compileFlow(brief.input);
  let candidateText;
  let candidateNote;
  if (liveMode && !liveBlocked) {
    const settings = loadModelLaneSettings();
    const prod = await compileWithLane(brief.input, { settings });
    if (prod.lane.status === 'ran') {
      candidateText = prod.graph.outputs.promptMd;
      candidateNote = `live ${prod.lane.model} calls=${prod.lane.usage.calls}`;
    } else {
      candidateText = base.graph.outputs.promptMd;
      candidateNote = `live unavailable (${prod.lane.reason}); deterministic output used so the comparison cannot be called a model win`;
    }
  } else {
    // Fixture candidate: a fixture provider proposes only typed empty fields; labels say fixture.
    const proposal = {
      themeName: null,
      domainUnderstanding: [`${brief.id}: one clear workflow with explicit local or shared data rules.`],
      edgeCases: [],
    };
    void proposal;
    const fixture = makeFixtureProvider((call, req) => {
      if (/critic pass/i.test(req.system)) return JSON.stringify({ defects: [], repairs: [] });
      return JSON.stringify({
        domainUnderstanding: [`${brief.id}: typed fixture note for one workflow with clear data rules.`],
        edgeCases: [{ title: 'Empty state first run', detail: 'Fresh data shows one clear primary action and no fake rows.', test: 'Fresh save shows empty state and one primary action.' }],
        content: ['Starter data: three example items the user can edit or delete.'],
      });
    });
    const settings = loadModelLaneSettings({ VORTEX_MODEL_LANE: 'on', VORTEX_MODEL_PROVIDER: 'ollama', VORTEX_MODEL_NAME: 'fixture-eval' }, { homeDir: '/tmp/no-home-gate3' });
    const prod = await compileWithLane(brief.input, { settings, provider: fixture });
    candidateText = prod.graph.outputs.promptMd;
    candidateNote = `FIXTURE provider calls=${prod.lane.usage.calls}; accepted=${prod.lane.accepted.map((a) => a.field).join(',') || 'none'}`;
  }
  const deterministicText = base.graph.outputs.promptMd;
  entries.push({ id: brief.id, deterministic: deterministicText, candidate: candidateText, note: candidateNote });
  lines.push(`- ${brief.id}: deterministic gates=${compileFlow(brief.input).lint.checks.filter((c) => c.pass).length}/${compileFlow(brief.input).lint.checks.length}; ${candidateNote}; output length deterministic=${deterministicText.length} candidate=${candidateText.length}`);
}
lines.push('');
const blindEntries = entries.map(({ id, deterministic, candidate }) => ({ id, deterministic, candidate }));
const result = runBlindEval(blindEntries, seed);
lines.push('## Shuffled blind order and per-brief scores');
lines.push('');
lines.push('| Brief | Shown order (blind) | Deterministic total | Candidate total | Winner |');
lines.push('|---|---|---:|---:|---|');
for (const e of result.entries) {
  lines.push(`| ${e.id} | ${e.shownOrder.join(' then ')} | ${e.scores.deterministic.total} | ${e.scores.candidate.total} | ${e.winner} |`);
}
lines.push('');
lines.push('## Scorecard totals');
lines.push('');
lines.push(`- Gates passed: deterministic ${result.gatesPassed.deterministic}, candidate ${result.gatesPassed.candidate}`);
lines.push(`- Total score: deterministic ${result.totals.deterministic}, candidate ${result.totals.candidate}`);
lines.push(`- Per-brief wins: deterministic ${result.wins.deterministic}, candidate ${result.wins.candidate}, tie ${result.wins.tie}`);
lines.push(`- Harness verdict: ${result.verdict}`);
lines.push(`- Rule: ${result.verdictRule}`);
lines.push('');
if (liveMode && liveBlocked) {
  lines.push('## Written result');
  lines.push('');
  lines.push('BLOCKED, no model endpoint reachable. The live attempt probed the configured endpoint and got no answer. The fixture comparison above is not evidence for or against the model lane. Gate 3 is NOT passed. The lane stays off by default and the kill decision waits for a real blind run.');
} else if (liveMode) {
  lines.push(`## Written result`);
  lines.push('');
  lines.push(`Live run completed on ${entries.length} held-out briefs. Harness verdict: ${result.verdict}. Keep the lane only if the candidate beats deterministic under the rule above with no gate regression.`);
} else {
  lines.push('## Written result');
  lines.push('');
  lines.push('Fixture mode only: fixture candidates are not model reasoning and this run cannot pass Gate 3. It proves the harness, label stripping, fixed-seed shuffle and scorecard work end to end. A real blind run with an available endpoint is required before any kill decision.');
}
const existing = scoreOutput(entries[0].deterministic);
void existing;
const suffix = liveMode ? (liveBlocked ? 'live-blocked' : 'live') : 'fixture';
const md = lines.join('\n') + '\n';
writeFileSync(join(out, `blind-eval-${suffix}.md`), md);
writeFileSync(join(out, `blind-eval-${suffix}.json`), JSON.stringify({ mode: suffix, fixture: suffix !== 'live', liveBlocked, liveReason, result, briefs: entries.map((e) => ({ id: e.id, note: e.note })) }, null, 2) + '\n');
console.log(md);
