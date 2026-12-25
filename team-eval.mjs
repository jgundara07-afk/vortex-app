// V8 team standards proof harness: two fake people, Maya and Dev, each with a small vortex-team.json.
// Both files are imported into one local .vortex/team.json in a temp folder.
// Prints what merged, what clashed, who won, then stack line and linter output from both stages.
// Honest output only, no network, no keys. Usage: node scripts/team-eval.mjs
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLES } from '../src/v3/extract.ts';
import { inferLocal, sessionFromInfer } from '../src/v2/infer.ts';
import { LIBRARY } from '../src/v2/library.ts';
import { compileV2 } from '../src/v2/compileV2.ts';
import { lintPrompt } from '../src/v2/lint.ts';
import { seedTasteProfile } from '../src/v2/taste.ts';
import {
  authorLabel,
  buildTeamExport,
  formatTeamJson,
  resolveTeamStack,
  teamStackOptions,
  teamStackReason,
} from '../src/v2/team.ts';
import { importTeamFromFile, loadTeam, previewTeamFromFile, teamFilePath } from '../src/v2/teamStore.ts';

const BARBER = EXAMPLES[0].text;
const session = sessionFromInfer(BARBER, inferLocal(BARBER));
const selectedStackId = session.stackId;
const selectedCardName = LIBRARY.find((card) => card.id === session.look.reference)?.name ?? session.look.reference;
const tempDir = mkdtempSync(join(tmpdir(), 'vortex-team-eval-'));
const file = teamFilePath(tempDir);
const failures = [];
let checks = 0;

function check(label, condition, detail = '') {
  checks += 1;
  if (!condition) {
    failures.push(`${label}${detail ? `: ${detail}` : ''}`);
    console.log(`CHECK FAILED: ${label}${detail ? ` (${detail})` : ''}`);
  }
}

function stackLine(team) {
  const resolved = resolveTeamStack(selectedStackId, team);
  const base = `${resolved.name}. ${resolved.base.why} ${resolved.base.cost}`;
  if (!resolved.team) return `${base} No team stack default.`;
  return `${base} ${teamStackReason(resolved.team.author, resolved.replacedPersonal)}`;
}

function printEvents(events) {
  if (events.length === 0) {
    console.log('  no merge events');
    return;
  }
  for (const event of events) {
    const winner = event.winner ? ` | winner: ${event.winner}` : '';
    console.log(`  [${event.kind}${winner}] ${event.text}`);
  }
}

const mayaPayload = buildTeamExport({
  author: 'Maya',
  date: '2026-12-25',
  stackDefaults: [
    { name: 'Hosted Next.js app', stackId: 'local-web' },
    { name: 'Aurora web', stackId: 'local-web' },
  ],
  referenceCards: [{ id: LIBRARY[0].id }],
  hardRules: [
    { id: 'no-emoji', text: 'No emoji in any UI.' },
    { id: 'no-fake-metrics', text: 'No invented numbers.' },
  ],
});
const devPayload = buildTeamExport({
  author: 'Dev',
  date: '2026-12-25',
  stackDefaults: [
    { name: 'Hosted Next.js app', stackId: 'hosted-web' },
    { name: 'Aurora web', stackId: 'hosted-web' },
  ],
  referenceCards: [{ id: LIBRARY[0].id }, { id: LIBRARY[1].id }],
  hardRules: [
    { id: 'no-emoji', text: 'No emoji in any UI.' },
    { id: 'no-fake-metrics', text: 'No fake metrics or invented numbers.' },
    { id: 'no-gradient', text: 'No gradients in any UI.' },
  ],
});
const mayaText = formatTeamJson(mayaPayload);
const devText = formatTeamJson(devPayload);

console.log('V8 team eval: Maya and Dev import local vortex-team.json files into one .vortex/team.json session');
console.log(`Maya file: ${mayaText.length} bytes, ${mayaPayload.stackDefaults.length} stack default, ${mayaPayload.referenceCards.length} shared card, ${mayaPayload.hardRules.length} hard rules`);
console.log(`Dev file: ${devText.length} bytes, ${devPayload.stackDefaults.length} stack defaults, ${devPayload.referenceCards.length} shared cards, ${devPayload.hardRules.length} hard rules`);
console.log('');

let current = loadTeam(file);
console.log(`Local team file before imports: ${statSync(file).size} bytes, author "${authorLabel(current.author)}", ${current.stackDefaults.length + current.referenceCards.length + current.hardRules.length} shared items`);

// Preview must not change the local file.
const beforePreview = readFileSync(file, 'utf8');
const mayaPreview = previewTeamFromFile(current, mayaText);
const afterPreview = readFileSync(file, 'utf8');
check('preview does not change .vortex/team.json', beforePreview === afterPreview);
check('Maya preview parses', mayaPreview.ok, mayaPreview.ok ? '' : mayaPreview.reason);
if (mayaPreview.ok) {
  const stackEvent = mayaPreview.preview.events.find((event) => event.area === 'stack');
  console.log(`Preview Maya (no write): author "${authorLabel(mayaPreview.preview.incoming.author)}", conflict: ${stackEvent?.text ?? 'none'}`);
} else {
  console.log('Preview Maya failed.');
}
console.log('');

// Import Maya.
const mayaImport = importTeamFromFile(current, mayaText, '', file);
check('Maya import succeeds', mayaImport.ok, mayaImport.ok ? '' : mayaImport.reason);
if (!mayaImport.ok) {
  rmSync(tempDir, { recursive: true, force: true });
  process.exit(1);
}
current = mayaImport.team;
console.log('Import 1: Maya');
printEvents(mayaImport.events);
const mayaStackLine = stackLine(current);
const mayaOptions = teamStackOptions(current);
console.log(`  stack line: ${mayaStackLine}`);
console.log(`  stack options: ${mayaOptions.map((option) => `${option.name}${option.team ? ` (from ${authorLabel(option.team.author)})` : ''} [${option.stackId}]`).join('; ')}`);
console.log('');

const mayaCompiled = compileV2(session, 4, seedTasteProfile(), current);
const mayaBadPrompt = mayaCompiled.prompt.replace(
  '## Assumptions',
  '- Play a track \u{1F3B5}\n- Trusted by 10,000 happy users.\n- background: linear-gradient(#000, #fff)\n## Assumptions',
);
const mayaLintBase = lintPrompt(mayaCompiled.prompt, { cardName: selectedCardName, stackName: resolveTeamStack(selectedStackId, current).name, team: current });
const mayaLintBad = lintPrompt(mayaBadPrompt, { team: current });
console.log('Linter after Maya');
console.log(`  checks: ${mayaLintBase.checks}; base prompt failed: ${mayaLintBase.failed.length === 0 ? 'none' : mayaLintBase.failed.join(', ')}`);
console.log(`  team rules: ${mayaLintBase.rules.filter((rule) => rule.name.startsWith('team rule from ')).map((rule) => rule.name).join('; ') || 'none'}`);
console.log(`  bad prompt failed (${mayaLintBad.failed.length} checks): ${mayaLintBad.failed.map((id) => `${mayaLintBad.rules.find((rule) => rule.id === id)?.name ?? id} [${id}]`).join('; ')}`);
check('Maya linter has 15 checks', mayaLintBase.checks === 15, `got ${mayaLintBase.checks}`);
check('Maya bad prompt flags team rules', mayaLintBad.rules.filter((rule) => rule.name === 'team rule from Maya' && !rule.pass).length === 2);
console.log('');

// Import Dev into the same local session.
const beforeDev = readFileSync(file, 'utf8');
const devPreview = previewTeamFromFile(current, devText);
check('Dev preview does not change local file', beforeDev === readFileSync(file, 'utf8'));
check('Dev preview parses', devPreview.ok, devPreview.ok ? '' : devPreview.reason);
if (devPreview.ok) {
  const clashes = devPreview.preview.events.filter((event) => event.kind === 'clash' || event.kind === 'duplicate');
  console.log(`Preview Dev (no write): ${clashes.length} conflict events`);
  clashes.forEach((event) => console.log(`  [${event.kind}${event.winner ? ` | winner: ${event.winner}` : ''}] ${event.text}`));
} else {
  console.log('Preview Dev failed.');
}
const devImport = importTeamFromFile(current, devText, '', file);
check('Dev import succeeds', devImport.ok, devImport.ok ? '' : devImport.reason);
if (!devImport.ok) {
  rmSync(tempDir, { recursive: true, force: true });
  process.exit(1);
}
current = devImport.team;
console.log('Import 2: Dev');
printEvents(devImport.events);
const devStackLine = stackLine(current);
const devOptions = teamStackOptions(current);
console.log(`  stack line: ${devStackLine}`);
console.log(`  stack options: ${devOptions.map((option) => `${option.name}${option.team ? ` (from ${authorLabel(option.team.author)})` : ''} [${option.stackId}]`).join('; ')}`);
console.log('');

const devCompiled = compileV2(session, 4, seedTasteProfile(), current);
const devBadPrompt = devCompiled.prompt.replace(
  '## Assumptions',
  '- Play a track \u{1F3B5}\n- Trusted by 10,000 happy users.\n- background: linear-gradient(#000, #fff)\n## Assumptions',
);
const devLintBase = lintPrompt(devCompiled.prompt, { cardName: selectedCardName, stackName: resolveTeamStack(selectedStackId, current).name, team: current });
const devLintBad = lintPrompt(devBadPrompt, { team: current });
console.log('Linter after Dev');
console.log(`  checks: ${devLintBase.checks}; base prompt failed: ${devLintBase.failed.length === 0 ? 'none' : devLintBase.failed.join(', ')}`);
console.log(`  team rules: ${devLintBase.rules.filter((rule) => rule.name.startsWith('team rule from ')).map((rule) => rule.name).join('; ') || 'none'}`);
console.log(`  bad prompt failed (${devLintBad.failed.length} checks): ${devLintBad.failed.map((id) => `${devLintBad.rules.find((rule) => rule.id === id)?.name ?? id} [${id}]`).join('; ')}`);
check('Dev linter has 16 checks', devLintBase.checks === 16, `got ${devLintBase.checks}`);
check('Dev bad prompt still flags Maya emoji rule', devLintBad.rules.filter((rule) => rule.name === 'team rule from Maya' && !rule.pass).length === 1);
check('Dev bad prompt flags Dev rules', devLintBad.rules.filter((rule) => rule.name === 'team rule from Dev' && !rule.pass).length === 2);
check('Dev team rule names show Maya and Dev', devLintBase.rules.filter((rule) => rule.name === 'team rule from Maya').length === 1 && devLintBase.rules.filter((rule) => rule.name === 'team rule from Dev').length === 2);
console.log('');

// Explain the final merged file as plain JSON.
const finalRaw = readFileSync(file, 'utf8');
const finalTeam = JSON.parse(finalRaw);
console.log('Final .vortex/team.json');
console.log(finalRaw.trimEnd());
console.log('');
console.log('Final state:');
console.log(`  file author: ${authorLabel(finalTeam.author)}, date: ${finalTeam.date || 'not set'}, bytes: ${finalRaw.length}`);
console.log(`  stacks: ${finalTeam.stackDefaults.map((entry) => `${entry.name} (${entry.stackId}) from ${authorLabel(entry.author)}`).join('; ') || 'none'}`);
console.log(`  shared cards: ${finalTeam.referenceCards.map((entry) => `${entry.name} from ${authorLabel(entry.author)}`).join('; ') || 'none'}`);
console.log(`  hard rules: ${finalTeam.hardRules.map((entry) => `${entry.text} from ${authorLabel(entry.author)}`).join('; ') || 'none'}`);
console.log(`  stack line after both: ${devStackLine}`);
check('Maya stack clash won by Maya first', mayaImport.events.some((event) => event.area === 'stack' && event.kind === 'clash' && event.winner === 'Maya'));
check('New stack name added from Maya, then Dev clash won by Dev', mayaImport.events.some((event) => event.area === 'stack' && event.kind === 'clash' && event.name === 'Hosted Next.js app' && event.winner === 'Maya') && mayaImport.events.some((event) => event.area === 'stack' && event.kind === 'added' && event.name === 'Aurora web') && devImport.events.some((event) => event.area === 'stack' && event.kind === 'clash' && event.name === 'Aurora web' && event.winner === 'Dev'));
check('Shared card duplicate skipped for Dev, kept Maya author', finalTeam.referenceCards[0]?.author === 'Maya' && devImport.events.some((event) => event.area === 'card' && event.kind === 'duplicate'));
check('Team rule duplicate kept Maya, rule clash won by Dev', finalTeam.hardRules.find((rule) => rule.id === 'no-emoji')?.author === 'Maya' && finalTeam.hardRules.find((rule) => rule.id === 'no-fake-metrics')?.author === 'Dev' && devImport.events.some((event) => event.area === 'rule' && event.kind === 'clash' && event.winner === 'Dev'));
check('No taste, path or token leaked into team file', !/taste|token|api[_-]?key|sk-|\/tmp\/|\/workspace\//i.test(finalRaw));
check('Maya stack line names source and winner in one sentence', /Stack from Maya wins over your default\./.test(mayaStackLine) && !/Team default from|Builds with|Team wins/.test(mayaStackLine));
check('Dev stack line names source and winner in one sentence', /Stack from Dev wins over your default\./.test(devStackLine) && !/Team default from|Builds with|Team wins/.test(devStackLine));
check('Dev stack line uses Dev stack choice', resolveTeamStack(selectedStackId, current).stackId === 'hosted-web' && /Hosted Next\.js app\./.test(devStackLine));

console.log('');
console.log(`Eval checks: ${checks - failures.length} of ${checks} passed.`);
if (failures.length > 0) {
  console.log('Failures:');
  failures.forEach((failure) => console.log(`  ${failure}`));
  process.exitCode = 1;
} else {
  console.log('All comparisons shown above come from the real local files and compiled prompts.');
}
rmSync(tempDir, { recursive: true, force: true });
