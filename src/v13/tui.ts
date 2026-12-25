// Vortex V13 full-screen terminal app. ANSI alternate screen, keyboard first.
// Pure reducer + renderer so the same app drives the live TUI and headless transcripts.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { emitKeypressEvents } from 'node:readline';
import { join, resolve } from 'node:path';
import {
  QUESTIONS,
  SECTION_SPECIFICS,
  TIME_OPTIONS,
  TOOL_LABELS,
  V13_THEME,
  V13_VERSION,
  answersFromIdea,
  buildLoopState,
  compileV13,
  emptyAnswers,
  loopPercent,
  readbackFor,
  sessionSummary,
  type CompileResult,
  type LoopState,
  type SectionKey,
  type SkillLevel,
  type ToolId,
  type V13Answers,
} from './core.ts';
import { markCancelled, markDone, pushMessageFor, pushToHost, type PushResult } from './adapters.ts';
import { buildBoard, type Board } from './board.ts';
import { writeReferencePack } from './pack.ts';
import {
  ASK_CATEGORIES,
  CATEGORY_SUBCHOICES,
  emptyAsk,
  iterationContext,
  latestUndoable,
  saveIteration,
  translateAsk,
  undoLast,
  type DeltaResult,
  type IterationAsk,
  type IterationContext,
  type IterationRecord,
} from './iterate.ts';

export const STAGES = ['Idea', 'Readback', 'Recommendations', 'Plan', 'Loop'] as const;
export type StageName = 'idea' | 'specifics' | 'pro' | 'readback' | 'clarify' | 'recs' | 'plan' | 'loop' | 'iterate' | 'iterate-result' | 'done';
export type RecRowKey = 'color' | 'screens' | 'references' | 'inspiration' | 'build' | 'upgrades';
export const REC_ROWS: Array<{ key: RecRowKey; label: string }> = [
  { key: 'color', label: 'Color' },
  { key: 'screens', label: 'Screens and flow' },
  { key: 'references', label: 'Design references' },
  { key: 'inspiration', label: 'Inspiration' },
  { key: 'build', label: 'Build pieces' },
  { key: 'upgrades', label: 'Feature upgrades' },
];

export interface KeyInput {
  name: string;
  ch?: string;
  ctrl?: boolean;
  shift?: boolean;
}

export interface TuiState {
  stage: StageName;
  prevStage: StageName;
  width: number;
  height: number;
  color: boolean;
  cwd: string;
  outDir: string;
  tool: ToolId;
  answers: V13Answers;
  qIndex: number;
  input: string;
  specificsSection: SectionKey | null;
  askedSpecificsAfter: number;
  readback: ReturnType<typeof readbackFor> | null;
  editingAssumption: number | null;
  clarifyIndex: number;
  clarifyChoice: number;
  recRow: number;
  board: Board | null;
  boardRow: number;
  boardExpanded: Record<string, boolean>;
  showAllGroups: boolean;
  fontId: string | null;
  materialId: string | null;
  attaches: string[];
  iterateMode: boolean;
  iterateCtx: IterationContext | null;
  iterateRow: number;
  iterateAsk: IterationAsk;
  iterateMoreOpen: boolean;
  iterateAttachMode: boolean;
  iterateAttachBuffer: string;
  iterateOverride: boolean;
  iterateDelta: DeltaResult | null;
  iterateRecord: IterationRecord | null;
  iterateSent: PushResult | null;
  iterateUndoNote: string;
  recSelected: Record<RecRowKey, string[]>;
  paletteIndex: number;
  cardId: string | null;
  accentCardId: string | null;
  mixMode: boolean;
  openBuffer: string;
  openMode: boolean;
  showAllRefs: boolean;
  streamEditMode: boolean;
  streamEdit: string;
  tasteLine: string;
  compiled: CompileResult | null;
  loop: LoopState | null;
  message: string;
  confirmCancel: boolean;
  wroteFiles: boolean;
  copied: boolean;
  launched: boolean;
  waitSameTurn: boolean;
  headlessAutoBuild: boolean;
  sessionId: string | null;
  sent: PushResult | null;
  loopInputMode: 'delta' | 'rework' | null;
  loopInput: string;
  doneFlag: string | null;
  cancelled: boolean;
}

export interface TuiContext {
  copy?: (text: string) => string | null;
  open?: (target: string) => void;
  write?: (outDir: string, compiled: CompileResult, state: TuiState) => string[];
  push?: (state: TuiState, message: string) => PushResult;
}

export interface TuiOptions {
  tool?: ToolId;
  idea?: string;
  out?: string;
  cwd?: string;
  width?: number;
  height?: number;
  color?: boolean;
  launched?: boolean;
  waitSameTurn?: boolean;
  attaches?: string[];
  sessionId?: string | null;
  headlessAutoBuild?: boolean;
}

export function createInitialState(options: TuiOptions = {}): TuiState {
  const answers = options.idea ? answersFromIdea(options.idea) : emptyAnswers();
  const state: TuiState = {
    stage: 'idea',
    prevStage: 'idea',
    width: options.width ?? 100,
    height: options.height ?? 34,
    color: options.color ?? true,
    cwd: options.cwd ?? process.cwd(),
    outDir: options.out ?? '.vortex',
    tool: options.tool ?? 'chat',
    answers,
    qIndex: 0,
    input: '',
    specificsSection: null,
    askedSpecificsAfter: 0,
    readback: null,
    editingAssumption: null,
    clarifyIndex: 0,
    clarifyChoice: 0,
    recRow: 0,
    board: null,
    boardRow: 0,
    boardExpanded: {},
    showAllGroups: false,
    fontId: null,
    materialId: null,
    iterateMode: false,
    iterateCtx: null,
    iterateRow: 0,
    iterateAsk: emptyAsk(),
    iterateMoreOpen: false,
    iterateAttachMode: false,
    iterateAttachBuffer: '',
    iterateOverride: false,
    iterateDelta: null,
    iterateRecord: null,
    iterateSent: null,
    iterateUndoNote: '',
    recSelected: { color: [], screens: [], references: [], inspiration: [], build: [], upgrades: [] },
    paletteIndex: 0,
    cardId: null,
    accentCardId: null,
    mixMode: false,
    openBuffer: '',
    openMode: false,
    showAllRefs: false,
    streamEditMode: false,
    streamEdit: '',
    tasteLine: 'dark, simple, tyrian',
    compiled: null,
    loop: null,
    message: '',
    confirmCancel: false,
    wroteFiles: false,
    copied: false,
    launched: Boolean(options.launched),
    attaches: options.attaches ?? [],
    waitSameTurn: options.waitSameTurn ?? Boolean(options.launched),
    headlessAutoBuild: Boolean(options.headlessAutoBuild),
    sessionId: options.sessionId ?? null,
    sent: null,
    loopInputMode: null,
    loopInput: '',
    doneFlag: null,
    cancelled: false,
  };
  if (options.idea) {
    // Slash argument prefills the build answer and starts at question 1 with the idea prefilled.
    state.qIndex = 0;
    state.input = '';
  }
  // Same project again: /vortex opens Iteration mode instead of a new build.
  const iterInfo = iterationContext(state.cwd, state.outDir);
  if (iterInfo.existing) {
    state.iterateMode = true;
    state.iterateCtx = iterInfo;
    state.iterateAsk = emptyAsk();
    if (options.idea) state.iterateAsk.change = options.idea;
    state.stage = 'iterate';
    state.prevStage = 'iterate';
    state.message = '';
  }
  return state;
}

function clone(state: TuiState): TuiState {
  return {
    ...state,
    answers: { ...state.answers, specifics: { ...state.answers.specifics }, pro: { ...state.answers.pro } },
    recSelected: {
      color: [...state.recSelected.color],
      screens: [...state.recSelected.screens],
      references: [...state.recSelected.references],
      inspiration: [...state.recSelected.inspiration],
      build: [...state.recSelected.build],
      upgrades: [...state.recSelected.upgrades],
    },
    attaches: [...state.attaches],
    iterateAsk: { ...state.iterateAsk, attaches: [...state.iterateAsk.attaches] },
    loop: state.loop ? { ...state.loop, rows: state.loop.rows.map((row) => ({ ...row })), log: [...state.loop.log] } : null,
  };
}

function recompile(state: TuiState, _ctx: TuiContext): CompileResult {
  const compiled = compileV13(state.answers, {
    paletteIndex: state.paletteIndex,
    cardId: state.cardId ?? undefined,
    accentCardId: state.accentCardId,
    tool: state.tool,
    fontId: state.fontId ?? undefined,
    materialId: state.materialId ?? undefined,
    picks: {
      screens: state.recSelected.screens,
      upgrades: state.recSelected.upgrades,
      inspiration: state.recSelected.inspiration,
    },
  });
  state.compiled = compiled;
  if (!state.readback) state.readback = compiled.readback;
  return compiled;
}

export function currentQuestionIndex(state: TuiState): number {
  return Math.min(state.qIndex, QUESTIONS.length - 1);
}

function stagePercent(state: TuiState): number {
  if (state.stage === 'idea' || state.stage === 'specifics' || state.stage === 'pro') {
    return Math.min(99, Math.round(((state.qIndex + 1) / 9) * 99));
  }
  if (state.stage === 'readback' || state.stage === 'clarify') return 32;
  if (state.stage === 'recs') return 35 + state.recRow * 10;
  if (state.stage === 'plan') return 92;
  if (state.stage === 'loop') return state.loop ? loopPercent(state.compiled ?? recompile(state, {}), state.loop) : 96;
  return 100;
}

function stageLabel(state: TuiState): string {
  if (state.stage === 'idea' || state.stage === 'specifics' || state.stage === 'pro') return `Idea ${stagePercent(state)}%`;
  if (state.stage === 'readback' || state.stage === 'clarify') return 'Readback 32%';
  if (state.stage === 'recs') return `Recommendations ${stagePercent(state)}%`;
  if (state.stage === 'plan') return 'Plan 92%';
  if (state.stage === 'loop') return `Loop ${stagePercent(state)}%`;
  return 'Done 100%';
}

function acceptAnswer(state: TuiState, ctx: TuiContext): void {
  const text = state.input.trim();
  const a = state.answers;
  if (state.qIndex === 0) a.idea = text || a.idea;
  if (state.qIndex === 1) a.who = text;
  if (state.qIndex === 2) a.features = text;
  if (state.qIndex === 3) a.look = text;
  if (state.qIndex === 4) a.success = text;
  if (state.qIndex === 5) a.not = text;
  if (state.qIndex === 7) a.time = text || a.time;
  state.input = '';
  if (state.qIndex >= 0 && state.qIndex <= 5) {
    // Optional collapsed specifics line after each main answer.
    state.askedSpecificsAfter = state.qIndex;
    state.specificsSection = (['build', 'who', 'features', 'look', 'success', 'not'] as SectionKey[])[state.qIndex];
    state.prevStage = 'idea';
    state.stage = 'specifics';
    return;
  }
  if (state.qIndex === 6) {
    state.qIndex = 7;
    return;
  }
  if (state.qIndex === 7) {
    state.qIndex = 8;
    state.input = '';
    if (a.skill !== 'Beginner' || /\bpro\b/i.test(a.idea)) {
      state.stage = 'pro';
    } else {
      finishIdea(state, ctx);
    }
    return;
  }
  if (state.qIndex === 8) {
    (Object.keys(SECTION_SPECIFICS) as SectionKey[]).forEach((key) => {
      void key;
    });
    finishIdea(state, ctx);
  }
  void ctx;
}

function finishIdea(state: TuiState, ctx: TuiContext): void {
  const compiled = recompile(state, ctx);
  state.readback = readbackFor(state.answers);
  state.prevStage = 'idea';
  state.stage = 'readback';
  state.readback = compiled.readback;
  state.editingAssumption = null;
  state.message = 'Read the assumptions. Type a number to edit one line, or press Enter to accept.';
}

function finishReadback(state: TuiState, ctx: TuiContext): void {
  const rb = state.readback ?? readbackFor(state.answers);
  if (rb.clarifying.length > 0 && state.clarifyIndex < rb.clarifying.length) {
    state.prevStage = state.stage;
    state.stage = 'clarify';
    state.clarifyChoice = 0;
    state.message = 'Type a number to pick, or Enter to use the labeled default.';
    return;
  }
  const compiled = recompile(state, ctx);
  state.recRow = 0;
  state.recSelected = {
    color: [compiled.recommendations.color[0]?.id ?? 'card'],
    screens: compiled.recommendations.screens.map((s) => s.name),
    references: [compiled.recommendations.references[0]?.card.id ?? 'raycast'],
    inspiration: compiled.recommendations.inspiration.slice(0, 1).map((r) => r.id),
    build: compiled.recommendations.buildPieces.map((r) => r.id),
    upgrades: [],
  };
  state.paletteIndex = 0;
  state.cardId = compiled.recommendations.references[0]?.card.id ?? 'raycast';
  state.board = buildBoard(state.answers, compiled.recommendations, state.answers.skill);
  state.boardRow = 0;
  state.showAllGroups = false;
  state.boardExpanded = {};
  state.board.groups.forEach((group) => {
    state.boardExpanded[group.id] = group.expanded;
  });
  const fontGroup = state.board.allGroups.find((group) => group.id === 'font');
  const materialGroup = state.board.allGroups.find((group) => group.id === 'material');
  state.fontId = fontGroup?.selected[0] ?? null;
  state.materialId = materialGroup?.selected[0] ?? null;
  recompile(state, ctx);
  state.prevStage = 'readback';
  state.stage = 'recs';
  state.message = '';
}

function finishRecs(state: TuiState, ctx: TuiContext): void {
  const compiled = recompile(state, ctx);
  state.prevStage = 'recs';
  state.stage = 'plan';
  state.message = `Prompt check: ${compiled.lint.passed}/${compiled.lint.total} pass.`;
}

function writeStateFiles(state: TuiState, ctx: TuiContext, compiled: CompileResult): string[] {
  if (ctx.write) return ctx.write(state.outDir, compiled, state);
  const outDir = resolve(state.cwd, state.outDir);
  mkdirSync(outDir, { recursive: true });
  const written: string[] = [];
  Object.entries(compiled.files).forEach(([name, content]) => {
    const path = join(outDir, name);
    writeFileSync(path, `${content}\n`, 'utf8');
    written.push(path);
  });
  const summary = sessionSummary(compiled, state.tool, {
    palette: state.paletteIndex,
    cardId: state.cardId ?? compiled.card.id,
    accentCardId: state.accentCardId,
    screens: state.recSelected.screens,
    upgrades: state.recSelected.upgrades,
    inspiration: state.recSelected.inspiration,
  });
  const sessionPath = join(outDir, 'vortex-session.json');
  writeFileSync(sessionPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  written.push(sessionPath);
  const pack = writeReferencePack({ cwd: state.cwd, outDir: state.outDir, compiled, attaches: state.attaches });
  pack.files.forEach((path) => written.push(path));
  return written;
}

function beginLoop(state: TuiState, ctx: TuiContext, auto: boolean): void {
  const compiled = state.compiled ?? recompile(state, ctx);
  state.loop = buildLoopState(compiled, auto);
  state.prevStage = 'plan';
  state.stage = 'loop';
  state.message = compiled.lint.pass ? 'Linter passes. Auto and manual toggle: press m.' : `Linter failed: ${compiled.lint.failed.join(', ')}.`;
}

function doPush(state: TuiState, ctx: TuiContext, message: string, mechanism?: 'auto' | 'session' | 'clipboard'): PushResult {
  const target = {
    tool: state.tool,
    cwd: state.cwd,
    outDir: resolve(state.cwd, state.outDir),
    sessionId: state.sessionId,
    waitSameTurn: state.waitSameTurn,
    mechanism,
  };
  const result = ctx.push ? ctx.push(state, message) : pushToHost(target, message);
  state.sent = result;
  return result;
}

function beginBuild(state: TuiState, ctx: TuiContext): void {
  const compiled = state.compiled ?? recompile(state, ctx);
  if (state.outDir === '.vortex') state.outDir = '.vortex';
  state.loop = buildLoopState(compiled, true);
  state.prevStage = 'plan';
  state.stage = 'loop';
  state.message = compiled.lint.pass
    ? `Build command ready for ${TOOL_LABELS[state.tool]}.`
    : `Linter failed: ${compiled.lint.failed.join(', ')}. Fix before build.`;
  if (!compiled.lint.pass) return;
  // Write files, DONE flag and the SENT log when the build starts.
  state.loop.paused = false;
  if (!state.wroteFiles) {
    writeStateFiles(state, ctx, compiled);
    state.wroteFiles = true;
  }
  const outAbs = resolve(state.cwd, state.outDir);
  state.doneFlag = markDone(outAbs, state.tool, '.vortex/VORTEX-PROMPT.md', { pass: compiled.lint.pass, passed: compiled.lint.passed, total: compiled.lint.total });
  doPush(state, ctx, pushMessageFor(state.tool));
  state.message = `${state.sent?.mechanism === 'same-turn' ? 'Same-turn return armed.' : state.sent?.mechanism === 'session-push' ? 'Session push logged.' : 'Clipboard fallback.'} ${state.sent?.note ?? ''}`;
}

function exitCancel(state: TuiState): void {
  const outAbs = resolve(state.cwd, state.outDir);
  markCancelled(outAbs, state.tool);
  state.cancelled = true;
  state.confirmCancel = false;
  state.stage = 'done';
  state.message = 'Cancelled. .vortex/CANCELLED written. Nothing was sent to the host.';
}

function openCard(state: TuiState, ctx: TuiContext, index: number): void {
  const compiled = state.compiled ?? recompile(state, ctx);
  const entry = compiled.recommendations.references[index - 1];
  if (!entry) {
    state.message = `No reference number ${index}.`;
    return;
  }
  const target = join(state.cwd, 'public', entry.card.image.replace(/^\//, ''));
  const url = entry.card.url;
  if (ctx.open) ctx.open(existsSync(target) ? target : url);
  state.message = `Opened ${entry.card.name}: ${existsSync(target) ? `public${entry.card.image}` : url}`;
}

/** Pure keyboard reducer. Arrows, Enter, Space, numbers, letters, Esc back, Ctrl+C cancel with confirm. */
function sendIterate(s: TuiState, _ctx: TuiContext): void {
  const a = s.iterateAsk;
  if (!a.notLike.trim() && !a.change.trim() && !a.add.trim() && !a.talk.trim() && !a.detail.trim() && a.attaches.length === 0) {
    s.message = 'Type what you do not like, want to change, or want to add. One line is enough.';
    return;
  }
  const ictx = iterationContext(s.cwd, s.outDir);
  if (!ictx.existing) {
    s.message = 'No existing Vortex session in this folder. Run the first build first.';
    return;
  }
  const delta = translateAsk(ictx, a);
  if (delta.pushback && !s.iterateOverride) {
    s.iterateDelta = delta;
    s.iterateOverride = true;
    s.message = `Pushback: ${delta.pushback} Press Ctrl+S again to override.`;
    return;
  }
  try {
    const saved = saveIteration({ cwd: s.cwd, outDir: s.outDir, tool: s.tool, ask: a, waitSameTurn: false, sessionId: s.sessionId });
    s.iterateCtx = saved.ctx;
    s.iterateDelta = delta;
    s.iterateRecord = saved.record;
    s.iterateSent = saved.sent;
    s.iterateOverride = false;
    s.prevStage = 'iterate';
    s.stage = 'iterate-result';
    s.iterateUndoNote = '';
    s.message = `Delta ${saved.record.n} saved and pushed (${saved.sent.mechanism}). ${saved.record.percentageBefore}% to ${saved.record.percentageAfter}% expected. Report percentage, blocked, decision, then stop.`;
  } catch (error) {
    s.message = `Could not send delta: ${error instanceof Error ? error.message : String(error)}`;
  }
}

export function handleKey(state: TuiState, key: KeyInput, ctx: TuiContext = {}): TuiState {
  const s = clone(state);
  const name = key.name;
  const ch = key.ch ?? '';
  if (key.ctrl && name === 'c') {
    if (s.confirmCancel) exitCancel(s);
    else {
      s.confirmCancel = true;
      s.message = 'Cancel Vortex? Press Ctrl+C again to cancel and write .vortex/CANCELLED. Press Esc to stay.';
    }
    return s;
  }
  if (s.confirmCancel) {
    if (name === 'escape' || name === 'enter') {
      s.confirmCancel = false;
      s.message = 'Kept going.';
    }
    return s;
  }
  s.message = '';

  if (s.stage === 'done') {
    return s;
  }

  // Iteration loop: same project, three simple rows, one delta.
  if (s.stage === 'iterate-result') {
    if (key.ctrl && (name === 'u' || name === 'U')) {
      const res = undoLast(s.cwd, s.outDir, s.tool);
      s.iterateUndoNote = res.message;
      s.message = res.message;
      return s;
    }
    if (key.ctrl && (name === 'd' || name === 'D')) {
      s.stage = 'done';
      s.message = 'Done. Iteration saved in .vortex/iterations.json. Return to your coding tool.';
      return s;
    }
    if (name === 'enter' || (key.ctrl && (name === 'n' || name === 'N')) || name === 'escape') {
      s.stage = 'iterate';
      s.iterateRow = 0;
      s.iterateMoreOpen = false;
      s.iterateAsk = emptyAsk();
      s.iterateAttachMode = false;
      s.iterateAttachBuffer = '';
      s.iterateOverride = false;
      s.iterateUndoNote = '';
      s.iterateDelta = null;
      s.iterateRecord = null;
      s.iterateSent = null;
      s.iterateCtx = iterationContext(s.cwd, s.outDir);
      s.message = '';
      return s;
    }
    return s;
  }
  if (s.stage === 'iterate') {
    if (s.iterateAttachMode) {
      if (name === 'escape') {
        s.iterateAttachMode = false;
        s.iterateAttachBuffer = '';
        s.message = 'Attach cancelled.';
        return s;
      }
      if (name === 'backspace') {
        s.iterateAttachBuffer = s.iterateAttachBuffer.slice(0, -1);
        return s;
      }
      if (name === 'enter') {
        const p = s.iterateAttachBuffer.trim();
        if (!p) {
          s.iterateAttachMode = false;
          return s;
        }
        if (!existsSync(resolve(s.cwd, p))) {
          s.message = `File not found: ${p}. Type the path again or Esc.`;
          return s;
        }
        s.iterateAsk.attaches.push(p);
        s.iterateAttachMode = false;
        s.iterateAttachBuffer = '';
        s.message = `Attached ${p}. It is named in the delta and in the sent message.`;
        return s;
      }
      if (ch) s.iterateAttachBuffer += ch;
      return s;
    }
    if (key.ctrl && (name === 's' || name === 'S')) {
      sendIterate(s, ctx);
      return s;
    }
    if (key.ctrl && (name === 'a' || name === 'A')) {
      s.iterateAttachMode = true;
      s.iterateAttachBuffer = '';
      s.message = 'Attach: type the file path then Enter. Esc cancels.';
      return s;
    }
    if (key.ctrl && (name === 't' || name === 'T')) {
      s.iterateRow = 3;
      s.iterateMoreOpen = false;
      return s;
    }
    if (key.ctrl && (name === 'u' || name === 'U')) {
      const res = undoLast(s.cwd, s.outDir, s.tool);
      s.iterateUndoNote = res.message;
      s.message = res.message;
      return s;
    }
    if (key.ctrl && (name === 'd' || name === 'D')) {
      s.stage = 'done';
      s.message = 'Done. No delta sent.';
      return s;
    }
    if (name === 'tab') {
      s.iterateMoreOpen = !s.iterateMoreOpen;
      s.message = s.iterateMoreOpen ? 'More specific open: press 1-11 for category, type detail.' : 'More specific closed.';
      return s;
    }
    if (s.iterateMoreOpen) {
      if (name === 'escape' || name === 'enter') {
        s.iterateMoreOpen = false;
        return s;
      }
      if (/^[0-9]+$/.test(ch)) {
        const idx = parseInt(ch, 10);
        if (idx >= 1 && idx <= ASK_CATEGORIES.length) {
          s.iterateAsk.category = ASK_CATEGORIES[idx - 1];
          s.iterateAsk.detail = '';
          s.message = `${s.iterateAsk.category} selected.`;
        }
        return s;
      }
      if (name === 'backspace') {
        s.iterateAsk.detail = s.iterateAsk.detail.slice(0, -1);
        return s;
      }
      if (ch) {
        if (!s.iterateAsk.category) s.iterateAsk.category = 'Something else';
        s.iterateAsk.detail += ch;
        return s;
      }
      return s;
    }
    if (name === 'up') {
      s.iterateRow = Math.max(0, s.iterateRow - 1);
      return s;
    }
    if (name === 'down') {
      s.iterateRow = Math.min(3, s.iterateRow + 1);
      return s;
    }
    if (name === 'enter') {
      s.iterateRow = Math.min(2, s.iterateRow + 1);
      return s;
    }
    const fieldR: 'notLike' | 'change' | 'add' | 'talk' = s.iterateRow === 0 ? 'notLike' : s.iterateRow === 1 ? 'change' : s.iterateRow === 2 ? 'add' : 'talk';
    if (name === 'backspace') {
      s.iterateAsk[fieldR] = s.iterateAsk[fieldR].slice(0, -1);
      return s;
    }
    if (ch) {
      s.iterateAsk[fieldR] += ch;
      return s;
    }
    return s;
  }

  // Text-entry modes first.
  if (s.stage === 'specifics' && s.specificsSection) {
    if (name === 'enter') {
      s.stage = 'idea';
      s.qIndex += 1;
      s.input = '';
      s.specificsSection = null;
      if (s.qIndex > 8) finishIdea(s, ctx);
      return s;
    }
    if (name === 'escape') {
      s.stage = 'idea';
      s.specificsSection = null;
      s.message = 'Back to the question.';
      return s;
    }
    if (name === 'backspace' || name === 'delete') {
      s.input = s.input.slice(0, -1);
      return s;
    }
    if (ch && ch.length === 1 && ch >= ' ') {
      s.input += ch;
      return s;
    }
    return s;
  }

  if (s.stage === 'clarify') {
    const rb = s.readback ?? readbackFor(s.answers);
    const q = rb.clarifying[state.clarifyIndex];
    if (name === 'escape') {
      s.stage = 'readback';
      return s;
    }
    if (q) {
      if (/^[1-9]$/.test(ch)) {
        const option = q.options[parseInt(ch, 10) - 1];
        if (option) {
          s.clarifyChoice = parseInt(ch, 10) - 1;
          q.chosen = option.value || q.chosen;
        }
        return s;
      }
      if (name === 'enter') {
        if (!q.chosen) q.chosen = q.options[Math.max(0, s.clarifyChoice)].value;
        applyClarify(s, q.id, q.chosen);
        s.clarifyIndex += 1;
        if (s.clarifyIndex >= rb.clarifying.length) finishReadback(s, ctx);
        return s;
      }
    }
    return s;
  }

  if (s.stage === 'readback' && s.editingAssumption !== null) {
    if (name === 'enter') {
      const assumptions = s.readback?.assumptions ?? [];
      const item = assumptions[s.editingAssumption];
      if (item && s.input.trim()) {
        item.value = s.input.trim();
        item.source = 'answer';
        applyAssumption(s, item.id, item.value);
      }
      s.editingAssumption = null;
      s.input = '';
      recompile(s, ctx);
      s.readback = readbackFor(s.answers);
      s.message = 'Line updated. Recommendations and plan re-ranked.';
      return s;
    }
    if (name === 'escape') {
      s.editingAssumption = null;
      s.input = '';
      return s;
    }
    if (name === 'backspace' || name === 'delete') {
      s.input = s.input.slice(0, -1);
      return s;
    }
    if (ch && ch.length === 1 && ch >= ' ') {
      s.input += ch;
      return s;
    }
    return s;
  }

  if (s.stage === 'plan' && s.streamEditMode) {
    if (name === 'enter') {
      const edit = s.streamEdit.trim();
      s.streamEditMode = false;
      s.streamEdit = '';
      if (edit) {
        s.answers.idea = `${s.answers.idea ? `${s.answers.idea}. ` : ''}${edit}`.replace(/\.\./g, '.');
        const compiled = recompile(s, ctx);
        s.loop = buildLoopState(compiled, s.loop?.auto ?? false);
        s.readback = readbackFor(s.answers);
        s.message = `Delta applied: "${edit}". Replaced lines updated. Prompt check: ${compiled.lint.passed}/${compiled.lint.total} pass.`;
      }
      return s;
    }
    if (name === 'escape') {
      s.streamEditMode = false;
      s.streamEdit = '';
      return s;
    }
    if (name === 'backspace' || name === 'delete') {
      s.streamEdit = s.streamEdit.slice(0, -1);
      return s;
    }
    if (ch && ch.length === 1 && ch >= ' ') {
      s.streamEdit += ch;
      return s;
    }
    return s;
  }

  if (s.stage === 'loop' && s.loopInputMode) {
    if (name === 'enter') {
      const text = s.loopInput.trim();
      const mode = s.loopInputMode;
      s.loopInputMode = null;
      s.loopInput = '';
      if (text && s.compiled && s.loop) {
        const message = mode === 'delta' ? `Delta: ${text}. Update .vortex/VORTEX-PROMPT.md and VORTEX-SPEC.md, re-lint, then continue under the checkpoint rules.` : `Send back with rework: ${text}. Re-read .vortex/VORTEX-PROMPT.md, apply this rework, re-run acceptance checks, report percentage blocked decision, then stop and wait.`;
        doPush(s, ctx, message);
        s.loop.log.push({
          turn: s.loop.log.length + 1,
          agent: mode === 'delta' ? 'Orchestrator' : 'Critic',
          text: mode === 'delta' ? `Sent delta: ${text}` : `Sent back with rework: ${text}`,
          next: 'Host agent continues in the same session.',
          needs: 'None',
        });
        s.loop.rows = s.loop.rows.map((row, index) => (index === 5 ? { ...row, state: 'working', note: mode === 'delta' ? 'Delta sent.' : 'Rework sent.' } : row));
        s.message = `Pushed to ${TOOL_LABELS[s.tool]}: ${s.sent?.mechanism ?? 'fallback'}. Logged in .vortex/SENT.md.`;
      }
      return s;
    }
    if (name === 'escape') {
      s.loopInputMode = null;
      s.loopInput = '';
      return s;
    }
    if (name === 'backspace' || name === 'delete') {
      s.loopInput = s.loopInput.slice(0, -1);
      return s;
    }
    if (ch && ch.length === 1 && ch >= ' ') {
      s.loopInput += ch;
      return s;
    }
    return s;
  }

  if (s.openMode) {
    const compiled = s.compiled ?? recompile(s, ctx);
    if (/^[0-9]$/.test(ch)) {
      s.openBuffer += ch;
      return s;
    }
    if (name === 'enter') {
      const index = parseInt(s.openBuffer || '1', 10);
      s.openMode = false;
      s.openBuffer = '';
      if (index === 0) {
        // 0 means all references: write the optional local preview file, never a server.
        writeReferencesHtml(s, ctx, compiled);
      } else {
        openCard(s, ctx, index);
      }
      return s;
    }
    if (name === 'escape') {
      s.openMode = false;
      s.openBuffer = '';
    }
    return s;
  }

  // Stage 1: Idea.
  if (s.stage === 'idea') {
    if (name === 'escape') {
      if (s.qIndex > 0) {
        s.qIndex -= 1;
        s.input = '';
        s.message = 'Back. Your answer is kept.';
      }
      return s;
    }
    if (s.qIndex === 6) {
      const levels: SkillLevel[] = ['Beginner', 'Builder', 'Pro'];
      if (name === 'left' || name === 'right' || name === 'up' || name === 'down') {
        const current = levels.indexOf(s.answers.skill);
        const delta = name === 'left' || name === 'up' ? -1 : 1;
        s.answers.skill = levels[(current + delta + levels.length) % levels.length];
        return s;
      }
      if (/^[1-3]$/.test(ch)) {
        s.answers.skill = levels[parseInt(ch, 10) - 1];
        return s;
      }
      if (name === 'enter') {
        acceptAnswer(s, ctx);
        return s;
      }
      if (/^[a-z]$/i.test(ch)) {
        // Typing "pro" (or any text) selects the matching skill level on Enter.
        s.input += ch.toLowerCase();
        if (s.input === 'pro') s.answers.skill = 'Pro';
        else if (s.input === 'builder') s.answers.skill = 'Builder';
        else if (s.input === 'beginner') s.answers.skill = 'Beginner';
        return s;
      }
      return s;
    }
    if (s.qIndex === 7) {
      if (/^[1-4]$/.test(ch) && !s.input) {
        s.answers.time = TIME_OPTIONS[parseInt(ch, 10) - 1];
        return s;
      }
      if (name === 'up' || name === 'down') {
        const current = TIME_OPTIONS.indexOf(s.answers.time);
        const delta = name === 'up' ? -1 : 1;
        s.answers.time = TIME_OPTIONS[(current + delta + TIME_OPTIONS.length) % TIME_OPTIONS.length];
        return s;
      }
    }
    if (name === 'enter') {
      acceptAnswer(s, ctx);
      return s;
    }
    if (name === 'backspace' || name === 'delete') {
      s.input = s.input.slice(0, -1);
      return s;
    }
    if (ch && ch.length === 1 && ch >= ' ') {
      s.input += ch;
      return s;
    }
    return s;
  }

  // Specifics prompt: Enter to skip, typing opens the section field.
  if (s.stage === 'specifics') {
    if (name === 'enter') {
      s.stage = 'idea';
      s.qIndex += 1;
      s.input = '';
      return s;
    }
    if (ch === 's' || ch === 'S') {
      s.message = `${SECTION_SPECIFICS[s.specificsSection ?? 'build'].label} specifics: ${SECTION_SPECIFICS[s.specificsSection ?? 'build'].hint}`;
      s.input = '';
      return s;
    }
    if (name === 'escape') {
      s.stage = 'idea';
      s.message = 'Back to the question.';
      return s;
    }
    return s;
  }

  // Pro specifics.
  if (s.stage === 'pro') {
    if (name === 'enter') {
      if (s.input.trim()) {
        const parts = s.input.split('|').map((part) => part.trim());
        s.answers.pro.stack = parts[0] || s.answers.pro.stack;
        s.answers.pro.context = parts[1] || s.answers.pro.context;
        s.answers.pro.constraints = parts[2] || s.answers.pro.constraints;
      }
      finishIdea(s, ctx);
      return s;
    }
    if (name === 'escape') {
      s.stage = 'idea';
      s.qIndex = 7;
      return s;
    }
    if (name === 'backspace' || name === 'delete') {
      s.input = s.input.slice(0, -1);
      return s;
    }
    if (ch && ch.length === 1 && ch >= ' ') {
      s.input += ch;
      return s;
    }
    return s;
  }

  // Stage 2: Readback.
  if (s.stage === 'readback') {
    const assumptions = s.readback?.assumptions ?? [];
    if (name === 'escape') {
      s.stage = 'idea';
      s.qIndex = 0;
      return s;
    }
    if (/^[0-9]$/.test(ch)) {
      const index = parseInt(ch, 10) - 1;
      if (assumptions[index]) {
        s.editingAssumption = index;
        s.input = assumptions[index].value;
        s.message = `Edit ${assumptions[index].label}. Enter saves, Esc cancels.`;
      }
      return s;
    }
    if (name === 'enter') {
      finishReadback(s, ctx);
      return s;
    }
    return s;
  }

  // Stage 3: Recommendations board (clarity engine).
  if (s.stage === 'recs') {
    const compiled = s.compiled ?? recompile(s, ctx);
    const board = s.board ?? buildBoard(s.answers, compiled.recommendations, s.answers.skill);
    s.board = board;
    const groups = s.showAllGroups ? board.allGroups : board.groups;
    const group = groups[Math.min(s.boardRow, groups.length - 1)];
    if (!group) {
      finishRecs(s, ctx);
      return s;
    }
    if (name === 'escape') {
      if (s.boardRow === 0) s.stage = 'readback';
      else s.boardRow -= 1;
      return s;
    }
    if (name === 'up' || name === 'left') {
      s.boardRow = Math.max(0, s.boardRow - 1);
      return s;
    }
    if (name === 'down' || name === 'tab') {
      s.boardRow = Math.min(groups.length - 1, s.boardRow + 1);
      return s;
    }
    if (name === 'enter') {
      const nowExpanded = !(s.boardExpanded[group.id] ?? group.expanded);
      s.boardExpanded[group.id] = nowExpanded;
      s.message = `${group.label} ${nowExpanded ? 'expanded' : 'collapsed'}.`;
      return s;
    }
    if (ch === 'v' || ch === 'V') {
      s.showAllGroups = !s.showAllGroups;
      s.boardRow = 0;
      s.message = s.showAllGroups ? `Showing all ${board.allGroups.length} groups.` : `Showing ${board.groups.length} groups for ${board.skill}.`;
      return s;
    }
    if (ch === 'a' || ch === 'A') {
      finishRecs(s, ctx);
      return s;
    }
    if (ch === 's' || ch === 'S') {
      s.recSelected.upgrades = [];
      s.recSelected.inspiration = [];
      recompile(s, ctx);
      finishRecs(s, ctx);
      s.message = 'All recommendations skipped. Defaults stay as editable assumptions.';
      return s;
    }
    if (ch === 'o' || ch === 'O') {
      s.openMode = true;
      s.openBuffer = '';
      s.message = 'open: type a reference number and Enter (0 writes .vortex/references.html preview).';
      return s;
    }
    if (/^[1-9]$/.test(ch)) {
      const index = parseInt(ch, 10);
      const expanded = s.boardExpanded[group.id] ?? group.expanded;
      if (!expanded) {
        s.boardExpanded[group.id] = true;
        s.message = `${group.label} expanded. Press 1-${Math.min(3, group.choices.length)} to pick.`;
        return s;
      }
      const choice = group.choices[index - 1];
      if (!choice) {
        s.message = `No choice ${index} in ${group.label}. Maximum ${Math.min(3, group.choices.length)} choices.`;
        return s;
      }
      if (group.id === 'look') {
        s.cardId = choice.id;
        s.accentCardId = null;
        s.recSelected.references = [choice.id];
        recompile(s, ctx);
      } else if (group.id === 'font') {
        s.fontId = choice.id;
        recompile(s, ctx);
      } else if (group.id === 'color') {
        const at = compiled.recommendations.color.findIndex((palette) => palette.id === choice.id);
        if (at >= 0) s.paletteIndex = at;
        recompile(s, ctx);
      } else if (group.id === 'material') {
        s.materialId = choice.id;
        recompile(s, ctx);
      } else if (group.id === 'screens') {
        s.recSelected.screens = toggle(s.recSelected.screens, choice.id);
        recompile(s, ctx);
      } else if (group.id === 'features') {
        s.recSelected.upgrades = toggle(s.recSelected.upgrades, choice.id);
        s.recSelected.inspiration = toggle(s.recSelected.inspiration, choice.id);
        recompile(s, ctx);
      } else if (group.id === 'build') {
        s.recSelected.build = toggle(s.recSelected.build, choice.id);
      }
      group.selected = group.id === 'features' || group.id === 'build' ? toggle(group.selected, choice.id) : [choice.id];
      if (group.id === 'screens' || group.id === 'success') group.selected = group.choices.map((entry) => entry.id);
      s.message = `${choice.label} selected. ${choice.why}`;
      return s;
    }
    return s;
  }

  // Stage 4: Plan.
  if (s.stage === 'plan') {
    const compiled = s.compiled ?? recompile(s, ctx);
    if (name === 'escape') {
      s.stage = 'recs';
      s.recRow = REC_ROWS.length - 1;
      return s;
    }
    if (ch === 'c' || ch === 'C') {
      const copiedVia = ctx.copy ? ctx.copy(compiled.promptMarkdown) : null;
      s.copied = Boolean(copiedVia) || Boolean(ctx.copy);
      s.message = ctx.copy ? `Copy prompt: ${copiedVia ?? 'copied'}.` : 'Copy prompt unavailable in this session. Use Write files.';
      return s;
    }
    if (ch === 'w' || ch === 'W') {
      const written = writeStateFiles(s, ctx, compiled);
      s.wroteFiles = true;
      s.message = `Wrote ${written.length} files: ${written.map((path) => path.replace(`${resolve(s.cwd, s.outDir)}/`, '')).join(', ')}.`;
      return s;
    }
    if (ch === 'd' || ch === 'D') {
      const written = writeStateFiles(s, ctx, compiled);
      s.wroteFiles = true;
      s.message = `Wrote spec and files: ${written.length} files.`;
      return s;
    }
    if (ch === 'e' || ch === 'E') {
      s.streamEditMode = true;
      s.streamEdit = '';
      s.message = 'Stream edit: type the change and press Enter. Re-lint runs after.';
      return s;
    }
    if (ch === 't' || ch === 'T') {
      s.tasteLine = 'dark, simple, tyrian';
      s.message = `Taste line kept: ${s.tasteLine}.`;
      return s;
    }
    if (ch === 'b' || ch === 'B') {
      beginBuild(s, ctx);
      return s;
    }
    if (name === 'enter') {
      if (!s.wroteFiles) {
        writeStateFiles(s, ctx, compiled);
        s.wroteFiles = true;
      }
      beginLoop(s, ctx, false);
      return s;
    }
    return s;
  }

  // Stage 5: Loop.
  if (s.stage === 'loop' && s.loop && s.compiled) {
    const compiled = s.compiled;
    if (name === 'escape') {
      s.stage = 'plan';
      return s;
    }
    if (ch === 'm' || ch === 'M') {
      s.loop.auto = !s.loop.auto;
      s.loop.paused = !s.loop.auto;
      s.message = s.loop.auto ? 'Auto on: passing checkpoints continue.' : 'Manual on: pauses at each screenshot checkpoint.';
      return s;
    }
    if (name === 'space') {
      if (s.loop.paused) {
        s.loop.paused = false;
        s.loop.step = Math.min(6, s.loop.step + 1);
        s.loop.log.push({ turn: s.loop.log.length + 1, agent: 'Orchestrator', text: 'Checkpoint accepted. Host continues.', next: 'Next checkpoint.', needs: 'None' });
        doPush(s, ctx, 'Accept checkpoint. Continue from .vortex/VORTEX-PROMPT.md, re-run acceptance checks, report percentage blocked decision, then stop and wait.');
        s.message = 'Checkpoint accepted and pushed.';
      } else if (s.loop.auto) {
        s.loop.step = Math.min(6, s.loop.step + 1);
        s.message = 'Auto step.';
      } else {
        s.loop.paused = true;
        s.message = 'Paused at the screenshot checkpoint. Space accepts, r sends back with rework.';
      }
      return s;
    }
    if (ch === 'r' || ch === 'R') {
      s.loopInputMode = 'rework';
      s.loopInput = '';
      s.message = 'Send back with rework: type one line and press Enter.';
      return s;
    }
    if (ch === 'd' || ch === 'D') {
      s.loopInputMode = 'delta';
      s.loopInput = '';
      s.message = 'Send delta: type the change and press Enter.';
      return s;
    }
    if (ch === 'c' || ch === 'C') {
      if (ctx.copy) ctx.copy(compiled.promptMarkdown);
      s.message = 'Prompt copied.';
      return s;
    }
    if (ch === 'w' || ch === 'W') {
      const written = writeStateFiles(s, ctx, compiled);
      s.message = `Wrote ${written.length} files.`;
      return s;
    }
    if (name === 'enter') {
      s.prevStage = 'loop';
      s.stage = 'done';
      s.message = 'Done. Return to your coding tool.';
      return s;
    }
    return s;
  }

  return s;
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function applyAssumption(state: TuiState, id: string, value: string): void {
  const a = state.answers;
  if (id === 'who') a.who = value;
  if (id === 'features') a.features = value;
  if (id === 'look') a.look = value;
  if (id === 'success') a.success = value;
  if (id === 'not') a.not = value;
  if (id === 'time') a.time = value;
  if (id === 'platform') a.specifics.build = value;
  if (id === 'stack') a.pro.stack = value;
  if (id === 'name' || id === 'idea') a.idea = value;
}

function applyClarify(state: TuiState, id: string, value: string): void {
  if (!value) return;
  if (id === 'look') state.answers.look = value;
  if (id === 'who') state.answers.who = value;
  if (id === 'private-conflict') state.answers.not = `${state.answers.not ? `${state.answers.not}, ` : ''}not public or shared`;
  if (id === 'payment-conflict') state.answers.pro.constraints = `${state.answers.pro.constraints ? `${state.answers.pro.constraints}. ` : ''}${value}`;
}

function writeReferencesHtml(state: TuiState, ctx: TuiContext, compiled: CompileResult): void {
  const outDir = resolve(state.cwd, state.outDir);
  mkdirSync(outDir, { recursive: true });
  const path = join(outDir, 'references.html');
  const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const items = compiled.recommendations.references.slice(0, 12).map((entry) => {
    const card = entry.card;
    const img = `../public${card.image}`;
    return `<article><h2>${esc(card.name)}</h2><p>${esc(card.category)} - ${esc(card.url)}</p><p>${esc(entry.reasons.join('; ') || card.why)}</p><img src="${esc(img)}" alt="${esc(card.name)} screenshot"><p class="meta">ground ${esc(card.tokens.ground)} surface ${esc(card.tokens.surface)} ink ${esc(card.tokens.ink)} accent ${esc(card.tokens.accent)} line ${esc(card.tokens.line)}</p></article>`;
  });
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Vortex references - ${esc(compiled.title)}</title><style>body{background:#171126;color:#F4F0FF;font-family:Inter,Arial,sans-serif;margin:24px}article{background:#211839;border:1px solid #382E57;border-radius:12px;padding:16px;margin:12px 0}img{max-width:320px;border-radius:8px}.meta{color:#A99BC7;font-family:monospace;font-size:12px}a{color:#A855F7}</style></head><body><h1>References for ${esc(compiled.title)}</h1><p>Local file only. No server. Open this file directly in a browser if you want.</p>${items.join('')}</body></html>\n`;
  writeFileSync(path, html, 'utf8');
  if (ctx.open) ctx.open(path);
  state.message = `Wrote ${path.replace(`${state.cwd}/`, '')}. Opened on request only.`;
}

// ---------- Rendering ----------

const ESC = '\x1b[';
const RESET = `${ESC}0m`;

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function fg(hex: string, text: string, color: boolean, bold = false): string {
  if (!color) return text;
  const [r, g, b] = hexRgb(hex);
  return `${ESC}${bold ? '1;' : ''}38;2;${r};${g};${b}m${text}${RESET}`;
}

function bg(hex: string, text: string, color: boolean): string {
  if (!color) return text;
  const [r, g, b] = hexRgb(hex);
  return `${ESC}48;2;${r};${g};${b}m${text}${RESET}`;
}

function stripLen(text: string): number {
  return text.replace(new RegExp(`${ESC}\\[[0-9;]*m`, 'g'), '').length;
}

function wrap(text: string, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  words.forEach((word) => {
    if (!line) line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  });
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [''];
}

function pad(text: string, width: number): string {
  const len = stripLen(text);
  return len >= width ? text : `${text}${' '.repeat(width - len)}`;
}

export interface RenderOptions {
  color?: boolean;
  width?: number;
}

export function render(state: TuiState, options: RenderOptions = {}): string[] {
  const color = options.color ?? state.color;
  const width = options.width ?? state.width;
  const inner = Math.max(38, width - 4);
  const lines: string[] = [];
  const T = V13_THEME;
  const blank = () => lines.push('');
  const head = (text: string) => lines.push(fg(T.bright, text, color, true));
  const soft = (text: string) => lines.push(fg(T.soft, text, color));
  const ink = (text: string) => lines.push(fg(T.ink, text, color));

  // Header: wordmark, stage, progress.
  lines.push(`${fg(T.accent, 'V O R T E X', color, true)}  ${fg(T.soft, `v${V13_VERSION}`, color)}${' '.repeat(Math.max(1, inner - 16 - stageLabel(state).length))}${fg(T.soft, stageLabel(state), color)}`);
  const barWidth = Math.min(inner, 40);
  const filled = Math.round((stagePercent(state) / 100) * barWidth);
  lines.push(`${fg(T.bright, '='.repeat(filled), color)}${fg(T.line, '-'.repeat(Math.max(0, barWidth - filled)), color)}`);
  blank();

  if (state.stage === 'idea' || state.stage === 'specifics' || state.stage === 'pro') {
    if (state.stage === 'idea') {
      const qIndex = currentQuestionIndex(state);
      const q = QUESTIONS[qIndex];
      soft(`Question ${qIndex + 1} of ${QUESTIONS.length}`);
      blank();
      head(q.replace(' Optional specifics, collapsed inside their sections, not at the bottom.', ''));
      blank();
      if (qIndex === 0 && state.answers.idea) ink(`Your slash idea: ${state.answers.idea}`);
      if (qIndex === 6) {
        const levels: SkillLevel[] = ['Beginner', 'Builder', 'Pro'];
        const buttons = levels.map((level) => (state.answers.skill === level ? `[ ${level} ]` : ` ${level} `));
        lines.push(buttons.join('   '));
        blank();
        soft('Arrow keys or 1-3 to choose. Enter to continue. Beginner is preselected.');
      } else if (qIndex === 7) {
        const buttons = TIME_OPTIONS.map((time, index) => (state.answers.time === time ? `[ ${index + 1} ${time} ]` : ` ${index + 1} ${time} `));
        lines.push(buttons.join('  '));
        blank();
        soft('Pick a number, use arrows, or type your own time and press Enter.');
        if (state.input) ink(`> ${state.input}`);
      } else {
        if (qIndex === 8) {
          soft('Pro details. Press Enter to skip.');
          soft(state.answers.skill === 'Beginner' ? 'Skill is Beginner. Pro fields stay collapsed. Type pro in the skill question to open them.' : 'Builder or Pro: stack | context | constraints. One line, three parts, Enter to skip.');
          if (state.input) ink(`> ${state.input}`);
        } else {
          soft(qIndex === 3 || qIndex === 5 ? 'Stream dump is fine. Enter to skip.' : qIndex === 0 ? 'Enter to keep the slash idea. Enter on an empty line to skip.' : 'Enter to skip.');
          lines.push(`${fg(T.bright, '>', color)} ${fg(T.ink, state.input || '', color)}${fg(T.bright, '|', color)}`);
        }
      }
      blank();
      soft('arrows pick  Enter next  Esc back  Ctrl+C cancel');
    } else if (state.stage === 'specifics') {
      const section = state.specificsSection ?? 'build';
      soft('Optional specifics, collapsed inside this section');
      blank();
      head(`Add specifics for ${SECTION_SPECIFICS[section].label}?`);
      soft(SECTION_SPECIFICS[section].hint);
      blank();
      soft('Enter to skip. Type s to open this section field.');
      if (state.input) {
        blank();
        ink(`${SECTION_SPECIFICS[section].label}: ${state.input}`);
      }
    } else {
      soft('Pro section, collapsed');
      blank();
      head('Stack, context, constraints');
      soft('Optional. Format: stack | context | constraints. Enter to skip.');
      lines.push(`${fg(T.bright, '>', color)} ${fg(T.ink, state.input, color)}${fg(T.bright, '|', color)}`);
      blank();
      soft('Learning: 0 lines  Team standards: 0 lines  Taste: 10 lines  Marketplace: 0 packs');
      soft('Enter to see the readback. Esc back.');
    }
  } else if (state.stage === 'readback') {
    const rb = state.readback ?? readbackFor(state.answers);
    head('Here is what I heard');
    blank();
    wrap(rb.paragraph, inner).forEach(ink);
    blank();
    head('Assumptions (editable one line each)');
    rb.assumptions.forEach((item, index) => {
      const active = state.editingAssumption === index;
      const line = `${index + 1}. ${item.label}: ${item.value}${item.source === 'default' ? '  [default]' : ''}`;
      lines.push(active ? fg(T.bright, `${line}  <- editing`, color, true) : fg(T.ink, line, color));
      if (active) lines.push(`${fg(T.bright, '>', color)} ${fg(T.ink, state.input, color)}${fg(T.bright, '|', color)}`);
    });
    blank();
    if (state.message) soft(state.message);
    soft(`Clarifying questions: ${Math.min(3, rb.clarifying.length)} (maximum 3). Type a number to edit a line, Enter to accept. Esc back.`);
  } else if (state.stage === 'clarify') {
    const rb = state.readback ?? readbackFor(state.answers);
    const q = rb.clarifying[state.clarifyIndex];
    head(`Clarifying question ${state.clarifyIndex + 1} of ${rb.clarifying.length}`);
    blank();
    if (q) {
      wrap(q.question, inner).forEach(ink);
      blank();
      q.options.forEach((option, index) => {
        const mark = option.value === q.chosen || index === state.clarifyChoice ? '>' : ' ';
        lines.push(`${mark} ${index + 1}. ${option.label}${option.value === q.chosen ? '  [preselected]' : ''}`);
      });
      blank();
      soft(`Enter to use the labeled default: ${q.chosen || q.options[0].label}. Skip is allowed.`);
    }
    if (state.message) soft(state.message);
    soft('Esc back to readback.');
  } else if (state.stage === 'recs') {
    const compiled = state.compiled ?? recompile(state, {});
    const board = state.board ?? buildBoard(state.answers, compiled.recommendations, state.answers.skill);
    const groups = state.showAllGroups ? board.allGroups : board.groups;
    const maxText = board.counts.maxChoices === 99 ? 'all' : String(board.counts.maxChoices);
    head(`Recommendations: ${groups.length} groups, ${board.counts.expanded} unclear expanded, ${board.counts.collapsed} selected shown collapsed, max ${maxText} choices first`);
    soft(`Overall plan for ${compiled.title}. Selected decisions stay visible. Unclear taste rows open with choices. Nothing important is hidden.`);
    if (state.showAllGroups) soft(`See all is on. Beginner default view shows ${board.counts.shown} groups.`);
    blank();
    groups.forEach((group, gi) => {
      const expanded = state.boardExpanded[group.id] ?? group.expanded;
      const active = gi === Math.min(state.boardRow, groups.length - 1);
      const check = group.selected.length > 0 ? '[x]' : '[ ]';
      const line = `${active ? '>' : ' '} ${gi + 1}. ${check} ${group.label}: ${group.why}`;
      lines.push(active ? fg(T.bright, line, color, true) : fg(T.ink, line, color));
      wrap(`     ${expanded ? 'Expanded' : 'Selected'} - clarity ${group.clarity}: ${group.clarityReason}  Source: ${group.source}  Change: press ${gi + 1}`, inner).forEach(soft);
      if (expanded) {
        group.choices.forEach((choice, ci) => {
          const selected = group.selected.includes(choice.id) || group.id === 'screens' || group.id === 'success';
          ink(`     ${selected ? '[x]' : '[ ]'} ${ci + 1}. ${choice.label}`);
          wrap(`         Why: ${choice.why}  Source: ${choice.source}  Cost: ${choice.cost}  Time: ${choice.time}`, inner).forEach(soft);
          if (group.id === 'color') {
            const palette = compiled.recommendations.color.find((entry) => entry.id === choice.id);
            if (palette) {
              const blocks = color
                ? [palette.tokens.ground, palette.tokens.surface, palette.tokens.raised, palette.tokens.soft, palette.tokens.accent, palette.tokens.bright].map((hex) => bg(hex, '  ', color)).join(' ')
                : '[ground][surface][raised][soft][accent][bright]';
              lines.push(`         ${blocks}  ground ${palette.tokens.ground} surface ${palette.tokens.surface} raised ${palette.tokens.raised} ink ${palette.tokens.ink} soft ${palette.tokens.soft} accent ${palette.tokens.accent} line ${palette.tokens.line}`);
            }
          } else if (group.id === 'font') {
            wrap(`         Specimen: ${choice.detail || choice.label}`, inner).forEach(ink);
          } else if (group.id === 'look') {
            wrap(`         ${choice.detail}  Open: press o then ${ci + 1}`, inner).forEach(soft);
          } else if (group.id === 'material') {
            wrap(`         Recipe: ${choice.detail}`, inner).forEach(soft);
          }
        });
        if (group.choices.length === 0) soft('     No choices in this group.');
      }
    });
    blank();
    if (state.message) wrap(state.message, inner).forEach(soft);
    soft('Up/down move  Enter expand or collapse  1-3 change or pick  a accept all  s skip all  v see all  o open  Esc back');
  } else if (state.stage === 'plan') {
    const compiled = state.compiled ?? recompile(state, {});
    head(compiled.title);
    soft(`Category: ${compiled.category}  Skill: ${compiled.answers.skill}  Time: ${compiled.answers.time || 'one day'}`);
    blank();
    wrap(`Product: ${compiled.answers.idea || compiled.title}. For ${compiled.answers.who || 'the main user'}. Success: ${compiled.answers.success || 'the core task works and acceptance checks pass'}.`, inner).forEach(ink);
    wrap(`Design: ${compiled.palette.name}. Ground ${compiled.design.ground}, surface ${compiled.design.surface}, accent ${compiled.design.accent}, ink ${compiled.design.ink}. Base reference ${compiled.card.name} (${compiled.card.url}).`, inner).forEach(ink);
    wrap(`Stack: ${compiled.stackName}.`, inner).forEach(ink);
    wrap(`Screens: ${compiled.screens.map((screen) => screen.name).join(', ')}.`, inner).forEach(ink);
    blank();
    head('Assumptions');
    compiled.readback.assumptions.forEach((item, index) => ink(`${index + 1}. ${item.label}: ${item.value}${item.source === 'default' ? '  [default]' : ''}`));
    blank();
    ink(`Taste: ${state.tasteLine}  (press t to reset the line)`);
    const checkLine = compiled.lint.pass ? `${compiled.lint.passed}/${compiled.lint.total} pass` : `${compiled.lint.passed}/${compiled.lint.total} pass, failing: ${compiled.lint.failed.join(', ')}`;
    lines.push(`${fg(compiled.lint.pass ? T.bright : T.soft, 'Prompt check:', color, true)} ${fg(T.ink, checkLine, color)}  ${fg(T.soft, `${compiled.wordCount} words`, color)}`);
    blank();
    if (state.streamEditMode) {
      ink('Stream edit: type what to change');
      lines.push(`${fg(T.bright, '>', color)} ${fg(T.ink, state.streamEdit, color)}${fg(T.bright, '|', color)}`);
      soft('Enter applies the delta and re-lints. Esc cancels.');
    } else {
      lines.push(`${fg(T.bright, 'Build with ' + TOOL_LABELS[state.tool], color, true)}   ${fg(T.ink, 'Copy prompt', color)}   ${fg(T.ink, 'Write files', color)}`);
      soft('b build  c copy prompt  w write files  d write spec .md  e stream edit  Enter next  Esc back');
      soft(`CLI: vortex run "${(compiled.answers.idea || '').slice(0, 48)}${(compiled.answers.idea || '').length > 48 ? '...' : ''}" --tool ${state.tool}`);
    }
    if (state.message) {
      blank();
      wrap(state.message, inner).forEach(soft);
    }
  } else if (state.stage === 'loop' && state.loop && state.compiled) {
    const compiled = state.compiled;
    const loop = state.loop;
    const pct = loopPercent(compiled, loop);
    ink(`Definition of done: ${pct}%  ${loop.rows.filter((row) => row.state === 'verified').length}/6 agents verified`);
    wrap(`Label: local demo scripted from your prompt. No model configured. Nothing here claims a real model run.`, inner).forEach(soft);
    blank();
    const wide = width >= 100;
    const tableWidth = wide ? Math.floor(inner * 0.58) : inner;
    const agentLines: string[] = [];
    const center = Math.max(10, Math.floor(tableWidth / 2) - 6);
    agentLines.push(`${' '.repeat(center)}[ Orchestrator ${loop.auto ? 'auto' : 'manual'} ]`);
    const rowA = loop.rows.slice(0, 3).map((row) => `${row.agent} ${row.closeness}%`).join('  ---  ');
    const rowB = loop.rows.slice(3).map((row) => `${row.agent} ${row.closeness}%`).join('  ---  ');
    agentLines.push(' '.repeat(Math.max(0, Math.floor((tableWidth - rowA.length) / 2))) + rowA);
    agentLines.push(`${' '.repeat(center)}|`);
    agentLines.push(' '.repeat(Math.max(0, Math.floor((tableWidth - rowB.length) / 2))) + rowB);
    loop.rows.forEach((row) => {
      const stateWord = row.state === 'verified' ? 'verified' : row.state === 'working' ? 'working' : row.state === 'waiting' ? 'waiting' : 'failed';
      agentLines.push(`${row.agent.padEnd(16)} ${String(row.closeness).padStart(3)}%  ${stateWord.padEnd(8)}  ${row.note}`);
    });
    const logLines: string[] = ['Turn log (newest first)'];
    [...loop.log].reverse().forEach((entry) => {
      logLines.push(`T${entry.turn} ${entry.agent}: ${entry.text}`);
      logLines.push(`   Next: ${entry.next}  Needs: ${entry.needs}`);
    });
    logLines.push(`Spec: ${loop.specWords} words, ${loop.specSections}/${loop.specTotal} sections complete`);
    logLines.push(`Blocked: ${compiled.lint.pass ? 'nothing' : compiled.lint.failed.join(', ')}`);
    logLines.push(`Decision needed: none at this checkpoint`);
    if (wide) {
      const maxRows = Math.max(agentLines.length, logLines.length);
      for (let i = 0; i < maxRows; i += 1) {
        const left = wrap(agentLines[i] ?? '', tableWidth - 1)[0] ?? '';
        const right = wrap(logLines[i] ?? '', inner - tableWidth - 2)[0] ?? '';
        lines.push(`${pad(left, tableWidth)} ${fg(T.line, '|', color)} ${right}`);
      }
    } else {
      agentLines.forEach((line) => lines.push(line));
      blank();
      head('Turn log (newest first)');
      logLines.slice(1).forEach((line) => wrap(line, inner).forEach(ink));
    }
    blank();
    if (loop.paused) head('Checkpoint pause: Space accepts, r sends back with one-line rework.');
    if (state.loopInputMode) {
      ink(state.loopInputMode === 'delta' ? 'Send delta:' : 'Send back with rework:');
      lines.push(`${fg(T.bright, '>', color)} ${fg(T.ink, state.loopInput, color)}${fg(T.bright, '|', color)}`);
    }
    if (state.sent) soft(`Last push: ${state.sent.mechanism} - ${state.sent.note}`);
    if (state.message) wrap(state.message, inner).forEach(soft);
    soft('m auto/manual  Space checkpoint  d send delta  r rework  c copy  w write  Enter finish  Esc plan');
  } else if (state.stage === 'iterate' || state.stage === 'iterate-result') {
    const ictx = state.iterateCtx;
    const deltaR = state.iterateDelta;
    const recR = state.iterateRecord;
    if (state.stage === 'iterate-result' && deltaR && recR) {
      head(`Delta ${recR.n} sent - ${ictx?.title ?? 'This project'}`);
      soft(`Same project, same host session. Before ${recR.percentageBefore}%  After expected ${recR.percentageAfter}%  Push: ${recR.mechanism}${state.iterateSent ? ` - ${state.iterateSent.note}` : ''}`);
      blank();
      head('Your simple words (sent verbatim)');
      if (recR.ask.notLike) ink(`Not like: ${recR.ask.notLike}`);
      if (recR.ask.change) ink(`Change: ${recR.ask.change}`);
      if (recR.ask.add) ink(`Add or improve: ${recR.ask.add}`);
      if (recR.ask.talk) ink(`Talk to agent: ${recR.ask.talk}`);
      if (recR.ask.category || recR.ask.detail) ink(`More specific: ${recR.ask.category}${recR.ask.detail ? ` - ${recR.ask.detail}` : ''}`);
      recR.ask.attaches.forEach((file) => ink(`Attached: ${file}`));
      blank();
      head('What the agent receives');
      wrap(deltaR.summary, inner).forEach(ink);
      head('Keep exactly');
      deltaR.keep.forEach((line) => ink(`- ${line}`));
      head('Do not touch');
      deltaR.doNotTouch.forEach((line) => ink(`- ${line}`));
      head('Remove then add');
      deltaR.remove.forEach((line) => soft(`remove: ${line}`));
      deltaR.add.forEach((line) => ink(`add: ${line}`));
      head('Files and numbers');
      wrap(`${deltaR.files.join(', ')}  Tokens: ${deltaR.tokens.join('; ')}`, inner).forEach(soft);
      head('Acceptance');
      deltaR.acceptance.forEach((line) => soft(`- ${line}`));
      blank();
      ink(`Delta file: ${recR.deltaPath}  Snapshot: ${recR.revertSnapshot}`);
      ink(`Delta linter: ${deltaR.lintPassed}/${deltaR.lintTotal} pass  Categories: ${deltaR.classifications.join(', ')}`);
      if (state.iterateUndoNote) wrap(state.iterateUndoNote, inner).forEach(soft);
      blank();
      soft('Enter or Ctrl+N: next delta  Ctrl+U: undo last  Esc: back to rows  Ctrl+D: done');
    } else {
      head(`Iteration mode - ${ictx?.title ?? 'This project'}`);
      soft(`Same project, same session. Current ${ictx?.percentBefore ?? 0}% of definition of done. Iteration ${ictx?.iteration ?? 1}.`);
      soft(`Read before asking: .vortex/VORTEX-PROMPT.md, .vortex/REFERENCES.md, .vortex/vortex-session.json${ictx?.lastReport ? ', last report' : ''}${ictx?.hasGit ? ', git folder' : ''}${ictx && ictx.screenshots.length > 0 ? `, ${ictx.screenshots.length} screenshots` : ''}.`);
      blank();
      const askR = state.iterateAsk;
      const rowsR: Array<{ label: string; value: string; hint: string }> = [
        { label: '1. What do you not like?', value: askR.notLike, hint: 'Example: the galaxy view is distracting.' },
        { label: '2. What do you want to change?', value: askR.change, hint: 'Example: make the list calmer.' },
        { label: '3. What do you want to add or improve?', value: askR.add, hint: 'Example: sort by most played.' },
        { label: 'Talk to agent', value: askR.talk, hint: 'Ask or tell the agent in your own words.' },
      ];
      rowsR.forEach((row, index) => {
        const active = index === state.iterateRow;
        const text = `${active ? '>' : ' '} ${row.label}  ${row.value || row.hint}`;
        lines.push(active ? fg(T.bright, text, color, true) : fg(row.value ? T.ink : T.soft, text, color));
      });
      blank();
      soft(`${state.iterateMoreOpen ? 'More specific [open] (Tab closes)' : 'More specific [closed] (Tab opens)'}  Category: ${askR.category || 'none'}${askR.detail ? ` - ${askR.detail}` : ''}`);
      if (state.iterateMoreOpen) {
        ASK_CATEGORIES.forEach((cat, ci) => ink(`  ${ci + 1}. ${cat}`));
        if (askR.category) {
          wrap(`  ${askR.category}: ${(CATEGORY_SUBCHOICES[askR.category] ?? []).join(' / ')}`, inner).forEach(soft);
          wrap(`  Detail: ${askR.detail || 'type extra detail here'}`, inner).forEach(ink);
        }
        soft('  Press 1-11 for a category, type detail, Enter or Tab to close.');
      }
      soft(`Attach: ${askR.attaches.length > 0 ? askR.attaches.join(', ') : 'none'}  (Ctrl+A)`);
      blank();
      if (deltaR?.pushback) wrap(`${state.iterateOverride ? 'Pushback override ready' : 'Pushback'}: ${deltaR.pushback}`, inner).forEach(soft);
      if (state.iterateUndoNote) wrap(state.iterateUndoNote, inner).forEach(soft);
      if (state.message) wrap(state.message, inner).forEach(soft);
      const undoable = latestUndoable(state.cwd, state.outDir);
      soft(`Undo available: ${undoable ? `iteration ${undoable.n}` : 'none'}  (Ctrl+U)`);
      soft('Type on the active row. Up/Down rows. Tab More specific. Ctrl+A Attach. Ctrl+T Talk to agent. Ctrl+S Send delta. Ctrl+U Undo last. Ctrl+D Done.');
    }
  } else if (state.stage === 'done') {
    head(state.cancelled ? 'Cancelled' : 'Done');
    blank();
    ink(state.message || (state.cancelled ? 'Nothing was sent.' : 'Return to your coding tool. It reads .vortex/VORTEX-PROMPT.md and builds.'));
    blank();
    if (!state.cancelled && state.compiled) {
      soft(`Prompt: .vortex/VORTEX-PROMPT.md`);
      soft(`Spec: .vortex/VORTEX-SPEC.md`);
      soft(`References: .vortex/REFERENCES.md`);
      soft(`Linter: ${state.compiled.lint.passed}/${state.compiled.lint.total} pass`);
      if (state.doneFlag) soft(`DONE flag: .vortex/DONE`);
      if (state.sent) soft(`Push: ${state.sent.mechanism} - ${state.sent.note}`);
    }
    blank();
    soft('Press Enter to close.');
  }

  if (state.confirmCancel) {
    blank();
    lines.push(fg(T.bright, 'Cancel Vortex? Press Ctrl+C again to cancel. Esc to stay.', color, true));
  }
  return lines.map((line) => clipLine(line, width));
}

function clipLine(line: string, width: number): string {
  if (stripLen(line) <= width) return line;
  let out = '';
  let visible = 0;
  let i = 0;
  while (i < line.length && visible < width) {
    if (line[i] === ESC) {
      const match = line.slice(i).match(new RegExp(`^${ESC}\\[[0-9;]*m`));
      if (match) {
        out += match[0];
        i += match[0].length;
        continue;
      }
    }
    out += line[i];
    i += 1;
    visible += 1;
  }
  return `${out}${RESET}`;
}

export function frame(lines: string[], width: number, height: number, color: boolean): string {
  const ground = V13_THEME.ground;
  const out: string[] = [];
  const visible = lines.slice(0, Math.max(1, height - 1));
  visible.forEach((line) => {
    const padded = pad(line, width);
    out.push(color ? bg(ground, padded, color) : padded);
  });
  return `${ESC}H${out.join('\r\n')}${ESC}J`;
}

// ---------- Clipboard and opener for the live TUI ----------

export function tryClipboard(text: string): string | null {
  const platform = process.platform;
  const attempts: Array<[string, string[]]> =
    platform === 'darwin' ? [['pbcopy', []]] : platform === 'win32' ? [['clip', []]] : [['wl-copy', []], ['xclip', ['-selection', 'clipboard']], ['xsel', ['--clipboard', '--input']]];
  for (const [cmd, args] of attempts) {
    if (platform === 'linux' && (cmd === 'wl-copy' ? !process.env.WAYLAND_DISPLAY : !process.env.DISPLAY)) continue;
    const result = spawnSync(cmd, args as string[], { input: text, timeout: 2500, stdio: ['pipe', 'ignore', 'ignore'] });
    if (!result.error && result.status === 0) return cmd;
  }
  return null;
}

function openDefault(target: string): void {
  const platform = process.platform;
  const command = platform === 'darwin' ? 'open' : platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = platform === 'win32' ? ['/c', 'start', '', target] : [target];
  try {
    spawn(command, args, { detached: true, stdio: 'ignore' }).unref();
  } catch {
    // opener missing; the path is printed in the message instead
  }
}

export interface RunTuiResult {
  state: TuiState;
  cancelled: boolean;
}

/** Live full-screen run. Uses alternate screen buffer and raw keys; restores the terminal on exit. */
export function runTui(options: TuiOptions = {}, ctxExtras: TuiContext = {}): Promise<RunTuiResult> {
  const state0 = createInitialState(options);
  let state = state0;
  const ctx: TuiContext = {
    copy: (text) => tryClipboard(text),
    open: openDefault,
    ...ctxExtras,
  };
  const out = process.stdout;
  const input = process.stdin;
  const interactive = Boolean(input.isTTY && out.isTTY);
  state.width = out.columns || state.width;
  state.height = out.rows || state.height;
  state.color = !process.env.NO_COLOR && (Boolean(process.env.COLORTERM) || Boolean(process.env.TERM) && process.env.TERM !== 'dumb');

  const draw = () => {
    const lines = render(state, { color: state.color, width: state.width });
    if (interactive) out.write(frame(lines, state.width, state.height, state.color));
    else out.write(`${lines.join('\n')}\n`);
  };

  return new Promise((resolvePromise) => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (interactive) {
        input.setRawMode(false);
        input.pause();
        out.write(`${ESC}?25h${ESC}?1049l`);
      }
      resolvePromise({ state, cancelled: state.cancelled });
    };

    if (interactive) {
      out.write(`${ESC}?1049h${ESC}?25l`);
      input.setRawMode(true);
      input.resume();
      input.setEncoding('utf8');
      const onKey = (_str: string, key: { name?: string; ctrl?: boolean; shift?: boolean; sequence?: string } | undefined) => {
        if (!key) return;
        const name = key.name ?? key.sequence ?? '';
        if (name === 'return') {
          // Enter.
        }
        const mapped: KeyInput = { name: name === 'return' ? 'enter' : name, ch: key.sequence && key.sequence.length === 1 ? key.sequence : undefined, ctrl: key.ctrl, shift: key.shift };
        if (mapped.name === 'space') mapped.ch = ' ';
        state = handleKey(state, mapped, ctx);
        draw();
        if (state.stage === 'done' && state.message.startsWith('Done') && mapped.name === 'enter') finish();
        if (state.stage === 'done' && state.cancelled && mapped.name === 'enter') finish();
      };
      input.on('keypress', onKey as unknown as (...args: unknown[]) => void);
      input.on('data', () => {
        // keypress events handle the data
      });
      out.on('resize', () => {
        state.width = out.columns;
        state.height = out.rows;
        draw();
      });
      emitKeypressEvents(input);
      draw();
    } else {
      // Non-TTY: no interactive keys. Report current state or run headless auto-build when asked.
      if (state.headlessAutoBuild) {
        let guard = 0;
        while (state.stage !== 'loop' && state.stage !== 'done' && guard < 80) {
          const key: KeyInput =
            state.stage === 'plan' ? { name: 'b', ch: 'b' } : state.stage === 'recs' ? { name: 'a', ch: 'a' } : state.stage === 'iterate' ? { name: 's', ch: 's', ctrl: true } : state.stage === 'iterate-result' ? { name: 'd', ch: 'd', ctrl: true } : { name: 'enter' };
          state = handleKey(state, key, ctx);
          guard += 1;
        }
        draw();
      }
      finish();
    }
  });
}

export function tokenToKey(token: string): KeyInput {
  if (token.includes(':')) {
    const [name, ch] = token.split(':');
    return { name, ch };
  }
  if (token === 'space') return { name: 'space', ch: ' ' };
  if (token.length === 1) return { name: token === ' ' ? 'space' : token, ch: token };
  return { name: token };
}

/** Headless key script for transcripts and tests. Same reducer as the live app. */
export function replay(options: TuiOptions, keys: string[], ctx: TuiContext = {}): { state: TuiState; frames: string[][] } {
  let state = createInitialState(options);
  const frames: string[][] = [render(state)];
  keys.forEach((token) => {
    state = handleKey(state, tokenToKey(token), ctx);
    frames.push(render(state));
  });
  return { state, frames };
}

