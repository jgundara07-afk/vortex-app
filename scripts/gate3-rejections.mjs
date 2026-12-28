// Gate 3 fixture proof: rejection log for four bad model outputs (all fixture providers, no live model).
// Writes docs/compiler-gate3/rejection-log.txt and rejection-log.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWithLane, makeFixtureProvider, LANE_LABEL_OFF } from '../src/compiler/index.ts';
import { loadModelLaneSettings } from '../src/compiler/modelLaneNode.ts';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'compiler-gate3');
mkdirSync(out, { recursive: true });
const SINGLE = {
  idea: 'a private reading tracker for my own books',
  answers: {
    idea: 'a private reading tracker for my own books',
    who: 'Me, one reader on my own laptop',
    features: 'Add books, log pages read each day, keep notes and quotes, show a finished shelf and reading streak.',
    look: 'minimal utility, paper and ink, calm',
    success: 'I log a book and three reading sessions, reload and nothing is lost.',
    antiVision: 'No accounts, no streaming, no purple banners, no ads.',
    skill: 'Beginner', time: 'one day', anythingElseSpecific: 'Saved on this device only, no login.',
  },
};
const settings = loadModelLaneSettings({ VORTEX_MODEL_LANE: 'on', VORTEX_MODEL_PROVIDER: 'ollama', VORTEX_MODEL_NAME: 'fixture-local' }, { homeDir: '/tmp/no-home-gate3' });
const lines = [];
const log = [];
const note = (title, res) => {
  lines.push(`## ${title} (FIXTURE provider, not a live model)`);
  lines.push(`status=${res.lane.status}; label=${res.graph.fidelity.label}; lint=${res.lint.pass}; calls=${res.lane.usage.calls}`);
  lines.push(`accepted fields: ${res.lane.accepted.map((a) => a.field).join(', ') || 'none'}`);
  lines.push('rejected fields:');
  for (const r of res.lane.rejected) {
    lines.push(`- pass=${r.pass} field=${r.field} reason=${r.reason} value=${r.valuePreview}`);
    log.push({ fixture: true, case: title, ...r });
  }
  lines.push('');
};
// 1. Invalid JSON (prose + broken object, repeated on the one repair attempt).
const invalid = await compileWithLane(SINGLE, { settings, provider: makeFixtureProvider(() => 'Sure! Here is the JSON: {oops') });
note('Case 1: invalid JSON', invalid);
// 2, 3, 4. Invented quote, ban override, invented package, plus one valid field that is accepted.
const mixed = JSON.stringify({
  systems: [{ name: 'Borrowed insights', responsibility: 'Suggest books based on reading history.', evidenceQuote: 'a quote that never appeared in any answer' }],
  themeName: 'Purple Banner Edition',
  stackPackages: [{ job: 'vector memory', name: 'QuantumDB 9000', why: 'Magic semantic recall.' }],
  edgeCases: [{ title: 'Empty shelf', detail: 'The first open shows one clear add-book action with no fake rows.', test: 'Fresh save shows empty state and Add book only.' }],
});
const mixedProvider = makeFixtureProvider((call) => {
  if (call % 2 === 1) return mixed;
  return JSON.stringify({ defects: [{ kind: 'ban-violation', field: 'themeName', detail: 'Purple was banned explicitly.' }], repairs: [] });
});
const mixedRes = await compileWithLane(SINGLE, { settings, provider: mixedProvider });
lines.push('## Cases 2-4: invented quote, ban override, invented package (FIXTURE provider, not a live model)');
lines.push(`status=${mixedRes.lane.status}; label=${mixedRes.graph.fidelity.label}; lint=${mixedRes.lint.pass}; calls=${mixedRes.lane.usage.calls}`);
for (const r of mixedRes.lane.rejected) {
  lines.push(`- pass=${r.pass} field=${r.field} reason=${r.reason} value=${r.valuePreview}`);
  log.push({ fixture: true, case: 'Cases 2-4', ...r });
}
lines.push(`accepted valid field: ${mixedRes.lane.accepted.map((a) => a.field).join(', ')} (edge case applied: ${mixedRes.graph.architecture.edgeCases.some((e) => e.title === 'Empty shelf')})`);
lines.push(`deterministic fallback: systems unchanged=${!mixedRes.graph.architecture.systems.some((s) => s.name === 'Borrowed insights')}; banned theme rejected=${!mixedRes.graph.modelLaneNotes?.some((n) => n.includes('Purple'))}; invented package absent=${!mixedRes.graph.architecture.stack.choices.some((c) => c.name === 'QuantumDB 9000')}; lint=${mixedRes.lint.pass}`);
lines.push(`critic defect recorded: ${mixedRes.lane.defects.map((d) => `${d.kind}:${d.field}`).join(', ') || 'none'}`);
lines.push('');
const header = [
  '# Gate 3 rejection log (FIXTURES, not a live model run)',
  '',
  'All four bad outputs below come from fixture providers. No model endpoint was reachable in this environment, so no live run happened.',
  `Off/unavailable label stays: ${LANE_LABEL_OFF}`,
  '',
];
const text = [...header, ...lines].join('\n');
writeFileSync(join(out, 'rejection-log.txt'), text);
writeFileSync(join(out, 'rejection-log.json'), JSON.stringify({ fixtures: true, live: false, entries: log }, null, 2) + '\n');
console.log(text);
