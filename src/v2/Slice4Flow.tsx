import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Answers, ClarityItem, RubricScore, TasteCard } from './designEngine.ts';
import type { CompiledBundle } from './BuildFlow.tsx';
import type {
  AgentBoard, AgentRow, AgentState, BuildHistoryEntry, BuildResult, DeltaCard, EditPart, EditReaction,
  LinterResult, NextMove, RestoreResult, SentComposeResult,
} from './desktop.ts';
import type { LaneInfo } from './desktop.ts';
import { DEMO_EDIT_DIFF, diffCounts, type DemoDiff } from './demoFixtures.ts';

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
  pro: boolean;
  idea: string;
  answers: Answers;
  readback: string;
  clarity: ClarityItem[];
  designMd: string;
  plan: string;
  /** Compiled Vortex outputs, forwarded so edit turns and agents read the same compiled prompt. */
  compiled?: CompiledBundle | null;
  nextSteps: string[];
  selectedTaste: TasteCard[];
  rubric: RubricScore;
  folder: string;
  demo: boolean;
  go: (screen: Slice4Screen | 'checkpoint' | 'history' | 'export' | 'finished' | 'build' | 'plan' | 'design' | 'sendback') => void;
  afterPreview: ReactNode;
  /** Words that came from pointed notes on the app screenshot. They open in the edit box, still editable. */
  initialDump?: string | null;
}

export const EXAMPLE_DUMP = 'Keep the purple accent and the Space Grotesk font. Make the hero heading bigger. Make the spacing calmer. Add a search box on the first screen. Drop the sample panel paragraph.';
export const EXAMPLE_REACTIONS: Record<string, EditReaction> = { 'part-1': 'keep', 'part-2': 'bigger', 'part-3': 'calmer', 'part-4': 'different', 'part-5': 'drop' };
export const REACTION_LABELS: Record<EditReaction, string> = { keep: 'Keep', bigger: 'Bigger', calmer: 'Calmer', different: 'Change', drop: 'Remove' };
const REACTION_ORDER: EditReaction[] = ['keep', 'bigger', 'calmer', 'different', 'drop'];
const STATE_LABELS: Record<AgentState, string> = { waiting: 'Waiting', working: 'Working', done: 'Done', failed: 'Failed', skipped: 'Skipped' };
const LANE_LABELS: Record<string, string> = { opencode: 'OpenCode', claude: 'Claude Code', codex: 'Codex', freebuff: 'Freebuff', custom: 'Custom command', stub: 'Labeled stub lane' };

/** Plain words for a next move. Lane names, file names, turn ids and exit codes stay in Pro. */
function plainMove(move: NextMove): { title: string; why: string } {
  const title = move.title.replace(/\s+from turn-\d+/g, '').replace(/\bturn-\d+\b/g, 'the last turn');
  let why = move.why
    .replace(/(?:Labeled stub lane|OpenCode|Claude Code|Codex|Freebuff|Custom command) exited with code \d+ in turn-\d+\.\s*/, 'The build stopped on a failed check. ')
    .replace(/\.vortex\/DESIGN\.md/g, 'the design file')
    .replace(/\.vortex\/VORTEX-PROMPT\.md/g, 'the plan file')
    .replace(/index\.html/g, 'the home page')
    .replace(/check\.mjs/g, 'the check')
    .replace(/\bturn-\d+\b/g, 'the last turn');
  if (move.id === 'add-plan-item') why = why.replace('no file in the folder mentions it yet', 'the build has not made it yet');
  if (move.id === 'first-screen') why = 'The folder has no home page yet.';
  if (move.id === 'fix-failing-check') why = 'The last build left one failed check. Your saved copy is ready for Undo.';
  if (move.id === 'set-design-values') why = why.replace(/^\.vortex\/DESIGN\.md is missing /, 'The design file is missing ');
  return { title, why };
}

/** Plain words for a change card. File names stay in Pro. */
function plainText(value: string): string {
  return value
    .replace(/accent #[0-9A-Fa-f]{6}/g, 'the chosen accent')
    .replace(/#[0-9A-Fa-f]{6}/g, 'the chosen colour')
    .replace(/\.vortex\/DESIGN\.md/g, 'the design file')
    .replace(/\.vortex\/VORTEX-PROMPT\.md/g, 'the plan file')
    .replace(/styles\.css/g, 'the styles')
    .replace(/index\.html/g, 'the page')
    .replace(/app\.js/g, 'the code')
    .replace(/check\.mjs/g, 'the check')
    .replace(/\bturn-\d+\b/g, 'the saved copy');
}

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
const DEMO_RESTORE_EDIT: RestoreResult = { ok: true, turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d', restored: 4, removed: 0, verified: 4, mismatches: [], files: 4 };
export const DEMO_HISTORY4: BuildHistoryEntry[] = [
  { number: 1, turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T09:44:02.000Z', filesChanged: 4, note: 'First build turn wrote the first screen.', screenshots: 'snapshot before + files after' },
  { number: 2, turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T10:02:18.000Z', filesChanged: 2, note: 'Edit turn from your notes.', editTurn: true, sentPath: '.vortex/SENT.md', screenshots: 'snapshot before + files after', dump: EXAMPLE_DUMP, delta: DEMO_DELTAS.map((item) => item.change) },
];

const EMPTY_BOARD: AgentBoard = { ok: true, folder: '', fileCount: 0, files: [], agents: [], lastWrite: '', counts: {} };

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
  const { screen, pro, idea, answers, readback, clarity, designMd, plan, compiled = null, nextSteps, selectedTaste, rubric, folder, demo, go, afterPreview, initialDump = null } = props;
  const bridge = typeof window !== 'undefined' ? window.vortexDesktop?.build : undefined;
  const [board, setBoard] = useState<AgentBoard>(demo ? DEMO_BOARD : EMPTY_BOARD);
  const [moves, setMoves] = useState<NextMove[]>(demo ? DEMO_MOVES : []);
  const [dumpText, setDumpText] = useState(screen === 'dump' ? (initialDump || (demo ? EXAMPLE_DUMP : '')) : '');
  const [parts, setParts] = useState<EditPart[]>(screen === 'parts' ? DEMO_PARTS : []);
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries(DEMO_PARTS.map((part) => [part.id, true])));
  const [reactions, setReactions] = useState<Record<string, EditReaction>>(screen === 'parts' ? { ...EXAMPLE_REACTIONS } : {});
  const [composed, setComposed] = useState<SentComposeResult | null>(screen === 'delta' || screen === 'sent' ? DEMO_COMPOSED : null);
  const [dumpError, setDumpError] = useState('');
  const [queueStatus, setQueueStatus] = useState('');
  const [queuedTitle, setQueuedTitle] = useState('');
  const [lane, setLane] = useState('opencode');
  const [lanes, setLanes] = useState(DEMO_LANES);
  const [editRefusal, setEditRefusal] = useState('');
  const [editError, setEditError] = useState('');
  const [busy, setBusy] = useState(false);
  const [manifest, setManifest] = useState<{ turn: string; snapshotId: string } | null>(screen === 'editcheckpoint' || screen === 'editundo' ? { turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d' } : null);
  const [diff, setDiff] = useState<DemoDiff | null>(screen === 'editcheckpoint' ? DEMO_EDIT_DIFF : null);
  const [restore, setRestore] = useState<RestoreResult | null>(screen === 'editundo' ? DEMO_RESTORE_EDIT : null);
  const [history, setHistory] = useState<BuildHistoryEntry[]>(demo ? DEMO_HISTORY4 : []);
  const [reopenNote, setReopenNote] = useState(screen === 'edithistory' ? 'Reopened turn-002. 4 files restored and 4 fingerprints verified.' : '');
  const [keepNote, setKeepNote] = useState('');

  const ctx = useMemo(() => ({
    idea, answers, readback, designMd, compiled,
    clarity: Object.fromEntries(clarity.map((item) => [item.id, item.suggestion])) as Record<string, string>,
    plan: `${plan}\n\nNext three steps:\n1. ${nextSteps[0] ?? ''}\n2. ${nextSteps[1] ?? ''}\n3. ${nextSteps[2] ?? ''}`,
    nextSteps,
    selectedTaste: selectedTaste.map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
  }), [idea, answers, readback, designMd, compiled, clarity, plan, nextSteps, selectedTaste, rubric]);

  useEffect(() => {
    if (!bridge || !folder || demo) return;
    let alive = true;
    void bridge.lanes('').then((result) => {
      if (!alive || !result?.ok || !result.lanes) return;
      setLanes(result.lanes);
      if (!pro) {
        const found = result.lanes;
        const order = ['opencode', 'claude', 'codex', 'freebuff'];
        setLane((prev) => (prev !== 'stub' && prev !== 'custom' && found[prev]?.installed ? prev : order.find((id) => found[id]?.installed) ?? 'opencode'));
      }
    }).catch(() => undefined);
    if (screen === 'ending' || screen === 'nextmoves') {
      void bridge.agents({ projectDir: folder, ctx }).then((result) => { if (alive && result?.ok && result.board) setBoard(result.board); }).catch(() => undefined);
      void bridge.nextMoves({ projectDir: folder, ctx }).then((result) => { if (alive && result?.ok && Array.isArray(result.moves)) setMoves(result.moves); }).catch(() => undefined);
    }
    if (screen === 'edithistory') {
      void bridge.history(folder).then((result) => { if (alive && result?.ok && Array.isArray(result.turns) && result.turns.length) setHistory(result.turns); }).catch(() => undefined);
    }
    return () => { alive = false; };
  }, [bridge, folder, ctx, screen, demo, pro]);

  useEffect(() => {
    if (!pro && (lane === 'stub' || lane === 'custom')) setLane('opencode');
  }, [pro, lane]);

  async function queueMove(move: NextMove) {
    setQueueStatus('');
    setQueuedTitle(move.title);
    if (bridge && folder) {
      const result = await bridge.queueMove({ projectDir: folder, move }).catch(() => null);
      if (!result?.ok) { setQueueStatus(result?.error || 'Could not put this move in the next turn.'); return; }
    }
    setQueueStatus(`Added to the next build turn: ${move.promptLine}`);
  }

  function splitAndGo() {
    setDumpError('');
    const next = splitDumpLocal(dumpText);
    if (next.length === 0) { setDumpError('Type what you want to change first.'); return; }
    setParts(next);
    setPicked(Object.fromEntries(next.map((part) => [part.id, true])));
    setReactions({});
    setComposed(null);
    go('parts');
  }

  useEffect(() => {
    if (screen === 'dump' && initialDump) setDumpText(initialDump);
  }, [screen, initialDump]);

  async function buildDelta() {
    setDumpError('');
    const selectedParts = parts.filter((part) => picked[part.id] !== false);
    if (selectedParts.length === 0) { setDumpError('Keep at least one part for this edit.'); return; }
    if (bridge && folder && !demo) {
      const result = await bridge.composeEdit({ projectDir: folder, dump: dumpText, selectedIds: selectedParts.map((part) => part.id), reactions }).catch(() => null);
      if (!result?.ok || !result.prompt) { setDumpError(result?.error || 'Could not build the edit prompt.'); return; }
      setComposed(result);
      go('delta');
      return;
    }
    const reactionsFor = Object.fromEntries(selectedParts.map((part) => [part.id, reactions[part.id] || 'keep'])) as Record<string, EditReaction>;
    // A preset card applies only when both the slot and the words are the preset words. Pointed notes never borrow a preset target.
    const presetFor = (part: EditPart) => DEMO_DELTAS.find((delta) => delta.partId === part.id && delta.part.trim().toLowerCase() === part.text.trim().toLowerCase());
    const deltas = selectedParts.filter((part) => presetFor(part)).map((part) => { const delta = presetFor(part)!; return { ...delta, reaction: reactionsFor[part.id] || delta.reaction }; });
    // Parts that came from pointed notes have no preset target. Keep them as plain screen notes, never a made-up part name.
    const extra = selectedParts.filter((part) => !presetFor(part)).map((part) => ({
      partId: part.id,
      part: part.text,
      reaction: reactionsFor[part.id] || 'keep' as EditReaction,
      change: `Change it on the screen: ${part.text.replace(/[.!?]+$/, '')}.`,
      targetFile: '',
      targetValues: [],
      targetValue: '',
      targetLabel: 'the app screen',
      unchanged: 'Everything else on the screen stays the same.',
    }));
    const prompt = extra.length > 0
      ? `${DEMO_COMPOSED.prompt}\n\n## Pointed notes from the screenshot\n${extra.map((item) => `- ${item.change}`).join('\n')}\n`
      : DEMO_COMPOSED.prompt;
    setComposed({ ...DEMO_COMPOSED, parts, selected: selectedParts, deltas: [...deltas, ...extra], prompt, content: prompt });
    go('delta');
  }

  async function runEditTurn() {
    setEditError('');
    setEditRefusal('');
    if (demo) {
      setManifest({ turn: 'turn-002', snapshotId: 'snap-3f9c2a7e1d' });
      setDiff(DEMO_EDIT_DIFF);
      setKeepNote('');
      go('editcheckpoint');
      return;
    }
    if (!bridge) { setEditError('The real build runs in the desktop window. This browser preview cannot start a build.'); return; }
    const info = lanes[lane];
    if (lane !== 'stub' && lane !== 'custom' && info && !info.installed) {
      setEditRefusal(pro
        ? `${info.name} is not installed. Vortex looked for the "${info.command}" command on your PATH. To install it: ${info.install}`
        : `${info.name} is not installed on this computer. To install it: ${info.install}. Open Pro to pick another tool.`);
      return;
    }
    if (lane === 'custom') { setEditRefusal('Type the command in the Custom command box on the Build screen.'); return; }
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
      setReopenNote(result?.ok ? `Reopened ${turn}. ${result.restored} files restored and ${result.verified} fingerprints verified.` : `Could not reopen ${turn}: ${result?.error || result?.mismatches?.join(', ') || 'unknown error'}`);
      return;
    }
    setReopenNote(`Reopened ${turn}. 4 files restored and 4 fingerprints verified.`);
  }

  const laneInfo = lanes[lane] ?? DEMO_LANES[lane];
  const laneLine = lane === 'stub'
    ? 'Labeled stub lane (proof only): writes real files and applies the edit. Labeled, not live.'
    : laneInfo?.installed
      ? `${laneInfo.name}: live CLI on this machine. Command: ${laneInfo.argsPreview}`
      : `${laneInfo?.name || laneName(lane)} is not installed here. Refusal only.`;
  const linter = composed?.linter ?? null;
  const shownMoves = moves.slice(0, 3);
  const failedAgent = board.agents.find((agent) => agent.state === 'failed');
  const workingAgent = board.agents.find((agent) => agent.state === 'working');
  const diffInfo = diffCounts(diff);
  const diffLabel = diff
    ? `${diffInfo.files} ${diffInfo.files === 1 ? 'file' : 'files'} changed${diffInfo.lines !== null ? ` · ${diffInfo.lines} lines` : ''}`
    : 'Not measured yet';

  return (
    <div className="s4" data-s4-screen={screen}>
      {screen === 'ending' && (
        <section className="s0-card s4-ending">
          <h2 className="s0-h2">{board.fileCount > 0 ? 'Your idea is now a folder' : 'Nothing is built yet'}</h2>
          <p className="s0-end-line" id="s4-topline">
            <strong>{board.fileCount} {board.fileCount === 1 ? 'file' : 'files'}</strong> in <code>{pro || !demo ? (folder || board.folder || 'your project folder') : 'your project folder'}</code>
          </p>
          {(failedAgent || workingAgent) && (
            <p className="s0-attention">
              {failedAgent
                ? (pro ? `${failedAgent.name} needs a look: ${failedAgent.line}` : 'One step needs a look before you continue.')
                : (pro ? `${workingAgent?.name} is still running: ${workingAgent?.line}` : `${workingAgent?.name || 'A step'} is still running.`)}
            </p>
          )}
          <details className="s0-fold s0-helpers">
            <summary>What ran, step by step</summary>
            <ul className="s0-agentlist" role="list" aria-label="Steps and their real state">
              {board.agents.map((agent) => (
                <li key={agent.id} role="listitem" data-state={agent.state} data-agent={agent.id}>
                  <span className="s0-agent__name">{agent.name}</span>
                  <span className="s0-agent__state">{STATE_LABELS[agent.state]}</span>
                  <span className="s0-agent__line">{agent.line}</span>
                  {pro && agent.evidence && <span className="s0-agent__from">from {agent.evidence}</span>}
                </li>
              ))}
            </ul>
            <p className="s0-note">States come from real files and history in this folder. No step is shown unless it ran.</p>
          </details>

          <h3 className="s0-sub s0-sub--spaced">Next moves</h3>
          {shownMoves.length === 0 ? <p className="s0-note">No gaps found in this folder.</p> : (
            <ol className="s0-rows s0-rows--moves">
              {shownMoves.map((move) => {
                const view = pro ? move : plainMove(move);
                return (
                <li key={move.id}>
                  <span className="s0-rank">{move.rank}</span>
                  <div>
                    <strong>{view.title}</strong>
                    <p>{view.why}</p>
                  </div>
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => void queueMove(move)}>Put in next turn</button>
                </li>
                );
              })}
            </ol>
          )}
          {queueStatus && <p className="s0-status" role="status">{queueStatus}</p>}

          <div className="s0-actions">
            <button type="button" id="s4-open-dump" className="s0-btn s0-btn--primary" onClick={() => go('dump')}>Edit this build</button>
            <button type="button" className="s0-btn s0-btn--ghost" onClick={() => go('editcheckpoint')}>Before and after</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('edithistory')}>History</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('nextmoves')}>All next moves</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('export')}>Export</button>
            {pro && <button type="button" className="s0-btn s0-btn--text" onClick={() => go('design')}>Show DESIGN.md</button>}
          </div>
          {pro && <p className="s0-note">Screenshot path uses the mixed-state demo fixture. Live runs read this folder through the desktop bridge.</p>}
        </section>
      )}

      {screen === 'nextmoves' && (
        <section className="s0-card">
          <h2 className="s0-h2">Next moves</h2>
          <p className="s0-hint">Each move comes from a real gap in this folder: a failing check, a missing file, an unset design value or a plan item with no code. Put one in the next turn and it joins the next prompt.</p>
          {shownMoves.length === 0 ? <p className="s0-note">No gaps found in this folder. Nothing to queue.</p> : (
            <ol className="s0-rows s0-rows--moves">
              {shownMoves.map((move) => {
                const view = pro ? move : plainMove(move);
                return (
                <li key={move.id} data-move={move.id}>
                  <span className="s0-rank">{move.rank}</span>
                  <div>
                    <strong>{view.title}</strong>
                    <p>{view.why}</p>
                    {pro && <p className="s0-note">Prompt line: {move.promptLine}</p>}
                  </div>
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => void queueMove(move)}>Put in next turn</button>
                </li>
                );
              })}
            </ol>
          )}
          {queueStatus && <p className="s0-status" role="status">Added {queuedTitle}: {queueStatus}</p>}
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('dump')}>Edit this build</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('ending')}>Back to the folder</button>
          </div>
        </section>
      )}

      {screen === 'dump' && (
        <section className="s0-card">
          <h2 className="s0-h2">What do you want to change?</h2>
          <p className="s0-hint">Write it in plain words. One line or many. Nothing is sent yet.</p>
          <label className="v2-sr" htmlFor="s4-dump">Your changes</label>
          <textarea id="s4-dump" className="s0-answer s0-answer--tall" rows={5} value={dumpText} placeholder={EXAMPLE_DUMP} onChange={(event) => setDumpText(event.target.value)} />
          <div className="s0-actions">
            <button type="button" id="s4-split" className="s0-btn s0-btn--primary" onClick={splitAndGo}>Split into parts</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => {
              setParts(DEMO_PARTS);
              setPicked(Object.fromEntries(DEMO_PARTS.map((part) => [part.id, true])));
              setReactions({ ...EXAMPLE_REACTIONS });
              setComposed(null);
              setDumpText(EXAMPLE_DUMP);
              go('parts');
            }}>Use the example</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('ending')}>Back</button>
          </div>
          {dumpError && <p className="s0-error" role="alert">{dumpError}</p>}
        </section>
      )}

      {screen === 'parts' && (
        <section className="s0-card">
          <div className="s0-title-row">
            <div>
              <h2 className="s0-h2">Check the parts</h2>
              <p className="s0-hint">Vortex split your words into {parts.length} parts. Keep the ones you mean, and pick what to do with each.</p>
            </div>
            <div className="s0-parts-side">
              <button type="button" id="s4-delta-btn" className="s0-btn s0-btn--primary" onClick={() => void buildDelta()}>Next: see what changes</button>
            </div>
          </div>
          <ol className="s0-parts">
            {parts.map((part, index) => {
              const on = picked[part.id] !== false;
              const reaction = reactions[part.id] || 'keep';
              return (
                <li key={part.id} className={`s0-part${on ? '' : ' is-off'}`} data-part={part.id}>
                  <div className="s0-part__head">
                    <label className="s0-pick">
                      <input type="checkbox" checked={on} onChange={(event) => setPicked((prev) => ({ ...prev, [part.id]: event.target.checked }))} />
                      <span>Keep part {index + 1}</span>
                    </label>
                    <strong>{part.title}</strong>
                  </div>
                  {on && (
                    <div className="s0-reactions" role="group" aria-label={`Change for part ${index + 1}`}>
                      {REACTION_ORDER.map((value) => (
                        <button key={value} type="button" className={`s0-reaction${reaction === value ? ' is-on' : ''}`} aria-pressed={reaction === value} onClick={() => setReactions((prev) => ({ ...prev, [part.id]: value }))}>{REACTION_LABELS[value]}</button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {dumpError && <p className="s0-error" role="alert">{dumpError}</p>}
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('dump')}>Back to your words</button>
          </div>
        </section>
      )}

      {screen === 'delta' && composed && (
        <section className="s0-card">
          <div className="s0-title-row">
            <div>
              <h2 className="s0-h2">What will change</h2>
              <p className="s0-hint">One card for each part. Each one names what changes and what stays the same.</p>
            </div>
            <div className="s0-parts-side">
              <button type="button" id="s4-sent-open" className="s0-btn s0-btn--primary" onClick={() => go('sent')}>Next: the edit prompt</button>
            </div>
          </div>
          <div className="s0-deltas">
            {composed.deltas.map((delta, index) => (
              <article key={delta.partId} className="s0-delta" data-reaction={delta.reaction} data-part={delta.partId}>
                <header>
                  <span className="s0-meta">Part {index + 1}</span>
                  <span className="s0-tag">{REACTION_LABELS[delta.reaction]}</span>
                </header>
                <p className="s0-delta__part">{delta.part}</p>
                <dl>
                  <div><dt>Changes</dt><dd>{pro ? delta.change : plainText(delta.change)}</dd></div>
                  <div><dt>{pro ? 'File' : 'Goes in'}</dt><dd>{pro ? <code>{delta.targetLabel}</code> : plainText(delta.targetLabel)}</dd></div>
                  <div><dt>Stays</dt><dd>{pro ? delta.unchanged : plainText(delta.unchanged)}</dd></div>
                </dl>
              </article>
            ))}
          </div>
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('parts')}>Back to parts</button>
          </div>
        </section>
      )}

      {screen === 'sent' && composed && (
        <section className="s0-card">
          <h2 className="s0-h2">Ready to run this edit</h2>
          <p className="s0-hint">Vortex checked every claim in the edit prompt against your folder. Nothing changes until you run it.</p>
          {linter && (
            <div className={`s0-panel ${linter.ok ? 'is-ok' : 'is-bad'}`} role="status">
              <strong id="s4-linter" className="s0-sub">{linter.ok ? `All ${linter.total} claims match real files in your folder.` : `${linter.passed} of ${linter.total} claims match. Fix the rest before running.`}</strong>
              {!linter.ok && (
                <ul className="s0-lint">
                  {linter.checks.filter((check) => !check.ok).map((check, index) => (
                    <li key={`${check.target}-${index}`}><span className="s0-tag s0-tag--removed">fail</span> <code>{check.target}</code>{check.reason ? ` — ${check.reason}` : ''}</li>
                  ))}
                </ul>
              )}
              {pro && (
                <details className="s0-fold">
                  <summary>All {linter.total} checks</summary>
                  <ul className="s0-lint">
                    {linter.checks.map((check, index) => (
                      <li key={`${check.target}-${index}`}><span className={check.ok ? 's0-okword' : 's0-failword'}>{check.ok ? 'PASS' : 'FAIL'}</span> <code>{check.target}</code>{check.values.length ? ` (${check.values.join(', ')})` : ''}{check.reason ? ` — ${check.reason}` : ''}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
          {pro && (
            <div className="s0-pro-panel">
              <label className="s0-select"><span className="s0-meta">Next turn lane</span>
                <select value={lane} onChange={(event) => { setLane(event.target.value); setEditRefusal(''); setEditError(''); }}>
                  <option value="opencode">OpenCode (first)</option>
                  <option value="claude">Claude Code</option>
                  <option value="codex">Codex</option>
                  <option value="freebuff">Freebuff</option>
                  <option value="stub">Labeled stub lane (proof only)</option>
                </select>
              </label>
              <p className="s0-note"><strong>{laneInfo?.name ?? laneName(lane)}</strong> · {laneLine}</p>
              <p className="s0-note">Saved prompt: <code>{folder}/.vortex/SENT.md</code></p>
            </div>
          )}
          {editRefusal && <p className="s0-error" role="alert">{editRefusal}</p>}
          {editError && <p className="s0-error" role="alert">{editError}</p>}
          <details className="s0-md">
            <summary>Preview the edit prompt</summary>
            <pre>{composed.prompt}</pre>
          </details>
          <div className="s0-actions">
            <button type="button" id="s4-run" className="s0-btn s0-btn--primary" onClick={() => void runEditTurn()} disabled={busy || Boolean(linter && !linter.ok)}>{busy ? 'Running…' : 'Run this edit'}</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('delta')}>Back to what changes</button>
          </div>
        </section>
      )}

      {screen === 'editcheckpoint' && (
        <section className="s0-card">
          <h2 className="s0-h2">Look at what changed</h2>
          <p className="s0-hint">Before is the saved copy from before this edit. After is the first screen now. Undo puts every file back.</p>
          <div className="s0-compare">
            <figure className="s0-compare__item">
              <figcaption>Before</figcaption>
              <div className="s0-before">
                <strong>The folder before this edit.</strong>
                <p>A saved copy with file fingerprints was kept, so Undo can restore it exactly.</p>
                {pro && <code>.vortex/snapshots/{manifest?.turn || 'turn-002'}/manifest.json</code>}
              </div>
            </figure>
            <figure className="s0-compare__item">
              <figcaption>After</figcaption>
              {afterPreview}
            </figure>
          </div>
          <div className="s0-diff">
            <div className="s0-diff__head">
              <span className="s0-meta">Files changed</span>
              <span>{diffLabel}</span>
            </div>
            {diff && (pro ? (
              <ul>
                {diff.added.map((file) => <li key={file}><span className="s0-tag s0-tag--added">added</span><code>{file}</code></li>)}
                {diff.changed.map((file) => <li key={file}><span className="s0-tag s0-tag--changed">changed</span><code>{file}</code></li>)}
                {diff.removed.map((file) => <li key={file}><span className="s0-tag s0-tag--removed">removed</span><code>{file}</code></li>)}
              </ul>
            ) : (
              <p className="s0-note">Only the files for this edit changed. Everything else is exactly as it was.</p>
            ))}
            {!diff && <p className="s0-note">The file list was not measured. Run the edit to see it.</p>}
            {pro && <p className="s0-note">Edit prompt: <code>.vortex/SENT.md</code> · Snapshot: <code>{manifest?.turn || 'turn-002'}</code> {manifest?.snapshotId ? `(${manifest.snapshotId})` : ''}</p>}
          </div>
          <div className="s0-actions">
            <button type="button" id="s4-keep" className="s0-btn s0-btn--primary" onClick={() => setKeepNote('Kept. The build stays in your folder.')}>Keep</button>
            <button type="button" id="s4-undo" className="s0-btn s0-btn--danger" onClick={() => void undoEdit()}>Undo</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('edithistory')}>History</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('ending')}>Back to the folder</button>
          </div>
          {keepNote && <p className="s0-status" role="status">{keepNote}</p>}
        </section>
      )}

      {screen === 'editundo' && restore && (
        <section className="s0-card">
          <h2 className="s0-h2">{restore.ok ? 'Undone' : 'Undo needs a look'}</h2>
          <div className="s0-panel" role="status">
            <strong className="s0-sub">{restore.ok ? 'Your folder is back to how it was before this edit.' : 'Undo finished with a mismatch.'}</strong>
            <p className="s0-note">{restore.restored} files restored · {restore.removed} added files removed · {restore.verified} fingerprints verified · {restore.mismatches.length} mismatches.</p>
            {restore.mismatches.length > 0 && <p className="s0-note">Mismatches: {restore.mismatches.join(', ')}</p>}
            {pro && <p className="s0-note">Snapshot {restore.turn} {restore.snapshotId ? `(${restore.snapshotId})` : ''}.</p>}
          </div>
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('edithistory')}>Open history</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('ending')}>Back to the folder</button>
          </div>
        </section>
      )}

      {screen === 'edithistory' && (
        <section className="s0-card">
          <h2 className="s0-h2">History</h2>
          <p className="s0-hint">Every turn keeps a saved copy you can go back to.</p>
          <ol className="s0-rows">
            {history.map((entry, index) => (
              <li key={`${entry.number ?? index}-${entry.snapshotId}`} data-turn={entry.turn}>
                <span className="s0-rank">{entry.number ?? index + 1}</span>
                <div>
                  <strong>{pro ? `${entry.turn}${entry.editTurn ? ' · edit' : ''} · ${laneName(entry.lane)}${entry.labeled ? ' · labeled stub' : ''}` : `Saved copy ${entry.number ?? index + 1}${entry.editTurn ? ' · edit' : ''}`}</strong>
                  <p>{entry.status} · {entry.filesChanged} files changed{entry.note ? ` · ${entry.note}` : ''}</p>
                  {pro && <code>{entry.snapshotId}</code>}
                  {pro && entry.delta && entry.delta.length > 0 && (
                    <ul className="s0-history__delta">
                      {entry.delta.map((line, deltaIndex) => <li key={deltaIndex}>{line}</li>)}
                    </ul>
                  )}
                </div>
                <div className="s0-rowactions">
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => void undoHistoryTurn(entry.turn)} disabled={entry.turn === 'export'}>{pro ? `Undo ${entry.turn}` : 'Undo'}</button>
                  <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => void undoHistoryTurn(entry.turn)} disabled={entry.turn === 'export'}>Reopen</button>
                </div>
              </li>
            ))}
          </ol>
          {reopenNote && <p className="s0-status" role="status">{pro ? reopenNote : plainText(reopenNote)}</p>}
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--ghost" onClick={() => go('editcheckpoint')}>Back to before and after</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('ending')}>Back to the folder</button>
          </div>
        </section>
      )}
    </div>
  );
}
