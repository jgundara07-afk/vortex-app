import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Upload } from 'lucide-react';
import { INTAKE_MAX_CHARS, parseIntake } from '../../engine/intake';
import type { Answers } from '../../types';

function sumFound(found: string[]): string {
  if (found.length === 1) return found[0];
  return `${found.slice(0, -1).join(', ')} and ${found[found.length - 1]}`;
}

export function QuickStart({
  answers,
  onApply,
}: {
  answers: Answers;
  onApply: (patch: Partial<Answers>, nextStep: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const ready = text.trim().length >= 8;

  const read = (raw: string) => {
    const result = parseIntake(raw, answers);
    if (!result.ok) {
      setStatus('I could not find an answer in that. Add a name, or a sentence about what you want to build.');
      return;
    }
    const tail = result.missing.length > 0 ? '' : ' Every answer is ready.';
    setStatus(`Found ${sumFound(result.found)}.${tail}`);
    onApply(result.patch, result.nextStep);
  };

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 120000) {
      setStatus('That file is larger than 120 KB. Paste the key part instead.');
      return;
    }
    try {
      const content = await file.text();
      setText(content.slice(0, INTAKE_MAX_CHARS));
      read(content);
    } catch {
      setStatus('I could not read that file. Paste the text instead.');
    }
  };

  return (
    <div className="vx-quick">
      <button
        type="button"
        className="vx-btn vx-btn--quiet vx-btn--xs vx-quick__toggle"
        aria-expanded={open}
        aria-controls="vx-quick-panel"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? 'Hide the rough-idea box' : 'Have a rough idea or a brief? Paste it in.'}
        {open ? (
          <ChevronUp size={15} strokeWidth={1.25} aria-hidden="true" />
        ) : (
          <ChevronDown size={15} strokeWidth={1.25} aria-hidden="true" />
        )}
      </button>

      {open ? (
        <div id="vx-quick-panel" className="vx-card vx-quick__panel">
          <label className="vx-label" htmlFor="vx-quick-text">
            Rough idea or brief
          </label>
          <textarea
            id="vx-quick-text"
            className="vx-well vx-well--area-sm"
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, INTAKE_MAX_CHARS))}
            placeholder="Dump it in any order. For example: An app for my barber who takes bookings by text. Clients should book and pay. No ads. Warm paper look. Done when a client books in under two minutes."
            maxLength={INTAKE_MAX_CHARS}
            rows={4}
          />
          <div className="vx-quick__row">
            <button type="button" className="vx-btn vx-btn--primary vx-btn--sm" disabled={!ready} onClick={() => read(text)}>
              Read it and fill the wizard
            </button>
            <label className="vx-btn vx-btn--ghost vx-btn--sm vx-quick__file">
              <Upload size={15} strokeWidth={1.25} aria-hidden="true" />
              Upload a .md or .txt brief
              <input
                ref={fileRef}
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                onChange={onFile}
              />
            </label>
          </div>
          <p className="vx-field-help">
            Read in this browser only. Markdown is stripped, the answers are cleaned into plain sentences, and you
            can edit every one. One project at a time: answers stay in this browser.
          </p>
          <p className="vx-quick__status" role="status">
            {status}
          </p>
        </div>
      ) : null}
    </div>
  );
}
