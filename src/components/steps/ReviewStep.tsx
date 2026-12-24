import { BUILD_PACES, HOUSE_RULES, MUST_HAVES, MUST_NOTS, STEPS } from '../../content/questions';
import { getReference } from '../../content/references';
import { buildClarify, clarifySummary } from '../../engine/clarify';
import type { LoopPlan } from '../../engine/loop';
import { customLabel, isCustomId, oneLine, specContents } from '../../engine/spec';
import type { Answers } from '../../types';

function labelFor(id: string, kind: 'must' | 'never'): string {
  if (isCustomId(id)) return customLabel(id);
  const list = kind === 'must' ? MUST_HAVES : MUST_NOTS;
  return list.find((opt) => opt.id === id)?.title ?? id;
}

export function ReviewStep({
  answers,
  plan,
  onEdit,
}: {
  answers: Answers;
  plan: LoopPlan | null;
  onEdit: (step: number) => void;
}) {
  const reference = getReference(answers.look);
  const mustHaves = answers.mustHaves.map((id) => labelFor(id, 'must'));
  const mustNots = answers.mustNots.map((id) => labelFor(id, 'never'));
  const rules = HOUSE_RULES.filter((rule) => answers.rules.includes(rule.id));
  const clarify = buildClarify(answers);
  const summary = clarifySummary(answers, clarify);
  const pace = BUILD_PACES.find((item) => item.id === answers.build.pace) ?? BUILD_PACES[1];
  const spec = plan?.spec ?? null;
  const arch = spec?.architecture ?? null;
  const contents = spec ? specContents(spec.finalMarkdown) : [];
  const turns = plan?.turns.length ?? 0;

  return (
    <div>
      <div className="vx-ticket">
        <p className="vx-ticket__eyebrow">
          <span>Build ticket</span>
          <span>{spec ? spec.finalWords : 0} words</span>
        </p>
        <h2 className="vx-ticket__title">{oneLine(answers.name)}</h2>
        <div className="vx-ticket__editname">
          <button type="button" className="vx-ticket__edit" onClick={() => onEdit(0)}>
            Edit name
          </button>
        </div>

        <div className="vx-ticket__rows">
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">Look</span>
            <span className="vx-ticket__value">
              {reference.name} — {reference.line}
            </span>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(1)}>
              Edit <span className="vx-sr">{STEPS[1].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">What it is for</span>
            <span className="vx-ticket__value">{oneLine(answers.purpose)}</span>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(2)}>
              Edit <span className="vx-sr">{STEPS[2].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">Who it is for</span>
            <span className="vx-ticket__value">{oneLine(answers.audience)}</span>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(3)}>
              Edit <span className="vx-sr">{STEPS[3].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">Must-haves</span>
            <div className="vx-ticket__value">
              <ul>
                {mustHaves.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(4)}>
              Edit <span className="vx-sr">{STEPS[4].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">Never</span>
            <div className="vx-ticket__value">
              {mustNots.length > 0 ? (
                <ul>
                  {mustNots.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                'Nothing specific yet.'
              )}
            </div>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(5)}>
              Edit <span className="vx-sr">{STEPS[5].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">Done looks like</span>
            <span className="vx-ticket__value">{oneLine(answers.done)}</span>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(6)}>
              Edit <span className="vx-sr">{STEPS[6].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">Quick answers</span>
            <span className="vx-ticket__value">
              {summary.total} quick {summary.total === 1 ? 'answer' : 'answers'} · {summary.changed} changed from the
              suggested answer{summary.conflicts > 0 ? ` · ${summary.conflicts} ${summary.conflicts === 1 ? 'conflict' : 'conflicts'} settled` : ' · no conflicts'}
            </span>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(7)}>
              Edit <span className="vx-sr">{STEPS[7].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">Build options</span>
            <span className="vx-ticket__value">
              {pace.label} team · extra animations {answers.build.animations ? 'on' : 'off'}
            </span>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(7)}>
              Edit <span className="vx-sr">{STEPS[7].rail}</span>
            </button>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">First build</span>
            <span className="vx-ticket__value">
              {arch
                ? `React 18 + Vite · ${arch.chosen.name} · ${spec?.screensFinal.length ?? 0} screens · ${turns} turns`
                : 'Planned after the answers are complete.'}
            </span>
          </div>
          <div className="vx-ticket__row">
            <span className="vx-ticket__label">House rules</span>
            <div className="vx-ticket__value">
              {rules.length > 0 ? (
                <ul>
                  {rules.map((rule) => (
                    <li key={rule.id}>{rule.title}</li>
                  ))}
                </ul>
              ) : (
                'None. The spec will not carry house rules.'
              )}
            </div>
            <button type="button" className="vx-ticket__edit" onClick={() => onEdit(8)}>
              Edit <span className="vx-sr">{STEPS[8].rail}</span>
            </button>
          </div>
        </div>

        <div className="vx-ticket__foot">
          <span>VORTEX-SPEC.MD</span>
          <span>
            {contents.length} SECTIONS · {spec ? spec.finalWords : 0} WORDS · {rules.length} OF {HOUSE_RULES.length} HOUSE
            RULES
          </span>
        </div>
      </div>

      <div className="vx-card vx-review-more">
        <div className="vx-review-more__head">
          <p className="vx-eyebrow">Inside the spec file</p>
          <span className="vx-tag vx-tag--verified">{contents.length} sections</span>
        </div>
        <p className="vx-field-help">
          One plain markdown file, ready for any coding tool. Sections appear in this order:
        </p>
        <ol className="vx-contents vx-contents--compact">
          {contents.map((row, index) => (
            <li key={row.title}>
              <span>
                <span className="vx-contents__num">{String(index + 1).padStart(2, '0')}</span> {row.title}
              </span>
              <span className="vx-contents__words">{row.words} words</span>
            </li>
          ))}
        </ol>
      </div>

      <p className="vx-notice">
        <span className="vx-tag vx-tag--decision">Local stub</span>
        No model key is connected. The loop runs {turns} turns from local rules and makes no network calls. Projects stay
        one at a time, saved in this browser only.
      </p>
    </div>
  );
}
