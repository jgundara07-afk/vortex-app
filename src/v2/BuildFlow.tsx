import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import PointAnnotate from './PointAnnotate.tsx';
import type { AppShot } from './annotate.ts';
import type { Answers, ClarityItem, RubricScore, TasteCard } from './designEngine.ts';
import type { BuildEvent, BuildHistoryEntry, BuildResult, FolderCheck, LaneInfo, RestoreResult } from './desktop.ts';
import { PROVIDERS, folderNameOf, folderSlug, providerById, signInState } from './providerSetup.ts';
import { DEMO_BUILD_DIFF, diffCounts, type DemoDiff } from './demoFixtures.ts';

export const LANE_LABELS: Record<string, string> = {
  opencode: 'OpenCode', claude: 'Claude Code', codex: 'Codex', freebuff: 'Freebuff', custom: 'Custom command', stub: 'Labeled stub lane',
};

export type BuildScreen = 'build' | 'progress' | 'stopped' | 'checkpoint' | 'sendback' | 'undo' | 'history' | 'export' | 'finished';
export type ExportTool = 'codex' | 'claude' | 'opencode';

export interface CompiledBundle {
  prompt: string;
  architectureMd: string;
  designMd: string;
  inferenceJson: string;
  promptHash: string;
  architectureHash: string;
}

export interface BuildFlowProps {
  screen: BuildScreen;
  pro: boolean;
  idea: string;
  answers: Answers;
  readback: string;
  clarity: ClarityItem[];
  designMd: string;
  plan: string;
  /** Compiled Vortex outputs. The build prompt and prompt file come from here, never a thin echo. */
  compiled?: CompiledBundle | null;
  nextSteps: string[];
  selectedTaste: TasteCard[];
  rubric: RubricScore;
  folder: string;
  demo: boolean;
  go: (screen: BuildScreen | 'plan' | 'design') => void;
  afterPreview: ReactNode;
  /** Screenshot of the built app for point annotate. Null when no screenshot can be taken here. */
  appShot?: AppShot | null;
  appShotLoading?: boolean;
  onUseNotes?: (text: string) => void;
}

export const BUILD_LINES_DEMO = [
  'reading the folder',
  'writing the plan',
  'building the first screen',
  'running tests',
  'fixing a failing test',
  'running tests',
];

export const SEND_BACK_NOTE = 'Make the heading shorter and keep the purple accent.';
export const DEMO_HISTORY: BuildHistoryEntry[] = [
  { number: 1, turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T09:44:02.000Z', filesChanged: 4, note: 'First build turn wrote the first screen.' },
  { number: 2, turn: 'turn-002', snapshotId: 'snap-91b4e6f8a2', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T09:51:18.000Z', filesChanged: 2, note: 'Send back: Make the heading shorter and keep the purple accent.' },
  { number: 3, turn: 'turn-003', snapshotId: 'export-codex', lane: 'codex', labeled: false, status: 'exported', startedAt: '2026-12-27T09:55:40.000Z', filesChanged: 1, note: 'Wrote AGENTS.md for Codex' },
];
const DEMO_RESTORE: RestoreResult = { ok: true, turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b', restored: 4, removed: 1, verified: 4, mismatches: [], files: 4 };
const DEMO_LANES: Record<string, LaneInfo> = {
  opencode: { id: 'opencode', name: 'OpenCode', command: 'opencode', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g opencode-ai', argsPreview: 'opencode run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  claude: { id: 'claude', name: 'Claude Code', command: 'claude', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g @anthropic-ai/claude-code', argsPreview: 'claude -p "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  codex: { id: 'codex', name: 'Codex', command: 'codex', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g @openai/codex', argsPreview: 'codex exec "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  freebuff: { id: 'freebuff', name: 'Freebuff', command: 'freebuff', installed: false, live: false, labeled: false, version: '', path: '', install: 'Install Freebuff from freebuff.com, then run freebuff login', argsPreview: 'freebuff run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  custom: { id: 'custom', name: 'Custom command', command: '', installed: false, live: false, labeled: true, version: '', path: '', install: 'Type the command in the Custom command box.', argsPreview: 'your command "$1" (the prompt file path is passed as the argument)' },
  stub: { id: 'stub', name: 'Labeled stub lane', command: '', installed: true, live: false, labeled: true, version: 'built-in stub', path: '', install: 'Built in. Proof only. It writes real files into the chosen folder.', argsPreview: 'built-in stub runner' },
};
const LANE_ORDER = ['opencode', 'claude', 'codex', 'freebuff'];

function fmtTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function laneName(id: string): string {
  return LANE_LABELS[id] ?? id;
}

function buildExportContent(tool: 'codex' | 'claude' | 'opencode'): { file: string; content: string } {
  const file = tool === 'codex' ? 'AGENTS.md' : tool === 'claude' ? 'CLAUDE.md' : 'OPENCODE.md';
  return {
    file,
    content: `# ${file} — exported by Vortex\n\n## Idea\na private galaxy music library\n\n## Design values (from .vortex/DESIGN.md)\n- Space Grotesk + IBM Plex Mono\n- Galaxy Night: ground #0B0B10, ink #F2F0EA, accent #A855F7\n\n## Next three steps\n1. Open the first screen in a browser.\n2. Replace the sample data with real local files.\n3. Add the primary action and test it end to end.`,
  };
}

export default function BuildFlow(props: BuildFlowProps) {
  const { screen, pro, idea, answers, readback, clarity, designMd, plan, compiled = null, nextSteps, selectedTaste, rubric, folder, demo, go, afterPreview, appShot = null, appShotLoading = false, onUseNotes } = props;
  const bridge = typeof window !== 'undefined' ? window.vortexDesktop?.build : undefined;
  const [lanes, setLanes] = useState<Record<string, LaneInfo>>(DEMO_LANES);
  const [lane, setLane] = useState('opencode');
  // Lane D: honest folder step, provider sign-in notes and graph nodes built only from real events.
  const [projectFolder, setProjectFolder] = useState(folder);
  const [folderInfo, setFolderInfo] = useState<FolderCheck | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderNote, setFolderNote] = useState('');
  const [signInNote, setSignInNote] = useState<Record<string, string>>({});
  const [checkedProviders, setCheckedProviders] = useState<Record<string, boolean>>({});
  const [nodes, setNodes] = useState<Array<{ turn: string; line: string; kind: string; percent: number | null; checks: Array<{ name: string; ok: boolean }>; tokens: number | null; costUsd: number | null; provenance: string }>>([]);
  const [customCommand, setCustomCommand] = useState('');
  const [state, setState] = useState<'idle' | 'running' | 'stopped' | 'checkpoint'>(screen === 'progress' ? 'running' : screen === 'stopped' ? 'stopped' : screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? 'checkpoint' : 'idle');
  const [lines, setLines] = useState<Array<{ line: string; kind?: string }>>(() => (screen === 'progress' ? BUILD_LINES_DEMO.slice(0, 3).map((line) => ({ line })) : screen === 'stopped' ? BUILD_LINES_DEMO.slice(0, 2).map((line) => ({ line })) : screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? BUILD_LINES_DEMO.map((line) => ({ line })) : []));
  const [step, setStep] = useState(screen === 'progress' ? 'building the first screen' : screen === 'stopped' ? 'building the first screen' : 'done. ready for your review.');
  const [elapsed, setElapsed] = useState(screen === 'progress' ? 4200 : screen === 'stopped' ? 3100 : 8900);
  const [filesChanged, setFilesChanged] = useState(screen === 'progress' ? 2 : screen === 'stopped' ? 1 : screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? DEMO_BUILD_DIFF.filesChanged : 0);
  const [manifest, setManifest] = useState<{ turn: string; snapshotId: string } | null>(screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? { turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b' } : null);
  const [diff, setDiff] = useState<DemoDiff | null>(screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? DEMO_BUILD_DIFF : null);
  const [refusal, setRefusal] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState(screen === 'sendback' ? SEND_BACK_NOTE : '');
  const [noteStatus, setNoteStatus] = useState('');
  const [restore, setRestore] = useState<RestoreResult | null>(screen === 'undo' ? DEMO_RESTORE : null);
  const [history, setHistory] = useState<BuildHistoryEntry[]>(DEMO_HISTORY);
  const [exportTool, setExportTool] = useState<ExportTool>('codex');
  const [exported, setExported] = useState<{ file: string; command: string; tool: string; content: string } | null>(null);
  const [finishedFiles, setFinishedFiles] = useState<string[]>(['.vortex/DESIGN.md', '.vortex/VORTEX-PROMPT.md', 'AGENTS.md', 'app.js', 'check.mjs', 'index.html', 'styles.css']);
  const [reopenNote, setReopenNote] = useState('');
  const startedAt = useRef<number>(Date.now() - elapsed);
  const timer = useRef<number | null>(null);
  const manifestTurn = useRef<string>('');
  const keepNote = 'Kept. The build stays in your folder.';

  useEffect(() => { setProjectFolder(folder); }, [folder]);

  useEffect(() => {
    const folderBridge = typeof window !== 'undefined' ? window.vortexDesktop?.folder : undefined;
    if (!folderBridge || !projectFolder) { setFolderInfo(null); return; }
    let alive = true;
    void folderBridge.check(projectFolder).then((result) => { if (alive) setFolderInfo(result); }).catch(() => undefined);
    return () => { alive = false; };
  }, [projectFolder, folderNote]);

  const folderBridge = typeof window !== 'undefined' ? window.vortexDesktop?.folder : undefined;
  const providerBridge = typeof window !== 'undefined' ? window.vortexDesktop?.providers : undefined;

  async function chooseFolder() {
    if (!folderBridge) { setFolderNote('The native folder picker opens in the desktop app. In this browser preview no folder is changed.'); return; }
    const result = await folderBridge.choose();
    if (result?.cancelled) { setFolderNote('No folder chosen.'); return; }
    if (result?.ok) { setProjectFolder(result.path); setFolderInfo(result); setFolderNote(`Chosen: ${result.path}`); }
    else { setFolderInfo(result); setFolderNote(result?.error || 'That folder could not be used.'); }
  }

  async function createFolder() {
    const name = newFolderName.trim();
    if (!name) { setFolderNote('Type a name for the new folder first.'); return; }
    if (!folderBridge) { setFolderNote(`A new folder named "${name}" is made in the desktop app. In this browser preview nothing is created.`); return; }
    const parent = projectFolder || '';
    const result = await folderBridge.create(parent, name);
    if (result?.ok) { setProjectFolder(result.path); setFolderInfo(result); setFolderNote(`Created and chosen: ${result.path}`); setNewFolderName(''); }
    else { setFolderNote(result?.error || 'The new folder could not be created.'); }
  }

  async function redetectProvider(id: string) {
    if (!bridge) { setSignInNote((prev) => ({ ...prev, [id]: 'The desktop app checks installed state on your PATH. This browser preview cannot.' })); return; }
    try {
      const result = await bridge.lanes(customCommand);
      if (result?.ok && result.lanes) setLanes(result.lanes);
      setCheckedProviders((prev) => ({ ...prev, [id]: true }));
      setSignInNote((prev) => ({ ...prev, [id]: 'Checked again just now.' }));
    } catch {
      setSignInNote((prev) => ({ ...prev, [id]: 'Check failed. Try again.' }));
    }
  }

  async function signInProvider(id: string) {
    const provider = providerById(id);
    if (!provider) return;
    if (!providerBridge) {
      setSignInNote((prev) => ({ ...prev, [id]: `Sign in opens the provider's own login flow in a visible terminal in the desktop app. In this browser preview no terminal opens. Run this yourself: ${provider.signInCommand}` }));
      return;
    }
    const result = await providerBridge.signIn(id);
    setSignInNote((prev) => ({ ...prev, [id]: result?.message || 'Could not open a terminal.' }));
    const lanesNow = await bridge?.lanes(customCommand).catch(() => undefined);
    if (lanesNow?.ok && lanesNow.lanes) setLanes(lanesNow.lanes);
    setCheckedProviders((prev) => ({ ...prev, [id]: true }));
  }

  const ctx = useMemo(() => ({
    idea, answers, readback, designMd, compiled,
    clarity: Object.fromEntries(clarity.map((item) => [item.id, item.suggestion])) as Record<string, string>,
    plan: `${plan}\n\nNext three steps:\n1. ${nextSteps[0] ?? ''}\n2. ${nextSteps[1] ?? ''}\n3. ${nextSteps[2] ?? ''}`,
    nextSteps,
    selectedTaste: selectedTaste.map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
  }), [idea, answers, readback, designMd, compiled, clarity, plan, nextSteps, selectedTaste, rubric]);

  useEffect(() => {
    if (!bridge) return;
    let alive = true;
    void bridge.lanes(customCommand).then((result) => {
      if (!alive) return;
      if (result?.ok && result.lanes) setLanes(result.lanes);
      if (demo || !result?.lanes) return;
      const found = result.lanes;
      setLane((prev) => {
        if (pro) return prev;
        if (prev !== 'stub' && prev !== 'custom' && found[prev]?.installed) return prev;
        return LANE_ORDER.find((id) => found[id]?.installed) ?? 'opencode';
      });
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [bridge, customCommand, demo, pro]);

  useEffect(() => {
    if (!pro && (lane === 'stub' || lane === 'custom')) setLane('opencode');
  }, [pro, lane]);

  useEffect(() => {
    if (!bridge) return;
    const off = bridge.onEvent((event: BuildEvent) => {
      if (event.type === 'started' || event.type === 'progress') {
        const nextLine = event.line;
        if (nextLine) setLines((prev) => (prev[prev.length - 1]?.line === nextLine ? prev : [...prev, { line: nextLine, kind: event.kind }]));
        // Graph nodes come only from real events. No event, no node.
        if (nextLine) {
          const node = { turn: event.turn || manifestTurn.current, line: nextLine, kind: event.kind || 'progress', percent: typeof event.percent === 'number' ? event.percent : null, checks: Array.isArray(event.checks) ? event.checks : [], tokens: typeof event.tokens === 'number' ? event.tokens : null, costUsd: typeof event.costUsd === 'number' ? event.costUsd : null, provenance: event.provenance || (event.labeled ? 'stub, no model' : 'provider output') };
          setNodes((prev) => { const at = prev.findIndex((item) => item.line === nextLine); if (at >= 0) return prev.map((item, index) => (index === at ? node : item)); return [...prev, node]; });
        }
        if (event.step) setStep(event.step);
        if (typeof event.filesChanged === 'number') setFilesChanged(event.filesChanged);
        if (typeof event.elapsedMs === 'number') setElapsed(event.elapsedMs);
        if (event.turn) { manifestTurn.current = event.turn; setManifest({ turn: event.turn, snapshotId: event.snapshotId || '' }); }
      } else if (event.type === 'files' && typeof event.filesChanged === 'number') {
        setFilesChanged(event.filesChanged);
        if (typeof event.elapsedMs === 'number') setElapsed(event.elapsedMs);
      } else if (event.type === 'stopped') {
        setLines((prev) => [...prev, { line: event.line || 'Stopped by you. Nothing else was run or written.', kind: 'stopped' }]);
        setState('stopped');
        if (typeof event.elapsedMs === 'number') setElapsed(event.elapsedMs);
        if (typeof event.filesChanged === 'number') setFilesChanged(event.filesChanged);
      } else if (event.type === 'finished') {
        if (event.diff) setDiff(event.diff);
        if (event.manifest) setManifest({ turn: event.manifest.turn, snapshotId: event.manifest.snapshotId });
        if (typeof event.filesChanged === 'number') setFilesChanged(event.filesChanged);
        if (typeof event.elapsedMs === 'number') setElapsed(event.elapsedMs);
        if (event.ok) { setState('checkpoint'); go('checkpoint'); }
      }
    });
    return off;
  }, [bridge, go]);

  useEffect(() => {
    if (state !== 'running') { if (timer.current) window.clearInterval(timer.current); return; }
    timer.current = window.setInterval(() => setElapsed(Date.now() - startedAt.current), 200);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [state]);

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  useEffect(() => {
    if (screen !== 'history' && screen !== 'export' && screen !== 'finished') return;
    if (!bridge) return;
    if (bridge.history) void bridge.history(folder).then((result) => { if (result?.ok && Array.isArray(result.turns)) setHistory(result.turns.length ? result.turns : DEMO_HISTORY); }).catch(() => undefined);
    if (screen === 'finished') void bridge.finished(folder, lane).then((result) => { if (result?.ok && Array.isArray(result.files)) setFinishedFiles(result.files); }).catch(() => undefined);
  }, [screen, bridge, folder, lane]);

  const info = lanes[lane] ?? DEMO_LANES[lane];
  const bridgeChecked = Boolean(bridge);
  const refusalText = lane === 'custom' ? (customCommand.trim() ? '' : DEMO_LANES.custom.install) : lane === 'stub' ? '' : !bridgeChecked ? (info?.install ? `Vortex cannot check installed state in this browser preview. The desktop app checks your PATH. To install ${info.name}: ${info.install}` : '') : info?.installed ? '' : (info?.install ? `${info.name} is not installed. Vortex looked for the "${info.command}" command on your PATH. To install it: ${info.install}` : '');
  const refusalPlain = lane === 'custom' ? DEMO_LANES.custom.install : !bridgeChecked ? (info?.install ? `${info?.name ?? laneName(lane)}: installed state is unknown here. The desktop app checks your PATH. To install it: ${info.install}.` : refusalText) : info?.install ? `${info?.name ?? laneName(lane)} is not installed on this computer. To install it: ${info.install}.` : refusalText;
  const liveLabel = lane === 'stub' ? 'built-in, labeled, proof only' : info?.installed ? (info.live ? 'live CLI on this machine' : 'labeled') : 'not installed';

  async function start(noteText = '') {
    setError(''); setRefusal(''); setNoteStatus('');
    if (!projectFolder) { setError('Choose a project folder first.'); return; }
    if (lane === 'custom' && !customCommand.trim()) { setError('Type the command to run for the custom lane.'); return; }
    if (lane !== 'stub' && refusalText) { setRefusal(pro ? refusalText : refusalPlain); return; }
    if (!bridge) {
      setError('The real build runs in the desktop window. This browser preview cannot write files.');
      return;
    }
    setLines([]); setNodes([]); setFilesChanged(0); setElapsed(0); setDiff(null); setManifest(null); setStep('reading the folder');
    startedAt.current = Date.now();
    setState('running');
    if ((screen as string) !== 'progress') go('progress');
    const sendCtx = noteText ? { ...ctx, plan: `${ctx.plan}\n\nSend back note from the person: ${noteText}` } : ctx;
    const result: BuildResult = await bridge.start({ projectDir: projectFolder, lane, customCommand, folderConfirmed: true, ctx: sendCtx, delayMs: 520 });
    if (result?.refused) {
      setRefusal(result.message || 'This lane is not installed.');
      setState('idle');
      if ((screen as string) !== 'build') go('build');
    } else if (result?.stopped) {
      setState('stopped');
    } else if (result?.ok) {
      setState('checkpoint');
      if (result.diff) setDiff(result.diff);
      if (result.manifest) setManifest({ turn: result.manifest.turn, snapshotId: result.manifest.snapshotId });
    } else if (result?.message) {
      setError(result.message);
      setState('idle');
    }
  }

  async function stop() {
    if (bridge) await bridge.stop().catch(() => undefined);
    setLines((prev) => (prev[prev.length - 1]?.line === 'Stopped by you. Nothing else was run or written.' ? prev : [...prev, { line: 'Stopped by you. Nothing else was run or written.', kind: 'stopped' }]));
    setState('stopped');
    if ((screen as string) !== 'stopped') go('stopped');
  }

  async function undo() {
    setNoteStatus('');
    if (bridge && manifest) {
      const result = await bridge.restore(folder, manifest.turn);
      setRestore(result);
      setNoteStatus(result?.ok ? `Undone. ${result.restored} files restored and ${result.verified} fingerprints verified.` : `Undo could not verify every file. ${result?.mismatches?.join(', ') || result?.error || ''}`);
      go('undo');
      return;
    }
    setRestore(DEMO_RESTORE);
    go('undo');
  }

  async function sendBack() {
    setNoteStatus('Sent back. One more pass starts with your note.');
    if (bridge) {
      await start(note.trim());
      return;
    }
    go('checkpoint');
  }

  async function reopen(turn: string) {
    if (!bridge) { setReopenNote(`Reopened ${turn} from its saved copy. Every file matches.`); return; }
    const result = await bridge.restore(folder, turn);
    setRestore(result);
    setReopenNote(result?.ok ? `Reopened ${turn}. ${result.restored} files restored and ${result.verified} fingerprints verified.` : `Could not reopen ${turn}: ${result?.error || result?.mismatches?.join(', ') || 'unknown error'}`);
  }

  const exportNames: Record<ExportTool, { file: string; command: string; tool: string }> = {
    codex: { file: 'AGENTS.md', command: 'codex', tool: 'Codex' },
    claude: { file: 'CLAUDE.md', command: 'claude', tool: 'Claude Code' },
    opencode: { file: 'OPENCODE.md', command: 'opencode', tool: 'OpenCode' },
  };
  const selectedExport = exportNames[exportTool];
  const shownExport = exported ?? { file: selectedExport.file, command: selectedExport.command, tool: selectedExport.tool, content: '' };

  async function runExport(tool: ExportTool) {
    setExportTool(tool);
    const names = exportNames[tool];
    const fallback = { ...names, content: buildExportContent(tool).content };
    if (!bridge) { setExported(fallback); return; }
    const result = await bridge.exportAgent({ projectDir: folder, tool, ctx });
    if (result?.ok) setExported({ file: result.file || fallback.file, command: result.command || tool, tool: result.tool || fallback.tool, content: result.content || fallback.content });
    else setError(result?.error || 'Could not write the export file.');
  }

  const counts = diffCounts(diff);
  const diffLabel = diff
    ? `${counts.files} ${counts.files === 1 ? 'file' : 'files'} changed${counts.lines !== null ? ` · ${counts.lines} lines` : ''}`
    : 'Not measured yet';

  return (
    <div className="s3" data-build-screen={screen}>
      {screen === 'build' && (() => {
        const provider = providerById(lane);
        const providerInfo = lanes[lane];
        const providerReady = Boolean(providerInfo?.installed);
        const disabledReason = !projectFolder ? 'Choose a project folder first.' : !provider ? (lane === 'stub' ? '' : 'Pick a provider first.') : !bridge ? 'Open the Vortex desktop app to build.' : !providerReady ? `Install ${provider.name} first: ${provider.install}` : lane === 'custom' && !customCommand.trim() ? 'Type the command to run for the custom lane.' : '';
        const buildLabel = provider ? `Build with ${provider.name} in ${projectFolder ? folderNameOf(projectFolder) : 'no folder yet'}` : `Start build${projectFolder ? ` in ${folderNameOf(projectFolder)}` : ''}`;
        return (
        <section className="s0-card">
          <h2 className="s0-h2">Build in your folder</h2>
          <p className="s0-hint">Vortex writes the plan and takes a snapshot first. Nothing is written until you press Start build.</p>

          <div className="s5-providers" data-testid="provider-cards" role="group" aria-label="Providers">
            {PROVIDERS.map((item) => {
              const info = lanes[item.id];
              const installed = Boolean(info?.installed);
              const si = !bridge && !checkedProviders[item.id] ? { state: 'unknown' as const, label: 'Unknown. Installed state is not checked in this browser preview, so sign-in cannot be checked.' } : signInState(installed, Boolean(checkedProviders[item.id]));
              const on = lane === item.id;
              return (
                <article key={item.id} className={`s5-provider${on ? ' is-on' : ''}`} data-testid="provider-card" data-provider={item.id} data-installed={installed ? 'true' : 'false'} data-signin-state={si.state}>
                  <div className="s5-provider__head">
                    <strong>{item.name}</strong>
                    {on && <span className="s0-picked">Chosen</span>}
                  </div>
                  <button type="button" className="s5-choice" data-testid="provider-choose" aria-pressed={on} onClick={() => { setLane(item.id); setRefusal(''); setError(''); setState('idle'); setLines([]); }}>{on ? 'Chosen' : `Use ${item.name}`}</button>
                  <dl className="s5-facts">
                    <div><dt>Installed</dt><dd data-testid="provider-installed">{!bridge ? 'Not checked here. The desktop app checks your PATH.' : installed ? `Installed${info?.version ? ` (${info.version})` : ''}` : `Not installed. Install: ${item.install}`}</dd></div>
                    <div><dt>Sign-in</dt><dd data-testid="provider-signin-state">{si.label}</dd></div>
                    <div><dt>Model</dt><dd>{item.model}</dd></div>
                    <div><dt>Cost</dt><dd>{item.cost}</dd></div>
                    <div><dt>Privacy</dt><dd>{item.privacy}</dd></div>
                  </dl>
                  <div className="s5-provider__actions">
                    <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="provider-signin" onClick={() => void signInProvider(item.id)}>Sign in</button>
                    <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="provider-redetect" onClick={() => void redetectProvider(item.id)}>Check again</button>
                  </div>
                  {signInNote[item.id] && <p className="s0-note" role="status" data-testid="provider-signin-note">{signInNote[item.id]}</p>}
                </article>
              );
            })}
          </div>

          <div className="s0-folder s5-folder" data-testid="folder-step">
            <span className="s0-meta">Project folder</span>
            <code id="s2-folder" data-testid="folder-path">{projectFolder || 'No folder chosen yet'}</code>
            <div className="s0-actions">
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="folder-choose" onClick={() => void chooseFolder()}>Choose folder</button>
            </div>
            <div className="s5-folder__new">
              <input className="s0-input" data-testid="new-folder-name" aria-label="New folder name" value={newFolderName} placeholder={`New folder name, e.g. ${folderSlug(idea || 'my project')}`} onChange={(event) => setNewFolderName(event.target.value)} />
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="folder-create" onClick={() => void createFolder()}>Create new folder</button>
            </div>
            {folderInfo && (
              <p className="s0-note" data-testid="folder-status" data-exists={folderInfo.exists ? 'true' : 'false'} data-writable={folderInfo.writable ? 'true' : 'false'} data-dirty={folderInfo.dirty ? 'true' : 'false'}>
                {folderInfo.ok
                  ? `Folder exists. ${folderInfo.writable ? 'Writable.' : 'Not writable by Vortex.'} ${folderInfo.dirty ? `Already has ${folderInfo.fileCount} ${folderInfo.fileCount === 1 ? 'file' : 'files'}.` : 'Empty folder.'}`
                  : folderInfo.error || 'This folder cannot be used.'}
              </p>
            )}
            <p className="s0-meta" data-testid="folder-slug">Suggested folder slug from your project name: <code>{folderSlug(idea || answers.idea || 'my project')}</code>{folderInfo?.ok ? `. Chosen folder name: ${folderInfo.slug}.` : '.'}</p>
            {folderNote && <p className="s0-note" role="status">{folderNote}</p>}
          </div>

          {pro && (
            <div className="s0-pro-panel">
              <label className="s0-select">
                <span className="s0-meta">Lane</span>
                <select value={lane} onChange={(event) => { setLane(event.target.value); setRefusal(''); setError(''); setState('idle'); setLines([]); }}>
                  <option value="opencode">OpenCode (first)</option>
                  <option value="claude">Claude Code</option>
                  <option value="codex">Codex</option>
                  <option value="freebuff">Freebuff</option>
                  <option value="custom">Custom command</option>
                  <option value="stub">Labeled stub lane (proof only)</option>
                </select>
              </label>
              <p className="s0-note">{info?.name ?? laneName(lane)}: {liveLabel}. {lane === 'stub' ? 'No live agent is used. The stub writes real files into this folder and reports real events. It is labeled, not live.' : refusalText || `Vortex will run: ${info?.argsPreview || ''}`}</p>
              {lane === 'custom' && <input className="s0-input" value={customCommand} onChange={(event) => setCustomCommand(event.target.value)} placeholder="e.g. npx opencode run --headless" aria-label="Custom command" />}
            </div>
          )}
          {refusal && <p className="s0-error" role="alert">{refusal}</p>}
          {error && <p className="s0-error" role="alert">{error}</p>}
          <div className="s0-actions">
            <button type="button" id="s3-start" className="s0-btn s0-btn--primary" disabled={Boolean(disabledReason)} onClick={() => void start()}>{buildLabel}</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('plan')}>Back to plan</button>
          </div>
          {disabledReason && <p className="s0-note" data-testid="build-disabled-reason" role="status">To start: {disabledReason}</p>}
        </section>
        );
      })()}

      {(screen === 'progress' || screen === 'stopped') && (
        <section className="s0-card">
          <h2 className="s0-h2">{state === 'stopped' ? 'Stopped' : 'Building your first screen'}</h2>
          <p className="s0-hint">{state === 'stopped' ? 'What was written so far stays in your folder. Undo can go back to the saved copy from before this run.' : 'Writing the files now. You can stop at any time.'}</p>
          <ol className="s0-steps" aria-live="polite">
            {lines.map((item, index) => (
              <li key={`${index}-${item.line}`} className={index === lines.length - 1 && state === 'running' ? 'is-now' : item.kind === 'stopped' ? 'is-stopped' : ''}>{item.line}</li>
            ))}
          </ol>
          <div className="s5-graph" data-testid="build-graph">
            <span className="s0-meta">Real build events</span>
            {nodes.length === 0 ? (
              <p className="s0-note" data-testid="build-graph-empty">No build events yet. Nodes appear here only when the real build reports them.</p>
            ) : (
              <ol>
                {nodes.map((node) => {
                  const passed = node.checks.filter((check) => check.ok);
                  return (
                    <li key={node.line} data-testid="build-graph-node" data-kind={node.kind}>
                      <strong>{node.line}</strong>
                      {node.percent !== null && (
                        <span data-testid="node-percent">{node.percent}% from {passed.length} of {node.checks.length} named checks{node.checks.length ? `: ${node.checks.map((check) => `${check.name} ${check.ok ? 'passed' : 'not yet'}`).join(', ')}` : ''}</span>
                      )}
                      <span data-testid="node-provenance">{node.tokens === null ? 'tokens not reported' : `${node.tokens} tokens`}, {node.costUsd === null ? 'cost not reported' : `$${node.costUsd.toFixed(2)}`}, provenance: {node.provenance}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          {manifest && state === 'checkpoint' && <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('checkpoint')}>Open the checkpoint</button>}
          <div className="s0-actions">
            {state === 'running' && <button type="button" id="s3-stop" className="s0-btn s0-btn--ghost" onClick={() => void stop()}>Stop</button>}
            {state === 'stopped' && <button type="button" className="s0-btn s0-btn--primary" onClick={() => void start()}>Start again</button>}
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('build')}>Back</button>
          </div>
          {pro && <p className="s0-meta">{laneName(lane)} · {fmtTime(elapsed)} · {filesChanged} files changed · {step}</p>}
        </section>
      )}

      {(screen === 'checkpoint' || screen === 'sendback' || screen === 'undo') && (
        <section className="s0-card">
          <h2 className="s0-h2">Look at what changed</h2>
          <p className="s0-hint">Keep it, send one note back for another pass, or undo to the exact files from before.</p>
          <div className="s0-compare">
            <figure className="s0-compare__item">
              <figcaption>Before</figcaption>
              <div className="s0-before">
                <strong>An empty folder.</strong>
                <p>A saved copy with file fingerprints was made before the build, so Undo can restore it exactly.</p>
                {pro && <code>.vortex/snapshots/{manifest?.turn || 'turn-001'}/</code>}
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
              <p className="s0-note">The page, its styles and its behaviour are in your folder now.</p>
            ))}
            {pro && (
              <p className="s0-note">Prompt file: <code>.vortex/VORTEX-PROMPT.md</code> · Design file: <code>.vortex/DESIGN.md</code> · Snapshot: <code>{manifest?.turn || 'turn-001'}</code> {manifest?.snapshotId ? `(${manifest.snapshotId})` : ''}</p>
            )}
          </div>

          {screen === 'checkpoint' && onUseNotes && (
            <PointAnnotate
              shot={appShot}
              loading={appShotLoading}
              unavailableNote="The screenshot of your app appears in the desktop window after the first build. In this browser preview no screenshot can be taken."
              onUseNotes={onUseNotes}
            />
          )}

          {screen === 'sendback' && (
            <div className="s0-panel">
              <label htmlFor="s3-note" className="s0-sub">One line for the next pass</label>
              <input id="s3-note" className="s0-input" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tell Vortex what to change." />
              <p className="s0-note">Your note goes into the next pass in the same folder.</p>
              <div className="s0-actions">
                <button type="button" id="s3-sendback" className="s0-btn s0-btn--primary" onClick={() => void sendBack()}>Send this back</button>
                <button type="button" className="s0-btn s0-btn--text" onClick={() => go('checkpoint')}>Cancel</button>
              </div>
              {noteStatus && <p className="s0-status" role="status">{noteStatus}</p>}
            </div>
          )}

          {screen === 'undo' && restore && (
            <div className="s0-panel" role="status">
              <strong className="s0-sub">{restore.ok ? 'Everything is back to how it was.' : 'Undo finished with a mismatch.'}</strong>
              <p className="s0-note">{restore.restored} files restored · {restore.removed} added files removed · {restore.verified} fingerprints verified · {restore.mismatches.length} mismatches.</p>
              {restore.mismatches.length > 0 && <p className="s0-note">Mismatches: {restore.mismatches.join(', ')}</p>}
              {pro && <p className="s0-note">Snapshot {restore.turn} {restore.snapshotId ? `(${restore.snapshotId})` : ''}.</p>}
              {noteStatus && <p className="s0-note">{noteStatus}</p>}
            </div>
          )}

          {screen !== 'undo' && (
            <div className="s0-actions">
              <button type="button" id="s3-keep" className="s0-btn s0-btn--primary" onClick={() => setNoteStatus(keepNote)}>Keep</button>
              <button type="button" id="s3-sendback-open" className="s0-btn s0-btn--ghost" onClick={() => { setNoteStatus(''); go('sendback'); }}>Send back</button>
              <button type="button" id="s3-undo" className="s0-btn s0-btn--danger" onClick={() => void undo()}>Undo</button>
              <button type="button" className="s0-btn s0-btn--text" onClick={() => go('finished')}>What exists now</button>
              <button type="button" className="s0-btn s0-btn--text" onClick={() => go('history')}>History</button>
            </div>
          )}
          {screen === 'checkpoint' && noteStatus && <p className="s0-status" role="status">{noteStatus}</p>}
          {error && <p className="s0-error" role="alert">{error}</p>}
        </section>
      )}

      {screen === 'history' && (
        <section className="s0-card">
          <h2 className="s0-h2">History</h2>
          <p className="s0-hint">Every pass keeps a saved copy. Reopen one to go back to that exact folder.</p>
          <ol className="s0-rows">
            {history.map((entry, index) => (
              <li key={`${entry.number ?? index}-${entry.snapshotId}`}>
                <span className="s0-rank">{entry.number ?? index + 1}</span>
                <div>
                  <strong>{entry.turn}{pro ? ` · ${laneName(entry.lane)}${entry.labeled ? ' · labeled stub' : ''}` : ''}</strong>
                  <p>{entry.filesChanged} files changed{entry.note ? ` · ${entry.note}` : ''}</p>
                  {pro && <code>{entry.snapshotId}</code>}
                </div>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => void reopen(entry.turn)} disabled={entry.turn === 'export'}>Reopen</button>
              </li>
            ))}
          </ol>
          {reopenNote && <p className="s0-status" role="status">{reopenNote}</p>}
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('export')}>Next: export</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('checkpoint')}>Back to checkpoint</button>
          </div>
        </section>
      )}

      {screen === 'export' && (
        <section className="s0-card">
          <h2 className="s0-h2">Hand it to your coding tool</h2>
          <p className="s0-hint">Pick the tool you use. Vortex writes the file it reads, with your idea, answers, design values and next three steps.</p>
          <div className="s0-choice-row" role="tablist" aria-label="Export target">
            {(['codex', 'claude', 'opencode'] as ExportTool[]).map((tool) => (
              <button key={tool} type="button" role="tab" aria-selected={exportTool === tool} className={`s0-choice${exportTool === tool ? ' is-on' : ''}`} onClick={() => { setExportTool(tool); setExported(null); }}>{laneName(tool)}</button>
            ))}
          </div>
          <div className="s0-export">
            <div>
              <h3 className="s0-sub">{selectedExport.tool} reads {selectedExport.file}</h3>
              <p className="s0-note">{projectFolder || 'No folder chosen yet'}/{selectedExport.file}</p>
              <button type="button" id="s3-export-btn" className="s0-btn s0-btn--primary" onClick={() => void runExport(exportTool)}>Export {selectedExport.file}</button>
              {shownExport && exported && <p className="s0-status" role="status">Wrote {exported.file} for {exported.tool}.</p>}
            </div>
            <div>
              <h3 className="s0-sub">Then run</h3>
              <code className="s0-cmd">cd &quot;{folder}&quot; &amp;&amp; {selectedExport.command}</code>
              <p className="s0-note">In {selectedExport.tool}, say: &quot;Read {selectedExport.file} and do the next three steps.&quot;</p>
            </div>
          </div>
          {shownExport.content && (
            <details className="s0-md" open>
              <summary>Preview {shownExport.file}</summary>
              <pre>{shownExport.content}</pre>
            </details>
          )}
          {error && <p className="s0-error" role="alert">{error}</p>}
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('finished')}>What exists now</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('history')}>Back to history</button>
          </div>
        </section>
      )}

      {screen === 'finished' && (
        <section className="s0-card">
          <h2 className="s0-h2">The idea is now a real folder</h2>
          <p className="s0-hint">Here is what exists, where it is, and the one command to run next.</p>
          <div className="s0-plan-grid">
            <div>
              <h3 className="s0-sub">What exists now</h3>
              <ul className="s0-files">
                {finishedFiles.map((file) => <li key={file}><code>{file}</code></li>)}
              </ul>
            </div>
            <div>
              <h3 className="s0-sub">Where it is</h3>
              <p className="s0-cmd">{projectFolder || 'No folder chosen yet'}</p>
              <h3 className="s0-sub">Run next</h3>
              <code className="s0-cmd">cd &quot;{folder}&quot; &amp;&amp; codex</code>
              <p className="s0-note">Codex reads <code>AGENTS.md</code>. For Claude Code or OpenCode, use Export to write their file.</p>
              {pro && <p className="s0-note">Design: <code>.vortex/DESIGN.md</code> · Prompt: <code>.vortex/VORTEX-PROMPT.md</code> · History: <code>.vortex/history.json</code></p>}
            </div>
          </div>
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('export')}>Export again</button>
            <button type="button" className="s0-btn s0-btn--text" onClick={() => go('history')}>History</button>
          </div>
        </section>
      )}
    </div>
  );
}
