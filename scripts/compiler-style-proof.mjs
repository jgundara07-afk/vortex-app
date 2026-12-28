// Fixture proof generator for Gate 1 slice 2 turn 2: the twelve deep style packs.
// Deterministic compiler output only. No model lane runs. Reference records are fixtures.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  STYLE_SPECS,
  SHIPPED_STYLE_PACK_IDS,
  buildStylePack,
  chooseStylePack,
  compileFlow,
  normalizeAnswers,
  provenanceProblems,
  styleSpecById,
} from '../src/compiler/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'docs', 'compiler-slice2', 'styles');
mkdirSync(outDir, { recursive: true });

const CUES = {
  'red-black-beige': 'red, black and beige museum reliquary',
  'analog-hardware': 'analog synth panel with knobs',
  'editorial-paper': 'editorial paper magazine look',
  'dark-calm': 'dark calm night look',
  'bright-playful': 'bright playful and cheerful',
  'brutalist': 'brutalist poster with raw concrete',
  'minimal-utility': 'minimal utility scandinavian calm',
  'cinematic': 'cinematic widescreen film noir',
  'handmade': 'handmade craft paper workshop',
  'retro-computer': 'retro computer beige desktop',
  'swiss-editorial': 'swiss editorial grid poster',
  'avalanche-ink': 'black-ink, weathered-print, goggles, maximum three UI colors',
};

const lines = [];
let failures = 0;
const pass = (name, ok, detail) => {
  if (!ok) failures += 1;
  lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
};

const write = (name, text) => {
  const target = join(outDir, name);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text, 'utf8');
};

pass('style/count', SHIPPED_STYLE_PACK_IDS.length === 13 && STYLE_SPECS.length === 12, `13 shipped: pixel-16bit + ${STYLE_SPECS.length} deep packs (${SHIPPED_STYLE_PACK_IDS.slice(1).join(', ')})`);
pass('style/red-black-beige-present', SHIPPED_STYLE_PACK_IDS.includes('red-black-beige') && /red/i.test(styleSpecById('red-black-beige')?.aestheticName ?? ''), `${styleSpecById('red-black-beige')?.name}: palette ${styleSpecById('red-black-beige')?.paletteName}`);

const pixel = buildStylePack('pixel-16bit');
pass('style/pixel-16bit', pixel.paletteName === 'Cavern Kingdom (pixel-16bit, limited)' && pixel.typography[0].font === 'Press Start 2P', `pixel pack unchanged: ${pixel.paletteName}, ${pixel.typography[0].font}`);

const dark = buildStylePack('dark-calm');
const darkTokens = Object.fromEntries(dark.tokens.map((t) => [t.name, t.hex]));
pass('style/dark-calm-galaxy-tokens', darkTokens.ground === '#0B0B10' && darkTokens.accent === '#A855F7' && dark.typography[0].font === 'Space Grotesk', `dark-calm keeps Galaxy Night tokens: ground ${darkTokens.ground}, ink ${darkTokens.ink}, accent ${darkTokens.accent}, ${dark.typography[0].font}`);

const rows = [];
for (const spec of STYLE_SPECS) {
  const cue = CUES[spec.id];
  const design = buildStylePack(spec.id);
  const input = { idea: spec.evalBrief.brief, answers: { idea: spec.evalBrief.brief, who: 'me', features: 'clear core actions and a saved list', look: cue, success: 'the core task works end to end and survives a reload', antiVision: 'no filler', skill: 'Beginner', time: 'one day', anythingElseSpecific: '' } };
  const run = compileFlow(input);
  const g = run.graph;
  const designMd = g.outputs.designMd;
  const promptMd = g.outputs.promptMd;
  const checks = {
    selected: g.stylePackIds[0] === spec.id && g.design.packId === spec.id,
    explicitNode: g.nodes.some((n) => n.id === `look.${spec.id}` && n.source === 'explicit'),
    packNode: g.nodes.some((n) => n.id === 'style.pack' && n.source === 'style-pack' && n.packRule === `${spec.id}:aesthetic`),
    lint: run.lint.pass,
    provenance: provenanceProblems(g.nodes, g.answers).length === 0,
    references: design.references.length >= 3 && design.references.every((r) => /reference record/.test(r.role) && /Do not copy/i.test(r.doNotClone)),
    tokens: (spec.maxUiColors ? design.tokens.length === spec.maxUiColors : design.tokens.length >= 4) && design.contrastPairs.filter((p) => !/large|non-text|below 4\.5/i.test(p.use)).every((p) => parseFloat(p.ratio) >= 4.5),
    typeRoles: ['Display', 'Body', 'Label'].every((role) => design.typography.some((t) => t.role === role && t.font && t.licence)),
    layoutMaterialMotion: design.layout.length >= 2 && design.material.length >= 2 && design.motion.length >= 2 && design.effects.length >= 1 && design.sound.length >= 1,
    bans: design.bans.length >= 2,
    compatConflicts: (design.compatConflicts?.length ?? 0) >= 2 && designMd.includes('## Compatibility conflicts') && promptMd.includes('Compatibility conflicts:'),
    screenshotCheck: design.screenshotChecks.length >= 3 && /1440/.test(design.screenshotChecks.join(' ')) && /375/.test(design.screenshotChecks.join(' ')) && designMd.includes('## Screenshot checks'),
    evalBrief: Boolean(design.evalBrief?.id) && design.evalBrief?.id === spec.evalBrief.id && designMd.includes('## Eval brief') && designMd.includes(spec.evalBrief.id),
    promptRequired: spec.required.every((term) => promptMd.toLowerCase().includes(term.toLowerCase())),
  };
  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
  const ok = failed.length === 0;
  pass(`style/${spec.id}`, ok, `cue="${cue}" -> pack ${g.stylePackIds[0]}; tokens=${design.tokens.length}; body contrast pairs ok; refs=${design.references.length}; bans=${design.bans.length}; compat=${design.compatConflicts?.length}; checks=${design.screenshotChecks.length}; eval=${design.evalBrief?.id}; gates=${run.lint.checks.filter((c) => c.pass).length}/${run.lint.checks.length}${failed.length ? ` FAILED=${failed.join(',')}` : ''}`);
  write(`${spec.id}/DESIGN.md`, designMd);
  write(`${spec.id}/VORTEX-PROMPT.md`, promptMd);
  write(`${spec.id}/INFERENCE.json`, g.outputs.inferenceJson);
  rows.push({
    id: spec.id,
    name: spec.name,
    palette: design.paletteName,
    fonts: design.typography.map((t) => `${t.role}: ${t.font}`),
    tokens: design.tokens.map((t) => ({ name: t.name, hex: t.hex })),
    contrastPairs: design.contrastPairs.map((p) => `${p.pair} ${p.ratio}`),
    references: design.references.map((r) => ({ name: r.name, role: r.role, doNotClone: r.doNotClone })),
    counts: { layout: design.layout.length, material: design.material.length, motion: design.motion.length, effects: design.effects.length, sound: design.sound.length, bans: design.bans.length, compatConflicts: design.compatConflicts?.length ?? 0, screenshotChecks: design.screenshotChecks.length },
    bans: design.bans,
    compatConflicts: design.compatConflicts,
    screenshotChecks: design.screenshotChecks,
    evalBrief: design.evalBrief,
    evalRun: { domainPack: g.domainPackIds[0], stylePack: g.stylePackIds[0], gates: `${run.lint.checks.filter((c) => c.pass).length}/${run.lint.checks.length}`, lintPass: run.lint.pass, promptWords: promptMd.split(/\s+/).filter(Boolean).length },
    fixtureNote: 'Reference records and eval brief are fixtures. Deterministic compiler output. No model lane ran.',
  });
}

// Selection fixtures: negation, ambiguity fallback and pixel precedence.
const neg = compileFlow({ idea: 'a todo tracker', answers: { idea: 'a todo tracker', look: 'not brutalist, calm minimal utility', who: 'me', features: 'tasks', success: 'works', antiVision: 'none', skill: 'Beginner', time: 'one day' } });
pass('style/negation', neg.graph.stylePackIds[0] === 'minimal-utility' && neg.lint.pass, `"not brutalist, calm minimal utility" -> ${neg.graph.stylePackIds[0]}`);
const amb = compileFlow({ idea: 'a simple todo tracker', answers: { idea: 'a simple todo tracker', look: 'not sure, whatever works', who: 'me', features: 'tasks', success: 'works', antiVision: 'none', skill: 'Beginner', time: 'one day' } });
pass('style/ambiguous-default', amb.graph.stylePackIds[0] === 'default-clean' && amb.graph.conflicts.some((c) => c.id === 'style-ambiguity' && !c.resolved) && amb.graph.clarifyingQuestions.length === 1, `unknown look -> default-clean, 1 clarifying question`);
const pix = compileFlow({ idea: 'a pixel art quiz game about space', answers: { idea: 'a pixel art quiz game about space', look: 'pixel art, like a SNES game, but dark and cinematic', who: 'me', features: 'quiz rounds', success: 'works', antiVision: 'no filler', skill: 'Beginner', time: 'one day' } });
pass('style/pixel-wins', pix.graph.stylePackIds[0] === 'pixel-16bit' && pix.lint.pass, `explicit pixel intent beats cinematic words -> ${pix.graph.stylePackIds[0]}`);
const emptyLook = normalizeAnswers({ idea: 'a todo tracker', answers: { idea: 'a todo tracker' } });
pass('style/no-cue-default', chooseStylePack(emptyLook).packId === 'default-clean', `no style cue -> ${chooseStylePack(emptyLook).packId}`);

// Golden regression: still pixel-16bit, 28/28 gates, no banned defaults.
const GOLDEN = {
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
const golden = compileFlow({ idea: GOLDEN.idea, answers: GOLDEN });
pass('golden/after-style-packs', golden.lint.pass && golden.graph.stylePackIds[0] === 'pixel-16bit', `style=${golden.graph.stylePackIds[0]}; ${golden.lint.checks.filter((c) => c.pass).length}/${golden.lint.checks.length} gates; blocking: ${golden.lint.blockingFailures.join(', ') || 'none'}`);

write('style-packs.json', `${JSON.stringify({
  label: 'Gate 1 slice 2 turn 2 style packs. Deterministic compiler output only. No model lane ran. Reference records and eval briefs are fixtures, not live lookups.',
  count: { shipped: SHIPPED_STYLE_PACK_IDS.length, pixelPlusSpecs: [SHIPPED_STYLE_PACK_IDS[0], ...STYLE_SPECS.map((s) => s.id)] },
  selectionFixtures: { negation: neg.graph.stylePackIds[0], ambiguous: amb.graph.stylePackIds[0], pixelWins: pix.graph.stylePackIds[0], noCue: chooseStylePack(emptyLook).packId },
  golden: { stylePack: golden.graph.stylePackIds[0], lintPass: golden.lint.pass, gates: `${golden.lint.checks.filter((c) => c.pass).length}/${golden.lint.checks.length}` },
  packs: rows,
}, null, 2)}\n`);

write('proof-lines-styles.txt', `${lines.join('\n')}\n`);
write('styles-summary.json', `${JSON.stringify({ passed: lines.filter((l) => l.startsWith('PASS')).length, failed: failures, lines }, null, 2)}\n`);
console.log(lines.join('\n'));
console.log(`\nRESULT: ${lines.filter((l) => l.startsWith('PASS')).length} passed, ${failures} failed. Fixture proof only; no model lane ran.`);
process.exit(failures ? 1 : 0);
