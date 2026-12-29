import { useMemo, useRef, useState } from 'react';
import {
  buildChangeMarkers,
  buildDeltaCards,
  initialIterationState,
  ITERATION_CHIPS,
  ITERATION_VISUAL_PICKS,
  previewFlags,
  type IterationHistoryEntry,
  type IterationState,
} from './v14Iteration.ts';

export default function V14Iteration({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<IterationState>(() => initialIterationState());
  const [note, setNote] = useState('Local preview. No live host turn was sent. A live provider edit is unproven until it runs on your machine.');
  const startRef = useRef(Date.now());
  const cards = useMemo(() => buildDeltaCards(state), [state]);
  const markers = useMemo(() => buildChangeMarkers(state), [state]);
  const flags = useMemo(() => previewFlags(state), [state]);
  const [previewSide, setPreviewSide] = useState<'before' | 'after' | 'both'>('both');

  const toggleChip = (chip: string) => {
    setState((prev) => ({
      ...prev,
      chips: prev.chips.includes(chip) ? prev.chips.filter((item) => item !== chip) : [...prev.chips, chip],
    }));
  };

  const addHistory = (status: IterationHistoryEntry['status'], prefix: string) => {
    const elapsedMs = Date.now() - startRef.current;
    setState((prev) => {
      const entry: IterationHistoryEntry = {
        number: prev.history.length + 1,
        label: `${prefix}: ${(prev.ask.trim() || prev.dump.trim() || 'edit turn').slice(0, 90)}`,
        status,
      };
      return { ...prev, history: [...prev.history, entry] };
    });
    setNote(`${prefix}. Handled in ${(elapsedMs / 1000).toFixed(1)}s in this local preview. A live provider edit is unproven until it runs on your machine.`);
  };

  const undo = () => {
    setState((prev) => {
      if (prev.history.length <= 1) return prev;
      const history = prev.history.slice(0, -1);
      return { ...prev, history: [...history, { number: history.length + 1, label: `Undo: removed ${prev.history[prev.history.length - 1].label}`, status: 'undo' }] };
    });
    setNote('Undo restored the previous iteration record in this local preview. A live provider revert is unproven until it runs on your machine.');
  };

  return (
    <section className="s0-card v14-iteration" data-testid="v14-iteration">
      <div className="s0-title-row">
        <div>
          <h2 className="s0-h2">Iteration</h2>
          <p className="s0-hint">Say what you noticed, check the before and after, then Keep, Send back or Undo. Local preview only. A live provider edit is unproven until it runs on your machine.</p>
          <p className="s0-note" data-testid="v14-iteration-live-label">Local preview: proven here. Live provider edit and live provider undo: unproven until Jatin's machine runs them.</p>
        </div>
        <button type="button" className="s0-btn s0-btn--text" onClick={onBack}>Back to plan</button>
      </div>

      <label className="s0-meta" htmlFor="v14-iteration-dump">What did you notice?</label>
      <textarea
        id="v14-iteration-dump"
        data-testid="v14-iteration-dump"
        className="s0-input"
        rows={4}
        value={state.dump}
        onChange={(event) => setState((prev) => ({ ...prev, dump: event.target.value }))}
      />

      <div>
        <p className="s0-meta">Reaction chips</p>
        <div className="v14-chip-row" role="group" aria-label="Iteration chips">
          {ITERATION_CHIPS.map((chip) => {
            const on = state.chips.includes(chip);
            return (
              <button
                key={chip}
                type="button"
                className={`s0-btn s0-btn--ghost s0-btn--sm${on ? ' is-on' : ''}`}
                aria-pressed={on}
                data-testid="v14-iteration-chip"
                onClick={() => toggleChip(chip)}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="s0-meta">Visual picks</p>
        <div className="v14-chip-row" role="group" aria-label="Visual picks">
          {ITERATION_VISUAL_PICKS.map((pick) => (
            <button key={pick} type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="v14-iteration-visual-pick" onClick={() => setState((prev) => ({ ...prev, chips: prev.chips.includes(pick) ? prev.chips : [...prev.chips, pick] }))}>
              {pick}
            </button>
          ))}
        </div>
      </div>

      <label className="s0-meta" htmlFor="v14-iteration-ask">One-line ask (ready in under 1 minute)</label>
      <input
        id="v14-iteration-ask"
        data-testid="v14-iteration-ask"
        className="s0-input"
        value={state.ask}
        maxLength={220}
        onChange={(event) => setState((prev) => ({ ...prev, ask: event.target.value }))}
      />

      <div className="v14-delta-grid" data-testid="v14-iteration-delta">
        {(['now', 'next', 'later'] as const).map((key) => (
          <section key={key} className="v14-delta-col" aria-label={`${key} changes`}>
            <h3 className="s0-sub">{key === 'now' ? 'Now' : key === 'next' ? 'Next' : 'Later'}</h3>
            <ul className="s0-taste-list">
              {cards[key].map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}
      </div>

      <div className="v14-ba-tools">
        <span className="s0-meta">Change markers ({markers.length})</span>
        <div className="v14-chip-row" role="group" aria-label="Preview side">
          <button type="button" className={`s0-btn s0-btn--sm ${previewSide === 'both' ? 's0-btn--primary' : 's0-btn--ghost'}`} aria-pressed={previewSide === 'both'} data-testid="v14-iteration-view-both" onClick={() => setPreviewSide('both')}>Before and after</button>
          <button type="button" className={`s0-btn s0-btn--sm ${previewSide === 'before' ? 's0-btn--primary' : 's0-btn--ghost'}`} aria-pressed={previewSide === 'before'} data-testid="v14-iteration-view-before" onClick={() => setPreviewSide('before')}>Before only</button>
          <button type="button" className={`s0-btn s0-btn--sm ${previewSide === 'after' ? 's0-btn--primary' : 's0-btn--ghost'}`} aria-pressed={previewSide === 'after'} data-testid="v14-iteration-view-after" onClick={() => setPreviewSide('after')}>After only</button>
        </div>
        <ul className="v14-markers" data-testid="v14-iteration-markers">
          {markers.length === 0
            ? <li data-testid="v14-iteration-marker" data-kind="none"><span className="v14-marker__mark">=</span><span>No change yet. Pick a chip or write a one-line ask.</span></li>
            : markers.map((marker) => (
              <li key={marker.id} data-testid="v14-iteration-marker" data-kind={marker.kind} data-mark={marker.mark}>
                <span className={`v14-marker__mark v14-marker__mark--${marker.kind}`} aria-hidden="true">{marker.mark}</span>
                <span>{marker.label}</span>
              </li>
            ))}
        </ul>
      </div>

      <div className="v14-before-after" data-testid="v14-iteration-before-after" data-side={previewSide}>
        {previewSide !== 'after' && (
        <div data-testid="v14-iteration-before">
          <h3 className="s0-sub">Before</h3>
          <div className="v14-screen-mock" data-testid="v14-iteration-before-mock" data-variant="before">
            <div className="v14-screen-mock__bar"><span>Galaxy</span><span>Home</span></div>
            <p className="v14-screen-mock__eyebrow">Listening room</p>
            <h4 className={flags.biggerHeading ? 'v14-screen-mock__title' : 'v14-screen-mock__title v14-screen-mock__title--big'}>Your music, in one quiet place.</h4>
            <div className="v14-screen-mock__panel" data-shown="true">Sample panel: three sample albums and a short note.</div>
            <div className="v14-screen-mock__row"><span className="v14-screen-mock__btn">Open library</span></div>
          </div>
          <p className="s0-note">The first screen as it is now: normal heading, sample panel, no search box.</p>
        </div>
        )}
        {previewSide !== 'before' && (
        <div data-testid="v14-iteration-after">
          <h3 className="s0-sub">After</h3>
          <div className="v14-screen-mock" data-testid="v14-iteration-after-mock" data-variant="after" data-bigger-heading={flags.biggerHeading ? 'true' : 'false'} data-search-box={flags.searchBox ? 'true' : 'false'} data-panel-dropped={flags.dropPanel ? 'true' : 'false'} data-purple={flags.purpleAccent ? 'true' : 'false'}>
            <div className="v14-screen-mock__bar"><span>Galaxy</span><span>Home</span></div>
            <p className="v14-screen-mock__eyebrow">Listening room</p>
            <h4 className={flags.biggerHeading ? 'v14-screen-mock__title v14-screen-mock__title--bigger' : 'v14-screen-mock__title v14-screen-mock__title--big'}>Your music, in one quiet place.</h4>
            {flags.searchBox && <div className="v14-screen-mock__search" data-testid="v14-mock-search">Search your library</div>}
            {!flags.dropPanel && <div className="v14-screen-mock__panel" data-shown="true">Sample panel: three sample albums and a short note.</div>}
            <div className="v14-screen-mock__row">
              <span className="v14-screen-mock__btn" style={flags.purpleAccent ? { background: '#a855f7', color: '#160b22' } : undefined}>Open library</span>
              {flags.dropPanel && <span className="v14-screen-mock__gone">Sample panel removed</span>}
            </div>
          </div>
          <p className="s0-note" data-testid="v14-iteration-after-copy">{cards.now[0]}. {cards.next[0]}. {markers.length} change marker{markers.length === 1 ? '' : 's'} applied in this local preview.</p>
        </div>
        )}
      </div>

      <div className="s0-actions">
        <button type="button" className="s0-btn s0-btn--primary" data-testid="v14-iteration-keep" onClick={() => addHistory('kept', 'Keep')}>Keep</button>
        <button type="button" className="s0-btn s0-btn--ghost" data-testid="v14-iteration-send-back" onClick={() => addHistory('sent-back', 'Send back')}>Send back</button>
        <button type="button" className="s0-btn s0-btn--ghost" data-testid="v14-iteration-undo" onClick={undo}>Undo</button>
      </div>
      <p className="s0-status" role="status" data-testid="v14-iteration-note">{note}</p>

      <div>
        <h3 className="s0-sub">History</h3>
        <ol className="v14-iteration-history" data-testid="v14-iteration-history">
          {state.history.map((entry) => (
            <li key={`${entry.number}-${entry.label}`} data-status={entry.status}>
              <span>{entry.number}.</span> <strong>{entry.status === 'kept' ? 'Kept' : entry.status === 'sent-back' ? 'Sent back' : 'Undo'}</strong> — {entry.label}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
