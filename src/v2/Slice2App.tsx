import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  FONTS,
  MATERIALS,
  PALETTES,
  SAMPLE_ANSWERS,
  SAMPLE_IDEA,
  TASTE_CARDS,
  cardById,
  clarityBoard,
  contrastRatio,
  defaultPicks,
  scoreRubric,
  type Answers,
  type DesignPicks,
  type QuestionId,
} from './designEngine.ts';
import { deriveScopeFromIdea, inferLocal } from './infer.ts';
import V14SpecificsDetails from '../v14/V14SpecificsDetails.tsx';
import {
  V14_QUESTION_HINTS,
  V14_QUESTION_IDS,
  V14_QUESTIONS,
  V14_SECTION_BY_QUESTION,
  V14_SECTION_ORDER,
  type V14SectionKey,
} from '../v14/v14Questions.ts';
import { DEMO_APP_SHOT } from './demoFixtures.ts';
import { projectIdFor, projectNameFromIdea, readRecentProjects, reopenScreen, saveRecentProject, timeAgo, type RecentProject } from './projects.ts';
import { buildHistoryProject, mergeHistoryProjects, parseHistoryProject, type HistoryProject } from './localHistory.ts';
import { browserDoctorRows, modelModeOf, modelStateWords, plainDoctorRow, type RawDoctorRow } from './settings.ts';
import { supportsVoice } from './localVoice.ts';
import type { AppShot } from './annotate.ts';
import { CATALOG } from '../v3/catalog.ts';
import { readDesktopContext } from './desktop.ts';
import BuildFlow, { type BuildScreen, type CompiledBundle } from './BuildFlow.tsx';
import V14StubRun from '../v14/V14StubRun.tsx';
import Slice4Flow, { type Slice4Screen } from './Slice4Flow.tsx';
import { compileFlow, compileInputFromLegacy, parseDump, mergeDumpIntoAnswers, buildSignalReadback, buildDirections, proAxesFor } from '../compiler/index.ts';
import type { DumpFill, DumpCapture, DumpAnswerId, ReadbackLine, SignalReadback } from '../compiler/index.ts';
import { VoiceField } from './Voice.tsx';
import { lockedPaletteChoice, revertSpecificsConflict, transformSpecifics, type DesignOption, type ReferenceRecord, type ReferenceSelection } from '../designLibrary/index.ts';
import type { AppliedPalette } from './PaletteStudioPanel.tsx';
import { copyText, downloadText } from '../engine/download.ts';
import { buildSpecText, streamDelta } from '../v14/v14Plan.ts';
import V14Iteration from '../v14/V14Iteration.tsx';
import '../v14/r4-plan.css';
import type { CompileInput, DesignLibrarySelection } from '../compiler/types.ts';
import DesignLibraryPanel from './DesignLibraryPanel.tsx';
import DirectionStudioPanel from './DirectionStudioPanel.tsx';
import ProAxesPanel from './ProAxesPanel.tsx';
import { V2_STORAGE_KEY } from './storage.ts';
import { CATEGORY_LABELS, type Category } from './library.ts';
import '../v14/r4-home.css';
import { ReadbackV14Panel } from '../v14/v14Readback.tsx';
import '../v14/r4-clarity.css';
import { ClarityBoardV14 } from '../v14/v14Clarity.tsx';

type NameStatus = 'explicit' | 'suggested-accepted' | 'working-title' | 'skipped';
const DUMP_IDS: DumpAnswerId[] = ['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'specifics'];

type Screen =
  | 'home' | 'settings'
  | 'idea' | 'question' | 'readback' | 'clarity' | 'look' | 'library' | 'font' | 'colour' | 'material' | 'taste'
  | 'plan' | 'build' | 'progress' | 'stopped' | 'checkpoint' | 'sendback' | 'undo' | 'history' | 'export' | 'finished'
  | 'design' | 'ending' | 'nextmoves' | 'dump' | 'parts' | 'delta' | 'sent' | 'editcheckpoint' | 'editundo' | 'edithistory' | 'iteration' | 'stub-run';
const SCREENS: Screen[] = ['home', 'settings', 'idea', 'question', 'readback', 'clarity', 'look', 'library', 'font', 'colour', 'material', 'taste', 'plan', 'build', 'progress', 'stopped', 'checkpoint', 'sendback', 'undo', 'history', 'export', 'finished', 'design', 'ending', 'nextmoves', 'dump', 'parts', 'delta', 'sent', 'editcheckpoint', 'editundo', 'edithistory', 'iteration', 'stub-run'];
const BUILD_SCREENS: Screen[] = ['build', 'progress', 'stopped', 'checkpoint', 'sendback', 'undo', 'history', 'export', 'finished', 'design'];
const SLICE4_SCREENS: Screen[] = ['ending', 'nextmoves', 'dump', 'parts', 'delta', 'sent', 'editcheckpoint', 'editundo', 'edithistory'];

/** Design picks are one screen now. Old links still land on it. */
const ALIASES: Partial<Record<Screen, Screen>> = { font: 'look', colour: 'look', material: 'look', taste: 'look' };
function normalizeScreen(screen: Screen): Screen {
  return ALIASES[screen] ?? screen;
}

const STEP_GROUPS: Array<{ label: string; screens: Screen[]; go: Screen }> = [
  { label: 'Idea', screens: ['idea'], go: 'idea' },
  { label: 'Questions', screens: ['question'], go: 'question' },
  { label: 'Review', screens: ['readback'], go: 'readback' },
  { label: 'Design', screens: ['look', 'library'], go: 'look' },
  { label: 'Plan', screens: ['plan'], go: 'plan' },
  { label: 'Build', screens: ['build', 'progress', 'stopped', 'checkpoint', 'sendback', 'undo', 'history', 'export', 'finished', 'design', 'ending', 'nextmoves', 'dump', 'parts', 'delta', 'sent', 'editcheckpoint', 'editundo', 'edithistory', 'iteration', 'stub-run'], go: 'build' },
];

const BACK_MAP: Partial<Record<Screen, Screen>> = {
  question: 'idea', readback: 'question', clarity: 'readback', look: 'readback', library: 'look', plan: 'look', build: 'plan', 'stub-run': 'build',
  progress: 'build', stopped: 'build', checkpoint: 'build', sendback: 'checkpoint', undo: 'checkpoint',
  history: 'checkpoint', export: 'history', finished: 'checkpoint', design: 'plan', iteration: 'plan',
  ending: 'finished', nextmoves: 'ending', dump: 'ending', parts: 'dump', delta: 'parts', sent: 'delta',
  editcheckpoint: 'ending', editundo: 'editcheckpoint', edithistory: 'ending',
};

const EXAMPLE_IDEAS = [
  'a bookings app for a barber shop',
  'a private galaxy music library',
  'a weekly meal planner for two',
];


function trimSentence(text: string, fallback: string): string {
  const clean = text.trim().replace(/[.!?]+$/, '');
  return clean || fallback;
}

function SwirlMark() {
  return (
    <svg className="v2-mark" viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
      <circle cx="16" cy="16" r="3" fill="#A855F7" />
      <path d="M16 16c-3-3-3-8 1-10 3 3 2 8-1 10zM16 16c4-1 8 2 7 7-4 1-8-3-7-7zM16 16c-1 4-5 6-9 4 0-4 4-7 9-4z" fill="none" stroke="#F2F0EA" strokeWidth="1.4" />
    </svg>
  );
}

function initialIdeaFromLaunch(): string {
  try {
    const stored = window.localStorage.getItem(V2_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as { raw?: string };
      if (parsed.raw && parsed.raw.trim()) return parsed.raw;
    }
  } catch {
    // Storage blocked: fall through.
  }
  return readDesktopContext()?.idea ?? '';
}

const ACTION_STEMS = ['add', 'book', 'browse', 'buy', 'calculat', 'catalog', 'catalogu', 'check', 'choose', 'collect', 'compare', 'convert', 'creat', 'edit', 'export', 'filter', 'find', 'follow', 'generat', 'import', 'invit', 'keep', 'list', 'listen', 'log', 'mak', 'manag', 'messag', 'open', 'order', 'organiz', 'pay', 'pick', 'plan', 'play', 'post', 'print', 'read', 'record', 'rent', 'repl', 'reserv', 'run', 'sav', 'scan', 'schedul', 'search', 'send', 'shar', 'shop', 'show', 'sort', 'start', 'stor', 'submit', 'sync', 'track', 'typ', 'upload', 'watch', 'writ'];
const PEOPLE_WORD = /\b(and|people|who|clients?|users?|team|customers?|students?|staff|members?|players?|friends?|family|patients?|children|kids|parents?|teachers?|owners?|sellers?|buyers?|guests?|fans?|drivers?|riders?|therapists?|doctors?|nurses?|workers?|volunteers?|couples?|partners?)\b/i;

/** Plain default answers read from the idea, so a beginner can press Next on every question. Blank beats wrong. */
function defaultsForIdea(idea: string): Answers {
  const inferred = idea.trim() ? inferLocal(idea) : null;
  const text = idea.trim().toLowerCase();
  // A catalogue action counts only when the idea itself uses that word ("library" is not "lending").
  const labelActions = inferred
    ? inferred.functions
        .filter((id) => id !== 'capture')
        .map((id) => CATALOG.find((item) => item.id === id)?.label ?? '')
        .filter((label) => {
          const word = label.split(' ')[0].toLowerCase().replace(/ing$/, '').replace(/s$/, '');
          return word.length > 2 && text.includes(word);
        })
    : [];
  // Action phrases come from an explicit action list in the idea ("...that catalogues my files, shows ...").
  const scope = idea.trim() ? deriveScopeFromIdea(idea) : '';
  const candidates = inferred?.ownAdds && inferred.ownAdds.length > 0 ? inferred.ownAdds : scope ? [scope] : [];
  const own = candidates.filter((line) => {
    const first = line.split(/\s+/)[0].toLowerCase();
    return ACTION_STEMS.some((stem) => first.startsWith(stem)) && line.split(/\s+/).length >= 2;
  });
  const features = [...labelActions, ...own].join(', ');
  const rawWho = inferred?.brief.users ?? '';
  const who = rawWho && PEOPLE_WORD.test(rawWho) && !/^people who need /i.test(rawWho) ? rawWho : '';
  const rawGoal = inferred?.brief.goal ?? '';
  const tail = rawGoal.includes(':') ? rawGoal.split(':').slice(1).join(':').trim() : '';
  const success = tail && !/^(a|an|the|my|our|this|that|people who need)\b/i.test(tail) ? rawGoal : '';
  return {
    idea: idea.trim(),
    who,
    features,
    look: '',
    success,
    not: inferred?.nonGoals.join(' ') ?? '',
    skill: 'Beginner',
    time: 'one weekend',
    name: '',
    specifics: '',
  };
}

/** Assumptions read from this idea and these answers. No stored sample text. */
export function assumptionsFor(idea: string, answers: Answers): Array<{ id: string; label: string; value: string }> {
  const text = `${idea} ${answers.look} ${answers.specifics}`.toLowerCase();
  const platform = /phone|mobile|ios|android|iphone/.test(text)
    ? 'Phone first, then desktop.'
    : /windows|desktop|mac|pc|laptop/.test(text)
      ? 'Desktop window first.'
      : 'Works in a browser on desktop and phone.';
  // Only a real privacy or local-files cue counts. "A small local shop" is about place, not local files.
  const data = /\b(local files?|local audio|local music|local data|offline|own files|my files|private|on my (?:device|computer|machine)|no server|no cloud)\b/.test(text)
    ? 'Files stay on your device. Nothing is sent to a server.'
    : 'Data is saved on this device to start.';
  const firsts = answers.features.split(/[,\n;]+/).map((part) => part.trim()).filter(Boolean).slice(0, 2).join(' and ');
  const scope = `${answers.time || 'First version'}: ${firsts || 'the main action'}.`;
  return [
    { id: 'platform', label: 'Platform', value: platform },
    { id: 'data', label: 'Data', value: data },
    { id: 'scope', label: 'Scope', value: scope },
  ];
}

function PalettePreview({ picks }: { picks: DesignPicks }) {
  const palette = PALETTES.find((item) => item.id === picks.paletteId) ?? PALETTES[0];
  const font = FONTS.find((item) => item.id === picks.fontId) ?? FONTS[0];
  const card = cardById(picks.cardId);
  const material = MATERIALS.find((item) => item.id === picks.materialId) ?? MATERIALS[0];
  const style = {
    background: palette.ground,
    color: palette.ink,
    borderColor: palette.line,
    borderRadius: picks.compositionId === 'center' ? 12 : 8,
  } as CSSProperties;
  return (
    <aside className="s0-preview" aria-label="Preview of the chosen look" style={style}>
      <span className="s0-preview__label" style={{ fontFamily: font.labelFamily, color: palette.soft }}>Preview</span>
      <div className="s0-preview__body" style={{ background: palette.surface, borderColor: palette.line }}>
        <span className="s0-preview__eyebrow" style={{ fontFamily: font.labelFamily, color: palette.soft }}>{card.name} · {CATEGORY_LABELS[card.category as Category]}</span>
        <strong style={{ fontFamily: font.displayFamily }}>{font.specimen}</strong>
        <p style={{ color: palette.soft }}>{palette.name}. {material.name}.</p>
        <span className="s0-preview__btn" style={{ background: palette.accent, color: contrastRatio(palette.ink, palette.accent) > 4.5 ? palette.ink : palette.ground }}>Primary action</span>
      </div>
    </aside>
  );
}

/** One plain readback sentence for the prompt. Labels avoid "It should Import..." and "feel like Dark..." clashes. */
export function readbackSentence(parts: { build: string; who: string; features: string; look: string; done: string }): string {
  return `You want to build ${parts.build} for ${parts.who}. Must do: ${parts.features}. Look and feel: ${parts.look}. Done when: ${parts.done}.`;
}

/** True when the ask is a change to an app that already exists. */
export function deltaAskOf(idea: string, specifics = ''): boolean {
  return /\b(delta|existing|add to|extend|update the|change the existing|in the existing)\b/i.test(`${idea} ${specifics}`);
}

/** Plan line and next steps for the build prompt. Delta asks keep the existing app and data. */
export function planWording(
  parts: { build: string; features: string; done: string },
  notLine: string,
  isDelta: boolean,
): { plan: string; steps: string[] } {
  const never = trimSentence(notLine, 'no filler');
  const plan = isDelta
    ? `Add this change to the existing app: ${parts.build}. Core actions: ${parts.features}. Done means ${parts.done}. Never: ${never}.`
    : `Build the first working screen for ${parts.build}. Core actions: ${parts.features}. Done means ${parts.done}. Never: ${never}.`;
  const steps = isDelta
    ? [
        'Open the existing app and check the changed screen on desktop and phone widths.',
        'Keep the existing content and data. Change only what this ask names.',
        'Run the main action end to end and fix what fails.',
      ]
    : [
        'Open the first screen in index.html and check it on desktop and phone widths.',
        'Use your real content from the answers. Add no placeholder text.',
        'Run the primary action end to end and fix what fails.',
      ];
  return { plan, steps };
}

export default function Slice2App() {
  const context = useMemo(() => readDesktopContext(), []);
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const directScreen = params.get('screen');
  const demo = params.get('demo') === '1' || Boolean(directScreen);
  const urlIdea = params.get('idea') ?? '';
  // Home opens first. Only a launch that carries an idea (link or desktop context) goes straight to the idea field.
  // A saved browser draft still fills the idea field when a new idea starts.
  const launchIdea = readDesktopContext()?.idea ?? '';
  const startScreen: Screen = directScreen
    ? normalizeScreen(SCREENS.includes(directScreen as Screen) ? (directScreen as Screen) : 'idea')
    : (urlIdea || launchIdea ? 'idea' : 'home');
  const [idea, setIdea] = useState(() => (demo ? urlIdea || SAMPLE_IDEA : initialIdeaFromLaunch()));
  const [ideaError, setIdeaError] = useState('');
  const [screen, setScreen] = useState<Screen>(startScreen);
  const [pro, setPro] = useState(() => params.get('pro') === '1');
  const [answers, setAnswers] = useState<Answers>(() => {
    const baseIdea = demo ? urlIdea || SAMPLE_IDEA : initialIdeaFromLaunch();
    return demo ? { ...SAMPLE_ANSWERS, idea: baseIdea } : defaultsForIdea(baseIdea);
  });
  const [qIndex, setQIndex] = useState(startScreen === 'question' ? 2 : 0);
  const [v14Sections, setV14Sections] = useState<Record<V14SectionKey, string>>({ build: '', who: '', features: '', look: '', success: '', not: '' });
  const [v14OtherSpecifics, setV14OtherSpecifics] = useState(() => (demo ? SAMPLE_ANSWERS.specifics : ''));
  const [nameStatus, setNameStatus] = useState<NameStatus>('working-title');
  const [clarity, setClarity] = useState(() => clarityBoard(demo ? { ...SAMPLE_ANSWERS, idea: urlIdea || SAMPLE_IDEA } : defaultsForIdea(urlIdea || initialIdeaFromLaunch())));
  const [picks, setPicks] = useState<DesignPicks>(() => defaultPicks(urlIdea || (demo ? SAMPLE_IDEA : initialIdeaFromLaunch() || SAMPLE_IDEA)));
  const picksTouched = useRef(false);
  const [undoPick, setUndoPick] = useState<DesignPicks | null>(null);
  const ideaRef = useRef<HTMLTextAreaElement | null>(null);
  const [savedPath, setSavedPath] = useState('');
  const [saveNote, setSaveNote] = useState('');
  const [planStreamEdit, setPlanStreamEdit] = useState('');
  const [planSpecNote, setPlanSpecNote] = useState('');
  const [planCopyNote, setPlanCopyNote] = useState('');
  const [projects, setProjects] = useState<RecentProject[]>(() => readRecentProjects());
  const [diskHistory, setDiskHistory] = useState<HistoryProject[]>([]);
  const [historyNote, setHistoryNote] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyFileRef = useRef<HTMLInputElement | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [settingsReturn, setSettingsReturn] = useState<Screen>('home');
  const [doctorRaw, setDoctorRaw] = useState<RawDoctorRow[] | null>(null);
  const [doctorPlace, setDoctorPlace] = useState<'desktop' | 'browser'>('browser');
  const [doctorTick, setDoctorTick] = useState(0);
  const [pendingDump, setPendingDump] = useState<string | null>(null);
  const [dumpFills, setDumpFills] = useState<DumpFill[]>([]);
  const [dumpCaptures, setDumpCaptures] = useState<DumpCapture[]>([]);
  const [styleOverride, setStyleOverride] = useState<string | null>(null);
  const [directionWeights] = useState<Record<string, number>>({});
  const [librarySelections, setLibrarySelections] = useState<DesignLibrarySelection[]>([]);
  const [directionLibrarySelections, setDirectionLibrarySelections] = useState<DesignLibrarySelection[]>([]);
  const [directionCustomComposition, setDirectionCustomComposition] = useState<CompileInput['customComposition']>(undefined);
  const [proAxisSelections, setProAxisSelections] = useState<DesignLibrarySelection[]>([]);
  const [referenceSelections, setReferenceSelections] = useState<ReferenceSelection[]>([]);
  const [customReferences, setCustomReferences] = useState<ReferenceRecord[]>([]);
  const [studioPalette, setStudioPalette] = useState<AppliedPalette | null>(null);
  const [paletteMode, setPaletteMode] = useState<'none' | 'custom-hex' | 'describe' | 'extract'>('none');
  const [paletteText, setPaletteText] = useState('');
  const [palettePixels, setPalettePixels] = useState<number[] | null>(null);
  const [paletteImageName, setPaletteImageName] = useState('');
  const [appShot, setAppShot] = useState<AppShot | null>(null);
  const [appShotLoading, setAppShotLoading] = useState(false);

  const activeIdea = (idea.trim() || (demo ? SAMPLE_IDEA : '') || 'a new app idea').trim();
  const activeFont = FONTS.find((item) => item.id === picks.fontId) ?? FONTS[0];
  const activeMaterial = MATERIALS.find((item) => item.id === picks.materialId) ?? MATERIALS[0];
  const rubric = useMemo(() => scoreRubric(picks), [picks]);
  const lowest = useMemo(() => rubric.items.reduce((low, item) => (item.score < low.score ? item : low), rubric.items[0]), [rubric]);
  const selectedTaste = TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id));
  // The compiler owns assumptions and specifics; never append UI assumptions into the raw specifics dump.
  const effectiveAnswers: Answers = answers;
  // One compiler for plan, design file, build prompt and export. No parallel thin path.
  const [compilerEdits, setCompilerEdits] = useState<Record<string, string>>({});
  const compilerInput = useMemo(
    () => ({
      ...compileInputFromLegacy(activeIdea, effectiveAnswers, picks, { value: answers.name, status: nameStatus }),
      librarySelections: [...librarySelections, ...directionLibrarySelections, ...proAxisSelections],
      referenceSelections,
      customReferences,
      ...(studioPalette ? {
        palettePresetId: studioPalette.presetId,
        paletteColors: studioPalette.colors,
        paletteStudioLabel: studioPalette.label,
        paletteStudioMode: studioPalette.mode,
        paletteHarmony: studioPalette.harmony,
        paletteLimited: studioPalette.limited,
        paletteLockedRoles: studioPalette.lockedRoles,
      } : {}),
      rankingWeights: directionWeights,
      ...(directionCustomComposition ? { customComposition: directionCustomComposition } : {}),
    }),
    [activeIdea, effectiveAnswers, picks, answers.name, nameStatus, librarySelections, directionLibrarySelections, proAxisSelections, referenceSelections, customReferences, studioPalette, directionWeights, directionCustomComposition],
  );
  const paletteInput = useMemo(() => {
    if (paletteMode === 'custom-hex' && paletteText.trim()) return { mode: 'custom-hex' as const, value: paletteText };
    if (paletteMode === 'describe' && paletteText.trim()) return { mode: 'describe' as const, value: paletteText };
    if (paletteMode === 'extract' && palettePixels && palettePixels.length > 0) return { mode: 'extract' as const, value: palettePixels, imageName: paletteImageName || 'supplied image' };
    return undefined;
  }, [paletteMode, paletteText, palettePixels, paletteImageName]);
  const compiled = useMemo(() => compileFlow({ ...compilerInput, edits: compilerEdits, stylePackId: styleOverride ?? undefined, paletteInput, dump: idea.trim() || undefined }), [compilerInput, compilerEdits, styleOverride, paletteInput, idea]);
  const readbackBoard: SignalReadback = useMemo(() => buildSignalReadback(compiled.graph, parseDump(idea)), [compiled, idea]);
  const specificLockedChoices = useMemo(() => {
    const palette = PALETTES.find((item) => item.id === picks.paletteId) ?? PALETTES[0];
    return [lockedPaletteChoice({ id: palette.id, name: palette.name, mood: palette.mood, hexes: [palette.ground, palette.surface, palette.ink, palette.soft, palette.accent, palette.line] })];
  }, [picks.paletteId]);
  const specificsTransform = useMemo(() => transformSpecifics(answers.specifics, { antiVision: answers.not, locked: specificLockedChoices }), [answers.specifics, answers.not, specificLockedChoices]);
  const directionResult = useMemo(() => buildDirections(compiled.graph), [compiled]);
  const proView = useMemo(() => proAxesFor(compiled.graph.design), [compiled]);

  // Gate 6 Home retrieval: list compiled projects from the local history folder only.
  // Electron uses the IPC bridge; the Vite preview server uses /api/history. No account, no cloud.
  useEffect(() => {
    if (screen !== 'home' || demo) return;
    let alive = true;
    setHistoryLoading(true);
    const load = async () => {
      try {
        const bridge = window.vortexDesktop;
        if (bridge?.listHistory) {
          const result = await bridge.listHistory();
          if (!alive) return;
          if (result?.ok) {
            setDiskHistory((prev) => mergeHistoryProjects([prev.filter((item) => item.source === 'file'), result.projects ?? []]));
            setHistoryNote(result.folder ? `Local folder: ${result.folder}` : 'Local history folder.');
          } else {
            setHistoryNote(result?.error ? `Could not read the local history folder: ${result.error}` : 'The local history folder is not available.');
          }
          return;
        }
        const response = await fetch('/api/history', { cache: 'no-store' });
        if (!response.ok) throw new Error('No local history endpoint');
        const data = (await response.json()) as { ok?: boolean; folder?: string; projects?: HistoryProject[]; reason?: string };
        if (!alive) return;
        if (!data?.ok) throw new Error(data?.reason || 'No local history endpoint');
        setDiskHistory((prev) => mergeHistoryProjects([prev.filter((item) => item.source === 'file'), Array.isArray(data.projects) ? data.projects : []]));
        setHistoryNote(`Local folder: ${data.folder || '.vortex/history'}`);
      } catch {
        if (!alive) return;
        setHistoryNote('No local history folder is reachable here. Use Open project file from disk.');
      } finally {
        if (alive) setHistoryLoading(false);
      }
    };
    void load();
    return () => { alive = false; };
  }, [screen, demo]);
  const dumpPreview = useMemo(() => parseDump(idea), [idea]);
  const dumpFullIds = useMemo(() => new Set(dumpFills.map((f) => f.answerId)), [dumpFills]);
  const compiledBundle = useMemo<CompiledBundle>(() => ({
    prompt: compiled.graph.outputs.promptMd,
    architectureMd: compiled.graph.outputs.architectureMd,
    designMd: compiled.graph.outputs.designMd,
    inferenceJson: compiled.graph.outputs.inferenceJson,
    promptHash: compiled.graph.outputs.promptHash,
    architectureHash: compiled.graph.outputs.architectureHash,
  }), [compiled]);
  const designMd = compiled.graph.outputs.designMd; // buildDesignMd is only the default-style renderer section now

  useEffect(() => {
    if (screen !== 'idea') return;
    setAnswers((prev) => ({ ...prev, idea: idea.trim() }));
    setClarity(clarityBoard({ ...answers, idea: idea.trim() }));
  }, [idea, screen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (screen !== 'plan') return;
    let alive = true;
    const save = async () => {
      const bridge = window.vortexDesktop?.saveDesign;
      if (!bridge) {
        setSaveNote('Saved in this browser.');
        return;
      }
      const result = await bridge(designMd);
      if (!alive) return;
      if (result?.ok) {
        setSavedPath(result.path ?? '.vortex/DESIGN.md');
        setSaveNote('Saved to your project folder.');
      } else {
        setSaveNote('Could not save the design file. Your picks are still shown here.');
      }
    };
    void save();
    return () => { alive = false; };
  }, [screen, designMd]);


  // Settings: real doctor rows from the desktop window, or the plain checks this browser can make.
  useEffect(() => {
    if (screen !== 'settings') return;
    let alive = true;
    const rowsNow = () => browserDoctorRows({ voiceReady: supportsVoice(), folder: context?.cwd || '' });
    const apply = (rows: RawDoctorRow[], place: 'desktop' | 'browser') => {
      if (!alive) return;
      setDoctorRaw(rows);
      setDoctorPlace(place);
    };
    const bridge = window.vortexDesktop?.doctor;
    if (bridge) {
      bridge()
        .then((result) => {
          if (result?.ok && Array.isArray(result.rows)) apply(result.rows, 'desktop');
          else apply(rowsNow(), 'browser');
        })
        .catch(() => apply(rowsNow(), 'browser'));
    } else {
      apply(rowsNow(), 'browser');
    }
    return () => { alive = false; };
  }, [screen, doctorTick, context?.cwd]);

  // Point annotate: take a real screenshot of the built app when the desktop window can.
  useEffect(() => {
    if (screen !== 'checkpoint' || demo) return;
    const bridge = window.vortexDesktop?.appShot;
    const dir = context?.cwd || '';
    if (!bridge || !dir) { setAppShot(null); return; }
    let alive = true;
    setAppShotLoading(true);
    bridge(dir)
      .then((result) => { if (alive) setAppShot(result?.ok ? result : null); })
      .catch(() => { if (alive) setAppShot(null); })
      .finally(() => { if (alive) setAppShotLoading(false); });
    return () => { alive = false; };
  }, [screen, demo, context?.cwd]);

  function persistHistoryProject(project: RecentProject) {
    if (demo) return;
    const entry = buildHistoryProject(project, compiled);
    const save = async () => {
      try {
        const bridge = window.vortexDesktop;
        if (bridge?.saveHistory) {
          await bridge.saveHistory(entry);
          return;
        }
        await fetch('/api/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        });
      } catch {
        // Local history is optional: a static browser build still keeps recent projects.
      }
    };
    void save();
  }

  function remember(nextScreen: string, nextIdea = idea, nextAnswers = answers, nextPicks = picks) {
    if (demo) return;
    const value = nextIdea.trim();
    if (!value) return;
    const project = {
      id: projectIdFor(value, context?.cwd || ''),
      name: projectNameFromIdea(value),
      idea: value,
      folder: context?.cwd || '',
      screen: nextScreen,
      answers: nextAnswers,
      picks: nextPicks,
    };
    const saved = saveRecentProject(project);
    setProjects(saved);
    persistHistoryProject(saved[0] ?? { ...project, updatedAt: new Date().toISOString() });
  }

  function goHome() {
    setProjects(readRecentProjects());
    setNowTick(Date.now());
    setScreen('home');
    window.scrollTo(0, 0);
  }

  function openSettings() {
    if (screen !== 'settings') setSettingsReturn(screen);
    setDoctorRaw(null);
    setScreen('settings');
    window.scrollTo(0, 0);
  }

  function toggleLibrarySelect(option: DesignOption) {
    setLibrarySelections((prev) => {
      const existing = prev.find((item) => item.id === option.id);
      if (!existing) return [...prev, { id: option.id, name: option.name, category: option.category, trait: option.distinctTrait, locked: false }];
      if (existing.locked) return prev;
      return prev.filter((item) => item.id !== option.id);
    });
  }

  function toggleLibraryLock(option: DesignOption) {
    setLibrarySelections((prev) => {
      const existing = prev.find((item) => item.id === option.id);
      if (existing) return prev.map((item) => (item.id === option.id ? { ...item, locked: !item.locked } : item));
      return [...prev, { id: option.id, name: option.name, category: option.category, trait: option.distinctTrait, locked: true }];
    });
  }

  function startNewIdea() {
    setIdea('');
    setIdeaError('');
    setAnswers(defaultsForIdea(''));
    setClarity(clarityBoard(defaultsForIdea('')));
    picksTouched.current = false;
    setPicks(defaultPicks(''));
    setNameStatus('working-title');
    setQIndex(0);
    setPendingDump(null);
    setScreen('idea');
    window.scrollTo(0, 0);
  }

  function openProject(project: RecentProject) {
    const baseAnswers = { ...defaultsForIdea(project.idea), ...project.answers, idea: project.idea };
    setIdea(project.idea);
    setIdeaError('');
    setAnswers(baseAnswers);
    setClarity(clarityBoard(baseAnswers));
    setNameStatus(baseAnswers.name?.trim() ? 'explicit' : 'working-title');
    picksTouched.current = true;
    setPicks({ ...defaultPicks(project.idea), ...project.picks });
    setUndoPick(null);
    setQIndex(0);
    setPendingDump(null);
    const saved = saveRecentProject({ ...project, updatedAt: new Date().toISOString() });
    setProjects(saved);
    setNowTick(Date.now());
    setScreen(normalizeScreen(reopenScreen(project.screen) as Screen));
    window.scrollTo(0, 0);
  }

  function openHistoryProject(entry: HistoryProject) {
    const baseAnswers = { ...defaultsForIdea(entry.idea), ...entry.answers, idea: entry.idea };
    const nextPicks = { ...defaultPicks(entry.idea), ...entry.picks };
    setIdea(entry.idea);
    setIdeaError('');
    setAnswers(baseAnswers);
    setClarity(clarityBoard(baseAnswers));
    setNameStatus(baseAnswers.name?.trim() ? 'explicit' : 'working-title');
    picksTouched.current = true;
    setPicks(nextPicks);
    setUndoPick(null);
    setQIndex(0);
    setPendingDump(null);
    setStyleOverride(null);
    const saved = saveRecentProject({
      id: entry.id,
      name: entry.name,
      idea: entry.idea,
      folder: entry.folder || context?.cwd || '',
      screen: entry.screen,
      answers: baseAnswers,
      picks: nextPicks,
    });
    setProjects(saved);
    setNowTick(Date.now());
    setHistoryNote(entry.source === 'file' ? `Opened local file: ${entry.fileName ?? entry.name}` : `Opened from local history: ${entry.name}`);
    setScreen(normalizeScreen(reopenScreen(entry.screen) as Screen));
    window.scrollTo(0, 0);
  }

  async function loadHistoryFile(file: File) {
    try {
      const text = await file.text();
      const parsed = parseHistoryProject(text, 'file', file.name);
      if (!parsed.ok) {
        setHistoryNote(`Could not open ${file.name}: ${parsed.error}`);
        return;
      }
      const entry: HistoryProject = { ...parsed.project, source: 'file', fileName: file.name, updatedAt: new Date().toISOString() };
      setDiskHistory((prev) => mergeHistoryProjects([[entry], prev.filter((item) => item.id !== entry.id)]));
      setHistoryNote(`Added ${file.name} from local disk. Press Open to load it.`);
    } catch {
      setHistoryNote(`Could not read ${file.name}.`);
    }
  }

  function go(next: Screen) {
    const target = normalizeScreen(next);
    if (target === 'question' && qIndex >= V14_QUESTION_IDS.length) setQIndex(0);
    setScreen(target);
    if (!['home', 'settings', 'idea'].includes(target)) remember(target);
    window.scrollTo(0, 0);
  }

  function back() {
    if (screen === 'settings') {
      setScreen(settingsReturn ?? 'home');
      window.scrollTo(0, 0);
      return;
    }
    const target = BACK_MAP[screen] ?? 'idea';
    if (screen === 'question') {
      if (qIndex > 0) { setQIndex((index) => index - 1); return; }
      go('idea');
      return;
    }
    go(target);
  }



  function startFromIdea(text?: string) {
    const value = (text ?? idea).trim();
    if (!value) {
      setIdeaError('Type one line first.');
      ideaRef.current?.focus();
      return;
    }
    setIdeaError('');
    setIdea(value);
    // Fresh recommendations follow this ask, not the sample idea or a past look.
    picksTouched.current = false;
    setPicks(defaultPicks(value));
    const parsed = parseDump(value);
    const seed: Answers = demo ? { ...SAMPLE_ANSWERS, idea: value } : defaultsForIdea(value);
    const merged = mergeDumpIntoAnswers(seed, parsed);
    const nextAnswers = { ...seed, ...merged.answers } as Answers;
    setAnswers(nextAnswers);
    setDumpFills(merged.applied);
    setDumpCaptures([...parsed.links, ...parsed.imageNotes]);
    setStyleOverride(null);
    setPaletteMode('none');
    setPaletteText('');
    setPalettePixels(null);
    setClarity(clarityBoard(nextAnswers));
    setNameStatus('working-title');
    setV14Sections({ build: '', who: '', features: '', look: '', success: '', not: '' });
    setV14OtherSpecifics(nextAnswers.specifics);
    const firstOpen = DUMP_IDS.findIndex((id) => !merged.applied.some((f) => f.answerId === id));
    const startQuestion = firstOpen < 0 || firstOpen >= 8 ? 8 : firstOpen;
    setQIndex(startQuestion);
    remember('question', value, nextAnswers, picks);
    go('question');
  }

  function dumpIdAtQuestion(index: number): DumpAnswerId | null {
    const id = V14_QUESTION_IDS[index];
    if (!id) return null;
    return id as DumpAnswerId;
  }

  function mergeV14Specifics(sections: Record<V14SectionKey, string>, other: string) {
    const combined = [
      ...V14_SECTION_ORDER.map((key) => sections[key].trim()).filter(Boolean),
      other.trim(),
    ].filter(Boolean).join('\n');
    setAnswers((prev) => ({ ...prev, specifics: combined }));
  }

  function updateV14Sections(next: Record<V14SectionKey, string>) {
    setV14Sections(next);
    mergeV14Specifics(next, v14OtherSpecifics);
  }

  function updateV14OtherSpecifics(next: string) {
    setV14OtherSpecifics(next);
    mergeV14Specifics(v14Sections, next);
  }

  function finishQuestion() {
    let next = qIndex + 1;
    while (next < V14_QUESTION_IDS.length) {
      const dumpId = dumpIdAtQuestion(next);
      if (dumpId && dumpFullIds.has(dumpId)) next += 1;
      else break;
    }
    if (next < V14_QUESTION_IDS.length) {
      setQIndex(next);
      return;
    }
    setClarity(clarityBoard(answers));
    go('readback');
  }

  function notSure() {
    setAnswer(currentId, '');
    if (qIndex < V14_QUESTION_IDS.length - 1) setQIndex((index) => index + 1);
    else finishQuestion();
  }

  function setAnswer(id: QuestionId, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }


  const readbackParts = {
    build: trimSentence(activeIdea, 'something useful'),
    who: trimSentence(effectiveAnswers.who, 'you first'),
    features: trimSentence(effectiveAnswers.features, 'do the main job well'),
    look: trimSentence(effectiveAnswers.look, 'something calm and clear'),
    done: trimSentence(effectiveAnswers.success, 'the main task works end to end'),
  };
  const doneLine = readbackParts.done.replace(/^done when\s+/i, '');
  const featuresLine = readbackParts.features;
  const readbackText = readbackSentence(readbackParts);
  // A delta on an existing app gets delta words. A new app gets first-screen words. No sample content is claimed.
  const deltaAsk = deltaAskOf(activeIdea, effectiveAnswers.specifics);
  const { plan: buildPlanText, steps: buildNextSteps } = planWording(readbackParts, effectiveAnswers.not, deltaAsk);
  const folder = context?.cwd || (demo ? 'C:\\Users\\jatin\\Projects\\galaxy-music' : '');
  const planPromptSource = compiled.graph.outputs.promptMd;
  const planPromptEdited = planStreamEdit || planPromptSource;
  const planDelta = streamDelta(planPromptSource, planPromptEdited);
  const planSpecText = buildSpecText({
    title: activeIdea,
    idea: activeIdea,
    prompt: planPromptEdited,
    designMd,
    architectureMd: compiled.graph.outputs.architectureMd,
  });

  const plainRows = (doctorRaw ?? []).map((row) => plainDoctorRow(row));
  const modelMode = modelModeOf(doctorRaw ?? []);
  // Demo screenshot for point annotate. ?map=0 hides the element map to show the plain position-note path.
  const annotateShot: AppShot | null = demo
    ? (params.get('map') === '0' ? { ...DEMO_APP_SHOT, mapped: false, elements: [] } : DEMO_APP_SHOT)
    : appShot;

  const currentQuestion = V14_QUESTIONS[qIndex];
  const currentId = V14_QUESTION_IDS[qIndex] as QuestionId;
  const currentV14Section = V14_SECTION_BY_QUESTION[V14_QUESTION_IDS[qIndex]];
  const currentDumpId = currentId === 'name' ? null : (currentId as DumpAnswerId);
  const currentDumpFill = currentDumpId ? dumpFills.find((fill) => fill.answerId === currentDumpId) : undefined;
  const isTextQuestion = qIndex !== 6 && qIndex !== 7;
  const groupIndex = STEP_GROUPS.findIndex((group) => group.screens.includes(screen));
  const isNonSoftware = Boolean(compiled.graph.architecture.redirect?.length);

  return (
    <div className="v2-app s2 s0" data-screen={screen}>
      <header className="s0-head">
        <div className="v2-brand">
          <SwirlMark />
          <h1 className="v2-wordmark">VORTEX</h1>
        </div>
        <div className="s0-head__right">
          {screen !== 'idea' && screen !== 'home' && (
            <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={back}>Back</button>
          )}
          {screen !== 'home' && (
            <button type="button" id="s6-home-link" className="s0-btn s0-btn--text s0-btn--sm" onClick={goHome}>Home</button>
          )}
          {screen !== 'settings' && (
            <button type="button" id="s6-settings-link" className="s0-btn s0-btn--text s0-btn--sm" onClick={openSettings}>Settings</button>
          )}
          <button
            type="button"
            id="s0-pro-toggle"
            className={`s0-pro-toggle${pro ? ' is-on' : ''}`}
            aria-pressed={pro}
            onClick={() => setPro((value) => !value)}
          >
            Pro {pro ? 'on' : 'off'}
          </button>
        </div>
      </header>

      {screen === 'home' && (
        <main className="s0-home v14-home" data-testid="v14-home" data-v14-screen="home">
          <div className="v14-home__hero">
            <span className="v14-home__mark" aria-hidden="true">V</span>
            <p className="v14-home__eyebrow">Home · Vortex 14</p>
            <h1 className="s0-h1">{projects.length > 0 ? 'Welcome back' : 'What do you want to build?'}</h1>
            <p className="s0-lede">{projects.length > 0 ? 'Open a project you started, or start a new build.' : 'One line is enough. Start a new build, and it shows up here next time.'}</p>
            <div className="s0-actions">
              <button type="button" id="s6-new-idea" className="s0-btn s0-btn--primary v14-home__start" data-testid="v14-home-start" aria-label="Start a new build" onClick={startNewIdea}>Start a new build</button>
            </div>
          </div>
          <div data-testid="v14-home-recent" className="v14-home__recent">
          {projects.length > 0 ? (
            <>
              <h2 className="s0-sub s0-home__sub">Recent projects</h2>
              <ul className="s0-projects" data-testid="recent-projects">
                {projects.map((project) => (
                  <li key={project.id}>
                    <button type="button" className="s0-project" data-project={project.id} onClick={() => openProject(project)}>
                      <span className="s0-project__text">
                        <strong>{project.name}</strong>
                        <span className="s0-meta">Last touched {timeAgo(project.updatedAt, nowTick)}</span>
                      </span>
                      <span className="s0-project__idea">{project.idea}</span>
                      <span className="s0-project__open">Open</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="s0-note s0-home__empty">No projects yet. Start a new build and it will show up here.</p>
          )}
          </div>
          <section className="s0-local" data-testid="disk-history">
            <div className="s0-home__row">
              <h2 className="s0-sub s0-home__sub">Past compiled projects</h2>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => historyFileRef.current?.click()}>Open project file from disk</button>
            </div>
            <p className="s0-note s0-local__hint">Read from this computer’s local history folder (.vortex/history). Local only. No account, no cloud.</p>
            {historyNote && <p className="s0-note s0-local__note" data-testid="history-note">{historyNote}</p>}
            <input
              ref={historyFileRef}
              id="s0-history-file"
              className="s0-history-file"
              type="file"
              accept=".json,application/json"
              aria-label="Open a compiled project file from disk"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void loadHistoryFile(file);
                event.target.value = '';
              }}
            />
            {historyLoading ? (
              <p className="s0-note s0-local__note">Checking the local history folder…</p>
            ) : diskHistory.length > 0 ? (
              <ul className="s0-projects s0-history-list" data-testid="history-projects">
                {diskHistory.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" className="s0-project s0-project--history" data-history-id={entry.id} onClick={() => openHistoryProject(entry)}>
                      <span className="s0-project__text">
                        <strong>{entry.name}</strong>
                        <span className="s0-meta">Last compiled {timeAgo(entry.updatedAt, nowTick)}</span>
                      </span>
                      <span className="s0-project__idea">{entry.idea}</span>
                      <span className="s0-project__open">Open</span>
                    </button>
                    <p className="s0-note s0-history-meta">
                      Compiled: {entry.compiled.gatesPassed}/{entry.compiled.gatesTotal} gates · style {entry.compiled.stylePackId} · domain {entry.compiled.domainPackIds[0] ?? 'generic-web-app'} · {entry.source === 'file' ? `local file ${entry.fileName ?? entry.name}` : 'local history folder'} · {entry.compiled.laneLabel}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="s0-note s0-local__empty">No compiled projects saved on this computer yet. Compile a project and it will appear here. You can also open a project file from disk.</p>
            )}
          </section>
        </main>
      )}

      {screen === 'settings' && (
        <main className="s0-home">
          <h1 className="s0-h1">Settings</h1>
          <p className="s0-lede">Plain checks for this computer. Nothing here shows a key or a password.</p>
          <section className="s0-settings__card">
            <h2 className="s0-h2">This computer</h2>
            <p className="s0-note">{doctorPlace === 'desktop' ? 'Checked by Vortex in the desktop window.' : 'Checked in this browser preview. Some checks run only in the desktop window.'}</p>
            {doctorRaw === null ? (
              <p className="s0-note">Checking…</p>
            ) : (
              <ul className="s0-checks" data-testid="settings-checks">
                {plainRows.map((row) => (
                  <li key={row.name} data-status={row.status}>
                    <div className="s0-check__head">
                      <span className={`s0-check__status${row.ok ? ' is-ok' : ''}`}>{row.status}</span>
                      <strong>{row.name}</strong>
                    </div>
                    <p>{row.detail}</p>
                    {row.fix && <p className="s0-note"><strong>Fix:</strong> {row.fix}</p>}
                  </li>
                ))}
              </ul>
            )}
            <div className="s0-actions">
              <button type="button" id="s6-settings-refresh" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => { setDoctorRaw(null); setDoctorTick((tick) => tick + 1); }}>Check again</button>
            </div>
          </section>
          <section className="s0-settings__card">
            <h2 className="s0-h2">Saved on this device</h2>
            <dl className="s0-readback">
              <div><dt>{modelStateWords(modelMode, false).title}</dt><dd data-testid="settings-model">{modelStateWords(modelMode, false).body}</dd></div>
              <div><dt>Your words and picks</dt><dd>Saved on this device only. Nothing is sent to a server.</dd></div>
              <div><dt>Voice</dt><dd>{supportsVoice() ? 'A local voice bridge is present here. Audio stays on this computer; the model is checked when you press Speak locally. You can also type or paste your words.' : 'Local speech-to-text is not set up here. Typing and paste always work.'}</dd></div>
              <div><dt>Secrets</dt><dd>No key or password is ever shown. Settings only says whether a key is set.</dd></div>
            </dl>
          </section>
          <div className="s0-actions">
            <button type="button" id="s6-settings-back" className="s0-btn s0-btn--primary" onClick={goHome}>Back to home</button>
          </div>
        </main>
      )}

      {screen === 'idea' && (
        <main className="s0-idea">
          <h1 className="s0-h1">What do you want to build?</h1>
          <p className="s0-lede">One line is enough. Write it like you would tell a friend.</p>
          <label className="v2-sr" htmlFor="v2-idea">Your idea</label>
          <VoiceField
            id="v2-idea"
            className="s0-idea-input"
            wrapperClassName="s0-voice-field--idea"
            fieldRef={ideaRef}
            value={idea}
            rows={3}
            placeholder="a private galaxy music library"
            onChange={(next) => { setIdea(next); setIdeaError(''); }}
            onEnter={() => startFromIdea()}
          />
          {ideaError && <p className="s0-error" role="alert">{ideaError}</p>}
          {idea.trim().length > 8 && (
            <div className="s2-dump-preview" data-testid="dump-preview">
              <p className="s0-meta">Dump-first: answers already found in your paste ({dumpPreview.fills.length} of 9)</p>
              {dumpPreview.fills.length === 0 ? (
                <p className="s0-note">No question filled yet. Paste more detail, links or screenshot notes; the nine questions stay short.</p>
              ) : (
                <ul className="s2-dump-fills">
                  {dumpPreview.fills.map((f) => (
                    <li key={f.answerId}><strong>{f.answerId}</strong>: {f.value} <em className="s0-tag">evidence: “{f.quote}”</em></li>
                  ))}
                </ul>
              )}
              {dumpPreview.links.length + dumpPreview.imageNotes.length > 0 && (
                <p className="s0-note">Captured as notes only, not fetched or decoded: {[...dumpPreview.links.map((l) => l.url), ...dumpPreview.imageNotes.map((i) => i.url)].join(', ')}</p>
              )}
            </div>
          )}
          <div className="s0-idea-actions">
            <button type="button" id="s2-start" className="s0-btn s0-btn--primary" onClick={() => startFromIdea()}>Start</button>
          </div>
          <div className="s0-examples">
            <span className="s0-meta">Try</span>
            {EXAMPLE_IDEAS.map((example) => (
              <button key={example} type="button" className="s0-example" onClick={() => { setIdea(example); setIdeaError(''); ideaRef.current?.focus(); }}>
                {example}
              </button>
            ))}
          </div>
        </main>
      )}

      {screen !== 'idea' && screen !== 'home' && screen !== 'settings' && (
        <div className="s0-shell">
          <nav className="s0-rail" aria-label="Vortex steps">
            {STEP_GROUPS.map((group, index) => (
              <button
                key={group.label}
                type="button"
                className={groupIndex === index ? 'is-on' : ''}
                aria-current={groupIndex === index ? 'step' : undefined}
                onClick={() => go(group.go)}
              >
                <span>{index + 1}</span>{group.label}
              </button>
            ))}
          </nav>
          <main className="s0-main">
            {screen === 'question' && (
              <section className="s0-card s0-question" data-testid="v14-question" data-question-id={V14_QUESTION_IDS[qIndex]} data-question-index={qIndex}>
                <div className="s0-qtop">
                  <span className="s0-meta" data-testid="v14-question-count">Question {qIndex + 1} of {V14_QUESTION_IDS.length}</span>
                  <div className="s0-bar" aria-hidden="true"><span style={{ width: `${((qIndex + 1) / V14_QUESTION_IDS.length) * 100}%` }} /></div>
                </div>
                <h2 className="s0-h2" data-testid="v14-question-title">{currentQuestion}</h2>
                <p className="s0-hint">{V14_QUESTION_HINTS[qIndex]}</p>
                {currentDumpFill && (
                  <div className="s2-dump-evidence" data-testid="dump-evidence">
                    <span className="s0-tag">From your paste</span>
                    <p className="s0-note">Evidence quote: “{currentDumpFill.quote}”</p>
                    <p className="s0-note">Rule: {currentDumpFill.rule}. Edit it if wrong.</p>
                  </div>
                )}
                {dumpFills.length > 0 && (
                  <p className="s0-meta" data-testid="dump-filled-summary">Filled by dump, not asked again: {dumpFills.map((f) => f.answerId).join(', ')}</p>
                )}
                {qIndex === 6 ? (
                  <div className="s0-choice-row" role="group" aria-label={currentQuestion}>
                    {['Beginner', 'Builder', 'Pro'].map((value) => (
                      <button key={value} type="button" className={`s0-choice${answers.skill === value ? ' is-on' : ''}`} aria-pressed={answers.skill === value} onClick={() => setAnswer('skill', value)}>{value}</button>
                    ))}
                  </div>
                ) : qIndex === 7 ? (
                  <div className="s0-choice-row" role="group" aria-label={currentQuestion}>
                    {['one day', 'one weekend', 'one week', 'no rush'].map((value) => (
                      <button key={value} type="button" className={`s0-choice${answers.time === value ? ' is-on' : ''}`} aria-pressed={answers.time === value} onClick={() => setAnswer('time', value)}>{value}</button>
                    ))}
                  </div>
                ) : qIndex === 8 ? (
                  <div className="v14-question__specifics" data-testid="v14-question-specifics">
                    <p className="v14-question__specifics-note">Open only the sections you need. Each section is collapsed by default.</p>
                    <V14SpecificsDetails
                      sections={V14_SECTION_ORDER}
                      value={v14Sections}
                      onChange={(next) => updateV14Sections({ ...v14Sections, ...next })}
                      idPrefix="v14-answer"
                    />
                    <label className="v14-specifics__label" htmlFor="v14-answer-other">Other specifics</label>
                    <textarea
                      id="v14-answer-other"
                      className="v14-specifics__input"
                      rows={2}
                      value={v14OtherSpecifics}
                      aria-label="Other specifics"
                      placeholder="Add must-haves, bans, links, files, edge cases or anything else specific."
                      onChange={(event) => updateV14OtherSpecifics(event.target.value)}
                    />
                  </div>
                ) : qIndex === 0 ? (
                  <VoiceField
                    id="s2-answer"
                    className="s0-answer"
                    wrapperClassName="s0-voice-field--answer"
                    value={answers.idea}
                    rows={3}
                    ariaLabel={currentQuestion}
                    onChange={(next) => setAnswer('idea', next)}
                    onEnter={finishQuestion}
                  />
                ) : (
                  <textarea
                    id="s2-answer"
                    className="s0-answer"
                    rows={3}
                    value={answers[currentId]}
                    onChange={(event) => setAnswer(currentId, event.target.value)}
                    aria-label={currentQuestion}
                  />
                )}
                {currentV14Section && qIndex < 8 && (
                  <V14SpecificsDetails
                    sections={[currentV14Section]}
                    value={v14Sections}
                    onChange={(next) => updateV14Sections({ ...v14Sections, ...next })}
                    idPrefix="v14-section"
                  />
                )}
                {currentId === 'specifics' && (
                  <div className="s2-specifics-preview" data-testid="specifics-preview">
                    <p className="s0-meta">Specifics dump preview: {specificsTransform.items.length} typed {specificsTransform.items.length === 1 ? 'item' : 'items'}, {specificsTransform.assumptions.length} parked {specificsTransform.assumptions.length === 1 ? 'assumption' : 'assumptions'}, {specificsTransform.conflicts.length} {specificsTransform.conflicts.length === 1 ? 'conflict' : 'conflicts'}. Raw text is not echoed in the prompt.</p>
                    {specificsTransform.items.length === 0 ? (
                      <p className="s0-note">Nothing yet. Add only what matters; an empty answer is fine.</p>
                    ) : (
                      <ul className="s2-specifics-items">
                        {specificsTransform.items.map((item) => (
                          <li key={item.id} data-specific-kind={item.kind}>
                            <span className="s0-tag">{item.kind}</span> <strong>{item.value}</strong>
                            <p className="s0-note">{item.reason}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                    {specificsTransform.conflicts.map((conflict) => (
                      <div key={conflict.id} className="s2-conflict-diff" data-testid="specifics-conflict-preview">
                        <p className="s0-note"><strong>Conflict diff:</strong> {conflict.earlier} versus “{conflict.incoming}”. {conflict.resolution}</p>
                        <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => { const reverted = revertSpecificsConflict(answers.specifics, conflict); setV14OtherSpecifics(reverted); setAnswer('specifics', reverted); }}>{conflict.revertLabel}</button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="s0-actions">
                  <button type="button" id="s2-question-next" data-testid="v14-question-next" className="s0-btn s0-btn--primary" onClick={finishQuestion}>{qIndex === V14_QUESTION_IDS.length - 1 ? 'See readback' : 'Next'}</button>
                  {isTextQuestion && (
                    currentId === 'specifics' ? (
                      <button type="button" id="s2-skip-specifics" className="s0-btn s0-btn--ghost" onClick={() => { setV14Sections({ build: '', who: '', features: '', look: '', success: '', not: '' }); setV14OtherSpecifics(''); setAnswer('specifics', ''); finishQuestion(); }}>Skip</button>
                    ) : (
                      <button type="button" className="s0-btn s0-btn--ghost" onClick={notSure}>Not sure</button>
                    )
                  )}
                  <button type="button" data-testid="v14-question-back" className="s0-btn s0-btn--text" onClick={() => setQIndex((index) => Math.max(0, index - 1))} disabled={qIndex === 0}>Back</button>
                </div>
              </section>
            )}

            {screen === 'readback' && (
              <section className="s0-card" data-testid="signal-readback">
                <h2 className="s0-h2">Signal readback</h2>
                <p className="s0-hint">Plain-language readback before any design direction. Each line names its provenance. Correct any line and the plan and graphs recompile ({compiled.lint.checks.filter((c) => c.pass).length} of {compiled.lint.checks.length} gates pass now).</p>
                <ReadbackV14Panel answers={answers} idea={activeIdea} picks={picks} onOpenClarity={() => go('clarity')} />
                <div className="s2-closing-readback" data-testid="readback-closing">
                  <div className="s2-closing-readback__block">
                    <h3 className="s0-sub">Name</h3>
                    <p className="s2-closing-readback__name" data-testid="readback-name" data-name-provenance={compiled.graph.name.provenance}>
                      <strong>{compiled.graph.name.value}</strong>{' '}
                      <span className={`s0-tag s2-prov s2-prov--${compiled.graph.name.provenance}`}>{compiled.graph.name.provenance === 'working-title' || compiled.graph.name.provenance === 'skipped' ? 'working title' : compiled.graph.name.provenance}</span>
                    </p>
                    <p className="s0-note" data-testid="readback-name-detail">
                      {compiled.graph.name.provenance === 'working-title' || compiled.graph.name.provenance === 'skipped'
                        ? 'Working title because the name question was skipped. You can type a name here; every title surface updates.'
                        : `This name reaches the prompt title, title screen text, share title and folder slug ${compiled.graph.name.slug}.`}
                    </p>
                    <label className="s0-select"><span className="s0-meta">Name (edit to rename everywhere)</span>
                      <input
                        id="s2-readback-name"
                        className="s0-input"
                        value={answers.name}
                        placeholder={compiled.graph.name.value}
                        onChange={(event) => {
                          const value = event.target.value;
                          setAnswer('name', value);
                          setNameStatus(value.trim() ? 'explicit' : 'working-title');
                        }}
                      />
                    </label>
                    <p className="s0-meta" data-testid="readback-name-slug">Slug: {compiled.graph.name.slug}</p>
                  </div>
                  <div className="s2-closing-readback__block">
                    <h3 className="s0-sub">Anything else specific</h3>
                    <p className="s0-note" data-testid="readback-specifics-summary">Transformed into {specificsTransform.items.length} typed {specificsTransform.items.length === 1 ? 'item' : 'items'} and {specificsTransform.assumptions.length} parked {specificsTransform.assumptions.length === 1 ? 'assumption' : 'assumptions'}; {specificsTransform.conflicts.length} {specificsTransform.conflicts.length === 1 ? 'conflict' : 'conflicts'}. Raw dump is not echoed in the prompt.</p>
                    {specificsTransform.items.length > 0 && (
                      <ul className="s2-specifics-items" data-testid="specifics-items">
                        {specificsTransform.items.map((item) => (
                          <li key={item.id} data-specific-kind={item.kind}>
                            <span className="s0-tag">{item.kind}</span> <strong>{item.value}</strong>
                            <span className="s0-meta"> {item.affectedStages.join(', ')}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {specificsTransform.conflicts.map((conflict) => (
                      <div key={conflict.id} className="s2-conflict-diff" data-testid="readback-conflict-diff">
                        <p className="s0-note"><strong>Conflict diff:</strong> {conflict.earlier} versus “{conflict.incoming}”. {conflict.resolution}</p>
                        <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => setAnswer('specifics', revertSpecificsConflict(answers.specifics, conflict))}>{conflict.revertLabel}</button>
                      </div>
                    ))}
                  </div>
                </div>
                {dumpCaptures.length > 0 && (
                  <p className="s0-note" data-testid="readback-captures">Captured from your dump as notes only (not fetched): {dumpCaptures.map((c) => c.url).join(', ')}</p>
                )}
                {(
                  [
                    ['understood', 'Understood', readbackBoard.understood],
                    ['assumed', 'Assumed', readbackBoard.assumed],
                    ['unknown', 'Still unknown', readbackBoard.unknown],
                  ] as Array<[string, string, ReadbackLine[]]>
                ).map(([kind, title, lines]) => (
                  <div key={kind} className="s2-readback-group" data-testid={`readback-${kind}`}>
                    <h3 className="s0-sub">{title} ({lines.length})</h3>
                    {lines.length === 0 && <p className="s0-note">None.</p>}
                    <div className="s2-readback-lines">
                      {lines.map((line) => {
                        if (line.answerId === 'name' || line.answerId === 'anythingElseSpecific') return null;
                        const answerKey = line.answerId === 'antiVision' ? 'not' : line.answerId === 'anythingElseSpecific' ? 'specifics' : line.answerId;
                        const editableAnswer = kind === 'understood' && answerKey && answerKey in answers;
                        const canonical = kind === 'understood' && /^answer\./.test(line.id);
                        if (!editableAnswer && !canonical) return null;
                        return (
                          <div key={line.id} className={`s2-readback-line s2-readback-line--${kind}`}>
                            <div className="s2-readback-line__top">
                              <strong>{line.label}</strong>
                              <span className={`s0-tag s2-prov s2-prov--${line.provenance}`} data-provenance={line.provenance}>{line.provenance}</span>
                            </div>
                            {editableAnswer ? (
                              <input
                                className="s0-input"
                                aria-label={`Correct ${line.label}`}
                                value={answers[answerKey as QuestionId] ?? ''}
                                onChange={(event) => setAnswer(answerKey as QuestionId, event.target.value)}
                              />
                            ) : (
                              <input
                                className="s0-input"
                                aria-label={`Correct ${line.label}`}
                                value={compilerEdits[line.id] ?? line.value}
                                onChange={(event) => setCompilerEdits((prev) => ({ ...prev, [line.id]: event.target.value }))}
                              />
                            )}
                            <p className="s0-note">{line.detail}{line.quote ? ` Quote: “${line.quote}”.` : ''}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {readbackBoard.understood.filter((line) => !/^answer\./.test(line.id)).length > 0 && (
                  <ul className="s2-pack-lines">
                    {readbackBoard.understood.filter((line) => !/^answer\./.test(line.id)).map((line) => (
                      <li key={line.id}><strong>{line.label}:</strong> {line.value} <span className={`s0-tag s2-prov s2-prov--${line.provenance}`}>{line.provenance}</span> <span className="s0-meta">{line.detail}</span></li>
                    ))}
                  </ul>
                )}
                <div className="s0-actions">
                  <button type="button" id="s2-readback-next" className="s0-btn s0-btn--primary" onClick={() => { if (!picksTouched.current) setPicks(defaultPicks(activeIdea, answers.look)); go(isNonSoftware ? 'plan' : 'look'); }}>{isNonSoftware ? 'See the real-world plan' : 'See three directions'}</button>
                  <button type="button" className="s0-btn s0-btn--text" onClick={() => { const firstOpen = DUMP_IDS.findIndex((id) => !dumpFullIds.has(id)); const startQuestion = firstOpen < 0 || firstOpen >= 8 ? 8 : firstOpen; setQIndex(startQuestion); go('question'); }}>Change answers</button>
                </div>
              </section>
            )}

            {screen === 'clarity' && (
              <ClarityBoardV14
                answers={answers}
                idea={activeIdea}
                picks={picks}
                onApplyPicks={(next) => setPicks(next)}
              />
            )}

            {screen === 'look' && (
              <section className="s0-card" data-testid="directions-screen">
                {isNonSoftware || directionResult.directions.length === 0 ? (
                  <div data-testid="no-directions">
                    <h2 className="s0-h2">No design direction screen</h2>
                    <p className="s0-hint">{directionResult.hiddenReason ?? 'This idea is not software; the redirect block stays unchanged.'}</p>
                    <div className="s0-actions">
                      <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('plan')}>See the redirect plan</button>
                    </div>
                  </div>
                ) : (
                <>
                <div className="s0-title-row">
                  <div>
                    <h2 className="s0-h2">Three directions</h2>
                    <p className="s0-hint">Three coherent directions that differ in concept, not only in colour. All three obey your explicit bans and the one-day scope. One is recommended.</p>
                  </div>
                  <div className="s0-look-side">
                    <PalettePreview picks={picks} />
                    <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('plan')}>Use this direction</button>
                    <button type="button" className="s0-btn s0-btn--ghost" data-testid="open-library" onClick={() => go('library')}>Open design library</button>
                  </div>
                </div>
                <DirectionStudioPanel
                  input={{ ...compilerInput, idea: activeIdea, answers: effectiveAnswers as Record<string, string>, ...(styleOverride ? { stylePackId: styleOverride } : {}), ...(directionWeights && Object.keys(directionWeights).length ? { rankingWeights: directionWeights } : {}) }}
                  onApplyDirection={(patch, accepted) => {
                    setStyleOverride(patch.stylePackId ?? null);
                    setDirectionLibrarySelections((patch.librarySelections ?? []) as DesignLibrarySelection[]);
                    setDirectionCustomComposition(patch.customComposition);
                    if (accepted) go('plan');
                  }}
                />

                <ProAxesPanel onApply={(selections) => setProAxisSelections(selections as DesignLibrarySelection[])} />

                <div className="s2-palette" data-testid="palette-three-ways">
                  <h3 className="s0-sub">Palette, three ways</h3>
                  <p className="s0-hint">Every value is labelled explicit or style-pack with its source. Described words resolve to hex tokens, not vibes.</p>
                  <div className="s0-choice-row" role="group" aria-label="Palette method">
                    {([
                      ['custom-hex', 'Custom hex'],
                      ['describe', 'Describe in words'],
                      ['extract', 'Extract from image'],
                    ] as Array<[typeof paletteMode, string]>).map(([mode, label]) => (
                      <button key={mode} type="button" data-palette-method={mode} className={`s0-choice${paletteMode === mode ? ' is-on' : ''}`} aria-pressed={paletteMode === mode} onClick={() => { setPaletteMode(mode); if (mode !== 'extract') setPalettePixels(null); }}>{label}</button>
                    ))}
                    {paletteMode !== 'none' && <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => { setPaletteMode('none'); setPaletteText(''); setPalettePixels(null); }}>Reset to style pack</button>}
                  </div>
                  {paletteMode === 'custom-hex' && (
                    <label className="s0-select"><span className="s0-meta">Custom hex values, for example #102A2E #F4EFE6 #E4572E</span>
                      <input id="s2-palette-hex" className="s0-input" value={paletteText} placeholder="#102A2E #F4EFE6 #E4572E #FFC857" onChange={(event) => setPaletteText(event.target.value)} />
                    </label>
                  )}
                  {paletteMode === 'describe' && (
                    <label className="s0-select"><span className="s0-meta">Describe the palette in words</span>
                      <input id="s2-palette-describe" className="s0-input" value={paletteText} placeholder="warm cream background, charcoal text, coral button" onChange={(event) => setPaletteText(event.target.value)} />
                    </label>
                  )}
                  {paletteMode === 'extract' && (
                    <label className="s0-select"><span className="s0-meta">Supply an image; colours are extracted locally in this browser, never uploaded</span>
                      <input
                        id="s2-palette-image"
                        type="file"
                        accept="image/*"
                        className="s0-input"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (!file) return;
                          setPaletteImageName(file.name);
                          const reader = new FileReader();
                          reader.onload = () => {
                            const img = new Image();
                            img.onload = () => {
                              const canvas = document.createElement('canvas');
                              const w = Math.min(64, img.width || 64);
                              const h = Math.min(64, img.height || 64);
                              canvas.width = w; canvas.height = h;
                              const ctx = canvas.getContext('2d');
                              if (!ctx) return;
                              ctx.drawImage(img, 0, 0, w, h);
                              const data = ctx.getImageData(0, 0, w, h).data;
                              setPalettePixels(Array.from(data));
                            };
                            img.src = String(reader.result);
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  )}
                  {(paletteMode !== 'none' || compiled.graph.design.paletteProvenance?.length) && (
                    <div className="s2-palette-result" data-testid="palette-result">
                      <p className="s0-note"><strong>{compiled.graph.design.paletteName}</strong> — method: {compiled.graph.design.paletteMode ?? 'style-pack'}.</p>
                      <ul className="s2-swatches">
                        {(compiled.graph.design.paletteProvenance ?? compiled.graph.design.tokens.map((t) => ({ name: t.name, hex: t.hex, provenance: 'style-pack' as const, source: `${compiled.graph.design.packId} token ${t.name}` }))).map((p) => (
                          <li key={p.name}>
                            <span className="s2-swatch" style={{ background: p.hex }} aria-hidden="true" />
                            <strong>{p.name}</strong> <code>{p.hex}</code>
                            <span className={`s0-tag s2-prov s2-prov--${p.provenance}`} data-provenance={p.provenance}>{p.provenance}</span>
                            <span className="s0-meta">{p.source}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {undoPick && (
                  <div className="s0-actions">
                    <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => { setPicks(undoPick); setUndoPick(null); }}>Undo last pick</button>
                  </div>
                )}

                {pro && (
                  <div className="s0-pro-panel" data-testid="pro-axes">
                    <h3 className="s0-sub">Pro axes for {compiled.graph.design.aestheticName}</h3>
                    <p className="s0-note">Only axes this pack actually implements are exposed, read from its shipped values. No fake axes.</p>
                    <div className="s2-pro-axes">
                      {proView.axes.map((axis) => (
                        <div key={axis.id} className="s2-pro-axis" data-axis={axis.id}>
                          <strong>{axis.label}</strong>
                          <ul>{axis.value.map((v, i) => <li key={i}>{v}</li>)}</ul>
                        </div>
                      ))}
                    </div>
                    <p className="s0-note" data-testid="pro-hidden"><strong>Hidden, not implemented by this pack:</strong> {proView.hidden.join(', ')}.</p>
                  </div>
                )}
                </>
                )}
              </section>
            )}

            {screen === 'library' && (
              <DesignLibraryPanel
                initialTab={params.get('tab') ?? undefined}
                selections={librarySelections}
                onToggleSelect={toggleLibrarySelect}
                onToggleLock={toggleLibraryLock}
                onClearSelections={() => setLibrarySelections([])}
                referenceSelections={referenceSelections}
                onReferenceChange={setReferenceSelections}
                onCustomReferenceAdded={(record) => setCustomReferences((prev) => [...prev.filter((item) => item.id !== record.id), record])}
                customReferenceRecords={customReferences}
                onApplyPalette={setStudioPalette}
                appliedPalette={studioPalette}
              />
            )}

            {screen === 'plan' && (
              <section className="s0-card" data-testid="v14-plan">
                <div className="s0-title-row">
                  <div>
                    <h2 className="s0-h2">Your plan is ready</h2>
                    <p className="s0-hint">Check it once. Edit the prompt stream if needed. Then export it in your own folder.</p>
                  </div>
                  <div className="s0-parts-side">
                    <button type="button" id="s2-plan-build" className="s0-btn s0-btn--primary" data-testid="v14-plan-export" onClick={() => go('build')}>Export &amp; start build</button>
                  </div>
                </div>
                <div className="v14-plan-tools" data-testid="v14-plan-tools">
                  <label className="s0-meta" htmlFor="v14-plan-stream-edit">Prompt stream (edit before export)</label>
                  <textarea
                    id="v14-plan-stream-edit"
                    data-testid="v14-plan-stream-edit"
                    className="s0-input v14-plan-stream"
                    rows={6}
                    value={planPromptEdited}
                    onChange={(event) => setPlanStreamEdit(event.target.value)}
                  />
                  <p className="s0-note" data-testid="v14-plan-stream-delta" role="status">
                    Checked delta: +{planDelta.added} line{planDelta.added === 1 ? '' : 's'} / -{planDelta.removed} line{planDelta.removed === 1 ? '' : 's'}; {planPromptEdited.length} characters; prompt check {compiled.lint.checks.every((check) => check.pass) ? 'passes' : 'needs a fix'} ({compiled.lint.checks.filter((check) => check.pass).length} of {compiled.lint.checks.length} gates).
                  </p>
                  <div className="s0-actions v14-plan-actions">
                    <button
                      type="button"
                      className="s0-btn s0-btn--ghost"
                      data-testid="v14-plan-copy-prompt"
                      onClick={() => void copyText(planPromptEdited).then((ok) => setPlanCopyNote(ok ? 'Prompt copied.' : 'Could not copy prompt here.'))}
                    >
                      Copy prompt
                    </button>
                    <button
                      type="button"
                      className="s0-btn s0-btn--ghost"
                      data-testid="v14-plan-write-spec"
                      onClick={() => {
                        downloadText('VORTEX-SPEC.md', planSpecText);
                        setPlanSpecNote('Spec ready: VORTEX-SPEC.md download started in this browser. Not written to the project folder from this screen.');
                      }}
                    >
                      Write spec
                    </button>
                  </div>
                  {(planCopyNote || planSpecNote) && (
                    <p className="s0-status" role="status" data-testid="v14-plan-tool-note">{planCopyNote} {planSpecNote}</p>
                  )}
                </div>
                <details className="s0-fold" data-testid="v14-plan-pro-tweaks">
                  <summary>Pro tweaks</summary>
                  <p className="s0-note">Raw files, axis previews and the design file live here. Collapsed by default so the plain plan stays simple.</p>
                  {pro ? (
                    <>
                      <details className="s0-md">
                        <summary>Preview .vortex/ARCHITECTURE.md</summary>
                        <pre>{compiled.graph.outputs.architectureMd}</pre>
                      </details>
                      <details className="s0-md">
                        <summary>Preview .vortex/DESIGN.md</summary>
                        <pre>{designMd}</pre>
                      </details>
                      <button type="button" className="s0-btn s0-btn--text" onClick={() => go('design')}>Open DESIGN.md</button>
                    </>
                  ) : (
                    <p className="s0-note">Turn Pro on in the header to preview raw files and axis tweaks.</p>
                  )}
                </details>
                <div className="s0-plan-grid">
                  <div>
                    <h3 className="s0-sub">What you will build</h3>
                    <dl className="s0-readback s0-readback--compact">
                      <div><dt>Build</dt><dd>{readbackParts.build}</dd></div>
                      <div><dt>For</dt><dd>{readbackParts.who}</dd></div>
                      <div><dt>Must do</dt><dd>{featuresLine}</dd></div>
                      <div><dt>Done when</dt><dd>{doneLine}</dd></div>
                    </dl>
                    <h3 className="s0-sub">Look</h3>
                    <dl className="s0-picks">
                      <div><dt>Style</dt><dd>{compiled.graph.design.aestheticName}</dd></div>
                      <div><dt>Colour</dt><dd>{compiled.graph.design.paletteName}</dd></div>
                      <div><dt>Type</dt><dd>{compiled.graph.design.typography[0]?.font ?? activeFont.pairing}</dd></div>
                      <div><dt>Feel</dt><dd>{compiled.graph.design.packId === 'pixel-16bit' ? 'Pixel art, procedural tiles' : activeMaterial.name}</dd></div>
                      {compiled.graph.design.librarySelections && compiled.graph.design.librarySelections.length > 0 && (
                        <div data-testid="plan-library-picks"><dt>Library</dt><dd>{compiled.graph.design.librarySelections.map((item) => `${item.name}${item.locked ? ' (locked)' : ''}`).join(', ')}</dd></div>
                      )}
                      {compiled.graph.design.referenceSelections && compiled.graph.design.referenceSelections.length > 0 && (
                        <div data-testid="plan-reference-picks"><dt>References</dt><dd>{compiled.graph.design.referenceSelections.map((item) => `${item.name} (${item.role})`).join(', ')}</dd></div>
                      )}
                      {compiled.graph.design.paletteStudio && (
                        <div data-testid="plan-palette-studio"><dt>Palette studio</dt><dd>{compiled.graph.design.paletteStudio.label} ({compiled.graph.design.paletteStudio.mode}{compiled.graph.design.paletteStudio.limited ? ', limited' : ''}; locked {compiled.graph.design.paletteStudio.lockedRoles?.join(', ') || 'none'})</dd></div>
                      )}
                    </dl>
                    {answers.not.trim() && (
                      <p className="s0-note"><strong>Never:</strong> {trimSentence(answers.not, 'no filler')}</p>
                    )}
                    <h3 className="s0-sub">Compiled plan</h3>
                    <p className="s0-note"><strong>Screens:</strong> {compiled.plan.screens.join(', ')}</p>
                    <p className="s0-note"><strong>Systems:</strong> {compiled.plan.systems.join(', ')}</p>
                    <p className="s0-note"><strong>Stack:</strong> {compiled.plan.stack}</p>
                    <p className="s0-note"><strong>Compiler check:</strong> {compiled.lint.checks.filter((c) => c.pass).length} of {compiled.lint.checks.length} gates passed. {compiled.graph.fidelity.label}</p>
                    <h3 className="s0-sub">Assumed by Vortex (editable)</h3>
                    {compiled.plan.assumptions.length === 0 ? (
                      <p className="s0-note">No assumptions. Every decision came from your answers or shipped packs.</p>
                    ) : (
                      <ul className="s0-taste-list">
                        {compiled.plan.assumptions.map((a) => (
                          <li key={a.id}>
                            <label htmlFor={`assume-${a.id}`}><strong>{a.label}</strong></label>
                            <input
                              id={`assume-${a.id}`}
                              className="s0-input"
                              value={compilerEdits[a.id] ?? a.value}
                              onChange={(event) => setCompilerEdits((prev) => ({ ...prev, [a.id]: event.target.value }))}
                            />
                            <em> (source: {a.source})</em>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <aside className="s0-score" aria-label={`Design check ${rubric.total} of 50`}>
                    <span className="s0-meta">Design check</span>
                    <p className="s0-score__num">{rubric.total}<small>/50</small></p>
                    <p className="s0-score__word">{rubric.total >= rubric.heroBar ? 'Excellent' : rubric.total >= rubric.normalBar ? 'Good' : 'Needs work'}</p>
                    <p className="s0-note">10 areas, 5 points each. 42 is the pass mark. 45 or more is excellent.</p>
                    <p className="s0-note">Lowest area: <strong>{lowest.label}</strong> ({lowest.score}/5). {lowest.evidence}</p>
                    <details className="s0-fold">
                      <summary>All 10 areas</summary>
                      <ul className="s0-rubric">
                        {rubric.items.map((item) => (
                          <li key={item.id}><span>{item.label}</span><strong>{item.score}/5</strong><em>{item.evidence}</em></li>
                        ))}
                      </ul>
                    </details>
                  </aside>
                </div>

                {selectedTaste.length > 0 && pro && (
                  <>
                    <h3 className="s0-sub">Add-on cards in this plan</h3>
                    <ul className="s0-taste-list">
                      {selectedTaste.map((card) => <li key={card.id}><strong>{card.name}</strong>: {card.does} {card.cost}</li>)}
                    </ul>
                  </>
                )}

                <p className="s0-status" role="status">
                  {saveNote || 'Saving your design…'}
                  {pro && savedPath ? ` Path: ${savedPath}` : ''}
                </p>
                <div className="s0-actions">
                  <button type="button" className="s0-btn s0-btn--text" onClick={() => go('look')}>Change look</button>
                  <button type="button" className="s0-btn s0-btn--text" data-testid="v14-plan-open-iteration" onClick={() => go('iteration')}>Iterate after build</button>
                </div>
              </section>
            )}

            {screen === 'iteration' && (
              <V14Iteration onBack={() => go('plan')} />
            )}

            {screen === 'stub-run' && <V14StubRun />}

            {BUILD_SCREENS.includes(screen) && screen !== 'design' && (
              <BuildFlow
                screen={screen as BuildScreen}
                pro={pro}
                idea={activeIdea}
                answers={{ ...answers, idea: activeIdea }}
                readback={readbackText}
                clarity={clarity}
                designMd={designMd}
                plan={buildPlanText}
                compiled={compiledBundle}
                nextSteps={buildNextSteps}
                selectedTaste={selectedTaste}
                rubric={rubric}
                folder={folder}
                demo={demo}
                go={(next) => { if (next === 'design') go('design'); else go(next as Screen); }}
                afterPreview={<PalettePreview picks={picks} />}
                appShot={annotateShot}
                appShotLoading={appShotLoading}
                onUseNotes={(text) => { setPendingDump(text); go('dump'); }}
              />
            )}

            {SLICE4_SCREENS.includes(screen) && (
              <Slice4Flow
                screen={screen as Slice4Screen}
                pro={pro}
                idea={activeIdea}
                answers={{ ...answers, idea: activeIdea }}
                readback={readbackText}
                clarity={clarity}
                designMd={designMd}
                plan={buildPlanText}
                compiled={compiledBundle}
                nextSteps={buildNextSteps}
                selectedTaste={selectedTaste}
                rubric={rubric}
                folder={folder}
                demo={demo}
                go={(next) => go(next as Screen)}
                afterPreview={<PalettePreview picks={picks} />}
                initialDump={pendingDump}
              />
            )}

            {screen === 'design' && (
              <section className="s0-card">
                <h2 className="s0-h2">The design file</h2>
                <p className="s0-hint">Your build reads these values: colours, font, style and add-ons.</p>
                <p className="s0-status" role="status">{saveNote || 'Saved by the plan screen.'}</p>
                <pre className="s0-design-md">{designMd}</pre>
                <div className="s0-actions">
                  <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('build')}>Build this</button>
                  <button type="button" className="s0-btn s0-btn--text" onClick={() => go('plan')}>Back to plan</button>
                </div>
              </section>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
