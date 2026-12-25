import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Check, Copy, Mic, Play, RotateCcw, X } from 'lucide-react';
import { copyText } from '../engine/download.ts';
import { emptySession, TOOL_IDS, TOOL_LABELS, type Session, type ToolId } from '../v3/schema.ts';
import { recommendStack } from '../v3/stacks.ts';
import { cliCommand, compileV2 } from './compileV2.ts';
import type { SourceKind } from './contracts.ts';
import { inferLocal, inferWithFreeLane, questionsFor, sessionFromInfer } from './infer.ts';
import { fixSessionForRule, lintPrompt } from './lint.ts';
import { LIBRARY } from './library.ts';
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
  authorLabel,
  emptyTeamStandards,
  hasTeamStandards,
  normalizeTeamStandards,
  resolveTeamStack,
  teamStackOptions,
  TEAM_EXPORT_FILE,
  TEAM_RULE_LIBRARY,
  type TeamImportPreview,
  type TeamStandards,
} from './team.ts';
import {
  marketplaceAddsLine,
  marketplaceEmptyLine,
  marketplaceParseErrorLine,
  previewHasUsableItems,
  type InstalledMarketplacePack,
  type MarketplacePack,
} from './marketplace.ts';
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
import {
  cleanupTranscript,
  getSpeechRecognitionCtor,
  readVoiceHidden,
  readVoiceUsed,
  saveVoiceHidden,
  saveVoiceUsed,
  type VoiceRecognitionLike,
} from './voice.ts';
import { advanceRun, buildRun, doneCount, percentDone, runAgents, runStill, type RunState, type RunStill } from './run.ts';
import { startRunThroughAdapter } from './runAdapter.ts';
import './v2.css';

const TOOL_ORDER: ToolId[] = ['opencode', 'claude', 'codex', 'freebuff', 'chat'];

interface PackPreviewMeta {
  id?: string;
  file?: string;
  source: 'seed' | 'file';
  fallbackName: string;
}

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
  sharedBy,
  onPick,
  onAccent,
}: {
  card: DesignCard;
  reason: string;
  isBase: boolean;
  isAccent: boolean;
  eager: boolean;
  sharedBy?: string;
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
        aria-label={`${card.name}, ${card.category}. ${card.why}${sharedBy ? ` Shared from ${sharedBy}.` : ''}`}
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
          {sharedBy && <span className="v2-card__badge v2-card__badge--shared">Shared from {sharedBy}</span>}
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

function TeamPreviewPanel({
  preview,
  pack,
  authorAsk,
  onAuthorAsk,
  onApply,
  onCancel,
}: {
  preview: TeamImportPreview;
  pack?: PackPreviewMeta;
  authorAsk: string;
  onAuthorAsk: (value: string) => void;
  onApply: () => void;
  onCancel: () => void;
}) {
  const title = pack ? 'Pack preview' : 'Import preview';
  return (
    <div className="simple-team-preview" data-testid="team-preview" data-market-preview={pack ? 'true' : 'false'}>
      <span className="simple-micro">{title}</span>
      {pack && (
        <p className="simple-hint">
          {preview.name || pack.fallbackName}{preview.description ? `: ${preview.description}` : ''}
        </p>
      )}
      <p className="simple-hint">
        From {preview.incoming.author ? authorLabel(preview.incoming.author) : 'no author'}
        {preview.incoming.date ? `, ${preview.incoming.date}` : ''}. Nothing changes until you {pack ? 'install' : 'apply'}.
      </p>
      <ul className="simple-team__list">
        {preview.incoming.stackDefaults.map((entry) => (
          <li key={`preview-stack-${entry.name}`}>
            <span>Stack default: {entry.name} ({entry.stackId})</span>
            <span className="simple-team__from">from {authorLabel(entry.author)}</span>
          </li>
        ))}
        {preview.incoming.referenceCards.map((entry) => (
          <li key={`preview-card-${entry.id}`}>
            <span>Reference card: {entry.name}</span>
            <span className="simple-team__from">from {authorLabel(entry.author)}</span>
          </li>
        ))}
        {preview.incoming.hardRules.map((entry) => (
          <li key={`preview-rule-${entry.id}`}>
            <span>Hard rule: {entry.text}</span>
            <span className="simple-team__from">from {authorLabel(entry.author)}</span>
          </li>
        ))}
      </ul>
      {preview.warnings.map((warning) => (
        <p key={warning} className="simple-hint simple-team__warn">{warning}</p>
      ))}
      {preview.events.length > 0 && (
        <ul className="simple-team__events" aria-label="Merge preview">
          {preview.events.map((event, index) => (
            <li key={`preview-event-${index}`} data-kind={event.kind}>{event.text}</li>
          ))}
        </ul>
      )}
      {preview.authorMissing && (
        <label className="simple-field" htmlFor="simple-team-author-ask">
          <span>No author in this file. Type a name to import</span>
          <input
            id="simple-team-author-ask"
            type="text"
            maxLength={80}
            value={authorAsk}
            onChange={(event) => onAuthorAsk(event.target.value)}
          />
        </label>
      )}
      <div className="simple-confirm__actions">
        <button
          type="button"
          id="simple-team-apply"
          className="simple-link"
          disabled={preview.authorMissing && authorAsk.trim().length === 0}
          onClick={onApply}
        >
          {pack ? 'Install pack' : 'Apply team standards'}
        </button>
        <button type="button" id="simple-team-cancel" className="simple-link" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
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
  const [seeAllOpen, setSeeAllOpen] = useState(false);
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
  const [team, setTeam] = useState<TeamStandards>(() => emptyTeamStandards());
  const [teamNotice, setTeamNotice] = useState('');
  const [teamError, setTeamError] = useState('');
  const [teamPreview, setTeamPreview] = useState<{ content: string; preview: TeamImportPreview; pack?: PackPreviewMeta } | null>(null);
  const [teamAuthorAsk, setTeamAuthorAsk] = useState('');
  const [confirmRemoveTeam, setConfirmRemoveTeam] = useState(false);
  const [teamShareOpen, setTeamShareOpen] = useState(false);
  const [shareAuthor, setShareAuthor] = useState('');
  const [shareStacks, setShareStacks] = useState<Record<string, boolean>>({});
  const [shareCards, setShareCards] = useState<Record<string, boolean>>({});
  const [shareRules, setShareRules] = useState<Record<string, boolean>>({});
  const [marketPacks, setMarketPacks] = useState<MarketplacePack[]>([]);
  const [marketInstalled, setMarketInstalled] = useState<InstalledMarketplacePack[]>([]);
  const [marketNotice, setMarketNotice] = useState('');
  const [marketError, setMarketError] = useState('');
  const teamFileRef = useRef<HTMLInputElement | null>(null);
  const marketFileRef = useRef<HTMLInputElement | null>(null);
  const ideaRef = useRef<HTMLTextAreaElement | null>(null);
  const voiceRecRef = useRef<VoiceRecognitionLike | null>(null);
  const voiceFinalRef = useRef('');
  const voiceInterimRef = useRef('');
  const voiceErrorRef = useRef('');
  const voiceSuppressRef = useRef(false);
  const runRef = useRef<HTMLElement | null>(null);
  const copyTimer = useRef<number | null>(null);
  const skillQueue = useRef<Promise<void>>(Promise.resolve());
  const [voiceSupported] = useState(() => Boolean(getSpeechRecognitionCtor()));
  const [voiceHidden, setVoiceHiddenState] = useState(() => readVoiceHidden());
  const [voiceUsed, setVoiceUsed] = useState(() => readVoiceUsed());
  const [voiceState, setVoiceState] = useState<'idle' | 'listening'>('idle');
  const [liveVoice, setLiveVoice] = useState('');
  const [voiceError, setVoiceError] = useState<'' | 'denied' | 'unavailable' | 'other'>('');
  const [voiceNotice, setVoiceNotice] = useState('');
  const [voiceUndo, setVoiceUndo] = useState<{ raw: string; cleaned: string } | null>(null);
  const [voicePasteOpen, setVoicePasteOpen] = useState(false);
  const [voicePasteText, setVoicePasteText] = useState('');

  const dial = effectiveDial(skill, time);
  const questions = useMemo(
    () => (ready ? questionsFor(session.brief, scopeFromFunctions(session.functions, session.ownAdds)) : []),
    [ready, session.brief, session.functions, session.ownAdds],
  );
  const ideaCategory = useMemo(() => guessCategory(raw), [raw]);
  const stackOptions = useMemo(() => teamStackOptions(team), [team]);
  const stackIds = useMemo(() => stackOptions.map((entry) => entry.id), [stackOptions]);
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

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const response = await fetch('/api/team', { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as { ok?: boolean; team?: unknown };
        if (alive && data.ok && data.team) setTeam(normalizeTeamStandards(data.team));
      } catch {
        // No local endpoint: keep an empty team state for this session.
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
        const response = await fetch('/api/marketplace', { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as { ok?: boolean; packs?: unknown; installed?: unknown };
        if (alive && data.ok) {
          if (Array.isArray(data.packs)) setMarketPacks(data.packs as MarketplacePack[]);
          if (Array.isArray(data.installed)) setMarketInstalled(data.installed as InstalledMarketplacePack[]);
        }
      } catch {
        // No local endpoint: keep the marketplace list empty for this session.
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

  useEffect(() => {
    if (screen === 1 || !voiceRecRef.current) return;
    voiceSuppressRef.current = true;
    try {
      if (voiceRecRef.current.abort) voiceRecRef.current.abort();
      else voiceRecRef.current.stop();
    } catch {
      // Recognition can already be closed. Nothing to do.
    }
    voiceRecRef.current = null;
    setVoiceState('idle');
    setLiveVoice('');
  }, [screen]);

  useEffect(
    () => () => {
      voiceSuppressRef.current = true;
      try {
        if (voiceRecRef.current?.abort) voiceRecRef.current.abort();
        else voiceRecRef.current?.stop();
      } catch {
        // Recognition can already be closed. Nothing to do.
      }
    },
    [],
  );

  const compiled = useMemo(
    () => (ready && questions.length === 0 ? compileV2(session, dial, taste, team) : null),
    [session, dial, ready, questions.length, taste, team],
  );
  const card = cardById(session.look.reference);
  const accent = session.look.accentFrom && session.look.accentFrom !== card.id ? cardById(session.look.accentFrom) : null;
  const resolvedStack = resolveTeamStack(session.stackId, team);
  const stack = { ...resolvedStack.base, name: resolvedStack.name };
  const ruleRecommended = recommendStack(session.functions, raw);
  const recommended = learnedStack ? learnedStack.id : ruleRecommended;
  const recommendedStack = resolveTeamStack(recommended, team);
  const stackLearn = stackLearnedReason(learning, session.stackId, ideaCategory);
  const ranked = useMemo(
    () => (ready ? rankLibrary(raw, session.functions, undefined, learning, taste, team) : []),
    [ready, raw, session.functions, learning, taste, team],
  );
  const tasteStack = tasteStackLine(taste);
  const tasteChecks = tasteAcceptanceLines(taste);
  const teamItemCount = team.stackDefaults.length + team.referenceCards.length + team.hardRules.length;
  const marketTotalCount = marketPacks.length + marketInstalled.filter((pack) => !marketPacks.some((seed) => seed.id === pack.id)).length;
  const shown = useMemo(() => {
    if (!ready) return [];
    return ranked.map((entry) => {
      const signals = [
        entry.sharedBy ? `shared from ${entry.sharedBy}` : '',
        entry.tasteReason,
        entry.learnedReason,
      ].filter(Boolean);
      return {
        ...entry,
        card: cardById(entry.card.id),
        reason: signals.length > 0 ? signals.slice(0, 2).join(', ') : entry.reasons[0] || `${entry.card.category} fit`,
      };
    });
  }, [ready, ranked]);
  const lint = useMemo(() => {
    if (!compiled) return null;
    return lintPrompt(compiled.prompt, { cardName: card.name, stackName: stack.name, team });
  }, [compiled, card.name, stack.name, team]);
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
  const runDone = useMemo(
    () => (compiled ? buildRun(session, compiled, 'local', undefined, undefined, team).done.map((item) => item.label) : []),
    [session, compiled, team],
  );

  const resetRun = () => {
    setRun(null);
    setRunNote('');
    setRunError('');
  };

  useEffect(() => {
    if (!run || run.status !== 'running' || !compiled) return;
    const timer = window.setTimeout(() => {
      setRun((prev) => (prev ? advanceRun(prev, { type: 'tick' }, session, compiled, new Date(), team) : prev));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [run, session, compiled, team]);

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

  const previewTeamFile = async (file: File) => {
    setTeamError('');
    setTeamNotice('');
    setConfirmRemoveTeam(false);
    try {
      const content = await file.text();
      const response = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'preview', content }),
      });
      const data = (await response.json()) as { ok?: boolean; reason?: string; preview?: TeamImportPreview };
      if (!response.ok || !data.ok || !data.preview) {
        setTeamPreview(null);
        setTeamError(data.reason || 'Could not read that file.');
        return;
      }
      setTeamPreview({ content, preview: data.preview });
      setTeamAuthorAsk('');
    } catch {
      setTeamPreview(null);
      setTeamError('Could not read that file.');
    }
  };

  const cancelTeamPreview = () => {
    setTeamPreview(null);
    setTeamAuthorAsk('');
    setTeamError('');
    setMarketError('');
  };

  const previewMarketPack = async (pack: MarketplacePack) => {
    setMarketError('');
    setMarketNotice('');
    setTeamError('');
    setTeamNotice('');
    setConfirmRemoveTeam(false);
    if (!pack.content) {
      setTeamPreview(null);
      setMarketError(marketplaceParseErrorLine(pack.name, 'the seed file could not be read'));
      return;
    }
    try {
      const response = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'preview', content: pack.content }),
      });
      const data = (await response.json()) as { ok?: boolean; reason?: string; preview?: TeamImportPreview };
      if (!response.ok || !data.ok || !data.preview) {
        setTeamPreview(null);
        setMarketError(marketplaceParseErrorLine(pack.name, data.reason || 'the file could not be read'));
        return;
      }
      if (!previewHasUsableItems(data.preview)) {
        setTeamPreview(null);
        setMarketError(marketplaceEmptyLine(data.preview.name || pack.name));
        return;
      }
      setTeamPreview({
        content: pack.content,
        preview: data.preview,
        pack: { id: pack.id, file: pack.file, source: 'seed', fallbackName: pack.name },
      });
      setTeamAuthorAsk('');
    } catch {
      setTeamPreview(null);
      setMarketError(marketplaceParseErrorLine(pack.name, 'the file could not be read'));
    }
  };

  const previewMarketBundleFile = async (file: File) => {
    setMarketError('');
    setMarketNotice('');
    setTeamError('');
    setTeamNotice('');
    setConfirmRemoveTeam(false);
    setTeamPreview(null);
    const fallback = file.name.replace(/\.json$/i, '') || file.name || 'bundle';
    try {
      const content = await file.text();
      const response = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'preview', content }),
      });
      const data = (await response.json()) as { ok?: boolean; reason?: string; preview?: TeamImportPreview };
      if (!response.ok || !data.ok || !data.preview) {
        setMarketError(marketplaceParseErrorLine(fallback, data.reason || 'the file could not be read'));
        return;
      }
      if (!previewHasUsableItems(data.preview)) {
        setMarketError(marketplaceEmptyLine(data.preview.name || fallback));
        return;
      }
      setTeamPreview({
        content,
        preview: data.preview,
        pack: { source: 'file', file: file.name, fallbackName: data.preview.name || fallback },
      });
      setTeamAuthorAsk('');
    } catch {
      setMarketError(marketplaceParseErrorLine(fallback, 'the file could not be read'));
    }
  };

  const uninstallMarketPack = async (pack: InstalledMarketplacePack) => {
    setMarketError('');
    setMarketNotice('');
    setTeamError('');
    try {
      const response = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'uninstall', packId: pack.id }),
      });
      const data = (await response.json()) as { ok?: boolean; reason?: string; team?: unknown; installed?: unknown };
      if (!response.ok || !data.ok) {
        setMarketError(data.reason || `Could not uninstall ${pack.name}: that pack is not installed.`);
        return;
      }
      setTeam(normalizeTeamStandards(data.team ?? emptyTeamStandards()));
      setMarketInstalled(Array.isArray(data.installed) ? (data.installed as InstalledMarketplacePack[]) : []);
      setMarketNotice(`Uninstalled ${pack.name}. Other packs and personal items stay.`);
      if (teamPreview?.pack?.id === pack.id) setTeamPreview(null);
    } catch {
      setMarketError(`Could not uninstall ${pack.name}: the local file could not be read. Nothing was applied.`);
    }
  };

  const applyTeamPreview = async () => {
    if (!teamPreview) return;
    if (teamPreview.preview.authorMissing && teamAuthorAsk.trim().length === 0) {
      setTeamError('Type an author name for this file.');
      return;
    }
    setTeamError('');
    setMarketError('');
    const pack = teamPreview.pack;
    try {
      const response = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'import', content: teamPreview.content, author: teamAuthorAsk.trim() }),
      });
      const data = (await response.json()) as { ok?: boolean; reason?: string; team?: unknown; events?: unknown[] };
      if (!response.ok || !data.ok || !data.team) {
        setTeamError(data.reason || 'Could not load that file.');
        return;
      }
      setTeam(normalizeTeamStandards(data.team));
      const count = Array.isArray(data.events) ? data.events.length : 0;
      if (pack) {
        const record = await fetch('/api/marketplace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'record',
            content: teamPreview.content,
            author: teamAuthorAsk.trim(),
            fallbackName: pack.fallbackName,
            source: pack.source,
            file: pack.file,
            id: pack.id,
          }),
        });
        const recordData = (await record.json()) as {
          ok?: boolean;
          reason?: string;
          pack?: InstalledMarketplacePack;
          installed?: unknown;
        };
        if (!record.ok || !recordData.ok) {
          setMarketError(recordData.reason || `Could not install ${pack.fallbackName}. Nothing was applied.`);
          setTeamPreview(null);
          setTeamAuthorAsk('');
          return;
        }
        setMarketInstalled(Array.isArray(recordData.installed) ? (recordData.installed as InstalledMarketplacePack[]) : []);
        const packName = recordData.pack?.name || pack.fallbackName;
        setMarketNotice(`Installed ${packName}. ${count} merge action${count === 1 ? '' : 's'}.`);
        setTeamNotice('');
      } else {
        setTeamNotice(`Team standards loaded. ${count} merge action${count === 1 ? '' : 's'}.`);
      }
      setTeamPreview(null);
      setTeamAuthorAsk('');
      setConfirmRemoveTeam(false);
    } catch {
      setTeamError('Could not load that file.');
    }
  };

  const removeTeamStandards = async () => {
    setTeamError('');
    try {
      const response = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove' }),
      });
      const data = (await response.json()) as { ok?: boolean; team?: unknown };
      if (!response.ok || !data.ok) {
        setTeamError('Could not remove team standards.');
        return;
      }
      setTeam(normalizeTeamStandards(data.team ?? emptyTeamStandards()));
    } catch {
      setTeam(emptyTeamStandards());
    }
    setMarketInstalled([]);
    setConfirmRemoveTeam(false);
    setTeamPreview(null);
    setTeamShareOpen(false);
    setTeamAuthorAsk('');
    setTeamNotice('Team standards removed. Taste and learning stay.');
  };

  const writeTeamShare = async () => {
    const author = shareAuthor.trim();
    if (!author) {
      setTeamError('Add an author name to share.');
      return;
    }
    const stackDefaults = stackOptions
      .filter((option) => Boolean(shareStacks[option.id]))
      .map((option) => ({ name: option.name, stackId: option.stackId }));
    const referenceCards = LIBRARY.filter((entry) => Boolean(shareCards[entry.id])).map((entry) => ({ id: entry.id, name: entry.name }));
    const hardRules = TEAM_RULE_LIBRARY.filter((rule) => Boolean(shareRules[rule.id])).map((rule) => ({ id: rule.id, text: rule.text }));
    if (stackDefaults.length + referenceCards.length + hardRules.length === 0) {
      setTeamError('Choose at least one item to share.');
      return;
    }
    setTeamError('');
    try {
      const response = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'export', author, stackDefaults, referenceCards, hardRules }),
      });
      const data = (await response.json()) as { ok?: boolean; reason?: string; file?: string; bytes?: number };
      if (!response.ok || !data.ok) {
        setTeamError(data.reason || 'Could not write the share file.');
        return;
      }
      setTeamNotice(`Wrote ${data.file || TEAM_EXPORT_FILE} to the project root. Share it like any file.`);
      setTeamShareOpen(false);
    } catch {
      setTeamError('Could not write the share file.');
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
    const learnedTopCard = rankLibrary(raw, next.functions, undefined, learning, taste, team)[0]?.card.id;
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
    setSeeAllOpen(false);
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
    setSession((prev) => applyScope(prev, value, team));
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
    const after = compileV2(fix.session, dial, taste, team);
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

  const applyIdeaTranscript = (rawInput: string) => {
    const rawText = rawInput.replace(/\s+/g, ' ').trim();
    if (!rawText) {
      setVoiceNotice('No speech heard. Typing still works.');
      setVoiceState('idle');
      setLiveVoice('');
      return;
    }
    const cleaned = cleanupTranscript(rawText);
    const next = cleaned || rawText;
    setVoiceUndo({ raw: rawText, cleaned: next });
    setRaw(next);
    setError('');
    setVoiceNotice('');
    setVoiceState('idle');
    setLiveVoice('');
    window.setTimeout(() => ideaRef.current?.focus(), 0);
  };

  const startVoice = () => {
    if (!voiceSupported || voiceHidden || voiceState === 'listening') return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('unavailable');
      return;
    }
    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      voiceFinalRef.current = '';
      voiceInterimRef.current = '';
      voiceErrorRef.current = '';
      voiceSuppressRef.current = false;
      setLiveVoice('');
      setVoiceError('');
      setVoiceNotice('');
      setVoiceUndo(null);
      setVoiceState('listening');
      setVoiceUsed(true);
      saveVoiceUsed();
      rec.onstart = () => {
        setVoiceState('listening');
      };
      rec.onresult = (event) => {
        let finals = voiceFinalRef.current;
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const piece = result?.[0]?.transcript ?? '';
          if (result.isFinal) finals += piece;
          else interim += piece;
        }
        voiceFinalRef.current = finals;
        voiceInterimRef.current = interim;
        setLiveVoice(`${finals}${interim}`.replace(/\s+/g, ' ').trim());
      };
      rec.onerror = (event) => {
        const code = event?.error ?? '';
        if (code === 'aborted') return;
        setVoiceState('idle');
        setLiveVoice('');
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          voiceErrorRef.current = 'denied';
          setVoiceError('denied');
        } else if (code === 'audio-capture' || code === 'language-not-supported') {
          voiceErrorRef.current = 'unavailable';
          setVoiceError('unavailable');
        } else if (code === 'no-speech') {
          voiceErrorRef.current = 'none';
          setVoiceNotice('No speech heard. Typing still works.');
        } else {
          voiceErrorRef.current = 'other';
          setVoiceError('other');
        }
      };
      rec.onend = () => {
        voiceRecRef.current = null;
        setVoiceState('idle');
        setLiveVoice('');
        const rawText = `${voiceFinalRef.current}${voiceInterimRef.current}`.replace(/\s+/g, ' ').trim();
        voiceFinalRef.current = '';
        voiceInterimRef.current = '';
        if (voiceSuppressRef.current) {
          voiceSuppressRef.current = false;
          return;
        }
        const error = voiceErrorRef.current;
        voiceErrorRef.current = '';
        if (error === 'denied' || error === 'unavailable' || error === 'other' || error === 'none') return;
        if (rawText) applyIdeaTranscript(rawText);
        else setVoiceNotice('No speech heard. Typing still works.');
      };
      voiceRecRef.current = rec;
      rec.start();
    } catch {
      voiceRecRef.current = null;
      setVoiceState('idle');
      setLiveVoice('');
      setVoiceError('other');
    }
  };

  const stopVoice = () => {
    const rec = voiceRecRef.current;
    if (!rec) {
      setVoiceState('idle');
      setLiveVoice('');
      return;
    }
    try {
      rec.stop();
    } catch {
      try {
        rec.abort?.();
      } catch {
        // Recognition can already be closed. Nothing to do.
      }
      setVoiceState('idle');
      setLiveVoice('');
    }
  };

  const hideVoiceForever = () => {
    voiceSuppressRef.current = true;
    const rec = voiceRecRef.current;
    voiceRecRef.current = null;
    if (rec) {
      try {
        if (rec.abort) rec.abort();
        else rec.stop();
      } catch {
        // Recognition can already be closed. Nothing to do.
      }
    }
    setVoiceState('idle');
    setLiveVoice('');
    setVoiceError('');
    setVoiceNotice('');
    saveVoiceHidden();
    setVoiceHiddenState(true);
  };

  const undoVoiceCleanup = () => {
    if (!voiceUndo) return;
    setRaw(voiceUndo.raw);
    setVoiceUndo(null);
    setVoiceNotice('Undo restored the transcript.');
    ideaRef.current?.focus();
  };

  const toggleVoicePaste = () => {
    setVoicePasteOpen((value) => !value);
    setVoicePasteText('');
    setVoiceNotice('');
  };

  const usePastedTranscript = () => {
    const pasted = voicePasteText.trim();
    if (!pasted) {
      setVoiceNotice('Add a transcript first.');
      return;
    }
    applyIdeaTranscript(pasted);
    setVoicePasteOpen(false);
    setVoicePasteText('');
  };

  const startRun = async (goToRun = true) => {
    if (!compiled || lockReason || startingRun) return;
    setStartingRun(true);
    setRunError('');
    setRunNote('');
    if (goToRun) void copyText(compiled.prompt).catch(() => false);
    const built = await startRunThroughAdapter(session, compiled, fetch, team);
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
    setRun(advanceRun(run, { type: 'accept' }, session, compiled, new Date(), team));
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
    setRun(advanceRun(run, { type: 'send-back', note }, session, compiled, new Date(), team));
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
          <div className="simple-idea-row">
            <textarea
              ref={ideaRef}
              id="v2-idea"
              className="simple-idea"
              rows={5}
              maxLength={20000}
              value={raw}
              autoFocus
              onChange={(event) => {
                setRaw(event.target.value);
                setError('');
                setVoiceUndo(null);
                setVoiceNotice('');
              }}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault();
                  void showDesigns();
                }
              }}
            />
            {voiceSupported && !voiceHidden && voiceError !== 'denied' && voiceError !== 'unavailable' && (
              <button
                type="button"
                id="simple-voice-mic"
                className={`simple-voice-mic${voiceState === 'listening' ? ' is-listening' : ''}`}
                aria-label={voiceState === 'listening' ? 'Listening. Stop voice input' : 'Speak your idea'}
                aria-pressed={voiceState === 'listening'}
                title={voiceState === 'listening' ? 'Listening' : 'Speak your idea'}
                onClick={() => {
                  if (voiceState === 'listening') stopVoice();
                  else startVoice();
                }}
              >
                <Mic size={18} strokeWidth={1.6} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="simple-voice" data-testid="voice-area">
            {voiceState === 'listening' && (
              <div className="simple-voice__live" data-testid="voice-live" aria-live="polite">
                <span className="simple-micro">Listening</span>
                <p>{liveVoice || 'Speak now.'}</p>
                <button type="button" id="simple-voice-stop" className="simple-link" onClick={stopVoice}>
                  Stop
                </button>
              </div>
            )}
            {!voiceSupported && !voiceHidden && (
              <p className="simple-voice__note" data-testid="voice-unsupported">
                Typing works. The mic is off because this browser has no speech recognition.
              </p>
            )}
            {voiceSupported && !voiceHidden && voiceError === 'denied' && (
              <p className="simple-voice__note" data-testid="voice-denied">
                Typing works. The mic is off because microphone access was denied.
              </p>
            )}
            {voiceSupported && !voiceHidden && voiceError === 'unavailable' && (
              <p className="simple-voice__note" data-testid="voice-unavailable">
                Typing works. The mic is off because no microphone is available.
              </p>
            )}
            {voiceSupported && !voiceHidden && voiceError === 'other' && (
              <p className="simple-voice__note" data-testid="voice-error">
                Typing works. Voice stopped because the mic could not start.
              </p>
            )}
            {voiceNotice && (
              <p className="simple-voice__note" role="status">{voiceNotice}</p>
            )}
            {voiceUndo && (
              <p className="simple-voice__cleaned" data-testid="voice-cleaned">
                <span className="simple-micro">Cleaned</span>
                <button type="button" id="simple-voice-undo" className="simple-link" onClick={undoVoiceCleanup}>
                  Undo
                </button>
              </p>
            )}
            {voiceUsed && !voiceHidden && voiceSupported && voiceError !== 'denied' && voiceError !== 'unavailable' && (
              <div className="simple-voice__disclosure" data-testid="voice-disclosure">
                <p>Your browser's speech service may send audio to the browser maker's servers. Typing stays on this device.</p>
                <button type="button" id="simple-voice-hide" className="simple-link" onClick={hideVoiceForever}>
                  Do not use voice again
                </button>
              </div>
            )}
            {voicePasteOpen && (
              <div className="simple-voice__paste" data-testid="voice-paste">
                <label className="simple-micro" htmlFor="simple-voice-paste-input">Paste or type a transcript</label>
                <textarea
                  id="simple-voice-paste-input"
                  rows={3}
                  maxLength={20000}
                  value={voicePasteText}
                  onChange={(event) => {
                    setVoicePasteText(event.target.value);
                    setVoiceNotice('');
                  }}
                />
                <div className="simple-voice__row">
                  <button
                    type="button"
                    id="simple-voice-paste-use"
                    className="simple-link"
                    disabled={voicePasteText.trim().length === 0}
                    onClick={usePastedTranscript}
                  >
                    Use transcript
                  </button>
                  <button
                    type="button"
                    id="simple-voice-paste-close"
                    className="simple-link"
                    onClick={() => {
                      setVoicePasteOpen(false);
                      setVoicePasteText('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            <div className="simple-voice__row">
              <button type="button" id="simple-voice-paste" className="simple-link" onClick={toggleVoicePaste}>
                {voicePasteOpen ? 'Close transcript box' : 'Paste a transcript'}
              </button>
            </div>
          </div>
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
                  <option value="">Recommended ({recommendedStack.name})</option>
                  {stackOptions.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                                                {entry.name}{entry.team ? ` (from ${authorLabel(entry.team.author)})` : ''}
                        </option>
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
              <details className="simple-fold" id="simple-team-fold" data-testid="team-fold">
                <summary>
                  <span>Team standards <span className="simple-fold__count">({teamItemCount} {teamItemCount === 1 ? 'item' : 'items'})</span></span>
                </summary>
                <div className="simple-fold__body">
              <div className="simple-team" data-testid="team-section">
                <p className="simple-hint">Shared stacks, reference cards and hard rules from .vortex/team.json. Local files only.</p>
                {hasTeamStandards(team) ? (
                  <>
                    <p className="simple-hint">File author: {authorLabel(team.author)}{team.date ? `, ${team.date}` : ''}</p>
                    <ul className="simple-team__list" aria-label="Loaded team standards">
                      {team.stackDefaults.map((entry) => (
                        <li key={`team-stack-${entry.name}`}>
                          <span>Stack default: {entry.name} ({entry.stackId})</span>
                          <span className="simple-team__from">from {authorLabel(entry.author)}</span>
                        </li>
                      ))}
                      {team.referenceCards.map((entry) => (
                        <li key={`team-card-${entry.id}`}>
                          <span>Reference card: {entry.name}</span>
                          <span className="simple-team__from">from {authorLabel(entry.author)}</span>
                        </li>
                      ))}
                      {team.hardRules.map((entry) => (
                        <li key={`team-rule-line-${entry.id}`}>
                          <span>Hard rule: {entry.text}</span>
                          <span className="simple-team__from">from {authorLabel(entry.author)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="simple-hint" data-testid="team-empty">No team standards loaded.</p>
                )}
                <div className="simple-team__actions">
                  <button
                    type="button"
                    id="simple-team-share"
                    className="simple-link"
                    onClick={() => {
                      setTeamShareOpen((value) => !value);
                      setTeamPreview(null);
                      setTeamError('');
                      setTeamNotice('');
                      setConfirmRemoveTeam(false);
                    }}
                  >
                    {teamShareOpen ? 'Close share builder' : 'Share team standards'}
                  </button>
                  <button
                    type="button"
                    id="simple-team-load"
                    className="simple-link"
                    onClick={() => teamFileRef.current?.click()}
                  >
                    Load team standards
                  </button>
                  <input
                    ref={teamFileRef}
                    id="simple-team-file"
                    className="simple-team__file"
                    type="file"
                    accept="application/json,.json"
                    aria-label="Load team standards file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void previewTeamFile(file);
                      event.currentTarget.value = '';
                    }}
                  />
                  {hasTeamStandards(team) && (
                    <button
                      type="button"
                      id="simple-team-remove"
                      className="simple-link"
                      onClick={() => {
                        setConfirmRemoveTeam(true);
                        setTeamNotice('');
                        setTeamError('');
                      }}
                    >
                      Remove team standards
                    </button>
                  )}
                </div>
                {confirmRemoveTeam && (
                  <div className="simple-confirm" role="group" aria-label="Remove team standards">
                    <p className="simple-hint">Remove team standards? Personal taste and learning stay.</p>
                    <div className="simple-confirm__actions">
                      <button type="button" id="simple-team-remove-yes" className="simple-link" onClick={() => void removeTeamStandards()}>
                        Yes, remove
                      </button>
                      <button type="button" id="simple-team-remove-no" className="simple-link" onClick={() => setConfirmRemoveTeam(false)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
                {teamError && <p className="simple-hint simple-team__error" role="alert">{teamError}</p>}
                {teamNotice && <p className="simple-hint" role="status">{teamNotice}</p>}
                {teamPreview && !teamPreview.pack && (
                  <TeamPreviewPanel
                    preview={teamPreview.preview}
                    authorAsk={teamAuthorAsk}
                    onAuthorAsk={(value) => {
                      setTeamAuthorAsk(value);
                      setTeamError('');
                    }}
                    onApply={() => void applyTeamPreview()}
                    onCancel={cancelTeamPreview}
                  />
                )}
                {teamShareOpen && (
                  <div className="simple-team-share" data-testid="team-share">
                    <span className="simple-micro">Share team standards</span>
                    <p className="simple-hint">Choose what to share. This writes {TEAM_EXPORT_FILE} in the project root. Taste lines never go in the file.</p>
                    <label className="simple-field" htmlFor="simple-share-author">
                      <span>Author name for this share</span>
                      <input
                        id="simple-share-author"
                        type="text"
                        maxLength={80}
                        value={shareAuthor}
                        onChange={(event) => {
                          setShareAuthor(event.target.value);
                          setTeamError('');
                        }}
                      />
                    </label>
                    <fieldset className="simple-team__fieldset">
                      <legend className="simple-micro">Stack defaults</legend>
                      {stackOptions.map((option) => (
                        <label key={`share-stack-${option.id}`} className="simple-team__check">
                          <input
                            type="checkbox"
                            data-share-stack={option.id}
                            checked={Boolean(shareStacks[option.id])}
                            onChange={(event) => setShareStacks((prev) => ({ ...prev, [option.id]: event.target.checked }))}
                          />
                          <span>{option.name}{option.team ? ` (from ${authorLabel(option.team.author)})` : ''}</span>
                        </label>
                      ))}
                    </fieldset>
                    <fieldset className="simple-team__fieldset">
                      <legend className="simple-micro">Reference cards</legend>
                      <div className="simple-team__picklist">
                        {LIBRARY.map((entry) => (
                          <label key={`share-card-${entry.id}`} className="simple-team__check">
                            <input
                              type="checkbox"
                              data-share-card={entry.id}
                              checked={Boolean(shareCards[entry.id])}
                              onChange={(event) => setShareCards((prev) => ({ ...prev, [entry.id]: event.target.checked }))}
                            />
                            <span>{entry.name}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset className="simple-team__fieldset">
                      <legend className="simple-micro">Hard rules</legend>
                      {TEAM_RULE_LIBRARY.map((rule) => (
                        <label key={`share-rule-${rule.id}`} className="simple-team__check">
                          <input
                            type="checkbox"
                            data-share-rule={rule.id}
                            checked={Boolean(shareRules[rule.id])}
                            onChange={(event) => setShareRules((prev) => ({ ...prev, [rule.id]: event.target.checked }))}
                          />
                          <span>{rule.text}</span>
                        </label>
                      ))}
                    </fieldset>
                    <button type="button" id="simple-share-write" className="simple-link" onClick={() => void writeTeamShare()}>
                      Write {TEAM_EXPORT_FILE}
                    </button>
                  </div>
                )}
              </div>
                </div>
              </details>
              <details className="simple-fold" id="simple-market-fold" data-testid="market-fold">
                <summary>
                  <span>Marketplace <span className="simple-fold__count">({marketTotalCount} {marketTotalCount === 1 ? 'pack' : 'packs'})</span></span>
                </summary>
                <div className="simple-fold__body">
              <div className="simple-market" data-testid="marketplace-section">
                <p className="simple-hint">Ready-made packs from the local marketplace folder. Files stay on this device. Nothing installs until you confirm.</p>
                <div className="simple-team__actions">
                  <button
                    type="button"
                    id="simple-market-bundle"
                    className="simple-link"
                    onClick={() => marketFileRef.current?.click()}
                  >
                    Open a bundle file
                  </button>
                  <input
                    ref={marketFileRef}
                    id="simple-market-file"
                    className="simple-team__file"
                    type="file"
                    accept="application/json,.json"
                    aria-label="Open a marketplace bundle file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void previewMarketBundleFile(file);
                      event.currentTarget.value = '';
                    }}
                  />
                </div>
                {marketError && <p className="simple-hint simple-team__error" role="alert" data-testid="market-error">{marketError}</p>}
                {marketNotice && <p className="simple-hint" role="status" data-testid="market-notice">{marketNotice}</p>}
                <ul className="simple-market__list" aria-label="Marketplace packs">
                  {marketPacks.map((pack) => {
                    const installed = marketInstalled.some((entry) => entry.id === pack.id);
                    return (
                      <li key={pack.id} className="simple-market__pack" data-pack={pack.id}>
                        <div className="simple-market__head">
                          <span className="simple-market__name">{pack.name}</span>
                          <span className="simple-market__author">by {authorLabel(pack.author)}</span>
                          {installed && <span className="simple-market__mark">Installed</span>}
                        </div>
                        <p className="simple-market__desc">{pack.description || 'No description.'}</p>
                        <p className="simple-market__adds">{marketplaceAddsLine(pack)}</p>
                        <div className="simple-market__actions">
                          <button
                            type="button"
                            id={`market-preview-${pack.file.replace(/\.json$/i, '')}`}
                            className="simple-link"
                            onClick={() => void previewMarketPack(pack)}
                          >
                            Preview
                          </button>
                          {installed && (
                            <button
                              type="button"
                              id={`market-uninstall-${pack.id}`}
                              className="simple-link"
                              onClick={() => {
                                const saved = marketInstalled.find((entry) => entry.id === pack.id);
                                if (saved) void uninstallMarketPack(saved);
                              }}
                            >
                              Uninstall
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {marketPacks.length === 0 && <p className="simple-hint">No marketplace packs found in the local folder.</p>}
                {marketInstalled.filter((pack) => !marketPacks.some((seed) => seed.id === pack.id)).length > 0 && (
                  <div className="simple-market__custom" data-testid="market-custom">
                    <span className="simple-micro">Installed from a file</span>
                    <ul className="simple-market__list" aria-label="Marketplace packs from files">
                      {marketInstalled
                        .filter((pack) => !marketPacks.some((seed) => seed.id === pack.id))
                        .map((pack) => (
                          <li key={pack.id} className="simple-market__pack" data-pack={pack.id}>
                            <div className="simple-market__head">
                              <span className="simple-market__name">{pack.name}</span>
                              <span className="simple-market__author">by {authorLabel(pack.author)}</span>
                              <span className="simple-market__mark">Installed</span>
                            </div>
                            {pack.description && <p className="simple-market__desc">{pack.description}</p>}
                            <p className="simple-market__adds">{marketplaceAddsLine(pack)}</p>
                            <div className="simple-market__actions">
                              <button
                                type="button"
                                id={`market-uninstall-${pack.id}`}
                                className="simple-link"
                                onClick={() => void uninstallMarketPack(pack)}
                              >
                                Uninstall
                              </button>
                            </div>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
                {teamPreview && teamPreview.pack && (
                  <TeamPreviewPanel
                    preview={teamPreview.preview}
                    pack={teamPreview.pack}
                    authorAsk={teamAuthorAsk}
                    onAuthorAsk={(value) => {
                      setTeamAuthorAsk(value);
                      setTeamError('');
                    }}
                    onApply={() => void applyTeamPreview()}
                    onCancel={cancelTeamPreview}
                  />
                )}
              </div>
                </div>
              </details>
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
              <details className="simple-fold" id="simple-taste-fold" data-testid="taste-fold">
                <summary>
                  <span>What I know about your taste <span className="simple-fold__count">({taste.lines.length} {taste.lines.length === 1 ? 'line' : 'lines'})</span></span>
                </summary>
                <div className="simple-fold__body">
              <div className="simple-taste" data-testid="taste-editor">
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
              {resolvedStack.team ? (
                <span className="simple-team-line">
                  {' '}Team default from {authorLabel(resolvedStack.team.author)}. Builds with {resolvedStack.base.name}.
                  {resolvedStack.replacedPersonal ? ' Team wins over your personal default.' : ''}
                </span>
              ) : null}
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
                {stackOptions.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}{entry.team ? ` (from ${authorLabel(entry.team.author)})` : ''}{entry.id === recommended ? ' (recommended)' : ''}
                  </option>
                ))}
              </select>
              <span className="simple-hint">{stack.fit}</span>
            </div>
          )}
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
            {shown.slice(0, 6).map((entry) => (
              <SimpleCard
                key={entry.card.id}
                card={entry.card}
                reason={entry.reason}
                isBase={session.look.reference === entry.card.id}
                isAccent={session.look.accentFrom === entry.card.id}
                sharedBy={entry.sharedBy}
                eager
                onPick={() => pickBase(entry.card.id)}
                onAccent={() => toggleAccent(entry.card.id)}
              />
            ))}
          </div>
          {shown.length > 6 && (
            <details
              className="simple-seeall"
              id="simple-seeall"
              open={seeAllOpen}
              onToggle={(event) => setSeeAllOpen(event.currentTarget.open)}
            >
              <summary>See all {shown.length}</summary>
              {seeAllOpen && (
                <div className="v2-cards simple-cards simple-seeall__cards" role="radiogroup" aria-label="All design references">
                  {shown.slice(6).map((entry) => (
                    <SimpleCard
                      key={entry.card.id}
                      card={entry.card}
                      reason={entry.reason}
                      isBase={session.look.reference === entry.card.id}
                      isAccent={session.look.accentFrom === entry.card.id}
                      sharedBy={entry.sharedBy}
                      eager={false}
                      onPick={() => pickBase(entry.card.id)}
                      onAccent={() => toggleAccent(entry.card.id)}
                    />
                  ))}
                </div>
              )}
            </details>
          )}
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
          <section className="simple-section simple-summary-sheet" aria-labelledby="summary-assume-label">
            <div className="simple-section__head">
              <span className="simple-micro" id="summary-assume-label">Summary</span>
              <span className="simple-hint">Edit any line. The prompt and run use these.</span>
            </div>
            <AssumptionLines
              session={session}
              scopeText={scopeText}
              idPrefix="summary"
              onBrief={patchBrief}
              onScope={patchScope}
              onEdit={handleSummaryEdit}
            />
            <dl className="simple-summary simple-summary--more">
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
                  {resolvedStack.team ? (
                    <p className="simple-taste-note simple-team-note">
                      Team default from {authorLabel(resolvedStack.team.author)}. Builds with {resolvedStack.base.name}.
                      {resolvedStack.replacedPersonal ? ' Team wins over your personal default.' : ''}
                    </p>
                  ) : null}
                  {team.stackDefaults.length > 0 ? (
                    <p className="simple-taste-note simple-team-note">
                      Team stack defaults: {team.stackDefaults.map((entry) => `${entry.name} from ${authorLabel(entry.author)}`).join('; ')}
                    </p>
                  ) : null}
                  {tasteStack && <p className="simple-taste-note">From your taste: {tasteStack}</p>}
                </dd>
              </div>
            </dl>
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
                  <div className="simple-acceptance" data-testid="acceptance-checks">
                    <span className="simple-micro">Acceptance checks</span>
                    {runDone.length > 0 ? (
                      <ul className="simple-checks">
                        {runDone.map((label, index) => (
                          <li key={`${index}-${label}`}>{label}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="simple-hint">Checks compile when every assumption has a value.</p>
                    )}
                    {tasteChecks.length > 0 && <p className="simple-taste-note">From your taste: {tasteChecks.join(' ')}</p>}
                    {team.hardRules.length > 0 ? (
                      <p className="simple-taste-note simple-team-note">
                        Team rules: {team.hardRules.map((rule) => `${rule.text} from ${authorLabel(rule.author)}`).join('; ')}
                      </p>
                    ) : null}
                  </div>
                  <div className="simple-check__rules">
                    <span className="simple-micro">Prompt checks</span>
                  <ul className="simple-rules" aria-label="Prompt check rules">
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
