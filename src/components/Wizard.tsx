import { useEffect, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  HOUSE_RULES,
  MUST_HAVES,
  MUST_NOTS,
  PURPOSE_EXAMPLES,
  STEP_COUNT,
  STEPS,
} from '../content/questions';
import { suggestReference } from '../content/references';
import { autoSecondsFor, type LoopPlan } from '../engine/loop';
import { customId, customLabel, isCustomId, oneLine } from '../engine/spec';
import { continueHint, hasAnswers, isStepValid } from '../engine/storage';
import type { Answers, ReferenceId, StepId, Theme } from '../types';
import { ClarifyStep } from './steps/ClarifyStep';
import { LookStep } from './steps/LookStep';
import { QuickStart } from './steps/QuickStart';
import { ReviewStep } from './steps/ReviewStep';
import { CustomAdd, QuestionHead, StepRail, ThemeToggle, ToggleList, Wordmark, type ChipItem } from './ui';

const PAD = (n: number) => String(n).padStart(2, '0');

export interface WizardProps {
  answers: Answers;
  step: number;
  plan: LoopPlan | null;
  theme: Theme;
  onTheme: () => void;
  onPatch: (patch: Partial<Answers>) => void;
  onStep: (step: number) => void;
  onStartOver: () => void;
  onBuild: () => void;
}

function toggleIn(list: string[], id: string, checked: boolean): string[] {
  if (checked) return list.includes(id) ? list : [...list, id];
  return list.filter((item) => item !== id);
}

function addCustom(kind: 'must' | 'never', text: string, answers: Answers): Partial<Answers> | null {
  const label = oneLine(text);
  if (label.length < 2) return null;
  const key = kind === 'must' ? 'mustHaves' : 'mustNots';
  const list = answers[key];
  if (list.length >= 30) return null;
  const id = customId(label, list);
  return { [key]: [...list, id] } as Partial<Answers>;
}

function customItems(list: string[]): ChipItem[] {
  return list.filter(isCustomId).map((id) => ({ id, label: customLabel(id) }));
}

export function Wizard({
  answers,
  step,
  plan,
  theme,
  onTheme,
  onPatch,
  onStep,
  onStartOver,
  onBuild,
}: WizardProps) {
  const valid = isStepValid(step, answers);
  const hint = continueHint(step, answers);
  const dirty = hasAnswers(answers);

  useEffect(() => {
    const el = document.getElementById('vx-question');
    if (el) el.focus({ preventScroll: true });
  }, [step]);

  const goNext = () => {
    if (!valid) return;
    if (step === STEP_COUNT - 1) onBuild();
    else onStep(step + 1);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    goNext();
  };

  const id: StepId = STEPS[step].id;
  const reviewHint =
    step === STEP_COUNT - 1 && plan
      ? `${plan.turns.length} turns · about ${autoSecondsFor(plan.turns.length)} seconds in Auto`
      : hint;
  const suggested: ReferenceId = suggestReference(`${answers.name} ${answers.purpose} ${answers.done}`);

  const applyIntake = (patch: Partial<Answers>, nextStep: number) => {
    onPatch(patch);
    onStep(nextStep);
  };

  let title = '';
  let lede = '';
  let body: ReactNode = null;

  if (id === 'name') {
    title = 'What is your project called?';
    lede = 'A working name is fine. It can be one word or two.';
    body = (
      <div>
        <label className="vx-label" htmlFor="vx-name">
          Project name
        </label>
        <input
          id="vx-name"
          className="vx-well vx-well--title"
          value={answers.name}
          onChange={(event) => onPatch({ name: event.target.value })}
          placeholder="For example: Chair & Comb"
          maxLength={60}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
        />
        <p className="vx-field-help">Use the name you would put on the door.</p>
        <QuickStart answers={answers} onApply={applyIntake} />
      </div>
    );
  } else if (id === 'look') {
    title = 'What should it look like?';
    lede = 'Pick one starting point. It sets the colours, type and mood in your spec.';
    body = (
      <LookStep value={answers.look} suggested={suggested} onSelect={(look: ReferenceId) => onPatch({ look })} />
    );
  } else if (id === 'purpose') {
    title = 'What will people do with it?';
    lede = 'One or two plain sentences. What does it help someone do?';
    body = (
      <div>
        <label className="vx-label" htmlFor="vx-purpose">
          What it is for
        </label>
        <textarea
          id="vx-purpose"
          className="vx-well vx-well--area"
          value={answers.purpose}
          onChange={(event) => onPatch({ purpose: event.target.value })}
          placeholder="For example: a booking page for a barber with one chair."
          maxLength={500}
          rows={4}
        />
        <div className="vx-try">
          <p className="vx-eyebrow">Try one</p>
          <div className="vx-try__row">
            {PURPOSE_EXAMPLES.map((example) => (
              <button
                key={example.id}
                type="button"
                className="vx-chip-btn"
                onClick={() =>
                  onPatch({ purpose: example.purpose, audience: example.audience, done: example.done })
                }
              >
                {example.label}
              </button>
            ))}
          </div>
          <p className="vx-field-help">Fills this answer, who it is for and what done looks like. You can change them.</p>
        </div>
      </div>
    );
  } else if (id === 'audience') {
    title = 'Who is it for?';
    lede = 'Describe the person who will use it most. The more exact, the better the spec.';
    body = (
      <div>
        <label className="vx-label" htmlFor="vx-audience">
          Who it is for
        </label>
        <textarea
          id="vx-audience"
          className="vx-well vx-well--area-sm"
          value={answers.audience}
          onChange={(event) => onPatch({ audience: event.target.value })}
          placeholder="For example: a barber with one chair who takes bookings by text message."
          maxLength={400}
          rows={3}
        />
      </div>
    );
  } else if (id === 'must') {
    title = 'What must it do?';
    lede = 'Pick everything you need in the first version. Add your own if it is missing.';
    body = (
      <div>
        <ToggleList
          options={MUST_HAVES}
          selected={answers.mustHaves}
          groupLabel="Must-haves"
          onToggle={(optId, checked) => onPatch({ mustHaves: toggleIn(answers.mustHaves, optId, checked) })}
        />
        <CustomAdd
          items={customItems(answers.mustHaves)}
          placeholder="Add your own must-have"
          onAdd={(text) => {
            const patch = addCustom('must', text, answers);
            if (!patch) return false;
            onPatch(patch);
            return true;
          }}
          onRemove={(chipId) => onPatch({ mustHaves: answers.mustHaves.filter((item) => item !== chipId) })}
        />
      </div>
    );
  } else if (id === 'never') {
    title = 'What should it never do?';
    lede = 'Pick the mistakes that would make it wrong for you. These become hard rules.';
    body = (
      <div>
        <ToggleList
          options={MUST_NOTS}
          selected={answers.mustNots}
          groupLabel="What it must never do"
          onToggle={(optId, checked) => onPatch({ mustNots: toggleIn(answers.mustNots, optId, checked) })}
        />
        <CustomAdd
          items={customItems(answers.mustNots)}
          placeholder="Add your own rule"
          onAdd={(text) => {
            const patch = addCustom('never', text, answers);
            if (!patch) return false;
            onPatch(patch);
            return true;
          }}
          onRemove={(chipId) => onPatch({ mustNots: answers.mustNots.filter((item) => item !== chipId) })}
        />
      </div>
    );
  } else if (id === 'done') {
    title = 'How will you know it works?';
    lede = 'Finish this sentence: it is done when…';
    body = (
      <div>
        <label className="vx-label" htmlFor="vx-done">
          Done looks like
        </label>
        <textarea
          id="vx-done"
          className="vx-well vx-well--area"
          value={answers.done}
          onChange={(event) => onPatch({ done: event.target.value })}
          placeholder="For example: a client books and pays from their phone in under two minutes, and I see it on one screen."
          maxLength={500}
          rows={4}
        />
        <p className="vx-field-help">Write one result you could check yourself.</p>
      </div>
    );
  } else if (id === 'clarify') {
    title = 'A few quick questions.';
    lede = 'Rapid yes or no. Each one starts on the suggested answer, so you can read and continue.';
    body = <ClarifyStep answers={answers} onPatch={onPatch} />;
  } else if (id === 'rules') {
    title = 'Which house rules should it keep?';
    lede = 'These house rules are written into every spec. Untick any you do not want.';
    body = (
      <div>
        <div className="vx-options" role="group" aria-label="House rules">
          {HOUSE_RULES.map((rule) => (
            <label key={rule.id} className="vx-toggle">
              <input
                type="checkbox"
                className="vx-toggle__input"
                checked={answers.rules.includes(rule.id)}
                onChange={(event) =>
                  onPatch({
                    rules: event.target.checked
                      ? [...answers.rules, rule.id]
                      : answers.rules.filter((item) => item !== rule.id),
                  })
                }
              />
              <span className="vx-toggle__box" aria-hidden="true">
                <Check size={16} strokeWidth={1.25} />
              </span>
              <span className="vx-toggle__text">
                <span className="vx-toggle__title">{rule.title}</span>
                <span className="vx-toggle__line">{rule.line}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="vx-count-line">
          {answers.rules.length} of {HOUSE_RULES.length} on. From the Vortex Protocol charter version 2.
        </p>
      </div>
    );
  } else {
    title = 'Ready to build your spec?';
    lede = 'Check the ticket. Use Edit on any line to change it, then build the spec and watch the team go.';
    body = <ReviewStep answers={answers} plan={plan} onEdit={onStep} />;
  }

  return (
    <div className="vx-page">
      <header>
        <div className="vx-shell vx-topbar">
          <Wordmark />
          <div className="vx-topbar__right">
            <ThemeToggle theme={theme} onToggle={onTheme} />
            <span className="vx-topbar__step">
              Step {PAD(step + 1)} / {PAD(STEP_COUNT)}
            </span>
            {dirty ? (
              <button type="button" className="vx-btn vx-btn--quiet vx-btn--xs" onClick={onStartOver}>
                Start over
              </button>
            ) : null}
          </div>
        </div>
        <div className="vx-progress" aria-hidden="true">
          <span style={{ width: `${((step + 1) / STEP_COUNT) * 100}%` }} />
        </div>
      </header>

      <main id="vx-main" className="vx-shell vx-wizard">
        <form className="vx-step" onSubmit={onSubmit} noValidate>
          <div className="vx-step__body" key={id}>
            <QuestionHead
              eyebrow={STEPS[step].label}
              title={title}
              lede={lede}
              optional={id === 'never'}
              small={id === 'review'}
            />
            <div className="vx-answer">{body}</div>
          </div>

          <div className="vx-step-nav">
            {step > 0 ? (
              <button type="button" className="vx-btn vx-btn--quiet vx-back" onClick={() => onStep(step - 1)}>
                <ArrowLeft size={15} strokeWidth={1.25} aria-hidden="true" />
                Back
              </button>
            ) : (
              <span aria-hidden="true" />
            )}
            <div className="vx-step-nav__right">
              {reviewHint ? <span className="vx-step-nav__hint">{reviewHint}</span> : null}
              <button type="submit" className="vx-btn vx-btn--primary" disabled={!valid}>
                {step === STEP_COUNT - 1 ? 'Build my spec' : step === 0 ? 'Start' : 'Continue'}
                <ArrowRight size={17} strokeWidth={1.25} aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        <StepRail step={step} onJump={onStep} />
      </main>
    </div>
  );
}
