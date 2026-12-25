import { useState } from 'react';
import { loopProgress } from '../loop.ts';
import { TOOL_LABELS } from '../schema.ts';
import { advanceLoop, approveLoop, runToNextCheckpoint } from '../workflow.ts';
import { CopyButton, DownloadButton, EditPanel, Meter, Preview, Tag, cx } from './common.tsx';
import type { ScreenProps } from './types.ts';

export function LoopScreen({ session, compiled, evaluation, onSession, go, notify, openChange }: ScreenProps) {
  const [vp, setVp] = useState<'1440' | '375'>('1440');
  const progress = loopProgress(session);
  const tool = session.build.tool;
  const toolLabel = TOOL_LABELS[tool];
  const exportName = compiled.exportNames[tool];
  const exportText = compiled.exports[tool];
  const current = progress.current;
  const currentApproval = current?.kind === 'approval' ? progress.approvals.find((entry) => entry.id === current.id) : undefined;
  const waitingOnApproval = Boolean(currentApproval);
  const stepNumber = Math.min(progress.turnIndex + 1, progress.total);
  const flow = session.depth === 'flow';

  return (
    <div className="v3-page v3-page--wide">
      <p className="v3-eyebrow">{flow ? 'Step 6 of 6 · Practice run' : '06 · Loop'}</p>
      <h1 className="v3-h1 v3-step-title" tabIndex={-1}>{compiled.title}</h1>
      <p className="v3-stub">
        {flow
          ? 'Practice run only. No model is called and no code is written here. These steps follow local rules on this device, so you can see what a builder would do next.'
          : 'Local stub — no model key. These steps follow local rules; nothing leaves this browser.'}
      </p>

      <div className="v3-loop">
        <div className="v3-loop__main">
          <section className="v3-card v3-loop__status" aria-label="Orchestrator">
            <div className="v3-sectionhead v3-sectionhead--tight">
              <span className="v3-eyebrow">{flow ? 'Practice run' : 'Orchestrator'} · step {stepNumber} of {progress.total}</span>
              <Tag tone={progress.complete ? 'ok' : 'signal'}>{progress.complete ? 'LOOP CLOSED' : current?.kind === 'approval' ? 'NEEDS YOU' : 'RUNNING'}</Tag>
            </div>
            <h2 className="v3-h2">{current ? current.title : 'Handoff ready'}</h2>
            <p className="v3-loop__narration">{current ? current.narration : progress.nextLine}</p>
            {progress.needs.length > 0 && (
              <ul className="v3-loop__needs">
                {progress.needs.map((line) => <li key={line}>{line}</li>)}
              </ul>
            )}
            <div className="v3-loop__actions">
              {progress.complete ? (
                <>
                  <CopyButton
                    text={exportText}
                    label={`Copy prompt for ${toolLabel}`}
                    copiedLabel={`Copied for ${toolLabel}`}
                    className="v3-btn v3-btn--primary"
                    notify={notify}
                  />
                  <DownloadButton fileName={exportName} text={exportText} label={`Download ${exportName}`} notify={notify} />
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="v3-btn v3-btn--primary"
                    onClick={() => onSession(advanceLoop(session))}
                    disabled={waitingOnApproval}
                  >
                    Next step
                  </button>
                  <button
                    type="button"
                    className="v3-btn v3-btn--ghost"
                    onClick={() => onSession(runToNextCheckpoint(session))}
                    disabled={waitingOnApproval}
                  >
                    Run to next checkpoint
                  </button>
                </>
              )}
            </div>
            {!progress.complete && waitingOnApproval && (
              <p className="v3-note">Approve the card below to continue. Next step waits for your approval.</p>
            )}
          </section>

          {currentApproval && (
            <section className="v3-card v3-approval" aria-label="Approval card">
              <div className="v3-question__head">
                <Tag tone="signal">APPROVAL NEEDED</Tag>
                <span className="v3-question__map">{compiled.title} · {toolLabel}</span>
              </div>
              <h2 className="v3-h2">{currentApproval.title}</h2>
              <p className="v3-approval__question">{currentApproval.question}</p>
              {currentApproval.state === 'changes' && (
                <p className="v3-approval__changes">Changes requested. Open Change, edit the plan, then approve again.</p>
              )}
              <div className="v3-approval__actions">
                <button type="button" className="v3-btn v3-btn--primary" onClick={() => onSession(approveLoop(session, currentApproval.id, 'approved'))}>
                  Approve
                </button>
                <button
                  type="button"
                  className="v3-btn v3-btn--ghost"
                  onClick={() => {
                    onSession(approveLoop(session, currentApproval.id, 'changes'));
                    openChange();
                  }}
                >
                  Request a change
                </button>
              </div>
              <p className="v3-note">The critic is read-only and never approves its own work. Only you can approve a step.</p>
            </section>
          )}

          <div className="v3-card">
            <Meter
              percent={progress.percent}
              label={flow ? 'how much is checked off' : 'vs definition of done'}
              items={progress.definition.map((item) => ({ id: item.id, label: item.label, done: item.done }))}
            />
          </div>

          <section aria-label="Step log">
            <div className="v3-sectionhead">
              <h2 className="v3-h2">{flow ? 'What happens, in order' : 'Step log'}</h2>
              <span className="v3-note">{progress.turnIndex} of {progress.total} steps done</span>
            </div>
            <ol className="v3-looplog">
              {progress.steps.map((step, index) => {
                const state = index < progress.turnIndex ? 'done' : index === progress.turnIndex ? 'current' : 'future';
                return (
                  <li key={step.id} className={cx('v3-looplog__row', `is-${state}`)}>
                    <span className="v3-looplog__num">{String(index + 1).padStart(2, '0')}</span>
                    <span className="v3-looplog__body">
                      <span className="v3-looplog__top">
                        <span className="v3-looplog__worker">{step.worker}</span>
                        <Tag tone={step.kind === 'approval' ? 'signal' : step.kind === 'checkpoint' ? 'ok' : 'muted'}>
                          {step.kind === 'work' ? 'WORK' : step.kind.toUpperCase()}
                        </Tag>
                      </span>
                      <strong>{step.title}</strong>
                      <span className="v3-looplog__line">
                        {state === 'future' ? (step.kind === 'approval' ? `${step.worker} waits for your approval.` : 'Waiting in the queue.') : step.narration}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <EditPanel session={session} onSession={onSession} notify={notify} />
        </div>

        <aside className="v3-loop__side" aria-label="Checkpoint, workers and handoff">
          <div className="v3-card v3-preview-panel">
            <div className="v3-sectionhead v3-sectionhead--tight">
              <span className="v3-eyebrow">Preview checkpoint {progress.checkpointDone} of 2</span>
              <div className="v3-seg v3-seg--sm" role="group" aria-label="Preview width">
                <button type="button" aria-pressed={vp === '1440'} onClick={() => setVp('1440')}>1440</button>
                <button type="button" aria-pressed={vp === '375'} onClick={() => setVp('375')}>375</button>
              </div>
            </div>
            <Preview session={session} vp={vp} />
            <p className="v3-note">Token preview drawn from your reference. It is not a screenshot of a built app.</p>
          </div>

          <div className="v3-card">
            <div className="v3-sectionhead v3-sectionhead--tight">
              <h2 className="v3-h2">{flow ? 'Who does what' : 'Workers'}</h2>
              <span className="v3-note">{flow ? 'Practice only. No real helpers.' : 'Local stub'}</span>
            </div>
            <ul className="v3-workers">
              {progress.workers.map((worker) => (
                <li key={worker.name}>
                  <span className="v3-workers__name">{worker.name}</span>
                  <Tag tone={worker.status === 'working' ? 'signal' : worker.status === 'done' ? 'ok' : 'muted'}>
                    {worker.status === 'working' ? 'WORKING' : worker.status === 'done' ? 'VERIFIED' : 'WAITING'}
                  </Tag>
                  <span className="v3-workers__line">{worker.line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="v3-card">
            <p className="v3-eyebrow">Handoff</p>
            <p className="v3-exportbar__file">{exportName}</p>
            <p className="v3-note">For {toolLabel} · {compiled.wordCount} words · 12 parts · {compiled.acceptance.length} checks · completeness {evaluation.completeness.percent}%</p>
            <div className="v3-loop__handoff">
              <DownloadButton fileName={exportName} text={exportText} label={`Download ${exportName}`} notify={notify} />
              <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={() => go('ship')}>{flow ? 'Back: my prompt' : 'Back to Ship'}</button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
