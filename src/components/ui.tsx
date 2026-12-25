import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Moon, Sun, X } from 'lucide-react';
import { STEPS, type OptionDef } from '../content/questions';
import { oneLine } from '../engine/spec';
import type { Theme } from '../types';

export function Wordmark() {
  return (
    <span className="vx-wordmark">
      <svg className="vx-wordmark__mark" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M19.6 9.4A8.1 8.1 0 1 0 20 12.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M20.2 5.2v4.4h-4.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <circle cx="12" cy="12" r="2.1" fill="currentColor" />
      </svg>
      <span className="vx-wordmark__text">Vortex</span>
    </span>
  );
}

export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="vx-iconbtn"
      onClick={onToggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      {theme === 'dark' ? (
        <Sun size={16} strokeWidth={1.25} aria-hidden="true" />
      ) : (
        <Moon size={16} strokeWidth={1.25} aria-hidden="true" />
      )}
    </button>
  );
}

export function ConfirmDialog({
  open,
  eyebrow = 'Confirm',
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  eyebrow?: string;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== 'Tab' || !cardRef.current) return;
      const focusable = cardRef.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea');
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus?.();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="vx-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="vx-modal__card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="vx-confirm-title"
        aria-describedby="vx-confirm-body"
        ref={cardRef}
      >
        <p className="vx-eyebrow">{eyebrow}</p>
        <h2 id="vx-confirm-title" className="vx-modal__title">
          {title}
        </h2>
        <p id="vx-confirm-body" className="vx-modal__body">
          {body}
        </p>
        <div className="vx-modal__actions">
          <button type="button" className="vx-btn vx-btn--ghost" onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button ref={cancelRef} type="button" className="vx-btn vx-btn--primary" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function QuestionHead({
  eyebrow,
  title,
  lede,
  optional,
  small,
}: {
  eyebrow: string;
  title: string;
  lede?: ReactNode;
  optional?: boolean;
  small?: boolean;
}) {
  return (
    <div className="vx-qhead">
      <p className="vx-eyebrow">
        {eyebrow}
        {optional ? ' · optional' : ''}
      </p>
      <h1 id="vx-question" className={small ? 'vx-h1 vx-h1--sm' : 'vx-h1'} tabIndex={-1}>
        {title}
      </h1>
      {lede ? <p className="vx-lede">{lede}</p> : null}
    </div>
  );
}

export function ToggleList({
  options,
  selected,
  onToggle,
  groupLabel,
}: {
  options: OptionDef[];
  selected: string[];
  onToggle: (id: string, checked: boolean) => void;
  groupLabel: string;
}) {
  return (
    <div className="vx-options" role="group" aria-label={groupLabel}>
      {options.map((opt) => (
        <label key={opt.id} className="vx-toggle">
          <input
            type="checkbox"
            className="vx-toggle__input"
            checked={selected.includes(opt.id)}
            onChange={(event) => onToggle(opt.id, event.target.checked)}
          />
          <span className="vx-toggle__box" aria-hidden="true">
            <Check size={16} strokeWidth={1.25} />
          </span>
          <span className="vx-toggle__text">
            <span className="vx-toggle__title">{opt.title}</span>
            <span className="vx-toggle__line">{opt.line}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export interface ChipItem {
  id: string;
  label: string;
}

export function CustomAdd({
  items,
  placeholder,
  onAdd,
  onRemove,
}: {
  items: ChipItem[];
  placeholder: string;
  onAdd: (text: string) => boolean;
  onRemove: (id: string) => void;
}) {
  const [text, setText] = useState('');
  const ready = oneLine(text).length >= 2;

  const submit = () => {
    if (!ready) return;
    if (onAdd(text)) setText('');
  };

  return (
    <div>
      <div className="vx-add">
        <input
          className="vx-well"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          maxLength={80}
          autoComplete="off"
        />
        <button type="button" className="vx-btn vx-btn--ghost vx-btn--sm" onClick={submit} disabled={!ready}>
          Add
        </button>
      </div>
      {items.length > 0 ? (
        <ul className="vx-chips" aria-label="Your own additions">
          {items.map((item) => (
            <li key={item.id} className="vx-chip">
              <span className="vx-chip__text">{item.label}</span>
              <button
                type="button"
                className="vx-chip__x"
                aria-label={`Remove ${item.label}`}
                onClick={() => onRemove(item.id)}
              >
                <X size={16} strokeWidth={1.25} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function StepRail({
  step,
  onJump,
}: {
  step: number;
  onJump: (step: number) => void;
}) {
  return (
    <nav className="vx-rail" aria-label="Steps">
      <p className="vx-eyebrow">The flow</p>
      <ol className="vx-rail__list">
        {STEPS.map((item, index) => {
          const number = String(index + 1).padStart(2, '0');
          if (index < step) {
            return (
              <li key={item.id} className="vx-rail__item">
                <button type="button" className="vx-rail__btn" onClick={() => onJump(index)}>
                  <span className="vx-rail__idx">{number}</span>
                  <span className="vx-rail__mark" aria-hidden="true">
                    <Check size={13} strokeWidth={1.25} />
                  </span>
                  <span>{item.rail}</span>
                </button>
              </li>
            );
          }
          if (index === step) {
            return (
              <li key={item.id} className="vx-rail__item">
                <span className="vx-rail__current" aria-current="step">
                  <span className="vx-rail__idx">{number}</span>
                  <span className="vx-rail__mark" aria-hidden="true">
                    <span className="vx-rail__dash" />
                  </span>
                  <span>{item.rail}</span>
                </span>
              </li>
            );
          }
          return (
            <li key={item.id} className="vx-rail__item">
              <span className="vx-rail__future" aria-hidden="true">
                <span className="vx-rail__idx">{number}</span>
                <span className="vx-rail__mark">
                  <span className="vx-rail__dot" />
                </span>
                <span>{item.rail}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
