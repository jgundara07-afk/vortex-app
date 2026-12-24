import { CATALOG, proposedNonGoals } from './catalog.ts';
import { applyExtraction, extractIdea } from './extract.ts';
import { applyAnswer, ensureConsents, evaluate, resetAnswer, resolveConflict, syncDecisions } from './linter.ts';
import { loopSteps, loopProgress } from './loop.ts';
import { stackById, STACKS } from './stacks.ts';
import {
  emptySession,
  type AnswerValue,
  type BuildOptions,
  type LookChoice,
  type Session,
  type StepId,
} from './schema.ts';

function touch(session: Session): Session {
  return { ...session, updatedAt: new Date().toISOString() };
}

export function dumpInput(session: Session, raw: string, source: Session['source'] = 'paste'): Session {
  return touch({ ...session, step: 'dump', raw: raw.slice(0, 20000), source, extracted: false });
}

/** Runs local extraction and shows the confirm panel; the person can edit every field. */
export function extractDump(session: Session): Session {
  if (session.raw.trim().length < 8) return session;
  return applyExtraction(session, session.raw, session.source);
}

export function updateBrief(session: Session, patch: Partial<Session['brief']>): Session {
  return touch({ ...session, brief: { ...session.brief, ...patch } });
}

/** Confirms extraction, fills recommended stack/look and records consent defaults (No). */
export function confirmExtraction(session: Session): Session {
  const nonGoals = session.nonGoals.length > 0 ? session.nonGoals : proposedNonGoals(session.functions, []);
  const withConsents = ensureConsents({ ...session, nonGoals, extracted: true });
  return touch(syncDecisions({ ...withConsents, step: 'shape' }));
}

/** One-click path for Pro: fills every open Ask/Probe question with its preselect default. */
export function acceptDefaults(session: Session): Session {
  const ev = evaluate(session);
  let next = ensureConsents(session);
  const answers = { ...next.answers };
  ev.findings
    .filter((finding) => (finding.bucket === 'ask' || finding.bucket === 'probe') && !finding.resolved)
    .forEach((finding) => {
      answers[finding.id] = finding.defaultValue;
    });
  next = syncDecisions({ ...next, answers, updatedAt: new Date().toISOString() });
  return next;
}

/** Jumps to a step. Entering Decide, Ship or Loop records consent defaults and decision-log rows. */
export function goToStep(session: Session, step: StepId): Session {
  let next: Session = { ...session, step };
  if (step === 'decide' || step === 'ship' || step === 'loop') {
    next = syncDecisions(ensureConsents(next));
  }
  return touch(next);
}

/** Toggles a function card. The capture card is always on. */
export function toggleFunction(session: Session, id: string): Session {
  if (id === 'capture') return session;
  const on = session.functions.includes(id);
  const functions = on ? session.functions.filter((entry) => entry !== id) : [...session.functions, id];
  let next: Session = { ...session, functions };
  const stack = stackById(next.stackId);
  const needsCli = functions.includes('cli');
  const needsServer = CATALOG.some((item) => functions.includes(item.id) && item.needsServer);
  if ((needsCli && !stack.caps.cli) || (needsServer && !stack.caps.server)) {
    next = { ...next, stackId: needsCli ? 'cli-node' : 'hosted-web' };
  }
  return touch(syncDecisions(ensureConsents(next)));
}

export function addOwnAdd(session: Session, textRaw: string): { session: Session; error?: string } {
  const text = textRaw.replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').slice(0, 120);
  if (text.length < 3 || text.split(/\s+/).filter(Boolean).length < 2) return { session, error: 'Write at least two words.' };
  if (session.ownAdds.length >= 12) return { session, error: 'Own adds are full (12).' };
  if (session.ownAdds.some((entry) => entry.toLowerCase() === text.toLowerCase())) return { session, error: 'That own add is already in the list.' };
  return { session: touch(syncDecisions({ ...session, ownAdds: [...session.ownAdds, text] })) };
}

export function removeOwnAdd(session: Session, text: string): Session {
  return touch(syncDecisions({ ...session, ownAdds: session.ownAdds.filter((entry) => entry !== text) }));
}

function cleanGoal(textRaw: string): string {
  let text = textRaw.replace(/\s+/g, ' ').trim();
  text = text.replace(/^(?:no|never|without)\s+/i, 'No ').replace(/[.!?]+$/, '');
  if (!text) return '';
  text = text.charAt(0).toUpperCase() + text.slice(1);
  return /^No\b/.test(text) ? `${text} in v1.` : `${text}.`;
}

export function addNonGoal(session: Session, textRaw: string): { session: Session; error?: string } {
  const line = cleanGoal(textRaw);
  if (line.length < 6) return { session, error: 'Write a non-goal in a few words.' };
  if (session.nonGoals.length >= 16) return { session, error: 'Non-goals are full (16).' };
  if (session.nonGoals.some((goal) => goal.toLowerCase() === line.toLowerCase())) return { session, error: 'That non-goal is already listed.' };
  return { session: touch(syncDecisions({ ...session, nonGoals: [...session.nonGoals, line] })) };
}

export function toggleNonGoal(session: Session, line: string): Session {
  const on = session.nonGoals.includes(line);
  const nonGoals = on ? session.nonGoals.filter((goal) => goal !== line) : [...session.nonGoals, line];
  return touch(syncDecisions({ ...session, nonGoals }));
}

export function removeNonGoal(session: Session, line: string): Session {
  return touch(syncDecisions({ ...session, nonGoals: session.nonGoals.filter((goal) => goal !== line) }));
}

export function setLook(session: Session, patch: Partial<LookChoice>): Session {
  return touch({ ...session, look: { ...session.look, ...patch } });
}

export function setStack(session: Session, stackId: string): Session {
  const valid = STACKS.some((stack) => stack.id === stackId) ? stackId : session.stackId;
  return touch(syncDecisions(ensureConsents({ ...session, stackId: valid })));
}

export function setBuild(session: Session, patch: Partial<BuildOptions>): Session {
  return touch(syncDecisions(ensureConsents({ ...session, build: { ...session.build, ...patch } })));
}

export function answer(session: Session, ruleId: string, value: AnswerValue): Session {
  return touch(applyAnswer(session, ruleId, value));
}

export function clearAnswer(session: Session, ruleId: string): Session {
  return touch(resetAnswer(session, ruleId));
}

export function settleConflict(session: Session, conflictId: string, optionId: 'drop-fn' | 'drop-nongoal'): Session {
  return touch(resolveConflict(session, conflictId, optionId));
}

export function goToLoop(session: Session): Session {
  const synced = syncDecisions(ensureConsents(session));
  return touch({ ...synced, step: 'loop', loop: { ...synced.loop, turnIndex: 0, approvals: {}, checkpoints: 0 } });
}

/** Advances one loop step. Approval steps wait for Approve. */
export function advanceLoop(session: Session): Session {
  const progress = loopProgress(session);
  if (!progress.current) return session;
  if (progress.current.kind === 'approval' && session.loop.approvals[progress.current.id] !== 'approved') return session;
  const nextIndex = Math.min(progress.turnIndex + 1, progress.total);
  const passedCheckpoint = progress.current.kind === 'checkpoint';
  return touch({
    ...session,
    loop: {
      ...session.loop,
      turnIndex: nextIndex,
      checkpoints: session.loop.checkpoints + (passedCheckpoint ? 1 : 0),
    },
  });
}

export function approveLoop(session: Session, stepId: string, decision: 'approved' | 'changes'): Session {
  const approvals = { ...session.loop.approvals, [stepId]: decision };
  let next: Session = { ...session, loop: { ...session.loop, approvals } };
  if (decision === 'approved') {
    const steps = loopSteps(next);
    if (steps[next.loop.turnIndex]?.id === stepId) next = advanceLoop(next);
  }
  return touch(next);
}

/** Runs the loop forward until an approval card or the end. */
export function runToNextCheckpoint(session: Session): Session {
  let next = session;
  for (let i = 0; i < 20; i += 1) {
    const progress = loopProgress(next);
    if (!progress.current) break;
    if (progress.current.kind === 'approval' && next.loop.approvals[progress.current.id] !== 'approved') break;
    if (progress.current.kind === 'checkpoint') {
      next = advanceLoop(next);
      break;
    }
    next = advanceLoop(next);
  }
  return next;
}

/** Session used by the CLI, eval harness and screenshot seeding. */
export function prefillFromRaw(raw: string, tool: Session['build']['tool'] = 'chat', lookId?: string, stackId?: string): Session {
  const base = emptySession();
  const extracted = extractIdea(raw);
  const brief = extracted.brief;
  let session: Session = {
    ...base,
    source: 'paste',
    raw: raw.slice(0, 20000),
    brief,
    extracted: true,
    functions: extracted.functions,
    nonGoals: extracted.nonGoals,
    look: { reference: lookId || extracted.look, accentFrom: null },
    stackId: stackId || 'local-web',
    build: { ...base.build, tool },
  };
  // Stack: keep a valid explicit pick, otherwise use the recommendation.
  if (!stackId) {
    const recommended = extracted.functions.includes('cli')
      ? 'cli-node'
      : extracted.functions.some((id) => CATALOG.find((item) => item.id === id)?.needsServer)
        ? 'hosted-web'
        : 'local-web';
    session = { ...session, stackId: recommended };
  }
  session = ensureConsents(session);
  session = acceptDefaults(session);
  session = goToStep(session, 'ship');
  return session;
}
