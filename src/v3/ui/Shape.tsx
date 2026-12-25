import { useState } from 'react';
import { CATALOG, deriveObject, fillObject, proposedNonGoals } from '../catalog.ts';
import { briefComplete } from '../extract.ts';
import { addNonGoal, addOwnAdd, removeNonGoal, removeOwnAdd, toggleFunction, toggleNonGoal } from '../workflow.ts';
import { cx, Tag } from './common.tsx';
import type { ScreenProps } from './types.ts';

export function ShapeScreen({ session, onSession, go, notify }: ScreenProps) {
  const [ownText, setOwnText] = useState('');
  const [ownError, setOwnError] = useState('');
  const [goalText, setGoalText] = useState('');
  const [goalError, setGoalError] = useState('');
  const object = deriveObject(`${session.raw} ${session.brief.name}`);
  const canContinue = session.extracted && briefComplete(session.brief);
  const extraProposals = proposedNonGoals(session.functions, session.nonGoals).filter((line) => !session.nonGoals.includes(line));
  const flow = session.depth === 'flow';

  return (
    <div className="v3-page">
      <p className="v3-eyebrow">{flow ? 'Step 2 of 6 · What it does' : '02 · Shape'}</p>
      <h1 className="v3-h1 v3-step-title" tabIndex={-1}>What does it do?</h1>
      {flow && (
        <p className="v3-lede">Tick the cards that fit. Each card says what it means in plain words. Add a line in your own words if something is missing. The list at the bottom is what you leave out for now.</p>
      )}

      <section aria-label="Functions">
        <div className="v3-sectionhead">
          <h2 className="v3-h2">{flow ? 'What should it do?' : 'Functions'}</h2>
          <span className="v3-note">
            {flow
              ? `${session.functions.length} of ${CATALOG.length} picked · the core card is always on`
              : `${session.functions.length} of ${CATALOG.length} in Scope · capture is always on`}
          </span>
        </div>
        <div className="v3-functions">
          {CATALOG.map((item) => {
            const on = item.always || session.functions.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                disabled={item.always}
                className={cx('v3-card v3-pick', on && 'is-on')}
                onClick={() => onSession(toggleFunction(session, item.id))}
              >
                <span className="v3-pick__top">
                  <Tag tone={on ? 'signal' : 'muted'}>{item.category}</Tag>
                  <span className={cx('v3-pick__state', on && 'is-on')}>{flow ? (item.always ? 'ALWAYS ON' : on ? 'YES' : 'NO') : item.always ? 'CORE' : on ? 'IN SCOPE' : 'SKIPPED'}</span>
                </span>
                <span className="v3-pick__label">{item.label}</span>
                {session.depth === 'flow' && <span className="v3-pick__line">{fillObject(item.line, object)}</span>}
              </button>
            );
          })}
        </div>
      </section>

      <section className="v3-shape-row" aria-label="Own adds">
        <div className="v3-sectionhead">
          <h2 className="v3-h2">{flow ? 'Add your own line' : 'Own adds'}</h2>
          <span className="v3-note">{flow ? 'Anything missing? Say it in your own words. Up to 12.' : 'Your words win. Up to 12.'}</span>
        </div>
        <form
          className="v3-inlineform"
          onSubmit={(event) => {
            event.preventDefault();
            const result = addOwnAdd(session, ownText);
            if (result.error) {
              setOwnError(result.error);
              return;
            }
            setOwnError('');
            setOwnText('');
            onSession(result.session);
            notify('Own add kept in your words.');
          }}
        >
          <label className="v3-sr" htmlFor="v3-own-add">{flow ? 'Add your own line' : 'Own add'}</label>
          <input
            id="v3-own-add"
            aria-label={flow ? 'Add your own line' : 'Own add'}
            className="v3-well v3-well--inline"
            type="text"
            maxLength={120}
            value={ownText}
            onChange={(event) => setOwnText(event.target.value)}
          />
          <button type="submit" className="v3-btn v3-btn--ghost">{flow ? 'Add my line' : 'Add own add'}</button>
        </form>
        {ownError && <p className="v3-error" role="alert">{ownError}</p>}
        {session.ownAdds.length > 0 && (
          <ul className="v3-rows">
            {session.ownAdds.map((entry) => (
              <li key={entry}>
                <span className="v3-rows__text"><Tag tone="signal">KEEP WORDS</Tag> {entry}</span>
                <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={() => onSession(removeOwnAdd(session, entry))}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Non-goals">
        <div className="v3-sectionhead">
          <h2 className="v3-h2">{flow ? 'Leave out for now' : 'Non-goals'}</h2>
          <span className="v3-note">{flow ? 'Things you are happy to skip in the first version. Keep or drop each line.' : 'Auto-proposed from what you skipped. Keep or drop each line.'}</span>
        </div>
        {session.nonGoals.length === 0 ? (
          <p className="v3-note">
            {flow ? 'Nothing listed yet. Add one below, or Vortex will ask you in Your choices.' : 'No non-goals yet. The linter asks one short question in Decide.'}
          </p>
        ) : (
          <ul className="v3-goals">
            {session.nonGoals.map((goal) => (
              <li key={goal} className="v3-goals__row">
                <span>{goal}</span>
                <button
                  type="button"
                  className="v3-btn v3-btn--quiet v3-btn--sm"
                  onClick={() => {
                    onSession(removeNonGoal(session, goal));
                    notify('Non-goal removed.');
                  }}
                >
                  Drop
                </button>
              </li>
            ))}
          </ul>
        )}
        {extraProposals.length > 0 && (
          <div className="v3-chiprow v3-chiprow--tight">
            {extraProposals.map((line) => (
              <button key={line} type="button" className="v3-chip-btn" onClick={() => onSession(toggleNonGoal(session, line))}>
                + {line}
              </button>
            ))}
          </div>
        )}
        <form
          className="v3-inlineform"
          onSubmit={(event) => {
            event.preventDefault();
            const result = addNonGoal(session, goalText);
            if (result.error) {
              setGoalError(result.error);
              return;
            }
            setGoalError('');
            setGoalText('');
            onSession(result.session);
            notify('Non-goal added.');
          }}
        >
          <label className="v3-sr" htmlFor="v3-non-goal">{flow ? 'Add something to leave out' : 'Add a non-goal'}</label>
          <input
            id="v3-non-goal"
            aria-label={flow ? 'Add something to leave out' : 'Add a non-goal'}
            className="v3-well v3-well--inline"
            type="text"
            maxLength={160}
            value={goalText}
            onChange={(event) => setGoalText(event.target.value)}
          />
          <button type="submit" className="v3-btn v3-btn--ghost">{flow ? 'Add to leave-out list' : 'Add non-goal'}</button>
        </form>
        {goalError && <p className="v3-error" role="alert">{goalError}</p>}
      </section>

      <div className="v3-footer-nav">
        <button type="button" className="v3-btn v3-btn--quiet" onClick={() => go('dump')}>{flow ? 'Back: your idea' : 'Back to Dump'}</button>
        <div className="v3-footer-nav__next">
          {!canContinue && <span className="v3-note">{flow ? 'Check your four lines on the first step.' : 'Confirm the brief on Dump first.'}</span>}
          <button type="button" className="v3-btn v3-btn--primary" onClick={() => go('look')} disabled={!canContinue}>
            {flow ? 'Next: pick how it looks' : 'Continue to Look'}
          </button>
        </div>
      </div>
    </div>
  );
}
