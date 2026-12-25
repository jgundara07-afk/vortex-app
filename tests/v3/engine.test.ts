import { describe, expect, it } from 'vitest';
import { REFERENCES } from '../../src/content/references.ts';
import { applyStreamEdit, deltaPromptText, EDIT_BUDGET, revertToVersion } from '../../src/v3/edit.ts';
import { runEval } from '../../src/v3/eval.ts';
import { EXAMPLES, applyExtraction, briefComplete, extractIdea, RAW_LIMIT } from '../../src/v3/extract.ts';
import { compileSession, SPEC_DATE, WRAPPERS } from '../../src/v3/compile.ts';
import { evaluate, RULES, detectConflicts, applyAnswer, resolveConflict, ensureConsents, syncDecisions, effectiveNonGoals } from '../../src/v3/linter.ts';
import { loopProgress, loopSteps } from '../../src/v3/loop.ts';
import { resolveTokens } from '../../src/v3/refs.ts';
import { QUALITY_BRIEFS, buildQualityReport, questionMap, runQualityFlow } from '../../src/v3/quality.ts';
import {
  emptySession,
  PRD_SECTION_TITLES,
  PROMPT_PART_TITLES,
  STEP_IDS,
  TOOL_IDS,
  TOOL_LABELS,
  type Session,
} from '../../src/v3/schema.ts';
import { exportSessionJson, importSessionJson } from '../../src/v3/storage.ts';
import {
  acceptDefaults,
  addNonGoal,
  addOwnAdd,
  advanceLoop,
  approveLoop,
  confirmExtraction,
  dumpInput,
  extractDump,
  goToLoop,
  goToStep,
  prefillFromRaw,
  runToNextCheckpoint,
  toggleFunction,
} from '../../src/v3/workflow.ts';

const barber = EXAMPLES[0].text;
const ledger = EXAMPLES[1].text;

function extracted(raw: string): Session {
  const base = emptySession();
  const withRaw = dumpInput(base, raw, 'paste');
  const read = extractDump(withRaw);
  return confirmExtraction({ ...read, extracted: false });
}

describe('extraction and brief', () => {
  it('reads the four brief lines and shows them for confirmation before extraction is locked', () => {
    const base = emptySession();
    const read = applyExtraction(base, barber, 'paste');
    const idea = extractIdea(barber);
    expect(idea.brief.name).toBe('Chair & Comb');
    expect(idea.brief.problem.length).toBeGreaterThan(10);
    expect(idea.brief.users.length).toBeGreaterThan(3);
    expect(idea.brief.goal.toLowerCase()).toContain('books and pays');
    expect(idea.functions).toEqual(expect.arrayContaining(['capture', 'payments', 'bookings', 'notifications']));
    expect(idea.nonGoals.join(' ').toLowerCase()).toContain('ads');
    expect(briefComplete(read.brief)).toBe(true);
    expect(read.extracted).toBe(false);
    expect(read.step).toBe('dump');
    expect(read.functions).toEqual(expect.arrayContaining(['capture']));
  });

  it('does not lock extraction until the person confirms, and keeps edited words', () => {
    const base = emptySession();
    const withRaw = dumpInput(base, barber, 'paste');
    const read = extractDump(withRaw);
    expect(read.extracted).toBe(false);
    const confirmed = confirmExtraction({ ...read, brief: { ...read.brief, users: 'A barber with one chair' } });
    expect(confirmed.extracted).toBe(true);
    expect(confirmed.step).toBe('shape');
    expect(confirmed.brief.users).toBe('A barber with one chair');
    expect(briefComplete(confirmed.brief)).toBe(true);
  });

  it('keeps empty brief lines empty instead of inventing facts, and caps raw input', () => {
    const idea = extractIdea('Something vague.');
    expect(idea.brief.name).toBe('');
    expect(idea.brief.goal).toBe('');
    const huge = dumpInput(emptySession(), 'x'.repeat(RAW_LIMIT + 500), 'paste');
    expect(huge.raw.length).toBe(RAW_LIMIT);
    expect(dumpInput(emptySession(), barber, 'paste').raw.length).toBeLessThanOrEqual(RAW_LIMIT);
  });

  it('ships three examples: barber, ledger and terminal notes', () => {
    expect(EXAMPLES.map((example) => example.label)).toEqual(['Chair & Comb', 'Ledger', 'Noteclip']);
    const note = extractIdea(EXAMPLES[2].text);
    expect(note.functions).toContain('cli');
    expect(note.look).toBe('night-instrument');
    expect(briefComplete(note.brief)).toBe(true);
  });
});

describe('linter relevance, defaults and consent', () => {
  it('gives every rule a real PRD section and a real prompt part, so no question is an orphan', () => {
    expect(RULES.length).toBeGreaterThanOrEqual(20);
    const prdTitles: readonly string[] = PRD_SECTION_TITLES;
    const promptTitles: readonly string[] = PROMPT_PART_TITLES;
    for (const rule of RULES) {
      expect(prdTitles, `${rule.id} PRD target`).toContain(rule.mapsTo.prd);
      expect(promptTitles, `${rule.id} prompt target`).toContain(rule.mapsTo.prompt);
      expect(rule.why.trim().length).toBeGreaterThan(10);
      expect(rule.relevance.trim().length).toBeGreaterThan(10);
    }
    const ev = evaluate(extracted(barber));
    expect(ev.orphanQuestions).toBe(0);
  });

  it('maps every question asked for the 20 quality briefs to a real spec section and asks nothing that does not apply', () => {
    const report = buildQualityReport();
    expect(report).toHaveLength(20);
    for (const row of report) {
      const brief = QUALITY_BRIEFS.find((item) => item.id === row.id)!;
      const flow = runQualityFlow(brief);
      const rows = questionMap(flow.compiled, flow.questions);
      // A self-contained local CLI brief needs no questions at all. Any question that is asked must map.
      if (row.id === 'noteclip' || row.id === 'biller') expect(rows.length, `${row.id} asks nothing`).toBe(0);
      const orphans = rows.filter((q) => !q.maps);
      expect(orphans, `${row.id} orphan questions: ${orphans.map((q) => q.id).join(', ')}`).toEqual([]);
      expect(row.notExpectedHit, `${row.id} asked a question that does not apply`).toEqual([]);
      expect(row.expectedMissed, `${row.id} missed a question that applies`).toEqual([]);
      expect(flow.compiled.orphanQuestions ?? 0).toBe(0);
      expect(flow.compiled.lint.find((check) => check.id === 'relevance')?.pass).toBe(true);
    }
  });

  it('fails on generic questions that used to apply to every build', () => {
    const cli: Session = { ...emptySession(), raw: 'A terminal tool that saves notes to markdown files.', functions: ['capture', 'cli'], stackId: 'cli-node', brief: { name: 'Notes', problem: 'x', users: 'Developers', goal: 'A note saves.' } };
    const cliIds = evaluate(cli).findings.map((finding) => finding.id);
    for (const cut of ['first-action', 'platform', 'data-store', 'traffic', 'launch', 'consent-analytics', 'consent-ai', 'offline-scope']) {
      expect(cliIds, `CLI build must not ask ${cut}`).not.toContain(cut);
    }
    expect(cliIds).not.toContain('consent-payments');
    const local: Session = { ...emptySession(), raw: 'A tiny recipe list for one person, works offline. Done when a recipe saves.', functions: ['capture', 'offline'], stackId: 'local-web', brief: { name: 'Recipes', problem: 'x', users: 'Just me', goal: 'A recipe saves.' } };
    const localIds = evaluate(local).findings.map((finding) => finding.id);
    expect(localIds).not.toContain('traffic');
    expect(localIds).not.toContain('offline-scope');
    expect(localIds).not.toContain('consent-ai');
    expect(localIds).toContain('consent-analytics');
    const ai: Session = { ...local, functions: ['capture', 'ai'], stackId: 'hosted-web', raw: 'A flashcard app where AI makes cards from my notes.' };
    const aiIds = evaluate(ai).findings.map((finding) => finding.id);
    expect(aiIds).toContain('consent-ai');
    expect(aiIds).toContain('consent-analytics');
    const hosting: Session = { ...local, functions: ['capture', 'payments'], stackId: 'hosted-web' };
    const hostingIds = evaluate(hosting).findings.map((finding) => finding.id);
    expect(hostingIds).toContain('traffic');
    expect(hostingIds).toContain('consent-analytics');
    expect(hostingIds).not.toContain('consent-ai');
  });

  it('asks only questions that apply to the picked functions', () => {
    const plain: Session = { ...emptySession(), raw: 'A tiny notes app for one person. Done when a note saves.', functions: ['capture'] };
    const plainIds = evaluate(plain).findings.map((finding) => finding.id);
    expect(plainIds).toContain('first-action');
    expect(plainIds).not.toContain('payments-when');
    expect(plainIds).not.toContain('accounts-signin');
    expect(plainIds).not.toContain('notify-channel');
    expect(plainIds).not.toContain('consent-payments');
    const withPay: Session = { ...plain, functions: ['capture', 'payments'] };
    const payIds = evaluate(withPay).findings.map((finding) => finding.id);
    expect(payIds).toContain('payments-when');
    expect(payIds).toContain('consent-payments');
    expect(payIds).not.toContain('consent-notify');
    expect(payIds).not.toContain('uploads-kind');
  });

  it('records every consent gate as No until the person changes it', () => {
    const withPay: Session = { ...emptySession(), functions: ['capture', 'payments'], raw: barber, nonGoals: ['No ads or tracking.'] };
    const ensured = ensureConsents(withPay);
    expect(ensured.consents['consent-payments']).toBe(false);
    const before = evaluate(ensured).consents.find((finding) => finding.id === 'consent-payments');
    expect(before?.answer).toBe(false);
    expect(before?.resolved).toBe(true);
    const allowed = applyAnswer(ensured, 'consent-payments', true);
    expect(allowed.consents['consent-payments']).toBe(true);
    const compiled = compileSession(allowed);
    expect(compiled.promptMarkdown).toContain('Take real payments? → Allowed');
    expect(compiled.promptMarkdown).toContain('Consent record:');
    expect(compiled.promptMarkdown).toContain('Refusal:');
    const back = applyAnswer(allowed, 'consent-payments', false);
    expect(compileSession(back).promptMarkdown).toContain('Take real payments? → Refusal');
  });

  it('blocks the build on open Ask and Probe questions until each one is answered or defaulted', () => {
    const session = extracted(barber);
    const before = evaluate(session);
    const unanswered = before.ask.filter((finding) => !finding.resolved);
    expect(unanswered.length).toBeGreaterThan(0);
    expect(before.gaps).toBeGreaterThan(0);
    expect(before.completeness.percent).toBeLessThan(100);
    const filled = acceptDefaults(session);
    const after = evaluate(filled);
    expect(after.gaps).toBe(0);
    expect(after.ask.every((finding) => finding.resolved)).toBe(true);
    expect(after.probe.every((finding) => finding.resolved)).toBe(true);
    expect(after.completeness.percent).toBe(100);
  });

  it('finds a Scope vs Non-goal conflict and resolves either side cleanly', () => {
    const base: Session = { ...extracted(barber), nonGoals: ['No payments or checkout in v1.'] };
    const conflicts = detectConflicts(base);
    expect(conflicts.map((conflict) => conflict.id)).toContain('conflict-payments');
    const dropGoal = resolveConflict(syncDecisions(base), 'conflict-payments', 'drop-nongoal');
    expect(detectConflicts(dropGoal)).toHaveLength(0);
    expect(dropGoal.functions).toContain('payments');
    const dropFn = resolveConflict(syncDecisions(base), 'conflict-payments', 'drop-fn');
    expect(dropFn.functions).not.toContain('payments');
    expect(dropFn.consents['consent-payments']).toBeUndefined();
    expect(detectConflicts(dropFn)).toHaveLength(0);
  });

  it('switching a function off removes its questions and gates after sync', () => {
    let session = extracted(barber);
    session = toggleFunction(session, 'payments');
    const ids = evaluate(session).findings.map((finding) => finding.id);
    expect(ids).not.toContain('payments-when');
    expect(ids).not.toContain('consent-payments');
    expect(session.stackId).toBe('hosted-web');
  });

  it('keeps own adds in the person’s words and makes a default non-goal row when none are listed', () => {
    const added = addOwnAdd(extracted(barber), 'Text reminders 24 hours before the cut!');
    expect(added.error).toBeUndefined();
    expect(added.session.ownAdds).toEqual(['Text reminders 24 hours before the cut']);
    const compiled = compileSession(acceptDefaults(added.session));
    expect(compiled.promptMarkdown).toContain('Own add 1 (keep the user’s words): Text reminders 24 hours before the cut');
    expect(compiled.acceptance.some((check) => check.text.includes('Own add — Text reminders 24 hours before the cut'))).toBe(true);
    const noGoals: Session = { ...extracted(ledger), nonGoals: [] };
    expect(effectiveNonGoals(noGoals).length).toBeGreaterThan(0);
    const custom = addNonGoal(noGoals, 'no bank connections');
    expect(custom.session.nonGoals).toContain('No bank connections in v1.');
    expect(addNonGoal(noGoals, 'a').error).toBeTruthy();
  });
});

describe('compile: PRD, 12-part prompt and five tool exports', () => {
  it('emits 12 prompt parts and 12 PRD sections dated 24 December 2026', () => {
    const compiled = compileSession(prefillFromRaw(barber, 'chat'));
    expect(SPEC_DATE).toBe('24 December 2026');
    expect(compiled.promptParts).toHaveLength(12);
    expect(compiled.prdSections).toHaveLength(12);
    compiled.promptParts.forEach((part, index) => {
      expect(part.heading).toBe(`## Part ${index + 1} — ${part.title}`);
      expect(compiled.promptMarkdown).toContain(part.heading);
    });
    expect(compiled.promptMarkdown).toContain('> 24 December 2026 · written by Vortex local rules, not a model.');
    expect(compiled.prdMarkdown).toContain('# Chair & Comb — PRD');
    expect(compiled.wordCount).toBeGreaterThan(900);
    expect(compiled.lintPass).toBe(true);
    expect(compiled.lint).toHaveLength(10);
    expect(compiled.lint.every((check) => check.pass)).toBe(true);
    expect(compiled.gaps).toBe(0);
    expect(compiled.conflicts).toBe(0);
    expect(compiled.completeness.percent).toBe(100);
    expect(compiled.acceptance.length).toBeGreaterThanOrEqual(6);
  });

  it('writes the stack recipe with pinned versions, a why per library and a local eval score', () => {
    const compiled = compileSession(prefillFromRaw(barber, 'chat'));
    expect(compiled.stackId).toBe('hosted-web');
    expect(compiled.promptMarkdown).toContain('Recipe box: Hosted Next.js app');
    expect(compiled.promptMarkdown).toMatch(/next@15\.1\.0 — /);
    expect(compiled.promptMarkdown).toMatch(/prisma@6\.1\.0 — /);
    expect(compiled.promptMarkdown).toMatch(/Local eval: \d+(\.\d+)?\/10 on this brief/);
    expect(compiled.promptMarkdown).toContain('Curated seed 2026-12-24');
    for (const section of compiled.prdSections) {
      expect(section.body.trim().length).toBeGreaterThan(10);
    }
  });

  it('includes scope, non-goals, data nouns, screens, consent record, numbered limits and example output', () => {
    const compiled = compileSession(prefillFromRaw(barber, 'chat'));
    const prompt = compiled.promptMarkdown;
    expect(prompt).toContain('Booking times:');
    expect(prompt).toContain('Payments:');
    expect(prompt).toContain('Reminders and email:');
    expect(prompt).toContain('Do not build any of these in v1:');
    expect(prompt).toContain('- **Booking** (');
    expect(prompt).toContain('Primary action:');
    expect(prompt).toContain('States: Empty, Loading, Error, Success.');
    expect(prompt).toContain('Consent record:');
    expect(prompt).toContain('Example output:');
    expect(prompt).toContain('Acceptance checks:');
    expect(prompt).toMatch(/## Part 10 — Performance and limits\n\n1\. First paint/);
    expect(prompt).toContain('```bash\nnpm install\nnpx prisma migrate dev');
    const lintText = prompt.toLowerCase();
    for (const banned of ['needs owner', 'todo', 'tbd', '[add ', 'lorem ipsum']) {
      expect(lintText).not.toContain(banned);
    }
    for (const hype of ['unlock', 'supercharge', 'seamless', 'elevate', 'effortlessly', 'game-changing', 'revolutionary', 'cutting-edge', 'next-level', 'leverage', 'robust']) {
      expect(lintText).not.toContain(hype);
    }
  });

  it('writes a separate export for each coding tool with its own wrapper and file name', () => {
    const compiled = compileSession(prefillFromRaw(barber, 'chat'));
    expect(compiled.tools).toEqual([...TOOL_IDS]);
    for (const tool of TOOL_IDS) {
      const text = compiled.exports[tool];
      const name = compiled.exportNames[tool];
      expect(name).toBe(WRAPPERS[tool].fileName);
      expect(text.startsWith(`# ${WRAPPERS[tool].heading.replace('{name}', 'Chair & Comb')}\n`)).toBe(true);
      expect(text).toContain('## Part 1 — Role and objective');
      expect(text).toContain('## Part 12 — Delivery and response format');
      expect(text).toContain('References (curated seed, checked 2026-12-23');
      expect(text).toContain('No model key is used.');
    }
    expect(compiled.exportNames.claude).toBe('CLAUDE.md');
    expect(compiled.exportNames.opencode).toBe('AGENTS.md');
    expect(compiled.exportNames.codex).toBe('AGENTS.md');
    expect(compiled.exportNames.freebuff).toBe('FREEBUFF-PROMPT.md');
    expect(compiled.exports.opencode).toContain('In OpenCode, /vortex runs the local compiler and pastes this prompt.');
    expect(compiled.exports.codex).toContain('OpenAI Codex reads it before every task.');
    expect(compiled.exports.chat.startsWith('# Developer prompt — Chair & Comb')).toBe(true);
  });

  it('changes tokens live when the reference or accent mix changes', () => {
    const base = prefillFromRaw(barber, 'chat');
    const quiet = resolveTokens('quiet-paper', 'swiss-grid');
    expect(quiet.ground).toBe('#F5EFE2');
    expect(quiet.accent).toBe('#D4462F');
    expect(quiet.accentFrom).toBe('swiss-grid');
    const mixed = compileSession({ ...base, look: { reference: 'quiet-paper', accentFrom: 'swiss-grid' } });
    expect(mixed.promptMarkdown).toContain('accent from Swiss grid (#D4462F)');
    expect(mixed.prdMarkdown).toContain('Quiet paper');
    expect(mixed.tokens.referenceId).toBe('quiet-paper');
    expect(REFERENCES).toHaveLength(4);
  });

  it('follows the picked coding tool, pace, animations and helper subagent options', () => {
    const base = prefillFromRaw(barber, 'opencode');
    const tweaked: Session = {
      ...base,
      build: { ...base.build, pace: 'deep', animations: true, subagents: false, tool: 'freebuff' },
    };
    const compiled = compileSession(tweaked);
    expect(compiled.tool).toBe('freebuff');
    expect(compiled.exportNames[compiled.tool]).toBe('FREEBUFF-PROMPT.md');
    expect(compiled.promptMarkdown).toContain('Pace: Deep: build once, then run one read-only review pass');
    expect(compiled.promptMarkdown).toContain('Animations: On.');
    expect(compiled.promptMarkdown).toContain('Helper subagents: Off.');
    expect(compiled.promptMarkdown).toContain(`- Target tool: ${TOOL_LABELS.freebuff}.`);
  });
});

describe('session store', () => {
  it('round-trips a session through JSON and rejects bad files', () => {
    const session = prefillFromRaw(barber, 'opencode');
    const json = exportSessionJson(session);
    const loaded = importSessionJson(json);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.session).toEqual(session);
    expect(importSessionJson('not json').ok).toBe(false);
    const broken = JSON.parse(json) as Record<string, unknown>;
    broken.version = 2;
    expect(importSessionJson(JSON.stringify(broken)).ok).toBe(false);
    const missing = JSON.parse(json) as Record<string, unknown>;
    delete missing.answers;
    expect(importSessionJson(JSON.stringify(missing)).ok).toBe(false);
    expect(json).not.toContain('sk-');
    expect(STEP_IDS).toEqual(['dump', 'shape', 'look', 'decide', 'ship', 'loop']);
  });
});

describe('stream edit', () => {
  it('maps one sentence to a delta prompt with a delete list, a re-lint line and a version checkpoint', () => {
    const start = prefillFromRaw(barber, 'chat');
    const drop = applyStreamEdit(start, 'drop payments');
    expect(drop.ok).toBe(true);
    if (!drop.ok) return;
    expect(drop.session.functions).not.toContain('payments');
    expect(drop.delta.removed).toEqual(expect.arrayContaining(['Function: Payments', 'Screen: Checkout (delete it)', 'Data noun: Payment (delete it)']));
    expect(drop.delta.summary).toContain('dropped Payments');
    expect(drop.delta.relint).toMatch(/^Re-lint: /);
    expect(drop.session.stream.editsLeft).toBe(EDIT_BUDGET - 1);
    expect(drop.session.stream.versions).toHaveLength(1);
    expect(drop.session.stream.versions[0].id).toBe('v1');
    const deltaText = deltaPromptText(drop.session);
    expect(deltaText).toContain('## Delete list');
    expect(deltaText).toContain('- Function: Payments');
    expect(deltaText).toContain('## Re-lint');
    const after = compileSession(drop.session);
    expect(after.promptMarkdown).not.toContain('Payments:');
    expect(after.promptMarkdown).not.toContain('**Payment**');
  });

  it('handles rename, look, accent, tool, pace, animations, functions, non-goals and own adds', () => {
    const start = prefillFromRaw(barber, 'chat');
    const rename = applyStreamEdit(start, 'rename to Bright Chair');
    expect(rename.ok && rename.session.brief.name).toBe('Bright Chair');
    const look = applyStreamEdit(start, 'use Quiet paper');
    expect(look.ok && look.session.look.reference).toBe('quiet-paper');
    const accent = applyStreamEdit(start, 'accent from Swiss grid');
    expect(accent.ok && accent.session.look.accentFrom).toBe('swiss-grid');
    const tool = applyStreamEdit(start, 'for OpenCode');
    expect(tool.ok && tool.session.build.tool).toBe('opencode');
    expect(tool.ok && tool.delta.changed.join(' ')).toContain('Tool: Chat → OpenCode');
    const pace = applyStreamEdit(start, 'make it faster');
    expect(pace.ok && pace.session.build.pace).toBe('fast');
    const anim = applyStreamEdit(start, 'extra animations');
    expect(anim.ok && anim.session.build.animations).toBe(true);
    const add = applyStreamEdit(start, 'add search');
    expect(add.ok && add.session.functions).toContain('search');
    expect(add.ok && add.delta.added).toEqual(expect.arrayContaining(['Function: Search and filter']));
    const simpler = applyStreamEdit(start, 'make it simpler');
    expect(simpler.ok && simpler.session.functions).toEqual(['capture']);
    expect(simpler.ok && simpler.delta.removed.length).toBeGreaterThan(0);
    const custom = applyStreamEdit(start, 'add a loyalty stamp card');
    expect(custom.ok && custom.session.ownAdds).toEqual(['a loyalty stamp card']);
  });

  it('spends one edit per applied change, refuses unmapped edits without charge, and reverts cleanly', () => {
    let session = prefillFromRaw(barber, 'chat');
    const unmapped = applyStreamEdit(session, 'zzzz qqqq');
    expect(unmapped.ok).toBe(false);
    expect(session.stream.editsLeft).toBe(EDIT_BUDGET);
    const steps = ['rename to Chair Pro', 'add search', 'add a loyalty stamp card', 'for OpenCode', 'make it faster', 'extra animations'];
    for (const step of steps) {
      const result = applyStreamEdit(session, step);
      expect(result.ok).toBe(true);
      if (result.ok) session = result.session;
    }
    expect(session.stream.editsLeft).toBe(0);
    expect(session.stream.versions).toHaveLength(EDIT_BUDGET);
    const seventh = applyStreamEdit(session, 'rename to Late');
    expect(seventh.ok).toBe(false);
    if (!seventh.ok) expect(seventh.error).toContain('Edit budget reached');
    const reverted = revertToVersion(session, 'v2');
    expect(reverted.brief.name).toBe('Chair Pro');
    expect(reverted.functions).not.toContain('search');
    expect(reverted.stream.editsLeft).toBe(EDIT_BUDGET - 1);
    expect(reverted.stream.lastDelta).toBeNull();
  });
});

describe('local loop', () => {
  it('runs 13 steps with 3 approval cards and 2 preview checkpoints, and waits at every approval', () => {
    let session = goToLoop(prefillFromRaw(barber, 'opencode'));
    expect(loopSteps(session)).toHaveLength(13);
    expect(loopSteps(session).filter((step) => step.kind === 'approval')).toHaveLength(3);
    expect(loopSteps(session).filter((step) => step.kind === 'checkpoint')).toHaveLength(2);
    expect(loopProgress(session).percent).toBe(0);
    expect(loopProgress(session).workers).toHaveLength(7);
    for (let i = 0; i < 4; i += 1) session = advanceLoop(session);
    expect(loopProgress(session).current?.id).toBe('scope');
    session = advanceLoop(session);
    expect(loopProgress(session).current?.id).toBe('approval-scope');
    expect(loopProgress(session).current?.kind).toBe('approval');
    const stuck = advanceLoop(session);
    expect(loopProgress(stuck).current?.id).toBe('approval-scope');
    session = approveLoop(session, 'approval-scope', 'approved');
    expect(loopProgress(session).current?.id).toBe('data');
    session = runToNextCheckpoint(session);
    expect(loopProgress(session).current?.id).toBe('approval-data');
    session = approveLoop(session, 'approval-data', 'approved');
    session = runToNextCheckpoint(session);
    expect(loopProgress(session).current?.id).toBe('critic');
    expect(loopProgress(session).checkpointDone).toBe(1);
    session = advanceLoop(session);
    expect(loopProgress(session).current?.id).toBe('approval-final');
    const changes = approveLoop(session, 'approval-final', 'changes');
    expect(loopProgress(changes).current?.id).toBe('approval-final');
    expect(loopProgress(changes).needs.join(' ')).toContain('Changes requested');
    session = approveLoop(session, 'approval-final', 'approved');
    session = runToNextCheckpoint(session);
    const progress = loopProgress(session);
    expect(progress.complete).toBe(true);
    expect(progress.percent).toBe(100);
    expect(progress.checkpointDone).toBe(2);
    expect(progress.definition.every((item) => item.done)).toBe(true);
    expect(progress.approvals.every((approval) => approval.state === 'approved')).toBe(true);
  });

  it('restarting the loop from Ship resets turn progress but keeps the session answers', () => {
    let session = goToLoop(prefillFromRaw(barber, 'chat'));
    session = advanceLoop(advanceLoop(session));
    expect(loopProgress(session).turnIndex).toBe(2);
    const restarted = goToLoop(goToStep(session, 'ship'));
    expect(loopProgress(restarted).turnIndex).toBe(0);
    expect(restarted.step).toBe('loop');
    expect(restarted.answers).toEqual(session.answers);
  });
});

describe('local eval harness', () => {
  it('passes 10 briefs plus the GPUer fixture with 12 parts, 12 PRD sections, full completeness and clean lint', () => {
    const result = runEval();
    expect(result.total).toBe(10);
    expect(result.passed).toBe(10);
    expect(result.fixture.ok).toBe(true);
    expect(result.allOk).toBe(true);
    expect(result.fixture.id).toBe('gpu-er');
    for (const brief of [...result.briefs, result.fixture]) {
      expect(brief.ok, `${brief.id}: ${brief.warnings.join('; ')}`).toBe(true);
      expect(brief.completeness).toBe(100);
      expect(brief.promptParts).toBe(12);
      expect(brief.prdSections).toBe(12);
      expect(brief.acceptance).toBeGreaterThanOrEqual(6);
      expect(brief.lintPass).toBe(true);
      expect(brief.gaps).toBe(0);
      expect(brief.conflicts).toBe(0);
      expect(brief.words).toBeGreaterThan(900);
    }
    expect(result.stacks).toHaveLength(3);
    for (const stack of result.stacks) {
      expect(stack.score).toBeGreaterThan(0);
      expect(stack.score).toBeLessThanOrEqual(10);
    }
  });
});
