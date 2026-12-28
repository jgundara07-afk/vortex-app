// Fixture proof generator for Gate 1 slice 2 turn 1 (music-library, booking-service,
// honest generic labels, non-software redirect, conflict fixtures, held-out paraphrases).
// Deterministic compiler output only. No model lane runs. These are fixtures, not live runs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PRECEDENCE_ORDER,
  beats,
  compileFlow,
  lintPromptText,
  measureEcho,
  normalizeAnswers,
  provenanceProblems,
  questionsFromConflicts,
} from '../src/compiler/index.ts';
import {
  BOOKING_ANSWERS,
  BOOKING_PICKS,
  CONFLICT_AMBIGUOUS_LOOK,
  CONFLICT_BAN_PAYMENTS,
  CONFLICT_BAN_PURPLE,
  CONFLICT_SCOPE_TIME,
  HELD_OUT,
  MUSIC_ANSWERS,
  MUSIC_PICKS,
} from '../tests/compiler-slice2.fixtures.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'docs', 'compiler-slice2');
mkdirSync(outDir, { recursive: true });
const write = (name, text) => {
  const target = join(outDir, name);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text, 'utf8');
};

// Same golden answers as scripts/compiler-slice1-proof.mjs and tests/compiler.test.ts.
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

const lines = [];
let failures = 0;
const pass = (name, ok, detail) => {
  if (!ok) failures += 1;
  lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
};

// 1. Golden learning-game rerun after the pack changes.
const golden = compileFlow({ idea: GOLDEN_ANSWERS.idea, answers: GOLDEN_ANSWERS });
const gp = golden.graph.outputs.promptMd;
const gAnswers = normalizeAnswers({ idea: GOLDEN_ANSWERS.idea, answers: GOLDEN_ANSWERS });
const gEcho = measureEcho(gp, gAnswers);
const goldenBanned = ['Galaxy Night', 'PlayStation', 'Space Grotesk', 'tactile star depth', 'starfield', 'storefront'].filter((t) => gp.toLowerCase().includes(t.toLowerCase()));
pass('golden/lint-pass', golden.lint.pass, `${golden.lint.checks.filter((c) => c.pass).length}/${golden.lint.checks.length} gates passed; blocking: ${golden.lint.blockingFailures.join(', ') || 'none'}`);
pass('golden/domain-learning-game', golden.graph.domainPackIds.join(',') === 'learning-game' && golden.graph.classification.shape === 'game', `domain=${golden.graph.classification.domain} shape=${golden.graph.classification.shape}`);
pass('golden/style-pixel', golden.graph.stylePackIds.join(',') === 'pixel-16bit', `style packs=${JSON.stringify(golden.graph.stylePackIds)}`);
pass('golden/echo-under-limit', gEcho.ratio < 0.25 && !gEcho.verbatimRun, `echo ratio=${gEcho.ratio}; verbatim run=${gEcho.verbatimRun || 'none'}`);
pass('golden/banned-terms-absent', goldenBanned.length === 0, `banned in prompt: ${goldenBanned.join(', ') || 'none'}`);
pass('golden/provenance', provenanceProblems(golden.graph.nodes, golden.graph.answers).length === 0, `${golden.graph.nodes.length} nodes; non-echo ${golden.graph.nodes.filter((n) => !n.echo).length}`);
pass('golden/conflict-scope-vs-timebox', golden.graph.conflicts.some((c) => c.id === 'scope-vs-timebox' && c.winner === 'timebox' && c.loser === 'domain-pack'), 'scope-vs-timebox winner=timebox loser=domain-pack');
pass('golden/questions-max-3', golden.graph.clarifyingQuestions.length <= 3, `${golden.graph.clarifyingQuestions.length} clarifying question(s)`);

// Gamed and blank regression from slice 1.
const gamed = lintPromptText(`${gp}\n\n## Padding\n\n${gAnswers.map((a) => `${a.text} ${a.text} ${a.text}`).join('\n\n')}`, gAnswers, { stylePackIds: ['pixel-16bit'], additive: true });
pass('golden/gamed-prompt-fails-echo', !gamed.pass && gamed.blockingFailures.includes('echo-ratio'), `gamed pass=${gamed.pass}; blocking=${gamed.blockingFailures.join(', ') || 'none'}`);
const blankAnswers = { ...GOLDEN_ANSWERS, who: '', features: '', look: '', success: '', antiVision: '', skill: '', time: '', name: '', anythingElseSpecific: '' };
const blank = compileFlow({ idea: GOLDEN_ANSWERS.idea, answers: blankAnswers });
pass('golden/blank-beginner-passes', blank.lint.pass, `${blank.lint.checks.filter((c) => c.pass).length}/${blank.lint.checks.length} gates passed; blocking: ${blank.lint.blockingFailures.join(', ') || 'none'}`);

// 2. Output artefacts for music, booking and honest generic paths.
const music = compileFlow({ idea: MUSIC_ANSWERS.idea, answers: MUSIC_ANSWERS, picks: MUSIC_PICKS });
const booking = compileFlow({ idea: BOOKING_ANSWERS.idea, answers: BOOKING_ANSWERS, picks: BOOKING_PICKS });
write('music/ARCHITECTURE.md', music.graph.outputs.architectureMd);
write('music/DESIGN.md', music.graph.outputs.designMd);
write('music/VORTEX-PROMPT.md', music.graph.outputs.promptMd);
write('music/INFERENCE.json', music.graph.outputs.inferenceJson);
write('booking/ARCHITECTURE.md', booking.graph.outputs.architectureMd);
write('booking/DESIGN.md', booking.graph.outputs.designMd);
write('booking/VORTEX-PROMPT.md', booking.graph.outputs.promptMd);
write('booking/INFERENCE.json', booking.graph.outputs.inferenceJson);

const cinema = HELD_OUT.find((f) => f.id === 'heldout-non-software-cinema');
const ceramics = HELD_OUT.find((f) => f.id === 'heldout-generic-ceramics');
const cinemaRun = compileFlow(cinema.input);
const ceramicsRun = compileFlow(ceramics.input);
write('non-software-cinema/VORTEX-PROMPT.md', cinemaRun.graph.outputs.promptMd);
write('non-software-cinema/INFERENCE.json', cinemaRun.graph.outputs.inferenceJson);
write('generic-ceramics/VORTEX-PROMPT.md', ceramicsRun.graph.outputs.promptMd);
write('generic-ceramics/INFERENCE.json', ceramicsRun.graph.outputs.inferenceJson);

// 3. Conflict fixtures with documented precedence.
const precedenceOk = JSON.stringify([...PRECEDENCE_ORDER]) === JSON.stringify(['safety-legal', 'explicit-ban', 'explicit-want', 'timebox', 'domain-pack', 'style-pack', 'model', 'taste']);
pass('conflict/precedence-order', precedenceOk, PRECEDENCE_ORDER.join(' > '));
const conflictRecords = {};
function recordRun(id, run) {
  conflictRecords[id] = run.graph.conflicts;
  for (const c of run.graph.conflicts) {
    if (c.resolved) pass(`conflict/${id}:${c.id}`, beats(c.winner, c.loser), `${c.winner} beats ${c.loser} (${c.resolution})`);
  }
}

// learning + game + sharing (golden)
recordRun('learning-game-sharing', golden);
pass('conflict/learning-game-sharing:composition', golden.graph.nodes.some((n) => n.id === 'share.seed-link') && golden.graph.nodes.some((n) => n.id === 'reward.additive-only') && golden.graph.nodes.some((n) => n.id === 'system.session-engine'), 'learning + game + share.seed-link + additive reward nodes present; no unresolved conflict');
pass('conflict/learning-game-sharing:no-open-questions', golden.graph.clarifyingQuestions.length === 0, `${golden.graph.clarifyingQuestions.length} questions`);

// booking + payments
recordRun('booking-payments', booking);
const payC = booking.graph.conflicts.find((c) => c.id === 'payments-want-vs-safety-legal');
pass('conflict/booking-payments:winner', Boolean(payC) && payC.winner === 'safety-legal' && payC.loser === 'explicit-want', payC ? `${payC.winner} beats ${payC.loser}` : 'missing');
const cardFields = booking.graph.architecture.entities.flatMap((e) => e.fields).filter((f) => /card(number|cvc|expiry|cvv|pan)|cardNumber|cvc|cvv|expiry/i.test(`${f.name} ${f.type}`));
pass('conflict/booking-payments:no-card-fields', cardFields.length === 0, `${cardFields.length} card-data fields; prompt hands off to provider hosted checkout: ${booking.graph.outputs.promptMd.includes('provider hosted checkout')}`);
pass('conflict/booking-payments:questions', booking.graph.clarifyingQuestions.length <= 3, `${booking.graph.clarifyingQuestions.length} clarifying question(s)`);

// explicit ban (no payments) vs booking domain pack
const banPay = compileFlow({ idea: CONFLICT_BAN_PAYMENTS.idea, answers: CONFLICT_BAN_PAYMENTS.answers, picks: BOOKING_PICKS });
recordRun('ban-payments-vs-booking', banPay);
const banPayC = banPay.graph.conflicts.find((c) => c.id === 'ban-payments-vs-booking-pack');
pass('conflict/ban-payments-vs-booking:winner', Boolean(banPayC) && banPayC.winner === 'explicit-ban' && banPayC.loser === 'domain-pack', banPayC ? `${banPayC.winner} beats ${banPayC.loser}` : 'missing');
pass('conflict/ban-payments-vs-booking:no-payment-surface', !banPay.graph.architecture.screens.some((s) => s.id === 'payments') && !banPay.graph.architecture.entities.some((e) => e.name === 'PaymentIntent') && !banPay.graph.outputs.promptMd.includes('Stripe hosted Checkout'), `screens=${banPay.graph.architecture.screens.length}; PaymentIntent absent; Stripe checkout absent`);
pass('conflict/ban-payments-vs-booking:lint', banPay.lint.pass, `${banPay.lint.checks.filter((c) => c.pass).length}/${banPay.lint.checks.length} gates`);

// explicit ban (no purple) vs pixel-16bit style pack
const banPurple = compileFlow({ idea: CONFLICT_BAN_PURPLE.idea, answers: CONFLICT_BAN_PURPLE.answers });
recordRun('ban-purple-vs-pixel-style', banPurple);
const purpleC = banPurple.graph.conflicts.find((c) => c.id === 'ban-color-purple');
pass('conflict/ban-purple-vs-pixel-style:winner', Boolean(purpleC) && purpleC.winner === 'explicit-ban' && purpleC.loser === 'style-pack', purpleC ? `${purpleC.winner} beats ${purpleC.loser}` : 'missing');
const purpleToken = banPurple.graph.design.tokens.find((t) => t.name === 'purple-rock');
const oldHex = ['#4B2E5F'];
const hexLeaks = oldHex.filter((h) => [banPurple.graph.outputs.promptMd, banPurple.graph.outputs.designMd, banPurple.graph.outputs.architectureMd].some((txt) => txt.includes(h)));
pass('conflict/ban-purple-vs-pixel-style:token-swapped', purpleToken?.hex === '#241B33' && hexLeaks.length === 0, `purple-rock=${purpleToken?.hex}; banned hex leaks=${hexLeaks.join(', ') || 'none'}`);
pass('conflict/ban-purple-vs-pixel-style:lint', banPurple.lint.pass, `${banPurple.lint.checks.filter((c) => c.pass).length}/${banPurple.lint.checks.length} gates`);

// scope versus time
const scopeTime = compileFlow({ idea: CONFLICT_SCOPE_TIME.idea, answers: CONFLICT_SCOPE_TIME.answers, picks: BOOKING_PICKS });
recordRun('scope-vs-time', scopeTime);
const timeC = scopeTime.graph.conflicts.find((c) => c.id === 'scope-vs-timebox');
pass('conflict/scope-vs-time:winner', Boolean(timeC) && timeC.winner === 'timebox' && timeC.loser === 'domain-pack', timeC ? `${timeC.winner} beats ${timeC.loser}` : 'missing');
pass('conflict/scope-vs-time:shrunk-plan', scopeTime.graph.architecture.screens.length === 7 && scopeTime.graph.architecture.screens.length < booking.graph.architecture.screens.length && scopeTime.graph.architecture.scope.later.length > 0, `${scopeTime.graph.architecture.screens.length} screens vs ${booking.graph.architecture.screens.length} full; ${scopeTime.graph.architecture.scope.later.length} later items`);
pass('conflict/scope-vs-time:lint', scopeTime.lint.pass, `${scopeTime.lint.checks.filter((c) => c.pass).length}/${scopeTime.lint.checks.length} gates`);

// ambiguous look: unresolved, one question; six unresolved conflicts cap at three questions.
const ambiguous = compileFlow({ idea: CONFLICT_AMBIGUOUS_LOOK.idea, answers: CONFLICT_AMBIGUOUS_LOOK.answers });
recordRun('ambiguous-look', ambiguous);
const ambC = ambiguous.graph.conflicts.find((c) => c.id === 'style-ambiguity');
pass('conflict/ambiguous-look:unresolved-one-question', Boolean(ambC) && !ambC.resolved && ambiguous.graph.clarifyingQuestions.length === 1, `${ambiguous.graph.clarifyingQuestions.length} question(s): ${ambiguous.graph.clarifyingQuestions.join(' | ')}`);
const synthetic = Array.from({ length: 6 }, (_, i) => ({ id: `q${i}`, topic: 'open question', winner: 'explicit-want', loser: 'taste', resolution: 'unresolved', resolved: false, question: `Question ${i + 1}?` }));
const capped = questionsFromConflicts(synthetic);
pass('conflict/questions-cap', capped.length === 3, `6 unresolved synthetic conflicts -> ${capped.length} questions (cap 3)`);
write('conflicts.json', `${JSON.stringify({ precedenceOrder: PRECEDENCE_ORDER, maxQuestions: 3, fixtures: conflictRecords, questions: { ambiguous: ambiguous.graph.clarifyingQuestions, syntheticCap: capped } }, null, 2)}\n`);

// 4. Held-out paraphrase fixtures (at least five non-golden mapped + at least two honest generic).
const heldOutRows = [];
for (const f of HELD_OUT) {
  const run = compileFlow(f.input);
  const g = run.graph;
  const checks = {
    domain: g.classification.domain === f.expectedDomain,
    shape: g.classification.shape === f.expectedShape,
    pack: g.domainPackIds.join(',') === f.expectedPack,
    generic: g.classification.genericFallback === f.expectedGeneric,
    redirect: Boolean(g.architecture.redirect?.length) === Boolean(f.expectRedirect),
    lint: run.lint.pass,
    provenance: provenanceProblems(g.nodes, g.answers).length === 0,
    label: f.expectedGeneric ? /no domain specificity claimed/i.test(g.outputs.promptMd) && /no domain specificity claimed/i.test(g.outputs.inferenceJson) : !/no domain specificity claimed/i.test(g.outputs.promptMd),
  };
  const ok = Object.values(checks).every(Boolean);
  const failed = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
  pass(`heldout/${f.id}`, ok, `domain=${g.classification.domain} shape=${g.classification.shape} packs=${g.domainPackIds.join(',')} generic=${g.classification.genericFallback} gates=${run.lint.checks.filter((c) => c.pass).length}/${run.lint.checks.length}${failed.length ? ` FAILED=${failed.join(',')}` : ''}`);
  heldOutRows.push({ id: f.id, label: f.label, expected: { domain: f.expectedDomain, shape: f.expectedShape, pack: f.expectedPack, generic: f.expectedGeneric, redirect: Boolean(f.expectRedirect) }, actual: { domain: g.classification.domain, shape: g.classification.shape, packs: g.domainPackIds, generic: g.classification.genericFallback, redirect: Boolean(g.architecture.redirect?.length), screens: g.architecture.screens.length, systems: g.architecture.systems.length, lintPass: run.lint.pass, gates: `${run.lint.checks.filter((c) => c.pass).length}/${run.lint.checks.length}`, promptWords: g.outputs.promptMd.split(/\s+/).filter(Boolean).length }, ok });
}
const mapped = HELD_OUT.length;
const genericCount = HELD_OUT.filter((f) => f.expectedGeneric).length;
pass('heldout/counts', mapped >= 5 && genericCount >= 2, `${HELD_OUT.length} fixtures mapped to an expected pack and shape: ${mapped - genericCount} to shipped packs, ${genericCount} on the honest generic path`);
write('heldout.json', `${JSON.stringify({ label: 'Held-out paraphrase fixtures. Deterministic compiler output, not live model runs.', rows: heldOutRows }, null, 2)}\n`);

// 5. Music and booking gate summaries.
pass('music/pack', music.graph.domainPackIds.join(',') === 'music-library' && music.lint.pass, `domain=${music.graph.classification.domain} shape=${music.graph.classification.shape}; ${music.lint.checks.filter((c) => c.pass).length}/${music.lint.checks.length} gates; screens=${music.graph.architecture.screens.length}; systems=${music.graph.architecture.systems.length}`);
pass('music/no-galaxy-brand', !/Galaxy Night|Space Grotesk/.test(music.graph.outputs.promptMd), `palette=${music.graph.design.paletteName}; Galaxy Night/Space Grotesk absent from prompt`);
pass('booking/pack', booking.graph.domainPackIds.join(',') === 'booking-service' && booking.lint.pass, `domain=${booking.graph.classification.domain} shape=${booking.graph.classification.shape}; ${booking.lint.checks.filter((c) => c.pass).length}/${booking.lint.checks.length} gates; screens=${booking.graph.architecture.screens.length}; systems=${booking.graph.architecture.systems.length}`);
pass('non-software/redirect', cinemaRun.lint.pass && cinemaRun.graph.architecture.screens.length === 0 && cinemaRun.graph.architecture.systems.length === 0 && /This is not a software idea\./.test(cinemaRun.graph.outputs.promptMd) && /no domain specificity claimed/i.test(cinemaRun.graph.outputs.promptMd) && /no domain specificity claimed/i.test(cinemaRun.graph.outputs.inferenceJson), `shape=${cinemaRun.graph.classification.shape}; screens=${cinemaRun.graph.architecture.screens.length}; systems=${cinemaRun.graph.architecture.systems.length}; redirect plan rows=${cinemaRun.graph.architecture.redirect?.length}; ${cinemaRun.lint.checks.filter((c) => c.pass).length}/${cinemaRun.lint.checks.length} gates`);
pass('unshipped/ceramics-generic', ceramicsRun.lint.pass && ceramicsRun.graph.classification.genericFallback && /no domain specificity claimed/i.test(ceramicsRun.graph.outputs.promptMd) && /no domain specificity claimed/i.test(ceramicsRun.graph.outputs.inferenceJson), `domain=${ceramicsRun.graph.classification.domain}; shape=${ceramicsRun.graph.classification.shape}; packs=${ceramicsRun.graph.domainPackIds.join(',')}; ${ceramicsRun.lint.checks.filter((c) => c.pass).length}/${ceramicsRun.lint.checks.length} gates`);

write('golden-gates.json', `${JSON.stringify({
  label: 'Fixture proof. Deterministic compiler output from the exact golden answers. No model lane ran.',
  golden: { lintPass: golden.lint.pass, checks: golden.lint.checks, blockingFailures: golden.lint.blockingFailures, classification: golden.graph.classification, domainPackIds: golden.graph.domainPackIds, stylePackIds: golden.graph.stylePackIds, conflicts: golden.graph.conflicts, clarifyingQuestions: golden.graph.clarifyingQuestions, promptWords: gp.split(/\s+/).filter(Boolean).length, echo: { ratio: gEcho.ratio, verbatimRun: gEcho.verbatimRun }, bannedInPrompt: goldenBanned, promptHash: golden.graph.outputs.promptHash, architectureHash: golden.graph.outputs.architectureHash },
  gamedPrompt: { pass: gamed.pass, blockingFailures: gamed.blockingFailures, failedChecks: gamed.checks.filter((c) => !c.pass).map((c) => c.id) },
  blankBeginner: { lintPass: blank.lint.pass, checksPassed: blank.lint.checks.filter((c) => c.pass).length, checksTotal: blank.lint.checks.length, blockingFailures: blank.lint.blockingFailures },
}, null, 2)}\n`);

const summary = {
  label: 'Fixture proof, Gate 1 slice 2 turn 1. Deterministic compiler output only. No model lane ran.',
  passed: lines.filter((l) => l.startsWith('PASS')).length,
  failed: failures,
  lines,
};
write('proof-lines.txt', `${lines.join('\n')}\n`);
write('summary.json', `${JSON.stringify(summary, null, 2)}\n`);
console.log(lines.join('\n'));
console.log(`\nRESULT: ${summary.passed} passed, ${failures} failed. Fixture proof only; no model lane ran.`);
process.exit(failures ? 1 : 0);
