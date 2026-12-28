import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import {
  CLARITY_PROMPTS,
  COMPOSITIONS,
  FONTS,
  MATERIALS,
  MOTIONS,
  PALETTES,
  QUESTIONS,
  QUESTION_HINTS,
  QUESTION_IDS,
  SAMPLE_ANSWERS,
  SAMPLE_IDEA,
  TASTE_CARDS,
  TASTE_SKIPPED,
  cardById,
  clarityBoard,
  contrastRatio,
  defaultPicks,
  scoreRubric,
  topCardsFor,
  type Answers,
  type DesignPicks,
  type QuestionId,
} from './designEngine.ts';
import { deriveScopeFromIdea, inferLocal } from './infer.ts';
import { DEMO_APP_SHOT } from './demoFixtures.ts';
import { projectIdFor, projectNameFromIdea, readRecentProjects, reopenScreen, saveRecentProject, timeAgo, type RecentProject } from './projects.ts';
import { browserDoctorRows, modelModeOf, modelStateWords, plainDoctorRow, type RawDoctorRow } from './settings.ts';
import { supportsVoice } from './voice.ts';
import type { AppShot } from './annotate.ts';
import { CATALOG } from '../v3/catalog.ts';
import { readDesktopContext } from './desktop.ts';
import BuildFlow, { type BuildScreen, type CompiledBundle } from './BuildFlow.tsx';
import Slice4Flow, { type Slice4Screen } from './Slice4Flow.tsx';
import { compileFlow, compileInputFromLegacy } from '../compiler/index.ts';
import { VoiceField } from './Voice.tsx';
import { V2_STORAGE_KEY } from './storage.ts';
import { CATEGORY_LABELS, type Category } from './library.ts';

type Screen =
  | 'home' | 'settings'
  | 'idea' | 'question' | 'readback' | 'clarity' | 'look' | 'font' | 'colour' | 'material' | 'taste'
  | 'plan' | 'build' | 'progress' | 'stopped' | 'checkpoint' | 'sendback' | 'undo' | 'history' | 'export' | 'finished'
  | 'design' | 'ending' | 'nextmoves' | 'dump' | 'parts' | 'delta' | 'sent' | 'editcheckpoint' | 'editundo' | 'edithistory';
const SCREENS: Screen[] = ['home', 'settings', 'idea', 'question', 'readback', 'clarity', 'look', 'font', 'colour', 'material', 'taste', 'plan', 'build', 'progress', 'stopped', 'checkpoint', 'sendback', 'undo', 'history', 'export', 'finished', 'design', 'ending', 'nextmoves', 'dump', 'parts', 'delta', 'sent', 'editcheckpoint', 'editundo', 'edithistory'];
const BUILD_SCREENS: Screen[] = ['build', 'progress', 'stopped', 'checkpoint', 'sendback', 'undo', 'history', 'export', 'finished', 'design'];
const SLICE4_SCREENS: Screen[] = ['ending', 'nextmoves', 'dump', 'parts', 'delta', 'sent', 'editcheckpoint', 'editundo', 'edithistory'];

/** Design picks are one screen now. Old links still land on it. */
const ALIASES: Partial<Record<Screen, Screen>> = { clarity: 'readback', font: 'look', colour: 'look', material: 'look', taste: 'look' };
function normalizeScreen(screen: Screen): Screen {
  return ALIASES[screen] ?? screen;
}

const STEP_GROUPS: Array<{ label: string; screens: Screen[]; go: Screen }> = [
  { label: 'Idea', screens: ['idea'], go: 'idea' },
  { label: 'Questions', screens: ['question'], go: 'question' },
  { label: 'Review', screens: ['readback'], go: 'readback' },
  { label: 'Design', screens: ['look'], go: 'look' },
  { label: 'Plan', screens: ['plan'], go: 'plan' },
  { label: 'Build', screens: ['build', 'progress', 'stopped', 'checkpoint', 'sendback', 'undo', 'history', 'export', 'finished', 'design', 'ending', 'nextmoves', 'dump', 'parts', 'delta', 'sent', 'editcheckpoint', 'editundo', 'edithistory'], go: 'build' },
];

const BACK_MAP: Partial<Record<Screen, Screen>> = {
  question: 'idea', readback: 'question', look: 'readback', plan: 'look', build: 'plan',
  progress: 'build', stopped: 'build', checkpoint: 'build', sendback: 'checkpoint', undo: 'checkpoint',
  history: 'checkpoint', export: 'history', finished: 'checkpoint', design: 'plan',
  ending: 'finished', nextmoves: 'ending', dump: 'ending', parts: 'dump', delta: 'parts', sent: 'delta',
  editcheckpoint: 'ending', editundo: 'editcheckpoint', edithistory: 'ending',
};

const EXAMPLE_IDEAS = [
  'a bookings app for a barber shop',
  'a private galaxy music library',
  'a weekly meal planner for two',
];

function assetSrc(image: string): string {
  return image.startsWith('/') ? `.${image}` : image;
}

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
        <span className="s0-preview__btn" style={{ background: palette.accent, color: contrastRatio(palette.ink, palette.accent) > 3 ? palette.ink : palette.ground }}>Primary action</span>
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
  const [assumptionEdits, setAssumptionEdits] = useState<Record<string, string>>({});
  const [clarity, setClarity] = useState(() => clarityBoard(demo ? { ...SAMPLE_ANSWERS, idea: urlIdea || SAMPLE_IDEA } : defaultsForIdea(urlIdea || initialIdeaFromLaunch())));
  const [acceptedClarity, setAcceptedClarity] = useState<Record<string, boolean>>({ clear: false, vague: false, missing: false });
  const [picks, setPicks] = useState<DesignPicks>(() => defaultPicks(urlIdea || (demo ? SAMPLE_IDEA : initialIdeaFromLaunch() || SAMPLE_IDEA)));
  const [seeAll, setSeeAll] = useState(false);
  const picksTouched = useRef(false);
  const [undoPick, setUndoPick] = useState<DesignPicks | null>(null);
  const ideaRef = useRef<HTMLTextAreaElement | null>(null);
  const [savedPath, setSavedPath] = useState('');
  const [saveNote, setSaveNote] = useState('');
  const [projects, setProjects] = useState<RecentProject[]>(() => readRecentProjects());
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [settingsReturn, setSettingsReturn] = useState<Screen>('home');
  const [doctorRaw, setDoctorRaw] = useState<RawDoctorRow[] | null>(null);
  const [doctorPlace, setDoctorPlace] = useState<'desktop' | 'browser'>('browser');
  const [doctorTick, setDoctorTick] = useState(0);
  const [pendingDump, setPendingDump] = useState<string | null>(null);
  const [appShot, setAppShot] = useState<AppShot | null>(null);
  const [appShotLoading, setAppShotLoading] = useState(false);

  const activeIdea = (idea.trim() || (demo ? SAMPLE_IDEA : '') || 'a new app idea').trim();
  const top = useMemo(() => topCardsFor(activeIdea), [activeIdea]);
  const activeFont = FONTS.find((item) => item.id === picks.fontId) ?? FONTS[0];
  const activeMaterial = MATERIALS.find((item) => item.id === picks.materialId) ?? MATERIALS[0];
  const activeComposition = COMPOSITIONS.find((item) => item.id === picks.compositionId) ?? COMPOSITIONS[0];
  const activeMotion = MOTIONS.find((item) => item.id === picks.motionId) ?? MOTIONS[0];
  const rubric = useMemo(() => scoreRubric(picks), [picks]);
  const lowest = useMemo(() => rubric.items.reduce((low, item) => (item.score < low.score ? item : low), rubric.items[0]), [rubric]);
  const selectedTaste = TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id));
  const baseAssumptions = useMemo(() => assumptionsFor(activeIdea, answers), [activeIdea, answers]);
  const assumptions = useMemo(
    () => baseAssumptions.map((item) => ({ ...item, value: assumptionEdits[item.id] ?? item.value })),
    [baseAssumptions, assumptionEdits],
  );
  const effectiveAnswers = useMemo<Answers>(
    () => ({ ...answers, specifics: [answers.specifics, ...assumptions.map((item) => `${item.label}: ${item.value}`)].filter(Boolean).join('; ') }),
    [answers, assumptions],
  );
  // One compiler for plan, design file, build prompt and export. No parallel thin path.
  const [compilerEdits, setCompilerEdits] = useState<Record<string, string>>({});
  const compilerInput = useMemo(() => compileInputFromLegacy(activeIdea, effectiveAnswers, picks), [activeIdea, effectiveAnswers, picks]);
  const compiled = useMemo(() => compileFlow({ ...compilerInput, edits: compilerEdits }), [compilerInput, compilerEdits]);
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

  function remember(nextScreen: string, nextIdea = idea, nextAnswers = answers, nextPicks = picks) {
    if (demo) return;
    const value = nextIdea.trim();
    if (!value) return;
    const saved = saveRecentProject({
      id: projectIdFor(value, context?.cwd || ''),
      name: projectNameFromIdea(value),
      idea: value,
      folder: context?.cwd || '',
      screen: nextScreen,
      answers: nextAnswers,
      picks: nextPicks,
    });
    setProjects(saved);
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

  function startNewIdea() {
    setIdea('');
    setIdeaError('');
    setAnswers(defaultsForIdea(''));
    setClarity(clarityBoard(defaultsForIdea('')));
    picksTouched.current = false;
    setPicks(defaultPicks(''));
    setAssumptionEdits({});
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
    setAcceptedClarity({ clear: false, vague: false, missing: false });
    picksTouched.current = true;
    setPicks({ ...defaultPicks(project.idea), ...project.picks });
    setAssumptionEdits({});
    setUndoPick(null);
    setQIndex(0);
    setPendingDump(null);
    const saved = saveRecentProject({ ...project, updatedAt: new Date().toISOString() });
    setProjects(saved);
    setNowTick(Date.now());
    setScreen(normalizeScreen(reopenScreen(project.screen) as Screen));
    window.scrollTo(0, 0);
  }

  function go(next: Screen) {
    const target = normalizeScreen(next);
    if (target === 'question' && qIndex > 8) setQIndex(0);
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

  function pick(patch: Partial<DesignPicks>) {
    setUndoPick(picks);
    picksTouched.current = true;
    setPicks((prev) => ({ ...prev, ...patch }));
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
    const nextAnswers: Answers = demo ? { ...SAMPLE_ANSWERS, idea: value } : defaultsForIdea(value);
    setAnswers(nextAnswers);
    setClarity(clarityBoard(nextAnswers));
    setAssumptionEdits({});
    setQIndex(0);
    remember('question', value, nextAnswers, picks);
    go('question');
  }

  function finishQuestion() {
    if (qIndex < 8) {
      setQIndex((index) => index + 1);
      return;
    }
    setClarity(clarityBoard(answers));
    setAssumptionEdits({});
    go('readback');
  }

  function notSure() {
    setAnswer(currentId, '');
    if (qIndex < 8) setQIndex((index) => index + 1);
    else finishQuestion();
  }

  function setAnswer(id: QuestionId, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function acceptClarity(id: 'clear' | 'vague' | 'missing', suggestion: string) {
    setAcceptedClarity((prev) => ({ ...prev, [id]: true }));
    if (id === 'missing') setAnswer('success', suggestion);
    if (id === 'vague') setAnswer('look', suggestion);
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

  const plainRows = (doctorRaw ?? []).map((row) => plainDoctorRow(row));
  const modelMode = modelModeOf(doctorRaw ?? []);
  // Demo screenshot for point annotate. ?map=0 hides the element map to show the plain position-note path.
  const annotateShot: AppShot | null = demo
    ? (params.get('map') === '0' ? { ...DEMO_APP_SHOT, mapped: false, elements: [] } : DEMO_APP_SHOT)
    : appShot;

  const currentQuestion = QUESTIONS[qIndex];
  const currentId = QUESTION_IDS[qIndex];
  const isTextQuestion = qIndex !== 6 && qIndex !== 7;
  const groupIndex = STEP_GROUPS.findIndex((group) => group.screens.includes(screen));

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
        <main className="s0-home">
          <h1 className="s0-h1">{projects.length > 0 ? 'Welcome back' : 'What do you want to build?'}</h1>
          <p className="s0-lede">{projects.length > 0 ? 'Open a project you started, or start a new idea.' : 'One line is enough. Start a new idea, and it shows up here next time.'}</p>
          <div className="s0-actions">
            <button type="button" id="s6-new-idea" className="s0-btn s0-btn--primary" onClick={startNewIdea}>Start a new idea</button>
          </div>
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
            <p className="s0-note s0-home__empty">No projects yet. Start a new idea and it will show up here.</p>
          )}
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
              <div><dt>Voice</dt><dd>{supportsVoice() ? 'The mic can be used here. You can also type or paste your words.' : 'The mic is not available here. You can type or paste your words.'}</dd></div>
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
              <section className="s0-card s0-question">
                <div className="s0-qtop">
                  <span className="s0-meta">Question {qIndex + 1} of 9</span>
                  <div className="s0-bar" aria-hidden="true"><span style={{ width: `${((qIndex + 1) / 9) * 100}%` }} /></div>
                </div>
                <h2 className="s0-h2">{currentQuestion}</h2>
                <p className="s0-hint">{QUESTION_HINTS[qIndex]}</p>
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
                <div className="s0-actions">
                  <button type="button" className="s0-btn s0-btn--primary" onClick={finishQuestion}>{qIndex === 8 ? 'Review my answers' : 'Next'}</button>
                  {isTextQuestion && (
                    <button type="button" className="s0-btn s0-btn--ghost" onClick={notSure}>Not sure</button>
                  )}
                  <button type="button" className="s0-btn s0-btn--text" onClick={() => setQIndex((index) => Math.max(0, index - 1))} disabled={qIndex === 0}>Back</button>
                </div>
              </section>
            )}

            {screen === 'readback' && (
              <section className="s0-card">
                <h2 className="s0-h2">Does this match your idea?</h2>
                <p className="s0-hint">Change anything that is wrong. Nothing is built yet.</p>
                <dl className="s0-readback">
                  <div><dt>Build</dt><dd>{readbackParts.build}</dd></div>
                  <div><dt>For</dt><dd>{readbackParts.who}</dd></div>
                  <div><dt>Must do</dt><dd>{featuresLine}</dd></div>
                  <div><dt>Look and feel</dt><dd>{readbackParts.look}</dd></div>
                  <div><dt>Done when</dt><dd>{doneLine}</dd></div>
                  {assumptions.map((item) => (
                    <div key={item.id}><dt>{item.label}</dt><dd>{item.value}</dd></div>
                  ))}
                </dl>

                <div className="s0-sharpen">
                  <h3 className="s0-sub">Worth sharpening</h3>
                  {CLARITY_PROMPTS.filter((prompt) => prompt.id !== 'clear').map((prompt) => {
                    const item = clarity.find((row) => row.id === prompt.id);
                    if (!item) return null;
                    const accepted = acceptedClarity[prompt.id];
                    return (
                      <div key={prompt.id} className="s0-suggest">
                        <div>
                          <span className="s0-tag">{prompt.id === 'vague' ? 'Still vague' : 'Missing'}</span>
                          <p>{item.suggestion}</p>
                        </div>
                        <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => acceptClarity(prompt.id, item.suggestion)} disabled={accepted}>
                          {accepted ? 'Added' : 'Use this'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <details className="s0-fold">
                  <summary>Assumptions we made</summary>
                  <p className="s0-hint">Change any line if it is wrong.</p>
                  <div className="s0-assumptions">
                    {assumptions.map((item) => (
                      <label key={item.id} className="s0-assumption">
                        <span className="s0-meta">{item.label}</span>
                        <input
                          value={assumptionEdits[item.id] ?? item.value}
                          onChange={(event) => setAssumptionEdits((prev) => ({ ...prev, [item.id]: event.target.value }))}
                        />
                      </label>
                    ))}
                  </div>
                </details>

                <div className="s0-actions">
                  <button type="button" className="s0-btn s0-btn--primary" onClick={() => { if (!picksTouched.current) setPicks(defaultPicks(activeIdea, answers.look)); go('look'); }}>Looks right</button>
                  <button type="button" className="s0-btn s0-btn--text" onClick={() => { setQIndex(0); go('question'); }}>Change answers</button>
                </div>
              </section>
            )}

            {screen === 'look' && (
              <section className="s0-card">
                <div className="s0-title-row">
                  <div>
                    <h2 className="s0-h2">Pick a look</h2>
                    <p className="s0-hint">Three styles that fit your idea. Colour and type are already chosen. Change any pick.</p>
                  </div>
                  <div className="s0-look-side">
                    <PalettePreview picks={picks} />
                    <button type="button" className="s0-btn s0-btn--primary" onClick={() => go('plan')}>Use this look</button>
                  </div>
                </div>

                <h3 className="s0-sub">Style</h3>
                <div className="s0-styles">
                  {top.top3.map((entry) => {
                    const card = entry.card;
                    const on = picks.cardId === card.id;
                    return (
                      <article key={card.id} className={`s0-style${on ? ' is-on' : ''}`}>
                        <div className="s0-style__img"><img src={assetSrc(card.image)} alt={`${card.name} reference screenshot`} loading="eager" /></div>
                        <div className="s0-style__body">
                          <h3>{card.name}</h3>
                          <p>{card.why || `A ${card.category} base with ${card.layout} layout.`}</p>
                          {on ? (
                            <span className="s0-picked"><Check size={15} strokeWidth={2} aria-hidden="true" /> Picked</span>
                          ) : (
                            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => pick({ cardId: card.id })}>Use this style</button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="s0-pick-grid">
                  <div>
                    <h3 className="s0-sub">Colour</h3>
                    <div className="s0-palettes" role="radiogroup" aria-label="Colour">
                      {PALETTES.map((palette) => {
                        const on = picks.paletteId === palette.id;
                        return (
                          <button
                            key={palette.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            className={`s0-palette${on ? ' is-on' : ''}`}
                            onClick={() => pick({ paletteId: palette.id })}
                          >
                            <span className="s0-swatches" aria-hidden="true">
                              {[palette.ground, palette.surface, palette.ink, palette.accent].map((hex, index) => (
                                <span key={`${hex}-${index}`} style={{ background: hex }} />
                              ))}
                            </span>
                            <span className="s0-palette__name">{palette.name}</span>
                            {on && <em>Picked</em>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <h3 className="s0-sub">Type</h3>
                    <div className="s0-fonts" role="radiogroup" aria-label="Type">
                      {FONTS.map((font) => {
                        const on = picks.fontId === font.id;
                        return (
                          <button
                            key={font.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            className={`s0-font${on ? ' is-on' : ''}`}
                            onClick={() => pick({ fontId: font.id })}
                          >
                            <strong style={{ fontFamily: font.displayFamily }}>{font.specimen}</strong>
                            <span className="s0-font__name">{font.name}</span>
                            {on && <em>Picked</em>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {undoPick && (
                  <div className="s0-actions">
                    <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => { setPicks(undoPick); setUndoPick(null); }}>Undo last pick</button>
                  </div>
                )}

                {pro && (
                  <div className="s0-pro-panel">
                    <h3 className="s0-sub">Pro options</h3>
                    <div className="s0-selects">
                      <label className="s0-select"><span className="s0-meta">Material</span>
                        <select value={picks.materialId} onChange={(event) => pick({ materialId: event.target.value })}>
                          {MATERIALS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                      </label>
                      <label className="s0-select"><span className="s0-meta">Composition</span>
                        <select value={picks.compositionId} onChange={(event) => pick({ compositionId: event.target.value })}>
                          {COMPOSITIONS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                      </label>
                      <label className="s0-select"><span className="s0-meta">Motion</span>
                        <select value={picks.motionId} onChange={(event) => pick({ motionId: event.target.value })}>
                          {MOTIONS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                      </label>
                    </div>
                    <p className="s0-note">{activeMaterial.values}</p>
                    <p className="s0-note">{activeComposition.values} · {activeMotion.values}</p>
                    <p className="s0-note">Removed from the card list: {TASTE_SKIPPED.join(', ')}.</p>
                    <details className="s0-fold">
                      <summary>Add-on cards, {selectedTaste.length} on</summary>
                      <ul className="s0-addons">
                        {TASTE_CARDS.map((card) => {
                          const on = picks.tasteIds.includes(card.id);
                          return (
                            <li key={card.id} className={on ? 'is-on' : ''}>
                              <div>
                                <strong>{card.name}</strong> <span className="s0-meta">{card.source} · {card.licence}{card.core ? ' · core' : ''}</span>
                                <p>{card.does} {card.cost}</p>
                              </div>
                              <button
                                type="button"
                                className="s0-btn s0-btn--ghost s0-btn--sm"
                                aria-pressed={on}
                                onClick={() => pick({ tasteIds: on ? picks.tasteIds.filter((id) => id !== card.id) : [...picks.tasteIds, card.id] })}
                              >
                                {on ? 'On' : 'Off'}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                    <div className="s0-actions">
                      <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => setSeeAll((value) => !value)} aria-expanded={seeAll}>
                        {seeAll ? 'Hide all 71 styles' : 'See all 71 styles'}
                      </button>
                    </div>
                    {seeAll && (
                      <div className="s0-all" aria-label="Full 71-card look library">
                        {top.all.map((entry) => {
                          const card = entry.card;
                          return (
                            <button key={card.id} type="button" className={`s0-all__card${picks.cardId === card.id ? ' is-on' : ''}`} onClick={() => pick({ cardId: card.id })} title={card.why}>
                              <img src={assetSrc(card.image)} alt="" loading="lazy" />
                              <span>{card.name}</span>
                              <em>{CATEGORY_LABELS[card.category as Category]}</em>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

              </section>
            )}

            {screen === 'plan' && (
              <section className="s0-card">
                <div className="s0-title-row">
                  <div>
                    <h2 className="s0-h2">Your plan is ready</h2>
                    <p className="s0-hint">Check it once. Then build it in your own folder.</p>
                  </div>
                  <div className="s0-parts-side">
                    <button type="button" id="s2-plan-build" className="s0-btn s0-btn--primary" onClick={() => go('build')}>Build this</button>
                  </div>
                </div>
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
                {pro && (
                  <>
                    <details className="s0-md">
                      <summary>Preview .vortex/ARCHITECTURE.md</summary>
                      <pre>{compiled.graph.outputs.architectureMd}</pre>
                    </details>
                    <details className="s0-md">
                      <summary>Preview .vortex/DESIGN.md</summary>
                      <pre>{designMd}</pre>
                    </details>
                  </>
                )}

                <div className="s0-actions">
                  <button type="button" className="s0-btn s0-btn--text" onClick={() => go('look')}>Change look</button>
                  {pro && <button type="button" className="s0-btn s0-btn--text" onClick={() => go('design')}>Open DESIGN.md</button>}
                </div>
              </section>
            )}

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
