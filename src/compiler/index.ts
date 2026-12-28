// One shared Vortex compiler. The app plan path, build context and any caller use this entry.
// Deterministic packs first; no model lane runs in slice 1.
import type { CompileInput, LintResult, VortexGraph } from './types.ts';
import { buildGraph, finalizeGraph } from './inference.ts';
import { plainPlanOf } from './render.ts';
import { lintCompiled } from './lint.ts';

export * from './types.ts';
export { extractSignals, normalizeAnswers, BLANK_DEFAULTS, QUESTION_LABELS, quoteIsGrounded } from './signals.ts';
export { classify, SHIPPED_DOMAIN_PACKS, SHIPPED_STYLE_PACKS } from './classify.ts';
export { buildGraph, editAssumption, finalizeGraph, provenanceProblems } from './inference.ts';
export {
  renderOutputs,
  renderArchitectureMd,
  renderDesignMd,
  renderPromptMd,
  renderPromptText,
  renderInferenceJson,
  buildPromptGraph,
  buildInferenceJson,
  plainPlanOf,
  architectureHashOf,
  hashText,
  stableStringify,
  compileInputFromLegacy,
  PROMPT_HEADINGS,
  ARCHITECTURE_SECTIONS,
} from './render.ts';
export { lintCompiled, lintPromptText, measureEcho, ECHO_LIMIT } from './lint.ts';
export { buildSubjects, PACK_ID as LEARNING_GAME_PACK_ID } from './packs/domain/learningGame.ts';
export { PACK_ID as GENERIC_WEB_APP_PACK_ID } from './packs/domain/genericWebApp.ts';
export { buildPixel16Bit, pixelContrastPairs, contrastPrecise, ratioText } from './packs/style/pixel16bit.ts';
export { buildDefaultStyle } from './packs/style/defaultStyle.ts';

export interface CompileResult {
  graph: VortexGraph;
  lint: LintResult;
  plan: ReturnType<typeof plainPlanOf>;
}

/** Compile from the app flow: idea, nine answers and picks. Returns graph, docs, lint and plain plan. */
export function compileFlow(input: CompileInput): CompileResult {
  const graph = finalizeGraph(buildGraph(input));
  const lint = lintCompiled(graph);
  return { graph, lint, plan: plainPlanOf(graph) };
}
