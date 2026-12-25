import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Check, Copy, Play, RotateCcw, X } from 'lucide-react';
import { copyText } from '../engine/download.ts';
import { emptySession, TOOL_IDS, TOOL_LABELS, type Session, type ToolId } from '../v3/schema.ts';
import { recommendStack, stackById, STACKS } from '../v3/stacks.ts';
import { cliCommand, compileV2 } from './compileV2.ts';
import type { SourceKind } from './contracts.ts';
import { inferLocal, inferWithFreeLane, questionsFor, sessionFromInfer } from './infer.ts';
import { fixSessionForRule, lintPrompt } from './lint.ts';
import { CATEGORIES, CATEGORY_LABELS, categoryCounts, type Category } from './library.ts';
import { guessCategory, rankLibrary } from './rank.ts';
import { cardById, resolveCardTokens, type DesignCard } from './refcards.ts';
import {
  applySkillOptEvent,
  bestLearnedStack,
  emptySkillOpt,
  normalizeSkillOpt,
  stackLearnedReason,
  type SkillOptEvent,
  type SkillOptState,
} from './skillopt.ts';
import { applyScope, scopeFromFunctions } from './scope.ts';
import {
  addTasteLine,
  normalizeTasteProfile,
  removeTasteLine,
  seedTasteProfile,
  tasteAcceptanceLines,
  tasteOfferLine,
  tasteStackLine,
  tasteToday,
  TASTE_LIMIT,
  type TasteProfile,
} from './taste.ts';
import { loadV2, saveV2 } from './storage.ts';
import { advanceRun, buildRun, doneCount, percentDone, runAgents, runStill, type RunState, type RunStill } from './run.ts';
import { startRunThroughAdapter } from './runAdapter.ts';
import './v2.css';

const TOOL_ORDER: ToolId[] = ['opencode', 'claude', 'codex', 'freebuff', 'chat'];

const SKILL_OPTIONS = [
  { value: 1, label: 'Layman' },
  { value: 5, label: 'Builder' },
  { value: 9, label: 'Pro' },
] as const;

const TIME_OPTIONS = [
  { value: 0, label: '30 min' },
  { value: 1, label: '2 hours' },
  { value: 2, label: '1 day' },
  { value: 3, label: '1 week' },
] as const;

function skillFromDial(dial: number): number {
  if (dial <= 3) return 1;
  if (dial <= 7) return 5;
  return 9;
}

function effectiveDial(skill: number, time: number): number {
  const bump = time <= 1 ? 0 : time === 2 ? 1 : 2;
  return Math.max(0, Math.min(10, skill + bump));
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

function SimpleCard({
  card,
  reason,
  isBase,
  isAccent,
  eager,
  onPick,
  onAccent,
}: {
  card: DesignCard;
  reason: string;
  isBase: boolean;
  isAccent: boolean;
  eager: boolean;
  onPick: () => void;
  onAccent: () => void;
}) {
  return (
    <article className={`v2-card v2-lib${isBase ? ' is-base' : ''}${isAccent ? ' is-accent' : ''}`} data-card={card.id}>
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
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
          />
          <span className="v2-card__cat">{card.category}</span>
          {isBase && <span className="v2-card__badge">Base</span>}
          {isAccent && <span className="v2-card__badge v2-card__badge--accent">Accent</span>}
        </span>
        <span className="v2-card__name">{card.name}</span>
        <span className="v2-card__line">{card.why}</span>
        <span className="v2-card__reason">{reason}</span>
      </button>
      <div className="v2-card__foot">
        <PaletteDots card={card} />
        {isBase ? (
          <span className="v2-card__tag">Base</span>
        ) : (
          <button type="button" className="v2-card__mix" onClick={onAccent}>
            {isAccent ? 'Clear accent' : 'Mix accent'}
          </button>
        )}
      </div>
    </article>
  );
}

function AssumptionLines({
  session,
  scopeText,
  idPrefix,
  onBrief,
  onScope,
  onEdit,
}: {
  session: Session;
  scopeText: string;
  idPrefix: string;
  onBrief: (key: 'name' | 'users' | 'goal', value: string) => void;
  onScope: (value: string) => void;
  onEdit?: (field: string, before: string, after: string) => void;
}) {
  return (
    <div className="simple-assumptions">
      <label className="simple-assumption" htmlFor={`${idPrefix}-name`}>
        <span>Product</span>
        <input
          id={`${idPrefix}-name`}
          type="text"
          maxLength={80}
          value={session.brief.name}
          onFocus={(event) => {
            event.currentTarget.dataset.before = event.currentTarget.value;
          }}
          onBlur={(event) => {
            const before = event.currentTarget.dataset.before;
            const after = event.currentTarget.value;
            if (before !== undefined && before !== after) onEdit?.('name', before, after);
            delete event.currentTarget.dataset.before;
          }}
          onChange={(event) => onBrief('name', event.target.value)}
        />
      </label>
      <label className="simple-assumption" htmlFor={`${idPrefix}-users`}>
        <span>Users</span>
        <input
          id={`${idPrefix}-users`}
          type="text"
          maxLength={400}
          value={session.brief.users}
          onFocus={(event) => {
            event.currentTarget.dataset.before = event.currentTarget.value;
          }}
          onBlur={(event) => {
            const before = event.currentTarget.dataset.before;
            const after = event.currentTarget.value;
            if (before !== undefined && before !== after) onEdit?.('users', before, after);
            delete event.currentTarget.dataset.before;
          }}
          onChange={(event) => onBrief('users', event.target.value)}
        />
      </label>
      <label className="simple-assumption" htmlFor={`${idPrefix}-scope`}>
        <span>Scope</span>
        <input
          id={`${idPrefix}-scope`}
          type="text"
          maxLength={600}
          value={scopeText}
          onFocus={(event) => {
            event.currentTarget.dataset.before = event.currentTarget.value;
          }}
          onBlur={(event) => {
            const before = event.currentTarget.dataset.before;
            const after = event.currentTarget.value;
            if (before !== undefined && before !== after) onEdit?.('scope', before, after);
            delete event.currentTarget.dataset.before;
          }}
          onChange={(event) => onScope(event.target.value)}
        />
      </label>
      <label className="simple-assumption" htmlFor={`${idPrefix}-goal`}>
        <span>Done</span>
        <input
          id={`${idPrefix}-goal`}
          type="text"
          maxLength={400}
          value={session.brief.goal}
          onFocus={(event) => {
            event.currentTarget.dataset.before = event.currentTarget.value;
          }}
          onBlur={(event) => {
            const before = event.currentTarget.dataset.before;
            const after = event.currentTarget.value;
            if (before !== undefined && before !== after) onEdit?.('goal', before, after);
            delete event.currentTarget.dataset.before;
          }}
          onChange={(event) => onBrief('goal', event.target.value)}
        />
      </label>
    </div>
  );
}

function StillSvg({ still }: { still: RunStill }) {
  const phone = still.kind === 'mobile';
  const files = still.codeFiles ?? [];
  return (
    <div
      className={`v5-still-svg v5-code-still${phone ? ' is-phone' : ''}`}
      role="img"
      aria-label={`${still.kind} checkpoint code still for ${still.title}, real files written in this run`}
      style={{ background: still.ground, color: still.ink, borderColor: still.line }}
    >
      <div className="v5-code-still__head" style={{ background: still.surface, borderColor: still.line }}>
        <span className="v5-code-still__brand" style={{ color: still.ink }}>{still.brand}</span>
        <span className="v5-code-still__tag" style={{ background: still.accent, color: still.ground }}>
          {phone ? '375 x 812' : '1440 x 900'}
        </span>
      </div>
      <div className="v5-code-still__meta" style={{ color: still.soft }}>
        {still.cardName}, round {still.round}, {files.length} files written so far
      </div>
      {files.length === 0 ? (
        <p className="v5-code-still__empty" style={{ color: still.soft }}>No code files written yet.</p>
      ) : (
        files.map((file) => (
          <div className="v5-code-still__file" key={file.file}>
            <div className="v5-code-still__filehead" style={{ background: still.surface, borderColor: still.line, color: still.soft }}>
              {file.file}
            </div>
            <pre className="v5-code-still__pre" style={{ color: still.ink }}>
              <code>{file.lines.join('\n')}</code>
            </pre>
          </div>
        ))
      )}
      {still.note && (
        <div className="v5-code-still__note" style={{ borderColor: still.accent, background: still.surface, color: still.ink }}>
          Note: {still.note}
        </div>
      )}
    </div>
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
                Checkpoint code still, {still.kind === 'mobile' ? '375 x 812' : '1440 x 900'}, round {still.round}. Real files written so far: {still.codeFiles.map((file) => file.file).join(', ') || 'none'}. Local demo still, not a screenshot of a built app.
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

export default function V2App() {
  const [initial] = useState(() => loadV2());
  const [raw, setRaw] = useState(initial?.raw ?? '');
  const [session, setSession] = useState<Session>(() => initial?.session ?? freshSession());
  const [skill, setSkill] = useState<number>(() => skillFromDial(initial?.dial ?? 5));
  const [time, setTime] = useState(1);
  const [screen, setScreen] = useState<1 | 2 | 3 | 4>(() => (initial?.ready ? 2 : 1));
  const [ready, setReady] = useState(initial?.ready ?? false);
  const [scopeText, setScopeText] = useState(initial?.scopeText ?? '');
  const [source, setSource] = useState<{ kind: SourceKind; model?: string }>(initial?.source ?? { kind: 'local' });
  const [category, setCategory] = useState<'all' | Category>('all');
  const [proStack, setProStack] = useState('');
  const [proContext, setProContext] = useState('');
  const [proConstraints, setProConstraints] = useState('');
  const [stackOpen, setStackOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'prompt' | 'cli' | ''>('');
  const [notice, setNotice] = useState('');
  const [lintFixes, setLintFixes] = useState<Record<string, string[]>>({});
  const [run, setRun] = useState<RunState | null>(null);
  const [runNote, setRunNote] = useState('');
  const [runError, setRunError] = useState('');
  const [startingRun, setStartingRun] = useState(false);
  const [learning, setLearning] = useState<SkillOptState>(() => emptySkillOpt());
  const [confirmClear, setConfirmClear] = useState(false);
  const [learnNotice, setLearnNotice] = useState('');
  const [taste, setTaste] = useState<TasteProfile>(() => seedTasteProfile());
  const [tasteInput, setTasteInput] = useState('');
  const [tasteNotice, setTasteNotice] = useState('');
  const [tasteOffer, setTasteOffer] = useState<{ field: string; text: string } | null>(null);
  const tasteFull = taste.lines.length >= TASTE_LIMIT;
  const runRef = useRef<HTMLElement | null>(null);
  const copyTimer = useRef<number | null>(null);
  const skillQueue = useRef<Promise<void>>(Promise.resolve());

  const dial = effectiveDial(skill, time);
  const questions = useMemo(
    () => (ready ? questionsFor(session.brief, scopeFromFunctions(session.functions, session.ownAdds)) : []),
    [ready, session.brief, session.functions, session.ownAdds],
  );
  const ideaCategory = useMemo(() => guessCategory(raw), [raw]);
  const stackIds = useMemo(() => STACKS.map((entry) => entry.id), []);
  const learnedStack = useMemo(() => bestLearnedStack(learning, ideaCategory, stackIds), [learning, ideaCategory, stackIds]);

  useEffect(() => {
    saveV2({ raw, session, dial, ready, scopeText, source, questions });
  }, [raw, session, dial, ready, scopeText, source, questions]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const response = await fetch('/api/skillopt', { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as { ok?: boolean; state?: unknown };
        if (alive && data.ok && data.state) setLearning(normalizeSkillOpt(data.state));
      } catch {
        // No local endpoint: keep the empty state and learn in memory for this session.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const response = await fetch('/api/taste', { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as { ok?: boolean; taste?: unknown };
        if (alive && data.ok && data.taste) setTaste(normalizeTasteProfile(data.taste));
      } catch {
        // No local endpoint: keep the seed taste in memory for this session.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const compiled = useMemo(
    () => (ready && questions.length === 0 ? compileV2(session, dial, taste) : null),
    [session, dial, ready, questions.length, taste],
  );
  const card = cardById(session.look.reference);
  const accent = session.look.accentFrom && session.look.accentFrom !== card.id ? cardById(session.look.accentFrom) : null;
  const stack = stackById(session.stackId);
  const ruleRecommended = recommendStack(session.functions, raw);
  const recommended = learnedStack ? learnedStack.id : ruleRecommended;
  const stackLearn = stackLearnedReason(learning, session.stackId, ideaCategory);
  const ranked = useMemo(
    () => (ready ? rankLibrary(raw, session.functions, undefined, learning, taste) : []),
    [ready, raw, session.functions, learning, taste],
  );
  const counts = useMemo(() => categoryCounts(), []);
  const tasteStack = tasteStackLine(taste);
  const tasteChecks = tasteAcceptanceLines(taste);
  const shown = useMemo(() => {
    if (!ready) return [];
    const list = category === 'all' ? ranked.slice(0, 6) : ranked.filter((entry) => entry.card.category === category);
    return list.map((entry) => {
      const signals = [entry.tasteReason, entry.learnedReason].filter(Boolean);
      return {
        ...entry,
        card: cardById(entry.card.id),
        reason: signals.length > 0 ? signals.join(', ') : entry.reasons[0] || `${entry.card.category} fit`,
      };
    });
  }, [ready, category, ranked]);
  const lint = useMemo(() => {
    if (!compiled) return null;
    return lintPrompt(compiled.prompt, { cardName: card.name, stackName: stack.name });
  }, [compiled, card.name, stack.name]);
  const cli = ready ? cliCommand(raw, session.build.tool) : '';
  const targetName = TOOL_LABELS[session.build.tool] ?? session.build.tool;
  const held = ready && questions.length > 0;
  const lockReason = held
    ? 'Fill the missing assumptions first.'
    : !compiled
      ? 'Read an idea first.'
      : lint && !lint.pass
        ? `Fix ${lint.failed.length} blocking prompt check${lint.failed.length === 1 ? '' : 's'} first.`
        : '';
  const runDone = useMemo(() => (compiled ? buildRun(session, compiled).done.map((item) => item.label) : []), [session, compiled]);

  const resetRun = () => {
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

  const flash = (message: string) => {
    setNotice(message);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setNotice(''), 4200);
  };

  const recordSkill = (event: SkillOptEvent) => {
    const full: SkillOptEvent = { ...event, ideaCategory: event.ideaCategory ?? ideaCategory };
    setLearning((prev) => applySkillOptEvent(prev, full));
    skillQueue.current = skillQueue.current.then(async () => {
      try {
        const response = await fetch('/api/skillopt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'record', event: full }),
        });
        if (!response.ok) return;
        const data = (await response.json()) as { ok?: boolean; state?: unknown };
        if (data.ok && data.state) setLearning(normalizeSkillOpt(data.state));
      } catch {
        // Server offline: the optimistic state still teaches this session.
      }
    });
  };

  const clearLearning = () => {
    setLearning(emptySkillOpt());
    setConfirmClear(false);
    setLearnNotice('Learned scores cleared.');
    setStackOpen(false);
    skillQueue.current = skillQueue.current.then(async () => {
      try {
        const response = await fetch('/api/skillopt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'reset' }),
        });
        if (!response.ok) return;
        const data = (await response.json()) as { ok?: boolean; state?: unknown };
        if (data.ok && data.state) setLearning(normalizeSkillOpt(data.state));
      } catch {
        // Empty state stays local.
      }
    });
  };

  const updateTasteFromReply = (data: { ok?: boolean; taste?: unknown; added?: boolean; removed?: boolean; reason?: string; full?: boolean }) => {
    if (data.taste) setTaste(normalizeTasteProfile(data.taste));
    if (data.added) {
      setTasteInput('');
      setTasteNotice('Added to your taste.');
      return true;
    }
    if (data.removed) {
      setTasteNotice('Removed from your taste.');
      return true;
    }
    if (data.reason === 'full' || data.full) setTasteNotice(`Taste file is full at ${TASTE_LIMIT} lines. Remove a line first.`);
    else if (data.reason === 'duplicate') setTasteNotice('That line is already in your taste.');
    else if (data.reason === 'empty') setTasteNotice('Write a taste line first.');
    return false;
  };

  const postTasteAdd = async (rawText: string) => {
    const text = rawText.trim();
    if (!text) {
      setTasteNotice('Write a taste line first.');
      return false;
    }
    if (tasteFull) {
      setTasteNotice(`Taste file is full at ${TASTE_LIMIT} lines. Remove a line first.`);
      return false;
    }
    try {
      const response = await fetch('/api/taste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', text }),
      });
      const data = (await response.json()) as { ok?: boolean; taste?: unknown; added?: boolean; reason?: string; full?: boolean };
      return updateTasteFromReply({ ...data, ok: response.ok && data.ok !== false });
    } catch {
      const result = addTasteLine(taste, text, `you told me on ${tasteToday()}`);
      setTaste(result.profile);
      if (result.added) {
        setTasteInput('');
        setTasteNotice('Added to your taste.');
        return true;
      }
      if (result.reason === 'full') setTasteNotice(`Taste file is full at ${TASTE_LIMIT} lines. Remove a line first.`);
      else if (result.reason === 'duplicate') setTasteNotice('That line is already in your taste.');
      else setTasteNotice('Write a taste line first.');
      return false;
    }
  };

  const addTasteFromInput = async () => {
    await postTasteAdd(tasteInput);
  };

  const removeTasteAt = async (index: number) => {
    try {
      const response = await fetch('/api/taste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove', index }),
      });
      const data = (await response.json()) as { ok?: boolean; taste?: unknown; removed?: boolean; full?: boolean };
      updateTasteFromReply(data);
    } catch {
      const result = removeTasteLine(taste, index);
      setTaste(result.profile);
      if (result.removed) setTasteNotice('Removed from your taste.');
    }
  };

  const acceptTasteOffer = async () => {
    if (!tasteOffer) return;
    const added = await postTasteAdd(tasteOffer.text);
    if (added) setTasteOffer(null);
    else if (tasteFull) setTasteOffer(null);
  };

  const handleSummaryEdit = (field: string, before: string, after: string) => {
    recordSkill({ type: 'summary-edit', cardId: session.look.reference, stackId: session.stackId });
    const candidate = tasteOfferLine(field, before, after);
    if (candidate && !taste.lines.some((line) => line.text.toLowerCase() === candidate.toLowerCase())) {
      setTasteOffer({ field, text: candidate });
    } else {
      setTasteOffer(null);
    }
  };

  const showDesigns = async () => {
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
    let next = sessionFromInfer(raw, result, session);
    const learnedTopCard = rankLibrary(raw, next.functions, undefined, learning, taste)[0]?.card.id;
    if (learnedTopCard) next = { ...next, look: { ...next.look, reference: learnedTopCard } };
    if (proStack) next = { ...next, stackId: proStack };
    else if (learnedStack) next = { ...next, stackId: learnedStack.id };
    if (proContext.trim()) {
      next = { ...next, brief: { ...next.brief, problem: proContext.replace(/\s+/g, ' ').trim().slice(0, 600) } };
    }
    const constraints = proConstraints
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 2)
      .slice(0, 16);
    if (constraints.length > 0) {
      next = { ...next, nonGoals: [...new Set([...next.nonGoals, ...constraints])].slice(0, 16) };
    }
    setSession(next);
    setScopeText(scopeFromFunctions(next.functions, next.ownAdds));
    setSource({ kind: result.source, model: result.model });
    setReady(true);
    setCategory('all');
    setStackOpen(false);
    setLintFixes({});
    resetRun();
    setBusy(false);
    setScreen(2);
    window.scrollTo({ top: 0 });
  };

  const patchBrief = (key: 'name' | 'users' | 'goal', value: string) => {
    setSession((prev) => ({ ...prev, brief: { ...prev.brief, [key]: value }, updatedAt: new Date().toISOString() }));
    setLintFixes({});
    resetRun();
  };

  const patchScope = (value: string) => {
    setScopeText(value);
    setSession((prev) => applyScope(prev, value));
    setLintFixes({});
    resetRun();
  };

  const pickBase = (id: string) => {
    const wasBase = session.look.reference === id;
    recordSkill(wasBase ? { type: 'click', cardId: id } : { type: 'pick', cardId: id });
    setSession((prev) => ({
      ...prev,
      look: { reference: id, accentFrom: prev.look.accentFrom === id ? null : prev.look.accentFrom },
      updatedAt: new Date().toISOString(),
    }));
    setLintFixes({});
    resetRun();
  };

  const toggleAccent = (id: string) => {
    if (session.look.accentFrom !== id) recordSkill({ type: 'mix', cardId: id });
    setSession((prev) => ({
      ...prev,
      look: { ...prev.look, accentFrom: prev.look.accentFrom === id ? null : id },
      updatedAt: new Date().toISOString(),
    }));
    setLintFixes({});
    resetRun();
  };

  const chooseStack = (id: string) => {
    if (session.stackId !== id) recordSkill({ type: 'stack-swap', stackId: id });
    setSession((prev) => ({ ...prev, stackId: id, updatedAt: new Date().toISOString() }));
    setLintFixes({});
    resetRun();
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
    const after = compileV2(fix.session, dial, taste);
    if (!fix.changed || after.prompt === compiled.prompt) {
      flash('This check cannot be fixed from the current fields. Edit an assumption and try again.');
      return;
    }
    const corrected = fix.corrected.length > 0 ? fix.corrected : [];
    setSession(fix.session);
    setLintFixes((prev) => ({ ...prev, [ruleId]: corrected }));
    resetRun();
    flash(`Fixed "${rule.name}".`);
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
      flash(target === 'prompt' ? `Prompt copied for ${targetName}.` : 'CLI line copied.');
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(''), 2200);
    } else {
      flash('Copy failed. Select the text and copy it.');
    }
  };

  const startRun = async (goToRun = true) => {
    if (!compiled || lockReason || startingRun) return;
    setStartingRun(true);
    setRunError('');
    setRunNote('');
    if (goToRun) void copyText(compiled.prompt).catch(() => false);
    const built = await startRunThroughAdapter(session, compiled);
    setRun(built);
    setStartingRun(false);
    if (goToRun) {
      setScreen(4);
      window.scrollTo({ top: 0 });
    } else {
      window.setTimeout(() => {
        runRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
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
    recordSkill({ type: 'send-back', cardId: session.look.reference, stackId: session.stackId });
    setRun(advanceRun(run, { type: 'send-back', note }, session, compiled, new Date()));
  };

  return (
    <div className="v2-app">
      <header className="v2-head simple-head">
        <div className="v2-brand">
          <SwirlMark />
          <h1 className="v2-wordmark">VORTEX</h1>
        </div>
        {screen === 2 && (
          <button type="button" className="simple-back" onClick={() => setScreen(1)}>
            Back to idea
          </button>
        )}
        {screen === 3 && (
          <button type="button" className="simple-back" onClick={() => setScreen(2)}>
            Back to designs
          </button>
        )}
      </header>

      {screen === 1 && (
        <main className="simple-main simple-main--idea">
          <label className="simple-title" htmlFor="v2-idea">What do you want to build?</label>
          <p className="simple-lede">Write it in plain English. One or two sentences is enough.</p>
          <textarea
            id="v2-idea"
            className="simple-idea"
            rows={5}
            maxLength={20000}
            value={raw}
            autoFocus
            onChange={(event) => {
              setRaw(event.target.value);
              setError('');
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault();
                void showDesigns();
              }
            }}
          />
          {error && <p className="simple-error" role="alert">{error}</p>}
          <div className="simple-dials">
            <div className="simple-dial" role="group" aria-labelledby="skill-label">
              <span className="simple-micro" id="skill-label">Skill level</span>
              <div className="simple-seg">
                {SKILL_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={skill === option.value ? 'is-on' : ''}
                    aria-pressed={skill === option.value}
                    onClick={() => setSkill(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="simple-dial" role="group" aria-labelledby="time-label">
              <span className="simple-micro" id="time-label">Time available</span>
              <div className="simple-seg">
                {TIME_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={time === option.value ? 'is-on' : ''}
                    aria-pressed={time === option.value}
                    onClick={() => setTime(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <details className="simple-pro">
            <summary>Pro options: stack, context, constraints</summary>
            <div className="simple-pro__body">
              <label className="simple-field" htmlFor="simple-pro-stack">
                <span>Stack</span>
                <select id="simple-pro-stack" value={proStack} onChange={(event) => setProStack(event.target.value)}>
                  <option value="">Recommended ({stackById(recommended).name})</option>
                  {STACKS.map((entry) => (
                    <option key={entry.id} value={entry.id}>{entry.name}</option>
                  ))}
                </select>
              </label>
              <label className="simple-field" htmlFor="simple-pro-context">
                <span>Context</span>
                <textarea id="simple-pro-context" rows={2} maxLength={600} value={proContext} onChange={(event) => setProContext(event.target.value)} />
              </label>
              <label className="simple-field" htmlFor="simple-pro-constraints">
                <span>Constraints</span>
                <textarea id="simple-pro-constraints" rows={2} maxLength={600} value={proConstraints} onChange={(event) => setProConstraints(event.target.value)} />
              </label>
              <div className="simple-learn">
                <span className="simple-micro">Learning</span>
                <p className="simple-hint">Vortex remembers your picks, mixes, summary edits and checkpoint send-backs on this device.</p>
                {!confirmClear ? (
                  <button
                    type="button"
                    id="simple-clear-learning"
                    className="simple-link"
                    onClick={() => {
                      setConfirmClear(true);
                      setLearnNotice('');
                    }}
                  >
                    Clear what I have learned
                  </button>
                ) : (
                  <div className="simple-confirm" role="group" aria-label="Clear learned scores">
                    <p className="simple-hint">Clear all learned scores? This cannot be undone.</p>
                    <div className="simple-confirm__actions">
                      <button type="button" id="simple-clear-learning-yes" className="simple-link" onClick={clearLearning}>
                        Yes, clear
                      </button>
                      <button type="button" id="simple-clear-learning-no" className="simple-link" onClick={() => setConfirmClear(false)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
                {learnNotice && <p className="simple-hint" role="status">{learnNotice}</p>}
              </div>
              <div className="simple-taste" data-testid="taste-editor">
                <span className="simple-micro">What I know about your taste</span>
                <p className="simple-hint">One line per preference. Stored only in .vortex/taste.md on this device.</p>
                {tasteFull && (
                  <p className="simple-hint simple-taste__full" role="status">
                    Taste file is full at {TASTE_LIMIT} lines. Remove a line first.
                  </p>
                )}
                <ul className="simple-taste__list" aria-label="Taste profile lines">
                  {taste.lines.map((line, index) => (
                    <li key={`${line.source}-${line.text}`}>
                      <span className="simple-taste__text">{line.text}</span>
                      <span className="simple-taste__meta">
                        <span className="simple-taste__source">{line.source}</span>
                        <button
                          type="button"
                          className="simple-taste__remove"
                          aria-label={`Remove taste line: ${line.text}`}
                          title="Remove this line"
                          onClick={() => void removeTasteAt(index)}
                        >
                          <X size={12} strokeWidth={1.6} aria-hidden="true" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
                <form
                  className="simple-taste__add"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void addTasteFromInput();
                  }}
                >
                  <label className="v2-sr" htmlFor="simple-taste-input">Add a taste line</label>
                  <input
                    id="simple-taste-input"
                    type="text"
                    maxLength={180}
                    value={tasteInput}
                    disabled={tasteFull}
                    onChange={(event) => {
                      setTasteInput(event.target.value);
                      setTasteNotice('');
                    }}
                  />
                  <button type="submit" id="simple-taste-add" className="simple-link" disabled={tasteFull || tasteInput.trim().length === 0}>
                    Add line
                  </button>
                </form>
                {tasteNotice && <p className="simple-hint" role="status">{tasteNotice}</p>}
              </div>
            </div>
          </details>
          <div className="simple-actions">
            <button type="button" id="simple-continue" className="v2-btn v2-btn--primary" onClick={() => void showDesigns()} disabled={busy}>
              {busy ? 'Reading the idea…' : 'Show designs'}
            </button>
          </div>
        </main>
      )}

      {screen === 2 && (
        <main className="simple-main simple-main--design">
          <section className="simple-intro">
            <h2 className="simple-title simple-title--sm">Pick a design direction</h2>
            <p className="simple-lede">Ranked for {session.brief.name || 'your idea'}. Pick one base, then mix an accent if you want.</p>
          </section>
          <div className="simple-stackline">
            <span className="simple-micro">Stack</span>
            <p>
              {stack.name}. {stack.why} {stack.cost}
              {stackLearn ? <span className="simple-learned"> {stackLearn}.</span> : null}
            </p>
            <button
              type="button"
              id="simple-stack-toggle"
              className="simple-link"
              aria-expanded={stackOpen}
              onClick={() => setStackOpen((value) => !value)}
            >
              {stackOpen ? 'Done' : 'Change'}
            </button>
          </div>
          {stackOpen && (
            <div className="simple-stack-adjust">
              <label className="v2-sr" htmlFor="v2-stack">Stack recipe</label>
              <select id="v2-stack" className="simple-select" value={session.stackId} onChange={(event) => chooseStack(event.target.value)}>
                {STACKS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}{entry.id === recommended ? ' (recommended)' : ''}
                  </option>
                ))}
              </select>
              <span className="simple-hint">{stack.fit}</span>
            </div>
          )}
          <div className="simple-cats" role="tablist" aria-label="Design categories">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'all'}
              className={`simple-cat${category === 'all' ? ' is-on' : ''}`}
              onClick={() => setCategory('all')}
            >
              All <span>{ranked.length}</span>
            </button>
            {CATEGORIES.map((entry) => (
              <button
                key={entry}
                type="button"
                role="tab"
                aria-selected={category === entry}
                className={`simple-cat${category === entry ? ' is-on' : ''}`}
                onClick={() => setCategory(entry)}
              >
                {CATEGORY_LABELS[entry]} <span>{counts[entry]}</span>
              </button>
            ))}
          </div>
          <div className="simple-choice" data-testid="look-choice">
            <span className="simple-micro">Base</span>
            <strong>{card.name}</strong>
            {accent && (
              <>
                <span className="simple-micro">Accent from</span>
                <strong>{accent.name}</strong>
                <button type="button" className="simple-link" onClick={() => toggleAccent(accent.id)}>Clear accent</button>
              </>
            )}
          </div>
          <div className="v2-cards simple-cards" role="radiogroup" aria-label="Design reference library">
            {shown.map((entry, index) => (
              <SimpleCard
                key={entry.card.id}
                card={entry.card}
                reason={entry.reason}
                isBase={session.look.reference === entry.card.id}
                isAccent={session.look.accentFrom === entry.card.id}
                eager={index < 6}
                onPick={() => pickBase(entry.card.id)}
                onAccent={() => toggleAccent(entry.card.id)}
              />
            ))}
          </div>
          <section className="simple-section" aria-labelledby="simple-assume-label">
            <div className="simple-section__head">
              <span className="simple-micro" id="simple-assume-label">Assumptions</span>
              <span className="simple-hint">Edit any line. The summary uses these.</span>
            </div>
            <AssumptionLines
              session={session}
              scopeText={scopeText}
              idPrefix="design"
              onBrief={patchBrief}
              onScope={patchScope}
              onEdit={handleSummaryEdit}
            />
            {tasteOffer && (
              <div className="simple-taste-offer" role="group" aria-label="Add taste line">
                <p className="simple-hint">
                  Add this to your taste? <span className="simple-taste-offer__text">{tasteOffer.text}</span>
                </p>
                <div className="simple-confirm__actions">
                  <button type="button" id="design-taste-add" className="simple-link" onClick={() => void acceptTasteOffer()}>
                    Yes, add
                  </button>
                  <button type="button" id="design-taste-skip" className="simple-link" onClick={() => setTasteOffer(null)}>
                    Not now
                  </button>
                </div>
              </div>
            )}
          </section>
          <div className="simple-actions simple-actions--end">
            <button
              type="button"
              id="simple-to-summary"
              className="v2-btn v2-btn--primary"
              onClick={() => {
                setScreen(3);
                window.scrollTo({ top: 0 });
              }}
            >
              Bring it together
            </button>
          </div>
        </main>
      )}

      {screen === 3 && (
        <main className="simple-main simple-main--summary">
          <section className="simple-intro">
            <h2 className="simple-title simple-title--sm">Bring it together</h2>
            <p className="simple-lede">Check the summary. Edit any assumption. Press Build when it reads right.</p>
          </section>
          <dl className="simple-summary">
            <div className="simple-summary__row">
              <dt>Product</dt>
              <dd>
                <strong>{session.brief.name || 'Your build'}</strong>
                {session.brief.problem && <p>{session.brief.problem}</p>}
              </dd>
            </div>
            <div className="simple-summary__row">
              <dt>Users</dt>
              <dd>{session.brief.users || 'Not set yet.'}</dd>
            </div>
            <div className="simple-summary__row">
              <dt>Scope</dt>
              <dd>{scopeText || scopeFromFunctions(session.functions, session.ownAdds)}</dd>
            </div>
            <div className="simple-summary__row">
              <dt>Design direction</dt>
              <dd>
                <strong>{card.name}</strong>. {card.why}{accent ? ` Accent colour from ${accent.name}.` : ''}
              </dd>
            </div>
            <div className="simple-summary__row">
              <dt>Stack</dt>
              <dd>
                <strong>{stack.name}</strong>. {stack.line} {stack.cost}
                {tasteStack && <p className="simple-taste-note">From your taste: {tasteStack}</p>}
              </dd>
            </div>
            <div className="simple-summary__row">
              <dt>Acceptance checks</dt>
              <dd>
                {runDone.length > 0 ? (
                  <ul className="simple-checks">
                    {runDone.map((label, index) => (
                      <li key={`${index}-${label}`}>{label}</li>
                    ))}
                  </ul>
                ) : (
                  <span>Checks compile when every assumption has a value.</span>
                )}
                {tasteChecks.length > 0 && <p className="simple-taste-note">From your taste: {tasteChecks.join(' ')}</p>}
              </dd>
            </div>
          </dl>
          <section className="simple-section" aria-labelledby="summary-assume-label">
            <div className="simple-section__head">
              <span className="simple-micro" id="summary-assume-label">Assumptions</span>
              <span className="simple-hint">One line each. Edit to change the prompt.</span>
            </div>
            <AssumptionLines
              session={session}
              scopeText={scopeText}
              idPrefix="summary"
              onBrief={patchBrief}
              onScope={patchScope}
              onEdit={handleSummaryEdit}
            />
            {tasteOffer && (
              <div className="simple-taste-offer" role="group" aria-label="Add taste line">
                <p className="simple-hint">
                  Add this to your taste? <span className="simple-taste-offer__text">{tasteOffer.text}</span>
                </p>
                <div className="simple-confirm__actions">
                  <button type="button" id="summary-taste-add" className="simple-link" onClick={() => void acceptTasteOffer()}>
                    Yes, add
                  </button>
                  <button type="button" id="summary-taste-skip" className="simple-link" onClick={() => setTasteOffer(null)}>
                    Not now
                  </button>
                </div>
              </div>
            )}
          </section>
          <div className="simple-check" data-testid="prompt-check">
            {lint && compiled ? (
              <details className="simple-check__details" data-testid="lint-details">
                <summary className="simple-check__summary">
                  <span className={lint.pass ? 'simple-check__ok' : 'simple-check__bad'}>
                    {lint.pass
                      ? 'Prompt check passed'
                      : `Prompt check: ${lint.failed.length} blocking check${lint.failed.length === 1 ? '' : 's'} need${lint.failed.length === 1 ? 's' : ''} a fix`}
                  </span>
                  <span className="simple-check__meta">
                    {lint.checks - lint.failed.length} of {lint.checks} checks, open for details
                  </span>
                </summary>
                <div className="simple-check__body">
                  <ul className="simple-rules" aria-label="Acceptance checks">
                    {lint.rules.map((rule) => (
                      <li key={rule.id} className={`simple-rule ${rule.pass ? 'is-pass' : 'is-fail'}`} data-rule={rule.id}>
                        <details className="simple-rule__details" open={!rule.pass || Boolean(lintFixes[rule.id]) || undefined}>
                          <summary className="simple-rule__head">
                            <span className="simple-rule__name">{rule.name}</span>
                            <span className="simple-rule__state">{rule.pass ? 'PASS' : 'FAIL'}</span>
                          </summary>
                          <div className="simple-rule__body">
                            <p className="simple-rule__detail">{rule.detail}</p>
                            {rule.matched.length > 0 && (
                              <div className="simple-rule__matched">
                                <span className="simple-micro">Matched</span>
                                {rule.matched.slice(0, 4).map((line, index) => (
                                  <code key={`${rule.id}-${index}`}>{line}</code>
                                ))}
                                {rule.matched.length > 4 && <span className="simple-hint">+{rule.matched.length - 4} more</span>}
                              </div>
                            )}
                            {!rule.pass && (
                              <button
                                type="button"
                                className="simple-link"
                                data-fix={rule.id}
                                onClick={() => applyFix(rule.id)}
                              >
                                Fix this check
                              </button>
                            )}
                            {lintFixes[rule.id] && lintFixes[rule.id].length > 0 && (
                              <div className="simple-rule__corrected" data-corrected={rule.id}>
                                <span className="simple-micro">Corrected text</span>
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
                </div>
              </details>
            ) : (
              <div className="simple-check__line">
                {held ? 'Prompt check waits for the missing assumptions.' : 'Prompt check runs when the idea is read.'}
              </div>
            )}
          </div>
          <div className="simple-buildrow">
            <button
              type="button"
              id="simple-build"
              className="v2-btn v2-btn--primary"
              disabled={Boolean(lockReason) || startingRun || !compiled}
              title={lockReason || 'Compile the prompt and start the run'}
              onClick={() => void startRun(true)}
            >
              <Play size={15} strokeWidth={1.5} aria-hidden="true" /> {startingRun ? 'Starting…' : 'Build'}
            </button>
            <button
              type="button"
              id="simple-copy-prompt"
              className="v2-btn v2-btn--ghost"
              disabled={!compiled || Boolean(lockReason)}
              title={lockReason || `Copy the compiled prompt for ${targetName}`}
              onClick={() => void handleCopy('prompt')}
            >
              {copied === 'prompt' ? <Check size={15} strokeWidth={1.5} aria-hidden="true" /> : <Copy size={15} strokeWidth={1.5} aria-hidden="true" />}
              {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
            </button>
            {notice && <span className="simple-status" role="status" aria-live="polite">{notice}</span>}
          </div>
          {compiled && lockReason && (
            <p className="simple-lock" role="status" data-testid="copy-lock">{lockReason}</p>
          )}
          <div className="simple-cli">
            <span className="simple-micro">CLI</span>
            <code id="v4-cli-line">{cli || 'The CLI line appears when the idea is read.'}</code>
            <label className="simple-cli__tool" htmlFor="v2-tool">
              <span className="v2-sr">Coding CLI</span>
              <select
                id="v2-tool"
                value={session.build.tool}
                onChange={(event) => {
                  const tool = event.target.value as ToolId;
                  setSession((prev) => ({ ...prev, build: { ...prev.build, tool }, updatedAt: new Date().toISOString() }));
                  resetRun();
                }}
              >
                {TOOL_ORDER.filter((id) => TOOL_IDS.includes(id)).map((id) => (
                  <option key={id} value={id}>
                    {id === 'opencode' ? 'OpenCode (first)' : TOOL_LABELS[id]}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              id="simple-copy-cli"
              className="simple-link"
              disabled={!cli || Boolean(lockReason)}
              onClick={() => void handleCopy('cli')}
            >
              {copied === 'cli' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </main>
      )}

      {screen === 4 && run && (
        <main className="simple-main simple-main--run">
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
            onRestart={() => void startRun(false)}
            panelRef={runRef}
          />
        </main>
      )}
    </div>
  );
}
