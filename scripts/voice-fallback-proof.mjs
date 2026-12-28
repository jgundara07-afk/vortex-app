// Gate 6 turn 2 deterministic proof of the typed/paste voice fallback on the real Avalanche brief.
// No microphone, no speech model, no network and no model lane are used here.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanupTranscript, mergeTranscript } from '../src/v2/voice.ts';
import { compileFlow, mergeDumpIntoAnswers, parseDump } from '../src/compiler/index.ts';
import { LOCAL_VOICE_LABEL, LOCAL_VOICE_UNAVAILABLE, PERMISSION_LABEL } from '../src/v2/localVoice.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(root, 'docs', 'evals', 'gate6');
mkdirSync(out, { recursive: true });
const LANE_LABEL = 'Built from Vortex rules. No model lane ran.';

const brief = JSON.parse(readFileSync(join(root, 'docs', 'dogfood', 'avalanche', 'BRIEF.json'), 'utf8'));
const rawDump = String(brief.dump);
// The same helper the voice fallback uses when the person clicks "Use these words".
const pasted = mergeTranscript('', rawDump);
const cleaned = cleanupTranscript(rawDump);
const parsed = parseDump(pasted);
const merged = mergeDumpIntoAnswers(brief.answers, parsed);
const answers = { ...brief.answers, ...merged.answers };
const { graph, lint } = compileFlow({
  idea: answers.idea,
  answers,
  name: brief.name,
  dump: pasted,
});
const labelOk =
  graph.fidelity.modelLane === 'off' &&
  graph.fidelity.label === LANE_LABEL &&
  graph.outputs.promptMd.includes(LANE_LABEL) &&
  graph.outputs.architectureMd.includes(LANE_LABEL);
const result = {
  gate: 'Gate 6 turn 2 voice fallback proof',
  lane: 'off',
  laneLabel: LANE_LABEL,
  microphonePath: 'unproven: no real local speech model or microphone was used',
  localSpeechLabels: {
    activeLocalLabel: LOCAL_VOICE_LABEL,
    unavailableNote: LOCAL_VOICE_UNAVAILABLE,
    permissionLabel: PERMISSION_LABEL,
  },
  fallback: {
    rawDumpLength: rawDump.length,
    mergedSameAsCleanup: pasted === cleaned,
    parsedFillIds: parsed.fills.map((f) => f.answerId),
    fillsApplied: merged.applied.map((f) => f.answerId),
    resultLength: pasted.length,
  },
  compile: {
    domainPackIds: graph.domainPackIds,
    stylePackIds: graph.stylePackIds,
    stylePackId: graph.design.packId,
    maxUiColors: graph.design.maxUiColors ?? null,
    gates: { pass: lint.pass, passed: lint.passed, total: lint.checks.length, failed: lint.checks.filter((c) => !c.pass).map((c) => c.id) },
    labelOk,
    promptHash: graph.outputs.promptHash,
    architectureHash: graph.outputs.architectureHash,
  },
  note: 'Drives the same paste/merge helpers as VoiceField on the real Avalanche dump. The browser proof in Gate 6 turn 2 report covers the actual fallback UI; microphone and model path remain unproven.',
};
writeFileSync(join(out, 'VOICE-FALLBACK.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
const md = [
  '# Gate 6 turn 2 voice fallback proof',
  '',
  `Lane: off. **${LANE_LABEL}**`,
  '',
  '- Real brief: `docs/dogfood/avalanche/BRIEF.json` (Avalanche Visual Prototype).',
  '- Path tested: typed/paste fallback using the same `mergeTranscript` / `cleanupTranscript` and `parseDump` helpers as `VoiceField`.',
  `- Local speech label: ${LOCAL_VOICE_LABEL}`,
  `- Unavailable note: ${LOCAL_VOICE_UNAVAILABLE}`,
  `- Parsed fills: ${result.fallback.parsedFillIds.join(', ')} (${result.fallback.parsedFillIds.length} of 9).`,
  `- Gates: ${result.compile.gates.pass ? 'PASS' : 'FAIL'} ${result.compile.gates.passed}/${result.compile.gates.total}; failed: ${result.compile.gates.failed.length ? result.compile.gates.failed.join(', ') : 'none'}.`,
  `- Packs: domain ${result.compile.domainPackIds.join(', ')}; style ${result.compile.stylePackIds.join(', ')}; UI colour limit: ${result.compile.maxUiColors ?? 'none'}.`,
  `- Label in prompt and architecture: ${result.compile.labelOk ? 'present' : 'MISSING'} (${LANE_LABEL}).`,
  `- Hashes: prompt ${result.compile.promptHash}; architecture ${result.compile.architectureHash}.`,
  '',
  '## Not proven',
  '',
  '- Microphone permission and real local speech-to-text remain unproven: no local speech model ran and no microphone was used.',
  '- The compiler is not proven. Gate 0 still needs Jatin\'s Windows laptop.',
  '',
].join('\n');
writeFileSync(join(out, 'VOICE-FALLBACK.md'), md, 'utf8');
console.log(`Voice fallback proof: fills=${result.fallback.parsedFillIds.length}/9 gates=${result.compile.gates.passed}/${result.compile.gates.total} domain=${result.compile.domainPackIds.join(',')} style=${result.compile.stylePackIds.join(',')} label=${result.compile.labelOk ? 'ok' : 'MISSING'}`);
if (!result.compile.gates.pass || !result.compile.labelOk || result.compile.domainPackIds[0] !== 'campaign-outreach' || !result.compile.stylePackIds.includes('avalanche-ink')) process.exit(1);
