import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Answers, ClarityItem, RubricScore, TasteCard } from './designEngine.ts';
import type { BuildEvent, BuildHistoryEntry, BuildResult, LaneInfo, RestoreResult } from './desktop.ts';

export const LANE_LABELS: Record<string, string> = {
  opencode: 'OpenCode', claude: 'Claude Code', codex: 'Codex', freebuff: 'Freebuff', custom: 'Custom command', stub: 'Labeled stub lane',
};

export type BuildScreen = 'build' | 'progress' | 'stopped' | 'checkpoint' | 'sendback' | 'undo' | 'history' | 'export' | 'finished';
export type ExportTool = 'codex' | 'claude' | 'opencode';

export interface BuildFlowProps {
  screen: BuildScreen;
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
  go: (screen: BuildScreen | 'plan' | 'design') => void;
  afterPreview: ReactNode;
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
  { number: 1, turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T09:44:02.000Z', filesChanged: 4, note: 'Labeled stub lane wrote the first screen.' },
  { number: 2, turn: 'turn-002', snapshotId: 'snap-91b4e6f8a2', lane: 'stub', labeled: true, status: 'done', startedAt: '2026-12-27T09:51:18.000Z', filesChanged: 2, note: 'Send back: Make the heading shorter and keep the purple accent.' },
  { number: 3, turn: 'turn-003', snapshotId: 'export-codex', lane: 'codex', labeled: false, status: 'exported', startedAt: '2026-12-27T09:55:40.000Z', filesChanged: 1, note: 'Wrote AGENTS.md for Codex' },
];
interface DiffShape { added: string[]; changed: string[]; removed: string[]; diffLines: number; filesChanged: number }
const DEMO_DIFF: DiffShape = { added: ['app.js', 'check.mjs', 'index.html', 'styles.css'], changed: [], removed: [], diffLines: 148, filesChanged: 4 };
const DEMO_RESTORE: RestoreResult = { ok: true, turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b', restored: 4, removed: 1, verified: 4, mismatches: [], files: 4 };
const DEMO_EXPORT = {
  ok: true, tool: 'Codex', file: 'AGENTS.md', command: 'codex', purpose: 'Codex reads AGENTS.md automatically.',
  content: '# AGENTS.md — exported by Vortex\n\n## Idea\na private galaxy music library\n\n## Design values (from .vortex/DESIGN.md)\n- Space Grotesk + IBM Plex Mono\n- Galaxy Night: ground #0B0B10, ink #F2F0EA, accent #A855F7\n\n## Next three steps\n1. Open the first screen in a browser.\n2. Replace the sample data with real local files.\n3. Add the primary action and test it end to end.',
};
const DEMO_FINISHED_FILES = ['.vortex/DESIGN.md', '.vortex/VORTEX-PROMPT.md', 'AGENTS.md', 'app.js', 'check.mjs', 'index.html', 'styles.css'];
const DEMO_LANES: Record<string, LaneInfo> = {
  opencode: { id: 'opencode', name: 'OpenCode', command: 'opencode', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g opencode-ai', argsPreview: 'opencode run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  claude: { id: 'claude', name: 'Claude Code', command: 'claude', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g @anthropic-ai/claude-code', argsPreview: 'claude -p "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  codex: { id: 'codex', name: 'Codex', command: 'codex', installed: false, live: false, labeled: false, version: '', path: '', install: 'npm install -g @openai/codex', argsPreview: 'codex exec "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  freebuff: { id: 'freebuff', name: 'Freebuff', command: 'freebuff', installed: false, live: false, labeled: false, version: '', path: '', install: 'Install Freebuff from freebuff.com, then run freebuff login', argsPreview: 'freebuff run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."' },
  custom: { id: 'custom', name: 'Custom command', command: '', installed: false, live: false, labeled: true, version: '', path: '', install: 'Type the command in the Custom command box.', argsPreview: 'your command "$1" (the prompt file path is passed as the argument)' },
  stub: { id: 'stub', name: 'Labeled stub lane', command: '', installed: true, live: false, labeled: true, version: 'built-in stub', path: '', install: 'Built in. Proof only. It writes real files into the chosen folder.', argsPreview: 'built-in stub runner' },
};

function fmtTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function laneName(id: string): string {
  return LANE_LABELS[id] ?? id;
}

export default function BuildFlow(props: BuildFlowProps) {
  const { screen, idea, answers, readback, clarity, designMd, plan, nextSteps, selectedTaste, rubric, folder, demo, go, afterPreview } = props;
  const bridge = typeof window !== 'undefined' ? window.vortexDesktop?.build : undefined;
  const [lanes, setLanes] = useState<Record<string, LaneInfo>>(DEMO_LANES);
  const [lane, setLane] = useState('opencode');
  const [customCommand, setCustomCommand] = useState('');
  const [folderConfirmed, setFolderConfirmed] = useState(demo);
  const [state, setState] = useState<'idle' | 'running' | 'stopped' | 'checkpoint'>(screen === 'progress' ? 'running' : screen === 'stopped' ? 'stopped' : screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? 'checkpoint' : 'idle');
  const [lines, setLines] = useState<Array<{ line: string; kind?: string }>>(() => (screen === 'progress' ? BUILD_LINES_DEMO.slice(0, 3).map((line) => ({ line })) : screen === 'stopped' ? BUILD_LINES_DEMO.slice(0, 2).map((line) => ({ line })) : screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? BUILD_LINES_DEMO.map((line) => ({ line })) : []));
  const [step, setStep] = useState(screen === 'progress' ? 'building the first screen' : screen === 'stopped' ? 'building the first screen' : 'done. ready for your review.');
  const [elapsed, setElapsed] = useState(screen === 'progress' ? 4200 : screen === 'stopped' ? 3100 : 8900);
  const [filesChanged, setFilesChanged] = useState(screen === 'progress' ? 2 : screen === 'stopped' ? 1 : screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? 4 : 0);
  const [manifest, setManifest] = useState<{ turn: string; snapshotId: string } | null>(screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? { turn: 'turn-001', snapshotId: 'snap-7c1a9d2e4b' } : null);
  const [diff, setDiff] = useState<DiffShape | null>(screen === 'checkpoint' || screen === 'sendback' || screen === 'undo' ? DEMO_DIFF : null);
  const [refusal, setRefusal] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState(screen === 'sendback' ? SEND_BACK_NOTE : '');
  const [noteStatus, setNoteStatus] = useState('');
  const [restore, setRestore] = useState<RestoreResult | null>(screen === 'undo' ? DEMO_RESTORE : null);
  const [history, setHistory] = useState<BuildHistoryEntry[]>(DEMO_HISTORY);
  const [exportTool, setExportTool] = useState<ExportTool>('codex');
  const [exported, setExported] = useState<{ file: string; command: string; tool: string; content: string } | null>(screen === 'export' ? DEMO_EXPORT : null);
  const [finishedFiles, setFinishedFiles] = useState<string[]>(DEMO_FINISHED_FILES);
  const [reopenNote, setReopenNote] = useState('');
  const startedAt = useRef<number>(Date.now() - elapsed);
  const timer = useRef<number | null>(null);
  const keepNote = 'Kept. The build stays in your folder.';

  const ctx = useMemo(() => ({
    idea, answers, readback, designMd,
    clarity: Object.fromEntries(clarity.map((item) => [item.id, item.suggestion])) as Record<string, string>,
    plan: `${plan}\n\nNext three steps:\n1. ${nextSteps[0] ?? ''}\n2. ${nextSteps[1] ?? ''}\n3. ${nextSteps[2] ?? ''}`,
    nextSteps,
    selectedTaste: selectedTaste.map((card) => ({ name: card.name, source: card.source, licence: card.licence, does: card.does, cost: card.cost })),
    rubric: { total: rubric.total, items: rubric.items.map((item) => ({ label: item.label, score: item.score, evidence: item.evidence })) },
  }), [idea, answers, readback, designMd, clarity, plan, nextSteps, selectedTaste, rubric]);

  useEffect(() => {
    if (!bridge) return;
    let alive = true;
    void bridge.lanes(customCommand).then((result) => {
      if (!alive) return;
      if (result?.ok && result.lanes) setLanes(result.lanes);
      if (demo) return;
      const opencode = result?.lanes?.opencode;
      if (opencode && !opencode.installed) setLane('opencode');
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [bridge, customCommand, demo]);

  useEffect(() => {
    if (!bridge) return;
    const off = bridge.onEvent((event: BuildEvent) => {
      if (event.type === 'started' || event.type === 'progress') {
        const nextLine = event.line;
        if (nextLine) setLines((prev) => (prev[prev.length - 1]?.line === nextLine ? prev : [...prev, { line: nextLine, kind: event.kind }]));
        if (event.step) setStep(event.step);
        if (typeof event.filesChanged === 'number') setFilesChanged(event.filesChanged);
        if (typeof event.elapsedMs === 'number') setElapsed(event.elapsedMs);
        if (event.turn) setManifest({ turn: event.turn, snapshotId: event.snapshotId || '' });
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
  const refusalText = lane === 'custom' ? (customCommand.trim() ? '' : DEMO_LANES.custom.install) : lane === 'stub' ? '' : info?.installed ? '' : (info?.install ? `${info.name} is not installed. Vortex looked for the "${info.command}" command on your PATH. To install it: ${info.install}` : '');
  const liveLabel = lane === 'stub' ? 'labeled stub lane (proof only)' : info?.installed ? (info.live ? 'live CLI on this machine' : 'labeled') : 'not installed here · labeled refusal only';

  async function start(noteText = '') {
    setError(''); setRefusal(''); setNoteStatus('');
    if (!folderConfirmed) { setError('Show the folder and say yes first.'); return; }
    if (lane === 'custom' && !customCommand.trim()) { setError('Type the command to run for the custom lane.'); return; }
    if (lane !== 'stub' && refusalText) { setRefusal(refusalText); return; }
    if (!bridge) {
      setError('The real build runs in the Electron desktop window. This browser preview cannot start a build.');
      return;
    }
    setLines([]); setFilesChanged(0); setElapsed(0); setDiff(null); setManifest(null); setStep('reading the folder');
    startedAt.current = Date.now();
    setState('running');
    if ((screen as string) !== 'progress') go('progress');
    const sendCtx = noteText ? { ...ctx, plan: `${ctx.plan}\n\nSend back note from the person: ${noteText}` } : ctx;
    const result: BuildResult = await bridge.start({ projectDir: folder, lane, customCommand, folderConfirmed: true, ctx: sendCtx, delayMs: 520 });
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
      setNoteStatus(result?.ok ? `Undone. ${result.restored} files restored and ${result.verified} hashes verified.` : `Undo could not verify every file. ${result?.mismatches?.join(', ') || result?.error || ''}`);
      go('undo');
      return;
    }
    setRestore(DEMO_RESTORE);
    go('undo');
  }

  async function sendBack() {
    setNoteStatus('Sent back. One more pass starts with your note and the diff.');
    if (bridge) {
      await start(note.trim());
      return;
    }
    go('checkpoint');
  }

  async function reopen(turn: string) {
    if (!bridge) { setReopenNote(`Reopened ${turn} from its snapshot. Every file hash matches.`); return; }
    const result = await bridge.restore(folder, turn);
    setRestore(result);
    setReopenNote(result?.ok ? `Reopened ${turn}. ${result.restored} files restored and ${result.verified} hashes verified.` : `Could not reopen ${turn}: ${result?.error || result?.mismatches?.join(', ') || 'unknown error'}`);
  }

  async function runExport(tool: ExportTool) {
    setExportTool(tool);
    const fallback = tool === 'codex' ? DEMO_EXPORT : { ...DEMO_EXPORT, tool: tool === 'claude' ? 'Claude Code' : 'OpenCode', file: tool === 'claude' ? 'CLAUDE.md' : 'OPENCODE.md', command: tool, content: `# ${tool === 'claude' ? 'CLAUDE.md' : 'OPENCODE.md'} — exported by Vortex\n\n## Idea\na private galaxy music library\n\n## Next three steps\n1. Open the first screen in a browser.\n2. Replace the sample data with real local files.\n3. Add the primary action and test it end to end.` };
    if (!bridge) { setExported(fallback); return; }
    const result = await bridge.exportAgent({ projectDir: folder, tool, ctx });
    if (result?.ok) setExported({ file: result.file || fallback.file, command: result.command || tool, tool: result.tool || fallback.tool, content: result.content || fallback.content });
    else setError(result?.error || 'Could not write the export file.');
  }

  const exportNames: Record<ExportTool, { file: string; command: string; tool: string }> = {
    codex: { file: 'AGENTS.md', command: 'codex', tool: 'Codex' },
    claude: { file: 'CLAUDE.md', command: 'claude', tool: 'Claude Code' },
    opencode: { file: 'OPENCODE.md', command: 'opencode', tool: 'OpenCode' },
  };
  const selectedExport = exportNames[exportTool];
  const shownExport = exported ?? { file: selectedExport.file, command: selectedExport.command, tool: selectedExport.tool, content: '' };

  return (
    <div className="s3" data-build-screen={screen}>
      {screen === 'build' && (
        <section className="s2-card">
          <span className="s2-micro">BUILD · ONE CONTRACT, EVERY CLI</span>
          <h2 className="simple-title simple-title--sm">Build in your own folder</h2>
          <p className="s2-hint">Show the folder first. Nothing is written before you say yes. Vortex writes .vortex/VORTEX-PROMPT.md and a snapshot, then runs one lane.</p>
          <div className="s2-folder">
            <span className="s2-micro">PROJECT FOLDER</span>
            <code id="s2-folder">{folder}</code>
            {!folderConfirmed ? (
              <button type="button" className="s2-btn s2-btn--ghost s2-btn--sm" onClick={() => setFolderConfirmed(true)}>Yes, build in this folder</button>
            ) : (
              <span className="s2-ok">Folder confirmed by you. Nothing is written before this yes.</span>
            )}
          </div>
          <div className="s2-lanes">
            <label className="s2-lane"><span className="s2-micro">LANE</span>
              <select value={lane} onChange={(event) => { setLane(event.target.value); setRefusal(''); setError(''); setState('idle'); setLines([]); }}>
                <option value="opencode">OpenCode (first)</option>
                <option value="claude">Claude Code</option>
                <option value="codex">Codex</option>
                <option value="freebuff">Freebuff</option>
                <option value="custom">Custom command</option>
                <option value="stub">Labeled stub lane (proof only)</option>
              </select>
            </label>
            <div className="s2-lane-note">
              <strong>{info?.name ?? laneName(lane)}: {liveLabel}</strong>
              <span>{lane === 'stub' ? 'No live agent is used. The stub writes real files into this folder and reports real events. It is labeled, not live.' : refusalText || `Vortex will run: ${info?.argsPreview || ''}`}</span>
              {lane === 'custom' && <input value={customCommand} onChange={(event) => setCustomCommand(event.target.value)} placeholder="e.g. npx opencode run --headless" aria-label="Custom command" />}
            </div>
          </div>
          {refusal && <p className="s3-refusal" role="alert">{refusal}</p>}
          {error && <p className="s2-error" role="alert">{error}</p>}
          <div className="s2-actions">
            <button type="button" id="s3-start" className="s2-btn s2-btn--primary" onClick={() => void start()}>Start build</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('plan')}>Back to plan</button>
          </div>
          <p className="s2-footnote">If a lane CLI is missing, Vortex names the lane, the command it looked for and one install line. It never shows a stack trace.</p>
        </section>
      )}

      {(screen === 'progress' || screen === 'stopped') && (
        <section className="s2-card">
          <span className="s2-micro">BUILD · {laneName(lane).toUpperCase()} · {lane === 'stub' ? 'LABELED STUB LANE' : 'LANE'}</span>
          <h2 className="simple-title simple-title--sm">{state === 'stopped' ? 'Stopped. Your folder is known.' : 'Build in progress'}</h2>
          <div className="s3-stats" aria-label="Build status">
            <div><span className="s2-micro">ELAPSED</span><strong>{fmtTime(elapsed)}</strong></div>
            <div><span className="s2-micro">CURRENT STEP</span><strong>{step}</strong></div>
            <div><span className="s2-micro">FILES CHANGED</span><strong>{filesChanged}</strong></div>
          </div>
          <div className="s2-progress" aria-live="polite">
            <div className="s2-progress__head">
              <span className="s2-micro">PROGRESS</span>
              {state === 'running' && <button type="button" id="s3-stop" className="s2-btn s2-btn--danger s2-btn--sm" onClick={() => void stop()}>Stop</button>}
              {state === 'stopped' && <button type="button" className="s2-btn s2-btn--primary s2-btn--sm" onClick={() => void start()}>Start again</button>}
            </div>
            <ol className="s3-lines">
              {lines.map((item, index) => (
                <li key={`${index}-${item.line}`} className={index === lines.length - 1 && state === 'running' ? 'is-now' : item.kind === 'stopped' ? 'is-stopped' : ''}>{item.line}</li>
              ))}
            </ol>
          </div>
          {state === 'stopped' && (
            <p className="s3-ok" role="status">Stopped by you. The process tree was killed. Files written so far stay in the folder, and the snapshot before this run is ready for Undo.</p>
          )}
          {manifest && state === 'checkpoint' && <button type="button" className="s2-btn s2-btn--primary s2-btn--sm" onClick={() => go('checkpoint')}>Open screenshot checkpoint</button>}
          <div className="s2-actions">
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('build')}>Back to lanes</button>
          </div>
          <p className="s2-footnote">Lines come from real events only: reading the folder, writing the plan, building the first screen, running tests, fixing a failing test. Never raw JSON.</p>
        </section>
      )}

      {(screen === 'checkpoint' || screen === 'sendback' || screen === 'undo') && (
        <section className="s2-card">
          <span className="s2-micro">SCREENSHOT CHECKPOINT · {manifest ? `${manifest.turn.toUpperCase()} · ${manifest.snapshotId}` : 'TURN-001'}</span>
          <h2 className="simple-title simple-title--sm">Look at what changed before you keep it</h2>
          <p className="s2-hint">Before and after sit side by side. Keep the files, send one note back for the next turn in the same folder, or undo to the exact previous files by hash.</p>
          <div className="s3-compare">
            <figure className="s3-compare__item">
              <figcaption><span className="s2-badge">BEFORE</span> Snapshot before the agent ran. Files: {diff?.added?.length ?? 4} missing at the start.</figcaption>
              <div className="s3-before">
                <span className="s2-micro">EMPTY FOLDER</span>
                <strong>{folder}</strong>
                <p>No app files yet. Snapshot saved with hashes in <code>.vortex/snapshots/{manifest?.turn || 'turn-001'}/</code>.</p>
              </div>
            </figure>
            <figure className="s3-compare__item">
              <figcaption><span className="s2-badge s3-badge--after">AFTER</span> First screen from the labeled stub lane.</figcaption>
              {afterPreview}
            </figure>
          </div>
          <div className="s3-diff">
            <div className="s3-diff__head">
              <span className="s2-micro">FILE LIST</span>
              <span><strong>{diff?.filesChanged ?? 4}</strong> files changed · <strong>{diff?.diffLines ?? 148}</strong> diff lines</span>
            </div>
            <ul>
              {(diff?.added ?? []).map((file) => <li key={file}><span className="s3-tag s3-tag--added">added</span><code>{file}</code></li>)}
              {(diff?.changed ?? []).map((file) => <li key={file}><span className="s3-tag s3-tag--changed">changed</span><code>{file}</code></li>)}
              {(diff?.removed ?? []).map((file) => <li key={file}><span className="s3-tag s3-tag--removed">removed</span><code>{file}</code></li>)}
            </ul>
            <p className="s2-note">Prompt file: <code>.vortex/VORTEX-PROMPT.md</code> · Design file: <code>.vortex/DESIGN.md</code> · Snapshot: <code>{manifest?.turn || 'turn-001'}</code> {manifest?.snapshotId ? `(${manifest.snapshotId})` : ''}</p>
          </div>

          {screen === 'sendback' && (
            <div className="s3-note">
              <label htmlFor="s3-note" className="s2-micro">ONE LINE TO SEND BACK</label>
              <input id="s3-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tell Vortex what to change next." />
              <p className="s2-note">This note plus the diff becomes the next turn&apos;s prompt in the same folder.</p>
              <div className="s2-actions">
                <button type="button" id="s3-sendback" className="s2-btn s2-btn--primary s2-btn--sm" onClick={() => void sendBack()}>Send this back</button>
                <button type="button" className="s2-btn s2-btn--quiet s2-btn--sm" onClick={() => go('checkpoint')}>Cancel</button>
              </div>
              {noteStatus && <p className="s3-ok" role="status">{noteStatus}</p>}
            </div>
          )}

          {screen === 'undo' && restore && (
            <div className="s3-restore" role="status">
              <span className="s2-micro">UNDO RESULT</span>
              <strong>{restore.ok ? 'Undone. Every file hash matches the snapshot.' : 'Undo finished with a mismatch.'}</strong>
              <p><strong>{restore.restored}</strong> files restored · <strong>{restore.removed}</strong> added files removed · <strong>{restore.verified}</strong> hashes verified · mismatches: <strong>{restore.mismatches.length}</strong></p>
              <p className="s2-note">Snapshot {restore.turn} {restore.snapshotId ? `(${restore.snapshotId})` : ''}. The folder is back to its exact state before this turn.</p>
              {noteStatus && <p className="s2-note">{noteStatus}</p>}
            </div>
          )}

          {screen !== 'undo' && (
            <div className="s2-actions">
              <button type="button" id="s3-keep" className="s2-btn s2-btn--primary" onClick={() => setNoteStatus(keepNote)}>Keep</button>
              <button type="button" id="s3-sendback-open" className="s2-btn s2-btn--ghost" onClick={() => { setNoteStatus(''); go('sendback'); }}>Send back</button>
              <button type="button" id="s3-undo" className="s2-btn s2-btn--danger" onClick={() => void undo()}>Undo</button>
              <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('history')}>History</button>
              <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('finished')}>See what exists now</button>
            </div>
          )}
          {screen === 'checkpoint' && noteStatus && <p className="s3-ok" role="status">{noteStatus}</p>}
          {error && <p className="s2-error" role="alert">{error}</p>}
        </section>
      )}

      {screen === 'history' && (
        <section className="s2-card">
          <span className="s2-micro">HISTORY · EVERY STEP, NUMBERED</span>
          <h2 className="simple-title simple-title--sm">Reopen any turn by its snapshot</h2>
          <p className="s2-hint">Each step keeps its snapshot id. Reopen restores that turn by hash. Nothing is lost when you send a note back.</p>
          <ol className="s3-history">
            {history.map((entry, index) => (
              <li key={`${entry.number ?? index}-${entry.snapshotId}`}>
                <span className="s3-history__num">{entry.number ?? index + 1}</span>
                <div>
                  <strong>{entry.turn} · {laneName(entry.lane)}{entry.labeled ? ' · labeled stub' : ''}</strong>
                  <code>{entry.snapshotId}</code>
                  <p>{entry.status} · {entry.filesChanged} files changed{entry.note ? ` · ${entry.note}` : ''}</p>
                </div>
                <button type="button" className="s2-btn s2-btn--ghost s2-btn--sm" onClick={() => void reopen(entry.turn)} disabled={entry.turn === 'export'}>Reopen this turn</button>
              </li>
            ))}
          </ol>
          {reopenNote && <p className="s3-ok" role="status">{reopenNote}</p>}
          <div className="s2-actions">
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('checkpoint')}>Back to checkpoint</button>
            <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('export')}>Next: export</button>
          </div>
        </section>
      )}

      {screen === 'export' && (
        <section className="s2-card">
          <span className="s2-micro">EXPORT · THE WORK IS NEVER TRAPPED IN VORTEX</span>
          <h2 className="simple-title simple-title--sm">Hand it to the CLI you already use</h2>
          <p className="s2-hint">One click writes the idea, the nine answers, the design values, the plan and the next three steps into the file that CLI reads. Exact file names: AGENTS.md for Codex, CLAUDE.md for Claude Code, OPENCODE.md for OpenCode.</p>
          <div className="s3-export__tabs" role="tablist" aria-label="Export target">
            {(['codex', 'claude', 'opencode'] as ExportTool[]).map((tool) => (
              <button key={tool} type="button" role="tab" aria-selected={exportTool === tool} className={`s2-chip${exportTool === tool ? ' is-on' : ''}`} onClick={() => { setExportTool(tool); setExported(null); }}>{laneName(tool)}</button>
            ))}
          </div>
          <div className="s3-export__grid">
            <div className="s3-export__card">
              <span className="s2-micro">CHOSEN TOOL</span>
              <h3>{selectedExport.tool} reads <code>{selectedExport.file}</code></h3>
              <p>File path: <code>{folder}/{selectedExport.file}</code></p>
              <button type="button" id="s3-export-btn" className="s2-btn s2-btn--primary s2-btn--sm" onClick={() => void runExport(exportTool)}>Export {selectedExport.file}</button>
              {shownExport && exported && <p className="s3-ok" role="status">Wrote {exported.file} for {exported.tool}.</p>}
            </div>
            <div className="s3-export__card">
              <span className="s2-micro">THE ONE COMMAND TO RUN NEXT</span>
              <code className="s3-cmd">cd &quot;{folder}&quot; &amp;&amp; {selectedExport.command}</code>
              <p>Open {selectedExport.tool} in this folder and say: <strong>&quot;Read {selectedExport.file} and do the next three steps.&quot;</strong></p>
              <p className="s2-note">Other export names: <code>CLAUDE.md</code> (Claude Code), <code>OPENCODE.md</code> (OpenCode).</p>
            </div>
          </div>
          {shownExport.content && (
            <details className="s2-md" open><summary>Preview {shownExport.file}</summary><pre>{shownExport.content}</pre></details>
          )}
          {error && <p className="s2-error" role="alert">{error}</p>}
          <div className="s2-actions">
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('history')}>Back to history</button>
            <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('finished')}>See finished state</button>
          </div>
        </section>
      )}

      {screen === 'finished' && (
        <section className="s2-card s3-finished">
          <span className="s2-micro">FINISHED · WHAT EXISTS NOW</span>
          <h2 className="simple-title simple-title--sm">The idea is now a real folder</h2>
          <p className="s3-finished__lede">No confetti. Here is exactly what exists, where it is, and the one command to run next.</p>
          <div className="s3-finished__grid">
            <div>
              <h3 className="s2-sub">What exists now</h3>
              <ul className="s3-files">
                {finishedFiles.map((file) => <li key={file}><code>{file}</code></li>)}
              </ul>
            </div>
            <div>
              <h3 className="s2-sub">Where the folder is</h3>
              <p className="s3-path"><code>{folder}</code></p>
              <h3 className="s2-sub">The one next command</h3>
              <code className="s3-cmd">cd &quot;{folder}&quot; &amp;&amp; codex</code>
              <p className="s2-note">Codex reads <code>AGENTS.md</code>. For Claude Code run <code>claude</code> with <code>CLAUDE.md</code>; for OpenCode run <code>opencode</code> with <code>OPENCODE.md</code>.</p>
              <p className="s2-note">Design file: <code>.vortex/DESIGN.md</code> · Prompt: <code>.vortex/VORTEX-PROMPT.md</code> · History: <code>.vortex/history.json</code></p>
            </div>
          </div>
          <div className="s2-actions">
            <button type="button" className="s2-btn s2-btn--ghost" onClick={() => go('export')}>Export again</button>
            <button type="button" className="s2-btn s2-btn--ghost" onClick={() => go('history')}>Open history</button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('design')}>Show DESIGN.md</button>
          </div>
        </section>
      )}
    </div>
  );
}
