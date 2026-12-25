import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { copyText, downloadText } from '../engine/download';
import type { LoopPlan, LoopProgress } from '../engine/loop';
import type { LoopMode, LoopState, Theme } from '../types';
import { LoopMap, useMediaQuery } from './LoopMap';
import { TurnLog } from './TurnLog';
import { ThemeToggle, Wordmark } from './ui';

const PAD = (n: number) => String(n).padStart(2, '0');

function ModeSlider({
  mode,
  complete,
  total,
  onChange,
}: {
  mode: LoopMode;
  complete: boolean;
  total: number;
  onChange: (mode: LoopMode) => void;
}) {
  const autoRef = useRef<HTMLButtonElement>(null);
  const manualRef = useRef<HTMLButtonElement>(null);

  const help = complete
    ? `All ${total} turns are done. The spec file is ready.`
    : mode === 'auto'
      ? 'Auto is on: the team runs one turn at a time on its own. Slide to Manual to step it yourself.'
      : 'Manual is on: nothing moves until you press Next turn. Slide to Auto to let the team run.';

  const set = (next: LoopMode) => {
    if (complete || next === mode) return;
    onChange(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      set('auto');
      autoRef.current?.focus();
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      set('manual');
      manualRef.current?.focus();
    }
  };

  return (
    <div className="vx-mode" data-value={mode}>
      <div
        className="vx-mode__slider"
        role="radiogroup"
        aria-label="Run mode"
        aria-describedby="vx-mode-help"
        onKeyDown={onKeyDown}
      >
        <span className="vx-mode__thumb" aria-hidden="true" />
        <button
          ref={autoRef}
          type="button"
          role="radio"
          aria-checked={mode === 'auto'}
          tabIndex={mode === 'auto' ? 0 : -1}
          className="vx-mode__btn"
          disabled={complete}
          onClick={() => set('auto')}
        >
          Auto
        </button>
        <button
          ref={manualRef}
          type="button"
          role="radio"
          aria-checked={mode === 'manual'}
          tabIndex={mode === 'manual' ? 0 : -1}
          className="vx-mode__btn"
          disabled={complete}
          onClick={() => set('manual')}
        >
          Manual
        </button>
      </div>
      <p className="vx-mode__help" id="vx-mode-help">
        {help}
      </p>
    </div>
  );
}

export function LoopScreen({
  plan,
  progress,
  loop,
  theme,
  onTheme,
  onTurnIndex,
  onMode,
  onEditAnswers,
  onStartOver,
  onOpenInterop,
}: {
  plan: LoopPlan;
  progress: LoopProgress;
  loop: LoopState;
  theme: Theme;
  onTheme: () => void;
  onTurnIndex: (turnIndex: number) => void;
  onMode: (mode: LoopMode) => void;
  onEditAnswers: () => void;
  onStartOver: () => void;
  onOpenInterop: () => void;
}) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [announce, setAnnounce] = useState('');
  const [copied, setCopied] = useState(false);
  const prevIndex = useRef(loop.turnIndex);

  const advance = useCallback(() => {
    onTurnIndex(Math.min(progress.total, loop.turnIndex + 1));
  }, [loop.turnIndex, onTurnIndex, progress.total]);

  // Auto mode: one turn every 1.6 seconds; the first turn starts sooner so the screen comes alive.
  useEffect(() => {
    if (loop.mode !== 'auto' || progress.complete) return;
    const delay = loop.turnIndex === 0 ? 700 : 1600;
    const id = window.setTimeout(advance, delay);
    return () => window.clearTimeout(id);
  }, [loop.mode, loop.turnIndex, progress.complete, advance]);

  // Polite live region: one line per finished turn, with the percent.
  useEffect(() => {
    if (loop.turnIndex > prevIndex.current) {
      const finished = plan.turns[loop.turnIndex - 1];
      if (finished) {
        const tail = progress.next ? ` Next: ${progress.next.now}` : ' The spec file is ready.';
        setAnnounce(
          `Turn ${loop.turnIndex} of ${progress.total}. ${finished.entry} ${progress.percent}% done.${tail}`,
        );
      }
    }
    prevIndex.current = loop.turnIndex;
  }, [loop.turnIndex, plan.turns, progress.next, progress.percent, progress.total]);

  const handleCopy = useCallback(async () => {
    const ok = await copyText(progress.markdown);
    if (ok) {
      setCopied(true);
      setAnnounce('Spec copied to the clipboard.');
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      setAnnounce('Copy did not work in this browser. Use Download instead.');
    }
  }, [progress.markdown]);

  const handleDownload = useCallback(() => {
    downloadText('VORTEX-SPEC.md', progress.markdown);
    setAnnounce('Download started: VORTEX-SPEC.md.');
  }, [progress.markdown]);

  const next = progress.next;

  return (
    <div className="vx-page">
      <header>
        <div className="vx-shell vx-topbar">
          <div className="vx-topbar__left">
            <Wordmark />
            <span className="vx-topbar__slash" aria-hidden="true">
              /
            </span>
            <span className="vx-topbar__name">{plan.spec.name}</span>
          </div>
          <div className="vx-topbar__right">
            <ThemeToggle theme={theme} onToggle={onTheme} />
            <button type="button" className="vx-btn vx-btn--quiet vx-btn--xs" onClick={onEditAnswers}>
              Edit answers
            </button>
            <button type="button" className="vx-btn vx-btn--quiet vx-btn--xs" onClick={onStartOver}>
              Start over
            </button>
          </div>
        </div>
        <div className="vx-progress" aria-hidden="true">
          <span style={{ width: `${progress.percent}%` }} />
        </div>
      </header>

      <main id="vx-main" className="vx-shell vx-loop">
        <section className="vx-stage" aria-label="Agent loop">
          <div className="vx-stage__head">
            <div className="vx-stage__headtext">
              <p className="vx-eyebrow">The loop</p>
              <h1 id="vx-page-title" className="vx-stage__title" tabIndex={-1}>
                {plan.spec.name}
              </h1>
              <p className="vx-stage__sub">
                {PAD(progress.turnIndex)} of {PAD(progress.total)} turns done · {progress.percent}%
              </p>
            </div>
            <ModeSlider mode={loop.mode} complete={progress.complete} total={progress.total} onChange={onMode} />
          </div>

          {plan.stub ? (
            <p className="vx-notice vx-notice--stub">
              <span className="vx-tag vx-tag--decision">Local stub</span>
              No model key is connected. These {progress.total} turns follow local rules, and nothing leaves this
              browser.
            </p>
          ) : null}

          <div className="vx-mapwrap">
            <LoopMap plan={plan} progress={progress} reduced={reduced} />
            <p className="vx-legend">
              <span className="vx-legend__item">
                <span className="vx-legend__swatch vx-legend__swatch--working" aria-hidden="true" />
                Working
              </span>
              <span className="vx-legend__item">
                <span className="vx-legend__swatch vx-legend__swatch--done" aria-hidden="true" />
                Verified
              </span>
              <span className="vx-legend__item">
                <span className="vx-legend__swatch" aria-hidden="true" />
                Waiting
              </span>
              <span className="vx-legend__item">One tick per finished turn</span>
            </p>
          </div>

          <div className="vx-now">
            <div className="vx-now__text">
              <p className="vx-eyebrow">Now</p>
              <p className="vx-now__line">
                {next ? next.now : 'Done. Every section of your spec is written.'}
              </p>
            </div>
            <div className="vx-now__right">
              {progress.complete ? (
                <button type="button" className="vx-btn vx-btn--primary" onClick={onOpenInterop}>
                  Open the spec file
                  <ArrowRight size={17} strokeWidth={1.25} aria-hidden="true" />
                </button>
              ) : loop.mode === 'manual' ? (
                <button type="button" className="vx-btn vx-btn--primary" onClick={advance}>
                  Next turn
                  <ArrowRight size={17} strokeWidth={1.25} aria-hidden="true" />
                </button>
              ) : (
                <span className="vx-autonote">Auto is on. The team moves on its own.</span>
              )}
            </div>
          </div>
        </section>

        <TurnLog
          plan={plan}
          progress={progress}
          mode={loop.mode}
          copied={copied}
          onCopy={handleCopy}
          onDownload={handleDownload}
          onOpenInterop={onOpenInterop}
        />
      </main>

      <div className="vx-sr" role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}
