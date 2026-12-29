import { useMemo, useRef, useState } from 'react';
import {
  buildDeltaCards,
  initialIterationState,
  ITERATION_CHIPS,
  ITERATION_VISUAL_PICKS,
  type IterationHistoryEntry,
  type IterationState,
} from './v14Iteration.ts';

export default function V14Iteration({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<IterationState>(() => initialIterationState());
  const [note, setNote] = useState('Local iteration preview. No live host turn was sent.');
  const startRef = useRef(Date.now());
  const cards = useMemo(() => buildDeltaCards(state), [state]);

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
    setNote(`${prefix}. One-line ask handled in ${(elapsedMs / 1000).toFixed(1)}s (local preview, no live host claim; under 1 minute: ${elapsedMs < 60000 ? 'yes' : 'no'}).`);
  };

  const undo = () => {
    setState((prev) => {
      if (prev.history.length <= 1) return prev;
      const history = prev.history.slice(0, -1);
      return { ...prev, history: [...history, { number: history.length + 1, label: `Undo: removed ${prev.history[prev.history.length - 1].label}`, status: 'undo' }] };
    });
    setNote('Undo restores the previous iteration record. This is a local preview, not a live host revert.');
  };

  return (
    <section className="s0-card v14-iteration" data-testid="v14-iteration">
      <div className="s0-title-row">
        <div>
          <h2 className="s0-h2">Iteration</h2>
          <p className="s0-hint">Dump a reaction, pick chips, check Now / Next / Later, then Keep, Send back or Undo. Local preview only; no live host turn is sent.</p>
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

      <div className="v14-before-after" data-testid="v14-iteration-before-after">
        <div>
          <h3 className="s0-sub">Before</h3>
          <p className="s0-note">Hero: current heading. Spacing: current rhythm. No search box yet.</p>
        </div>
        <div>
          <h3 className="s0-sub">After</h3>
          <p className="s0-note">{cards.now[0]}. {cards.next[0]}. {state.chips.length} chip{state.chips.length === 1 ? '' : 's'} selected.</p>
        </div>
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
