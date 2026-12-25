import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, Copy, Download } from 'lucide-react';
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
            {isAccent ? 'Accent · clear' : 'Use accent'}
          </button>
        )}
      </div>
    </article>
  );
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
  const [questions, setQuestions] = useState<V2Question[]>(initial?.questions ?? []);
  const [category, setCategory] = useState<'all' | Category>('all');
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
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    saveV2({ raw, session, dial, ready, scopeText, source, questions });
  }, [raw, session, dial, ready, scopeText, source, questions]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const compiled = useMemo(() => (ready ? compileV2(session, dial) : null), [session, dial, ready]);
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
  const liveShown = category === 'all' ? extras : extras.filter((entry) => entry.category === category);
  const topScore = ready ? (ranked[0]?.score ?? 0) : 0;
  const lint = useMemo(() => {
    if (!compiled) return null;
    return lintPrompt(compiled.prompt, { cardName: card.name, stackName: stack.name });
  }, [compiled, card.name, stack.name]);
  const cli = ready ? cliCommand(raw, session.build.tool) : '';
  const targetName = TOOL_LABELS[session.build.tool] ?? session.build.tool;
  const lockReason = !compiled
    ? 'Read an idea first.'
    : pending
      ? 'Accept or revert the pending change first.'
      : lint && !lint.pass
        ? `Fix ${lint.failed.length} blocking check${lint.failed.length === 1 ? '' : 's'} before copying.`
        : '';
  const lintSummary = lint ? (lint.pass ? `acceptance ${lint.checks}/${lint.checks}` : `acceptance ${lint.checks - lint.failed.length}/${lint.checks}`) : 'waits for the idea';

  const resetHistory = () => {
    setChanges([]);
    setPending(null);
    setEditError('');
    setLintFixes({});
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
    setQuestions(result.questions);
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
    setQuestions((prev) => questionsFor({ ...session.brief, [key]: value }).filter((question) => prev.some((old) => old.id === question.id)));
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

  const sourceText = ready ? (source.kind === 'model' ? `Free lane · ${source.model ?? 'model'}` : 'Local rules · no key') : 'One line · edit any field';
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
          <span className="v2-version">V4</span>
          <span className="v2-tag">Messy idea to a linted CLI prompt.</span>
        </div>
        <div className="v2-headmeta">
          <span>PROMPT · STREAM EDIT · ACCEPTANCE</span>
          <span>LOCAL FLOOR · FREE LANE OPTIONAL</span>
        </div>
      </header>

      <main className="v2-main">
        <section className="v2-block v2-idea-block" aria-labelledby="v2-idea-label">
          <div className="v2-labelrow">
            <span className="v2-label" id="v2-idea-label">01 · IDEA</span>
            <span className="v2-meta">Messy is fine · Ctrl+Enter reads it</span>
          </div>
          <textarea
            id="v2-idea"
            className="v2-idea"
            rows={3}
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
            <button type="button" className="v2-btn v2-btn--primary" onClick={() => void readIdea()} disabled={busy}>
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
            <span className="v2-label" id="v2-assume-label">02 · ASSUMPTIONS</span>
            <span className="v2-meta">{sourceText}</span>
          </div>
          {ready ? (
            <>
              <div className="v2-assume" role="group" aria-label="Editable assumptions">
                <label className="v2-assume__item">
                  <span>Product</span>
                  <input type="text" maxLength={80} value={session.brief.name} onChange={(event) => patchBrief('name', event.target.value)} placeholder="Product name" />
                </label>
                <label className="v2-assume__item">
                  <span>Users</span>
                  <input type="text" maxLength={400} value={session.brief.users} onChange={(event) => patchBrief('users', event.target.value)} placeholder="Who uses it" />
                </label>
                <label className="v2-assume__item">
                  <span>Scope</span>
                  <input
                    type="text"
                    maxLength={600}
                    value={scopeText}
                    onChange={(event) => {
                      setScopeText(event.target.value);
                      setSession((prev) => applyScope(prev, event.target.value));
                      resetHistory();
                    }}
                    placeholder="What it does"
                  />
                </label>
                <label className="v2-assume__item">
                  <span>Done</span>
                  <input type="text" maxLength={400} value={session.brief.goal} onChange={(event) => patchBrief('goal', event.target.value)} placeholder="What done looks like" />
                </label>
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

        <div className="v4-console" aria-label="Prompt, stream edit and acceptance checks">
          <section className="v4-panel v4-promptpanel" aria-labelledby="v2-prompt-label">
            <div className="v2-labelrow">
              <span className="v2-label" id="v2-prompt-label">03 · PROMPT OUT</span>
              <span className="v2-meta" data-testid="prompt-meta">
                {compiled ? `${compiled.wordCount} words · ${compiled.parts} parts · ${lintSummary}` : 'Waits for the idea'}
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
                className="v2-btn v2-btn--primary v2-btn--sm"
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
            ) : (
              <div className="v2-prompt v4-prompt v2-prompt--empty">
                Read an idea. One final prompt appears here with named hex tokens, layout rules, picks, stack, anti-slop law, acceptance checks and the screenshot loop.
              </div>
            )}
            <div className="v4-cliline">
              <div className="v2-labelrow">
                <span className="v2-label">Paste line</span>
                <span className="v2-meta">{ready ? `Copy the prompt, paste in ${targetName}, or run the repo CLI` : 'Target CLI line appears here'}</span>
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
                  <p className="v2-note">
                    Paste: Copy prompt, then paste the block into {targetName}. CLI: run the line in the project folder; it writes <code>.vortex/</code>.
                  </p>
                </>
              ) : (
                <p className="v2-empty">Read an idea to build a real <code>node bin/vortex.mjs</code> line for the selected tool.</p>
              )}
            </div>
            {compiled && lockReason && (
              <p className="v4-lock" role="status" data-testid="copy-lock">
                Copy locked: {lockReason}
              </p>
            )}
          </section>

          <section className="v4-panel v4-changes" aria-labelledby="v4-changes-label">
            <div className="v2-labelrow">
              <span className="v2-label" id="v4-changes-label">04 · CHANGES · STREAM EDIT</span>
              <span className="v2-meta">{acceptedCount} accepted{pending ? ' · 1 pending' : ''}</span>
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
                placeholder="rename to Comb Studio · add SMS reminder 24 hours before · remove loyalty points"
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
                <span className="v2-meta">Local rules floor · free lane optional</span>
                <button type="submit" id="v4-apply-edit" className="v2-btn v2-btn--primary v2-btn--sm" disabled={editing || !ready || Boolean(pending)}>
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
                No changes yet. Type one in plain English. The prompt block updates at once and shows the line-level delta; you accept or revert it.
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

          <section className="v4-panel v4-lint" aria-labelledby="v4-lint-label">
            <div className="v2-labelrow">
              <span className="v2-label" id="v4-lint-label">05 · ACCEPTANCE · LINTER</span>
              <span className="v2-meta" data-testid="lint-meta">
                {lint ? (lint.pass ? `ALL ${lint.checks} PASS · COPY UNLOCKED` : `${lint.failed.length} BLOCKING · COPY LOCKED`) : 'Waits for the idea'}
              </span>
            </div>
            {lint ? (
              <ul className="v4-rules" aria-label="Acceptance checks">
                {lint.rules.map((rule) => (
                  <li key={rule.id} className={`v4-rule ${rule.pass ? 'is-pass' : 'is-fail'}`} data-rule={rule.id}>
                    <div className="v4-rule__head">
                      <span className="v4-rule__name">{rule.name}</span>
                      <span className="v4-rule__state">{rule.pass ? 'PASS' : 'FAIL'}</span>
                    </div>
                    <p className="v4-rule__detail">{rule.detail}</p>
                    {rule.matched.length > 0 && (
                      <div className="v4-rule__matched">
                        <span className="v4-rule__matched-label">matched</span>
                        {rule.matched.slice(0, rule.pass ? 2 : 4).map((line, index) => (
                          <code key={`${rule.id}-${index}`}>{line}</code>
                        ))}
                        {rule.matched.length > (rule.pass ? 2 : 4) && (
                          <span className="v4-more">+{rule.matched.length - (rule.pass ? 2 : 4)} more</span>
                        )}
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
                  </li>
                ))}
              </ul>
            ) : (
              <p className="v4-empty">Read an idea. Eleven deterministic checks run over the compiled prompt. Every blocking check must pass before copy unlocks.</p>
            )}
          </section>
        </div>

        <div className="v2-cols v4-lower">
          <section className="v2-block v2-design" aria-labelledby="v2-design-label">
            <div className="v2-labelrow v2-labelrow--design">
              <span className="v2-label" id="v2-design-label">06 · REFERENCE LIBRARY</span>
              <span className="v2-meta">
                {ready ? `${shown.length} cards · ranked for your idea · top match ${topScore.toFixed(1)}` : `${ranked.length} cards · ${CATEGORIES.length} categories · read an idea to rank`}
              </span>
            </div>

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
              <dl className="v2-refdetail__grid">
                <div>
                  <dt>Why</dt>
                  <dd>{card.why}</dd>
                </div>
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
            </div>

            <div className="v2-catbar" role="group" aria-label="Filter reference library by category">
              <button type="button" className={`v2-cat${category === 'all' ? ' is-on' : ''}`} aria-pressed={category === 'all'} onClick={() => setCategory('all')}>
                All <span>{ranked.length}</span>
              </button>
              {CATEGORIES.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className={`v2-cat${category === entry ? ' is-on' : ''}`}
                  aria-pressed={category === entry}
                  onClick={() => setCategory(entry)}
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
                  <span className="v2-meta">Free lane · public repos · real images from GitHub</span>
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
              {shown.map((entry, index) => (
                <LibraryCard
                  key={entry.card.id}
                  card={entry.card}
                  isBase={session.look.reference === entry.card.id}
                  isAccent={session.look.accentFrom === entry.card.id}
                  ready={ready}
                  score={entry.score}
                  featured={index < 3}
                  onPick={() => pickBase(entry.card.id)}
                  onAccent={() => toggleAccent(entry.card.id)}
                />
              ))}
            </div>
            <p className="v2-note">
              Every card is a real public product page: measured colour, type and spacing tokens, layout, components, stack and a reason. Pick a base; mix one accent colour from another card. Source screenshots live in this repo, all under 400 KB.
            </p>
          </section>

          <aside className="v2-side">
            <section className="v2-block" aria-labelledby="v2-stack-label">
              <div className="v2-labelrow">
                <span className="v2-label" id="v2-stack-label">07 · STACK</span>
                <span className="v2-meta">Curated · adjustable</span>
              </div>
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
                    {entry.id === recommended ? ' · recommended' : ''}
                  </option>
                ))}
              </select>
              <p className="v2-stackline">{stack.line}</p>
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
                <span className="v2-label" id="v2-dial-label">08 · INPUT DIAL</span>
                <span className="v2-meta">{dialLabel(dial)} · {dial}/10</span>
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
                <span>LAYMAN · NEAR ZERO SKILL, NO TIME</span>
                <span>PRO · GO DEEP</span>
              </div>
              <p className="v2-dial__line">{dialLine(dial)}</p>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
