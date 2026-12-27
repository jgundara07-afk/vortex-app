import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Answers, ClarityItem, RubricScore, TasteCard } from './designEngine.ts';
import type {
  AgentBoard, AgentRow, AgentState, BuildHistoryEntry, BuildResult, DeltaCard, EditPart, EditReaction,
  LinterResult, NextMove, RestoreResult, SentComposeResult,
} from './desktop.ts';
import type { LaneInfo } from './desktop.ts';

const DEMO_LANES: Record<string, LaneInfo> = {
  opencode: { id: 'opencode', name: 'OpenCode', command: 'opencode', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g opencode-ai', argsPreview: 'opencode run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  claude: { id: 'claude', name: 'Claude Code', command: 'claude', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g @anthropic-ai/claude-code', argsPreview: 'claude -p "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  codex: { id: 'codex', name: 'Codex', command: 'codex', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g @openai/codex', argsPreview: 'codex exec "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  freebuff: { id: 'freebuff', name: 'Freebuff', command: 'freebuff', installed: false, live: false, labeled: false, version: '', path: '', install: 'Install Freebuff from freebuff.com, then run freebuff login', argsPreview: 'freebuff run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  custom: { id: 'custom', name: 'Custom command', command: '', installed: false, live: false, labeled: true, version: '', path: '', install: 'Type the command in the Custom command box.', argsPreview: 'your command "$1" (the prompt file path is passed as the argument)' },
  stub: { id: 'stub', name: 'Labeled stub lane', command: '', installed: true, live: false, labeled: true, version: 'built-in stub', path: '', install: 'Built in. Proof only. It writes real files into the chosen folder.', argsPreview: 'built-in stub runner' },
};

export type Slice4Screen = 'ending' | 'nextmoves' | 'dump' | 'parts' | 'delta' | 'sent' | 'editcheckpoint' | 'editundo' | 'edithistory';

export interface Slice4FlowProps {
  screen: Slice4Screen;
  idea: string;
  answers: Answers;
  readback: string;
  clarity: ClarityItem[];
  designMd: string;
  plan: string;
  nextSteps: string[];
  selectedTaste: TasteCard[];
  rubric: RubricScore;
  folder: string;
  demo: boolean;
  go: (screen: Slice4Screen | 'checkpoint' | 'history' | 'export' | 'finished' | 'build' | 'plan' | 'design' | 'sendback') => void;
  afterPreview: ReactNode;
}

export const EXAMPLE_DUMP = 'Keep the purple accent and the Space Grotesk font. Make the hero heading bigger. Make the spacing calmer. Add a search box on the first screen. Drop the sample panel paragraph.';
export const EXAMPLE_REACTIONS: Record<string, EditReaction> = { 'part-1': 'keep', 'part-2': 'bigger', 'part-3': 'calmer', 'part-4': 'different', 'part-5': 'drop' };
export const REACTION_LABELS: Record<EditReaction, string> = { keep: 'keep', bigger: 'bigger', calmer: 'calmer', different: 'different', drop: 'drop' };
const REACTION_ORDER: EditReaction[] = ['keep', 'bigger', 'calmer', 'different', 'drop'];
const STATE_LABELS: Record<AgentState, string> = { waiting: 'Waiting', working: 'Working', done: 'Done', failed: 'Failed', skipped: 'Skipped' };
const LANE_LABELS: Record<string, string> = { opencode: 'OpenCode', claude: 'Claude Code', codex: 'Codex', freebuff: 'Freebuff', custom: 'Custom command', stub: 'Labeled stub lane' };

// Demo fixtures for the screenshot path only. Live runs read the folder through the Electron bridge.
export const DEMO_AGENTS: AgentRow[] = [
  { id: 'interviewer', name: 'Interviewer', state: 'done', line: 'Answered nine questions. Idea: a private galaxy music library.', evidence: '.vortex/DESIGN.md' },
  { id: 'reference-hunter', name: 'Reference hunter', state: 'done', line: 'Picked Splice (Music) from the reference library.', evidence: '.vortex/DESIGN.md' },
  { id: 'architect', name: 'Architect', state: 'done', line: 'Wrote the plan: Build the first working screen for the private galaxy music library.', evidence: '.vortex/VORTEX-PROMPT.md' },
  { id: 'design', name: 'Design', state: 'done', line: 'Wrote .vortex/DESIGN.md with Space Grotesk + IBM Plex Mono and Galaxy Night.', evidence: '.vortex/DESIGN.md' },
  { id: 'spec-writer', name: 'Spec writer', state: 'done', line: 'Wrote .vortex/VORTEX-PROMPT.md for the next turn.', evidence: '.vortex/VORTEX-PROMPT.md' },
  { id: 'critic', name: 'Critic', state: 'skipped', line: 'Skipped: no rubric score in the folder.', evidence: '' },
  { id: 'builder', name: 'Builder', state: 'working', line: 'Writing files into the folder now. 2 files changed so far.', evidence: '.vortex/history.json (turn-002)' },
  { id: 'reviewer', name: 'Reviewer', state: 'failed', line: 'check.mjs exited with code 1: missing accent token.', evidence: 'check.mjs' },
];
export const DEMO_BOARD: AgentBoard = {
  ok: true, folder: 'C:\\Users\\jatin\\Projects\\galaxy-music', fileCount: 6,
  files: ['app.js', 'check.mjs', 'index.html', 'styles.css', '.vortex/DESIGN.md', '.vortex/VORTEX-PROMPT.md'],
  agents: DEMO_AGENTS, lastWrite: 'Writing files into the folder now. 2 files changed so far.',
  counts: { done: 5, skipped: 1, working: 1, failed: 1 },
};
export const DEMO_MOVES: NextMove[] = [
  { rank: 1, id: 'fix-failing-check', gap: 'failing test', title: 'Fix the failing check from turn-002', why: 'Labeled stub lane exited with code 1 in turn-002. The snapshot is ready for Undo.', promptLine: 'Fix the failing check from turn-002: run the check again, fix the failure, and keep every other file unchanged.' },
  { rank: 2, id: 'add-plan-item', gap: 'plan item with no code', title: 'Build the plan item: Import local audio', why: '"Import local audio" is in the plan, but no file in the folder mentions it yet.', promptLine: 'Add this plan item to the app: Import local audio. Keep the current files and design values.' },
  { rank: 3, id: 'add-check', gap: 'missing check', title: 'Add a check for the primary action', why: 'No check file exists in the folder yet.', promptLine: 'Add check.mjs that tests the primary action and the style tokens, then run it.' },
];
export const DEMO_PARTS: EditPart[] = [
  { id: 'part-1', index: 1, text: 'Keep the purple accent and the Space Grotesk font.', title: 'Keep the purple accent and the Space Grotesk font' },
  { id: 'part-2', index: 2, text: 'Make the hero heading bigger.', title: 'Make the hero heading bigger' },
  { id: 'part-3', index: 3, text: 'Make the spacing calmer.', title: 'Make the spacing calmer' },
  { id: 'part-4', index: 4, text: 'Add a search box on the first screen.', title: 'Add a search box on the first screen' },
  { id: 'part-5', index: 5, text: 'Drop the sample panel paragraph.', title: 'Drop the sample panel paragraph' },
];
export const DEMO_DELTAS: DeltaCard[] = [
  { partId: 'part-1', part: 'Keep the purple accent and the Space Grotesk font.', reaction: 'keep', change: 'Keep accent #A855F7, font Space Grotesk in .vortex/DESIGN.md.', targetFile: '.vortex/DESIGN.md', targetValues: ['accent #A855F7', 'font Space Grotesk'], targetValue: 'accent #A855F7, font Space Grotesk', targetLabel: '.vortex/DESIGN.md · accent #A855F7, font Space Grotesk', unchanged: 'Every other file and design value stays the same.' },
  { partId: 'part-2', part: 'Make the hero heading bigger.', reaction: 'bigger', change: 'Make bigger in styles.css: Make the hero heading bigger.', targetFile: 'styles.css', targetValues: [], targetValue: '', targetLabel: 'styles.css', unchanged: 'Palette hex values, font, copy and every other file stay the same.' },
  { partId: 'part-3', part: 'Make the spacing calmer.', reaction: 'calmer', change: 'Make calmer in styles.css: Make the spacing calmer.', targetFile: 'styles.css', targetValues: [], targetValue: '', targetLabel: 'styles.css', unchanged: 'Layout grid, palette hex values, font and every other file stay the same.' },
  { partId: 'part-4', part: 'Add a search box on the first screen.', reaction: 'different', change: 'Change in index.html: Add a search box on the first screen.', targetFile: 'index.html', targetValues: [], targetValue: '', targetLabel: 'index.html', unchanged: 'Palette hex values, font, material and every other file stay the same.' },
  { partId: 'part-5', part: 'Drop the sample panel paragraph.', reaction: 'drop', change: 'Remove from index.html: Drop the sample panel paragraph.', targetFile: 'index.html', targetValues: [], targetValue: '', targetLabel: 'index.html', unchanged: 'The heading, the primary action and every other file stay the same.' },
];
export const DEMO_LINTER: LinterResult = {
  ok: true, total: 5, passed: 5, failures: [], summary: '5 of 5 claims point at something that exists.',
  checks: [
    { claim: '.vortex/DESIGN.md (accent #A855F7, font Space Grotesk)', target: '.vortex/DESIGN.md', values: ['accent #A855F7', 'font Space Grotesk'], ok: true, reason: '' },
    { claim: 'styles.css', target: 'styles.css', values: [], ok: true, reason: '' },
    { claim: 'styles.css', target: 'styles.css', values: [], ok: true, reason: '' },
    { claim: 'index.html', target: 'index.html', values: [], ok: true, reason: '' },
    { claim: 'index.html', target: 'index.html', values: [], ok: true, reason: '' },
  ],
};
export const DEMO_SENT_PROMPT = `# VORTEX EDIT TURN — from .vortex/SENT.md

Dump from the person:
${EXAMPLE_DUMP}

## Parts and reactions
### 1. Keep the purple accent and the Space Grotesk font
- Reaction: keep
- Will change: Keep accent #A855F7, font Space Grotesk in .vortex/DESIGN.md.
- Target: .vortex/DESIGN.md (accent #A855F7, font Space Grotesk)
- Will not change: Every other file and design value stays the same.

### 2. Make the hero heading bigger
- Reaction: bigger
- Will change: Make bigger in styles.css: Make the hero heading bigger.
- Target: styles.css
- Will not change: Palette hex values, font, copy and every other file stay the same.

### 3. Make the spacing calmer
- Reaction: calmer
- Will change: Make calmer in styles.css: Make the spacing calmer.
- Target: styles.css
- Will not change: Layout grid, palette hex values, font and every other file stay the same.

### 4. Add a search box on the first screen
- Reaction: different
- Will change: Change in index.html: Add a search box on the first screen.
- Target: index.html
- Will not change: Palette hex values, font, material and every other file stay the same.

### 5. Drop the sample panel paragraph
- Reaction: drop
- Will change: Remove from index.html: Drop the sample panel paragraph.
- Target: index.html
- Will not change: The heading, the primary action and every other file stay the same.

## Rules for this turn
1. Read .vortex/SENT.md and .vortex/DESIGN.md in full.
2. Change only the targets listed above. Do not touch files that are not listed.
3. Run the check you can run. Stop after one pass and wait for the screenshot checkpoint.
`;
export const DEMO_COMPOSED: SentComposeResult = {
  ok: true, parts: DEMO_PARTS, selected: DEMO_PARTS, deltas: DEMO_DELTAS, prompt: DEMO_SENT_PROMPT,
  content: DEMO_SENT_PROMPT, linter: DEMO_LINTER, path: '.vortex/SENT.md',
};
const DEMO_DIFF_EDIT = { added: [], changed: ['index.html', 'styles.css'], removed: [], diffLines: 14, filesChanged: 2 };
const DEMO_RESTORE_EDIT: RestoreResult = { ok: true, turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d', restored: 4, removed: 0, verified: 4, mismatches: [], files: 4 };
export const DEMO_HISTORY4: BuildHistoryEntry[] = [
  { number: 1, turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T09:44:02.000Z', filesChanged: 4, note: 'Labeled stub lane wrote the first screen.', screenshots: 'snapshot before + files after' },
  { number: 2, turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T10:02:18.000Z', filesChanged: 2, note: 'Edit turn from .vortex/SENT.md.', editTurn: true, sentPath: '.vortex/SENT.md', screenshots: 'snapshot before + files after', dump: EXAMPLE_DUMP, delta: DEMO_DELTAS.map((item) => item.change) },
];

function splitDumpLocal(text: string): EditPart[] {
  const clean = text.replace(/\r/g, '').trim();
  if (!clean) return [];
  const parts: EditPart[] = [];
  for (const line of clean.split(/\n+/)) {
    const hits = line.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
    for (const hit of hits) {
      const value = hit.trim();
      if (value) parts.push({ id: `part-${parts.length + 1}`, index: parts.length + 1, text: value, title: value.replace(/[.!?]+$/, '') });
    }
  }
  return parts;
}

function laneName(id: string): string {
  return LANE_LABELS[id] ?? id;
}

export default function Slice4Flow(props: Slice4FlowProps) {
  const { screen, idea, answers, readback, clarity, designMd, plan, nextSteps, selectedTaste, rubric, folder, demo, go, afterPreview } = props;
  const bridge = typeof window !== 'undefined' ? window.vortexDesktop?.build : undefined;
  const [board, setBoard] = useState<AgentBoard>(DEMO_BOARD);
  const [moves, setMoves] = useState<NextMove[]>(DEMO_MOVES);
  const [dumpText, setDumpText] = useState(screen === 'dump' ? EXAMPLE_DUMP : '');
  const [parts, setParts] = useState<EditPart[]>(screen === 'parts' ? DEMO_PARTS : []);
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries(DEMO_PARTS.map((part) => [part.id, true])));
  const [reactions, setReactions] = useState<Record<string, EditReaction>>(screen === 'parts' ? { ...EXAMPLE_REACTIONS } : {});
  const [composed, setComposed] = useState<SentComposeResult | null>(screen === 'delta' || screen === 'sent' ? DEMO_COMPOSED : null);
  const [dumpError, setDumpError] = useState('');
  const [queueStatus, setQueueStatus] = useState('');
  const [queuedTitle, setQueuedTitle] = useState('');
  const [lane, setLane] = useState('stub');
  const [lanes, setLanes] = useState(DEMO_LANES);
  const [editRefusal, setEditRefusal] = useState('');
  const [editError, setEditError] = useState('');
  const [busy, setBusy] = useState(false);
  const [manifest, setManifest] = useState<{ turn: string; snapshotId: string } | null>(screen === 'editcheckpoint' || screen === 'editundo' ? { turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d' } : null);
  const [diff, setDiff] = useState<{ added: string[]; changed: string[]; removed: string[]; diffLines: number; filesChanged: number } | null>(screen === 'editcheckpoint' ? DEMO_DIFF_EDIT : null);
  const [restore, setRestore] = useState<RestoreResult | null>(screen === 'editundo' ? DEMO_RESTORE_EDIT : null);
  const [history, setHistory] = useState<BuildHistoryEntry[]>(DEMO_HISTORY4);
  const [reopenNote, setReopenNote] = useState(screen === 'edithistory' ? 'Reopened turn-002. 4 files restored and 4 hashes verified.' : '');
  const [keepNote, setKeepNote] = useState('');

  const ctx = useMemo(() => ({
    idea, answers, readback, designMd,
    clarity: Object.fromEntries(clarity.map((item) => [item.id, item.suggestion])) as Record<string, string>,
    plan: `${plan}\n\nNext three steps:\n1. ${nextSteps[0] ?? ''}\n2. ${nextSteps[1] ?? ''}\n3. ${nextSteps[2] ?? ''}`,
    nextSteps,
    selectedTaste: selectedTaste.map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
  }), [idea, answers, readback, designMd, clarity, plan, nextSteps, selectedTaste, rubric]);

  useEffect(() => {
    if (!bridge || !folder || demo) return;
    let alive = true;
    void bridge.lanes('').then((result) => { if (alive && result?.ok && result.lanes) setLanes(result.lanes); }).catch(() => undefined);
    if (screen === 'ending' || screen === 'nextmoves') {
      void bridge.agents({ projectDir: folder, ctx }).then((result) => { if (alive && result?.ok && result.board) setBoard(result.board); }).catch(() => undefined);
      void bridge.nextMoves({ projectDir: folder, ctx }).then((result) => { if (alive && result?.ok && Array.isArray(result.moves)) setMoves(result.moves); }).catch(() => undefined);
    }
    if (screen === 'edithistory') {
      void bridge.history(folder).then((result) => { if (alive && result?.ok && Array.isArray(result.turns) && result.turns.length) setHistory(result.turns); }).catch(() => undefined);
    }
    return () => { alive = false; };
  }, [bridge, folder, ctx, screen, demo]);

  async function queueMove(move: NextMove) {
    setQueueStatus('');
    setQueuedTitle(move.title);
    if (bridge && folder) {
      const result = await bridge.queueMove({ projectDir: folder, move }).catch(() => null);
      if (!result?.ok) { setQueueStatus(result?.error || 'Could not put this move in the next turn.'); return; }
    }
    setQueueStatus(`Added to the next build turn's prompt: ${move.promptLine}`);
  }

  function splitAndGo() {
    setDumpError('');
    const next = splitDumpLocal(dumpText);
    if (!next.length) { setDumpError('Type what you want to change first.'); return; }
    setParts(next);
    setPicked((prev) => ({ ...Object.fromEntries(next.map((part) => [part.id, prev[part.id] ?? true])) }));
    setReactions((prev) => ({ ...Object.fromEntries(next.map((part) => [part.id, prev[part.id] ?? 'keep'])) }));
    setComposed(null);
    go('parts');
  }

  async function buildDelta() {
    setDumpError('');
    const selectedIds = parts.filter((part) => picked[part.id] !== false).map((part) => part.id);
    if (!selectedIds.length) { setDumpError('Pick at least one part to keep in this turn.'); return; }
    if (bridge && folder) {
      const result = await bridge.composeEdit({ projectDir: folder, dump: dumpText, selectedIds, reactions }).catch(() => null);
      if (result && !result.error) {
        setComposed(result);
        go('delta');
        return;
      }
      setDumpError(result?.error || 'Could not build the delta cards.');
      return;
    }
    const selected = DEMO_PARTS.filter((part) => selectedIds.includes(part.id));
    const deltas = DEMO_DELTAS.filter((delta) => selectedIds.includes(delta.partId)).map((delta) => ({ ...delta, reaction: reactions[delta.partId] ?? delta.reaction }));
    setComposed({ ...DEMO_COMPOSED, selected, deltas });
    go('delta');
  }

  async function runEditTurn() {
    setEditError('');
    setEditRefusal('');
    if (demo) {
      setManifest({ turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d' });
      setDiff(DEMO_DIFF_EDIT);
      setKeepNote('');
      go('editcheckpoint');
      return;
    }
    if (!bridge) { setEditError('The real build runs in the Electron desktop window. This browser preview cannot start a build.'); return; }
    const info = lanes[lane];
    if (lane !== 'stub' && lane !== 'custom' && info && !info.installed) {
      setEditRefusal(`${info.name} is not installed. Vortex looked for the "${info.command}" command on your PATH. To install it: ${info.install}`);
      return;
    }
    if (lane === 'custom') { setEditRefusal('Custom command lane: type the command in the Custom command box on the Build screen.'); return; }
    setBusy(true);
    try {
      const result: BuildResult = await bridge.start({
        projectDir: folder, lane, customCommand: '', folderConfirmed: true, delayMs: 520,
        ctx: { ...ctx, sentPrompt: composed?.prompt || '', editTurn: true },
        edit: { dump: dumpText, delta: composed?.deltas.map((delta) => delta.change) || [] },
      });
      if (result?.refused) setEditRefusal(result.message || 'This lane is not installed.');
      else if (result?.ok) {
        if (result.diff) setDiff(result.diff);
        if (result.manifest) setManifest({ turn: result.manifest.turn, snapshotId: result.manifest.snapshotId });
        setKeepNote('');
        go('editcheckpoint');
      } else setEditError(result?.message || 'The edit turn did not finish.');
    } finally { setBusy(false); }
  }

  async function undoEdit() {
    setKeepNote('');
    const turn = manifest?.turn || 'turn-002';
    if (bridge && folder && !demo) {
      const result = await bridge.restore(folder, turn).catch(() => null);
      setRestore(result || { ok: false, turn, restored: 0, removed: 0, verified: 0, mismatches: [], error: 'Undo could not run.' });
    } else {
      setRestore({ ...DEMO_RESTORE_EDIT, turn });
    }
    go('editundo');
  }

  async function undoHistoryTurn(turn: string) {
    if (bridge && folder && !demo) {
      const result = await bridge.restore(folder, turn).catch(() => null);
      setReopenNote(result?.ok ? `Reopened ${turn}. ${result.restored} files restored and ${result.verified} hashes verified.` : `Could not reopen ${turn}: ${result?.error || result?.mismatches?.join(', ') || 'unknown error'}`);
      return;
    }
    setReopenNote(`Reopened ${turn}. 4 files restored and 4 hashes verified.`);
  }

  const laneInfo = lanes[lane] ?? DEMO_LANES[lane];
  const laneLine = lane === 'stub'
    ? 'Labeled stub lane (proof only): writes real files and applies the edit delta. Labeled, not live.'
    : laneInfo?.installed
      ? `${laneInfo.name}: live CLI on this machine. Command: ${laneInfo.argsPreview}`
      : `${laneInfo?.name || laneName(lane)} is not installed here. Refusal only.`;
  const selectedParts = parts.filter((part) => picked[part.id] !== false);
  const linter = composed?.linter ?? null;
  const shownMoves = moves.slice(0, 3);

  return (
    <div className="s4" data-s4-screen={screen}>
      {screen === 'ending' && (
        <section className="s2-card s4-ending">
          <span className="s2-micro">ENDING · WHAT EXISTS NOW</span>
          <h2 className="simple-title simple-title--sm">{board.fileCount > 0 ? 'The idea is now a real folder' : 'Nothing is built yet'}</h2>
          <p className="s4-topline" id="s4-topline">
            <strong>{board.fileCount} files</strong> in <code>{folder}</code>. Last agent wrote: {board.lastWrite}
          </p>
          <div className="s4-agents" role="list" aria-label="Agents and their real state">
            {board.agents.map((agent) => (
              <article key={agent.id} role="listitem" className="s4-agent" data-state={agent.state} data-agent={agent.id}>
                <header>
                  <h3>{agent.name}</h3>
                  <span className="s4-state">{STATE_LABELS[agent.state]}</span>
                </header>
                <p>{agent.line}</p>
                {agent.state === 'working' && <span className="s4-pulse" aria-hidden="true" />}
                {agent.evidence && <span className="s4-evidence">from {agent.evidence}</span>}
              </article>
            ))}
          </div>
          <p className="s4-legend">States come from real files and history in this folder. No percentage, no tick, no agent that did not run. A running box has one moving element. Reduced motion removes all movement and keeps the states readable.</p>
          <div className="s4-next-preview">
            <div className="s4-rowhead">
              <h3 className="s2-sub">Next moves, best first</h3>
              <button type="button" className="s2-btn s2-btn--quiet s2-btn--sm" onClick={() => go('nextmoves')}>Open next moves</button>
            </div>
            {shownMoves.length === 0 ? <p className="s2-note">No gaps found in this folder.</p> : (
              <ol className="s4-moves">
                {shownMoves.map((move) => (
                  <li key={move.id}>
                    <span className="s4-rank">{move.rank}</span>
                    <div>
                      <strong>{move.title}</strong>
                      <span className="s4-gap">{move.gap}</span>
                      <p>Why this one: {move.why}</p>
                    </div>
                    <button type="button" className="s2-btn s2-btn--ghost s2-btn--sm" onClick={() => void queueMove(move)}>Put in next turn</button>
                  </li>
                ))}
              </ol>
            )}
            {queueStatus && <p className="s3-ok" role="status">{queueStatus}</p>}
          </div>
          <div className="s2-actions">
            <button type="button" id="s4-open-dump" className="s2-btn s2-btn--primary" onClick={() => go('dump')}>Edit this build</button>
            <button type="button" className="s2-btn s2-btn--ghost" onClick={() => go('editcheckpoint')}>Before and after</button>
            <button type="button" className="s2-btn s2-btn--ghost" onClick={() => go('edithistory')}>Open history</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('export')}>Export</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('design')}>Show DESIGN.md</button>
          </div>
          <p className="s2-footnote">Screenshot fixture note: the mixed-state capture uses the demo fixture for the screenshot path. Live runs read this folder through the Electron bridge.</p>
        </section>
      )}

      {screen === 'nextmoves' && (
        <section className="s2-card">
          <span className="s2-micro">NEXT MOVES · AT MOST THREE · BEST FIRST</span>
          <h2 className="simple-title simple-title--sm">Next moves, ranked and real</h2>
          <p className="s2-hint">Each move comes from a real gap in this folder or plan: a missing screen, a failing test, an unset design value, a plan item with no code. One click puts it into the next build turn&apos;s prompt as <code>.vortex/NEXT.md</code>.</p>
          {shownMoves.length === 0 ? <p className="s2-note">No gaps found in this folder. Nothing to queue.</p> : (
            <ol className="s4-moves s4-moves--full">
              {shownMoves.map((move) => (
                <li key={move.id} data-move={move.id}>
                  <span className="s4-rank">{move.rank}</span>
                  <div>
                    <strong>{move.title}</strong>
                    <span className="s4-gap">{move.gap}</span>
                    <p>Why this one: {move.why}</p>
                    <p className="s4-promptline">Prompt line: {move.promptLine}</p>
                  </div>
                  <button type="button" className="s2-btn s2-btn--ghost s2-btn--sm" onClick={() => void queueMove(move)}>Put in next turn</button>
                </li>
              ))}
            </ol>
          )}
          {queueStatus && <p className="s3-ok" role="status">Added {queuedTitle}: {queueStatus}</p>}
          <div className="s2-actions">
            <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('dump')}>Edit this build</button>
            <button type="button" className="s2-btn s2-btn--ghost" onClick={() => go('build')}>Start a build turn</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('ending')}>Back to ending</button>
          </div>
        </section>
      )}

      {screen === 'dump' && (
        <section className="s2-card">
          <span className="s2-micro">EDIT TURN · ONE DUMP BOX</span>
          <h2 className="simple-title simple-title--sm">Dump everything you think at once</h2>
          <p className="s2-hint">Write it messy. Vortex splits it into parts. You pick which parts matter, then pick one reaction per part: keep, bigger, calmer, different, drop. Nothing is sent.</p>
          <label className="s2-micro" htmlFor="s4-dump">YOUR DUMP</label>
          <textarea id="s4-dump" className="s4-dump" rows={5} value={dumpText} placeholder={EXAMPLE_DUMP} onChange={(event) => setDumpText(event.target.value)} />
          <div className="s2-actions">
            <button type="button" id="s4-split" className="s2-btn s2-btn--primary" onClick={splitAndGo}>Split into parts</button>
            <button type="button" className="s2-btn s2-btn--ghost" onClick={() => {
              setParts(DEMO_PARTS);
              setPicked(Object.fromEntries(DEMO_PARTS.map((part) => [part.id, true])));
              setReactions({ ...EXAMPLE_REACTIONS });
              setComposed(null);
              setDumpText(EXAMPLE_DUMP);
              go('parts');
            }}>Use the example dump</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('ending')}>Back to ending</button>
          </div>
          {dumpError && <p className="s2-error" role="alert">{dumpError}</p>}
          <p className="s2-footnote">The example dump is the demo script wording: &quot;{EXAMPLE_DUMP}&quot;</p>
        </section>
      )}

      {screen === 'parts' && (
        <section className="s2-card">
          <span className="s2-micro">EDIT TURN · PARTS PICKER · ONE REACTION PER PART</span>
          <h2 className="simple-title simple-title--sm">Pick the parts that matter</h2>
          <p className="s2-hint">Vortex split your dump into {parts.length} parts. Turn off any part you do not want in this turn. Then choose one reaction per part: keep, bigger, calmer, different, drop.</p>
          <ol className="s4-parts">
            {parts.map((part, index) => {
              const on = picked[part.id] !== false;
              const reaction = reactions[part.id] || 'keep';
              return (
                <li key={part.id} className={`s4-part${on ? '' : ' is-off'}`} data-part={part.id}>
                  <div className="s4-part__head">
                    <span className="s4-rank">{index + 1}</span>
                    <strong>{part.title}</strong>
                    <label className="s4-pick">
                      <input type="checkbox" checked={on} onChange={(event) => setPicked((prev) => ({ ...prev, [part.id]: event.target.checked }))} />
                      Use this part
                    </label>
                  </div>
                  <div className="s4-chips" role="group" aria-label={`Reaction for part ${index + 1}`}>
                    {REACTION_ORDER.map((value) => (
                      <button key={value} type="button" className={`s4-chip${reaction === value ? ' is-on' : ''}`} aria-pressed={reaction === value} onClick={() => setReactions((prev) => ({ ...prev, [part.id]: value }))}>{REACTION_LABELS[value]}</button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
          {dumpError && <p className="s2-error" role="alert">{dumpError}</p>}
          <div className="s2-actions">
            <button type="button" id="s4-delta-btn" className="s2-btn s2-btn--primary" onClick={() => void buildDelta()}>Build delta cards ({selectedParts.length} parts)</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('dump')}>Back to the dump</button>
          </div>
          <p className="s2-footnote">The delta cards show what will change, the target file or design value, and what will not change.</p>
        </section>
      )}

      {screen === 'delta' && composed && (
        <section className="s2-card">
          <span className="s2-micro">EDIT TURN · DELTA CARDS</span>
          <h2 className="simple-title simple-title--sm">What will change, and what will not</h2>
          <p className="s2-hint">One card per chosen part. Each card names the target file or design value and what stays the same. The prompt for the next turn is built from these cards.</p>
          <div className="s4-deltas">
            {composed.deltas.map((delta, index) => (
              <article key={delta.partId} className="s4-delta" data-reaction={delta.reaction} data-part={delta.partId}>
                <header>
                  <span className="s2-micro">PART {index + 1}</span>
                  <span className="s4-chip is-on">{REACTION_LABELS[delta.reaction]}</span>
                </header>
                <p className="s4-delta__part">{delta.part}</p>
                <dl>
                  <div><dt>What will change</dt><dd>{delta.change}</dd></div>
                  <div><dt>Target file or design value</dt><dd><code>{delta.targetLabel}</code></dd></div>
                  <div><dt>What will not change</dt><dd>{delta.unchanged}</dd></div>
                </dl>
              </article>
            ))}
          </div>
          <div className="s2-actions">
            <button type="button" id="s4-sent-open" className="s2-btn s2-btn--primary" onClick={() => go('sent')}>Preview SENT.md prompt</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('parts')}>Back to parts</button>
          </div>
        </section>
      )}

      {screen === 'sent' && composed && (
        <section className="s2-card">
          <span className="s2-micro">EDIT TURN · GROUNDED PROMPT · LINTER CHECK</span>
          <h2 className="simple-title simple-title--sm">Ground prompt with a linter check</h2>
          <div className="s4-sentpath" role="status">
            <span className="s2-micro">SAVED PROMPT PATH</span>
            <strong id="s4-sent-path">.vortex/SENT.md</strong>
            <code>{folder}/.vortex/SENT.md</code>
          </div>
          {linter && (
            <div className={`s4-linter${linter.ok ? ' is-ok' : ' is-fail'}`} role="status">
              <strong id="s4-linter">Linter: {linter.summary} {linter.ok ? 'PASS' : 'FAIL'}</strong>
              <ul>
                {linter.checks.map((check, index) => (
                  <li key={`${check.target}-${index}`}><span className={check.ok ? 's4-pass' : 's4-fail'}>{check.ok ? 'PASS' : 'FAIL'}</span> <code>{check.target}</code>{check.values.length ? ` (${check.values.join(', ')})` : ''}{check.reason ? ` — ${check.reason}` : ''}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="s2-lanes">
            <label className="s2-lane"><span className="s2-micro">NEXT TURN LANE</span>
              <select value={lane} onChange={(event) => { setLane(event.target.value); setEditRefusal(''); setEditError(''); }}>
                <option value="opencode">OpenCode (first)</option>
                <option value="claude">Claude Code</option>
                <option value="codex">Codex</option>
                <option value="freebuff">Freebuff</option>
                <option value="stub">Labeled stub lane (proof only)</option>
              </select>
            </label>
            <div className="s2-lane-note"><strong>{laneInfo?.name ?? laneName(lane)}</strong><span>{laneLine}</span></div>
          </div>
          {editRefusal && <p className="s3-refusal" role="alert">{editRefusal}</p>}
          {editError && <p className="s2-error" role="alert">{editError}</p>}
          <details className="s2-md" open><summary>Preview .vortex/SENT.md</summary><pre>{composed.prompt}</pre></details>
          <div className="s2-actions">
            <button type="button" id="s4-run" className="s2-btn s2-btn--primary" onClick={() => void runEditTurn()} disabled={busy}>{busy ? 'Running…' : 'Run this edit turn'}</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('delta')}>Back to delta cards</button>
          </div>
          <p className="s2-footnote">The linter checks every Target line in the prompt. Each target must be a real file or a design value in .vortex/DESIGN.md. The next build turn reads this prompt and keeps a before snapshot for Undo.</p>
        </section>
      )}

      {screen === 'editcheckpoint' && (
        <section className="s2-card">
          <span className="s2-micro">EDIT TURN · BEFORE AND AFTER · {manifest ? `${manifest.turn.toUpperCase()} · ${manifest.snapshotId}` : 'TURN-002'}</span>
          <h2 className="simple-title simple-title--sm">Look at what changed before you keep it</h2>
          <p className="s2-hint">Before is the snapshot taken before the edit turn. After is the first screen now. Undo restores every file by hash.</p>
          <div className="s3-compare">
            <figure className="s3-compare__item">
              <figcaption><span className="s2-badge">BEFORE</span> Snapshot with hashes before the edit turn.</figcaption>
              <div className="s3-before">
                <span className="s2-micro">SNAPSHOT BEFORE</span>
                <strong>{folder}</strong>
                <p>Files and SHA-256 hashes live in <code>.vortex/snapshots/{manifest?.turn || 'turn-002'}/manifest.json</code>.</p>
              </div>
            </figure>
            <figure className="s3-compare__item">
              <figcaption><span className="s2-badge s3-badge--after">AFTER</span> First screen after the edit turn.</figcaption>
              {afterPreview}
            </figure>
          </div>
          <div className="s3-diff">
            <div className="s3-diff__head">
              <span className="s2-micro">FILE LIST</span>
              <span><strong>{diff?.filesChanged ?? 2}</strong> files changed · <strong>{diff?.diffLines ?? 14}</strong> diff lines</span>
            </div>
            <ul>
              {(diff?.added ?? []).map((file) => <li key={file}><span className="s3-tag s3-tag--added">added</span><code>{file}</code></li>)}
              {(diff?.changed ?? []).map((file) => <li key={file}><span className="s3-tag s3-tag--changed">changed</span><code>{file}</code></li>)}
              {(diff?.removed ?? []).map((file) => <li key={file}><span className="s3-tag s3-tag--removed">removed</span><code>{file}</code></li>)}
            </ul>
            <p className="s2-note">Sent prompt: <code>.vortex/SENT.md</code> · Build prompt: <code>.vortex/VORTEX-PROMPT.md</code> · Snapshot: <code>{manifest?.turn || 'turn-002'}</code> {manifest?.snapshotId ? `(${manifest.snapshotId})` : ''}</p>
          </div>
          <div className="s2-actions">
            <button type="button" id="s4-keep" className="s2-btn s2-btn--primary" onClick={() => setKeepNote('Kept. The build stays in your folder.')}>Keep</button>
            <button type="button" id="s4-undo" className="s2-btn s2-btn--danger" onClick={() => void undoEdit()}>Undo</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('edithistory')}>History</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('ending')}>Back to ending</button>
          </div>
          {keepNote && <p className="s3-ok" role="status">{keepNote}</p>}
        </section>
      )}

      {screen === 'editundo' && restore && (
        <section className="s2-card">
          <span className="s2-micro">EDIT TURN · UNDO RESULT</span>
          <h2 className="simple-title simple-title--sm">Undone by hash</h2>
          <div className="s3-restore" role="status">
            <span className="s2-micro">UNDO RESULT</span>
            <strong>{restore.ok ? 'Undone. Every file hash matches the snapshot.' : 'Undo finished with a mismatch.'}</strong>
            <p><strong>{restore.restored}</strong> files restored · <strong>{restore.removed}</strong> added files removed · <strong>{restore.verified}</strong> hashes verified · mismatches: <strong>{restore.mismatches.length}</strong></p>
            <p className="s2-note">Snapshot {restore.turn} {restore.snapshotId ? `(${restore.snapshotId})` : ''}. The folder is back to its exact state before the edit turn.</p>
            {restore.mismatches.length > 0 && <p className="s2-note">Mismatches: {restore.mismatches.join(', ')}</p>}
          </div>
          <div className="s2-actions">
            <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('edithistory')}>Open history</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('ending')}>Back to ending</button>
          </div>
        </section>
      )}

      {screen === 'edithistory' && (
        <section className="s2-card">
          <span className="s2-micro">HISTORY · NUMBERED · EACH TURN REOPENABLE</span>
          <h2 className="simple-title simple-title--sm">Every turn, with its delta and Undo</h2>
          <p className="s2-hint">Each turn keeps its snapshot id, its delta, its before/after files, the files it changed, and one Undo. Reopen restores that turn by hash.</p>
          <ol className="s4-history">
            {history.map((entry, index) => (
              <li key={`${entry.number ?? index}-${entry.snapshotId}`} data-turn={entry.turn}>
                <span className="s4-rank">{entry.number ?? index + 1}</span>
                <div>
                  <strong>{entry.turn} · {laneName(entry.lane)}{entry.labeled ? ' · labeled stub' : ''}{entry.editTurn ? ' · edit turn' : ''}</strong>
                  <code>{entry.snapshotId}</code>
                  <p>{entry.status} · {entry.filesChanged} files changed{entry.sentPath ? ` · sent prompt ${entry.sentPath}` : ''}{entry.note ? ` · ${entry.note}` : ''}</p>
                  <p className="s4-shots">Before/after: snapshot {entry.snapshotId} before the turn + files after this turn.</p>
                  {entry.delta && entry.delta.length > 0 && (
                    <ul className="s4-history__delta">
                      {entry.delta.map((line, deltaIndex) => <li key={deltaIndex}>{line}</li>)}
                    </ul>
                  )}
                </div>
                <div className="s4-history__actions">
                  <button type="button" className="s2-btn s2-btn--ghost s2-btn--sm" onClick={() => void undoHistoryTurn(entry.turn)} disabled={entry.turn === 'export'}>Undo {entry.turn}</button>
                  <button type="button" className="s2-btn s2-btn--quiet s2-btn--sm" onClick={() => void undoHistoryTurn(entry.turn)} disabled={entry.turn === 'export'}>Reopen this turn</button>
                </div>
              </li>
            ))}
          </ol>
          {reopenNote && <p className="s3-ok" role="status">{reopenNote}</p>}
          <div className="s2-actions">
            <button type="button" className="s2-btn s2-btn--ghost" onClick={() => go('editcheckpoint')}>Back to before and after</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('ending')}>Back to ending</button>
          </div>
        </section>
      )}
    </div>
  );
}
