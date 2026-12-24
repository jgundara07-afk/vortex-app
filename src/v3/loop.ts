import { compileSession } from './compile.ts';
import { TOOL_LABELS, type Session } from './schema.ts';

export interface LoopStep {
  id: string;
  worker: string;
  title: string;
  narration: string;
  kind: 'work' | 'checkpoint' | 'approval';
  needs?: string;
}

export interface LoopDoD {
  id: string;
  label: string;
  stepId: string;
  done: boolean;
}

export interface WorkerState {
  name: string;
  status: 'working' | 'done' | 'waiting';
  line: string;
}

export interface LoopProgress {
  steps: LoopStep[];
  turnIndex: number;
  total: number;
  current: LoopStep | null;
  complete: boolean;
  percent: number;
  definition: LoopDoD[];
  workers: WorkerState[];
  approvals: Array<{ id: string; title: string; question: string; state: 'pending' | 'changes' | 'approved' }>;
  needs: string[];
  nextLine: string;
  checkpointDone: number;
}

const WORKER_NAMES = [
  'Interviewer',
  'Reference hunter',
  'Design researcher',
  'Conflict detector',
  'Architect',
  'Spec writer',
  'Critic',
];

/** Deterministic local-stub loop: 13 steps, three approval cards, two preview checkpoints. */
export function loopSteps(session: Session): LoopStep[] {
  const compiled = compileSession(session);
  const ev = compiled.completeness;
  const conflicts = compiled.conflicts;
  const lintFails = compiled.lint.filter((check) => !check.pass);
  const tool = TOOL_LABELS[session.build.tool];
  const stack = compiled.stackName;
  const passCount = compiled.lint.filter((check) => check.pass).length;
  const name = compiled.title;
  const users = session.brief.users || 'the people in the brief';
  const reference = compiled.tokens.name;
  const accent = compiled.tokens.accentFrom ? `accent from ${compiled.tokens.accentFrom}` : 'own accent';
  const nounNames = compiled.prdSections.find((section) => section.id === 'data')?.body.match(/\*\*[A-Z][A-Za-z]+\*\*/g)?.length ?? 1;
  const screenCount = compiled.screens.length;
  const functionCount = session.functions.length;

  return [
    {
      id: 'brief',
      worker: 'Interviewer',
      title: 'Brief locked',
      kind: 'work',
      narration: `Interviewer locked the brief: ${name}, for ${users}. Completeness is ${ev.percent}%.`,
    },
    {
      id: 'tokens',
      worker: 'Reference hunter',
      title: 'Reference checked',
      kind: 'work',
      narration: `Reference hunter matched ${reference} from the curated seed and listed its sources.`,
    },
    {
      id: 'design',
      worker: 'Design researcher',
      title: 'Tokens locked',
      kind: 'work',
      narration: `Design researcher locked ${reference} tokens with ${accent}, ${compiled.tokens.radius}px corners and a ${compiled.tokens.buttonHeight}px button.`,
    },
    {
      id: 'conflict',
      worker: 'Conflict detector',
      title: 'Conflicts checked',
      kind: 'work',
      narration:
        conflicts > 0
          ? `Conflict detector found ${conflicts} conflict${conflicts === 1 ? '' : 's'} between Scope and Non-goals. Resolve before the handoff.`
          : 'Conflict detector found no conflicts between Scope and Non-goals.',
    },
    {
      id: 'scope',
      worker: 'Architect',
      title: 'Scope planned',
      kind: 'work',
      narration: `Architect planned ${screenCount} screens and ${nounNames} data noun${nounNames === 1 ? '' : 's'} from ${functionCount} function${functionCount === 1 ? '' : 's'} on the ${stack} recipe.`,
    },
    {
      id: 'approval-scope',
      worker: 'Orchestrator',
      title: 'Approve scope',
      kind: 'approval',
      narration: 'Scope, stack and build options are ready for your check.',
      needs: 'Approve the scope and stack, or ask for a change.',
    },
    {
      id: 'data',
      worker: 'Architect',
      title: 'Data model drafted',
      kind: 'work',
      narration: `Architect drafted the data model with ${nounNames} noun${nounNames === 1 ? '' : 's'}, validated on load.`,
    },
    {
      id: 'approval-data',
      worker: 'Orchestrator',
      title: 'Approve the data model',
      kind: 'approval',
      narration: 'Check the nouns and storage before the screens are specified.',
      needs: 'Approve the data model, or ask for a change.',
    },
    {
      id: 'screens',
      worker: 'Spec writer',
      title: 'Screens specified',
      kind: 'work',
      narration: `Spec writer wrote ${screenCount} screen${screenCount === 1 ? '' : 's'}, each with one primary action and empty, loading, error and success states.`,
    },
    {
      id: 'prompt',
      worker: 'Spec writer',
      title: 'Prompt assembled',
      kind: 'checkpoint',
      narration: `Spec writer assembled the 12-part prompt for ${tool} with ${compiled.wordCount} words and ${compiled.acceptance.length} acceptance checks.`,
    },
    {
      id: 'critic',
      worker: 'Critic',
      title: 'Critic check',
      kind: 'work',
      narration:
        compiled.lintPass && compiled.gaps === 0 && conflicts === 0
          ? `Critic (read-only) tested the prompt against every linter rule: ${passCount} of ${compiled.lint.length} pass, 0 gaps.`
          : `Critic (read-only) found ${compiled.gaps + lintFails.length + conflicts} open item${compiled.gaps + lintFails.length + conflicts === 1 ? '' : 's'}: ${[...lintFails.map((check) => check.label), ...(conflicts > 0 ? ['Scope conflict'] : []), ...(compiled.gaps > 0 ? ['open question'] : [])].slice(0, 2).join(', ')}.`,
    },
    {
      id: 'approval-final',
      worker: 'Orchestrator',
      title: 'Approve the handoff',
      kind: 'approval',
      narration: `The prompt for ${tool} is ready. Your approval closes the loop; the critic never approves its own work.`,
      needs: 'Approve the handoff and copy the prompt.',
    },
    {
      id: 'done',
      worker: 'Orchestrator',
      title: 'Handoff ready',
      kind: 'checkpoint',
      narration: `Loop closed. Paste the ${tool} prompt and start the build.`,
    },
  ];
}

const DOD_DEFS: Array<{ id: string; label: string; stepId: string }> = [
  { id: 'scope', label: 'Scope, stack and options approved', stepId: 'approval-scope' },
  { id: 'design', label: 'Design tokens locked', stepId: 'design' },
  { id: 'data', label: 'Data model approved', stepId: 'approval-data' },
  { id: 'screens', label: 'Screens specified', stepId: 'screens' },
  { id: 'prompt', label: '12-part prompt assembled', stepId: 'prompt' },
  { id: 'critic', label: 'Critic check passed', stepId: 'critic' },
  { id: 'handoff', label: 'Handoff approved', stepId: 'approval-final' },
];

/** Progress against the definition of done, worker status and pending approval cards. */
export function loopProgress(session: Session): LoopProgress {
  const steps = loopSteps(session);
  const total = steps.length;
  const turnIndex = Math.min(Math.max(session.loop.turnIndex, 0), total);

  const stepDone = (step: LoopStep) => {
    const index = steps.findIndex((entry) => entry.id === step.id);
    if (index < 0) return false;
    const passed = turnIndex > index;
    if (!passed) return false;
    if (step.kind === 'approval') return session.loop.approvals[step.id] === 'approved';
    return true;
  };

  const definition: LoopDoD[] = DOD_DEFS.map((def) => {
    const step = steps.find((entry) => entry.id === def.stepId);
    return { ...def, done: step ? stepDone(step) : false };
  });
  const percent = Math.round((definition.filter((item) => item.done).length / definition.length) * 100);
  const complete = turnIndex >= total && definition.every((item) => item.done);
  const current = turnIndex < total ? steps[turnIndex] : null;

  const workers: WorkerState[] = WORKER_NAMES.map((name) => {
    const own = steps.filter((step) => step.worker === name);
    const working = current?.worker === name;
    const allDone = own.length > 0 && own.every((step) => stepDone(step));
    const done = own.filter((step) => stepDone(step)).length;
    const status: WorkerState['status'] = working ? 'working' : allDone ? 'done' : 'waiting';
    const line = working
      ? current.title
      : allDone
        ? `${done} of ${own.length} steps done`
        : own.length === 0
          ? 'No steps this run'
          : `${done} of ${own.length} steps done`;
    return { name, status, line };
  });

  const approvals = steps
    .filter((step) => step.kind === 'approval')
    .map((step) => {
      const state: 'pending' | 'changes' | 'approved' =
        session.loop.approvals[step.id] === 'approved' ? 'approved' : session.loop.approvals[step.id] === 'changes' ? 'changes' : 'pending';
      return { id: step.id, title: step.title, question: step.needs ?? '', state };
    });

  const needs: string[] = [];
  if (current?.kind === 'approval') {
    if (session.loop.approvals[current.id] === 'changes') {
      needs.push('Changes requested. Use Change to edit the plan, then approve again.');
    } else if (session.loop.approvals[current.id] !== 'approved') {
      needs.push(current.needs ?? 'Approve to continue.');
    }
  }
  const nextLine = complete
    ? 'Loop closed. Copy the prompt and paste it into your coding tool.'
    : current
      ? current.kind === 'approval'
        ? `${current.worker}: ${current.title}`
        : `${current.worker} is working on: ${current.title}`
      : 'Loop closed.';

  return {
    steps,
    turnIndex,
    total,
    current,
    complete,
    percent,
    definition,
    workers,
    approvals,
    needs,
    nextLine,
    checkpointDone: steps.filter((step) => step.kind === 'checkpoint' && stepDone(step)).length,
  };
}
