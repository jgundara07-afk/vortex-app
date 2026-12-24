import { HOUSE_RULES, MUST_HAVES, MUST_NOTS, REVIEW_STEP, STEPS } from '../content/questions';
import { REFERENCES } from '../content/references';
import type { Answers, AppState, BuildPace, BuildOptions, HouseRuleId, LoopMode, ReferenceId, Theme } from '../types';
import { isCustomId, oneLine } from './spec';

export const STORAGE_KEY = 'vortex.redesign.v1';

const PACES: BuildPace[] = ['fast', 'balanced', 'careful'];

export function freshBuild(): BuildOptions {
  return { pace: 'balanced', animations: false };
}

export function freshAnswers(): Answers {
  return {
    name: '',
    look: null,
    purpose: '',
    audience: '',
    mustHaves: [],
    mustNots: [],
    done: '',
    rules: HOUSE_RULES.map((rule) => rule.id),
    clarify: {},
    build: freshBuild(),
  };
}

export function freshState(): AppState {
  return { view: 'wizard', step: 0, answers: freshAnswers(), loop: null, theme: 'dark' };
}

export function answersComplete(answers: Answers): boolean {
  return (
    oneLine(answers.name).length > 0 &&
    answers.look !== null &&
    oneLine(answers.purpose).length >= 8 &&
    oneLine(answers.audience).length >= 4 &&
    answers.mustHaves.length > 0 &&
    oneLine(answers.done).length >= 8
  );
}

/** True when the person has entered anything that a reset would wipe. */
export function hasAnswers(answers: Answers): boolean {
  const base = freshAnswers();
  return (
    oneLine(answers.name) !== '' ||
    answers.look !== null ||
    oneLine(answers.purpose) !== '' ||
    oneLine(answers.audience) !== '' ||
    answers.mustHaves.length > 0 ||
    answers.mustNots.length > 0 ||
    oneLine(answers.done) !== '' ||
    answers.rules.join(',') !== base.rules.join(',') ||
    Object.keys(answers.clarify).length > 0 ||
    answers.build.pace !== base.build.pace ||
    answers.build.animations !== base.build.animations
  );
}

export function isStepValid(step: number, answers: Answers): boolean {
  switch (step) {
    case 0:
      return oneLine(answers.name).length > 0;
    case 1:
      return answers.look !== null;
    case 2:
      return oneLine(answers.purpose).length >= 8;
    case 3:
      return oneLine(answers.audience).length >= 4;
    case 4:
      return answers.mustHaves.length > 0;
    case 5:
      return true;
    case 6:
      return oneLine(answers.done).length >= 8;
    case 7:
      return true;
    case 8:
      return true;
    case 9:
      return answersComplete(answers);
    default:
      return false;
  }
}

export function continueHint(step: number, answers: Answers): string {
  switch (step) {
    case 0:
      return oneLine(answers.name).length > 0 ? '' : 'Write a name to continue.';
    case 1:
      return answers.look !== null ? '' : 'Pick one look to continue.';
    case 2:
      return oneLine(answers.purpose).length >= 8 ? '' : 'Write one plain sentence to continue.';
    case 3:
      return oneLine(answers.audience).length >= 4 ? '' : 'Describe who it is for to continue.';
    case 4:
      return answers.mustHaves.length > 0 ? '' : 'Pick at least one must-have to continue.';
    case 6:
      return oneLine(answers.done).length >= 8 ? '' : 'Write one result you could check.';
    default:
      return '';
  }
}

function uniqueStrings(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  value.forEach((item) => {
    if (typeof item !== 'string') return;
    const clean = item.slice(0, 100);
    const known = MUST_HAVES.some((o) => o.id === clean) || MUST_NOTS.some((o) => o.id === clean);
    if ((known || isCustomId(clean)) && !out.includes(clean) && out.length < max) out.push(clean);
  });
  return out;
}

function sanitizeClarify(value: unknown): Record<string, boolean> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const out: Record<string, boolean> = {};
  Object.entries(value as Record<string, unknown>).forEach(([key, answer]) => {
    if (typeof answer === 'boolean' && key.length <= 60 && Object.keys(out).length < 30) out[key] = answer;
  });
  return out;
}

function sanitizeBuild(value: unknown): BuildOptions {
  const base = freshBuild();
  if (typeof value !== 'object' || value === null) return base;
  const b = value as Record<string, unknown>;
  const pace = PACES.includes(b.pace as BuildPace) ? (b.pace as BuildPace) : base.pace;
  return { pace, animations: typeof b.animations === 'boolean' ? b.animations : base.animations };
}

/** Accepts unknown data and returns complete, safe answers. */
export function sanitizeAnswers(raw: unknown): Answers {
  const base = freshAnswers();
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as Record<string, unknown>;
  const lookOk = REFERENCES.some((ref) => ref.id === r.look);
  const ruleIds = HOUSE_RULES.map((rule) => rule.id);
  const rules = Array.isArray(r.rules)
    ? ruleIds.filter((id) => (r.rules as unknown[]).includes(id))
    : base.rules;
  return {
    name: typeof r.name === 'string' ? r.name.slice(0, 60) : '',
    look: lookOk ? (r.look as ReferenceId) : null,
    purpose: typeof r.purpose === 'string' ? r.purpose.slice(0, 500) : '',
    audience: typeof r.audience === 'string' ? r.audience.slice(0, 400) : '',
    mustHaves: uniqueStrings(r.mustHaves, 30),
    mustNots: uniqueStrings(r.mustNots, 30),
    done: typeof r.done === 'string' ? r.done.slice(0, 500) : '',
    rules: rules as HouseRuleId[],
    clarify: sanitizeClarify(r.clarify),
    build: sanitizeBuild(r.build),
  };
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const p = parsed as Record<string, unknown>;
    const answers = sanitizeAnswers(p.answers);
    const step =
      typeof p.step === 'number' && Number.isFinite(p.step)
        ? Math.min(STEPS.length - 1, Math.max(0, Math.floor(p.step)))
        : 0;
    const theme: Theme = p.theme === 'light' ? 'light' : 'dark';
    let view: AppState['view'] = p.view === 'loop' || p.view === 'interop' ? p.view : 'wizard';
    let loop: AppState['loop'] = null;
    if (typeof p.loop === 'object' && p.loop !== null) {
      const l = p.loop as Record<string, unknown>;
      const mode: LoopMode = l.mode === 'manual' ? 'manual' : 'auto';
      const turnIndex =
        typeof l.turnIndex === 'number' && Number.isFinite(l.turnIndex)
          ? Math.max(0, Math.floor(l.turnIndex))
          : 0;
      loop = { turnIndex, mode };
    }
    if (view !== 'wizard' && (!answersComplete(answers) || loop === null)) {
      view = 'wizard';
      if (loop === null) loop = null;
    }
    if (view === 'wizard' && step === REVIEW_STEP && !answersComplete(answers)) {
      return { view, step: Math.min(step, REVIEW_STEP - 1), answers, loop, theme };
    }
    return { view, step, answers, loop, theme };
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked. The wizard keeps working in memory for this visit.
  }
}
