import { useMemo } from 'react';
import { BUILD_PACES } from '../../content/questions';
import { buildClarify, clarifySummary, clarifyValue, isChanged } from '../../engine/clarify';
import { buildLoop } from '../../engine/loop';
import type { Answers, DecisionItem } from '../../types';

function QRow({
  item,
  answers,
  onPatch,
}: {
  item: DecisionItem;
  answers: Answers;
  onPatch: (patch: Partial<Answers>) => void;
}) {
  const value = clarifyValue(answers, item);
  const changed = isChanged(answers, item);
  const set = (next: boolean) => onPatch({ clarify: { ...answers.clarify, [item.id]: next } });

  return (
    <div className="vx-qrow" data-conflict={item.kind === 'conflict'}>
      <div className="vx-qrow__main">
        <p className="vx-qrow__q">
          {item.question}
          {item.kind === 'conflict' ? <span className="vx-tag vx-tag--decision">Conflict</span> : null}
          {changed ? <span className="vx-tag vx-tag--verified">Changed</span> : null}
        </p>
        <p className="vx-qrow__why">
          {item.why} <span className="vx-qrow__suggest">Suggested: {item.suggested ? 'Yes' : 'No'}</span>
        </p>
        <p className="vx-qrow__effect">{value ? item.yes : item.no}</p>
      </div>
      <div className="vx-seg" role="group" aria-label={item.question}>
        <button
          type="button"
          className="vx-seg__btn"
          aria-pressed={value}
          onClick={() => set(true)}
        >
          Yes
        </button>
        <button
          type="button"
          className="vx-seg__btn"
          aria-pressed={!value}
          onClick={() => set(false)}
        >
          No
        </button>
      </div>
    </div>
  );
}

export function ClarifyStep({
  answers,
  onPatch,
}: {
  answers: Answers;
  onPatch: (patch: Partial<Answers>) => void;
}) {
  const items = useMemo(() => buildClarify(answers), [answers]);
  const conflicts = items.filter((item) => item.kind === 'conflict');
  const questions = items.filter((item) => item.kind === 'clarify');
  const summary = clarifySummary(answers, items);
  const paceTurns = useMemo(() => {
    const out: Record<string, number> = {};
    BUILD_PACES.forEach((pace) => {
      out[pace.id] = buildLoop({ ...answers, build: { ...answers.build, pace: pace.id } }).turns.length;
    });
    return out;
  }, [answers]);
  const pace = BUILD_PACES.find((item) => item.id === answers.build.pace) ?? BUILD_PACES[1];

  return (
    <div className="vx-clarify">
      <p className="vx-count-line vx-clarify__count">
        {summary.total} quick {summary.total === 1 ? 'question' : 'questions'} for your answers.{' '}
        {summary.changed === 0
          ? 'All are on the suggested answer.'
          : `${summary.changed} changed from the suggested answer.`}{' '}
        {summary.conflicts > 0
          ? `${summary.conflicts} ${summary.conflicts === 1 ? 'settles a conflict' : 'settle conflicts'}.`
          : 'No conflicts found.'}
      </p>

      {conflicts.length > 0 ? (
        <div className="vx-clarify__group">
          <p className="vx-eyebrow">Conflicts found · {conflicts.length}</p>
          <div className="vx-qlist">
            {conflicts.map((item) => (
              <QRow key={item.id} item={item} answers={answers} onPatch={onPatch} />
            ))}
          </div>
        </div>
      ) : null}

      <div className="vx-clarify__group">
        <p className="vx-eyebrow">Quick questions</p>
        <div className="vx-qlist">
          {questions.map((item) => (
            <QRow key={item.id} item={item} answers={answers} onPatch={onPatch} />
          ))}
        </div>
      </div>

      <div className="vx-buildopts">
        <p className="vx-eyebrow">Build options</p>
        <div className="vx-pace__grid" role="group" aria-label="Team pace">
          {BUILD_PACES.map((item) => {
            const selected = item.id === answers.build.pace;
            return (
              <button
                key={item.id}
                type="button"
                className="vx-pace"
                aria-pressed={selected}
                onClick={() => onPatch({ build: { ...answers.build, pace: item.id } })}
              >
                <span className="vx-pace__label">
                  {item.label}
                  {item.id === 'balanced' ? <span className="vx-tag vx-tag--decision">Recommended</span> : null}
                </span>
                <span className="vx-pace__line">{item.line}</span>
                <span className="vx-pace__turns">{paceTurns[item.id]} turns for this project</span>
              </button>
            );
          })}
        </div>
        <label className="vx-toggle vx-toggle--single">
          <input
            type="checkbox"
            className="vx-toggle__input"
            checked={answers.build.animations}
            onChange={(event) => onPatch({ build: { ...answers.build, animations: event.target.checked } })}
          />
          <span className="vx-toggle__box" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="vx-toggle__text">
            <span className="vx-toggle__title">Extra animations</span>
            <span className="vx-toggle__line">
              Ask for motion polish beyond what the look needs. Off by default.
            </span>
          </span>
        </label>
        <p className="vx-count-line">
          Build options: {pace.label} team · extra animations {answers.build.animations ? 'on' : 'off'}.
        </p>
      </div>
    </div>
  );
}
