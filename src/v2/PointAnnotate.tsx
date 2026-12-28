import { useId, useState, type MouseEvent } from 'react';
import { circledPlain, clampFraction, describePart, noteForMark, type AppShot, type PartDescription } from './annotate.ts';

interface Circle {
  id: string;
  fx: number;
  fy: number;
  part: PartDescription;
}

interface StoredNote {
  id: string;
  circleId: string;
  note: string;
}

interface PointAnnotateProps {
  shot: AppShot | null;
  loading?: boolean;
  unavailableNote?: string;
  onUseNotes: (text: string) => void;
}

/**
 * Point annotate: click the screenshot to put a circle on the part you mean.
 * The circle becomes a plain note. A part is named only when the app's own element box covers it.
 */
export default function PointAnnotate({ shot, loading = false, unavailableNote = '', onUseNotes }: PointAnnotateProps) {
  const baseId = useId();
  const [circles, setCircles] = useState<Circle[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [notes, setNotes] = useState<StoredNote[]>([]);
  const [hint, setHint] = useState('');

  const active = circles.find((circle) => circle.id === activeId) ?? null;

  function placeCircle(event: MouseEvent<HTMLImageElement>) {
    if (!shot || !shot.ok) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fx = clampFraction((event.clientX - rect.left) / rect.width);
    const fy = clampFraction((event.clientY - rect.top) / rect.height);
    const circle: Circle = { id: `${Date.now()}-${circles.length}`, fx, fy, part: describePart(shot, fx, fy) };
    setCircles((prev) => [...prev, circle]);
    setActiveId(circle.id);
    setText('');
    setHint('');
  }

  function addNote() {
    if (!active) return;
    const words = text.trim();
    if (!words) {
      setHint('Write what should change at the circle first.');
      return;
    }
    const result = noteForMark(shot, active.fx, active.fy, words);
    setNotes((prev) => [...prev, { id: `${active.id}-note`, circleId: active.id, note: result.note }]);
    setActiveId(null);
    setText('');
    setHint('');
  }

  function removeNote(id: string) {
    setNotes((prev) => prev.filter((note) => note.id !== id));
  }

  function clearAll() {
    setCircles([]);
    setNotes([]);
    setActiveId(null);
    setText('');
    setHint('');
  }

  if (loading) {
    return (
      <div className="s0-annotate">
        <h3 className="s0-sub">Point at what you mean</h3>
        <p className="s0-note">Taking a screenshot of your app…</p>
      </div>
    );
  }

  if (!shot || !shot.ok) {
    return (
      <div className="s0-annotate">
        <h3 className="s0-sub">Point at what you mean</h3>
        <p className="s0-note">{unavailableNote || 'The app screenshot is not here yet. It appears after the first build.'}</p>
      </div>
    );
  }

  return (
    <div className="s0-annotate" data-testid="point-annotate">
      <h3 className="s0-sub">Point at what you mean</h3>
      <p className="s0-hint">Click the part of your app you want to change. A circle goes there. Then write a few words about it.</p>
      <div className="s0-shot" data-testid="app-shot-frame">
        <img
          src={shot.image}
          alt="Screenshot of your app"
          className="s0-shot__img"
          data-testid="app-shot"
          width={shot.width}
          height={shot.height}
          onClick={placeCircle}
        />
        {circles.map((circle, index) => (
          <span
            key={circle.id}
            className={`s0-shot__ring${circle.id === activeId ? ' is-active' : ''}${notes.some((note) => note.circleId === circle.id) ? ' is-done' : ''}`}
            style={{ left: `${circle.fx * 100}%`, top: `${circle.fy * 100}%` }}
            aria-hidden="true"
          >
            <span>{index + 1}</span>
          </span>
        ))}
      </div>

      {active && (
        <div className="s0-annotate__editor" data-testid="annotate-editor">
          <p className="s0-annotate__part" data-mapped={active.part.mapped ? 'true' : 'false'}>
            {circledPlain(active.part)}
          </p>
          <label className="v2-sr" htmlFor={`${baseId}-text`}>What should change here?</label>
          <input
            id={`${baseId}-text`}
            className="s0-input s0-annotate__input"
            data-testid="annotate-text"
            value={text}
            placeholder="What should change here?"
            onChange={(event) => { setText(event.target.value); setHint(''); }}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addNote(); } }}
          />
          <div className="s0-actions">
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="annotate-add" onClick={addNote} disabled={!text.trim()}>Add note</button>
            <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => { setActiveId(null); setText(''); setHint(''); }}>Cancel</button>
          </div>
          {hint && <p className="s0-note" role="status">{hint}</p>}
        </div>
      )}

      {notes.length > 0 && (
        <ol className="s0-annotate__notes" data-testid="annotate-notes">
          {notes.map((note, index) => (
            <li key={note.id}>
              <span className="s0-rank">{index + 1}</span>
              <p>{note.note}</p>
              <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => removeNote(note.id)}>Remove</button>
            </li>
          ))}
        </ol>
      )}

      <div className="s0-actions">
        <button
          type="button"
          id="s6-annotate-use"
          className="s0-btn s0-btn--primary"
          disabled={notes.length === 0}
          onClick={() => onUseNotes(notes.map((note) => note.note).join(' '))}
        >
          Use these notes in my change
        </button>
        {(circles.length > 0 || notes.length > 0) && (
          <button type="button" className="s0-btn s0-btn--text" onClick={clearAll}>Clear circles</button>
        )}
      </div>
    </div>
  );
}
