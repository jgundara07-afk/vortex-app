// Gate 6 deterministic proof on the two real Avalanche briefs (regenerated in turn 2 after the campaign-outreach correction).
// Model lane is off: no model call is made. Nothing here is a live app run or a fixture shown as live.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDirections,
  compileFlow,
  lintPromptText,
  proAxesFor,
  SHIPPED_DOMAIN_PACKS,
  SHIPPED_STYLE_PACK_IDS,
  SHIPPED_STYLE_PACKS,
  STYLE_SPECS,
} from '../src/compiler/index.ts';
import { CORPUS_BRIEFS } from '../tests/compiler-gate5.fixtures.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(root, 'docs', 'evals', 'gate6');
mkdirSync(out, { recursive: true });
const LANE_LABEL = 'Built from Vortex rules. No model lane ran.';

const avalancheBrief = JSON.parse(readFileSync(join(root, 'docs', 'dogfood', 'avalanche', 'BRIEF.json'), 'utf8'));
const visualInput = { idea: avalancheBrief.answers.idea, answers: avalancheBrief.answers, name: avalancheBrief.name };
const realOutreach = CORPUS_BRIEFS.find((b) => b.id === 'avalanche-outreach');
if (!realOutreach || realOutreach.source !== 'real') throw new Error('avalanche-outreach real brief missing');

const briefs = [
  {
    key: 'avalanche-visual-prototype',
    name: 'Avalanche Visual Prototype (Gate 4 real brief, vault sources only)',
    source: 'real',
    sourceRef: 'docs/dogfood/avalanche/BRIEF.json; vault 00-INBOX/Avalanche Aesthetic.md, 02-PROJECTS-QUESTS/Avalanche Positioning.md, Avalanche Writer Skill.md, Freebuff messages/Avalanche Visual Prototype/PROMPT.md',
    input: visualInput,
  },
  {
    key: 'avalanche-outreach',
    name: realOutreach.name,
    source: 'real',
    sourceRef: realOutreach.sourceRef,
    input: realOutreach.input,
  },
];

function failedCheckIds(lint) {
  return lint.checks.filter((c) => !c.pass).map((c) => c.id);
}

const rows = briefs.map((brief) => {
  const compiled = compileFlow(brief.input);
  const { graph, lint } = compiled;
  const labelOk = graph.fidelity.modelLane === 'off' && graph.fidelity.label === LANE_LABEL && graph.outputs.promptMd.includes(LANE_LABEL) && graph.outputs.architectureMd.includes(LANE_LABEL);
  const screens = graph.architecture.screens.map((s) => s.name);
  const systems = graph.architecture.systems.map((s) => s.name);
  const { directions } = buildDirections(graph);
  const pro = proAxesFor(graph.design);
  const styleCheck = lint.checks.find((c) => c.id === 'style-obedience');
  return {
    key: brief.key,
    name: brief.name,
    source: brief.source,
    sourceRef: brief.sourceRef,
    lane: graph.fidelity.modelLane,
    laneLabel: graph.fidelity.label,
    labelOk,
    domain: graph.classification.domain,
    shape: graph.classification.shape,
    domainPackIds: graph.domainPackIds,
    stylePackIds: graph.stylePackIds,
    stylePackId: graph.design.packId,
    genericFallback: graph.classification.genericFallback,
    scaling: graph.scaling.label,
    tokens: graph.design.tokens.map((t) => ({ name: t.name, hex: t.hex })),
    maxUiColors: graph.design.maxUiColors ?? null,
    gates: { pass: lint.pass, passed: lint.passed, total: lint.checks.length, failed: failedCheckIds(lint) },
    styleObedience: styleCheck ? { pass: styleCheck.pass, detail: styleCheck.detail } : null,
    hashes: { promptHash: graph.outputs.promptHash, architectureHash: graph.outputs.architectureHash },
    screens,
    hasCampaignBoard: screens.includes('Campaign board'),
    hasNextActionQueue: screens.includes('Next-action queue'),
    hasFollowUpPlanner: screens.includes('Follow-up planner'),
    hasDraftApproval: screens.includes('Draft review and approval'),
    hasImportQueue: screens.includes('Import lists and drafts'),
    systemsIncludeDedupe: systems.some((name) => /dedupe/i.test(name)),
    directions: directions.map((d) => d.stylePackId),
    proAxes: pro.axes.map((a) => a.id),
    colourLimitAxis: pro.axes.find((a) => a.id === 'colour-limit')?.value ?? null,
  };
});

// Fourth-colour guard: both a prompt mutation and a 4-hex custom palette must fail style-obedience.
const base = compileFlow(visualInput);
const fourthHex = '#FF00FF';
const mutatedPrompt = `${base.graph.outputs.promptMd}\nFourth accent check: ${fourthHex}.\n`;
const mutatedLint = lintPromptText(mutatedPrompt, base.graph.answers, { stylePackIds: base.graph.stylePackIds });
const mutatedStyle = mutatedLint.checks.find((c) => c.id === 'style-obedience');
const paletteRun = compileFlow({ ...visualInput, paletteInput: { mode: 'custom-hex', value: '#EDE6D6 #121212 #1B4D6B #FF00FF' } });
const paletteStyle = paletteRun.lint.checks.find((c) => c.id === 'style-obedience');
const fourthColour = {
  promptMutation: { added: fourthHex, pass: mutatedStyle?.pass ?? true, detail: mutatedStyle?.detail ?? '' },
  fourHexPalette: { pass: paletteStyle?.pass ?? true, detail: paletteStyle?.detail ?? '' },
  guardWorks: mutatedStyle?.pass === false && paletteStyle?.pass === false,
};

// Library and Pro axes proof from the shared registries and the CLI command.
const cliOut = execFileSync(process.execPath, [join(root, 'bin', 'vortex.mjs'), 'packs', '--json'], { cwd: root, encoding: 'utf8', timeout: 40000 });
const cli = JSON.parse(cliOut.trim());
const library = {
  shippedDomainPacks: [...SHIPPED_DOMAIN_PACKS],
  shippedStylePackIds: [...SHIPPED_STYLE_PACK_IDS],
  shippedStylePacks: [...SHIPPED_STYLE_PACKS],
  deepStyleSpecCount: STYLE_SPECS.length,
  campaignOutreachInDomainList: SHIPPED_DOMAIN_PACKS.includes('campaign-outreach'),
  avalancheInkInStyleList: SHIPPED_STYLE_PACK_IDS.includes('avalanche-ink'),
  cliLane: cli.lane,
  cliLaneLabel: cli.laneLabel,
  cliHasCampaignOutreach: cli.domainPacks.some((p) => p.id === 'campaign-outreach'),
  cliHasAvalancheInk: cli.stylePacks.some((p) => p.id === 'avalanche-ink' && p.maxUiColors === 3),
  proAxisOnAvalanche: rows[0].proAxes.includes('colour-limit'),
  proAxisValue: rows[0].colourLimitAxis,
  proAxisHiddenOnGeneric: !proAxesFor(compileFlow(CORPUS_BRIEFS.find((b) => b.id === 'pipeline-job-search').input).graph.design).axes.some((a) => a.id === 'colour-limit'),
};

const results = {
  gate: 'Gate 6 turn 2 (campaign-outreach correction pass)',
  lane: 'off',
  laneLabel: LANE_LABEL,
  note: 'Deterministic compiler proof on real brief inputs only. No model lane ran; no app was built, served or run as proof here. Fixture-looking synthetic output is not shown as live.',
  realBriefs: rows,
  fourthColourGuard: fourthColour,
  libraryAndProAxes: library,
  campaignOutreachCorrection: {
    realFilesAttached: true,
    files: ['companies.csv', 'run.py', 'state/outbox.json', 'out/queue.csv', 'research/<slug>.json'],
    checked: 'Real gtm-outreach files were read as read-only reference in Gate 6 turn 2. Their shapes were mirrored in campaign-outreach: companies.csv columns, research JSON fields, 10-point score and sort, site and person dedupe, hand-edited outbox precedence, dry-run, 20-column queue.csv and queue.md footer.',
    remainingAssumption: 'profile/draft_template.md and profile/experience.md were not attached, so the mirrored shape and missing profile templates stay labelled assumption.campaign.gtm-shape. No real names, emails or drafts were copied.',
  },
};

writeFileSync(join(out, 'RESULTS.json'), `${JSON.stringify(results, null, 2)}\n`, 'utf8');

const md = [
  '# Gate 6 proof results (regenerated in turn 2)',
  '',
  `Lane: off. **${LANE_LABEL}**`,
  '',
  'Deterministic compiler output only. No model lane ran. No app was built, served or run as proof here. Both inputs are marked real briefs; no synthetic fixture is presented as live.',
  '',
  '## Real brief gate results',
  '',
  '| Real brief | Source | Domain / shape | Style | Scaling | Gates | Failed |',
  '|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.key} | ${r.source} (${r.sourceRef}) | ${r.domain} / ${r.shape} | ${r.stylePackId} (${r.tokens.map((t) => t.hex).join(', ')}) | ${r.scaling} | **${r.gates.pass ? 'PASS' : 'FAIL'} ${r.gates.passed}/${r.gates.total}** | ${r.gates.failed.length ? r.gates.failed.join(', ') : 'none'} |`),
  '',
  ...rows.flatMap((r) => [
    `### ${r.key}`,
    '',
    `- Name: ${r.name}`,
    `- Packs: domain ${r.domainPackIds.join(', ')}; style ${r.stylePackIds.join(', ')}; generic fallback: ${r.genericFallback}`,
    `- Gates: ${r.gates.pass ? 'PASS' : 'FAIL'} ${r.gates.passed}/${r.gates.total}; failed: ${r.gates.failed.length ? r.gates.failed.join(', ') : 'none'}`,
    `- Label in prompt and architecture: ${r.labelOk ? 'present' : 'MISSING'} (${r.laneLabel})`,
    `- Screens: ${r.screens.join('; ')}`,
    `- Has campaign board / next-action queue / follow-up planner / draft approval / import queue: ${r.hasCampaignBoard} / ${r.hasNextActionQueue} / ${r.hasFollowUpPlanner} / ${r.hasDraftApproval} / ${r.hasImportQueue}`,
    `- Style obedience: ${r.styleObedience?.pass ? 'PASS' : 'FAIL'} — ${r.styleObedience?.detail ?? 'missing'}`,
    `- Directions: ${r.directions.join(', ')}; Pro axes: ${r.proAxes.join(', ')}; UI colour limit axis: ${r.colourLimitAxis ? r.colourLimitAxis.join('; ') : 'not shown'}`,
    `- Hashes: prompt ${r.hashes.promptHash}; architecture ${r.hashes.architectureHash}`,
    '',
  ]),
  '## Fourth colour must fail style-obedience',
  '',
  `- Prompt mutation adding ${fourthColour.promptMutation.added}: ${fourthColour.promptMutation.pass ? 'PASS (WRONG)' : 'FAIL as required'} — ${fourthColour.promptMutation.detail}`,
  `- Four-hex custom palette: ${fourthColour.fourHexPalette.pass ? 'PASS (WRONG)' : 'FAIL as required'} — ${fourthColour.fourHexPalette.detail}`,
  `- Guard works in both paths: ${fourthColour.guardWorks ? 'yes' : 'NO'}`,
  '',
  '## Library lists and Pro axes',
  '',
  `- Domain packs (${library.shippedDomainPacks.length}): ${library.shippedDomainPacks.join(', ')}`,
  `- Style packs (${library.shippedStylePackIds.length}): ${library.shippedStylePackIds.join(', ')}; deep specs: ${library.deepStyleSpecCount}`,
  `- CLI \`vortex packs --json\`: lane ${library.cliLane}; label ${library.cliLaneLabel}; campaign-outreach present: ${library.cliHasCampaignOutreach}; avalanche-ink present with 3-colour limit: ${library.cliHasAvalancheInk}`,
  `- Pro axis on avalanche-ink: colour-limit ${library.proAxisOnAvalanche ? 'shown' : 'MISSING'} (${library.proAxisValue?.join('; ') ?? 'none'}); hidden on generic app: ${library.proAxisHiddenOnGeneric ? 'yes' : 'NO'}`,
  '',
  '## Campaign-outreach correction',
  '',
  `- Real files attached and read as reference: ${results.campaignOutreachCorrection.files.join(', ')}.`,
  `- Checked: ${results.campaignOutreachCorrection.checked}`,
  `- Remaining assumption: ${results.campaignOutreachCorrection.remainingAssumption}`,
  '',
  '## Not proven',
  '',
  '- Gates are self-checks; a green gate is not proof that an app is good, buildable or useful.',
  '- The compiler is not proven. Gate 0 still needs Jatin\'s Windows laptop.',
  '',
].join('\n');
writeFileSync(join(out, 'RESULTS.md'), md, 'utf8');

console.log(`Gate 6 proof written: ${rows.map((r) => `${r.key}=${r.gates.pass ? 'PASS' : 'FAIL'} ${r.gates.passed}/${r.gates.total} domain=${r.domainPackIds.join(',')} style=${r.stylePackIds.join(',')}`).join(' | ')}`);
console.log(`fourth colour guard: ${fourthColour.guardWorks ? 'works' : 'BROKEN'}; library: ${library.campaignOutreachInDomainList && library.avalancheInkInStyleList && library.cliHasCampaignOutreach && library.cliHasAvalancheInk && library.proAxisOnAvalanche ? 'ok' : 'BROKEN'}`);
if (rows.some((r) => !r.gates.pass || !r.labelOk || r.genericFallback) || !fourthColour.guardWorks || !library.campaignOutreachInDomainList || !library.avalancheInkInStyleList || !library.cliHasCampaignOutreach || !library.cliHasAvalancheInk || !library.proAxisOnAvalanche) process.exit(1);
