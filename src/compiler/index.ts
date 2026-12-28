// One shared Vortex compiler. The app plan path, build context and any caller use this entry.
// Deterministic packs first; no model lane runs in slice 1.
import type { CompileInput, LintResult, VortexGraph } from './types.ts';
import { applyModelLane, DEFAULT_MODEL_LANE_SETTINGS, runModelLane, type ModelLaneDeps, type ModelLaneReport, type ModelLaneSettings, type ModelProvider } from './modelLane.ts';
import { buildGraph, finalizeGraph } from './inference.ts';
import { plainPlanOf } from './render.ts';
import { lintCompiled } from './lint.ts';

export * from './types.ts';
export { extractSignals, normalizeAnswers, BLANK_DEFAULTS, QUESTION_LABELS, quoteIsGrounded } from './signals.ts';
export { classify, SHIPPED_DOMAIN_PACKS, SHIPPED_STYLE_PACKS, isNonSoftware } from './classify.ts';
export { PRECEDENCE_ORDER, beats, precedenceRank, questionsFromConflicts, MAX_CLARIFYING_QUESTIONS } from './conflicts.ts';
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
export { PACK_ID as GENERIC_WEB_APP_PACK_ID, redirectPlan } from './packs/domain/genericWebApp.ts';
export { PACK_ID as MUSIC_LIBRARY_PACK_ID, musicScreensAndScope } from './packs/domain/musicLibrary.ts';
export { PACK_ID as BOOKING_SERVICE_PACK_ID, bookingScreensAndScope } from './packs/domain/bookingService.ts';
export { PACK_ID as CAMPAIGN_OUTREACH_PACK_ID, campaignScreensAndScope } from './packs/domain/campaignOutreach.ts';
export { buildPixel16Bit, pixelContrastPairs, contrastPrecise, ratioText } from './packs/style/pixel16bit.ts';
export { buildDefaultStyle } from './packs/style/defaultStyle.ts';
export { buildStylePack, SHIPPED_STYLE_PACK_IDS, STYLE_SPECS, styleSpecById, chooseStylePack } from './packs/style/index.ts';
export { parseDump, mergeDumpIntoAnswers, dumpFillEvidence, DUMP_QUESTION_ORDER, dumpRawAnswers } from './dump.ts';
export type { DumpParse, DumpFill, DumpCapture, DumpAnswerId } from './dump.ts';
export { buildSignalReadback, readbackPlainLines } from './readback.ts';
export type { SignalReadback, ReadbackLine, ReadbackKind } from './readback.ts';
export { buildDirections, packObeysColourBans, directionIsCoherent } from './directions.ts';
export type { DesignDirection } from './directions.ts';
export { parseCustomHexes, describePalette, extractPaletteFromPixels, applyPaletteInput, contrastOf } from './palette.ts';
export { proAxesFor } from './proAxes.ts';
export type { ProAxis, ProAxesView } from './proAxes.ts';
export { buildScalingPlan, applyScalingToArchitecture, applyScalingToNodes, scalingPromptLines, isMultiUserBrief } from './scaling.ts';
export { runBlindEval, scoreOutput, stripLabels, seededRandom } from './evalHarness.ts';
export { judgeCompiled, extractBans } from './evalJudge.ts';
export type { JudgeResult, JudgeRule } from './evalJudge.ts';
export type { BlindEntry, BlindEntryResult, BlindEvalResult, OutputScore } from './evalHarness.ts';
export { runModelLane, applyModelLane, DEFAULT_MODEL_LANE_SETTINGS, createProvider, makeFixtureProvider, parseStrictJson, validateExpandField, bannedTermsFromGraph, keyIsSet, LANE_LABEL_OFF, ALLOWED_PACKAGES } from './modelLane.ts';
export type { ModelProvider, ProviderKind, ModelLaneSettings, ModelLaneDeps, ModelLaneReport, RejectionEntry, AcceptedField, CriticDefect, ModelLanePassRecord } from './modelLane.ts';

export interface CompileResult {
  graph: VortexGraph;
  lint: LintResult;
  plan: ReturnType<typeof plainPlanOf>;
}

/** Compile from the app flow: idea, nine answers and picks. Returns graph, docs, lint and plain plan. */
export function compileFlow(input: CompileInput, lane?: ModelLaneReport): CompileResult {
  const built = buildGraph(input);
  const withLane = lane ? applyModelLane(built, lane) : built;
  const graph = finalizeGraph(withLane);
  const lint = lintCompiled(graph);
  return { graph, lint, plan: plainPlanOf(graph) };
}

/**
 * Compile with the optional model lane. The lane is off by default. If it is off, not configured
 * or no endpoint is reachable, the deterministic compiler runs alone and the label stays
 * "Built from Vortex rules". Rejected model fields fall back one field at a time.
 */
export async function compileWithLane(
  input: CompileInput,
  options: { settings?: ModelLaneSettings; provider?: ModelProvider; deps?: ModelLaneDeps } = {},
): Promise<CompileResult & { lane: ModelLaneReport }> {
  const settings = options.settings ?? DEFAULT_MODEL_LANE_SETTINGS;
  const base = compileFlow(input);
  const lane = await runModelLane(base.graph, settings, options.provider, options.deps);
  const compiled = compileFlow(input, lane);
  return { ...compiled, lane };
}

export { buildCountManifest, completionFailures } from '../designLibrary/manifest.ts';
export { buildSlice2Options } from '../designLibrary/slice2.ts';
