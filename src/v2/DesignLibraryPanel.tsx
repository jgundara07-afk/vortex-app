// Slice 2 design-library browser: search, filters, previews, select and lock.
// Built from Vortex rules. No model lane ran.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, Lock, Pause, Play, Search, Volume2 } from 'lucide-react';
import {
  SLICE2_ARCHETYPE_CONTENT,
  SLICE2_BRIEFS,
  SLICE2_CATEGORIES,
  SLICE2_COUNTS,
  buildSlice2Options,
  filterSlice2Options,
  motionReducedFor,
  rankAesthetics,
  typographySpecimen,
  type Slice2Category,
} from '../designLibrary/index.ts';
import type { DesignOption } from '../designLibrary/schema.ts';
import type { DesignLibrarySelection } from '../compiler/types.ts';

type LibraryTab = Slice2Category | 'picker' | 'axes';

const TAB_LABELS: Record<LibraryTab, string> = {
  aesthetics: 'Aesthetics',
  typography: 'Typography',
  layouts: 'Layouts',
  materials: 'Materials',
  effects: 'Effects',
  motion: 'Motion',
  sound: 'Sound',
  copyVoices: 'Copy voices',
  accessibility: 'Accessibility',
  libraries: 'Library cards',
  picker: 'Material / effects picker',
  axes: 'Sound / copy / accessibility',
};

const TABS: LibraryTab[] = [...SLICE2_CATEGORIES, 'picker', 'axes'];

const PAGE_SIZE: Partial<Record<LibraryTab, number>> = {
  aesthetics: 9, typography: 4, layouts: 6, materials: 8, effects: 8, motion: 6, libraries: 8,
};

const AESTHETIC_MOOD_PALETTES: Record<string, { bg: string; ink: string; soft: string; accent: string; line: string }> = {
  calm: { bg: '#F4EFE6', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' },
  bold: { bg: '#EDE0C8', ink: '#141414', soft: '#4A4339', accent: '#C62828', line: '#C9B99D' },
  technical: { bg: '#18211F', ink: '#E7F5EF', soft: '#A7BBB2', accent: '#37D39B', line: '#2E4A42' },
  playful: { bg: '#171329', ink: '#FFF7FF', soft: '#C7B9E6', accent: '#FF4FB0', line: '#3D3160' },
  editorial: { bg: '#F4EFE5', ink: '#1C1A17', soft: '#5A5148', accent: '#8C2F1F', line: '#D4C8B8' },
  serious: { bg: '#0C1320', ink: '#E8F1FF', soft: '#9FB1CA', accent: '#38BDF8', line: '#243348' },
  warm: { bg: '#FFF3E0', ink: '#3B2A1A', soft: '#7A6652', accent: '#E07A5F', line: '#E8D5BC' },
  precise: { bg: '#F5F5F2', ink: '#111111', soft: '#5B5B58', accent: '#D7263D', line: '#D2D2CC' },
  raw: { bg: '#FFFFFF', ink: '#000000', soft: '#444444', accent: '#000000', line: '#000000' },
  nostalgic: { bg: '#E8E1D2', ink: '#2B2A27', soft: '#6B675F', accent: '#3F7A67', line: '#BFB6A2' },
  premium: { bg: '#14120F', ink: '#F6F0E5', soft: '#C4B8A4', accent: '#C9A45C', line: '#3A3328' },
  dramatic: { bg: '#1E0B12', ink: '#F7E9EA', soft: '#C6A4AA', accent: '#D9A441', line: '#4A202C' },
  natural: { bg: '#EEF0E4', ink: '#273126', soft: '#64705E', accent: '#5B7F4B', line: '#CDD3BF' },
  practical: { bg: '#F3F1EC', ink: '#1F2328', soft: '#5D646C', accent: '#2563EB', line: '#CFD3D8' },
  clear: { bg: '#F5F9FC', ink: '#122334', soft: '#577086', accent: '#0B6BCB', line: '#CBD9E5' },
  expressive: { bg: '#FBF5EA', ink: '#221A14', soft: '#6A5A4E', accent: '#E4572E', line: '#DCCDBB' },
  crafted: { bg: '#F7F1E7', ink: '#372C22', soft: '#7C6B5B', accent: '#B4653C', line: '#DECFBD' },
  friendly: { bg: '#FFF7E8', ink: '#2B2418', soft: '#786852', accent: '#F59E0B', line: '#EAD7B7' },
  rebellious: { bg: '#F5F2E8', ink: '#111111', soft: '#4F4A42', accent: '#D7263D', line: '#1A1A1A' },
  fun: { bg: '#FFF4FB', ink: '#301C3A', soft: '#7A5D8A', accent: '#E64BA0', line: '#EBCFE8' },
  sunny: { bg: '#FFF5DC', ink: '#2E2A1A', soft: '#71684A', accent: '#F26430', line: '#EAD6A7' },
  serious2: { bg: '#0C1320', ink: '#E8F1FF', soft: '#9FB1CA', accent: '#38BDF8', line: '#243348' },
};

function paletteFor(option: DesignOption) {
  const mood = option.compatibility.mood[0] ?? 'calm';
  return AESTHETIC_MOOD_PALETTES[mood] ?? AESTHETIC_MOOD_PALETTES.calm;
}

function tokenValue(option: DesignOption, key: string): string {
  const token = option.tokens.find((line) => line.toLowerCase().startsWith(`${key.toLowerCase()}:`));
  return token ? token.slice(token.indexOf(':') + 1).trim() : '';
}

const CSS_KEYS: Record<string, keyof CSSProperties> = {
  background: 'background',
  'background-image': 'backgroundImage',
  'background-size': 'backgroundSize',
  border: 'border',
  'border-radius': 'borderRadius',
  'box-shadow': 'boxShadow',
  color: 'color',
  'text-shadow': 'textShadow',
  'text-decoration': 'textDecoration',
  'text-underline-offset': 'textUnderlineOffset',
  filter: 'filter',
  'backdrop-filter': 'backdropFilter',
  'mix-blend-mode': 'mixBlendMode',
  '-webkit-text-stroke': 'WebkitTextStroke',
  transform: 'transform',
  opacity: 'opacity',
  'clip-path': 'clipPath',
  outline: 'outline',
  'outline-offset': 'outlineOffset',
};

function cssLinesToStyle(text: string): CSSProperties {
  const style: Record<string, string> = {};
  for (const rawLine of text.split(';')) {
    const line = rawLine.trim();
    const index = line.indexOf(':');
    if (index < 0) continue;
    const key = line.slice(0, index).trim().toLowerCase();
    const value = line.slice(index + 1).trim();
    const mapped = CSS_KEYS[key];
    if (mapped) style[mapped] = value;
  }
  return style as CSSProperties;
}

function materialStyle(option: DesignOption): CSSProperties {
  return cssLinesToStyle(option.tokens.filter((line) => CSS_KEYS[line.split(':')[0]?.trim().toLowerCase()] !== undefined).join('; '));
}

function effectStyle(option: DesignOption): CSSProperties {
  const recipe = tokenValue(option, 'recipe');
  return cssLinesToStyle(recipe);
}

function normalizeTab(value: string | undefined): LibraryTab {
  return value && (TABS as string[]).includes(value) ? (value as LibraryTab) : 'aesthetics';
}

function playSoundRecipe(option: DesignOption): string {
  const waveform = tokenValue(option, 'waveform');
  const frequency = Number(tokenValue(option, 'frequency').replace(/[^0-9.]/g, '')) || 0;
  const duration = Number(tokenValue(option, 'duration').replace(/[^0-9.]/g, '')) || 0;
  const gain = Number(tokenValue(option, 'gain')) || 0.15;
  if (waveform === 'silent' || !frequency || !duration) return 'Silent default: no audio plays. Every state has a text label.';
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return 'Audio preview is not available here; the synthesis recipe stays visible.';
    const audio = new Ctor();
    const osc = audio.createOscillator();
    const volume = audio.createGain();
    const type = waveform === 'square' || waveform === 'triangle' || waveform === 'sawtooth' ? waveform : 'sine';
    osc.type = type;
    osc.frequency.value = frequency;
    volume.gain.setValueAtTime(0, audio.currentTime);
    volume.gain.linearRampToValueAtTime(gain, audio.currentTime + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration / 1000);
    osc.connect(volume);
    volume.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + duration / 1000 + 0.02);
    window.setTimeout(() => { void audio.close().catch(() => undefined); }, duration + 80);
    return `Playing ${waveform} at ${frequency}Hz for ${duration}ms.`;
  } catch {
    return 'Audio preview is blocked in this browser; the synthesis recipe stays visible.';
  }
}

function BookingContent({ compact = false }: { compact?: boolean }) {
  return (
    <>
      <span className="dl-booking__brand">{SLICE2_ARCHETYPE_CONTENT.brand}</span>
      <strong className="dl-booking__service">{SLICE2_ARCHETYPE_CONTENT.service}</strong>
      {!compact && <span className="dl-booking__meta">{SLICE2_ARCHETYPE_CONTENT.time} · {SLICE2_ARCHETYPE_CONTENT.price}</span>}
      <span className="dl-booking__action">{SLICE2_ARCHETYPE_CONTENT.action}</span>
    </>
  );
}

function OptionVisual({ option }: { option: DesignOption }) {
  if (option.category === 'aesthetics') {
    const palette = paletteFor(option);
    const geometry = tokenValue(option, 'geometry');
    const texture = tokenValue(option, 'texture');
    const radius = geometry === 'hard' ? 3 : geometry === 'soft' ? 14 : 8;
    const bg = texture === 'textured' && geometry === 'hard'
      ? `repeating-linear-gradient(0deg, ${palette.bg} 0 6px, ${palette.line} 6px 8px)`
      : texture === 'glossy'
        ? `radial-gradient(circle at 25% 10%, ${palette.accent}33, transparent 55%), linear-gradient(135deg, ${palette.bg}, ${palette.line})`
        : palette.bg;
    return (
      <div className="dl-booking dl-booking--aesthetic" style={{ background: bg, color: palette.ink, borderColor: palette.line, borderRadius: radius }} data-archetype="calm-booking">
        <div style={{ background: palette.bg, border: `1px solid ${palette.line}`, borderRadius: radius, padding: 10, display: 'grid', gap: 4 }}>
          <BookingContent />
        </div>
      </div>
    );
  }
  if (option.category === 'typography') {
    const specimen = typographySpecimen(option.id)!;
    return (
      <div className="dl-type-specimen" data-archetype="calm-booking" data-specimen="display-body-label">
        <div className="dl-type-specimen__label" style={{ fontFamily: specimen.labelStack, fontSize: specimen.labelSizePx, letterSpacing: specimen.letterSpacing, lineHeight: 1.2 }}>
          {SLICE2_ARCHETYPE_CONTENT.brand} · {SLICE2_ARCHETYPE_CONTENT.action}
        </div>
        <div className="dl-type-specimen__display" style={{ fontFamily: specimen.displayStack, fontSize: specimen.displaySizePx, lineHeight: 1.08, letterSpacing: specimen.letterSpacing }}>
          {SLICE2_ARCHETYPE_CONTENT.service}
        </div>
        <div className="dl-type-specimen__body" style={{ fontFamily: specimen.bodyStack, fontSize: specimen.bodySizePx, lineHeight: specimen.lineHeight }}>
          {SLICE2_ARCHETYPE_CONTENT.time} · {SLICE2_ARCHETYPE_CONTENT.price} — {SLICE2_ARCHETYPE_CONTENT.brand}
        </div>
        <div className="dl-type-specimen__meta">
          <span>{specimen.displayFont} display / {specimen.bodyFont} body / {specimen.labelFont} label</span>
          <span>{specimen.licence} · Loading {specimen.loadingCost} · Numeric: {specimen.numeric}</span>
        </div>
      </div>
    );
  }
  if (option.category === 'layouts') {
    const structure = tokenValue(option, 'structure') || option.id.split(':')[1];
    return (
      <div className="dl-layout" data-structure={structure} data-archetype="calm-booking" aria-label={`${option.name} layout preview on calm-booking`}>
        <span className="dl-layout__head">{SLICE2_ARCHETYPE_CONTENT.brand}</span>
        <span className="dl-layout__side">{SLICE2_ARCHETYPE_CONTENT.service}</span>
        <span className="dl-layout__main">{SLICE2_ARCHETYPE_CONTENT.time} · {SLICE2_ARCHETYPE_CONTENT.price}</span>
        <span className="dl-layout__action">{SLICE2_ARCHETYPE_CONTENT.action}</span>
      </div>
    );
  }
  if (option.category === 'materials') {
    return (
      <div className="dl-material" style={materialStyle(option)} data-archetype="calm-booking">
        <span className="dl-material__chip">A</span>
        <span className="dl-material__text">{SLICE2_ARCHETYPE_CONTENT.brand} · {SLICE2_ARCHETYPE_CONTENT.service} · {SLICE2_ARCHETYPE_CONTENT.action}</span>
      </div>
    );
  }
  if (option.category === 'effects') {
    return (
      <div className="dl-effect" data-archetype="calm-booking">
        <div className="dl-effect__sample" style={effectStyle(option)}>
          <span>{SLICE2_ARCHETYPE_CONTENT.brand}</span>
          <strong>{SLICE2_ARCHETYPE_CONTENT.service}</strong>
          <span>{SLICE2_ARCHETYPE_CONTENT.action}</span>
        </div>
      </div>
    );
  }
  if (option.category === 'motion') {
    const reduced = motionReducedFor(option);
    return (
      <div className="dl-motion-card" data-archetype="calm-booking">
        <span className="dl-pill">{tokenValue(option, 'duration')}</span>
        <span className="dl-pill">{tokenValue(option, 'property')}</span>
        <strong>{SLICE2_ARCHETYPE_CONTENT.service} · {SLICE2_ARCHETYPE_CONTENT.time}</strong>
        <span className="dl-motion-card__static">Reduced motion: {reduced?.staticLabel}</span>
      </div>
    );
  }
  if (option.category === 'sound') {
    return (
      <div className="dl-sound" data-archetype="calm-booking">
        <span className="dl-pill">{tokenValue(option, 'waveform')}</span>
        <span className="dl-pill">{tokenValue(option, 'frequency') || 'silent'}</span>
        <span className="dl-pill">{tokenValue(option, 'duration') || '0ms'}</span>
        <span className="dl-sound__event">{SLICE2_ARCHETYPE_CONTENT.action} cue: {tokenValue(option, 'event')}</span>
      </div>
    );
  }
  if (option.category === 'copyVoices') {
    return (
      <div className="dl-copy" data-archetype="calm-booking">
        <strong>{tokenValue(option, 'headline')}</strong>
        <span className="dl-copy__row"><span className="dl-copy__button">{tokenValue(option, 'button')}</span><span>{tokenValue(option, 'max words')} words max</span></span>
        <em>{tokenValue(option, 'error')}</em>
      </div>
    );
  }
  if (option.category === 'accessibility') {
    return (
      <div className="dl-access" data-archetype="calm-booking">
        <span className="dl-pill">{tokenValue(option, 'target')}</span>
        <span className="dl-pill">{tokenValue(option, 'cost')}</span>
        <p>{tokenValue(option, 'rule')}</p>
      </div>
    );
  }
  return (
    <div className="dl-library" data-archetype="calm-booking">
      <span className="dl-pill">Authored card</span>
      <span className="dl-pill">Rights clear</span>
      <span className="dl-pill">{tokenValue(option, 'cost')}</span>
      <p>{option.implementation}</p>
    </div>
  );
}

function OptionCard({
  option,
  selected,
  locked,
  onToggleSelect,
  onToggleLock,
  compact = false,
  onPreviewMotion,
  onPlaySound,
  soundNote,
}: {
  option: DesignOption;
  selected: boolean;
  locked: boolean;
  onToggleSelect: (option: DesignOption) => void;
  onToggleLock: (option: DesignOption) => void;
  compact?: boolean;
  onPreviewMotion?: (option: DesignOption) => void;
  onPlaySound?: (option: DesignOption) => void;
  soundNote?: string;
}) {
  return (
    <article className={`dl-card${selected ? ' is-selected' : ''}${locked ? ' is-locked' : ''}`} data-option-id={option.id} data-category={option.category}>
      <header className="dl-card__head">
        <h3>{option.name}</h3>
        <span className="dl-pill">{option.compatibility.performanceCost}</span>
      </header>
      <div className="dl-card__preview"><OptionVisual option={option} /></div>
      <p className="dl-card__trait">{option.distinctTrait}</p>
      {!compact && (
        <p className="dl-card__neighbor"><strong>Nearest neighbor:</strong> {option.nearestNeighbor.difference}</p>
      )}
      {option.category === 'sound' && onPlaySound && (
        <div className="dl-card__sound">
          <button
            type="button"
            className="s0-btn s0-btn--ghost s0-btn--sm"
            data-sound-play={option.id}
            disabled={tokenValue(option, 'waveform') === 'silent'}
            onClick={() => onPlaySound(option)}
          >
            <Volume2 size={14} aria-hidden="true" /> {tokenValue(option, 'waveform') === 'silent' ? 'Silent default' : 'Play sample'}
          </button>
          {soundNote && option.id.includes('soft-click') && <span className="dl-note">{soundNote}</span>}
        </div>
      )}
      <div className="dl-card__actions">
        <button
          type="button"
          className={`s0-btn s0-btn--sm ${selected ? 's0-btn--primary' : 's0-btn--ghost'}`}
          data-select-option={option.id}
          aria-pressed={selected}
          disabled={locked && selected}
          onClick={() => onToggleSelect(option)}
        >
          {selected && <Check size={14} aria-hidden="true" />} {selected ? 'Selected' : 'Select'}
        </button>
        <button
          type="button"
          className={`s0-btn s0-btn--sm ${locked ? 's0-btn--primary' : 's0-btn--ghost'}`}
          data-lock-option={option.id}
          aria-pressed={locked}
          onClick={() => onToggleLock(option)}
        >
          <Lock size={14} aria-hidden="true" /> {locked ? 'Locked' : 'Lock'}
        </button>
        {option.category === 'motion' && onPreviewMotion && (
          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-motion-select={option.id} onClick={() => onPreviewMotion(option)}>
            Preview motion
          </button>
        )}
      </div>
      {!compact && (
        <details className="dl-card__details">
          <summary>Quality gate, tokens and compatibility</summary>
          <ul className="dl-tokens">
            {option.tokens.map((token, index) => <li key={index}>{token}</li>)}
          </ul>
          <p><strong>Use when:</strong> {option.whenToUse}</p>
          <p><strong>Compatibility:</strong> {option.compatibility.mood.join(', ')} · {option.compatibility.platform.join(', ')} · {option.compatibility.productTypes.join(', ')}</p>
          <p><strong>Conflicts and repair:</strong> {option.conflicts.bans.join(', ') || 'none'} · {option.conflicts.repair}</p>
          <p><strong>Implementation:</strong> {option.implementation}</p>
          <p><strong>Verification:</strong> {option.verification}</p>
          <p><strong>Accessibility:</strong> {option.accessibility}</p>
          <p><strong>Performance:</strong> {option.performance.note} Fallback: {option.performance.fallback}</p>
          <p><strong>Rights:</strong> {option.rights.licence} {option.rights.allowedUse}</p>
          <p><strong>Preview:</strong> {option.preview.kind} · archetype {option.preview.archetype} · {option.preview.asset}</p>
        </details>
      )}
    </article>
  );
}

function MotionStage({ option, playing, reduced, onPlayToggle, onReducedToggle }: {
  option: DesignOption;
  playing: boolean;
  reduced: boolean;
  onPlayToggle: () => void;
  onReducedToggle: () => void;
}) {
  const reducedView = motionReducedFor(option);
  const duration = tokenValue(option, 'duration');
  const easing = tokenValue(option, 'easing');
  const state = reduced ? 'reduced' : playing ? 'playing' : 'paused';
  const style = {
    '--dl-dur': duration,
    '--dl-ease': easing,
  } as CSSProperties;
  return (
    <div className="dl-motion-stage" data-testid="motion-stage" data-motion-state={state} data-motion-option={option.id}>
      <div className="dl-motion-stage__head">
        <div>
          <h3 className="s0-sub">Motion preview on {option.preview.archetype}</h3>
          <p className="s0-note"><strong>{option.name}</strong> · {duration} · {easing} · {tokenValue(option, 'property')}</p>
        </div>
        <div className="dl-motion-stage__controls">
          <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-motion-play onClick={onPlayToggle}>
            {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />} {playing ? 'Pause motion' : 'Play motion'}
          </button>
          <button type="button" className={`s0-btn s0-btn--sm ${reduced ? 's0-btn--primary' : 's0-btn--ghost'}`} data-motion-reduced aria-pressed={reduced} onClick={onReducedToggle}>
            Reduced motion: {reduced ? 'on' : 'off'}
          </button>
        </div>
      </div>
      <div className="dl-motion-stage__body">
        <div className={`dl-motion-demo${state === 'playing' ? ' is-playing' : ''}${state === 'reduced' ? ' is-reduced' : ''}`} style={style} data-testid="motion-demo">
          <span className="dl-booking__brand">{SLICE2_ARCHETYPE_CONTENT.brand}</span>
          <strong>{SLICE2_ARCHETYPE_CONTENT.service}</strong>
          <span>{SLICE2_ARCHETYPE_CONTENT.time} · {SLICE2_ARCHETYPE_CONTENT.price}</span>
          <span className="dl-booking__action">{SLICE2_ARCHETYPE_CONTENT.action}</span>
        </div>
        <div className="dl-motion-stage__status" data-testid="motion-status">
          {state === 'reduced' ? (
            <><strong>Reduced motion static equivalent:</strong> {reducedView?.staticLabel}. {reducedView?.finalState}</>
          ) : state === 'playing' ? (
            <><strong>Playing:</strong> {option.name} moves the {tokenValue(option, 'property')} over {duration}.</>
          ) : (
            <><strong>Paused:</strong> final frame. Static fallback stays available: {reducedView?.staticLabel}.</>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DesignLibraryPanel({
  initialTab,
  selections,
  onToggleSelect,
  onToggleLock,
  onClearSelections,
}: {
  initialTab?: string;
  selections: DesignLibrarySelection[];
  onToggleSelect: (option: DesignOption) => void;
  onToggleLock: (option: DesignOption) => void;
  onClearSelections: () => void;
}) {
  const [tab, setTab] = useState<LibraryTab>(() => normalizeTab(initialTab));
  const [query, setQuery] = useState('');
  const [mood, setMood] = useState('');
  const [performance, setPerformance] = useState('');
  const [page, setPage] = useState(0);
  const [briefId, setBriefId] = useState(SLICE2_BRIEFS[0].id);
  const [motionId, setMotionId] = useState('motion:slide-up');
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [soundNote, setSoundNote] = useState('');
  const allOptions = useMemo(() => buildSlice2Options(), []);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  const activeCategories: Slice2Category[] = tab === 'picker' ? ['materials', 'effects'] : tab === 'axes' ? ['sound', 'copyVoices', 'accessibility'] : [tab];
  const activeKey = activeCategories.join(',');
  const activeOptions = useMemo(() => allOptions.filter((option) => activeCategories.includes(option.category as Slice2Category)), [allOptions, activeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const moodChoices = useMemo(() => [...new Set(activeOptions.flatMap((option) => option.compatibility.mood))].sort(), [activeOptions]);
  const pageSize = PAGE_SIZE[tab] ?? 9;
  const performanceFilter = performance === 'low' || performance === 'medium' || performance === 'high' ? performance : undefined;

  const sections = useMemo(
    () => activeCategories.map((category) => ({
      category,
      options: filterSlice2Options(category, { query, mood: mood || undefined, performance: performanceFilter }),
    })),
    [activeKey, query, mood, performanceFilter], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    setPage(0);
  }, [tab, query, mood, performance]);

  const selectedIds = new Set(selections.map((item) => item.id));
  const lockedIds = new Set(selections.filter((item) => item.locked).map((item) => item.id));
  const lockedCount = selections.filter((item) => item.locked).length;
  const motionOption = allOptions.find((option) => option.id === motionId && option.category === 'motion') ?? allOptions.find((option) => option.id === 'motion:slide-up')!;
  const brief = SLICE2_BRIEFS.find((item) => item.id === briefId) ?? SLICE2_BRIEFS[0];
  const briefRanking = useMemo(() => rankAesthetics(brief.brief, { bans: brief.bans, limit: 3 }), [brief]);
  const firstSection = sections[0];
  const totalHits = sections.reduce((sum, section) => sum + section.options.length, 0);
  const pageCount = Math.max(1, Math.ceil((firstSection?.options.length ?? 0) / pageSize));
  const isCombined = tab === 'picker' || tab === 'axes';

  function chooseTab(next: LibraryTab) {
    setTab(next);
    setQuery('');
    setMood('');
    setPerformance('');
    setPage(0);
  }

  function handlePlaySound(option: DesignOption) {
    setSoundNote(playSoundRecipe(option));
  }

  function previewFor(category: Slice2Category): DesignOption[] {
    const source = sections.find((section) => section.category === category)?.options ?? [];
    if (isCombined) return source.slice(0, tab === 'axes' ? 2 : 6);
    return source.slice(page * pageSize, (page + 1) * pageSize);
  }

  return (
    <section className="s0-card dl-panel" data-testid="design-library" data-library-tab={tab}>
      <div className="dl-panel__head">
        <div>
          <h2 className="s0-h2">Design library</h2>
          <p className="s0-hint">Canonical options with a preview on the same calm-booking archetype, a distinct trait and a nearest-neighbor difference. Select or lock an option; it compiles into the plan, DesignGraph and prompt.</p>
        </div>
        <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => { window.scrollTo({ top: 0, behavior: 'auto' }); listTopRef.current?.focus(); }}>Back to top</button>
      </div>

      <div className="dl-tabs" role="tablist" aria-label="Design library categories">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            data-tab={item}
            className={`dl-tab${tab === item ? ' is-on' : ''}`}
            onClick={() => chooseTab(item)}
          >
            {TAB_LABELS[item]}
            <span>{item in SLICE2_COUNTS ? `${SLICE2_COUNTS[item as Slice2Category]}` : 'mixed'}</span>
          </button>
        ))}
      </div>

      <div className="dl-controls" ref={listTopRef} tabIndex={-1}>
        <label className="dl-search">
          <Search size={15} aria-hidden="true" />
          <span className="v2-sr">Search this category</span>
          <input
            type="search"
            data-testid="library-search"
            placeholder="Search name, trait, token or mood"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="dl-select">
          <span className="s0-meta">Mood</span>
          <select data-testid="library-mood" value={mood} onChange={(event) => setMood(event.target.value)}>
            <option value="">All moods</option>
            {moodChoices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
          </select>
        </label>
        <label className="dl-select">
          <span className="s0-meta">Performance</span>
          <select data-testid="library-performance" value={performance} onChange={(event) => setPerformance(event.target.value)}>
            <option value="">Any cost</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <span className="dl-count" data-testid="library-count">
          {isCombined
            ? `${totalHits} matches in ${sections.length} categories`
            : `${totalHits} ${totalHits === 1 ? 'option' : 'options'} · showing ${firstSection && firstSection.options.length > 0 ? page * pageSize + 1 : 0}–${firstSection ? Math.min(firstSection.options.length, (page + 1) * pageSize) : 0}`}
        </span>
      </div>

      <div className="dl-selection-bar" data-testid="library-selection-bar">
        <span data-testid="library-selected-count"><strong>{selections.length}</strong> selected, <strong>{lockedCount}</strong> locked</span>
        {selections.map((item) => (
          <span key={item.id} className="dl-chip" data-selected-option={item.id}>
            {item.locked && <Lock size={11} aria-hidden="true" />} {item.name}
          </span>
        ))}
        {selections.length > 0 && <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="library-clear" onClick={onClearSelections}>Clear selections</button>}
      </div>
      <p className="s0-note">Library truth after Slice 2: 289 quality-gated options across 10 categories. Palettes stay 13 raw / 0 quality-gated until Slice 4; references stay text-only until Slice 3; components and imagery stay 0 until Slice 6.</p>

      {tab === 'aesthetics' && (
        <div className="dl-brief" data-testid="brief-ranking">
          <label className="dl-select">
            <span className="s0-meta">Brief ranker check</span>
            <select value={briefId} onChange={(event) => setBriefId(event.target.value as typeof briefId)}>
              {SLICE2_BRIEFS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <p className="s0-note">
            <strong>“{brief.brief}”</strong> with bans: {brief.bans.join(', ')}. Top 3: {briefRanking.map((row) => `${row.option.name} (${row.score})`).join(' · ')}. No banned direction appears.
          </p>
        </div>
      )}

      {tab === 'motion' && (
        <MotionStage
          option={motionOption}
          playing={playing}
          reduced={reduced}
          onPlayToggle={() => setPlaying((value) => !value)}
          onReducedToggle={() => setReduced((value) => !value)}
        />
      )}

      {isCombined ? (
        <div className={`dl-sections${tab === 'axes' ? ' dl-sections--axes' : ''}`}>
          {activeCategories.map((category) => {
            const items = previewFor(category);
            const sectionHits = sections.find((section) => section.category === category)?.options.length ?? 0;
            return (
              <div key={category} className="dl-section" data-section={category}>
                <div className="dl-section__head">
                  <h3 className="s0-sub">{TAB_LABELS[category]} <span>{sectionHits}/{SLICE2_COUNTS[category]}</span></h3>
                  <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => chooseTab(category)}>Open category</button>
                </div>
                {items.length === 0 ? (
                  <p className="s0-note">No option matches these filters. Clear the search or pick another mood.</p>
                ) : (
                  <div className="dl-grid">
                    {items.map((option) => (
                      <OptionCard
                        key={option.id}
                        option={option}
                        selected={selectedIds.has(option.id)}
                        locked={lockedIds.has(option.id)}
                        onToggleSelect={onToggleSelect}
                        onToggleLock={onToggleLock}
                        compact={tab === 'axes'}
                        onPlaySound={handlePlaySound}
                        soundNote={soundNote}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div className="dl-section" data-section={tab}>
            <div className="dl-section__head">
              <h3 className="s0-sub">{TAB_LABELS[tab]} <span>{TAB_LABELS[tab] === 'Library cards' ? '25/25 integrated' : `Showing ${(firstSection?.options.length ?? 0) > 0 ? page * pageSize + 1 : 0}–${Math.min(firstSection?.options.length ?? 0, (page + 1) * pageSize)} of ${firstSection?.options.length ?? 0}`}</span></h3>
              {tab === 'typography' && <p className="s0-note">Specimens render display, body and label sizes with real system fallback stacks, 0 KB loading cost and declared OS font licences.</p>}
              {tab === 'libraries' && <p className="s0-note">25 newly authored integration cards with clear rights. The 16 legacy taste cards and 71 legacy reference cards stay disconnected at 0 integrated.</p>}
            </div>
            {previewFor(tab).length === 0 ? (
              <p className="s0-note" data-testid="library-empty">No option matches these filters. Clear the search or pick another mood.</p>
            ) : (
              <div className="dl-grid">
                {previewFor(tab).map((option) => (
                  <OptionCard
                    key={option.id}
                    option={option}
                    selected={selectedIds.has(option.id)}
                    locked={lockedIds.has(option.id)}
                    onToggleSelect={onToggleSelect}
                    onToggleLock={onToggleLock}
                    onPreviewMotion={(picked) => { setMotionId(picked.id); setPlaying(true); setReduced(false); }}
                    onPlaySound={handlePlaySound}
                    soundNote={soundNote}
                  />
                ))}
              </div>
            )}
            {pageCount > 1 && (
              <div className="dl-pager">
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>Previous</button>
                <span className="s0-meta">Page {page + 1} of {pageCount}</span>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" disabled={page >= pageCount - 1} onClick={() => setPage((value) => value + 1)}>Next</button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
