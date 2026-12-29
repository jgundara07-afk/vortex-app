import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { copyText } from './engine/download.ts';
import { compileSession } from './v3/compile.ts';
import { briefComplete } from './v3/extract.ts';
import { evaluate } from './v3/linter.ts';
import { STEP_IDS, STEP_LABELS, TOOL_LABELS, emptySession, type Session, type StepId } from './v3/schema.ts';
import { clearSession, exportSessionJson, importSessionJson, loadSession, saveSession } from './v3/storage.ts';
import { acceptDefaults, advanceLoop, confirmExtraction, extractDump, goToLoop, goToStep } from './v3/workflow.ts';

const FLOW_STEP_LABELS: Record<StepId, string> = {
  dump: 'Your idea',
  shape: 'What it does',
  look: 'How it looks',
  decide: 'Your choices',
  ship: 'Your prompt',
  loop: 'Practice run',
};
import { DumpScreen } from './v3/ui/Dump.tsx';
import { ShapeScreen } from './v3/ui/Shape.tsx';
import { LookScreen } from './v3/ui/Look.tsx';
import { DecideScreen } from './v3/ui/Decide.tsx';
import { ShipScreen } from './v3/ui/Ship.tsx';
import { LoopScreen } from './v3/ui/Loop.tsx';
import { EditPanel, Modal, cx } from './v3/ui/common.tsx';

function stepIsOpen(session: Session, step: StepId): boolean {
  if (step === 'dump') return true;
  if (!session.extracted || !briefComplete(session.brief)) return false;
  if (step === 'shape' || step === 'look' || step === 'decide') return true;
  const ev = evaluate(session);
  const open = ev.findings.filter((finding) => (finding.bucket === 'ask' || finding.bucket === 'probe') && !finding.resolved).length;
  return open === 0 && ev.conflicts.length === 0;
}

function stepReason(session: Session, step: StepId): string {
  if (stepIsOpen(session, step)) return '';
  if (!session.extracted || !briefComplete(session.brief)) return 'Confirm the brief on Dump first.';
  return 'Answer the open questions in Decide first.';
}

function downloadJson(session: Session): void {
  const blob = new Blob([exportSessionJson(session)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'vortex-session.json';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [session, setSession] = useState<Session>(() => loadSession());
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [importError, setImportError] = useState('');
  const [past, setPast] = useState<Session[]>([]);
  const lastPush = useRef(0);

  const compiled = useMemo(() => compileSession(session), [session]);
  const evaluation = useMemo(() => evaluate(session), [session]);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const previousStep = useRef<StepId>(session.step);
  useEffect(() => {
    if (previousStep.current === session.step) return;
    previousStep.current = session.step;
    const title = document.querySelector('.v3-step-title');
    if (title instanceof HTMLElement) title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [session.step]);

  const notify = (message: string) => {
    setNotice(message);
  };

  /** Every user change goes through here so Undo can step back. Typing bursts merge into one undo step. */
  const applySession = useCallback(
    (next: Session) => {
      const current = sessionRef.current;
      if (next === current) return;
      const now = Date.now();
      const typing =
        current.step === 'dump' &&
        next.step === 'dump' &&
        next.functions === current.functions &&
        (next.raw !== current.raw || JSON.stringify(next.brief) !== JSON.stringify(current.brief));
      if (!(typing && now - lastPush.current < 1000)) {
        setPast((stack) => [...stack.slice(-29), current]);
      }
      lastPush.current = now;
      sessionRef.current = next;
      setSession(next);
    },
    [],
  );

  const undo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast(past.slice(0, -1));
    lastPush.current = 0;
    setSession(previous);
    setNotice('Undid the last change.');
  }, [past]);

  const go = (step: StepId) => {
    if (!stepIsOpen(session, step)) return;
    applySession(goToStep(session, step));
  };

  const runPalette = (action: () => void) => {
    action();
    setPaletteOpen(false);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      const target = event.target as HTMLElement | null;
      const typingInField = Boolean(target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (mod && event.key.toLowerCase() === 'z' && !event.shiftKey && !typingInField && past.length > 0) {
        event.preventDefault();
        undo();
        return;
      }
      if (mod && event.key === 'Enter' && !event.defaultPrevented) {
        event.preventDefault();
        const current = sessionRef.current;
        if (current.step === 'dump') {
          const hasBrief = Boolean(current.brief.name || current.brief.problem || current.brief.users || current.brief.goal);
          if (hasBrief && briefComplete(current.brief)) {
            applySession(confirmExtraction(current));
          } else if (current.raw.trim().length >= 8) {
            applySession(extractDump(current));
            notify('Idea read. Check the four lines, then press Ctrl+Enter again to continue.');
          } else {
            notify('Add a few more words so Vortex has something to read.');
          }
        } else if (current.step === 'shape' && stepIsOpen(current, 'look')) {
          applySession(goToStep(current, 'look'));
        } else if (current.step === 'look') {
          applySession(goToStep(current, 'decide'));
        } else if (current.step === 'decide') {
          if (stepIsOpen(current, 'ship')) {
            applySession(goToStep(current, 'ship'));
          } else if (evaluation.ask.some((f) => !f.resolved) || evaluation.probe.some((f) => !f.resolved)) {
            applySession(acceptDefaults(current));
            notify('Suggested answers filled in. Change any you like, then press Ctrl+Enter again to go to Ship.');
          } else {
            notify('Settle the conflict above, then press Ctrl+Enter again.');
          }
        } else if (current.step === 'ship') {
          void copyText(compiled.exports[session.build.tool]).then((ok) => {
            notify(ok ? `Copied prompt for ${TOOL_LABELS[session.build.tool]}. Paste it into your coding tool.` : 'Copy failed. Select the prompt text and copy it yourself.');
          });
        } else if (current.step === 'loop') {
          applySession(advanceLoop(current));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, compiled, past, evaluation, applySession, undo]);

  const startOver = () => {
    clearSession();
    const fresh = emptySession();
    fresh.depth = session.depth;
    setPast([]);
    lastPush.current = 0;
    setSession(fresh);
    saveSession(fresh);
    setNotice('New session started. The old session was cleared from this browser.');
  };

  const screenProps = {
    session,
    compiled,
    evaluation,
    onSession: applySession,
    go,
    notify,
    openChange: () => setChangeOpen(true),
  };

  return (
    <div className="v3-app" data-depth={session.depth}>
      <a className="v3-skip" href="#v3-main">Skip to content</a>
      <header className="v3-topbar">
        <div className="v3-topbar__inner">
          <div className="v3-brand">
            <span className="v3-brand__mark" aria-hidden="true" />
            <span className="v3-brand__word">VORTEX</span>
            <span className="v3-brand__sub">spec compiler</span>
          </div>
          <nav className="v3-steps" aria-label="Flow steps">
            {STEP_IDS.map((id, index) => {
              const open = stepIsOpen(session, id);
              const current = session.step === id;
              return (
                                <button key={id} type="button" data-step={id} className={cx('v3-stepbtn', current && 'is-current')} aria-current={current ? 'step' : undefined}
                  disabled={!open}
                  title={open ? `${STEP_LABELS[id]} step` : stepReason(session, id)}
                  onClick={() => go(id)}
                >
                  <span className="v3-stepbtn__num">{index < 5 ? `0${index + 1}` : '→'}</span>
                  <span>{session.depth === 'flow' ? FLOW_STEP_LABELS[id] : STEP_LABELS[id]}</span>
                </button>
              );
            })}
          </nav>
          <div className="v3-top-actions">
            <div className="v3-depth" role="group" aria-label="Depth">
              <button type="button" aria-pressed={session.depth === 'flow'} onClick={() => setSession({ ...session, depth: 'flow' })}>Flow</button>
              <button type="button" aria-pressed={session.depth === 'pro'} onClick={() => setSession({ ...session, depth: 'pro' })}>Pro</button>
            </div>
            {past.length > 0 && (
              <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={undo} title="Undo the last change">Undo</button>
            )}
            {session.extracted && (
              <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={() => setChangeOpen(true)}>Change</button>
            )}
            <button type="button" className="v3-btn v3-btn--ghost v3-btn--sm" onClick={() => setPaletteOpen(true)} aria-label="Open command palette">⌘K</button>
            <button type="button" className="v3-btn v3-btn--ghost v3-btn--sm" onClick={() => setSessionOpen(true)}>Session</button>
          </div>
        </div>
      </header>

      <main id="v3-main" className="v3-main">
        {session.step === 'dump' && <DumpScreen {...screenProps} />}
        {session.step === 'shape' && <ShapeScreen {...screenProps} />}
        {session.step === 'look' && <LookScreen {...screenProps} />}
        {session.step === 'decide' && <DecideScreen {...screenProps} />}
        {session.step === 'ship' && <ShipScreen {...screenProps} />}
        {session.step === 'loop' && <LoopScreen {...screenProps} />}
      </main>

      <footer className="v3-footer">
        <span>Vortex 0.3.0 · local rules, no model key</span>
        <span>Session saved in this browser only</span>
      </footer>

      <div className="v3-sr" role="status" aria-live="polite">{notice}</div>

      <Dialog.Root open={paletteOpen} onOpenChange={setPaletteOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="v3-overlay" />
          <Dialog.Content className="v3-palette" aria-describedby={undefined}>
            <Dialog.Title className="v3-sr">Command palette</Dialog.Title>
            <Command label="Commands" className="v3-cmd">
              <Command.Input className="v3-cmd__input" aria-label="Command" autoFocus />
              <Command.List className="v3-cmd__list">
                <Command.Empty className="v3-cmd__empty">No matching command.</Command.Empty>
                <Command.Group heading="Go to" className="v3-cmd__group">
                  {STEP_IDS.map((id) => {
                    const open = stepIsOpen(session, id);
                    return (
                      <Command.Item
                        key={id}
                        value={`Go to ${STEP_LABELS[id]}`}
                        disabled={!open}
                        className="v3-cmd__item"
                        onSelect={() => runPalette(() => go(id))}
                      >
                        <span>Go to {STEP_LABELS[id]}</span>
                        <span className="v3-cmd__hint">{open ? (session.step === id ? 'current' : 'step') : stepReason(session, id)}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
                <Command.Group heading="Actions" className="v3-cmd__group">
                  <Command.Item
                    value="Switch depth Flow Pro"
                    className="v3-cmd__item"
                    onSelect={() =>
                      runPalette(() => {
                        const depth = session.depth === 'flow' ? 'pro' : 'flow';
                        setSession({ ...session, depth });
                        notify(`Depth set to ${depth === 'flow' ? 'Flow' : 'Pro'}.`);
                      })
                    }
                  >
                    <span>Switch depth to {session.depth === 'flow' ? 'Pro' : 'Flow'}</span>
                    <span className="v3-cmd__hint">{session.depth === 'flow' ? 'short labels, less help text' : 'plain words and why'}</span>
                  </Command.Item>
                  <Command.Item
                    value="Undo last change"
                    disabled={past.length === 0}
                    className="v3-cmd__item"
                    onSelect={() => runPalette(undo)}
                  >
                    <span>Undo last change</span>
                    <span className="v3-cmd__hint">Ctrl+Z outside a text box</span>
                  </Command.Item>
                  <Command.Item
                    value="Accept suggested answers"
                    disabled={!session.extracted || (evaluation.ask.every((f) => f.resolved) && evaluation.probe.every((f) => f.resolved))}
                    className="v3-cmd__item"
                    onSelect={() =>
                      runPalette(() => {
                        applySession(acceptDefaults(session));
                        notify('Suggested answers filled in. You can change any of them in Decide.');
                      })
                    }
                  >
                    <span>Accept suggested answers</span>
                    <span className="v3-cmd__hint">fill every open question with its default</span>
                  </Command.Item>
                  <Command.Item
                    value={`Copy prompt for ${TOOL_LABELS[session.build.tool]}`}
                    disabled={!session.extracted}
                    className="v3-cmd__item"
                    onSelect={() =>
                      runPalette(() => {
                        void copyText(compiled.exports[session.build.tool]).then((ok) => {
                          notify(ok ? `Copied prompt for ${TOOL_LABELS[session.build.tool]}. Paste it into your coding tool.` : 'Copy failed. Open Ship and copy the prompt text.');
                        });
                      })
                    }
                  >
                    <span>Copy prompt for {TOOL_LABELS[session.build.tool]}</span>
                    <span className="v3-cmd__hint">{compiled.exportNames[session.build.tool]}</span>
                  </Command.Item>
                  <Command.Item
                    value="Change panel edit the spec"
                    disabled={!session.extracted}
                    className="v3-cmd__item"
                    onSelect={() => runPalette(() => setChangeOpen(true))}
                  >
                    <span>Open Change panel</span>
                    <span className="v3-cmd__hint">change the plan in one sentence</span>
                  </Command.Item>
                                    <Command.Item value="Start the loop"
                    disabled={!stepIsOpen(session, 'loop')}
                    className="v3-cmd__item"
                    onSelect={() => runPalette(() => applySession(goToLoop(session)))}
                  >
                    <span>Start the loop</span>
                    <span className="v3-cmd__hint">step by step, with approval cards</span>
                  </Command.Item>
                  <Command.Item
                    value="Download session JSON"
                    className="v3-cmd__item"
                    onSelect={() =>
                      runPalette(() => {
                        downloadJson(session);
                        notify('Downloaded vortex-session.json.');
                      })
                    }
                  >
                    <span>Download session JSON</span>
                    <span className="v3-cmd__hint">local file, no network</span>
                  </Command.Item>
                  <Command.Item value="Open session dialog" className="v3-cmd__item" onSelect={() => runPalette(() => setSessionOpen(true))}>
                    <span>Open session dialog</span>
                    <span className="v3-cmd__hint">export, import, delete</span>
                  </Command.Item>
                  <Command.Item value="Start over new session" className="v3-cmd__item" onSelect={() => runPalette(startOver)}>
                    <span>Start over</span>
                    <span className="v3-cmd__hint">clear this browser session</span>
                  </Command.Item>
                </Command.Group>
              </Command.List>
              <div className="v3-cmd__foot" aria-hidden="true">
                <span>↑↓ move</span>
                <span>↵ run</span>
                <span>esc close</span>
              </div>
            </Command>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Modal open={changeOpen} onOpenChange={setChangeOpen} title="Change something" wide>
        <p className="v3-note v3-modal__note">One sentence changes the plan. You get a short update prompt with a delete list, a fresh check, before and after previews, and a version you can go back to.</p>
        <EditPanel session={session} onSession={applySession} notify={notify} idPrefix="v3-change" />
      </Modal>

      <Modal
        open={sessionOpen}
        onOpenChange={(open) => {
          setSessionOpen(open);
          if (!open) {
            setConfirmDelete(false);
            setImportError('');
          }
        }}
        title="Session"
      >
        <p className="v3-note">Saved in this browser only (localStorage). No account, no network, no secrets.</p>
        <div className="v3-session__grid">
          <div className="v3-session__block">
            <h3 className="v3-label">Export</h3>
            <p className="v3-help">Download the whole session as one JSON file. Import it later on any machine.</p>
            <button
              type="button"
              className="v3-btn v3-btn--ghost"
              onClick={() => {
                downloadJson(session);
                notify('Downloaded vortex-session.json.');
              }}
            >
              Export session JSON
            </button>
          </div>
          <div className="v3-session__block">
            <h3 className="v3-label">Import</h3>
            <p className="v3-help">Load a Vortex v3 session file. A bad file is rejected and your saved session stays.</p>
            <input
              id="v3-import"
              className="v3-sr"
              type="file"
              accept=".json,application/json"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                  const text = await file.text();
                  const result = importSessionJson(text);
                  if (!result.ok) {
                    setImportError(result.error);
                  } else {
                    setImportError('');
                    applySession(result.session);
                    saveSession(result.session);
                    setSessionOpen(false);
                    notify('Session loaded from JSON.');
                  }
                } catch {
                  setImportError('That file could not be read.');
                }
                event.target.value = '';
              }}
            />
            <label htmlFor="v3-import" className="v3-btn v3-btn--ghost">Import session JSON</label>
            {importError && <p className="v3-error" role="alert">{importError}</p>}
          </div>
        </div>
        <div className="v3-session__danger">
          {!confirmDelete ? (
            <>
              <h3 className="v3-label">Delete</h3>
              <p className="v3-help">Clear the saved brief, answers, edits and loop progress from this browser.</p>
              <button type="button" className="v3-btn v3-btn--quiet" onClick={() => setConfirmDelete(true)}>Delete this session</button>
            </>
          ) : (
            <>
              <h3 className="v3-label">Delete this session?</h3>
              <p className="v3-help">This clears the saved brief, answers, edits and loop progress in this browser. It cannot be undone.</p>
              <div className="v3-session__confirm">
                <button type="button" className="v3-btn v3-btn--primary" autoFocus onClick={() => setConfirmDelete(false)}>Keep it</button>
                <button
                  type="button"
                  className="v3-btn v3-btn--ghost"
                  onClick={() => {
                    startOver();
                    setConfirmDelete(false);
                    setSessionOpen(false);
                  }}
                >
                  Delete and reset
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
