import { BUILD_PACES } from '../content/questions';
import type { AgentId, Answers, LoopTurn, SectionId } from '../types';
import { buildClarify } from './clarify';
import { AGENT_SHORT_WORDS } from '../content/roles';
import { SECTION_ORDER, assembleSpec, bandFor, buildSpec, countWords, percentFor, type SpecBuild } from './spec';

export const AGENT_IDS: AgentId[] = ['interviewer', 'references', 'design', 'architect', 'spec', 'critic', 'conflicts'];

export const AGENT_NAMES: Record<AgentId, string> = {
  interviewer: 'Interviewer',
  references: 'Reference hunter',
  design: 'Design researcher',
  architect: 'Architect',
  spec: 'Spec writer',
  critic: 'Critic',
  conflicts: 'Conflict detector',
};

export { AGENT_SHORT_WORDS };

export const AGENT_ROLES: Record<AgentId, string> = {
  interviewer: 'Quick questions',
  references: 'Reference pack',
  design: 'Colour and type',
  architect: 'Stack, data, screens',
  spec: 'Words and states',
  critic: 'Tests and gaps',
  conflicts: 'Clashes in answers',
};

export interface LoopPlan {
  spec: SpecBuild;
  turns: LoopTurn[];
  /** Total turns that belong to each helper, used for the small tick marks under each node. */
  agentTotals: Record<AgentId, number>;
  /** True while the loop runs on local rules with no model key. */
  stub: boolean;
}

export interface LoopProgress {
  turnIndex: number;
  total: number;
  percent: number;
  band: string;
  done: SectionId[];
  revised: SectionId[];
  markdown: string;
  words: number;
  /** The turn that runs next, or null when every turn is done. */
  next: LoopTurn | null;
  /** Turns finished for each helper. */
  agentDone: Record<AgentId, number>;
  /** Helper that is working now (or will work next), or null at the start and at the end. */
  activeAgent: AgentId | null;
  complete: boolean;
}

export function autoSecondsFor(turns: number): number {
  return Math.round(0.7 + Math.max(0, turns - 1) * 1.6);
}

function eyebrowFor(agent: AgentId, kind: LoopTurn['kind']): string {
  const name = AGENT_NAMES[agent].toUpperCase();
  if (kind === 'verdict' || kind === 'fix-verdict' || kind === 'care-verdict') return 'ORCHESTRATOR · CHECK';
  if (kind === 'ask' || kind === 'fix-ask' || kind === 'care-ask') return `ORCHESTRATOR → ${name}`;
  if (kind === 'work' || kind === 'fix-work' || kind === 'care-work') return `${name} · WORKING`;
  return `${name} → ORCHESTRATOR`;
}

function emptyTotals(): Record<AgentId, number> {
  return { interviewer: 0, references: 0, design: 0, architect: 0, spec: 0, critic: 0, conflicts: 0 };
}

/**
 * Builds the full turn list from the answers.
 * Seven helpers each get four turns (ask, work, hand back, verdict).
 * Fast pace drops the hand-back turns. Careful pace adds a second read-only Critic pass.
 * When Critic finds a must-have with no screen, Architect gets four more turns to close the gap.
 */
export function buildLoop(answers: Answers): LoopPlan {
  const spec = buildSpec(answers);
  const { reference, name, gap, entities, architecture } = spec;
  const clarify = buildClarify(answers);
  const conflicts = clarify.filter((item) => item.kind === 'conflict');
  const pace = BUILD_PACES.find((item) => item.id === answers.build.pace) ?? BUILD_PACES[1];
  const fast = pace.id === 'fast';
  const careful = pace.id === 'careful';
  const turns: LoopTurn[] = [];

  const add = (
    id: string,
    agent: AgentId,
    kind: LoopTurn['kind'],
    travel: LoopTurn['travel'],
    entry: string,
    now: string,
    extra: Pick<LoopTurn, 'unlocks' | 'revises'> = {},
  ) => {
    turns.push({ id, agent, kind, eyebrow: eyebrowFor(agent, kind), entry, now, travel, ...extra });
  };

  // The four-turn shape every helper follows in Balanced and Careful.
  const runHelper = (
    agent: AgentId,
    slug: string,
    ask: [string, string],
    work: [string, string],
    back: [string, string],
    verdict: [string, string],
    unlocks?: SectionId,
  ) => {
    add(`${slug}-ask`, agent, 'ask', 'o-to-a', ask[0], ask[1]);
    add(`${slug}-work`, agent, 'work', 'at-agent', work[0], work[1], unlocks ? { unlocks } : {});
    if (!fast) add(`${slug}-back`, agent, 'handback', 'a-to-o', back[0], back[1]);
    add(`${slug}-verdict`, agent, 'verdict', 'at-orchestrator', verdict[0], verdict[1]);
  };

  // 1. Interviewer
  const clarifyEntry =
    conflicts.length > 0
      ? `Interviewer settled ${clarify.length} quick answers, including ${conflicts.length} ${
          conflicts.length === 1 ? 'clash' : 'clashes'
        } between your answers.`
      : `Interviewer settled ${clarify.length} quick answers. No clashes were found in your answers.`;
  runHelper(
    'interviewer',
    'interviewer',
    ['The orchestrator asked Interviewer to check the quick answers before the build.', 'Asking Interviewer to check the quick answers.'],
    [clarifyEntry, 'Interviewer is turning your quick answers into a short list.'],
    ['Interviewer sent the quick answers back to the orchestrator.', 'Interviewer is handing the quick answers back.'],
    ['The orchestrator added the quick answers to your spec.', 'The orchestrator is checking the quick answers.'],
    'clarify',
  );

  // 2. Reference hunter
  runHelper(
    'references',
    'references',
    [
      `The orchestrator asked Reference hunter to find the references behind ${reference.name}.`,
      `Asking Reference hunter to find the references behind ${reference.name}.`,
    ],
    [
      `Reference hunter matched ${reference.name} to ${reference.closeTo}. Live web search needs a model key.`,
      `Reference hunter is matching ${reference.name} to real products.`,
    ],
    ['Reference hunter sent the references back to the orchestrator.', 'Reference hunter is handing the references back.'],
    ['The orchestrator added the references to your spec.', 'The orchestrator is checking the references.'],
    'references',
  );

  // 3. Design researcher
  runHelper(
    'design',
    'design',
    [
      `The orchestrator asked Design researcher to turn ${reference.name} into exact design rules.`,
      `Asking Design researcher to turn ${reference.name} into exact design rules.`,
    ],
    [
      `Design researcher set the colours, type, spacing and button rules for ${reference.name}.`,
      'Design researcher is writing the design rules.',
    ],
    ['Design researcher sent the design rules back to the orchestrator.', 'Design researcher is handing the design rules back.'],
    ['The orchestrator added the design rules to your spec.', 'The orchestrator is checking the design rules.'],
    'design',
  );

  // 4. Architect
  runHelper(
    'architect',
    'architect',
    [
      `The orchestrator asked Architect to plan the first build for ${name}.`,
      `Asking Architect to plan the first build for ${name}.`,
    ],
    [
      `Architect picked ${architecture.chosen.name.toLowerCase()} and planned ${spec.screensInitial.length} ${
        spec.screensInitial.length === 1 ? 'screen' : 'screens'
      } in ${architecture.buildOrder.length} build steps.`,
      'Architect is planning the stack, data, screens and build order.',
    ],
    ['Architect sent the plan back to the orchestrator.', 'Architect is handing the plan back.'],
    ['The orchestrator added the architecture to your spec.', 'The orchestrator is checking the architecture.'],
    'architecture',
  );

  // 5. Spec writer
  runHelper(
    'spec',
    'spec',
    [
      'The orchestrator asked Spec writer to write the labels people will read.',
      'Asking Spec writer to write the labels and states.',
    ],
    ['Spec writer set the tone and wrote the empty, error and success lines.', 'Spec writer is writing the labels and states.'],
    ['Spec writer sent the words back to the orchestrator.', 'Spec writer is handing the words back.'],
    ['The orchestrator added the words and states to your spec.', 'The orchestrator is checking the words.'],
    'copy',
  );

  // 6. Conflict detector
  const conflictEntry =
    conflicts.length > 0
      ? `Conflict detector found ${conflicts.length} ${conflicts.length === 1 ? 'clash' : 'clashes'} between your answers and recorded how each one was settled.`
      : 'Conflict detector checked your answers and found no clashes.';
  runHelper(
    'conflicts',
    'conflicts',
    [
      'The orchestrator asked Conflict detector to check your answers against each other.',
      'Asking Conflict detector to check your answers against each other.',
    ],
    [conflictEntry, 'Conflict detector is checking your answers against each other.'],
    ['Conflict detector sent the result back to the orchestrator.', 'Conflict detector is handing the result back.'],
    ['The orchestrator added the conflict check to your spec.', 'The orchestrator is checking the conflict list.'],
    'conflicts',
  );

  // 7. Critic
  add(
    'critic-ask',
    'critic',
    'ask',
    'o-to-a',
    'The orchestrator asked Critic to test the plan against your must-haves and done line.',
    'Asking Critic to test the plan against your answers.',
  );
  const dataEntry =
    entities.length > 0
      ? `Critic checked ${entities.length} ${entities.length === 1 ? 'thing' : 'things'} to store against your must-haves.`
      : 'Critic found nothing to store yet and marked it NEEDS OWNER.';
  add(
    'critic-work',
    'critic',
    'work',
    'at-agent',
    gap.active ? `Critic found a gap: ${gap.summary}` : `Critic tested every must-have and found no gaps. ${dataEntry}`,
    'Critic is testing the plan against your answers.',
    gap.active ? {} : { unlocks: 'checks' },
  );
  if (!fast) {
    add('critic-back', 'critic', 'handback', 'a-to-o', 'Critic sent the result back to the orchestrator.', 'Critic is handing the result back.');
  }
  add(
    'critic-verdict',
    'critic',
    'verdict',
    'at-orchestrator',
    gap.active
      ? 'The orchestrator sent the gap back to Architect.'
      : 'The orchestrator closed the loop. Everything in your spec is covered.',
    gap.active ? 'The orchestrator is sending the gap back to Architect.' : 'The orchestrator is closing the loop.',
  );

  if (gap.active) {
    add(
      'fix-ask',
      'architect',
      'fix-ask',
      'o-to-a',
      `The orchestrator asked Architect to cover ${gap.labels.join(' and ')}.`,
      'Asking Architect to cover the gap Critic found.',
    );
    add(
      'fix-work',
      'architect',
      'fix-work',
      'at-agent',
      `Architect added ${gap.addedLabel} to the screens and flow.`,
      'Architect is adding the missing screens.',
      { revises: 'architecture' },
    );
    if (!fast) {
      add('fix-back', 'architect', 'fix-back', 'a-to-o', 'Architect sent the update back to the orchestrator.', 'Architect is handing the update back.');
    }
    add(
      'fix-verdict',
      'critic',
      'fix-verdict',
      'at-orchestrator',
      'Critic confirmed the gap is closed. The orchestrator added the final checks to your spec.',
      'Critic is confirming the gap is closed.',
      { unlocks: 'checks' },
    );
  }

  if (careful) {
    add(
      'care-ask',
      'critic',
      'care-ask',
      'o-to-a',
      'The orchestrator asked Critic for a second read-only pass on the finished spec.',
      'Asking Critic for a second read-only pass.',
    );
    add(
      'care-work',
      'critic',
      'care-work',
      'at-agent',
      'Critic re-read every section against your answers and found nothing new to fix.',
      'Critic is re-reading the finished spec.',
    );
    add(
      'care-back',
      'critic',
      'care-back',
      'a-to-o',
      'Critic sent the second-pass receipt back to the orchestrator.',
      'Critic is handing the second-pass receipt back.',
    );
    add(
      'care-verdict',
      'critic',
      'care-verdict',
      'at-orchestrator',
      'The orchestrator closed the loop after the second Critic pass.',
      'The orchestrator is closing the loop.',
    );
  }

  const agentTotals = emptyTotals();
  turns.forEach((turn) => {
    agentTotals[turn.agent] += 1;
  });

  return { spec, turns, agentTotals, stub: true };
}

export function progressAt(plan: LoopPlan, rawIndex: number): LoopProgress {
  const total = plan.turns.length;
  const turnIndex = Math.max(0, Math.min(total, Math.floor(rawIndex)));
  const percent = percentFor(turnIndex, total);
  const doneSet = new Set<SectionId>();
  const revisedSet = new Set<SectionId>();
  const agentDone = emptyTotals();

  for (let i = 0; i < turnIndex; i += 1) {
    const turn = plan.turns[i];
    agentDone[turn.agent] += 1;
    if (turn.unlocks) doneSet.add(turn.unlocks);
    if (turn.revises) revisedSet.add(turn.revises);
  }

  const done = SECTION_ORDER.filter((id) => doneSet.has(id));
  const revised = SECTION_ORDER.filter((id) => revisedSet.has(id));
  const markdown = assembleSpec(plan.spec.answers, done, revised);
  const next = turnIndex < total ? plan.turns[turnIndex] : null;

  let activeAgent: AgentId | null = null;
  if (next && turnIndex > 0) {
    if (
      next.kind === 'work' ||
      next.kind === 'handback' ||
      next.kind === 'fix-work' ||
      next.kind === 'fix-back' ||
      next.kind === 'care-work' ||
      next.kind === 'care-back' ||
      next.kind === 'ask' ||
      next.kind === 'fix-ask' ||
      next.kind === 'care-ask'
    ) {
      activeAgent = next.agent;
    }
  }

  return {
    turnIndex,
    total,
    percent,
    band: bandFor(percent),
    done,
    revised,
    markdown,
    words: countWords(markdown),
    next,
    agentDone,
    activeAgent,
    complete: turnIndex >= total,
  };
}
