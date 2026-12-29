import { useState } from 'react';
import './r6-stubrun.css';
import { STUB_LOG, STUB_STAGES, stubRunPercent } from './v14StubRunData.ts';

/**
 * V14-A10 labelled stub-run evidence screen.
 * Route: /?screen=stub-run&demo=1
 * Demo data only. No live agent, model or project folder is used. A10 stays PARTIAL until a live run proves it.
 */
export default function V14StubRun() {
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [decision, setDecision] = useState<'open' | 'keep' | 'sendback'>('open');
  const { done, total, percent, openPercent } = stubRunPercent();

  return (
    <section className="s0-card a10-run" data-testid="a10-stub-run" data-mode={mode} data-decision={decision} aria-label="Labelled stub run evidence">
      <p className="a10-demo" data-testid="a10-demo-label">
        Labeled stub run. Demo data from the built-in stub lane. No live agent, model or project folder is used.
      </p>
      <div className="a10-head">
        <div>
          <span className="s0-meta">LIVE LOOP EVIDENCE · STUB</span>
          <h2 className="s0-h2">Run, stage by stage</h2>
        </div>
        <div className="a10-score" aria-label="Percentage boxes from verified checks">
          <div className="a10-box a10-box--done" data-testid="a10-percent">
            <strong>{percent}%</strong>
            <span>{done} of {total} checks verified</span>
          </div>
          <div className="a10-box" data-testid="a10-open-percent">
            <strong>{openPercent}%</strong>
            <span>{total - done} of {total} checks open</span>
          </div>
        </div>
      </div>

      <div className="a10-stages" data-testid="a10-stages" aria-label="Orchestrator and stages">
        <p className="s0-meta">ORCHESTRATOR: LEAD · 5 STAGES</p>
        <ol>
          {STUB_STAGES.map((stage) => (
            <li key={stage.id} className={`a10-stage is-${stage.state}`} data-testid={`a10-stage-${stage.id}`} data-state={stage.state}>
              <strong>{stage.name}</strong>
              <span>{stage.role}</span>
              <em>{stage.state === 'active' ? 'ACTIVE' : stage.state === 'done' ? 'DONE' : 'WAITING'}</em>
            </li>
          ))}
        </ol>
      </div>

      <div className="a10-grid">
        <section className="a10-panel" aria-label="Plain log">
          <div className="s0-meta">PLAIN LOG</div>
          <ol className="a10-log" data-testid="a10-log">
            {STUB_LOG.map((line, index) => (
              <li key={line}><span>{String(index + 1).padStart(2, '0')}</span><p>{line}</p></li>
            ))}
          </ol>
        </section>

        <div className="a10-side">
          <section className="a10-panel a10-checkpoint" data-testid="a10-checkpoint" aria-label="Checkpoint state">
            <div className="s0-meta">CHECKPOINT STATE</div>
            <strong>Paused at checkpoint 1 of 2 · {percent}%</strong>
            <p>1440 x 900 still is waiting. Accept the still to go on, or send one line back.</p>
          </section>

          <section className="a10-panel a10-blocked" data-testid="a10-blocked" aria-label="Blocked state">
            <div className="s0-meta">BLOCKED</div>
            <strong>QA is blocked by the checkpoint decision.</strong>
            <p>No phone-screen check runs until you accept the still or send a change back.</p>
          </section>

          <section className="a10-panel a10-decision" data-testid="a10-decision" aria-label="Decision state">
            <div className="s0-meta">DECISION NEEDED</div>
            {decision === 'open' ? (
              <>
                <strong>Keep the 1440 still, or send one line back?</strong>
                <p>This is demo state. No live run is paused.</p>
                <div className="a10-actions">
                  <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="a10-accept" onClick={() => setDecision('keep')}>Accept still</button>
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="a10-sendback" onClick={() => setDecision('sendback')}>Send back</button>
                </div>
              </>
            ) : (
              <>
                <strong>{decision === 'keep' ? 'Still accepted in the demo state.' : 'Change noted in the demo state.'}</strong>
                <p>{decision === 'keep' ? 'QA can check the next screen in a live run.' : 'The next pass would read this one-line note in a live run.'}</p>
                <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => setDecision('open')}>Reset decision</button>
              </>
            )}
          </section>

          <section className="a10-panel a10-modes" data-testid="a10-modes" aria-label="Auto and manual states">
            <div className="s0-meta">AUTO AND MANUAL</div>
            <div className="a10-toggle" role="group" aria-label="Run mode">
              <button type="button" className={`s0-btn s0-btn--sm ${mode === 'auto' ? 's0-btn--primary' : 's0-btn--ghost'}`} aria-pressed={mode === 'auto'} data-testid="a10-mode-auto" onClick={() => setMode('auto')}>Auto</button>
              <button type="button" className={`s0-btn s0-btn--sm ${mode === 'manual' ? 's0-btn--primary' : 's0-btn--ghost'}`} aria-pressed={mode === 'manual'} data-testid="a10-mode-manual" onClick={() => setMode('manual')}>Manual</button>
            </div>
            <p data-testid="a10-mode-copy">
              {mode === 'auto'
                ? 'Auto: stages move on only after a verified check passes. Checkpoints still stop the run.'
                : 'Manual: each stage waits for your approval before the next stage starts.'}
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
