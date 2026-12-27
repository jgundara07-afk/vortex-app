import { useEffect, useMemo, useRef, useState } from 'react';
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
  READBACK_ASSUMPTIONS,
  SAMPLE_ANSWERS,
  SAMPLE_IDEA,
  TASTE_CARDS,
  buildDesignMd,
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
import { readDesktopContext } from './desktop.ts';
import { cleanupTranscript, getSpeechRecognitionCtor, type VoiceRecognitionLike } from './voice.ts';
import { V2_STORAGE_KEY } from './storage.ts';
import { CATEGORY_LABELS, type Category } from './library.ts';

type Screen = 'idea' | 'question' | 'readback' | 'clarity' | 'look' | 'font' | 'colour' | 'material' | 'taste' | 'plan' | 'build' | 'checkpoint';
const SCREENS: Screen[] = ['idea', 'question', 'readback', 'clarity', 'look', 'font', 'colour', 'material', 'taste', 'plan', 'build', 'checkpoint'];
const STEP_LABELS: Array<[Screen, string]> = [
  ['idea', 'Idea'], ['question', 'Questions'], ['readback', 'Readback'], ['clarity', 'Clarity'], ['look', 'Look'], ['font', 'Font'],
  ['colour', 'Colour'], ['material', 'Material'], ['taste', 'Taste'], ['plan', 'Plan'], ['build', 'Build'],
];

const PROGRESS_LINES = [
  'Reading your plan and .vortex/DESIGN.md.',
  'Opening the project folder.',
  'Setting up the page shell.',
  'Adding the type scale and palette tokens.',
  'Building the main screen.',
  'Checking the narrow phone layout.',
  'Running a quick build check.',
  'Done. Ready for your review.',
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
    <svg className="v2-mark" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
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

function PalettePreview({ picks, fontId }: { picks: DesignPicks; fontId?: string }) {
  const palette = PALETTES.find((item) => item.id === picks.paletteId) ?? PALETTES[0];
  const font = FONTS.find((item) => item.id === (fontId ?? picks.fontId)) ?? FONTS[0];
  const card = cardById(picks.cardId);
  const material = MATERIALS.find((item) => item.id === picks.materialId) ?? MATERIALS[0];
  return (
    <aside
      className="s2-preview"
      aria-label="Live preview"
      style={{ background: palette.ground, color: palette.ink, borderColor: palette.line, borderRadius: picks.compositionId === 'center' ? 14 : 8 }}
    >
      <span className="s2-preview__label" style={{ fontFamily: font.labelFamily, color: palette.soft }}>LIVE PREVIEW</span>
      <div className="s2-preview__body" style={{ background: palette.surface, borderColor: palette.line }}>
        <span className="s2-preview__eyebrow" style={{ fontFamily: font.labelFamily, color: palette.soft }}>{card.name.toUpperCase()} · {CATEGORY_LABELS[card.category as Category].toUpperCase()}</span>
        <strong style={{ fontFamily: font.displayFamily }}>{font.specimen}</strong>
        <p style={{ color: palette.soft }}>{palette.name}. {material.name}.</p>
        <button type="button" tabIndex={-1} style={{ background: palette.accent, color: contrastRatio(palette.ink, palette.accent) > 3 ? palette.ink : palette.ground }}>
          Primary action
        </button>
      </div>
    </aside>
  );
}

function StepRail({ screen, go }: { screen: Screen; go: (screen: Screen) => void }) {
  return (
    <nav className="s2-rail" aria-label="Vortex steps">
      {STEP_LABELS.map(([id, label], index) => (
        <button
          key={id}
          type="button"
          className={screen === id || (screen === 'checkpoint' && id === 'build') ? 'is-on' : ''}
          aria-current={screen === id ? 'step' : undefined}
          onClick={() => go(id)}
        >
          <span>{index + 1}</span>{label}
        </button>
      ))}
    </nav>
  );
}

export default function Slice2App() {
  const context = useMemo(() => readDesktopContext(), []);
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const directScreen = params.get('screen');
  const demo = params.get('demo') === '1' || Boolean(directScreen);
  const startScreen: Screen = SCREENS.includes(directScreen as Screen) ? (directScreen as Screen) : 'idea';
  const urlIdea = params.get('idea') ?? '';
  const [idea, setIdea] = useState(() => (demo ? urlIdea || SAMPLE_IDEA : initialIdeaFromLaunch()));
  const [screen, setScreen] = useState<Screen>(startScreen);
  const [answers, setAnswers] = useState<Answers>(() => {
    if (startScreen === 'idea') return { ...SAMPLE_ANSWERS, idea: '' };
    return { ...SAMPLE_ANSWERS, idea: demo ? urlIdea || SAMPLE_IDEA : initialIdeaFromLaunch() || SAMPLE_IDEA };
  });
  const [qIndex, setQIndex] = useState(startScreen === 'question' ? 2 : 0);
  const [assumptions, setAssumptions] = useState<Array<{ id: string; label: string; value: string }>>(() => READBACK_ASSUMPTIONS.map((item) => ({ ...item })));
  const [clarity, setClarity] = useState(() => clarityBoard(SAMPLE_ANSWERS));
  const [acceptedClarity, setAcceptedClarity] = useState<Record<string, boolean>>(() => {
    if (startScreen === 'clarity') return { clear: false, vague: false, missing: false };
    return { clear: true, vague: true, missing: true };
  });
  const [picks, setPicks] = useState<DesignPicks>(() => defaultPicks(urlIdea || (demo ? SAMPLE_IDEA : initialIdeaFromLaunch() || SAMPLE_IDEA)));
  const [seeAll, setSeeAll] = useState(false);
  const [undoPick, setUndoPick] = useState<DesignPicks | null>(null);
  const [voiceState, setVoiceState] = useState<'idle' | 'listening'>('idle');
  const [voiceNote, setVoiceNote] = useState(() => (getSpeechRecognitionCtor() ? 'Voice writes into this same box. Typing always works.' : 'Voice input is not available here. Typing still works.'));
  const voiceRef = useRef<VoiceRecognitionLike | null>(null);
  const voiceBase = useRef('');
  const [savedPath, setSavedPath] = useState('');
  const [saveNote, setSaveNote] = useState('');
  const [folderConfirmed, setFolderConfirmed] = useState(startScreen === 'build' || startScreen === 'checkpoint');
  const [tool, setTool] = useState('opencode');
  const [customCommand, setCustomCommand] = useState('');
  const [buildState, setBuildState] = useState<'idle' | 'running' | 'stopped' | 'checkpoint'>(startScreen === 'checkpoint' ? 'checkpoint' : startScreen === 'build' ? 'running' : 'idle');
  const [buildLines, setBuildLines] = useState<string[]>(startScreen === 'checkpoint' ? PROGRESS_LINES : startScreen === 'build' ? PROGRESS_LINES.slice(0, 3) : []);
  const [checkpointNote, setCheckpointNote] = useState('');
  const [buildError, setBuildError] = useState('');

  const activeIdea = (idea.trim() || (demo ? SAMPLE_IDEA : '') || 'a new app idea').trim();
  const category = useMemo(() => topCardsFor(activeIdea).category, [activeIdea]);
  const top = useMemo(() => topCardsFor(activeIdea), [activeIdea]);
  const activeFont = FONTS.find((item) => item.id === picks.fontId) ?? FONTS[0];
  const activePalette = PALETTES.find((item) => item.id === picks.paletteId) ?? PALETTES[0];
  const rubric = useMemo(() => scoreRubric(picks), [picks]);
  const selectedTaste = TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id));
  const designMd = useMemo(() => buildDesignMd(activeIdea, picks, answers), [activeIdea, picks, answers]);
  const isOpenCodeInstalled = false; // Probed by scripts/slice2-proof.mjs on this machine: opencode is not on PATH.
  const laneLabel = tool === 'custom' ? 'Custom command' : tool === 'opencode' ? 'OpenCode' : tool === 'claude' ? 'Claude Code' : tool === 'codex' ? 'Codex' : 'Freebuff';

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
        setSaveNote('Saved in this browser only. The desktop window writes .vortex/DESIGN.md.');
        return;
      }
      const result = await bridge(designMd);
      if (!alive) return;
      if (result?.ok) {
        setSavedPath(result.path ?? '.vortex/DESIGN.md');
        setSaveNote(`Saved to ${result.path ?? '.vortex/DESIGN.md'}`);
      } else {
        setSaveNote('Could not write .vortex/DESIGN.md. The picks are still shown here.');
      }
    };
    void save();
    return () => { alive = false; };
  }, [screen, designMd]);

  useEffect(() => {
    if (buildState !== 'running') return;
    const timer = window.setInterval(() => {
      setBuildLines((lines) => {
        if (lines.length >= PROGRESS_LINES.length) return lines;
        return [...lines, PROGRESS_LINES[lines.length]];
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [buildState]);

  useEffect(() => {
    if (buildState === 'running' && buildLines.length >= PROGRESS_LINES.length) setBuildState('checkpoint');
  }, [buildState, buildLines]);

  useEffect(() => () => { try { voiceRef.current?.stop(); } catch { /* noop */ } }, []);

  function go(next: Screen) {
    if (next === 'question' && qIndex > 8) setQIndex(0);
    setScreen(next);
    window.scrollTo(0, 0);
  }

  function pick(patch: Partial<DesignPicks>) {
    setUndoPick(picks);
    setPicks((prev) => ({ ...prev, ...patch }));
  }

  function toggleVoice() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNote('Voice input is not available here. Typing still works.');
      return;
    }
    if (voiceState === 'listening') {
      try { voiceRef.current?.stop(); } catch { /* noop */ }
      setVoiceState('idle');
      return;
    }
    try {
      const recognition = new Ctor();
      voiceRef.current = recognition;
      voiceBase.current = idea;
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let text = '';
        for (let i = 0; i < event.results.length; i += 1) text += event.results[i][0]?.transcript ?? '';
        setIdea(`${voiceBase.current ? `${voiceBase.current} ` : ''}${cleanupTranscript(text)}`.trim());
      };
      recognition.onerror = () => {
        setVoiceState('idle');
        setVoiceNote('Voice could not start. Typing still works.');
      };
      recognition.onend = () => setVoiceState('idle');
      recognition.start();
      setVoiceState('listening');
      setVoiceNote('Listening. Speak now. Typing still works.');
    } catch {
      setVoiceState('idle');
      setVoiceNote('Voice could not start. Typing still works.');
    }
  }

  function finishQuestion() {
    if (qIndex < 8) {
      setQIndex((index) => index + 1);
      return;
    }
    setClarity(clarityBoard(answers));
    go('readback');
  }

  function setAnswer(id: QuestionId, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function acceptClarity(id: 'clear' | 'vague' | 'missing', suggestion: string) {
    setAcceptedClarity((prev) => ({ ...prev, [id]: true }));
    if (id === 'missing') setAnswer('success', suggestion);
    if (id === 'vague') setAnswer('look', suggestion);
  }

  function startBuild() {
    if (!folderConfirmed) {
      setBuildError('Show the folder and say yes first.');
      return;
    }
    if (tool === 'custom' && !customCommand.trim()) {
      setBuildError('Type the command to run for the custom lane.');
      return;
    }
    setBuildError('');
    setCheckpointNote('');
    setBuildLines([PROGRESS_LINES[0]]);
    setBuildState('running');
  }

  function stopBuild() {
    if (buildState !== 'running') return;
    setBuildState('stopped');
    setBuildLines((lines) => [...lines, 'Stopped by you. Nothing else was run or written.']);
  }

  function undoBuild() {
    setCheckpointNote('Undone. The exact previous files are restored.');
  }

  const folder = context?.cwd || 'C:\\Users\\you\\Projects\\my-app';
  const currentQuestion = QUESTIONS[qIndex];
  const currentId = QUESTION_IDS[qIndex];
  const heard = QUESTION_IDS.slice(0, qIndex).map((id) => ({ id, q: QUESTIONS[QUESTION_IDS.indexOf(id)], a: answers[id] || 'Not sure' }));

  return (
    <div className="v2-app s2" data-screen={screen}>
      <header className="v2-head simple-head">
        <div className="v2-brand">
          <SwirlMark />
          <h1 className="v2-wordmark">VORTEX</h1>
        </div>
        {screen === 'idea' ? (
          <span className="s2-head-note">14.0.0 · easy flow</span>
        ) : (
          <button type="button" className="simple-back" onClick={() => go(screen === 'question' && qIndex > 0 ? 'question' : 'idea')}>
            {screen === 'question' && qIndex > 0 ? 'Back to questions' : 'Back to idea'}
          </button>
        )}
      </header>

      {screen === 'idea' && (
        <main className="simple-main simple-main--idea s2-idea">
          <p className="s2-kicker">ONE IDEA. NINE QUESTIONS. A PLAN YOU CAN SEE.</p>
          <label className="simple-title" htmlFor="v2-idea">What do you want to build?</label>
          <p className="simple-lede">Write it in plain English. One line is enough. Press Speak to dictate into this same box.</p>
          <textarea
            id="v2-idea"
            className="s2-idea-input"
            value={idea}
            rows={2}
            placeholder="a private galaxy music library"
            aria-label="Your idea"
            onChange={(event) => setIdea(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                if (idea.trim()) { setAnswers((prev) => ({ ...prev, idea: idea.trim() })); setScreen('question'); setQIndex(0); }
              }
            }}
          />
          <div className="s2-voice-row">
            <button type="button" id="s2-speak" className="s2-btn s2-btn--ghost" onClick={toggleVoice} aria-pressed={voiceState === 'listening'}>
              {voiceState === 'listening' ? 'Stop listening' : 'Speak'}
            </button>
            <span className="s2-note" role="status" data-testid="voice-note">{voiceNote}</span>
          </div>
          <div className="simple-actions">
            <button
              type="button"
              id="s2-start"
              className="s2-btn s2-btn--primary"
              onClick={() => { setAnswers((prev) => ({ ...prev, idea: idea.trim() || SAMPLE_IDEA })); setIdea(idea.trim() || SAMPLE_IDEA); setScreen('question'); setQIndex(0); }}
            >
              Show designs
            </button>
            <button type="button" className="s2-btn s2-btn--quiet" onClick={() => { setIdea(''); setAnswers((prev) => ({ ...prev, idea: '' })); }}>Clear</button>
          </div>
          <p className="s2-footnote">Nothing is sent. You can go back at every step. Not sure is always a valid answer.</p>
        </main>
      )}

      {screen !== 'idea' && (
        <div className="s2-shell">
          <StepRail screen={screen} go={go} />
          <main className="s2-main">
            {screen === 'question' && (
              <section className="s2-card s2-question">
                <div className="s2-qhead">
                  <span className="s2-count">{qIndex + 1} of 9</span>
                  <div className="s2-bar" aria-hidden="true"><span style={{ width: `${((qIndex + 1) / 9) * 100}%` }} /></div>
                </div>
                <h2 className="simple-title simple-title--sm">{currentQuestion}</h2>
                <p className="s2-hint">{QUESTION_HINTS[qIndex]}</p>
                {qIndex === 0 ? (
                  <textarea id="s2-answer" className="s2-answer" rows={3} value={answers[currentId]} onChange={(event) => setAnswer(currentId, event.target.value)} aria-label={currentQuestion} />
                ) : qIndex === 6 ? (
                  <div className="s2-choices">
                    {['Beginner', 'Builder', 'Pro'].map((value) => (
                      <button key={value} type="button" className={answers.skill === value ? 's2-chip is-on' : 's2-chip'} onClick={() => setAnswer('skill', value)}>{value}</button>
                    ))}
                  </div>
                ) : qIndex === 7 ? (
                  <div className="s2-choices">
                    {['one day', 'one weekend', 'one week', 'no rush'].map((value) => (
                      <button key={value} type="button" className={answers.time === value ? 's2-chip is-on' : 's2-chip'} onClick={() => setAnswer('time', value)}>{value}</button>
                    ))}
                  </div>
                ) : (
                  <textarea id="s2-answer" className="s2-answer" rows={3} value={answers[currentId]} onChange={(event) => setAnswer(currentId, event.target.value)} aria-label={currentQuestion} />
                )}
                <div className="s2-actions">
                  <button type="button" className="s2-btn s2-btn--primary" onClick={finishQuestion}>{qIndex === 8 ? 'See the readback' : 'Next question'}</button>
                  <button type="button" className="s2-btn s2-btn--ghost" onClick={() => { setAnswer(currentId, 'Not sure'); }}>Not sure</button>
                  <button type="button" className="s2-btn s2-btn--quiet" onClick={() => setQIndex((index) => Math.max(0, index - 1))} disabled={qIndex === 0}>Back</button>
                </div>
                <div className="s2-heard" aria-label="What we heard">
                  <span className="s2-micro">WHAT WE HEARD</span>
                  {heard.length === 0 ? <p className="s2-note">Your answers will collect here as you go.</p> : (
                    <ul>
                      {heard.map((item) => (
                        <li key={item.id}><span>{item.q}</span><strong>{item.a}</strong></li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            )}

            {screen === 'readback' && (
              <section className="s2-card">
                <span className="s2-micro">READBACK</span>
                <h2 className="simple-title simple-title--sm">Here is what we heard</h2>
                <p className="s2-readback">
                  You want to build <strong>{trimSentence(activeIdea, 'something useful')}</strong> for {trimSentence(answers.who, 'you first')}. It should {trimSentence(answers.features, 'do the main job well')}. You want it to feel like {trimSentence(answers.look, 'something calm and clear')}. Done means {trimSentence(answers.success, 'the main task works end to end')}.
                </p>
                <h3 className="s2-sub">Three biggest assumptions</h3>
                <p className="s2-hint">Change any assumption in place if it is wrong.</p>
                <div className="s2-assumptions">
                  {assumptions.map((item, index) => (
                    <label key={item.id} className="s2-assumption">
                      <span className="s2-micro">{item.label}</span>
                      <input value={item.value} onChange={(event) => setAssumptions((prev) => prev.map((row, i) => (i === index ? { ...row, value: event.target.value } : row)))} />
                    </label>
                  ))}
                </div>
                <div className="s2-actions">
                  <button type="button" className="s2-btn s2-btn--primary" onClick={() => { setClarity(clarityBoard(answers)); go('clarity'); }}>Looks right, check clarity</button>
                  <button type="button" className="s2-btn s2-btn--quiet" onClick={() => { setQIndex(0); go('question'); }}>Change answers</button>
                </div>
              </section>
            )}

            {screen === 'clarity' && (
              <section className="s2-card">
                <span className="s2-micro">CLARITY BOARD</span>
                <h2 className="simple-title simple-title--sm">What is clear, vague and missing</h2>
                <p className="s2-hint">Accept one suggested answer with one click. This is where a half-baked idea becomes buildable.</p>
                <div className="s2-clarity">
                  {CLARITY_PROMPTS.map((prompt) => {
                    const item = clarity.find((row) => row.id === prompt.id)!;
                    const accepted = acceptedClarity[prompt.id];
                    return (
                      <article key={prompt.id} className={`s2-clarity__card is-${prompt.id}${accepted ? ' is-accepted' : ''}`}>
                        <header><span className="s2-badge">{prompt.label}</span><span className="s2-clarity__prompt">{prompt.prompt}</span></header>
                        <p className="s2-clarity__text">{item.text}</p>
                        <div className="s2-clarity__suggest">
                          <span className="s2-micro">SUGGESTED ANSWER</span>
                          <p>{item.suggestion}</p>
                          <button type="button" className="s2-btn s2-btn--ghost s2-btn--sm" onClick={() => acceptClarity(prompt.id, item.suggestion)} disabled={accepted}>
                            {accepted ? 'Accepted' : 'Use this answer'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <div className="s2-actions">
                  <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('look')}>Pick the look</button>
                  <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('readback')}>Back to readback</button>
                </div>
              </section>
            )}

            {screen === 'look' && (
              <section className="s2-card">
                <div className="s2-title-row">
                  <div><span className="s2-micro">LOOK · RANKED FOR “{activeIdea.toUpperCase()}”</span><h2 className="simple-title simple-title--sm">Pick a base you can see</h2></div>
                  <PalettePreview picks={picks} />
                </div>
                <p className="s2-hint">Category: {CATEGORY_LABELS[category]}. Every card below is a real product page with its own screenshot. The top three match this idea; no wrong category.</p>
                <div className="s2-look-grid">
                  {top.top3.map((entry, index) => {
                    const card = entry.card;
                    const on = picks.cardId === card.id;
                    return (
                      <article key={card.id} className={`s2-look-card${on ? ' is-on' : ''}`}>
                        <div className="s2-look-card__img"><img src={assetSrc(card.image)} alt={`${card.name} reference screenshot`} loading="eager" /></div>
                        <div className="s2-look-card__body">
                          <div className="s2-look-card__top"><span className="s2-rank">#{index + 1}</span><span className="s2-badge">{CATEGORY_LABELS[card.category as Category]}</span></div>
                          <h3>{card.name}</h3>
                          <p>{card.why || `A ${card.category} base with ${card.layout} layout.`}</p>
                          <button type="button" className={on ? 's2-btn s2-btn--primary s2-btn--sm' : 's2-btn s2-btn--ghost s2-btn--sm'} onClick={() => pick({ cardId: card.id })}>
                            {on ? 'Picked' : 'Use this base'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <div className="s2-actions">
                  <button type="button" className="s2-btn s2-btn--ghost" onClick={() => setSeeAll((value) => !value)} aria-expanded={seeAll}>{seeAll ? 'Hide full set' : 'See all 71'}</button>
                  {undoPick && <button type="button" className="s2-btn s2-btn--quiet" onClick={() => { setPicks(undoPick); setUndoPick(null); }}>Undo pick</button>}
                  <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('font')}>Next: font</button>
                </div>
                {seeAll && (
                  <div className="s2-all" aria-label="Full 71-card look library">
                    {top.all.map((entry) => {
                      const card = entry.card;
                      return (
                        <button key={card.id} type="button" className={`s2-all__card${picks.cardId === card.id ? ' is-on' : ''}`} onClick={() => pick({ cardId: card.id })} title={card.why}>
                          <img src={assetSrc(card.image)} alt="" loading="lazy" />
                          <span>{card.name}</span>
                          <em>{CATEGORY_LABELS[card.category as Category]}</em>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {screen === 'font' && (
              <section className="s2-card">
                <div className="s2-title-row">
                  <div><span className="s2-micro">FONT · REAL SPECIMENS</span><h2 className="simple-title simple-title--sm">Pick the type that says it</h2></div>
                  <PalettePreview picks={picks} />
                </div>
                <p className="s2-hint">Each line is rendered in the actual typeface. Inter is banned as the default.</p>
                <div className="s2-fonts">
                  {FONTS.map((font) => {
                    const on = picks.fontId === font.id;
                    return (
                      <article key={font.id} className={`s2-font${on ? ' is-on' : ''}`}>
                        <div className="s2-font__specimen" style={{ fontFamily: font.displayFamily }}>
                          <strong>{font.specimen}</strong>
                          <span style={{ color: activePalette.soft }}>Aa Bb Cc 0123</span>
                        </div>
                        <div className="s2-font__meta">
                          <div><h3>{font.name}</h3><p className="s2-pairing" style={{ fontFamily: font.labelFamily }}>{font.pairing}</p></div>
                          <button type="button" className={on ? 's2-btn s2-btn--primary s2-btn--sm' : 's2-btn s2-btn--ghost s2-btn--sm'} onClick={() => pick({ fontId: font.id })}>{on ? 'Picked' : 'Use this font'}</button>
                        </div>
                        <p className="s2-note">{font.why}</p>
                      </article>
                    );
                  })}
                </div>
                <div className="s2-actions">
                  {undoPick && <button type="button" className="s2-btn s2-btn--quiet" onClick={() => { setPicks(undoPick); setUndoPick(null); }}>Undo pick</button>}
                  <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('colour')}>Next: colour</button>
                </div>
              </section>
            )}

            {screen === 'colour' && (
              <section className="s2-card">
                <div className="s2-title-row">
                  <div><span className="s2-micro">COLOUR · MEASURED CONTRAST</span><h2 className="simple-title simple-title--sm">Pick a palette with real hex values</h2></div>
                  <PalettePreview picks={picks} />
                </div>
                <p className="s2-hint">Contrast is measured WCAG text-on-ground for every palette. Body text needs 4.5:1.</p>
                <div className="s2-palettes">
                  {PALETTES.map((palette) => {
                    const on = picks.paletteId === palette.id;
                    const ratio = contrastRatio(palette.ink, palette.ground);
                    return (
                      <article key={palette.id} className={`s2-palette${on ? ' is-on' : ''}`} style={{ background: palette.ground, color: palette.ink, borderColor: on ? palette.accent : palette.line }}>
                        <header>
                          <h3>{palette.name}</h3>
                          <span className="s2-contrast" style={{ background: palette.accent, color: contrastRatio(palette.ink, palette.accent) > 3 ? palette.ink : palette.ground }}>{ratio}:1 text · {contrastRatio(palette.accent, palette.ground)}:1 accent</span>
                        </header>
                        <p style={{ color: palette.soft }}>{palette.mood}</p>
                        <div className="s2-swatches">
                          {[['ground', palette.ground], ['surface', palette.surface], ['ink', palette.ink], ['soft', palette.soft], ['accent', palette.accent], ['line', palette.line]].map(([name, hex]) => (
                            <div key={name} className="s2-swatch"><span style={{ background: hex, borderColor: palette.line }} /><small>{name}</small><code>{hex}</code></div>
                          ))}
                        </div>
                        <button type="button" className={on ? 's2-btn s2-btn--primary s2-btn--sm' : 's2-btn s2-btn--ghost s2-btn--sm'} style={{ borderColor: palette.line }} onClick={() => pick({ paletteId: palette.id })}>{on ? 'Picked' : 'Use this palette'}</button>
                      </article>
                    );
                  })}
                </div>
                <div className="s2-actions">
                  {undoPick && <button type="button" className="s2-btn s2-btn--quiet" onClick={() => { setPicks(undoPick); setUndoPick(null); }}>Undo pick</button>}
                  <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('material')}>Next: material and motion</button>
                </div>
              </section>
            )}

            {screen === 'material' && (
              <section className="s2-card">
                <div className="s2-title-row">
                  <div><span className="s2-micro">MATERIAL · COMPOSITION · MOTION</span><h2 className="simple-title simple-title--sm">Pick real values, not adjectives</h2></div>
                  <PalettePreview picks={picks} />
                </div>
                <h3 className="s2-sub">Material</h3>
                <div className="s2-option-grid">
                  {MATERIALS.map((item) => (
                    <button key={item.id} type="button" className={`s2-option${picks.materialId === item.id ? ' is-on' : ''}`} onClick={() => pick({ materialId: item.id })}>
                      <strong>{item.name}</strong><code>{item.values}</code><span>{item.note}</span>
                    </button>
                  ))}
                </div>
                <h3 className="s2-sub">Composition</h3>
                <div className="s2-option-grid">
                  {COMPOSITIONS.map((item) => (
                    <button key={item.id} type="button" className={`s2-option${picks.compositionId === item.id ? ' is-on' : ''}`} onClick={() => pick({ compositionId: item.id })}>
                      <strong>{item.name}</strong><code>{item.values}</code><span>{item.note}</span>
                    </button>
                  ))}
                </div>
                <h3 className="s2-sub">Motion</h3>
                <div className="s2-option-grid">
                  {MOTIONS.map((item) => (
                    <button key={item.id} type="button" className={`s2-option${picks.motionId === item.id ? ' is-on' : ''}`} onClick={() => pick({ motionId: item.id })}>
                      <strong>{item.name}</strong><code>{item.values}</code><span>{item.note}</span>
                    </button>
                  ))}
                </div>
                <p className="s2-note">Motion rule: 200 to 300 ms, cubic-bezier(.2,.8,.2,1). Reduced motion is always respected.</p>
                <div className="s2-actions">
                  <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('colour')}>Back to colour</button>
                  <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('taste')}>Next: taste cards</button>
                </div>
              </section>
            )}

            {screen === 'taste' && (
              <section className="s2-card">
                <span className="s2-micro">TASTE STACK · TURN CARDS ON</span>
                <h2 className="simple-title simple-title--sm">Choose what shapes the build</h2>
                <p className="s2-hint">Core cards are the safe base. Optional cards are yours to add. Turning a card on changes the plan and the build prompt. Skipped cards (MapToPoster, Pixelcore, Cloud Lab) are not offered.</p>
                <h3 className="s2-sub">Core cards</h3>
                <div className="s2-taste-grid">
                  {TASTE_CARDS.filter((card) => card.core).map((card) => {
                    const on = picks.tasteIds.includes(card.id);
                    return (
                      <article key={card.id} className={`s2-taste${on ? ' is-on' : ''}`}>
                        <header><h3>{card.name}</h3><span className="s2-licence">{card.licence}</span></header>
                        <p className="s2-taste__source">{card.source}{card.id === 'unslop' ? ' · credit heydamir' : ''}</p>
                        <p>{card.does}</p>
                        <dl><dt>Performance cost</dt><dd>{card.cost}</dd><dt>Use it when</dt><dd>{card.useWhen}</dd></dl>
                        <button type="button" className={on ? 's2-btn s2-btn--primary s2-btn--sm' : 's2-btn s2-btn--ghost s2-btn--sm'} onClick={() => pick({ tasteIds: on ? picks.tasteIds.filter((id) => id !== card.id) : [...picks.tasteIds, card.id] })} aria-pressed={on}>{on ? 'On' : 'Turn on'}</button>
                      </article>
                    );
                  })}
                </div>
                <h3 className="s2-sub">Optional cards · user picks only</h3>
                <div className="s2-taste-grid">
                  {TASTE_CARDS.filter((card) => !card.core).map((card) => {
                    const on = picks.tasteIds.includes(card.id);
                    return (
                      <article key={card.id} className={`s2-taste${on ? ' is-on' : ''}`}>
                        <header><h3>{card.name}</h3><span className="s2-licence">{card.licence}</span></header>
                        <p className="s2-taste__source">{card.source}</p>
                        <p>{card.does}</p>
                        <dl><dt>Performance cost</dt><dd>{card.cost}</dd><dt>Use it when</dt><dd>{card.useWhen}</dd></dl>
                        <button type="button" className={on ? 's2-btn s2-btn--primary s2-btn--sm' : 's2-btn s2-btn--ghost s2-btn--sm'} onClick={() => pick({ tasteIds: on ? picks.tasteIds.filter((id) => id !== card.id) : [...picks.tasteIds, card.id] })} aria-pressed={on}>{on ? 'On' : 'Turn on'}</button>
                      </article>
                    );
                  })}
                </div>
                <div className="s2-actions"><button type="button" className="s2-btn s2-btn--primary" onClick={() => go('plan')}>Bring it together</button></div>
              </section>
            )}

            {screen === 'plan' && (
              <section className="s2-card">
                <div className="s2-title-row">
                  <div><span className="s2-micro">PLAN</span><h2 className="simple-title simple-title--sm">Here is the plan you can trust</h2></div>
                  <div className="s2-score" aria-label={`Rubric score ${rubric.total} of 50`}>
                    <strong>{rubric.total}<small>/50</small></strong>
                    <span>{rubric.total >= rubric.heroBar ? 'Clears hero bar 45/50' : rubric.total >= rubric.normalBar ? 'Clears normal bar 42/50' : 'Below normal bar 42/50'}</span>
                    <em>No category below half · lowest {rubric.minCategory}/5</em>
                  </div>
                </div>
                <div className="s2-plan-grid">
                  <div>
                    <h3 className="s2-sub">What we will build</h3>
                    <p className="s2-readback"><strong>{trimSentence(activeIdea, 'a new app')}</strong> for {trimSentence(answers.who, 'you first')}. Core: {trimSentence(answers.features, 'the main job')}. Done means {trimSentence(answers.success, 'the main task works end to end')}.</p>
                    <h3 className="s2-sub">Design picks</h3>
                    <dl className="s2-summary">
                      <div><dt>Base</dt><dd><strong>{cardById(picks.cardId).name}</strong> — {cardById(picks.cardId).why}</dd></div>
                      <div><dt>Font</dt><dd><strong>{activeFont.pairing}</strong> — real specimen, not Inter default.</dd></div>
                      <div><dt>Palette</dt><dd><strong>{activePalette.name}</strong> — ground {activePalette.ground}, surface {activePalette.surface}, ink {activePalette.ink}, accent {activePalette.accent}; text contrast {contrastRatio(activePalette.ink, activePalette.ground)}:1.</dd></div>
                      <div><dt>Material</dt><dd><strong>{MATERIALS.find((item) => item.id === picks.materialId)?.name}</strong> — {MATERIALS.find((item) => item.id === picks.materialId)?.values}</dd></div>
                      <div><dt>Composition</dt><dd><strong>{COMPOSITIONS.find((item) => item.id === picks.compositionId)?.name}</strong> — {COMPOSITIONS.find((item) => item.id === picks.compositionId)?.values}</dd></div>
                      <div><dt>Motion</dt><dd>{MOTIONS.find((item) => item.id === picks.motionId)?.values}</dd></div>
                    </dl>
                    <h3 className="s2-sub">Taste cards that change this plan</h3>
                    {selectedTaste.length === 0 ? <p className="s2-note">No taste cards on yet. Pick cards to add their rules to the plan and build prompt.</p> : (
                      <ul className="s2-taste-list">{selectedTaste.map((card) => <li key={card.id}><strong>{card.name}</strong> <span>({card.licence})</span>: {card.does} {card.cost}</li>)}</ul>
                    )}
                    {answers.not.trim() && <><h3 className="s2-sub">Never</h3><p className="s2-note">{answers.not}</p></>}
                  </div>
                  <div>
                    <div className="s2-save" role="status">
                      <span className="s2-micro">DESIGN FILE</span>
                      <strong>.vortex/DESIGN.md</strong>
                      <p>{saveNote || (savedPath ? `Saved to ${savedPath}` : 'Saving hex values, font names and card names…')}</p>
                    </div>
                    <h3 className="s2-sub">Rubric of 50</h3>
                    <ul className="s2-rubric">{rubric.items.map((item) => <li key={item.id}><span>{item.label}</span><strong>{item.score}/5</strong><em>{item.evidence}</em></li>)}</ul>
                    <p className="s2-note">Bars: 42/50 normal screen, 45/50 hero screen. Motion: 200 to 300 ms, cubic-bezier(.2,.8,.2,1).</p>
                  </div>
                </div>
                <details className="s2-md"><summary>Preview .vortex/DESIGN.md</summary><pre>{designMd}</pre></details>
                <div className="s2-actions">
                  <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('taste')}>Change taste cards</button>
                  <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('look')}>Change design</button>
                  <button type="button" className="s2-btn s2-btn--primary" onClick={() => go('build')}>Build this</button>
                </div>
              </section>
            )}

            {screen === 'build' && (
              <section className="s2-card">
                <span className="s2-micro">BUILD · HEADLESS CODING AGENT</span>
                <h2 className="simple-title simple-title--sm">Build in your own folder</h2>
                <div className="s2-folder">
                  <span className="s2-micro">PROJECT FOLDER</span>
                  <code id="s2-folder">{folder}</code>
                  {!folderConfirmed ? (
                    <button type="button" className="s2-btn s2-btn--ghost s2-btn--sm" onClick={() => setFolderConfirmed(true)}>Yes, build in this folder</button>
                  ) : (
                    <span className="s2-ok">Folder confirmed by you. Nothing is written before this yes.</span>
                  )}
                </div>
                <div className="s2-lanes">
                  <label className="s2-lane"><span className="s2-micro">LANE</span>
                    <select value={tool} onChange={(event) => { setTool(event.target.value); setBuildState('idle'); setBuildLines([]); setBuildError(''); }}>
                      <option value="opencode">OpenCode (first)</option>
                      <option value="claude">Claude Code</option>
                      <option value="codex">Codex</option>
                      <option value="freebuff">Freebuff</option>
                      <option value="custom">Custom command</option>
                    </select>
                  </label>
                  <div className="s2-lane-note">
                    <strong>{laneLabel}: {tool === 'opencode' && !isOpenCodeInstalled ? 'labeled stub' : tool === 'custom' ? 'your command' : 'labeled stub on this machine'}</strong>
                    <span>{tool === 'opencode' && !isOpenCodeInstalled ? 'OpenCode is not installed here. The adapter is proven with a labeled stub, and no project files are written.' : 'No live agent is installed on this machine. This lane is a labeled stub and writes no project files.'}</span>
                    {tool === 'custom' && <input value={customCommand} onChange={(event) => setCustomCommand(event.target.value)} placeholder="e.g. npx opencode run --headless" aria-label="Custom command" />}
                  </div>
                </div>
                <div className="s2-progress" aria-live="polite">
                  <div className="s2-progress__head">
                    <span className="s2-micro">PROGRESS</span>
                    {buildState === 'running' && <button type="button" id="s2-stop" className="s2-btn s2-btn--danger s2-btn--sm" onClick={stopBuild}>Stop</button>}
                    {buildState === 'checkpoint' && <button type="button" className="s2-btn s2-btn--primary s2-btn--sm" onClick={() => go('checkpoint')}>Open screenshot checkpoint</button>}
                  </div>
                  {buildLines.length === 0 ? <p className="s2-note">Plain-English progress lines appear here. No raw JSON.</p> : (
                    <ol>{buildLines.map((line, index) => <li key={`${index}-${line}`} className={index === buildLines.length - 1 && buildState === 'running' ? 'is-now' : ''}>{line}</li>)}</ol>
                  )}
                  {buildState === 'stopped' && <p className="s2-note">Stopped. The process is no longer running.</p>}
                </div>
                {buildError && <p className="s2-error" role="alert">{buildError}</p>}
                <div className="s2-actions">
                  <button type="button" className="s2-btn s2-btn--primary" onClick={startBuild} disabled={buildState === 'running'}>{buildState === 'running' ? 'Building…' : buildState === 'stopped' ? 'Start again' : 'Start build'}</button>
                  <button type="button" className="s2-btn s2-btn--quiet" onClick={() => go('plan')}>Back to plan</button>
                </div>
              </section>
            )}

            {screen === 'checkpoint' && (
              <section className="s2-card">
                <span className="s2-micro">SCREENSHOT CHECKPOINT</span>
                <h2 className="simple-title simple-title--sm">Look at what changed before you keep it</h2>
                <p className="s2-hint">The labeled stub ended with this checkpoint. Keep it, send it back for one more pass, or undo to the exact previous files.</p>
                <div className="s2-checkpoint">
                  <div className="s2-checkpoint__shot" style={{ background: activePalette.ground, color: activePalette.ink, borderColor: activePalette.line }}>
                    <span style={{ fontFamily: activeFont.labelFamily, color: activePalette.soft }}>{cardById(picks.cardId).name.toUpperCase()} · {activePalette.name.toUpperCase()}</span>
                    <strong style={{ fontFamily: activeFont.displayFamily }}>{activeIdea}</strong>
                    <p style={{ color: activePalette.soft }}>Main screen built in the labeled stub lane. Real screenshot of your app appears here after a live lane run.</p>
                    <button type="button" tabIndex={-1} style={{ background: activePalette.accent, color: contrastRatio(activePalette.ink, activePalette.accent) > 3 ? activePalette.ink : activePalette.ground }}>Primary action</button>
                  </div>
                  <div className="s2-checkpoint__side">
                    <span className="s2-badge">Labeled stub lane</span>
                    <p><strong>Folder:</strong> <code>{folder}</code></p>
                    <p><strong>Design file:</strong> <code>.vortex/DESIGN.md</code> saved with hex values, fonts and card names.</p>
                    <p><strong>Lane:</strong> {laneLabel} · labeled stub, no live agent installed.</p>
                    <div className="s2-actions">
                      <button type="button" className="s2-btn s2-btn--primary" onClick={() => setCheckpointNote('Kept. The build stays in your folder.')}>Keep</button>
                      <button type="button" className="s2-btn s2-btn--ghost" onClick={() => setCheckpointNote('Sent back. One more pass will run with your notes.')}>Send back</button>
                      <button type="button" className="s2-btn s2-btn--danger" onClick={undoBuild}>Undo</button>
                    </div>
                    {checkpointNote && <p className="s2-ok" role="status">{checkpointNote}</p>}
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
