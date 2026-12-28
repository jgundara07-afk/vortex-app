// Gate 1 slice 2 turn 1 tests: music-library pack, booking-service pack, honest generic
// labels, non-software redirect, conflict precedence fixtures, held-out paraphrases and
// golden heading coverage. Fixture proof only: no model lane runs.
import { describe, expect, it } from 'vitest';
import {
  ECHO_LIMIT,
  MAX_CLARIFYING_QUESTIONS,
  PRECEDENCE_ORDER,
  beats,
  classify,
  compileFlow,
  isNonSoftware,
  normalizeAnswers,
  provenanceProblems,
  questionsFromConflicts,
  measureEcho,
  extractSignals,
  PROMPT_HEADINGS,
  type CompileInput,
  type ConflictRecord,
} from '../src/compiler/index.ts';
import {
  BOOKING_ANSWERS,
  BOOKING_PICKS,
  MUSIC_PICKS,
  CONFLICT_AMBIGUOUS_LOOK,
  CONFLICT_BAN_PAYMENTS,
  CONFLICT_BAN_PURPLE,
  CONFLICT_SCOPE_TIME,
  HELD_OUT,
  MUSIC_ANSWERS,
} from './compiler-slice2.fixtures.ts';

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

const goldenInput = (): CompileInput => ({ idea: GOLDEN_ANSWERS.idea, answers: GOLDEN_ANSWERS });

function sectionBody(promptMd: string, heading: string): string {
  const start = promptMd.indexOf(heading);
  if (start < 0) return '';
  const rest = promptMd.slice(start + heading.length);
  const next = rest.search(/\n# /);
  return next < 0 ? rest : rest.slice(0, next);
}

describe('Gate 1 slice 2: golden regression after pack changes', () => {
  it('reruns the golden learning-game answers and all gates still pass', () => {
    const { graph, lint } = compileFlow(goldenInput());
    expect(graph.classification.domain).toBe('learning-game');
    expect(graph.domainPackIds).toEqual(['learning-game']);
    expect(graph.stylePackIds).toEqual(['pixel-16bit']);
    expect(lint.pass).toBe(true);
    expect(lint.blockingFailures).toEqual([]);
    expect(provenanceProblems(graph.nodes, graph.answers)).toEqual([]);
    const prompt = graph.outputs.promptMd;
    expect(measureEcho(prompt, normalizeAnswers(goldenInput())).ratio).toBeLessThan(ECHO_LIMIT);
    for (const banned of ['Galaxy Night', 'PlayStation', 'Space Grotesk', 'tactile star depth', 'starfield', 'storefront']) {
      expect(prompt.toLowerCase()).not.toContain(banned.toLowerCase());
    }
    // Scope versus timebox: one day with four subjects lists the conflict explicitly, timebox wins.
    expect(graph.conflicts.some((c) => c.id === 'scope-vs-timebox' && c.winner === 'timebox' && c.loser === 'domain-pack')).toBe(true);
    expect(graph.clarifyingQuestions.length).toBe(0);
    expect(prompt).toContain('Total content cap: 24 concepts, 56 questions');
    expect(prompt).toContain('Press Start 2P');
    expect(prompt).toContain('No PixiJS in version one');
  });
});

describe('Gate 1 slice 2: music-library pack (Galaxy shape, no Galaxy brand or palette)', () => {
  it('classifies music-library and produces identity, fingerprint dedupe, playback math, quality truth, provenance, lyrics, vault and MCP', () => {
    const { graph, lint } = compileFlow({ idea: MUSIC_ANSWERS.idea, answers: MUSIC_ANSWERS, picks: MUSIC_PICKS });
    expect(graph.classification.domain).toBe('music-library');
    expect(graph.classification.shape).toBe('player');
    expect(graph.domainPackIds).toEqual(['music-library']);
    expect(graph.classification.genericFallback).toBe(false);
    expect(lint.pass).toBe(true);

    const a = graph.architecture;
    expect(a.screens.length).toBeGreaterThanOrEqual(9);
    const systemIds = a.systems.map((s) => s.id);
    expect(systemIds).toEqual(expect.arrayContaining(['library-store', 'import-dedupe', 'playback', 'metadata-provenance', 'quality-truth', 'lyrics', 'vault-mcp', 'backup-restore']));
    const entities = a.entities.map((e) => e.name);
    expect(entities).toEqual(expect.arrayContaining(['Track', 'SourceFile', 'FieldProvenance', 'Album', 'Playlist', 'QueueSnapshot', 'ImportBatch', 'VaultNote', 'AppSettings', 'MusicLibraryIndex']));
    const algIds = a.algorithms.map((x) => x.id);
    expect(algIds).toEqual(expect.arrayContaining(['track-fingerprint', 'import-dedupe', 'quality-truth', 'gapless-plan', 'crossfade-gain', 'search-rank', 'lyrics-sync']));
    const track = a.entities.find((e) => e.name === 'Track')!;
    expect(track.fields.some((f) => f.name === 'fingerprint')).toBe(true);
    expect(track.fields.some((f) => f.name === 'qualityClaim' && /lossless/.test(f.type))).toBe(true);

    const prompt = graph.outputs.promptMd;
    expect(prompt).toContain('sha256(first 1 MiB || last 1 MiB || byteLength)');
    expect(prompt).toMatch(/fingerprint.*never (?:the title|by title alone)|never by title alone/i);
    expect(prompt).toContain('nextStartSample = currentStartSample + trackSamples - encoderDelay - encoderPadding');
    expect(prompt).toContain('outGain = cos(t * pi / 2); inGain = sin(t * pi / 2)');
    expect(prompt).toContain('lossless = probeOk && codec in [flac, alac, wav, aiff] && bitDepth >= 16');
    expect(prompt).toContain('unknown');
    expect(prompt).toMatch(/never upgrade a claim from the file extension/i);
    expect(prompt).toContain('read-only MCP');
    expect(prompt).toContain('FieldProvenance');
    expect(prompt).toContain('sidecar .lrc');
    // No Galaxy visual identity or brand leaks from the pack.
    expect(graph.design.paletteName).not.toMatch(/Galaxy Night/);
    expect(prompt).not.toContain('Galaxy Night');
    expect(prompt).not.toContain('Space Grotesk');
    expect(graph.nodes.some((n) => n.id === 'system.import-dedupe' && n.source === 'domain-pack' && n.packRule === 'music-library:import-dedupe')).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'constraint.no-fake-lossless')).toBe(true);
  });

  it('one-hour timebox shrinks the music plan and records the timebox conflict', () => {
    const hour = compileFlow({ idea: MUSIC_ANSWERS.idea, answers: { ...MUSIC_ANSWERS, time: 'one hour' }, picks: MUSIC_PICKS });
    expect(hour.graph.architecture.screens.length).toBe(7);
    expect(hour.lint.pass).toBe(true);
    expect(hour.graph.conflicts.some((c) => c.id === 'scope-vs-timebox' && c.winner === 'timebox')).toBe(true);
  });
});

describe('Gate 1 slice 2: booking-service pack (Barber shape)', () => {
  it('booking outranks commerce, and availability, conflict guard, reminders, cancellation and payment boundary are present', () => {
    const { graph, lint } = compileFlow({ idea: BOOKING_ANSWERS.idea, answers: BOOKING_ANSWERS, picks: BOOKING_PICKS });
    expect(graph.classification.domain).toBe('booking-service');
    expect(graph.classification.shape).toBe('workflow');
    expect(graph.domainPackIds).toEqual(['booking-service']);
    expect(graph.domainPackIds).not.toContain('commerce-store');
    expect(lint.pass).toBe(true);

    const a = graph.architecture;
    const systemIds = a.systems.map((s) => s.id);
    expect(systemIds).toEqual(expect.arrayContaining(['availability-engine', 'conflict-guard', 'booking-store', 'reminder-scheduler', 'cancellation-policy', 'payment-boundary', 'admin-agenda']));
    const algIds = a.algorithms.map((x) => x.id);
    expect(algIds).toEqual(expect.arrayContaining(['slot-generation', 'conflict-rule', 'last-seat', 'hold-expiry', 'reminder-schedule', 'cancellation-policy', 'timezone-correctness', 'payment-boundary-rule']));
    const entityNames = a.entities.map((e) => e.name);
    expect(entityNames).toEqual(expect.arrayContaining(['Service', 'Staff', 'Slot', 'Booking', 'Customer', 'Policy', 'Reminder', 'PaymentIntent', 'AuditEvent']));
    // No card data field exists in any entity.
    const cardFields = a.entities.flatMap((e) => e.fields).filter((f) => /card(number|cvc|expiry|cvv|pan)/i.test(`${f.name} ${f.type}`) || /cardNumber|cvc|cvv|expiry/i.test(f.type));
    expect(cardFields).toEqual([]);

    const prompt = graph.outputs.promptMd;
    expect(prompt).toContain('Never collect, transmit or store card numbers');
    expect(prompt).toContain('provider hosted checkout');
    expect(prompt).toContain('BEGIN; select version; insert reservation unique(staffId, startUtc)');
    expect(prompt).toContain('409');
    expect(prompt).toContain('Europe/London 2026-03-29 01:30');
    expect(prompt).toContain('24 hours and 2 hours before');
    expect(prompt).toContain('cancelFreeUntilHours');
    expect(prompt).toContain('no-show');
    // Explicit want for card payments versus safety boundary: safety and legal wins, no unresolved question.
    const payConflict = graph.conflicts.find((c) => c.id === 'payments-want-vs-safety-legal');
    expect(payConflict).toBeTruthy();
    expect(payConflict?.winner).toBe('safety-legal');
    expect(payConflict?.loser).toBe('explicit-want');
    expect(beats('safety-legal', 'explicit-want')).toBe(true);
    expect(graph.clarifyingQuestions.length).toBeLessThanOrEqual(MAX_CLARIFYING_QUESTIONS);
  });

  it('explicit ban on payments outranks the booking pack: no payment provider, checkout or card fields', () => {
    const { graph, lint } = compileFlow({ idea: CONFLICT_BAN_PAYMENTS.idea, answers: CONFLICT_BAN_PAYMENTS.answers, picks: BOOKING_PICKS });
    expect(graph.domainPackIds).toEqual(['booking-service']);
    expect(lint.pass).toBe(true);
    const a = graph.architecture;
    expect(a.screens.some((s) => s.id === 'handoff' && /no payment/i.test(s.behavior))).toBe(true);
    expect(a.screens.some((s) => s.id === 'payments')).toBe(false);
    expect(a.entities.some((e) => e.name === 'PaymentIntent')).toBe(false);
    expect(a.systems.find((s) => s.id === 'payment-boundary')?.name).toMatch(/disabled by explicit ban/i);
    const prompt = graph.outputs.promptMd;
    expect(prompt).not.toContain('Stripe hosted Checkout');
    expect(prompt).not.toContain('No PAN, expiry, CVC');
    const conflict = graph.conflicts.find((c) => c.id === 'ban-payments-vs-booking-pack');
    expect(conflict?.winner).toBe('explicit-ban');
    expect(conflict?.loser).toBe('domain-pack');
    expect(beats('explicit-ban', 'domain-pack')).toBe(true);
  });
});

describe('Gate 1 slice 2: honest generic labels, unshipped domain and non-software redirect', () => {
  it('an unshipped domain brief gets the generic label with "no domain specificity claimed" in prompt and INFERENCE.json', () => {
    const ceramics = HELD_OUT.find((f) => f.id === 'heldout-generic-ceramics')!;
    const { graph, lint } = compileFlow(ceramics.input);
    expect(graph.classification.domain).toBe('commerce-store');
    expect(graph.domainPackIds).toEqual(['generic-web-app']);
    expect(graph.classification.genericFallback).toBe(true);
    expect(graph.classification.fallbackLabel).toContain('no domain specificity claimed');
    expect(lint.pass).toBe(true);
    const prompt = graph.outputs.promptMd;
    expect(prompt.toLowerCase()).toContain('no domain specificity claimed');
    expect(prompt).toContain('five screen states');
    expect(graph.outputs.inferenceJson).toContain('no domain specificity claimed');
    const inference = JSON.parse(graph.outputs.inferenceJson);
    expect(inference.honesty.domainSpecificity).toContain('no domain specificity claimed');
    expect(inference.honesty.redirect).toBe(false);
    // No fake commerce specificity: no cart entity, checkout system or product schema from an unshipped pack.
    expect(graph.architecture.entities.map((e) => e.name)).not.toEqual(expect.arrayContaining(['Cart', 'Order', 'Product']));
    expect(graph.architecture.entities.map((e) => e.name)).toContain('Item');
    expect(graph.architecture.entities.map((e) => e.name)).toContain('AppData');
  });

  it('a non-software brief gets a redirect block, never a fake app, with the generic label in prompt and INFERENCE.json', () => {
    const cinema = HELD_OUT.find((f) => f.id === 'heldout-non-software-cinema')!;
    expect(isNonSoftware(cinema.input.idea ?? '')).toBe(true);
    expect(isNonSoftware('a booking page for a barber shop')).toBe(false);
    const { graph, lint } = compileFlow(cinema.input);
    expect(graph.classification.shape).toBe('non-software');
    expect(graph.domainPackIds).toEqual(['generic-web-app']);
    expect(graph.classification.genericFallback).toBe(true);
    expect(lint.pass).toBe(true);
    expect(lint.checks.some((c) => c.id === 'redirect-no-fake-app' && c.pass)).toBe(true);
    expect(lint.checks.some((c) => c.id === 'no-fake-app' && c.pass)).toBe(true);
    const a = graph.architecture;
    expect(a.screens).toEqual([]);
    expect(a.systems).toEqual([]);
    expect(a.stack.choices).toEqual([]);
    expect(a.redirect?.length).toBeGreaterThanOrEqual(5);
    const prompt = graph.outputs.promptMd;
    expect(prompt).toContain('REDIRECT BLOCK:');
    expect(prompt).toContain('This is not a software idea.');
    expect(prompt).toContain('not pretend to build an app');
    expect(prompt).toContain('Option A');
    expect(prompt).toContain('Option B');
    expect(prompt).not.toContain('No domain specificity claimed. No domain specificity claimed.');
    expect(prompt.toLowerCase()).toContain('no domain specificity claimed');
    const inference = JSON.parse(graph.outputs.inferenceJson);
    expect(inference.honesty.domainSpecificity).toContain('no domain specificity claimed');
    expect(inference.honesty.redirect).toBe(true);
    expect(inference.nodes.some((n: { id: string }) => n.id === 'redirect.non-software')).toBe(true);
    // A brief with a software noun is never treated as non-software.
    const withApp = compileFlow({ idea: 'an app for my cinema night', answers: { idea: 'an app for my cinema night' } });
    expect(withApp.graph.classification.shape).not.toBe('non-software');
  });
});

describe('Gate 1 slice 2: conflict fixtures and precedence order', () => {
  it('precedence order is fixed: safety and legal, explicit bans, explicit wants, timebox, domain pack, style pack, model, taste', () => {
    expect([...PRECEDENCE_ORDER]).toEqual(['safety-legal', 'explicit-ban', 'explicit-want', 'timebox', 'domain-pack', 'style-pack', 'model', 'taste']);
    for (let i = 0; i < PRECEDENCE_ORDER.length; i += 1) {
      for (let j = i + 1; j < PRECEDENCE_ORDER.length; j += 1) {
        expect(beats(PRECEDENCE_ORDER[i], PRECEDENCE_ORDER[j])).toBe(true);
        expect(beats(PRECEDENCE_ORDER[j], PRECEDENCE_ORDER[i])).toBe(false);
      }
    }
    expect(MAX_CLARIFYING_QUESTIONS).toBe(3);
  });

  it('learning plus game plus sharing composes without conflict, and one day versus full scope resolves for the timebox', () => {
    const { graph, lint } = compileFlow(goldenInput());
    expect(lint.pass).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'share.seed-link')).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'reward.additive-only')).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'system.session-engine')).toBe(true);
    const conflicts = graph.conflicts;
    expect(conflicts.some((c) => c.id === 'scope-vs-timebox')).toBe(true);
    expect(conflicts.every((c) => c.resolved ? beats(c.winner, c.loser) : true)).toBe(true);
    expect(graph.clarifyingQuestions.length).toBe(0);
  });

  it('booking plus payments: explicit want versus safety and legal resolves for the boundary with no question', () => {
    const { graph } = compileFlow({ idea: BOOKING_ANSWERS.idea, answers: BOOKING_ANSWERS, picks: BOOKING_PICKS });
    const c = graph.conflicts.find((x) => x.id === 'payments-want-vs-safety-legal')!;
    expect(c.winner).toBe('safety-legal');
    expect(c.loser).toBe('explicit-want');
    expect(c.resolved).toBe(true);
    expect(beats(c.winner, c.loser)).toBe(true);
    expect(graph.clarifyingQuestions).toEqual([]);
    expect(graph.outputs.promptMd).toContain('### Conflict resolution and clarifying questions');
    expect(graph.outputs.promptMd).toContain('safety-legal beats explicit-want');
    expect(graph.outputs.inferenceJson).toContain('"winner": "safety-legal"');
  });

  it('explicit ban versus style pack: no purple removes the pixel purple token and records the conflict', () => {
    const { graph, lint } = compileFlow({ idea: CONFLICT_BAN_PURPLE.idea, answers: CONFLICT_BAN_PURPLE.answers });
    expect(graph.stylePackIds).toEqual(['pixel-16bit']);
    expect(lint.pass).toBe(true);
    const c = graph.conflicts.find((x) => x.id === 'ban-color-purple')!;
    expect(c.winner).toBe('explicit-ban');
    expect(c.loser).toBe('style-pack');
    expect(beats('explicit-ban', 'style-pack')).toBe(true);
    const token = graph.design.tokens.find((t) => t.name === 'purple-rock')!;
    expect(token.hex).toBe('#241B33');
    expect(graph.outputs.designMd).not.toContain('#4B2E5F');
    expect(graph.outputs.promptMd).not.toContain('#4B2E5F');
    expect(graph.outputs.architectureMd).not.toContain('#4B2E5F');
    expect(graph.outputs.promptMd).toContain('Explicit ban on purple');
    expect(graph.clarifyingQuestions).toEqual([]);
  });

  it('scope versus time: one hour shrinks the plan, timebox beats domain pack, trimmed work stays listed as later', () => {
    const { graph, lint } = compileFlow({ idea: CONFLICT_SCOPE_TIME.idea, answers: CONFLICT_SCOPE_TIME.answers, picks: BOOKING_PICKS });
    expect(lint.pass).toBe(true);
    expect(graph.architecture.screens.length).toBe(7);
    expect(graph.architecture.scopeCap.join(' ')).toMatch(/Short timebox/);
    expect(graph.architecture.scope.later.length).toBeGreaterThan(0);
    const c = graph.conflicts.find((x) => x.id === 'scope-vs-timebox')!;
    expect(c.winner).toBe('timebox');
    expect(c.loser).toBe('domain-pack');
    expect(beats('timebox', 'domain-pack')).toBe(true);
    expect(graph.clarifyingQuestions).toEqual([]);
  });

  it('an unresolved high-impact conflict asks at most three questions', () => {
    const { graph } = compileFlow({ idea: CONFLICT_AMBIGUOUS_LOOK.idea, answers: CONFLICT_AMBIGUOUS_LOOK.answers });
    expect(graph.conflicts.some((c) => c.id === 'style-ambiguity' && !c.resolved)).toBe(true);
    expect(graph.clarifyingQuestions.length).toBe(1);
    expect(graph.clarifyingQuestions[0]).toMatch(/What look should it have/);
    const synthetic: ConflictRecord[] = Array.from({ length: 6 }, (_, i) => ({ id: `q${i}`, topic: 'open question', winner: 'explicit-want', loser: 'taste', resolution: 'unresolved', resolved: false, question: `Question ${i + 1}?` }));
    const capped = questionsFromConflicts(synthetic);
    expect(capped.length).toBe(3);
    expect(capped).toEqual(['Question 1?', 'Question 2?', 'Question 3?']);
  });
});

describe('Gate 1 slice 2: held-out paraphrase fixtures (fixtures, not live runs)', () => {
  it('has at least five non-golden briefs, including at least two on the honest generic path', () => {
    expect(HELD_OUT.length).toBeGreaterThanOrEqual(5);
    const generic = HELD_OUT.filter((f) => f.expectedGeneric);
    expect(generic.length).toBeGreaterThanOrEqual(2);
    const software = HELD_OUT.filter((f) => !f.expectRedirect);
    expect(software.length).toBeGreaterThanOrEqual(5);
    // None of the held-out briefs reuse the golden build answer.
    for (const f of HELD_OUT) {
      expect(f.input.idea).not.toBe(GOLDEN_ANSWERS.idea);
    }
  });

  for (const fixture of HELD_OUT) {
    it(`${fixture.id}: ${fixture.label}`, () => {
      const { graph, lint } = compileFlow(fixture.input);
      expect(graph.classification.domain).toBe(fixture.expectedDomain);
      expect(graph.classification.shape).toBe(fixture.expectedShape);
      expect(graph.domainPackIds).toEqual([fixture.expectedPack]);
      expect(graph.classification.genericFallback).toBe(fixture.expectedGeneric);
      expect(Boolean(graph.architecture.redirect?.length)).toBe(Boolean(fixture.expectRedirect));
      expect(provenanceProblems(graph.nodes, graph.answers)).toEqual([]);
      expect(lint.pass).toBe(true);
      if (fixture.expectedGeneric) {
        expect(graph.outputs.promptMd.toLowerCase()).toContain('no domain specificity claimed');
        expect(graph.outputs.inferenceJson.toLowerCase()).toContain('no domain specificity claimed');
      } else {
        expect(graph.outputs.promptMd.toLowerCase()).not.toContain('no domain specificity claimed');
      }
    });
  }
});

// The mapping reported at the end of slice 1: each golden heading -> the emitted canonical section that carries it.
export const GOLDEN_COVERAGE_MAP: Array<{
  goldenHeading: string;
  emittedHeading: string;
  marker: string;
  minWords: number;
  required: string[];
  alsoSections?: string[];
}> = [
  { goldenHeading: '# ROLE AND MISSION', emittedHeading: '# ROLE AND MISSION-CRITICAL DIRECTIVE', marker: '', minWords: 80, required: ['Crystal Quest Academy', 'Quality bar', 'A wrong answer becomes a hint', 'Mastery and rewards only ever increase'] },
  { goldenHeading: '# PHASE 0: KNOWNS, INFERRED DEFAULTS, EDITABLE ASSUMPTIONS', emittedHeading: '# PHASE 0: GATEKEEPER / ASSUMPTIONS', marker: '', minWords: 300, required: ['User answers, locked:', 'Inferred defaults, editable in readback:', 'Editable assumptions, labeled with provenance', 'Krillion', 'Valley of Bowser', 'Consulting'] },
  { goldenHeading: '# ONE-DAY SCOPE CAP', emittedHeading: '# 3. COMPLETE FEATURE MATRIX', marker: '### Scope cap, counted', minWords: 30, required: ['Total content cap: 24 concepts, 56 questions', 'Data Science pack: 8 concepts, 24 questions', 'Consulting starter pack: 4 concepts, 8 questions', 'Content beyond the cap is later scope'] },
  { goldenHeading: '# PRODUCT REQUIREMENTS', emittedHeading: '# PRD', marker: '', minWords: 300, required: ['Problem:', 'Users:', 'Goal:', 'Success:', 'Anti-vision:', 'Journeys:', 'Requirements:'] },
  { goldenHeading: '# LEARNING ARCHITECTURE', emittedHeading: '# 3. COMPLETE FEATURE MATRIX', marker: '### Learning architecture, exact', minWords: 400, required: ['Learning architecture, exact', 'Concept graph', 'Question schema', 'mastery', 'Spaced repetition', 'Additive only', '0.35', '1, 3, 7, 16, 35 days', 'Effort Sparks'] },
  { goldenHeading: '# GAME WORLDS AND SCREENS', emittedHeading: '# 3. COMPLETE FEATURE MATRIX', marker: '### Game worlds and screens', minWords: 200, required: ['Title', 'World Select', 'World Map', 'Quest Intro', 'Learning Scene', 'Question Scene', 'Feedback', 'Victory', 'Collection', 'Settings'] },
  { goldenHeading: '# VISUAL DESIGN SYSTEM', emittedHeading: '# 4. DESIGN SYSTEM INTEGRATION', marker: '', minWords: 300, required: ['Press Start 2P', 'Nunito', 'IBM Plex Mono', '#123B3C', '15.68:1', '480 by 270'] },
  { goldenHeading: '# ASSET PIPELINE, EXACT', emittedHeading: '# 4. DESIGN SYSTEM INTEGRATION', marker: 'Asset pipeline, exact', minWords: 80, required: ['16 by 16', '32 by 32', 'under 50ms', 'zero raster image downloads'] },
  { goldenHeading: '# TECHNICAL ARCHITECTURE', emittedHeading: '# 5. DATA, STATE, FILES, COMMANDS', marker: 'File tree:', minWords: 350, required: ['Entities and fields:', 'No PixiJS in version one', 'No Howler, no Tone.js', 'IndexedDB', 'File tree:', 'npm run validate:content'], alsoSections: ['# 1. STRICT TECH STACK & DEPENDENCIES'] },
  { goldenHeading: '# HARD EDGE CASES', emittedHeading: '# 2. HARD ENGINEERING EDGE CASES', marker: '', minWords: 250, required: ['Repeated wrong answers', 'Close mid-quest', 'Malformed or oversized share link', 'Corrupted save', 'Blocked audio', 'Always-wrong farming'] },
  { goldenHeading: '# BUILD CHECKPOINTS', emittedHeading: '# 7. CHECKPOINT SELF-VERIFICATION PIPELINE', marker: '', minWords: 250, required: ['Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Checkpoint 4', 'Checkpoint 5', 'Checkpoint 6'] },
  { goldenHeading: '# ANTI-SLOP RULES', emittedHeading: '# 6. ANTI-SLOP AND QUALITY BAR', marker: '', minWords: 100, required: ['Reference first, adapt never clone', 'Hard ban ban.filler', 'Domain bans from the style pack'] },
  { goldenHeading: '# ACCEPTANCE TEST', emittedHeading: '# ACCEPTANCE TEST AND REPORT', marker: '', minWords: 300, required: ['End-to-end journey', 'correlation-versus-causation', 'always-wrong', 'No reward, mastery, or lifetime total ever decreases'] },
];

describe('Gate 1 slice 2: golden heading coverage (semantic coverage, not a hash match)', () => {
  it('maps every golden heading to the emitted section that carries it and asserts non-trivial content', () => {
    const { graph } = compileFlow(goldenInput());
    const prompt = graph.outputs.promptMd;
    const goldenHeadings = ['# ROLE AND MISSION', '# PHASE 0: KNOWNS, INFERRED DEFAULTS, EDITABLE ASSUMPTIONS', '# ONE-DAY SCOPE CAP', '# PRODUCT REQUIREMENTS', '# LEARNING ARCHITECTURE', '# GAME WORLDS AND SCREENS', '# VISUAL DESIGN SYSTEM', '# ASSET PIPELINE, EXACT', '# TECHNICAL ARCHITECTURE', '# HARD EDGE CASES', '# BUILD CHECKPOINTS', '# ANTI-SLOP RULES', '# ACCEPTANCE TEST'];
    expect(GOLDEN_COVERAGE_MAP.map((m) => m.goldenHeading)).toEqual(goldenHeadings);
    expect(GOLDEN_COVERAGE_MAP.every((m) => (PROMPT_HEADINGS as readonly string[]).includes(m.emittedHeading))).toBe(true);

    const gaps: string[] = [];
    for (const entry of GOLDEN_COVERAGE_MAP) {
      const emittedBody = sectionBody(prompt, entry.emittedHeading);
      expect(emittedBody.length, `emitted section for ${entry.goldenHeading}`).toBeGreaterThan(0);
      // Golden headings are folded into canonical sections: none is emitted as its own top-level heading.
      expect(prompt.includes(`\n${entry.goldenHeading}\n`), `${entry.goldenHeading} is folded, not top-level`).toBe(false);
      const start = entry.marker ? emittedBody.indexOf(entry.marker) : 0;
      expect(start, `marker "${entry.marker || entry.emittedHeading}" inside ${entry.emittedHeading}`).toBeGreaterThanOrEqual(0);
      const fromMarker = emittedBody.slice(start);
      const end = fromMarker.slice(1).search(/\n(?:### |# )/);
      const segment = end < 0 ? fromMarker : fromMarker.slice(0, end);
      const combined = [emittedBody, ...(entry.alsoSections ?? []).map((h) => sectionBody(prompt, h))].join('\n');
      expect(segment.split(/\s+/).filter(Boolean).length, `word count for ${entry.goldenHeading}`).toBeGreaterThanOrEqual(entry.minWords);
      for (const term of entry.required) {
        expect(combined.toLowerCase(), `"${term}" in ${entry.goldenHeading} via ${entry.emittedHeading}`).toContain(term.toLowerCase());
      }
      gaps.push(`${entry.goldenHeading} -> ${entry.emittedHeading}${entry.marker ? ` (${entry.marker})` : ''}`);
    }
    // Name the gaps: these golden headings are not emitted as their own headings, and the prompt is not a literal hash match.
    const namedGaps = GOLDEN_COVERAGE_MAP.map((m) => `no standalone "${m.goldenHeading}" heading (folded into "${m.emittedHeading}")`);
    namedGaps.push('no literal hash match: the binding canonical 11-heading skeleton stays; golden wording is rewritten from graph nodes');
    namedGaps.push('golden non-prompt parts not produced: Source answers, Provenance rulings, Golden flow order and acceptance, Programming breakdown traceability table');
    console.log(`Golden heading coverage: ${GOLDEN_COVERAGE_MAP.length}/13 headings carry non-trivial content. Gaps:\n- ${namedGaps.join('\n- ')}`);
    expect(namedGaps.length).toBe(15);
    console.log(`Mapped: ${gaps.join(' | ')}`);
  });
});

// Keep classify/extractSignals imported for the classifier unit checks.
describe('Gate 1 slice 2: classifier unit checks', () => {
  it('non-software needs no software noun; signals still extract style and timebox once', () => {
    const answers = normalizeAnswers({ idea: 'open a neighbourhood cinema night for my street', answers: { idea: 'open a neighbourhood cinema night for my street', time: 'one weekend' } });
    const signals = extractSignals(answers);
    const cls = classify(answers, signals);
    expect(cls.shape).toBe('non-software');
    expect(cls.genericFallback).toBe(true);
    expect(signals.filter((s) => s.kind === 'timebox')).toHaveLength(1);
  });
});
