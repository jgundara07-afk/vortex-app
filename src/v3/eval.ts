import { compileSession } from './compile.ts';
import { briefComplete } from './extract.ts';
import { allEvalBriefs, EVAL_BRIEFS, GPUER_FIXTURE, stackScores, type StackScore } from './score.ts';
import { prefillFromRaw } from './workflow.ts';
import { PACE_IDS } from './schema.ts';

export interface EvalBriefResult {
  id: string;
  title: string;
  ok: boolean;
  completeness: number;
  promptParts: number;
  prdSections: number;
  acceptance: number;
  words: number;
  lintPass: boolean;
  gaps: number;
  conflicts: number;
  warnings: string[];
}

/** Runs one brief through extraction, defaults, compile and the linter. No model, no network. */
export function evaluateBrief(brief: { id: string; title: string; raw: string }): EvalBriefResult {
  const session = prefillFromRaw(brief.raw, 'chat');
  const compiled = compileSession(session);
  const warnings: string[] = [];
  if (!briefComplete(session.brief)) {
    const missing = (['name', 'problem', 'users', 'goal'] as const).filter((field) => !session.brief[field].trim());
    warnings.push(`brief missing: ${missing.join(', ')}`);
  }
  if (session.functions.length < 2) warnings.push('no function found beyond capture');
  if (compiled.lint.filter((check) => !check.pass).length > 0) {
    warnings.push(`lint: ${compiled.lint.filter((check) => !check.pass).map((check) => check.label).join(', ')}`);
  }
  if (compiled.gaps > 0) warnings.push(`${compiled.gaps} open question(s)`);
  if (compiled.conflicts > 0) warnings.push(`${compiled.conflicts} conflict(s)`);
  if (compiled.completeness.percent < 100) warnings.push(`completeness ${compiled.completeness.percent}% (${compiled.completeness.missing.join('; ')})`);
  const ok =
    briefComplete(session.brief) &&
    compiled.lintPass &&
    compiled.gaps === 0 &&
    compiled.conflicts === 0 &&
    compiled.completeness.percent === 100 &&
    compiled.promptParts.length === 12 &&
    compiled.prdSections.length === 12 &&
    compiled.acceptance.length >= 6;
  return {
    id: brief.id,
    title: brief.title,
    ok,
    completeness: compiled.completeness.percent,
    promptParts: compiled.promptParts.length,
    prdSections: compiled.prdSections.length,
    acceptance: compiled.acceptance.length,
    words: compiled.wordCount,
    lintPass: compiled.lintPass,
    gaps: compiled.gaps,
    conflicts: compiled.conflicts,
    warnings,
  };
}

export interface EvalSummary {
  total: number;
  passed: number;
  allOk: boolean;
  briefs: EvalBriefResult[];
  fixture: EvalBriefResult;
  stacks: StackScore[];
  paceIds: string[];
  briefCount: number;
  fixtures: string[];
}

/** The local eval harness: 10 half-baked briefs plus the GPUer backtest fixture. */
export function runEval(): EvalSummary {
  const briefs = EVAL_BRIEFS.map((brief) => evaluateBrief(brief));
  const fixture = evaluateBrief(GPUER_FIXTURE);
  const passed = briefs.filter((brief) => brief.ok).length;
  const allOk = passed === briefs.length && fixture.ok;
  return {
    total: briefs.length,
    passed,
    allOk,
    briefs,
    fixture,
    stacks: stackScores(),
    paceIds: [...PACE_IDS],
    briefCount: allEvalBriefs().length,
    fixtures: [GPUER_FIXTURE.id],
  };
}
