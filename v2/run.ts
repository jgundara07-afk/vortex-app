import { CATALOG } from '../v3/catalog.ts';
import type { Session } from '../v3/schema.ts';
import type { V2Compiled } from './contracts.ts';
import { deriveFirstActionFromIdea, deriveNameFromIdea, deriveScopeFromIdea } from './infer.ts';
import { cardById, resolveCardTokens } from './refcards.ts';
import { resolveTeamStack, type TeamStandards } from './team.ts';

export type AgentId = 'lead' | 'plan' | 'design' | 'build' | 'qa';
export type AgentState = 'idle' | 'working' | 'waiting' | 'done' | 'failed';
export type RunSource = 'local' | 'model';

export interface RunAgent {
  id: AgentId;
  name: string;
  role: string;
  state: AgentState;
}

export interface DoneItem {
  id: string;
  label: string;
  detail: string;
  done: boolean;
}

export interface RunStill {
  kind: 'desktop' | 'mobile';
  brand: string;
  title: string;
  subtitle: string;
  items: string[];
  cta: string;
  cardName: string;
  ground: string;
  surface: string;
  ink: string;
  soft: string;
  accent: string;
  line: string;
  radius: number;
  note?: string;
  round: number;
  codeFiles: Array<{ file: string; lines: string[] }>;
}

export interface RunChange {
  id: string;
  agent: AgentId;
  file: string;
  summary: string;
  detail: string;
  snippet: string[];
  status: 'accepted' | 'waiting';
  time: string;
  kind: 'file' | 'checkpoint' | 'rework';
  still?: RunStill;
  round?: number;
}

export interface Narration {
  step: number;
  happened: string;
  next: string;
  ask: string;
  line: string;
}

export interface RunCheckpoint {
  kind: 'desktop' | 'mobile';
  round: number;
  fileId: string;
}

export interface RunState {
  status: 'running' | 'waiting' | 'done';
  source: RunSource;
  model?: string;
  modelLines?: string[];
  stage: number;
  agents: Record<AgentId, AgentState>;
  done: DoneItem[];
  changes: RunChange[];
  narration: Narration[];
  current: Narration;
  checkpoint: RunCheckpoint | null;
  stillNote: string;
}

export type RunEvent = { type: 'tick' } | { type: 'accept' } | { type: 'send-back'; note: string };

const AGENT_DEFS: Array<{ id: AgentId; name: string; role: string }> = [
  { id: 'lead', name: 'Lead', role: 'Keeps the run in order' },
  { id: 'plan', name: 'Plan', role: 'Turns scope into a done list' },
  { id: 'design', name: 'Design', role: 'Writes the token file' },
  { id: 'build', name: 'Build', role: 'Builds the screen and path' },
  { id: 'qa', name: 'QA', role: 'Checks stills and states' },
];

function slugOf(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  return slug || 'build';
}

function scopeList(session: Session): string[] {
  const labels = session.functions.filter((id) => id !== 'capture').map((id) => CATALOG.find((item) => item.id === id)?.label ?? id);
  const all = [...labels, ...session.ownAdds].filter((item) => item.trim().length > 0);
  if (all.length > 0) return all;
  const derived =
    deriveFirstActionFromIdea(session.raw) ||
    deriveScopeFromIdea(session.raw) ||
    deriveNameFromIdea(session.raw) ||
    session.brief.name.trim();
  return derived ? [derived] : [];
}

function productName(session: Session): string {
  return session.brief.name.trim() || deriveNameFromIdea(session.raw) || 'The build';
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function timeLabel(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function stillFor(
  session: Session,
  kind: 'desktop' | 'mobile',
  note: string,
  round: number,
  changes: RunChange[] = [],
): RunStill {
  const card = cardById(session.look.reference);
  const tokens = resolveCardTokens(card.id, session.look.accentFrom);
  const product = productName(session);
  const listedScope = scopeList(session).slice(0, 4);
  const scope = listedScope.length > 0 ? listedScope : [product];
  const hasPayments = session.functions.includes('payments');
  const hasBookings = session.functions.includes('bookings');
  const goal = session.brief.goal.trim();
  const cta = hasPayments ? 'Book and pay deposit' : hasBookings ? 'Book a time' : 'Start now';
  const codeFiles = changes
    .filter((change) => change.kind === 'file' && change.snippet.length > 0 && !change.file.endsWith('.md'))
    .slice(0, kind === 'mobile' ? 2 : 4)
    .map((change) => ({
      file: change.file,
      lines: change.snippet.map((line) => {
        if (line.startsWith('+ ')) return line.slice(2);
        if (line.startsWith('+') || line.startsWith('-') || line.startsWith(' ')) return line.slice(1);
        return line;
      }),
    }));
  return {
    kind,
    brand: product.toUpperCase(),
    title: product,
    subtitle: goal ? goal.replace(/\.$/, '') : scope.join(', '),
    items: scope,
    cta,
    cardName: card.name,
    ground: tokens.ground,
    surface: tokens.surface,
    ink: tokens.ink,
    soft: tokens.soft,
    accent: tokens.accent,
    line: tokens.line,
    radius: tokens.radius,
    note: note.trim() || undefined,
    round,
    codeFiles,
  };
}

function snippetSummary(snippet: string[]): string {
  const adds = snippet.filter((line) => line.startsWith('+')).length;
  const dels = snippet.filter((line) => line.startsWith('-')).length;
  return `+${adds} -${dels}`;
}

/** Real scripted local run plan built from the session and compiled prompt. No model needed. */
export function buildRun(session: Session, compiled: V2Compiled, source: RunSource = 'local', modelLines?: string[], model?: string, team?: TeamStandards | null): RunState {
  const card = cardById(session.look.reference);
  const tokens = resolveCardTokens(card.id, session.look.accentFrom);
  const resolvedStack = resolveTeamStack(session.stackId, team);
  const stack = resolvedStack.base;
  const product = productName(session);
  const scope = scopeList(session);
  const done: DoneItem[] = [
    { id: 'scope', label: 'Scope mapped to a done list', detail: scope.slice(0, 3).join(', ') || product, done: false },
    { id: 'card', label: `Reference card linked: ${card.name}`, detail: `${card.closeTo}, ${card.category}`, done: false },
    { id: 'tokens', label: 'Token file written', detail: `ground ${tokens.ground}, surface ${tokens.surface}, ink ${tokens.ink}, accent ${tokens.accent}, radius ${tokens.radius}px`, done: false },
    { id: 'stack', label: `Stack scaffold ready: ${resolvedStack.name}`, detail: `${stack.libs.length} libraries at pinned versions`, done: false },
    { id: 'screen', label: `Main screen built: ${product}`, detail: `Layout works at 1440px and 375px with no sideways scroll.`, done: false },
    { id: 'path', label: `Core path built: ${scope.slice(0, 2).join(' + ') || product}`, detail: 'One working path from the first screen to the done state.', done: false },
    { id: 'states', label: 'Empty, loading, error and done states built', detail: 'Each state is reachable and shows plain words.', done: false },
    { id: 'shot1440', label: '1440 screenshot checkpoint accepted', detail: 'Desktop still checked at 1440 x 900.', done: false },
    { id: 'shot375', label: '375 screenshot checkpoint accepted', detail: 'Phone still checked at 375 x 812.', done: false },
    { id: 'accept', label: 'Acceptance checks pass on the built screen', detail: `Compiled prompt passed ${compiled.lintPassed}/${compiled.lintChecks} checks.`, done: false },
  ];
  const first: Narration = {
    step: 0,
    happened: 'Run is ready from the compiled prompt.',
    next: 'Start the lead node and map the scope.',
    ask: 'Nothing yet. The first checkpoint comes after the screen is built.',
    line: 'Run is ready. Press play to watch the local demo.',
  };
  return {
    status: 'running',
    source,
    model,
    modelLines: modelLines && modelLines.length > 0 ? modelLines.slice(0, 24) : undefined,
    stage: 0,
    agents: { lead: 'idle', plan: 'idle', design: 'idle', build: 'idle', qa: 'idle' },
    done,
    changes: [],
    narration: [],
    current: first,
    checkpoint: null,
    stillNote: '',
  };
}

function cloneRun(run: RunState): RunState {
  return {
    ...run,
    agents: { ...run.agents },
    done: run.done.map((item) => ({ ...item })),
    changes: run.changes.map((change) => ({ ...change, snippet: [...change.snippet] })),
    narration: run.narration.map((line) => ({ ...line })),
    checkpoint: run.checkpoint ? { ...run.checkpoint } : null,
  };
}

function narrate(next: RunState, happened: string, upcoming: string, ask: string): void {
  const step = next.narration.length + 1;
  const modelLine = next.modelLines?.[step - 1]?.trim();
  const line = modelLine && modelLine.length > 4 ? modelLine : `${happened} ${upcoming}`;
  const entry: Narration = { step, happened, next: upcoming, ask, line };
  next.narration.push(entry);
  next.current = entry;
}

function complete(next: RunState, id: string): void {
  const item = next.done.find((entry) => entry.id === id);
  if (item) item.done = true;
}

function addChange(
  next: RunState,
  now: Date,
  agent: AgentId,
  file: string,
  detail: string,
  snippet: string[],
  extra: Partial<Pick<RunChange, 'status' | 'kind' | 'still' | 'round' | 'summary'>> = {},
): RunChange {
  const change: RunChange = {
    id: `c-${next.changes.length + 1}`,
    agent,
    file,
    summary: extra.summary ?? snippetSummary(snippet),
    detail,
    snippet,
    status: extra.status ?? 'accepted',
    time: timeLabel(now),
    kind: extra.kind ?? 'file',
    still: extra.still,
    round: extra.round,
  };
  next.changes.push(change);
  return change;
}

export function percentDone(done: DoneItem[]): number {
  if (done.length === 0) return 0;
  return Math.round((done.filter((item) => item.done).length / done.length) * 100);
}

/**
 * Advances the local scripted run by one tick, or resolves a checkpoint.
 * The percent only changes when a definition-of-done item flips to done.
 */
export function advanceRun(run: RunState, event: RunEvent, session: Session, compiled: V2Compiled, now: Date = new Date(), team?: TeamStandards | null): RunState {
  if (run.status === 'done') return run;
  if (event.type === 'accept' || event.type === 'send-back') {
    const cp = run.checkpoint;
    if (!cp || run.status !== 'waiting') return run;
    const next = cloneRun(run);
    if (event.type === 'accept') {
      const change = next.changes.find((entry) => entry.id === cp.fileId);
      if (change) change.status = 'accepted';
      complete(next, cp.kind === 'desktop' ? 'shot1440' : 'shot375');
      next.checkpoint = null;
      next.agents.qa = 'working';
      next.agents.lead = 'working';
      next.stillNote = '';
      next.status = 'running';
      if (cp.kind === 'desktop') {
        next.stage = 8;
        narrate(next, '1440 checkpoint accepted.', 'QA checks the phone width next.', 'Nothing yet.');
      } else {
        next.stage = 10;
        narrate(next, '375 checkpoint accepted.', 'Close out the acceptance checks next.', 'Nothing yet.');
      }
      return next;
    }
    const note = event.note.replace(/\s+/g, ' ').trim().slice(0, 180);
    const cpChange = next.changes.find((entry) => entry.id === cp.fileId);
    if (cpChange) cpChange.status = 'waiting';
    next.stillNote = note;
    next.agents.qa = 'failed';
    next.agents.lead = 'working';
    next.status = 'running';
    next.checkpoint = { ...cp };
    addChange(
      next,
      now,
      'lead',
      `notes/checkpoint-${cp.kind}-rework-${cp.round}.md`,
      `Send-back note applied: "${note}"`,
      ['+ send-back note: ' + note],
      { kind: 'rework' },
    );
    if (cp.kind === 'desktop') {
      next.stage = 20;
      narrate(next, `You sent the 1440 still back with a note: "${note}".`, 'QA reworks the still from your note.', 'Nothing until the new still is ready.');
    } else {
      next.stage = 22;
      narrate(next, `You sent the 375 still back with a note: "${note}".`, 'QA reworks the still from your note.', 'Nothing until the new still is ready.');
    }
    return next;
  }
  if (run.status !== 'running') return run;
  const next = cloneRun(run);
  const card = cardById(session.look.reference);
  const tokens = resolveCardTokens(card.id, session.look.accentFrom);
  const resolvedStack = resolveTeamStack(session.stackId, team);
  const stack = resolvedStack.base;
  const product = productName(session);
  const slug = slugOf(product);
  const scope = scopeList(session);
  const dir = stack.id === 'cli-node' ? 'src' : stack.id === 'local-web' ? 'src' : 'app';
  const firstFn = session.functions.find((id) => id !== 'capture') ?? 'capture';
  const formName = `${firstFn.slice(0, 1).toUpperCase()}${firstFn.slice(1)}Form`;
  const mainFile = stack.id === 'cli-node' ? 'src/cli.ts' : stack.id === 'local-web' ? 'app.js' : 'app/page.tsx';
  const formFile = `${dir}/components/${formName}.tsx`;
  const storeFile = stack.id === 'cli-node' ? 'src/store.ts' : 'lib/store.ts';
  const styleFile = stack.id === 'cli-node' ? 'src/theme.ts' : 'styles/responsive.css';

  switch (next.stage) {
    case 0: {
      next.agents.lead = 'working';
      next.agents.plan = 'working';
      next.stage = 1;
      narrate(next, `Run started. The prompt passed ${compiled.lintPassed} of ${compiled.lintChecks} checks.`, 'The Plan node maps scope into a done list.', 'Nothing yet.');
      break;
    }
    case 1: {
      next.agents.plan = 'done';
      next.agents.design = 'working';
      complete(next, 'scope');
      complete(next, 'card');
      addChange(next, now, 'plan', 'docs/done-list.md', `${next.done.length} done items from Scope and the prompt checks`, [
        `+ done items: ${next.done.length}`,
        `+ scope: ${scope.slice(0, 3).join(' / ') || product}`,
        `+ reference: ${card.name}`,
      ]);
      next.stage = 2;
      narrate(next, 'Plan mapped the scope into 10 done items.', 'Design writes the token file from the picked card.', 'Nothing yet.');
      break;
    }
    case 2: {
      next.agents.design = 'done';
      next.agents.build = 'working';
      complete(next, 'tokens');
      complete(next, 'stack');
      addChange(next, now, 'design', 'styles/tokens.css', `${card.name} tokens with accent ${tokens.accent}`, [
        `+ --ground: ${tokens.ground};`,
        `+ --surface: ${tokens.surface};`,
        `+ --ink: ${tokens.ink};`,
        `+ --accent: ${tokens.accent};`,
        `+ --line: ${tokens.line};`,
        `+ --radius: ${tokens.radius}px;`,
      ]);
      next.stage = 3;
      narrate(next, `Design wrote the token file from ${card.name}.`, `Build scaffolds ${resolvedStack.name} and starts the main screen.`, 'Nothing yet.');
      break;
    }
    case 3: {
      complete(next, 'screen');
      addChange(next, now, 'build', mainFile, `Main screen for ${product}`, [
        `+ <main class="${slug}">`,
        `+   <h1>${product}</h1>`,
        `+   <p>${scope[0] ?? product}</p>`,
        `+ </main>`,
      ]);
      next.stage = 4;
      narrate(next, `Build added the main screen for ${product}.`, `Next it builds the ${firstFn} path.`, 'Nothing yet.');
      break;
    }
    case 4: {
      complete(next, 'path');
      addChange(next, now, 'build', formFile, `${formName} on the core path`, [
        `+ export function ${formName}() {`,
        `+   // ${scope.slice(0, 2).join(' + ')}`,
        `+   return <form className="${slug}-form" />;`,
        `+ }`,
      ]);
      next.stage = 5;
      narrate(next, `Build wired the ${firstFn} path into the screen.`, 'Next it writes the store and the screen states.', 'Nothing yet.');
      break;
    }
    case 5: {
      complete(next, 'states');
      next.agents.build = 'done';
      next.agents.qa = 'working';
      addChange(next, now, 'build', storeFile, 'Store with empty, loading, error and done states', [
        `+ export type State = 'empty' | 'loading' | 'error' | 'done';`,
        `+ export const storageKey = '${slug}.state';`,
        `+ export function load() { /* local storage with clean fallback */ }`,
      ]);
      addChange(next, now, 'qa', styleFile, 'Phone layout rules for 375px with no sideways scroll', [
        `- @media (max-width: 760px) { .row { gap: 20px; } }`,
        `+ @media (max-width: 760px) { .row { gap: 12px; width: 100%; } }`,
        `+ img, svg { max-width: 100%; }`,
      ]);
      next.stage = 6;
      narrate(next, 'Build finished the store and the screen states.', 'QA takes the first still at 1440px.', 'Nothing until the still is ready.');
      break;
    }
    case 6: {
      next.agents.qa = 'waiting';
      next.agents.lead = 'waiting';
      const still = stillFor(session, 'desktop', '', 1, next.changes);
      const change = addChange(next, now, 'qa', `screenshots/1440-${slug}.png`, '1440 x 900 checkpoint still of the code written so far', [], {
        kind: 'checkpoint',
        status: 'waiting',
        still,
        round: 1,
        summary: 'still, 1440 x 900',
      });
      next.checkpoint = { kind: 'desktop', round: 1, fileId: change.id };
      next.stage = 7;
      next.status = 'waiting';
      narrate(next, 'QA placed the 1440 still in the changes side.', 'The run waits at this checkpoint.', 'Accept the 1440 still, or send it back with one line.');
      break;
    }
    case 8: {
      next.agents.qa = 'waiting';
      next.agents.lead = 'waiting';
      const still = stillFor(session, 'mobile', '', 1, next.changes);
      const change = addChange(next, now, 'qa', `screenshots/375-${slug}.png`, '375 x 812 checkpoint still of the code written so far', [], {
        kind: 'checkpoint',
        status: 'waiting',
        still,
        round: 1,
        summary: 'still, 375 x 812',
      });
      next.checkpoint = { kind: 'mobile', round: 1, fileId: change.id };
      next.stage = 9;
      next.status = 'waiting';
      narrate(next, 'QA placed the 375 still in the changes side.', 'The run waits at this checkpoint.', 'Accept the 375 still, or send it back with one line.');
      break;
    }
    case 10: {
      complete(next, 'accept');
      next.agents.qa = 'done';
      next.agents.lead = 'done';
      addChange(next, now, 'qa', 'reports/acceptance-run.md', 'Done list and check results for this run', [
        `+ ${next.done.length} of ${next.done.length} done items complete`,
        '+ 1440 and 375 checkpoints accepted',
        `+ prompt acceptance checks passed: ${compiled.lintPassed}/${compiled.lintChecks}`,
      ]);
      next.stage = 11;
      next.status = 'done';
      narrate(next, 'All 10 done items are complete.', 'The run is done. Copy prompt.md into your coding CLI.', 'Nothing. The run is finished.');
      break;
    }
    case 20: {
      next.agents.qa = 'working';
      next.agents.lead = 'working';
      next.stage = 21;
      narrate(next, 'QA is applying your note to the 1440 still.', 'A new 1440 still comes back to you.', 'Nothing yet.');
      break;
    }
    case 21: {
      next.agents.qa = 'waiting';
      next.agents.lead = 'waiting';
      const cp = next.checkpoint;
      if (cp) {
        const round = cp.round + 1;
        const still = stillFor(session, 'desktop', next.stillNote, round, next.changes);
        const change = next.changes.find((entry) => entry.id === cp.fileId);
        if (change) {
          change.still = still;
          change.round = round;
          change.status = 'waiting';
          change.detail = `1440 x 900 checkpoint still, round ${round} with your note`;
          change.summary = 'still, reworked';
        }
        next.checkpoint = { ...cp, round };
        next.stage = 7;
        next.status = 'waiting';
        narrate(next, `QA reworked the 1440 still with your note (round ${round}).`, 'The run waits at this checkpoint again.', 'Accept the reworked 1440 still, or send it back with one line.');
      }
      break;
    }
    case 22: {
      next.agents.qa = 'working';
      next.agents.lead = 'working';
      next.stage = 23;
      narrate(next, 'QA is applying your note to the 375 still.', 'A new 375 still comes back to you.', 'Nothing yet.');
      break;
    }
    case 23: {
      next.agents.qa = 'waiting';
      next.agents.lead = 'waiting';
      const cp = next.checkpoint;
      if (cp) {
        const round = cp.round + 1;
        const still = stillFor(session, 'mobile', next.stillNote, round, next.changes);
        const change = next.changes.find((entry) => entry.id === cp.fileId);
        if (change) {
          change.still = still;
          change.round = round;
          change.status = 'waiting';
          change.detail = `375 x 812 checkpoint still, round ${round} with your note`;
          change.summary = 'still, reworked';
        }
        next.checkpoint = { ...cp, round };
        next.stage = 9;
        next.status = 'waiting';
        narrate(next, `QA reworked the 375 still with your note (round ${round}).`, 'The run waits at this checkpoint again.', 'Accept the reworked 375 still, or send it back with one line.');
      }
      break;
    }
    default:
      break;
  }
  return next;
}

export function runAgents(run: RunState): RunAgent[] {
  return AGENT_DEFS.map((def) => ({ ...def, state: run.agents[def.id] }));
}

export function doneCount(run: RunState): number {
  return run.done.filter((item) => item.done).length;
}

export function runStill(run: RunState, session: Session): RunStill | null {
  if (!run.checkpoint) {
    const last = [...run.changes].reverse().find((change) => change.kind === 'checkpoint');
    return last?.still ?? null;
  }
  const change = run.changes.find((entry) => entry.id === run.checkpoint?.fileId);
  return change?.still ?? stillFor(session, run.checkpoint.kind, run.stillNote, run.checkpoint.round, run.changes);
}
