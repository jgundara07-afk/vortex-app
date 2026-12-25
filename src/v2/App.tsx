import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Check, Copy, Download, Play, RotateCcw } from 'lucide-react';
import { copyText, downloadText } from '../engine/download.ts';
import { emptySession, TOOL_IDS, TOOL_LABELS, type Session, type ToolId } from '../v3/schema.ts';
import { recommendStack, stackById, STACKS } from '../v3/stacks.ts';
import { cliCommand, compileV2, dialLabel, dialLine } from './compileV2.ts';
import type { SourceKind, V2Question } from './contracts.ts';
import { applyEditThroughAdapter } from './editAdapter.ts';
import { EXAMPLES, inferLocal, inferWithFreeLane, questionsFor, sessionFromInfer } from './infer.ts';
import { fixSessionForRule, lintPrompt } from './lint.ts';
import { CATEGORIES, CATEGORY_LABELS, categoryCounts, type Category } from './library.ts';
import { defaultLibraryOrder, rankLibrary } from './rank.ts';
import { cardById, extraCards, registerExtraCards, resolveCardTokens, type DesignCard } from './refcards.ts';
import { applyScope, scopeFromFunctions } from './scope.ts';
import { loadV2, saveV2 } from './storage.ts';
import { advanceRun, doneCount, percentDone, runAgents, runStill, type RunState, type RunStill } from './run.ts';
import { startRunThroughAdapter } from './runAdapter.ts';
import { diffLines, type ChangeEntry, type DiffLine } from './streamEdit.ts';
import './v2.css';

const TOOL_ORDER: ToolId[] = ['opencode', 'claude', 'codex', 'freebuff', 'chat'];

interface PendingEdit extends ChangeEntry {
  afterSession: Session;
}

function freshSession(): Session {
  const base = emptySession();
  return { ...base, look: { reference: 'raycast', accentFrom: null }, build: { ...base.build, tool: 'opencode' } };
}

/** Dark swirl that is also a violette flower: five curved petals around a purple centre. */
function SwirlMark() {
  return (
    <svg className="v2-mark" viewBox="0 0 32 32" width="30" height="30" role="img" aria-label="Vortex mark">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        {[0, 72, 144, 216, 288].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle} 16 16)`}
            d="M16 16 C 12.6 12.4, 12.8 6.6, 17.4 4.2 C 21.4 7.4, 20.2 13, 16 16 Z"
          />
        ))}
      </g>
      <circle cx="16" cy="16" r="2.6" fill="#A855F7" />
      <circle cx="16" cy="16" r="1.1" fill="#0B0B10" />
    </svg>
  );
}

function PaletteDots({ card }: { card: DesignCard }) {
  const dots = [card.palette.ground, card.palette.surface, card.palette.ink, card.palette.accent];
  return (
    <span className="v2-card__swatches" aria-hidden="true">
      {dots.map((hex, index) => (
        <span key={`${hex}-${index}`} style={{ background: hex }} />
      ))}
    </span>
  );
}

function LibraryCard({
  card,
  isBase,
  isAccent,
  ready,
  score,
  featured,
  onPick,
  onAccent,
}: {
  card: DesignCard;
  isBase: boolean;
  isAccent: boolean;
  ready: boolean;
  score: number;
  featured: boolean;
  onPick: () => void;
  onAccent: () => void;
}) {
  return (
    <article className={`v2-card v2-lib${featured ? ' is-top' : ''}${isBase ? ' is-base' : ''}${isAccent ? ' is-accent' : ''}`}>
      <button
        type="button"
        className="v2-card__pick"
        role="radio"
        aria-checked={isBase}
        aria-label={`${card.name}, ${card.category}. ${card.why}`}
        onClick={onPick}
      >
        <span className="v2-card__media">
          <img
            src={card.image}
            alt={`${card.name} public page screenshot`}
            width={1280}
            height={800}
            loading={featured ? 'eager' : 'lazy'}
            decoding="async"
          />
          <span className="v2-card__cat">{card.source === 'github' ? 'github live' : card.category}</span>
          {featured && ready && <span className="v2-card__score">MATCH {score.toFixed(1)}</span>}
          {isBase && <span className="v2-card__badge">Base</span>}
          {isAccent && <span className="v2-card__badge v2-card__badge--accent">Accent</span>}
        </span>
        <span className="v2-card__name">{card.name}</span>
        <span className="v2-card__line">{card.why}</span>
      </button>
      <div className="v2-card__foot">
        <PaletteDots card={card} />
        {isBase ? (
          <span className="v2-card__tag">Base</span>
        ) : (
          <button type="button" className="v2-card__mix" onClick={onAccent}>
            {isAccent ? 'Accent, clear' : 'Use accent'}
          </button>
        )}
      </div>
    </article>
  );
}

function StillSvg({ still }: { still: RunStill }) {
  const phone = still.kind === 'mobile';
  const W = phone ? 375 : 1440;
  const H = phone ? 812 : 900;
  const pad = phone ? 20 : 56;
  const rowStart = phone ? 290 : 386;
  const rowH = phone ? 64 : 74;
  const sans = 'Archivo, system-ui, sans-serif';
  const mono = 'IBM Plex Mono, monospace';
  const title = still.title.length > (phone ? 20 : 34) ? `${still.title.slice(0, phone ? 19 : 33)}…` : still.title;
  const subtitle = still.subtitle.length > (phone ? 38 : 84) ? `${still.subtitle.slice(0, phone ? 37 : 83)}…` : still.subtitle;
  return (
    <svg
      className={`v5-still-svg${phone ? ' is-phone' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${still.kind} checkpoint still for ${still.title}, drawn from the compiled prompt tokens`}
    >
      <rect width={W} height={H} fill={still.ground} />
      <rect x={0} y={0} width={W} height={phone ? 64 : 72} fill={still.surface} />
      <text x={pad} y={phone ? 40 : 44} fill={still.ink} fontFamily={sans} fontSize={phone ? 13 : 15} fontWeight={700} letterSpacing="0.12em">
        {still.brand.slice(0, phone ? 22 : 44)}
      </text>
      <rect x={W - pad - (phone ? 68 : 88)} y={phone ? 18 : 21} width={phone ? 68 : 88} height={phone ? 28 : 30} rx={still.radius} fill={still.accent} />
      <text x={W - pad - (phone ? 34 : 44)} y={phone ? 37 : 41} fill={still.ground} textAnchor="middle" fontFamily={sans} fontSize={phone ? 11 : 12} fontWeight={600}>
        Start
      </text>
      <text x={pad} y={phone ? 138 : 214} fill={still.ink} fontFamily={sans} fontSize={phone ? 34 : 64} fontWeight={700} letterSpacing="-0.02em">
        {title}
      </text>
      <text x={pad} y={phone ? 176 : 258} fill={still.soft} fontFamily={sans} fontSize={phone ? 15 : 22}>
        {subtitle}
      </text>
      <rect x={pad} y={phone ? 204 : 288} width={phone ? 196 : 236} height={phone ? 46 : 54} rx={still.radius} fill={still.accent} />
      <text x={pad + (phone ? 98 : 118)} y={phone ? 233 : 321} fill={still.ground} textAnchor="middle" fontFamily={sans} fontSize={phone ? 14 : 16} fontWeight={600}>
        {still.cta.slice(0, 24)}
      </text>
      {still.items.map((item, index) => {
        const y = rowStart + index * rowH;
        const cy = y + (rowH - 12) / 2;
        const label = item.length > (phone ? 25 : 46) ? `${item.slice(0, phone ? 24 : 45)}…` : item;
        return (
          <g key={`${item}-${index}`}>
            <rect x={pad} y={y} width={W - pad * 2} height={rowH - 12} rx={still.radius} fill={still.surface} stroke={still.line} />
            <circle cx={pad + 22} cy={cy} r={5} fill={still.accent} />
            <text x={pad + 40} y={cy + 5} fill={still.ink} fontFamily={sans} fontSize={phone ? 14 : 18}>
              {label}
            </text>
            <text x={W - pad - 18} y={cy + 4} fill={still.soft} textAnchor="end" fontFamily={mono} fontSize={phone ? 10 : 12}>
              READY
            </text>
          </g>
        );
      })}
      {still.note && (
        <g>
          <rect x={pad} y={H - (phone ? 102 : 94)} width={W - pad * 2} height={phone ? 44 : 46} rx={still.radius} fill={still.surface} stroke={still.accent} />
          <text x={pad + 12} y={H - (phone ? 75 : 66)} fill={still.ink} fontFamily={sans} fontSize={phone ? 12 : 15}>
            {`Note: ${still.note.slice(0, phone ? 38 : 96)}${still.note.length > (phone ? 38 : 96) ? '…' : ''}`}
          </text>
        </g>
      )}
      <text x={pad} y={H - 16} fill={still.soft} fontFamily={mono} fontSize={phone ? 10 : 12} letterSpacing="0.04em">
        {`TOKENS: ${still.cardName}, ROUND ${still.round}`}
      </text>
    </svg>
  );
}

const MAP_POS: Record<Exclude<keyof RunState['agents'], 'lead'>, [number, number]> = {
  plan: [64, 58],
  design: [316, 58],
  build: [318, 244],
  qa: [62, 244],
};

function AgentMap({ run }: { run: RunState }) {
  const all = runAgents(run);
  const lead = all.find((agent) => agent.id === 'lead') ?? all[0];
  const agents = all.filter((agent) => agent.id !== 'lead');
  const leadX = 190;
  const leadY = 152;
  return (
    <svg className="v5-map" viewBox="0 0 380 320" role="img" aria-label="Orchestrator and subagent states">
      {agents.map((agent) => {
        const [x, y] = MAP_POS[agent.id as keyof typeof MAP_POS];
        const d = `M ${leadX} ${leadY} L ${x} ${y}`;
        return (
          <g key={`edge-${agent.id}`}>
            <path d={d} className={`v5-edge is-${agent.state}`} />
            {agent.state === 'working' && (
              <>
                <path d={d} className="v5-edge-flow" />
                <circle r="3.4" className="v5-packet">
                  <animateMotion dur="1.1s" repeatCount="indefinite" path={d} />
                </circle>
              </>
            )}
          </g>
        );
      })}
      {agents.map((agent) => {
        const [x, y] = MAP_POS[agent.id as keyof typeof MAP_POS];
        return (
          <g key={`node-${agent.id}`} className={`v5-node is-${agent.state}`} transform={`translate(${x} ${y})`}>
            {agent.state === 'working' && <circle r="30" className="v5-pulse" />}
            <circle r="23" className="v5-node__disc" />
            <text y="4" textAnchor="middle" className="v5-node__glyph" aria-hidden="true">
              {agent.name.slice(0, 1)}
            </text>
            <text y="42" textAnchor="middle" className="v5-node__name">
              {agent.name}
            </text>
            <text y="56" textAnchor="middle" className="v5-node__state">
              {agent.state.toUpperCase()}
            </text>
          </g>
        );
      })}
      <g className={`v5-lead is-${lead.state}`} transform={`translate(${leadX} ${leadY})`}>
        {lead.state === 'working' && <circle r="42" className="v5-pulse" />}
        <circle r="34" className="v5-lead__disc" />
        <g transform="translate(-16 -16)" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" className="v5-lead__swirl">
          {[0, 72, 144, 216, 288].map((angle) => (
            <path key={angle} transform={`rotate(${angle} 16 16)`} d="M16 16 C 12.6 12.4, 12.8 6.6, 17.4 4.2 C 21.4 7.4, 20.2 13, 16 16 Z" />
          ))}
        </g>
        <circle r="2.6" fill="#A855F7" />
        <text y="52" textAnchor="middle" className="v5-node__name">
          Lead
        </text>
        <text y="66" textAnchor="middle" className="v5-node__state">
          {lead.state.toUpperCase()}
        </text>
      </g>
    </svg>
  );
}

function RunPanel({
  run,
  session,
  note,
  error,
  onNote,
  onAccept,
  onSendBack,
  onRestart,
  panelRef,
}: {
  run: RunState;
  session: Session;
  note: string;
  error: string;
  onNote: (value: string) => void;
  onAccept: () => void;
  onSendBack: () => void;
  onRestart: () => void;
  panelRef: RefObject<HTMLElement | null>;
}) {
  const pct = percentDone(run.done);
  const done = doneCount(run);
  const still = runStill(run, session);
  const waiting = run.changes.filter((change) => change.status === 'waiting').length;
  const sourceLabel = run.source === 'model' ? `Free lane narration by ${run.model ?? 'model'}, scripted steps` : 'Local demo run, scripted from your prompt, no model configured';
  return (
    <section className="v4-panel v5-run" aria-labelledby="v5-run-label" data-testid="run-panel" ref={panelRef as RefObject<HTMLElement>}>
      <div className="v5-runhead">
        <div className="v5-runhead__left">
          <span className="v2-label" id="v5-run-label">RUN, FINAL SCREEN</span>
          <p className="v5-source" data-testid="run-source">{sourceLabel}</p>
        </div>
        <div className="v5-score">
          <span className="v5-percent" data-testid="run-percent">{pct}%</span>
          <span className="v5-fraction" data-testid="run-fraction">{done} / {run.done.length} done items</span>
        </div>
      </div>
      <div className="v5-runbar">
        <details className="v5-definition" data-testid="done-definition">
          <summary>Definition of done, {done} of {run.done.length}</summary>
          <ul className="v5-donelist">
            {run.done.map((item, index) => (
              <li key={item.id} className={item.done ? 'is-done' : ''} data-done={item.done ? 'true' : 'false'}>
                <span className="v5-donestate">{item.done ? 'DONE' : 'OPEN'}</span>
                <span className="v5-donebody"><strong>{index + 1}. {item.label}</strong><em>{item.detail}</em></span>
              </li>
            ))}
          </ul>
        </details>
        <button type="button" id="v5-run-again" className={`v2-btn v2-btn--sm${run.status === 'done' ? ' v2-btn--primary' : ' v2-btn--ghost'}`} onClick={onRestart}>
          <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" /> Run again
        </button>
      </div>
      <div className="v5-rungrid">
        <div className="v5-stage">
          <AgentMap run={run} />
          <div className="v5-narr" data-testid="run-narration" aria-live="polite">
            <div className="v5-narr__row"><span className="v5-narr__key">Happened</span><p>{run.current.happened}</p></div>
            <div className="v5-narr__row"><span className="v5-narr__key">Next</span><p>{run.current.next}</p></div>
            <div className="v5-narr__row v5-narr__row--ask"><span className="v5-narr__key">Needs from you</span><p>{run.current.ask}</p></div>
          </div>
          {run.narration.length > 1 && (
            <ol className="v5-narrlog" aria-label="Step narration">
              {run.narration.slice(0, -1).slice(-4).map((item) => (
                <li key={item.step}><span>{String(item.step).padStart(2, '0')}</span><p>{item.line}</p></li>
              ))}
            </ol>
          )}
          {still && (
            <figure className="v5-still" data-testid="run-still">
              <StillSvg still={still} />
              <figcaption>
                Checkpoint still, {still.kind === 'mobile' ? '375 x 812' : '1440 x 900'}, round {still.round}. Drawn from the compiled prompt tokens. Local demo still, not a screenshot of a built app.
              </figcaption>
            </figure>
          )}
          {run.checkpoint && run.status === 'waiting' && (
            <div className="v5-approve" data-testid="run-approval" role="group" aria-label="Checkpoint approval">
              <div className="v5-approve__head">
                <span className="v5-approve__tag">WAITING ON YOU</span>
                <span>{still?.kind === 'mobile' ? '375' : '1440'} checkpoint, round {run.checkpoint.round}</span>
              </div>
              <p className="v5-approve__line">The run is paused. Accept the still to go on, or send it back with one line.</p>
              <div className="v5-approve__actions">
                <button type="button" id="v5-accept-still" className="v2-btn v2-btn--primary v2-btn--sm" onClick={onAccept}>
                  Accept still
                </button>
                <label className="v2-sr" htmlFor="v5-note">One-line note to send the still back</label>
                <input
                  id="v5-note"
                  className="v5-noteinput"
                  type="text"
                  maxLength={180}
                  placeholder="One line: what should change?"
                  value={note}
                  onChange={(event) => onNote(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      onSendBack();
                    }
                  }}
                />
                <button type="button" id="v5-send-back" className="v2-btn v2-btn--ghost v2-btn--sm" onClick={onSendBack}>
                  Send back
                </button>
              </div>
              {error && <p className="v4-error" role="alert">{error}</p>}
            </div>
          )}
          {run.status === 'done' && (
            <div className="v5-done" data-testid="run-done">
              <strong>Run done. {run.done.length} of {run.done.length} done items complete.</strong>
              <p>Copy prompt.md into your coding CLI, or start another run.</p>
            </div>
          )}
        </div>
        <aside className="v5-changes" aria-labelledby="v5-changes-side-label">
          <div className="v2-labelrow">
            <span className="v2-label" id="v5-changes-side-label">CHANGES, LIVE STREAM</span>
            <span className="v2-meta">{run.changes.length} items, {waiting} waiting</span>
          </div>
          {run.changes.length === 0 ? (
            <p className="v4-empty">No changes yet. The first file appears when Plan finishes.</p>
          ) : (
            <ol className="v5-changelist" aria-label="Changes stream">
              {[...run.changes].reverse().map((change) => (
                <li key={change.id} className={`v5-change is-${change.status}${change.kind === 'checkpoint' ? ' is-checkpoint' : ''}`} data-testid="run-change" data-status={change.status}>
                  <div className="v5-change__head">
                    <code className="v5-change__file">{change.file}</code>
                    <span className="v5-change__status">{change.status === 'accepted' ? 'ACCEPTED' : 'WAITING'}</span>
                  </div>
                  <div className="v5-change__meta"><span>{change.summary}</span><span>{change.time}, {change.agent}</span></div>
                  <p className="v5-change__detail">{change.detail}</p>
                  {change.snippet.length > 0 && (
                    <pre className="v5-change__diff">
                      {change.snippet.map((line, index) => (
                        <span key={`${change.id}-${index}`} className={line.startsWith('+') ? 'is-add' : line.startsWith('-') ? 'is-del' : ''}>{line}</span>
                      ))}
                    </pre>
                  )}
                  {change.still && (
                    <div className="v5-change__still">
                      <StillSvg still={change.still} />
                      <span className="v5-change__stillcap">
                        {change.still.kind === 'mobile' ? '375 x 812' : '1440 x 900'} still, {change.status === 'waiting' ? 'waiting for you' : 'accepted'}
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </section>
  );
}

function AutoText({
  id,
  label,
  value,
  maxLength,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <label className="v2-assume__item" htmlFor={id}>
      <span>{label}</span>
      <textarea
        id={id}
        ref={ref}
        rows={1}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function editExample(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const first = clean.split(/\s+/)[0].replace(/[^A-Za-z0-9&'’-]/g, '');
  if (!first) return '';
  const alt = `${first} Studio`;
  return alt.toLowerCase() === clean.toLowerCase() ? `rename to ${clean} Collective` : `rename to ${alt}`;
}

function DiffView({ diff }: { diff: DiffLine[] }) {
  return (
    <div className="v4-difflist" aria-label="Line-level prompt changes">
      {diff.map((line, index) => (
        <div key={`${line.type}-${index}-${line.text.slice(0, 16)}`} className={`v4-diffline is-${line.type}`}>
          <span className="v4-diffline__sign" aria-hidden="true">
            {line.type === 'add' ? '+' : '-'}
          </span>
          <span className="v4-diffline__no" aria-hidden="true">
            {line.type === 'add' ? line.newNo : line.oldNo}
          </span>
          <code>{line.text || ' '}</code>
        </div>
      ))}
    </div>
  );
}

export default function V2App() {
  const [initial] = useState(() => loadV2());
  const [raw, setRaw] = useState(initial?.raw ?? '');
  const [session, setSession] = useState<Session>(() => initial?.session ?? freshSession());
  const [dial, setDial] = useState(initial?.dial ?? 4);
  const [ready, setReady] = useState(initial?.ready ?? false);
  const [scopeText, setScopeText] = useState(initial?.scopeText ?? '');
  const [source, setSource] = useState<{ kind: SourceKind; model?: string }>(initial?.source ?? { kind: 'local' });
  const [category, setCategory] = useState<'all' | Category>('all');
  const [showAll, setShowAll] = useState(false);
  const [extras, setExtras] = useState<DesignCard[]>(() => extraCards());
  const [liveState, setLiveState] = useState<'idle' | 'loading' | 'empty' | 'done'>('idle');
  const [liveNote, setLiveNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'prompt' | 'cli' | ''>('');
  const [notice, setNotice] = useState('');
  const [changes, setChanges] = useState<ChangeEntry[]>([]);
  const [pending, setPending] = useState<PendingEdit | null>(null);
  const [editInput, setEditInput] = useState('');
  const [editError, setEditError] = useState('');
  const [editing, setEditing] = useState(false);
  const [lintFixes, setLintFixes] = useState<Record<string, string[]>>({});
  const [run, setRun] = useState<RunState | null>(null);
  const [runNote, setRunNote] = useState('');
  const [runError, setRunError] = useState('');
  const [startingRun, setStartingRun] = useState(false);
  const runRef = useRef<HTMLElement | null>(null);
  const copyTimer = useRef<number | null>(null);

  const questions: V2Question[] = useMemo(() => (ready ? questionsFor(session.brief) : []), [ready, session.brief]);

  useEffect(() => {
    saveV2({ raw, session, dial, ready, scopeText, source, questions });
  }, [raw, session, dial, ready, scopeText, source, questions]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const compiled = useMemo(() => (ready && questions.length === 0 ? compileV2(session, dial) : null), [session, dial, ready, questions.length]);
  const card = cardById(session.look.reference);
  const accent = session.look.accentFrom && session.look.accentFrom !== card.id ? cardById(session.look.accentFrom) : null;
  const stack = stackById(session.stackId);
  const recommended = recommendStack(session.functions, session.raw);
  const ranked = useMemo(() => (ready ? rankLibrary(raw, session.functions) : defaultLibraryOrder()), [ready, raw, session.functions]);
  const counts = useMemo(() => categoryCounts(), []);
  const shown = (category === 'all' ? ranked : ranked.filter((entry) => entry.card.category === category)).map((entry) => ({
    ...entry,
    card: cardById(entry.card.id),
  }));
  const visibleCards = showAll ? shown : shown.slice(0, 6);
  const liveShown = category === 'all' ? extras : extras.filter((entry) => entry.category === category);
  const topScore = ready ? (ranked[0]?.score ?? 0) : 0;
  const lint = useMemo(() => {
    if (!compiled) return null;
    return lintPrompt(compiled.prompt, { cardName: card.name, stackName: stack.name });
  }, [compiled, card.name, stack.name]);
  const cli = ready ? cliCommand(raw, session.build.tool) : '';
  const targetName = TOOL_LABELS[session.build.tool] ?? session.build.tool;
  const held = ready && questions.length > 0;
  const lockReason = held
    ? 'Answer the open questions first.'
    : !compiled
      ? 'Read an idea first.'
      : pending
      ? 'Accept or revert the pending change first.'
      : lint && !lint.pass
        ? `Fix ${lint.failed.length} blocking check${lint.failed.length === 1 ? '' : 's'} before copying.`
        : '';
  const editHint = editExample(session.brief.name);
  const editPlaceholder = editHint ? `For example: ${editHint}` : 'Type an edit in plain English';

  const resetHistory = () => {
    setChanges([]);
    setPending(null);
    setEditError('');
    setLintFixes({});
    setRun(null);
    setRunNote('');
    setRunError('');
  };

  useEffect(() => {
    if (!run || run.status !== 'running' || !compiled) return;
    const timer = window.setTimeout(() => {
      setRun((prev) => (prev ? advanceRun(prev, { type: 'tick' }, session, compiled, new Date()) : prev));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [run, session, compiled]);

  const startRun = async () => {
    if (!compiled || lockReason || startingRun) return;
    setStartingRun(true);
    setRunError('');
    setRunNote('');
    const built = await startRunThroughAdapter(session, compiled);
    setRun(built);
    setStartingRun(false);
    window.setTimeout(() => {
      runRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
  };

  const acceptCheckpoint = () => {
    if (!run || !compiled) return;
    setRunError('');
    setRunNote('');
    setRun(advanceRun(run, { type: 'accept' }, session, compiled, new Date()));
  };

  const sendBackCheckpoint = () => {
    if (!run || !compiled) return;
    const note = runNote.trim();
    if (note.length < 3) {
      setRunError('Add one short line so QA knows what to change.');
      return;
    }
    setRunError('');
    setRunNote('');
    setRun(advanceRun(run, { type: 'send-back', note }, session, compiled, new Date()));
  };

  const flash = (message: string) => {
    setNotice(message);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setNotice(''), 4200);
  };

  const loadSupplement = async (text: string, manual = false) => {
    if (text.trim().length < 8) return;
    setLiveState('loading');
    setLiveNote('Searching public GitHub repos…');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch('/api/supplement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: text.slice(0, 12000), manual }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('offline');
      const data = (await response.json()) as { ok?: boolean; cards?: DesignCard[]; reason?: string };
      if (data.ok && Array.isArray(data.cards) && data.cards.length > 0) {
        registerExtraCards(data.cards);
        setExtras(extraCards());
        setLiveState('done');
        setLiveNote(`${data.cards.length} live from GitHub`);
      } else {
        setLiveState('empty');
        setLiveNote('No live extras. Local library stays.');
      }
    } catch {
      setLiveState('empty');
      setLiveNote('Offline. Local library stays.');
    } finally {
      window.clearTimeout(timer);
    }
  };

  const readIdea = async () => {
    if (raw.trim().length < 8) {
      setError('Add a few more words so Vortex has something to read.');
      return;
    }
    setBusy(true);
    setError('');
    const local = inferLocal(raw);
    let result = local;
    try {
      result = await inferWithFreeLane(raw, local);
    } catch {
      result = local;
    }
    const next = sessionFromInfer(raw, result, session);
    setSession(next);
    setScopeText(scopeFromFunctions(next.functions, next.ownAdds));
    setSource({ kind: result.source, model: result.model });
    setReady(true);
    setBusy(false);
    resetHistory();
    setEditInput('');
    flash(result.source === 'model' ? `Read by free lane: ${result.model ?? 'model'}.` : 'Read by local rules. Prompt, changes and checks are live.');
    const top = rankLibrary(raw, next.functions)[0]?.score ?? 0;
    if (top < 6) void loadSupplement(raw);
  };

  const patchBrief = (key: 'name' | 'users' | 'goal', value: string) => {
    setSession((prev) => ({ ...prev, brief: { ...prev.brief, [key]: value }, updatedAt: new Date().toISOString() }));
    resetHistory();
  };

  const pickBase = (id: string) => {
    setSession((prev) => ({
      ...prev,
      look: { reference: id, accentFrom: prev.look.accentFrom === id ? null : prev.look.accentFrom },
      updatedAt: new Date().toISOString(),
    }));
    resetHistory();
  };

  const toggleAccent = (id: string) => {
    setSession((prev) => ({
      ...prev,
      look: { ...prev.look, accentFrom: prev.look.accentFrom === id ? null : id },
      updatedAt: new Date().toISOString(),
    }));
    resetHistory();
  };

  const submitEdit = async () => {
    if (!compiled) return;
    if (pending) {
      setEditError('Accept or revert the current change first.');
      return;
    }
    const text = editInput.trim();
    if (text.length < 2) {
      setEditError('Type an edit in plain English first.');
      return;
    }
    setEditing(true);
    setEditError('');
    const outcome = await applyEditThroughAdapter(session, text);
    setEditing(false);
    if (!outcome.ok) {
      setEditError(outcome.error || 'That edit could not be applied.');
      return;
    }
    const after = compileV2(outcome.session, dial);
    const diff = diffLines(compiled.prompt, after.prompt);
    if (diff.length === 0) {
      setEditError('That edit made no change to the prompt.');
      return;
    }
    const entry: ChangeEntry = {
      id: `e-${Date.now()}`,
      instruction: text,
      summary: outcome.summary,
      diff,
      source: outcome.source,
      kind: 'edit',
      beforeSession: session,
      accepted: false,
    };
    setPending({ ...entry, afterSession: outcome.session });
    setSession(outcome.session);
    setEditInput('');
    setLintFixes({});
    flash(outcome.source === 'model' ? `Edit applied by ${outcome.summary.replace(/^Applied your edit with /, '')}` : 'Edit applied by local rules. Accept or revert the delta.');
  };

  const acceptPending = () => {
    if (!pending) return;
    const { afterSession: _afterSession, ...entry } = pending;
    void _afterSession;
    setChanges((prev) => [...prev, { ...entry, accepted: true }]);
    setPending(null);
    setLintFixes({});
    flash('Change accepted. Prompt and checks are updated.');
  };

  const revertPending = () => {
    if (!pending) return;
    setSession(pending.beforeSession);
    setPending(null);
    setLintFixes({});
    flash('Change reverted. The prompt is back to its earlier text.');
  };

  const revertAccepted = (id: string) => {
    const index = changes.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    const entry = changes[index];
    setSession(entry.beforeSession);
    setChanges((prev) => prev.slice(0, index));
    setPending(null);
    setLintFixes({});
    flash(index < changes.length - 1 ? 'Change reverted. Later changes were dropped too.' : 'Change reverted.');
  };

  const applyFix = (ruleId: string) => {
    if (!compiled || !lint) return;
    const rule = lint.rules.find((entry) => entry.id === ruleId);
    if (!rule) return;
    const tokens = resolveCardTokens(card.id, accent?.id ?? null);
    const fix = fixSessionForRule(session, ruleId, {
      ground: tokens.ground,
      surface: tokens.surface,
      ink: tokens.ink,
      soft: tokens.soft,
      accent: tokens.accent,
      line: tokens.line,
      radius: tokens.radius,
    });
    const after = compileV2(fix.session, dial);
    const diff = diffLines(compiled.prompt, after.prompt);
    if (!fix.changed || diff.length === 0) {
      setEditError('This check cannot be fixed from the current fields. Edit the idea or assumptions and compile again.');
      return;
    }
    const corrected = fix.corrected.length > 0 ? fix.corrected : diff.filter((line) => line.type === 'add').map((line) => line.text).slice(0, 4);
    const entry: ChangeEntry = {
      id: `f-${Date.now()}`,
      instruction: `Lint fix: ${rule.name}`,
      summary: `Fixed blocking check: ${rule.name}.`,
      diff,
      source: 'local',
      kind: 'lint',
      beforeSession: session,
      accepted: true,
    };
    const committed = pending ? [...changes, { ...pending, accepted: true }] : changes;
    setSession(fix.session);
    setChanges([...committed, entry]);
    setPending(null);
    setLintFixes((prev) => ({ ...prev, [ruleId]: corrected }));
    setEditError('');
    flash(`Fixed "${rule.name}". The corrected text is shown in the check.`);
  };

  const handleCopy = async (target: 'prompt' | 'cli') => {
    if (lockReason) {
      flash(lockReason);
      return;
    }
    const text = target === 'prompt' ? (compiled?.prompt ?? '') : cli;
    if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      setCopied(target);
      flash(target === 'prompt' ? `Prompt copied. Paste it into ${targetName}.` : 'CLI line copied. Run it in the project folder.');
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(''), 2200);
    } else {
      flash('Copy failed. Select the text and copy it.');
    }
  };

  const handleDownload = () => {
    if (!compiled || lockReason) return;
    downloadText('prompt.md', compiled.prompt);
    flash('Saved prompt.md.');
  };

  const sourceText = ready ? (source.kind === 'model' ? `Free lane: ${source.model ?? 'model'}` : 'Local rules, no key') : 'One line, edit any field';
  const tokenRows: Array<[string, string]> = [
    ['Ground', card.palette.ground],
    ['Surface', card.palette.surface],
    ['Ink', card.palette.ink],
    ['Soft', card.palette.soft],
    ['Accent', accent ? accent.palette.accent : card.palette.accent],
    ['Line', card.palette.line],
  ];
  const acceptedCount = changes.length;

  return (
    <div className="v2-app">
      <header className="v2-head">
        <div className="v2-brand">
          <SwirlMark />
          <h1 className="v2-wordmark">VORTEX</h1>
          <span className="v2-version">V5</span>
          <span className="v2-tag">Messy idea to a watched local run.</span>
        </div>
        <div className="v2-headmeta">
          <span>PROMPT, STREAM EDIT, ACCEPTANCE, RUN</span>
        </div>
      </header>

      <main className="v2-main">
        <section className="v2-block v2-idea-block" aria-labelledby="v2-idea-label">
          <div className="v2-labelrow">
            <span className="v2-label" id="v2-idea-label">01 IDEA</span>
          </div>
          <textarea
            id="v2-idea"
            className="v2-idea"
            rows={2}
            maxLength={20000}
            placeholder="What do you want to build? Write it like a text to a friend."
            value={raw}
            onChange={(event) => setRaw(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault();
                void readIdea();
              }
            }}
          />
          <div className="v2-ideafoot">
            <button type="button" className={`v2-btn${ready ? ' v2-btn--ghost' : ' v2-btn--primary'}`} onClick={() => void readIdea()} disabled={busy}>
              {busy ? 'Reading…' : ready ? 'Read again' : 'Read idea'}
            </button>
            <div className="v2-examples" role="group" aria-label="Example ideas">
              <span className="v2-examples__label">Try</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example.id}
                  type="button"
                  className="v2-example"
                  title={example.line}
                  onClick={() => {
                    setRaw(example.text);
                    setReady(false);
                    setError('');
                    resetHistory();
                  }}
                >
                  {example.label}
                </button>
              ))}
            </div>
            <span className="v2-ideafoot__status" role="status" aria-live="polite">{error || notice}</span>
          </div>
        </section>

        <section className="v2-block v2-assume-block" aria-labelledby="v2-assume-label">
          <div className="v2-labelrow">
            <span className="v2-label" id="v2-assume-label">02 ASSUMPTIONS</span>
            <span className="v2-meta">{sourceText}</span>
          </div>
          {ready ? (
            <>
              <div className="v2-assume" role="group" aria-label="Editable assumptions">
                <AutoText id="v2-assume-name" label="Product" value={session.brief.name} maxLength={80} onChange={(value) => patchBrief('name', value)} />
                <AutoText id="v2-assume-users" label="Users" value={session.brief.users} maxLength={400} onChange={(value) => patchBrief('users', value)} />
                <AutoText
                  id="v2-assume-scope"
                  label="Scope"
                  value={scopeText}
                  maxLength={600}
                  onChange={(value) => {
                    setScopeText(value);
                    setSession((prev) => applyScope(prev, value));
                    resetHistory();
                  }}
                />
                <AutoText id="v2-assume-goal" label="Done" value={session.brief.goal} maxLength={400} onChange={(value) => patchBrief('goal', value)} />
              </div>
              {questions.length > 0 && (
                <div className="v2-questions" role="group" aria-label="Questions">
                  {questions.map((question) => (
                    <label key={question.id} className="v2-question">
                      <span>{question.label}</span>
                      <input
                        type="text"
                        value={session.brief[question.id]}
                        maxLength={question.id === 'name' ? 80 : 400}
                        onChange={(event) => patchBrief(question.id, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="v2-empty">Product, users, scope and done land here on one line. Edit any field.</p>
          )}
        </section>

        <section className="v2-block v2-design" aria-labelledby="v2-design-label">
          <div className="v2-labelrow v2-labelrow--design">
            <span className="v2-label" id="v2-design-label">03 LOOK</span>
            <span className="v2-meta">
              {ready ? `${shown.length} cards ranked for your idea, top match ${topScore.toFixed(1)}` : `${ranked.length} cards in ${CATEGORIES.length} categories, read an idea to rank`}
            </span>
          </div>

          {ready ? (
            <>
            <div className="v2-refdetail" aria-label={`Selected base: ${card.name}`}>
              <div className="v2-refdetail__top">
                <div className="v2-refdetail__title">
                  <span className="v2-label">Selected base</span>
                  <span className="v2-refdetail__name">{card.name}</span>
                  <a className="v2-refdetail__link" href={card.url} target="_blank" rel="noreferrer">
                    {card.closeTo} ↗
                  </a>
                  <span className="v2-refdetail__cat">{card.category}</span>
                  {accent && (
                    <span className="v2-refdetail__accent">
                      + accent from {accent.name} ({accent.palette.accent})
                    </span>
                  )}
                </div>
                <ul className="v2-tokens" aria-label="Selected base colour tokens">
                  {tokenRows.map(([label, hex]) => (
                    <li key={label}>
                      <span className="v2-tokens__chip" style={{ background: hex }} />
                      <span className="v2-tokens__label">{label}</span>
                      <code>{hex}</code>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="v2-refdetail__why">{card.why}</p>
              <details className="v2-details v2-refdetail__more">
                <summary>Layout, components, type, spacing and stack</summary>
                <dl className="v2-refdetail__grid">
                  <div>
                    <dt>Layout</dt>
                    <dd>{card.layout}</dd>
                  </div>
                  <div>
                    <dt>Components</dt>
                    <dd>{card.components}</dd>
                  </div>
                  <div>
                    <dt>Type</dt>
                    <dd>
                      {card.type.display} at {card.tokens.displayPx}px. {card.type.text} at {card.tokens.bodyPx}px. {card.type.label} at 12px.
                    </dd>
                  </div>
                  <div>
                    <dt>Spacing</dt>
                    <dd>
                      {card.tokens.spacing}px base, {card.tokens.buttonHeight}px buttons, {card.tokens.radius}px corners.
                    </dd>
                  </div>
                  <div>
                    <dt>Stack</dt>
                    <dd>{card.stack}</dd>
                  </div>
                </dl>
              </details>
            </div>

            <div className="v2-catbar" role="group" aria-label="Filter reference library by category">
              <button
                type="button"
                className={`v2-cat${category === 'all' ? ' is-on' : ''}`}
                aria-pressed={category === 'all'}
                onClick={() => {
                  setCategory('all');
                  setShowAll(false);
                }}
              >
                All <span>{ranked.length}</span>
              </button>
              {CATEGORIES.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className={`v2-cat${category === entry ? ' is-on' : ''}`}
                  aria-pressed={category === entry}
                  onClick={() => {
                    setCategory(entry);
                    setShowAll(false);
                  }}
                >
                  {CATEGORY_LABELS[entry]} <span>{counts[entry]}</span>
                </button>
              ))}
              <button
                type="button"
                className="v2-cat v2-cat--live"
                disabled={liveState === 'loading' || !ready}
                title="Search public GitHub repos on the free lane. No key. Works offline with the local library."
                onClick={() => void loadSupplement(raw, true)}
              >
                {liveState === 'loading' ? 'Searching…' : 'Find more online'}
              </button>
            </div>
            {liveNote && (
              <p className="v2-livenote" aria-live="polite">
                {liveNote}
              </p>
            )}

            {liveShown.length > 0 && (
              <div className="v2-live">
                <div className="v2-labelrow">
                  <span className="v2-label">Live from GitHub</span>
                  <span className="v2-meta">Free lane, public repos, real images from GitHub</span>
                </div>
                <div className="v2-cards" role="radiogroup" aria-label="Live GitHub references">
                  {liveShown.map((entry) => (
                    <LibraryCard
                      key={entry.id}
                      card={entry}
                      isBase={session.look.reference === entry.id}
                      isAccent={session.look.accentFrom === entry.id}
                      ready={false}
                      score={0}
                      featured
                      onPick={() => pickBase(entry.id)}
                      onAccent={() => toggleAccent(entry.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="v2-cards" role="radiogroup" aria-label="Design reference library">
              {visibleCards.map((entry, index) => (
                <LibraryCard
                  key={entry.card.id}
                  card={entry.card}
                  isBase={session.look.reference === entry.card.id}
                  isAccent={session.look.accentFrom === entry.card.id}
                  ready={ready}
                  score={entry.score}
                  featured={index < 6}
                  onPick={() => pickBase(entry.card.id)}
                  onAccent={() => toggleAccent(entry.card.id)}
                />
              ))}
            </div>
            {shown.length > 6 && (
              <div className="v2-showallrow">
                <button
                  type="button"
                  id="v2-show-all"
                  className="v2-btn v2-btn--ghost v2-btn--sm"
                  aria-expanded={showAll}
                  onClick={() => setShowAll((value) => !value)}
                >
                  {showAll ? 'Show top 6' : `Show all ${shown.length} cards`}
                </button>
              </div>
            )}
            <p className="v2-note">
              Every card is a real public product page with measured colour, type and spacing tokens. Pick a base; mix one accent colour from another card.
            </p>

            </>
          ) : (
            <p className="v2-empty">Read an idea to rank all 71 cards by fit. The top 6 appear here, large, and the rest sit behind the category tabs.</p>
          )}
        </section>

        <div className="v2-setuprow">
          <section className="v2-block" aria-labelledby="v2-stack-label">
            <div className="v2-labelrow">
              <span className="v2-label" id="v2-stack-label">04 STACK</span>
            </div>
            <div className="v2-stackrow">
              <label className="v2-sr" htmlFor="v2-stack">Stack recipe</label>
              <select
                id="v2-stack"
                className="v2-select"
                value={session.stackId}
                onChange={(event) => {
                  setSession((prev) => ({ ...prev, stackId: event.target.value, updatedAt: new Date().toISOString() }));
                  resetHistory();
                }}
              >
                {STACKS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                    {entry.id === recommended ? ' (recommended)' : ''}
                  </option>
                ))}
              </select>
              <p className="v2-stackline">{stack.line}</p>
            </div>
            <details className="v2-details">
              <summary>
                {stack.libs.length} libraries, versions and why
              </summary>
              <p className="v2-details__why">{stack.why} {stack.cost}</p>
              <ul>
                {stack.libs.map((lib) => (
                  <li key={lib.name}>
                    <code>{lib.name}@{lib.version}</code> {lib.why}
                  </li>
                ))}
              </ul>
              <p className="v2-note">{stack.seedNote}</p>
            </details>
          </section>

          <section className="v2-block" aria-labelledby="v2-dial-label">
            <div className="v2-labelrow">
              <span className="v2-label" id="v2-dial-label">INPUT DIAL</span>
              <span className="v2-meta">{dialLabel(dial)}, {dial}/10</span>
            </div>
            <input
              className="v2-dial"
              type="range"
              min={0}
              max={10}
              step={1}
              value={dial}
              aria-label="Skill and time dial"
              aria-valuetext={`${dial} of 10, ${dialLabel(dial)}`}
              style={{ '--fill': `${dial * 10}%` } as CSSProperties}
              onChange={(event) => {
                setDial(Number(event.target.value));
                resetHistory();
              }}
            />
            <div className="v2-dial__ends" aria-hidden="true">
              <span>Layman</span>
              <span>Pro</span>
            </div>
            <p className="v2-dial__line">{dialLine(dial)}</p>
          </section>
        </div>

        <section className="v2-block v4-panel v4-promptpanel" aria-labelledby="v2-prompt-label">
          <div className="v2-labelrow">
            <span className="v2-label" id="v2-prompt-label">05 PROMPT OUT</span>
            <span className="v2-meta" data-testid="prompt-meta">
              {compiled ? `${compiled.wordCount} words in ${compiled.parts} parts` : held ? 'Held until the open questions are answered' : 'Waits for the idea'}
            </span>
          </div>
          <div className="v2-promptbar">
            <label className="v2-sr" htmlFor="v2-tool">Target CLI</label>
            <select
              id="v2-tool"
              className="v2-select v2-select--sm"
              value={session.build.tool}
              onChange={(event) => {
                setSession((prev) => ({ ...prev, build: { ...prev.build, tool: event.target.value as ToolId }, updatedAt: new Date().toISOString() }));
                resetHistory();
              }}
            >
              {TOOL_ORDER.filter((id) => TOOL_IDS.includes(id)).map((id) => (
                <option key={id} value={id}>
                  {id === 'opencode' ? 'OpenCode (first)' : TOOL_LABELS[id]}
                </option>
              ))}
            </select>
            <button
              type="button"
              id="v4-copy-prompt"
              className="v2-btn v2-btn--ghost v2-btn--sm"
              disabled={!compiled || Boolean(lockReason)}
              title={lockReason || `Copy the compiled prompt for ${targetName}`}
              onClick={() => void handleCopy('prompt')}
            >
              {copied === 'prompt' ? <Check size={14} strokeWidth={1.5} aria-hidden="true" /> : <Copy size={14} strokeWidth={1.5} aria-hidden="true" />}
              {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
            </button>
            <button
              type="button"
              id="v4-download-prompt"
              className="v2-btn v2-btn--ghost v2-btn--sm"
              disabled={!compiled || Boolean(lockReason)}
              title={lockReason || 'Download prompt.md'}
              onClick={handleDownload}
            >
              <Download size={14} strokeWidth={1.5} aria-hidden="true" />
              prompt.md
            </button>
          </div>
          {compiled ? (
            <pre className="v2-prompt v4-prompt" tabIndex={0} aria-label="Compiled prompt" data-testid="prompt">
              {compiled.prompt}
            </pre>
          ) : held ? (
            <div className="v2-prompt v4-prompt v2-prompt--empty">
              Answer the open questions in Assumptions. The prompt compiles as soon as they are answered.
            </div>
          ) : (
            <div className="v2-prompt v4-prompt v2-prompt--empty">
              Read an idea. One final prompt appears here with named hex tokens, layout rules, picks, stack, anti-slop law, acceptance checks and the screenshot loop.
            </div>
          )}
          <div className="v4-cliline">
            <div className="v2-labelrow">
              <span className="v2-label">Paste line</span>
            </div>
            {compiled ? (
              <>
                <div className="v4-clicode-wrap">
                  <code className="v4-clicode" id="v4-cli-line">{cli}</code>
                  <button
                    type="button"
                    id="v4-copy-cli"
                    className="v2-btn v2-btn--ghost v2-btn--sm"
                    disabled={Boolean(lockReason)}
                    title={lockReason || 'Copy the repo CLI line'}
                    onClick={() => void handleCopy('cli')}
                  >
                    {copied === 'cli' ? <Check size={14} strokeWidth={1.5} aria-hidden="true" /> : <Copy size={14} strokeWidth={1.5} aria-hidden="true" />}
                    {copied === 'cli' ? 'CLI copied' : 'Copy CLI line'}
                  </button>
                </div>
                <p className="v2-note">Paste the prompt into {targetName}, or run the CLI line in the project folder. It writes <code>.vortex/</code>.</p>
              </>
            ) : (
              <p className="v2-empty">Read an idea to build a real <code>node bin/vortex.mjs</code> line for the selected tool.</p>
            )}
          </div>
          {compiled && (
            <div className="v5-startbar">
              <span className="v2-meta">
                {lockReason ? `Run locked: ${lockReason}` : 'Next step: start the run and watch it work.'}
              </span>
              <button
                type="button"
                id="v5-start-run"
                className={`v2-btn v2-btn--sm${!lockReason && !run ? ' v2-btn--primary' : ' v2-btn--ghost'}`}
                disabled={Boolean(lockReason) || startingRun}
                title={lockReason || 'Start the run view'}
                onClick={() => void startRun()}
              >
                <Play size={14} strokeWidth={1.5} aria-hidden="true" /> {startingRun ? 'Starting…' : 'Start run'}
              </button>
            </div>
          )}
          {compiled && lockReason && (
            <p className="v4-lock" role="status" data-testid="copy-lock">
              Copy locked: {lockReason}
            </p>
          )}
        </section>

        <section className="v2-block v4-panel v4-changes" aria-labelledby="v4-changes-label">
          <div className="v2-labelrow">
            <span className="v2-label" id="v4-changes-label">06 CHANGES AND STREAM EDIT</span>
            <span className="v2-meta">{acceptedCount} accepted{pending ? ', 1 pending' : ''}</span>
          </div>
          <form
            className="v4-editform"
            onSubmit={(event) => {
              event.preventDefault();
              void submitEdit();
            }}
          >
            <label className="v2-sr" htmlFor="v4-edit-input">Plain-English edit</label>
            <textarea
              id="v4-edit-input"
              className="v4-editinput"
              rows={2}
              maxLength={800}
              placeholder={editPlaceholder}
              value={editInput}
              onChange={(event) => setEditInput(event.target.value)}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault();
                  void submitEdit();
                }
              }}
            />
            <div className="v4-editform__foot">
              <button type="submit" id="v4-apply-edit" className="v2-btn v2-btn--ghost v2-btn--sm" disabled={editing || !ready || Boolean(pending)}>
                {editing ? 'Applying…' : 'Apply edit'}
              </button>
            </div>
          </form>
          {editError && <p className="v4-error" role="alert">{editError}</p>}
          {pending && (
            <article className="v4-delta is-pending" aria-label="Pending change">
              <header className="v4-delta__head">
                <span className="v4-tag">Pending</span>
                <span className="v4-delta__inst">{pending.instruction}</span>
                <span className="v4-src">{pending.source}</span>
              </header>
              <p className="v4-delta__summary">{pending.summary}</p>
              <DiffView diff={pending.diff} />
              <div className="v4-delta__actions">
                <button type="button" id="v4-accept-edit" className="v2-btn v2-btn--primary v2-btn--sm" onClick={acceptPending}>
                  Accept change
                </button>
                <button type="button" id="v4-revert-edit" className="v2-btn v2-btn--ghost v2-btn--sm" onClick={revertPending}>
                  Revert
                </button>
              </div>
            </article>
          )}
          {!pending && changes.length === 0 && (
            <p className="v4-empty">
              No changes yet. Type one in plain English. The prompt updates at once and shows the line-level change; you accept or revert it.
            </p>
          )}
          {[...changes].reverse().map((entry) => (
            <article key={entry.id} className="v4-delta" aria-label={`Accepted change: ${entry.instruction}`}>
              <header className="v4-delta__head">
                <span className="v4-tag">{entry.kind === 'lint' ? 'Lint fix' : 'Accepted'}</span>
                <span className="v4-delta__inst">{entry.instruction}</span>
                <button type="button" className="v4-revert-link" onClick={() => revertAccepted(entry.id)}>
                  Revert
                </button>
              </header>
              <p className="v4-delta__summary">{entry.summary}</p>
              <DiffView diff={entry.diff} />
            </article>
          ))}
        </section>

        <section className="v2-block v4-panel v4-lint" aria-labelledby="v4-lint-label">
          <div className="v2-labelrow">
            <span className="v2-label" id="v4-lint-label">07 ACCEPTANCE CHECKS</span>
            <span className="v2-meta" data-testid="lint-meta">
              {lint ? (lint.pass ? `ALL ${lint.checks} PASS, COPY UNLOCKED` : `${lint.failed.length} BLOCKING, COPY LOCKED`) : 'Waits for the idea'}
            </span>
          </div>
          {lint ? (
            <>
              <p className="v4-lintsummary" data-testid="lint-summary">
                <strong>{lint.checks - lint.failed.length} of {lint.checks} checks pass.</strong>{' '}
                {lint.pass
                  ? 'Open any check to see the text it matched.'
                  : `${lint.failed.length} blocking check${lint.failed.length === 1 ? ' needs' : 's need'} a fix. Open checks below and fix each one.`}
              </p>
              <ul className="v4-rules" aria-label="Acceptance checks">
                {lint.rules.map((rule) => (
                  <li key={rule.id} className={`v4-rule ${rule.pass ? 'is-pass' : 'is-fail'}`} data-rule={rule.id}>
                    <details className="v4-rule__details" open={!rule.pass || Boolean(lintFixes[rule.id]) || undefined}>
                      <summary className="v4-rule__head">
                        <span className="v4-rule__name">{rule.name}</span>
                        <span className="v4-rule__state">{rule.pass ? 'PASS' : 'FAIL'}</span>
                      </summary>
                      <div className="v4-rule__body">
                        <p className="v4-rule__detail">{rule.detail}</p>
                        {rule.matched.length > 0 && (
                          <div className="v4-rule__matched">
                            <span className="v4-rule__matched-label">matched</span>
                            {rule.matched.slice(0, 4).map((line, index) => (
                              <code key={`${rule.id}-${index}`}>{line}</code>
                            ))}
                            {rule.matched.length > 4 && <span className="v4-more">+{rule.matched.length - 4} more</span>}
                          </div>
                        )}
                        {!rule.pass && (
                          <button
                            type="button"
                            className="v2-btn v2-btn--ghost v2-btn--sm v4-fixbtn"
                            data-fix={rule.id}
                            onClick={() => applyFix(rule.id)}
                          >
                            Fix this rule
                          </button>
                        )}
                        {lintFixes[rule.id] && lintFixes[rule.id].length > 0 && (
                          <div className="v4-corrected" data-corrected={rule.id}>
                            <span className="v4-rule__matched-label">corrected text</span>
                            {lintFixes[rule.id].map((line, index) => (
                              <code key={`fix-${rule.id}-${index}`}>{line}</code>
                            ))}
                          </div>
                        )}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="v4-empty">
              {held
                ? 'Answer the open questions in Assumptions. The checks run when the prompt compiles.'
                : 'Read an idea. Eleven deterministic checks run over the compiled prompt. Every blocking check must pass before copy unlocks.'}
            </p>
          )}
        </section>

        {run && (
          <RunPanel
            run={run}
            session={session}
            note={runNote}
            error={runError}
            onNote={(value) => {
              setRunNote(value);
              if (runError) setRunError('');
            }}
            onAccept={acceptCheckpoint}
            onSendBack={sendBackCheckpoint}
            onRestart={() => void startRun()}
            panelRef={runRef}
          />
        )}
      </main>
    </div>
  );
}
