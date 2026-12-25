import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, Copy, Download, Minus } from 'lucide-react';
import { copyText, downloadText } from '../../engine/download.ts';
import { applyStreamEdit, deltaPromptText, EDIT_BUDGET, EDIT_HINTS, revertToVersion } from '../edit.ts';
import { catalogItem, deriveObject, fillObject, titleCase } from '../catalog.ts';
import { referenceById, resolveTokens } from '../refs.ts';
import { SessionSchema, TOOL_LABELS, type Decision, type Session } from '../schema.ts';
import type { LintCheck } from '../linter.ts';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function CopyButton({
  text,
  label,
  copiedLabel = 'Copied',
  className = 'v3-btn v3-btn--primary',
  notify,
  disabled,
}: {
  text: string;
  label: string;
  copiedLabel?: string;
  className?: string;
  notify: (message: string) => void;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    setCopied(false);
  }, [text]);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );
  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      onClick={async () => {
        const ok = await copyText(text);
        if (ok) {
          if (timer.current) window.clearTimeout(timer.current);
          setCopied(true);
          notify(`${copiedLabel}. Paste it into your coding tool.`);
          timer.current = window.setTimeout(() => setCopied(false), 2400);
        } else {
          notify('Copy failed. Select the text and copy it yourself.');
        }
      }}
    >
      {copied ? <Check size={15} strokeWidth={1.5} aria-hidden="true" /> : <Copy size={15} strokeWidth={1.5} aria-hidden="true" />}
      {copied ? copiedLabel : label}
    </button>
  );
}

export function DownloadButton({
  fileName,
  text,
  label,
  className = 'v3-btn v3-btn--ghost',
  notify,
}: {
  fileName: string;
  text: string;
  label: string;
  className?: string;
  notify: (message: string) => void;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        downloadText(fileName, text);
        notify(`Downloaded ${fileName}.`);
      }}
    >
      <Download size={15} strokeWidth={1.5} aria-hidden="true" />
      {label}
    </button>
  );
}

export function Tag({
  children,
  tone = 'line',
}: {
  children: ReactNode;
  tone?: 'line' | 'signal' | 'ok' | 'muted';
}) {
  return <span className={cx('v3-tag', tone !== 'line' && `v3-tag--${tone}`)}>{children}</span>;
}

/** Live product preview painted from the picked reference tokens. It is a token preview, not a screenshot. */
export function Preview({ session, vp = '1440' }: { session: Session; vp?: '1440' | '375' }) {
  const tokens = resolveTokens(session.look.reference, session.look.accentFrom);
  const object = deriveObject(`${session.raw} ${session.brief.name}`);
  const mainId = session.functions.find((id) => id !== 'capture');
  const mainItem = mainId ? catalogItem(mainId) : undefined;
  const name = session.brief.name.trim() || 'Your product';
  const primary = session.functions.includes('payments')
    ? 'Pay now'
    : session.functions.includes('bookings')
      ? 'Book a time'
      : `Add ${object}`;
  const headline = mainItem ? fillObject(mainItem.label, object) : `One ${object}, saved.`;
  const style = {
    '--pv-ground': tokens.ground,
    '--pv-surface': tokens.surface,
    '--pv-ink': tokens.ink,
    '--pv-soft': tokens.soft,
    '--pv-accent': tokens.accent,
    '--pv-line': tokens.line,
    '--pv-radius': `${tokens.radius}px`,
    '--pv-body': `${tokens.bodyPx}px`,
    '--pv-title': `${tokens.titlePx}px`,
    '--pv-btn': `${tokens.buttonHeight}px`,
  } as CSSProperties;
  return (
    <div className="v3-preview" data-vp={vp} style={style} aria-hidden="true">
      <div className="v3-preview__screen">
        <div className="v3-preview__top">
          <span className="v3-preview__mark">{name}</span>
          <span className="v3-preview__nav">{titleCase(object)}s</span>
        </div>
        <div className="v3-preview__body">
          <div className="v3-preview__copy">
            <span className="v3-preview__kicker">{mainItem ? mainItem.category : 'Core'} · {tokens.name}</span>
            <div className="v3-preview__title">{headline}</div>
            <p className="v3-preview__text">{session.brief.goal || session.brief.problem || 'One clear task, finished fast.'}</p>
            <div className="v3-preview__field">name@example.com</div>
            <div className="v3-preview__cta">{primary}</div>
            <div className="v3-preview__accent" />
          </div>
          <div className="v3-preview__side">
            <div className="v3-preview__card">
              <span className="v3-preview__line" />
              <span className="v3-preview__line" />
              <span className="v3-preview__line v3-preview__line--short" />
            </div>
            <div className="v3-preview__card">
              <span className="v3-preview__line v3-preview__line--short" />
              <span className="v3-preview__line" />
            </div>
          </div>
        </div>
      </div>
      <div className="v3-preview__foot">
        <span>{tokens.name}{tokens.accentFrom ? ` + accent from ${referenceById(tokens.accentFrom).name}` : ''}</span>
        <span>{tokens.ground} · {tokens.accent} · {tokens.radius}px</span>
      </div>
    </div>
  );
}

export function TokenChips({ session }: { session: Session }) {
  const tokens = resolveTokens(session.look.reference, session.look.accentFrom);
  const rows: Array<[string, string]> = [
    ['Ground', tokens.ground],
    ['Surface', tokens.surface],
    ['Ink', tokens.ink],
    ['Soft', tokens.soft],
    ['Accent', tokens.accent],
    ['Line', tokens.line],
  ];
  return (
    <dl className="v3-tokens">
      {rows.map(([name, hex]) => (
        <div className="v3-tokens__row" key={name}>
          <dt><span className="v3-swatch" style={{ background: hex }} aria-hidden="true" />{name}</dt>
          <dd>{hex}</dd>
        </div>
      ))}
      <div className="v3-tokens__row">
        <dt>Type</dt>
        <dd>{tokens.displayPx} / {tokens.bodyPx}px · phone {tokens.phoneDisplayPx} / {tokens.phoneBodyPx}px</dd>
      </div>
      <div className="v3-tokens__row">
        <dt>Shape</dt>
        <dd>{tokens.radius}px corners · {tokens.spacing}px base · {tokens.buttonHeight}px button</dd>
      </div>
    </dl>
  );
}

export function Meter({
  percent,
  label,
  items,
}: {
  percent: number;
  label: string;
  items?: Array<{ id: string; label: string; done: boolean }>;
}) {
  return (
    <div className="v3-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={label}>
      <div className="v3-meter__head">
        <span className="v3-meter__num">{percent}<span>%</span></span>
        <span className="v3-eyebrow">{label}</span>
      </div>
      <div className="v3-meter__track" aria-hidden="true">
        <span style={{ width: `${percent}%` }} />
      </div>
      {items && items.length > 0 && (
        <ul className="v3-meter__items">
          {items.map((item) => (
            <li key={item.id} className={item.done ? 'is-done' : 'is-open'}>
              {item.done ? <Check size={13} strokeWidth={1.75} aria-hidden="true" /> : <Minus size={13} strokeWidth={1.75} aria-hidden="true" />}
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LintList({ checks }: { checks: LintCheck[] }) {
  return (
    <ul className="v3-lint">
      {checks.map((check) => (
        <li key={check.id} className={check.pass ? 'is-pass' : 'is-fail'}>
          <span className="v3-lint__state">{check.pass ? 'PASS' : 'FAIL'}</span>
          <span className="v3-lint__body">
            <strong>{check.label}</strong>
            <span>{check.detail}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DecisionList({ decisions }: { decisions: Decision[] }) {
  return (
    <ul className="v3-decisions">
      {decisions.map((entry) => (
        <li key={entry.id} className="v3-decisions__row">
          <div className="v3-decisions__tags">
            <Tag tone={entry.source === 'user' ? 'signal' : 'line'}>{entry.source === 'user' ? 'YOU' : 'DEFAULT'}</Tag>
            <Tag tone="muted">{entry.bucket.toUpperCase()}</Tag>
          </div>
          <div className="v3-decisions__main">
            <strong>{entry.question}</strong>
            <span className="v3-decisions__choice">{entry.choice}</span>
            <span className="v3-decisions__why">{entry.why}</span>
            <span className="v3-decisions__map">Maps to {entry.mapsTo}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="v3-overlay" />
        <Dialog.Content className={cx('v3-modal', wide && 'v3-modal--wide')} aria-describedby={undefined}>
          <div className="v3-modal__head">
            <Dialog.Title className="v3-modal__title">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" className="v3-btn v3-btn--ghost v3-btn--sm">Close</button>
            </Dialog.Close>
          </div>
          <div className="v3-modal__body">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const EDIT_EXAMPLES = ['add search', 'drop payments', 'rename to Ledger', 'use Warm ledger', 'accent from Swiss grid', 'for OpenCode', 'make it faster', 'never send email'];

/** Stream edit panel: one sentence in, delta prompt with delete list, re-lint, version checkpoint and before/after previews. */
export function EditPanel({
  session,
  onSession,
  notify,
  idPrefix = 'v3-edit',
}: {
  session: Session;
  onSession: (next: Session) => void;
  notify: (message: string) => void;
  idPrefix?: string;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const delta = session.stream.lastDelta;
  const lastVersion = session.stream.versions[session.stream.versions.length - 1];
  const before = useMemo(() => (lastVersion ? SessionSchema.safeParse(lastVersion.snapshot) : null), [lastVersion]);

  const submit = () => {
    const result = applyStreamEdit(session, text);
    if (!result.ok) {
      setError(result.error);
      setHint(result.hint);
      return;
    }
    setError('');
    setHint('');
    setText('');
    onSession(result.session);
    notify(`Edit applied. ${result.delta.relint}`);
  };

  return (
    <section className="v3-edit" aria-label="Change something">
      <div className="v3-edit__head">
        <div>
          <p className="v3-eyebrow">Change something</p>
          <h2 className="v3-h2">Say the change in one sentence.</h2>
        </div>
        <span className="v3-edit__budget">Edits left: {session.stream.editsLeft} of {EDIT_BUDGET}</span>
      </div>
      <label className="v3-label" htmlFor={`${idPrefix}-input`}>What should change?</label>
      <textarea
        id={`${idPrefix}-input`}
        className="v3-well v3-well--edit"
        rows={2}
        value={text}
        maxLength={300}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            submit();
          }
        }}
      />
      <div className="v3-edit__examples">
        {EDIT_EXAMPLES.map((example) => (
          <button key={example} type="button" className="v3-chip-btn" onClick={() => setText(example)}>
            {example}
          </button>
        ))}
      </div>
      <div className="v3-edit__actions">
        <button type="button" className="v3-btn v3-btn--ghost" onClick={submit} disabled={text.trim().length < 3 || session.stream.editsLeft <= 0}>
          Apply edit
        </button>
        <span className="v3-note">{session.stream.editsLeft <= 0 ? 'Budget reached. Revert a version to get a slot back.' : hint || 'One sentence. Nothing changes until you apply it.'}</span>
      </div>
      {error && <p className="v3-error" role="alert">{error}</p>}

      {delta && (
        <div className="v3-delta">
          <div className="v3-delta__head">
            <span className="v3-eyebrow">Delta prompt · edit {delta.number}</span>
            <CopyButton
              text={deltaPromptText(session)}
              label="Copy delta prompt"
              copiedLabel="Copied delta"
              className="v3-btn v3-btn--quiet v3-btn--sm"
              notify={notify}
            />
          </div>
          <p className="v3-delta__summary">{delta.summary}</p>
          <div className="v3-delta__cols">
            <div>
              <h3 className="v3-label">Delete list</h3>
              {delta.removed.length > 0 ? (
                <ul>{delta.removed.map((line) => <li key={line}>{line}</li>)}</ul>
              ) : (
                <p className="v3-note">Nothing is deleted in this edit.</p>
              )}
            </div>
            <div>
              <h3 className="v3-label">Add</h3>
              {delta.added.length > 0 ? (
                <ul>{delta.added.map((line) => <li key={line}>{line}</li>)}</ul>
              ) : (
                <p className="v3-note">Nothing new is added.</p>
              )}
            </div>
            <div>
              <h3 className="v3-label">Change</h3>
              {delta.changed.length > 0 ? (
                <ul>{delta.changed.map((line) => <li key={line}>{line}</li>)}</ul>
              ) : (
                <p className="v3-note">No existing lines change.</p>
              )}
            </div>
          </div>
          <p className="v3-delta__relint">{delta.relint}</p>
          {before?.success && (
            <div className="v3-beforeafter">
              <figure>
                <figcaption>Before edit {delta.number}</figcaption>
                <Preview session={before.data} vp="375" />
              </figure>
              <figure>
                <figcaption>After edit {delta.number}</figcaption>
                <Preview session={session} vp="375" />
              </figure>
            </div>
          )}
        </div>
      )}

      {session.stream.versions.length > 0 && (
        <div className="v3-versions">
          <h3 className="v3-label">Version checkpoints</h3>
          <ul>
            {[...session.stream.versions].reverse().map((version) => (
              <li key={version.id}>
                <span>{version.label}</span>
                <button
                  type="button"
                  className="v3-btn v3-btn--quiet v3-btn--sm"
                  onClick={() => {
                    const restored = revertToVersion(session, version.id);
                    onSession(restored);
                    notify(`Reverted to before edit ${version.id.replace('v', '')}. One edit slot came back.`);
                  }}
                >
                  Revert to {version.id}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export { EDIT_HINTS, TOOL_LABELS };
