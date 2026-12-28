// Fixture proof generator for Gate 1 slice 1 (compiler core). Deterministic, no model lane.
// Writes the golden learning-game outputs and gate results to docs/compiler-slice1/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFlow, lintPromptText, measureEcho, normalizeAnswers } from '../src/compiler/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'docs', 'compiler-slice1');
mkdirSync(outDir, { recursive: true });

// Jatin's exact learning-game answers from GOLDEN-LEARNING-GAME-PROMPT.md source answers section.
const GOLDEN_ANSWERS = {
  idea: 'a video game that can teach me anything really easily and fun.',
  build: 'a video game that can teach me anything really easily and fun.',
  who: 'me and other students who have a hard time studying hard things.',
  features: 'get me excited and happy to play, make it easy to study in small segments, reward good results without penalizing bad ones, purely additive not subtractive, think Krillion as the perfect example.',
  look: 'simple, pixel art, Super Nintendo or Sega Genesis peak.',
  success: 'teaches anything easily and fun, looks appealing and aesthetic, shareable with friends, catchy theme or idea.',
  antiVision: 'no filler.',
  skill: 'Beginner.',
  time: 'one day.',
  name: '',
  anythingElseSpecific: 'studying data science, AI engineering, consulting, and chromatic music theory; browser on desktop and phone; data saved on this device to start.',
};

// The picks the old app produced for this idea: PlayStation-class card, Galaxy Night, Space Grotesk, star depth.
const OLD_WRONG_PICKS = {
  cardId: 'linear', cardName: 'Linear', fontId: 'space-grotesk', fontName: 'Space Grotesk',
  fontPairing: 'Space Grotesk + IBM Plex Mono', paletteId: 'galaxy-night', paletteName: 'Galaxy Night',
  materialName: 'Tactile star depth', compositionId: 'column', motionId: 'standard',
  tasteIds: ['unslop', 'impeccable', 'dimensional-drawing'],
};

const golden = compileFlow({ idea: GOLDEN_ANSWERS.idea, answers: GOLDEN_ANSWERS, picks: OLD_WRONG_PICKS });
const blankAnswers = { ...GOLDEN_ANSWERS, who: '', features: '', look: '', success: '', antiVision: '', skill: '', time: '', name: '', anythingElseSpecific: '' };
const blank = compileFlow({ idea: GOLDEN_ANSWERS.idea, answers: blankAnswers, picks: OLD_WRONG_PICKS });

const write = (name, text) => writeFileSync(join(outDir, name), text, 'utf8');
write('ARCHITECTURE.md', golden.graph.outputs.architectureMd);
write('DESIGN.md', golden.graph.outputs.designMd);
write('VORTEX-PROMPT.md', golden.graph.outputs.promptMd);
write('INFERENCE.json', golden.graph.outputs.inferenceJson);
write('ARCHITECTURE.blank-assumptions.md', blank.graph.outputs.architectureMd);

const banned = ['Galaxy Night', 'PlayStation', 'Space Grotesk', 'tactile star depth', 'starfield', 'storefront'];
const prompt = golden.graph.outputs.promptMd;
const answers = normalizeAnswers({ idea: GOLDEN_ANSWERS.idea, answers: GOLDEN_ANSWERS });
const echo = measureEcho(prompt, answers);
const gamed = lintPromptText(`${prompt}\n\n## Padding\n\n${answers.map((a) => `${a.text} ${a.text} ${a.text}`).join('\n\n')}`, answers, { stylePackIds: ['pixel-16bit'], additive: true });

const gates = {
  label: 'Fixture proof. Deterministic compiler output from the exact golden answers. No live model lane ran.',
  fixture: 'tests/compiler.test.ts GOLDEN_ANSWERS (same as scripts/compiler-slice1-proof.mjs)',
  golden: {
    classification: golden.graph.classification,
    domainPackIds: golden.graph.domainPackIds,
    stylePackIds: golden.graph.stylePackIds,
    nodeCount: golden.graph.nodes.length,
    nonEchoNodes: golden.graph.nodes.filter((n) => n.kind !== 'echo').length,
    echoNodeIds: golden.graph.nodes.filter((n) => n.kind === 'echo').map((n) => n.id),
    assumptions: golden.graph.assumptions.map((n) => ({ id: n.id, value: n.value, editable: n.editable, source: n.source, status: n.status })),
    lint: { pass: golden.lint.pass, blockingFailures: golden.lint.blockingFailures, checks: golden.lint.checks },
    faithfulLabel: golden.graph.fidelity.label,
    architectureHash: golden.graph.outputs.architectureHash,
    promptHash: golden.graph.outputs.promptHash,
    promptWords: prompt.split(/\s+/).filter(Boolean).length,
    echo: { ratio: echo.ratio, verbatimRun: echo.verbatimRun, repeatedShingle: echo.repeatedShingle },
    bannedInPrompt: banned.filter((term) => prompt.toLowerCase().includes(term.toLowerCase())),
    words: { architecture: golden.graph.outputs.architectureMd.split(/\s+/).length, design: golden.graph.outputs.designMd.split(/\s+/).length, prompt: prompt.split(/\s+/).length, inferenceJson: golden.graph.outputs.inferenceJson.length },
  },
  gamedPrompt: { pass: gamed.pass, blockingFailures: gamed.blockingFailures, failedChecks: gamed.checks.filter((c) => !c.pass).map((c) => c.id) },
  blankBeginner: {
    lintPass: blank.lint.pass,
    checksPassed: blank.lint.checks.filter((c) => c.pass).length,
    checksTotal: blank.lint.checks.length,
    blockingFailures: blank.lint.blockingFailures,
    assumptions: blank.graph.assumptions.map((n) => ({ id: n.id, label: n.label, value: n.value, source: n.source, editable: n.editable })),
    label: blank.graph.fidelity.label,
  },
};
write('gates.json', `${JSON.stringify(gates, null, 2)}\n`);

console.log(JSON.stringify({
  goldenPass: golden.lint.pass,
  checks: `${golden.lint.checks.filter((c) => c.pass).length}/${golden.lint.checks.length}`,
  blocking: golden.lint.blockingFailures,
  promptWords: gates.golden.promptWords,
  echo: echo.ratio,
  bannedInPrompt: gates.golden.bannedInPrompt,
  gamedPass: gamed.pass,
  gamedFailed: gates.gamedPrompt.failedChecks,
  blankPass: blank.lint.pass,
  blankChecks: `${gates.blankBeginner.checksPassed}/${gates.blankBeginner.checksTotal}`,
  blankBlocking: blank.lint.blockingFailures,
}, null, 2));
