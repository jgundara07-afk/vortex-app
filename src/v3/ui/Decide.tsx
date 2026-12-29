import { TOOL_IDS, TOOL_LABELS, type ToolId } from '../schema.ts';
import { optionLabel, ruleById, type Finding } from '../linter.ts';
import { acceptDefaults, answer, clearAnswer, setBuild, settleConflict } from '../workflow.ts';
import { DecisionList, LintList, Tag, cx } from './common.tsx';
import type { ScreenProps } from './types.ts';

const PACE_OPTIONS: Array<{ id: 'fast' | 'balanced' | 'deep'; label: string; line: string }> = [
  { id: 'fast', label: 'Fast', line: 'One pass · about 6 steps · ~70s · ~2k tokens' },
  { id: 'balanced', label: 'Balanced', line: 'Normal pass and checks · about 9 steps · ~2 min · ~4k tokens' },
  { id: 'deep', label: 'Deep', line: 'One extra read-only review pass · about 12 steps · ~3 min · ~6k tokens' },
];

const TOOL_LINES: Record<ToolId, string> = {
  chat: 'Saved as VORTEX-PROMPT.md. Paste it as the first message in the chat.',
  claude: 'Saved as CLAUDE.md in the project root. Claude Code reads it before every task.',
  opencode: 'Saved as AGENTS.md. The /vortex command wrapper runs the local compiler and pastes it.',
  codex: 'Saved as AGENTS.md in the project root. Codex reads it before every task.',
  freebuff: 'Saved as FREEBUFF-PROMPT.md. Paste it as the task message.',
};

function QuestionCard({
  finding,
  session,
  onSession,
}: {
  finding: Finding;
  session: ScreenProps['session'];
  onSession: ScreenProps['onSession'];
}) {
  const rule = ruleById(finding.id);
  const flow = session.depth === 'flow';
  return (
    <article className={cx('v3-card v3-question', finding.resolved && 'is-resolved')}>
      <div className="v3-question__head">
        <Tag tone={finding.resolved ? (finding.source === 'user' ? 'signal' : 'line') : 'ok'}>
          {finding.resolved ? (finding.source === 'user' ? 'YOUR PICK' : flow ? 'SUGGESTION KEPT' : 'DEFAULT KEPT') : 'OPEN'}
        </Tag>
        <span className="v3-question__map">{finding.mapsTo.prd} · {finding.mapsTo.prompt.split(' — ')[0]}</span>
      </div>
      <h3 className="v3-question__title">{finding.question}</h3>
      {session.depth === 'flow' && <p className="v3-help">{finding.why} <span>{finding.relevance}</span></p>}
      <div className="v3-options" role="group" aria-label={finding.question}>
        {finding.options.map((option) => {
          const on = finding.answer === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={cx('v3-option', on && 'is-on')}
              aria-pressed={on}
              onClick={() => onSession(answer(session, finding.id, option.id))}
            >
              <span className="v3-option__label">{option.label}</span>
              {option.effect && <span className="v3-option__effect">{option.effect}</span>}
            </button>
          );
        })}
      </div>
      {!finding.resolved ? (
        <div className="v3-question__foot">
          <span className="v3-note">{flow ? 'Already picked' : 'Preselected'}: {optionLabel(rule, finding.defaultValue)}</span>
          <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={() => onSession(answer(session, finding.id, finding.defaultValue))}>
            {flow ? 'Keep this pick' : 'Use default'}
          </button>
        </div>
      ) : (
        finding.source === 'user' && (
          <div className="v3-question__foot">
            <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={() => onSession(clearAnswer(session, finding.id))}>
              {flow ? 'Undo my pick' : 'Back to default'}
            </button>
          </div>
        )
      )}
    </article>
  );
}

function ConsentCard({
  finding,
  session,
  onSession,
}: {
  finding: Finding;
  session: ScreenProps['session'];
  onSession: ScreenProps['onSession'];
}) {
  const isYes = finding.answer === true;
  const flow = session.depth === 'flow';
  return (
    <article className={cx('v3-card v3-consent', isYes && 'is-yes')}>
      <div className="v3-question__head">
        <Tag tone={isYes ? 'signal' : 'line'}>{isYes ? (flow ? 'YES · ALLOWED' : 'ALLOWED') : flow ? 'NO · SAFE DEFAULT' : 'NO · DEFAULT'}</Tag>
        <span className="v3-question__map">{finding.mapsTo.prd} · {finding.mapsTo.prompt.split(' — ')[0]}</span>
      </div>
      <h3 className="v3-question__title">{finding.question}</h3>
      <p className="v3-consequence">{finding.consequence}</p>
      <div className="v3-consent__row">
        <div className="v3-seg" role="group" aria-label={finding.question}>
          <button type="button" aria-pressed={!isYes} onClick={() => onSession(answer(session, finding.id, false))}>No</button>
          <button type="button" aria-pressed={isYes} onClick={() => onSession(answer(session, finding.id, true))}>Yes</button>
        </div>
        <p className="v3-note">{flow ? `${isYes ? 'If you allow it' : 'If you keep No'}: ${isYes ? finding.allowance : finding.refusal}` : isYes ? finding.allowance : finding.refusal}</p>
      </div>
    </article>
  );
}

export function DecideScreen({ session, compiled, evaluation, onSession, go }: ScreenProps) {
  const unresolved = evaluation.findings.filter((f) => !f.resolved && (f.bucket === 'ask' || f.bucket === 'probe'));
  const ready = unresolved.length === 0 && evaluation.conflicts.length === 0;
  const passCount = compiled.lint.filter((check) => check.pass).length;
  const failing = compiled.lint.filter((check) => !check.pass);
  const flow = session.depth === 'flow';
  const defaultText = (finding: Finding) => {
    const rule = ruleById(finding.id);
    return rule?.options?.length ? optionLabel(rule, finding.answer) : String(finding.answer);
  };

  return (
    <div className="v3-page">
      <p className="v3-eyebrow">{flow ? 'Step 4 of 6 · Your choices' : '04 · Decide'}</p>
      <h1 className="v3-h1 v3-step-title" tabIndex={-1}>Decide the rest.</h1>
      <p className="v3-lede">
        {flow
          ? 'Only questions that change the build show up here. Each card says why it is asked and where the answer goes in your prompt. Suggestions are already picked. Anything that spends money, sends messages or shares data starts at No. Ctrl/⌘ + Enter keeps the suggestions.'
          : 'Only questions that change this build appear. Each one maps to a PRD section and one prompt part. Defaults are picked. Consent starts at No.'}
      </p>

      <div className="v3-lintbar">
        <span className="v3-lintbar__label">{flow ? 'CHECKS' : 'LINTER'}</span>
        <Tag tone={ready ? 'ok' : 'line'}>{unresolved.length} open</Tag>
        <Tag tone="muted">{evaluation.orphanQuestions} orphan questions</Tag>
        <Tag tone="muted">{passCount}/{compiled.lint.length} rules pass</Tag>
        <span className="v3-lintbar__spacer" />
        <button
          type="button"
          className="v3-btn v3-btn--ghost v3-btn--sm"
          disabled={evaluation.ask.every((f) => f.resolved) && evaluation.probe.every((f) => f.resolved)}
          onClick={() => onSession(acceptDefaults(session))}
        >
          Accept suggested answers
        </button>
      </div>

      {evaluation.conflicts.length > 0 && (
        <section aria-label="Conflicts">
          <h2 className="v3-h2">{flow ? 'Two of your choices clash. Pick one.' : 'Conflicts'}</h2>
          {evaluation.conflicts.map((conflict) => (
            <article key={conflict.id} className="v3-card v3-conflict">
              <p className="v3-eyebrow">Conflict</p>
              <h3 className="v3-question__title">{conflict.title}</h3>
              <p className="v3-help">{conflict.detail}</p>
              <div className="v3-conflict__actions">
                {conflict.options.map((option, index) => (
                  <button
                    key={option.id}
                    type="button"
                    className={cx('v3-btn', index === 1 ? 'v3-btn--primary' : 'v3-btn--ghost')}
                    onClick={() => onSession(settleConflict(session, conflict.id, option.id))}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}

      <section aria-label="Ask product choices">
        <div className="v3-sectionhead">
          <h2 className="v3-h2">{flow ? 'Your choices' : 'Ask — product choices'}</h2>
          {evaluation.ask.length > 0 && (
            <span className="v3-note">{evaluation.ask.length} {flow ? 'to answer' : `question${evaluation.ask.length === 1 ? '' : 's'} for this build`}</span>
          )}
        </div>
        <div className="v3-questions">
          {evaluation.ask.map((finding) => (
            <QuestionCard key={finding.id} finding={finding} session={session} onSession={onSession} />
          ))}
        </div>
      </section>

      <section aria-label="Probe machine facts">
        <div className="v3-sectionhead">
          <h2 className="v3-h2">{flow ? 'Where it runs' : 'Probe — machine facts'}</h2>
          {evaluation.probe.length > 0 && (
            <span className="v3-note">{evaluation.probe.length} {flow ? 'to answer' : `question${evaluation.probe.length === 1 ? '' : 's'} for this build`}</span>
          )}
        </div>
        <div className="v3-questions">
          {evaluation.probe.map((finding) => (
            <QuestionCard key={finding.id} finding={finding} session={session} onSession={onSession} />
          ))}
        </div>
      </section>

      <section aria-label="Consent choices">
        <div className="v3-sectionhead">
          <h2 className="v3-h2">{flow ? 'Permission checks' : 'Consent — consequential'}</h2>
          <span className="v3-note">{flow ? 'Read what happens first. Each one starts at No.' : 'Plain consequence. Default is No.'}</span>
        </div>
        <div className="v3-questions">
          {evaluation.consents.map((finding) => (
            <ConsentCard key={finding.id} finding={finding} session={session} onSession={onSession} />
          ))}
        </div>
      </section>

      <section className="v3-card v3-buildopts" aria-label="Build options">
        <div className="v3-sectionhead v3-sectionhead--tight">
          <h2 className="v3-h2">{flow ? 'How it gets built' : 'Build options'}</h2>
          <span className="v3-note">{flow ? 'Rough guide only. Times and token counts are estimates, not measured.' : 'Local estimates, not measured.'}</span>
        </div>
        <div className="v3-field">
          <span className="v3-label" id="v3-pace-label">{flow ? 'How much work should the builder do?' : 'Pace and spend cap'}</span>
          <div className="v3-options v3-options--row" role="group" aria-labelledby="v3-pace-label">
            {PACE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={cx('v3-option', session.build.pace === option.id && 'is-on')}
                aria-pressed={session.build.pace === option.id}
                onClick={() => onSession(setBuild(session, { pace: option.id }))}
              >
                <span className="v3-option__label">{option.label}</span>
                <span className="v3-option__effect">{option.line}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="v3-buildopts__row">
          <div className="v3-field">
            <span className="v3-label" id="v3-anim-label">{flow ? 'Small animations' : 'Extra animations'}</span>
            <div className="v3-seg" role="group" aria-labelledby="v3-anim-label">
              <button type="button" aria-pressed={!session.build.animations} onClick={() => onSession(setBuild(session, { animations: false }))}>Off</button>
              <button type="button" aria-pressed={session.build.animations} onClick={() => onSession(setBuild(session, { animations: true }))}>On</button>
            </div>
            <p className="v3-note">{flow ? 'On adds small polish under 300ms. Most people leave this Off.' : 'On adds small polish under 300ms. Off is the default.'}</p>
          </div>
          <div className="v3-field">
            <span className="v3-label" id="v3-subagents-label">{flow ? 'Extra helpers' : 'Helper subagents'}</span>
            <div className="v3-seg" role="group" aria-labelledby="v3-subagents-label">
              <button type="button" aria-pressed={!session.build.subagents} onClick={() => onSession(setBuild(session, { subagents: false }))}>Off</button>
              <button type="button" aria-pressed={session.build.subagents} onClick={() => onSession(setBuild(session, { subagents: true }))}>On</button>
            </div>
            <p className="v3-note">{flow ? 'On lets helpers work on separate files at the same time. It can be faster and uses more tokens (about twice as many). On by default.' : 'On splits work by owner. Faster wall time, more tokens (estimate ~2×). On by default.'}</p>
          </div>
        </div>
        <div className="v3-field">
          <span className="v3-label" id="v3-tool-label">{flow ? 'Which coding tool will build it?' : 'Target coding tool'}</span>
          <div className="v3-options v3-options--row" role="group" aria-labelledby="v3-tool-label">
            {TOOL_IDS.map((tool) => (
              <button
                key={tool}
                type="button"
                className={cx('v3-option', session.build.tool === tool && 'is-on')}
                aria-pressed={session.build.tool === tool}
                onClick={() => onSession(setBuild(session, { tool }))}
              >
                <span className="v3-option__label">{TOOL_LABELS[tool]}</span>
              </button>
            ))}
          </div>
          <p className="v3-note">{TOOL_LINES[session.build.tool]} {flow ? 'The prompt itself is the same whichever tool you pick.' : 'The prompt body is the same for every tool.'}</p>
        </div>
      </section>

      <section aria-label="Defaults logged">
        <div className="v3-sectionhead">
          <h2 className="v3-h2">{flow ? 'Choices Vortex made for you' : 'Defaults — technical judgment logged'}</h2>
          <span className="v3-note">{flow ? 'No need to answer these. Each line shows what was picked and why.' : 'No input needed. Each line shows why it was picked.'}</span>
        </div>
        <div className="v3-card v3-defaults">
          {evaluation.defaults.map((finding) => (
            <article key={finding.id} className="v3-defaults__row">
              <div className="v3-defaults__top">
                <h3 className="v3-defaults__q">{finding.question}</h3>
                <Tag tone="muted">DEFAULT</Tag>
              </div>
              <p className="v3-default__choice">{defaultText(finding)}</p>
              <p className="v3-note">
                {finding.why}{' '}
                <span className="v3-defaults__map">{finding.mapsTo.prd} · {finding.mapsTo.prompt.split(' — ')[0]}</span>
              </p>
            </article>
          ))}
        </div>
      </section>

      {failing.length > 0 && (
        <section aria-label="Linter checks">
          <div className="v3-sectionhead">
            <h2 className="v3-h2">{flow ? 'Checks to fix before you go on' : 'Linter — failing checks'}</h2>
            <span className="v3-note">{flow ? 'The checks that pass are listed on the last step.' : 'Passing checks are listed on Ship. Fix these before the handoff.'}</span>
          </div>
          <div className="v3-card">
            <LintList checks={failing} />
          </div>
        </section>
      )}

      <details className="v3-log">
        <summary>{flow ? 'What was decided' : 'Decision log'} · {session.decisions.length} entries</summary>
        <p className="v3-note">{flow ? 'What was picked for you, what you changed, and where it goes in your prompt.' : 'Why each default was picked, what you changed, and where it lands.'}</p>
        <DecisionList decisions={session.decisions} />
      </details>

      <div className="v3-footer-nav">
        <button type="button" className="v3-btn v3-btn--quiet" onClick={() => go('look')}>{flow ? 'Back: how it looks' : 'Back to Look'}</button>
        <div className="v3-footer-nav__next">
          {!ready && (
            <span className="v3-note">
              {unresolved.length > 0 ? `${unresolved.length} question${unresolved.length === 1 ? '' : 's'} still to answer.` : ''}
              {unresolved.length > 0 && evaluation.conflicts.length > 0 ? ' ' : ''}
              {evaluation.conflicts.length > 0 ? `${evaluation.conflicts.length} clash${evaluation.conflicts.length === 1 ? '' : 'es'} to settle.` : ''}
            </span>
          )}
          <button type="button" className="v3-btn v3-btn--primary" onClick={() => go('ship')} disabled={!ready}>
            {flow ? 'Next: get my prompt' : 'Continue to Ship'}
          </button>
        </div>
      </div>
    </div>
  );
}
