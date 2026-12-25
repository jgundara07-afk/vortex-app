import { useEffect, useRef } from 'react';
import { ArrowRight, Copy, Download } from 'lucide-react';
import type { LoopPlan, LoopProgress } from '../engine/loop';
import { percentFor } from '../engine/spec';

const PAD = (n: number) => String(n).padStart(2, '0');

export function TurnLog({
  plan,
  progress,
  mode,
  copied,
  onCopy,
  onDownload,
  onOpenInterop,
}: {
  plan: LoopPlan;
  progress: LoopProgress;
  mode: 'auto' | 'manual';
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onOpenInterop: () => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const activeRef = useRef<HTMLLIElement>(null);
  const { turnIndex, total, percent } = progress;

  useEffect(() => {
    const list = listRef.current;
    const item = activeRef.current;
    if (!list || !item) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    if (itemRect.bottom > listRect.bottom - 6 || itemRect.top < listRect.top) {
      list.scrollTop += itemRect.bottom - listRect.bottom + 10;
    }
  }, [turnIndex]);

  const shown = plan.turns.slice(0, turnIndex);

  return (
    <aside className="vx-log" aria-label="Turn log">
      <div className="vx-log__head">
        <div className="vx-log__top">
          <p className="vx-eyebrow">The log</p>
          <span className="vx-log__count">
            Turn {PAD(turnIndex)} / {PAD(total)}
          </span>
        </div>
        <div
          className="vx-log__bar vx-meter"
          data-complete={progress.complete}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Spec completion"
        >
          <span style={{ width: `${percent}%` }} />
        </div>
        <div className="vx-log__band">
          <span className="vx-log__bandword">{progress.band}</span>
          <span className="vx-log__pct">{percent}%</span>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="vx-log__empty">
          {mode === 'manual'
            ? 'No turns yet. Press Next turn to start the loop.'
            : 'No turns yet. The first turn starts by itself.'}
        </p>
      ) : (
        <ol className="vx-log__list" ref={listRef} aria-label="Turns finished">
          {shown.map((turn, i) => {
            const isActive = i === turnIndex - 1;
            return (
              <li
                key={turn.id}
                className="vx-log__item"
                data-active={isActive}
                ref={isActive ? activeRef : undefined}
              >
                <span className="vx-log__idx">{PAD(i + 1)}</span>
                <div>
                  <p className="vx-log__eyebrow">{turn.eyebrow}</p>
                  <p className="vx-log__text">{turn.entry}</p>
                </div>
                <span className="vx-log__pct-item">{percentFor(i + 1, total)}%</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="vx-log__foot">
        <div className="vx-log__file">
          <span className="vx-eyebrow">VORTEX-SPEC.MD</span>
          <span className="vx-log__words">
            {progress.words} words{progress.complete ? '' : ' so far'}
          </span>
        </div>
        <div className="vx-log__actions">
          <button
            type="button"
            className="vx-btn vx-btn--ghost vx-btn--sm"
            onClick={onCopy}
            disabled={!progress.complete}
            aria-label={copied ? 'Spec copied' : 'Copy the spec text'}
          >
            <Copy size={15} strokeWidth={1.25} aria-hidden="true" />
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="vx-btn vx-btn--primary vx-btn--sm"
            onClick={onDownload}
            disabled={!progress.complete}
            aria-label="Download VORTEX-SPEC.md"
          >
            <Download size={15} strokeWidth={1.25} aria-hidden="true" />
            Download
          </button>
        </div>
        <button type="button" className="vx-btn vx-btn--quiet vx-btn--xs vx-log__where" onClick={onOpenInterop}>
          Where this file goes
          <ArrowRight size={14} strokeWidth={1.25} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
