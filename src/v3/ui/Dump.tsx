import { useState } from 'react';
import { briefComplete, EXAMPLES } from '../extract.ts';
import { confirmExtraction, dumpInput, extractDump, updateBrief } from '../workflow.ts';
import { cx } from './common.tsx';
import type { ScreenProps } from './types.ts';

const FIELD_LABELS: Array<{
  key: 'name' | 'problem' | 'users' | 'goal';
  label: string;
  flowLabel: string;
  example: string;
  multiline: boolean;
  rows?: number;
  max: number;
}> = [
  { key: 'name', label: 'Name', flowLabel: 'What is it called?', example: 'For example: Chair & Comb', multiline: false, max: 80 },
  {
    key: 'problem',
    label: 'Problem',
    flowLabel: 'What is wrong today?',
    example: 'For example: clients text at all hours and two people get the same slot.',
    multiline: true,
    rows: 3,
    max: 600,
  },
  { key: 'users', label: 'Users', flowLabel: 'Who will use it?', example: 'For example: a barber and their clients.', multiline: false, max: 400 },
  {
    key: 'goal',
    label: 'Goal',
    flowLabel: 'What does done look like?',
    example: 'For example: a client books and pays a deposit in under two minutes.',
    multiline: true,
    rows: 2,
    max: 400,
  },
];

export function DumpScreen({ session, onSession, go, notify }: ScreenProps) {
  const [fileError, setFileError] = useState('');
  const [rawError, setRawError] = useState('');
  // True right after reading the idea, so a second Ctrl+Enter confirms instead of reading it again.
  const [fresh, setFresh] = useState(false);
  const flow = session.depth === 'flow';
  const hasBrief = Boolean(session.brief.name || session.brief.problem || session.brief.users || session.brief.goal);
  const complete = briefComplete(session.brief);

  const extract = () => {
    if (session.raw.trim().length < 8) {
      setRawError('Add a few more words so Vortex has something to read.');
      return;
    }
    setRawError('');
    const next = extractDump(session);
    onSession(next);
    setFresh(true);
    notify(flow ? 'Idea read. Check the four lines below and fix anything that is wrong.' : 'Brief read. Check the four lines and edit anything that is wrong.');
  };

  const confirm = () => {
    if (!complete) return;
    onSession(confirmExtraction(session));
    notify(flow ? 'Your idea is saved. Next, pick what it should do.' : 'Brief confirmed. Shape the build next.');
    go('shape');
  };

  return (
    <div className="v3-page">
      <p className="v3-eyebrow">{flow ? 'Step 1 of 6 · Your idea' : '01 · Dump'}</p>
      <h1 className="v3-h1 v3-step-title" tabIndex={-1}>What should Vortex build?</h1>
      <p className="v3-lede">
        {flow
          ? 'Type your idea the way you would tell a friend. One line is enough. Next, Vortex reads it back as four short lines. Fix anything it got wrong.'
          : 'Write it messy. One line or a page. Vortex pulls out the problem, the users and the goal, then asks you to confirm each one.'}
      </p>

      <section className="v3-card v3-dump" aria-label="Your idea">
        <div className="v3-dump__examples">
          <span className="v3-label">{flow ? 'No idea yet? Try one of these' : 'No idea yet? Start from an example'}</span>
          <div className="v3-chiprow">
            {EXAMPLES.map((example) => (
              <button
                key={example.id}
                type="button"
                className="v3-chip-btn"
                title={example.line}
                onClick={() => {
                  onSession(dumpInput(session, example.text, 'example'));
                  setRawError('');
                  setFresh(false);
                  notify(flow ? `Example filled in: ${example.label}. Change any words you like.` : `Example filled in: ${example.label}. Extract the brief, or edit the text first.`);
                }}
              >
                {example.label}
                <span>{example.line}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="v3-label" htmlFor="v3-raw">{flow ? 'Your idea, in your own words' : 'Your idea'}</label>
        <textarea
          id="v3-raw"
          autoFocus={!session.raw}
          className="v3-well v3-well--dump"
          rows={8}
          value={session.raw}
          maxLength={20000}
          aria-describedby="v3-raw-meta"
          onChange={(event) => {
            setRawError('');
            setFresh(false);
            onSession(dumpInput(session, event.target.value, session.source === 'file' ? 'paste' : session.source));
          }}
          onKeyDown={(event) => {
            // After the idea is read, let Ctrl+Enter bubble up so it confirms the four lines and moves on.
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !(complete && (fresh || session.extracted))) {
              event.preventDefault();
              extract();
            }
          }}
        />
        <div className="v3-dump__meta" id="v3-raw-meta">
          <span className="v3-note">{session.raw.length.toLocaleString('en-US')} of 20,000 characters · saved in this browser only</span>
          <div className="v3-dump__file">
            <input
              id="v3-file"
              className="v3-sr"
              type="file"
              accept=".md,.txt,text/markdown,text/plain"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                  const text = await file.text();
                  onSession(dumpInput(session, text.slice(0, 20000), 'file'));
                  setFileError('');
                  setRawError('');
                  notify(`Loaded ${file.name}. Read it when you are ready.`);
                } catch {
                  setFileError('That file could not be read. Paste the text into the box instead.');
                }
                event.target.value = '';
              }}
            />
            <label htmlFor="v3-file" className="v3-btn v3-btn--ghost v3-btn--sm">
              {flow ? 'Or upload a text file' : 'Upload .md or .txt'}
            </label>
            {fileError && <span className="v3-error" role="alert">{fileError}</span>}
          </div>
        </div>
        <div className="v3-dump__actions">
          <button type="button" className="v3-btn v3-btn--primary" onClick={extract} disabled={session.raw.trim().length < 8}>
            {flow ? 'Read my idea back' : 'Extract the brief'}
          </button>
          <span className="v3-note">
            {flow ? 'Vortex reads your words on this device. Nothing is sent anywhere. Ctrl/⌘ + Enter does the same.' : 'Local rules only. No model key. ⌘↵ also runs it.'}
          </span>
        </div>
        {rawError && <p className="v3-error" role="alert">{rawError}</p>}
      </section>

      {hasBrief && (
        <section className="v3-card v3-confirm" aria-label="Extraction confirm">
          <div className="v3-confirm__head">
            <div>
              <p className="v3-eyebrow">{flow ? 'What Vortex heard' : 'Extraction confirm'}</p>
              <h2 className="v3-h2">{flow ? 'Four lines from your words. Change anything that is wrong.' : session.extracted ? 'Edit any line, then continue.' : 'Check these four lines.'}</h2>
            </div>
            <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={extract}>
              Read it again
            </button>
          </div>
          <div className="v3-confirm__grid">
            {FIELD_LABELS.map((field) => (
              <div key={field.key} className={cx('v3-field', field.multiline && 'v3-field--wide')}>
                <label className="v3-label" htmlFor={`v3-brief-${field.key}`}>
                  {flow ? field.flowLabel : field.label}
                  <span className={session.brief[field.key].trim() ? 'v3-field__found' : 'v3-field__missing'}>
                    {session.brief[field.key].trim() ? (flow ? 'taken from your words' : 'found in your text') : 'needs your words'}
                  </span>
                </label>
                {field.multiline ? (
                  <textarea
                    id={`v3-brief-${field.key}`}
                    className="v3-well"
                    rows={field.rows ?? 2}
                    maxLength={field.max}
                    value={session.brief[field.key]}
                    onChange={(event) => onSession(updateBrief(session, { [field.key]: event.target.value }))}
                  />
                ) : (
                  <input
                    id={`v3-brief-${field.key}`}
                    className="v3-well"
                    type="text"
                    maxLength={field.max}
                    value={session.brief[field.key]}
                    onChange={(event) => onSession(updateBrief(session, { [field.key]: event.target.value }))}
                  />
                )}
                {flow && <span className="v3-help">{field.example}</span>}
              </div>
            ))}
          </div>
          <div className="v3-confirm__foot">
            <button type="button" className="v3-btn v3-btn--primary" onClick={confirm} disabled={!complete}>
              {flow ? 'Looks right — pick what it does' : session.extracted ? 'Back to Shape' : 'Confirm and shape'}
            </button>
            <span className="v3-note">
              {complete
                ? flow
                  ? 'Every line comes from your words or your edits. Press Ctrl/⌘ + Enter to go on.'
                  : 'Every line comes from your words or your edits.'
                : 'Fill all four lines to continue. Edit any line directly.'}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
