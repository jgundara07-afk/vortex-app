// Vortex design flow: real-image aesthetic worlds first, then motion by watching, a large
// five-color selector, fine tuning by category, and a live product preview that always
// shows the same content so Jatin judges design, not copy. Every choice compiles through the
// existing compiler (palette studio, library selections, reference roles, custom composition).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { PaletteColors } from '../designLibrary/slice4Palettes.ts';
import {
  FINE_TUNE_CATEGORIES,
  IMAGERY_OPTIONS,
  aestheticById,
  designReferences,
  inspirationReferences,
  whyForAesthetic,
  filterAesthetics,
  filterFacets,
  imageryById,
  recommendAesthetics,
  textureForChoice,
  type AestheticCard,
  type AestheticFilter,
} from './data.ts';
import {
  MOTION_FAMILIES,
  motionById,
  motionCompilerTokens,
  scaledDuration,
  type MotionFamily,
} from './motions.ts';
import ColorStudio from './ColorStudio.tsx';
import { bestOnAccent, PRIMARY_ROLES } from './colors.ts';
import { ALL_OPTIONS, applyRecommendedColors, buildPatch, chooseAestheticState, chooseSoftwareState, loadState, optionFor, PREVIEW_STATES, setSoftwareRoleState, startScratchState, STORAGE_KEY, useRecommendedState, type DesignFlowPatch, type FlowState, type PreviewState } from './patch.ts';
import { filterSoftware, rankSoftware, softwareById, softwareWhy, SOFTWARE_FACETS, SOFTWARE_REFERENCES, NARROW_SOFTWARE, type SoftwareFilter } from './software.ts';
import { motionWhy, optionWhy } from './why.ts';
import './designFlow.css';

export type { DesignFlowPatch } from './patch.ts';

export interface DesignFlowProps {
  idea: string;
  answers?: Record<string, string>;
  onPatch: (patch: DesignFlowPatch) => void;
  onApply: (patch: DesignFlowPatch) => void;
  onOpenLibrary?: () => void;
}


/* ---------------- preview content: identical across every change ---------------- */

function fontForText(text: string): string {
  const hay = text.toLowerCase();
  if (/mono|code|terminal|typewriter/.test(hay)) return "'JetBrains Mono', ui-monospace, monospace";
  if (/serif|book|editorial|classic|fraunces/.test(hay)) return "'Fraunces', Georgia, serif";
  if (/grotesk|display|bold|wide|poster/.test(hay)) return "'Space Grotesk', system-ui, sans-serif";
  return "'Instrument Sans', system-ui, sans-serif";
}

const TRACKS = ['Evening Tide', 'Slow Orbit', 'Quiet Signal'];

function ProductPreview({
  colors,
  card,
  motion,
  intensity,
  reduced,
  device,
  state,
  imagery,
  texture,
  compareBefore,
  playKey: _playKey,
  paused,
  changed,
  picks,
}: {
  picks?: Record<string, string>;
  colors: PaletteColors;
  card: AestheticCard;
  motion: MotionFamily;
  intensity: number;
  reduced: boolean;
  device: 'desktop' | 'phone';
  state: PreviewState;
  imagery: { image: string; name: string };
  texture: string;
  compareBefore?: { colors: PaletteColors; card: AestheticCard; label: string } | null;
  playKey: number;
  paused: boolean;
  changed: string[];
}) {
  const pickOf = (key: string) => (picks?.[key] ? optionFor(picks[key]) : undefined);
  const typePick = pickOf('typography');
  const layoutPick = pickOf('layout');
  const componentPick = pickOf('components');
  const effectPick = pickOf('effects');
  const soundPick = pickOf('sound');
  const copyPick = pickOf('copyVoice');
  const accessPick = pickOf('accessibility');
  const typeFont = typePick ? fontForText(`${typePick.id} ${typePick.name} ${typePick.trait}`) : card.fontFamily;
  const layoutVariant = layoutPick ? hashName(layoutPick.id) % 3 : 0;
  const roundComponent = componentPick ? /pill|round|soft|friendly/.test(`${componentPick.id} ${componentPick.name} ${componentPick.trait}`.toLowerCase()) : false;
  const componentRadius = roundComponent ? 999 : 6;
  const effectTexture = effectPick ? (textureForChoice({ ...effectPick, category: 'materials' }) ?? '/textures/dither.png') : '';
  const voiceLine = copyPick
    ? /playful|friendly|warm/.test(`${copyPick.id} ${copyPick.name}`.toLowerCase())
      ? 'Evening, friend. Your calm mix is ready.'
      : /direct|plain|clear|short/.test(`${copyPick.id} ${copyPick.name}`.toLowerCase())
        ? 'Calm evenings. Your mix is ready.'
        : 'Welcome back. Your calm evening mix is ready.'
    : 'Welcome back. Your calm evening mix is ready.';

  const style = {
    '--df-ground': colors.ground,
    '--df-surface': colors.surface,
    '--df-ink': colors.ink,
    '--df-accent': colors.accent,
    '--df-soft': colors.soft,
    '--df-line': colors.line,
    '--df-on-accent': bestOnAccent(colors),
    '--m-dur': `${reduced ? motion.reducedDurationMs : scaledDuration(motion, intensity)}ms`,
    '--m-ease': reduced ? 'linear' : motion.easingCss,
    '--m-dist': `${reduced ? 0 : Math.round(motion.distancePx * (0.5 + intensity / 200))}px`,
    '--m-stagger': `${reduced ? 0 : motion.staggerMs}ms`,
    '--df-radius': `${card.radius}px`,
    '--df-border': `${card.borderWidth}px`,
    fontFamily: typeFont,
    '--df-btn-radius': `${componentRadius}px`,
  } as CSSProperties;

  const panel = (side: 'after' | 'before') => {
    const palette = side === 'before' && compareBefore ? compareBefore.colors : colors;
    const look = side === 'before' && compareBefore ? compareBefore.card : card;
    const sideStyle = side === 'before'
      ? ({ ...style, '--df-ground': palette.ground, '--df-surface': palette.surface, '--df-ink': palette.ink, '--df-accent': palette.accent, '--df-soft': palette.soft, '--df-line': palette.line, '--df-on-accent': bestOnAccent(palette), fontFamily: look.fontFamily, '--df-radius': `${look.radius}px` } as CSSProperties)
      : style;
    return (
      <div
        className={`df-product df-product--${device}${side === 'after' && !compareBefore ? ` df-motion df-motion--${motion.id}` : ''}${reduced ? ' is-reduced' : ''} df-layout-v${layoutVariant}${effectPick ? ' df-has-effect' : ''}${accessPick ? ' df-product--access' : ''}${typePick ? ' df-product--typed' : ''}${roundComponent ? ' df-product--round' : ''}`}
        data-testid={side === 'after' ? 'preview-after' : 'preview-before'}
        data-motion={motion.id}
        data-layout={layoutPick?.id ?? 'default'}
        data-type={typePick?.id ?? 'default'}
        data-component={componentPick?.id ?? 'default'}
        data-material={pickOf('material')?.id ?? 'default'}
        data-effect={effectPick?.id ?? 'default'}
        data-sound={soundPick?.id ?? 'default'}
        data-copy={copyPick?.id ?? 'default'}
        data-access={accessPick?.id ?? 'default'}
        data-device={device}
        data-state={state}
        data-paused={paused ? 'true' : 'false'}
        style={sideStyle}
      >
        {side === 'after' && compareBefore && <span className="df-panel-tag">After</span>}
        {side === 'before' && <span className="df-panel-tag">Before</span>}
        <div className="df-tex" style={{ backgroundImage: `url(${texture})` }} aria-hidden="true" />
        {effectTexture && <div className="df-effect" style={{ backgroundImage: `url(${effectTexture})` }} data-testid="preview-effect" aria-hidden="true" />}
        <header className="df-product__head" data-changed={changed.includes('aesthetic') || changed.includes('colors') ? 'true' : undefined}>
          <div>
            <p className="df-product__eyebrow">Galaxy Library</p>
            <h4 data-contrast="ink-ground">Calm evenings</h4>
          </div>
          <span className="df-product__pill" data-contrast="on-accent">Evening mix</span>
        </header>
        <p className="df-product__voice" data-testid="preview-copy-voice">{voiceLine}</p>
        <div className="df-product__art" data-changed={changed.includes('imagery') ? 'true' : undefined}>
          <img src={imagery.image} alt={`${imagery.name} cover art`} data-testid="preview-image" />
          <div className="df-product__art-text">
            <strong>Evening Tide</strong>
            <span>12 tracks, 48 min</span>
          </div>
        </div>
        <div className="df-product__bar" data-changed={changed.includes('colors') ? 'true' : undefined}>
          <span className="df-product__cta" data-contrast="on-accent" role="button" aria-label="Play">Play</span>
          <span className="df-progress"><i data-contrast="accent-ground" /></span>
        </div>
        <div className="df-sound" data-testid="preview-sound" data-on={soundPick ? 'true' : 'false'} aria-label={`Sound feel: ${soundPick?.name ?? 'Silent default'}`}>
          <span><i /><i /><i /><i /></span>
          <em>{soundPick ? soundPick.name : 'Silent default'}</em>
        </div>
        {state === 'loading' && (
          <div className="df-state df-state--loading" data-testid="preview-panel-loading">
            <span className="df-skel" /><span className="df-skel" /><span className="df-skel" />
            <p data-contrast="soft-surface">Loading your library…</p>
          </div>
        )}
        {state === 'empty' && (
          <div className="df-state" data-testid="preview-panel-empty">
            <strong data-contrast="ink-surface">No saved albums yet</strong>
            <p data-contrast="soft-surface">Save one album and it will wait for you here.</p>
            <span className="df-product__ghost" data-contrast="on-accent">Browse albums</span>
          </div>
        )}
        {state === 'error' && (
          <div className="df-state" data-testid="preview-panel-error">
            <strong data-contrast="ink-surface">Could not load your library</strong>
            <p data-contrast="soft-surface">Check the connection and try again.</p>
            <span className="df-product__ghost" data-contrast="on-accent">Try again</span>
          </div>
        )}
        {state === 'success' && (
          <div className="df-state" data-testid="preview-panel-success">
            <strong data-contrast="ink-surface">Saved to your library</strong>
            <p data-contrast="soft-surface">Evening Tide is ready for tonight.</p>
          </div>
        )}
        {(state === 'default' || state === 'success') && (
          <ul className="df-tracks" data-changed={changed.includes('motion') || changed.includes('typography') ? 'true' : undefined}>
            {TRACKS.map((track, index) => (
              <li key={track} className={index === 0 ? 'is-on' : ''} style={{ animationDelay: `${index * (reduced ? 0 : motion.staggerMs)}ms` }}>
                <i aria-hidden="true" />
                <span data-contrast="ink-surface">{track}</span>
                <small data-contrast="soft-surface">{index === 0 ? 'Now playing' : `0${index + 2}:10`}</small>
              </li>
            ))}
          </ul>
        )}
        {side === 'before' && compareBefore && <span className="df-panel-note">{compareBefore.label}</span>}
        <span className="df-panel-label">{side === 'after' ? `${card.name}, ${motion.name}` : ''}</span>
      </div>
    );
  };

  if (compareBefore) {
    return (
      <div className="df-compare" data-testid="preview-compare-on">
        {panel('before')}
        {panel('after')}
      </div>
    );
  }
  return panel('after');
}

/* ---------------- motion stage: same product rows on every card ---------------- */

function MotionStage({
  motion,
  intensity,
  reduced,
  playing,
  paused,
  onPlay,
  label,
}: {
  motion: MotionFamily;
  intensity: number;
  reduced: boolean;
  playing: boolean;
  paused: boolean;
  onPlay?: () => void;
  label?: string;
}) {
  const style = {
    '--m-dur': `${reduced ? motion.reducedDurationMs : scaledDuration(motion, intensity)}ms`,
    '--m-ease': reduced ? 'linear' : motion.easingCss,
    '--m-dist': `${reduced ? 0 : Math.round(motion.distancePx * (0.5 + intensity / 200))}px`,
    '--m-stagger': `${reduced ? 0 : motion.staggerMs}ms`,
  } as CSSProperties;
  return (
    <div
      className={`df-mstage${playing ? ' is-playing' : ''}${paused ? ' is-paused' : ''}${reduced ? ' is-reduced' : ''} df-motion--${motion.id}`}
      style={style}
      data-testid={`motion-stage-${motion.id}`}
      data-motion={motion.id}
      data-animating={playing && !paused && !reduced && motion.id !== 'brutal-cut' ? 'true' : 'running'}
    >
      {label && <span className="df-mstage__label">{label}</span>}
      <div className="df-mstage__head">
        <span>Evening Tide</span>
        <i>Play</i>
      </div>
      <div className="df-mstage__row"><i />Slow Orbit<small>03:12</small></div>
      <div className="df-mstage__row"><i />Quiet Signal<small>04:05</small></div>
      <div className="df-mstage__bar"><b /></div>
      {onPlay && (
        <button type="button" className="df-mstage__btn" onClick={onPlay} data-testid={`motion-play-${motion.id}`} aria-label={`Play ${motion.name} preview`}>
          Replay
        </button>
      )}
    </div>
  );
}

/* ---------------- category visuals: authored specimens, real textures ---------------- */

function hashName(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 9973;
  return h;
}

function CategoryVisual({ category, option }: { category: string; option: { id: string; name: string; trait: string; plainEffect: string; tokens: string[] } }) {
  const h = hashName(option.id);
  if (category === 'typography') {
    const hay = `${option.id} ${option.name} ${option.trait}`.toLowerCase();
    const font = /mono|code|terminal|typewriter/.test(hay) ? "'JetBrains Mono', ui-monospace, monospace" : /serif|book|editorial|classic|fraunces/.test(hay) ? "'Fraunces', Georgia, serif" : /grotesk|display|bold|wide|poster/.test(hay) ? "'Space Grotesk', system-ui, sans-serif" : "'Instrument Sans', system-ui, sans-serif";
    return (
      <span className="df-opt-visual df-opt-visual--type" data-testid="category-visual" data-visual-kind="typography" style={{ fontFamily: font }}>
        <b style={{ fontWeight: /bold|black|heavy|display/.test(hay) ? 800 : /light|thin/.test(hay) ? 300 : 600, letterSpacing: /wide|display|bold/.test(hay) ? '0.04em' : /tight|compact/.test(hay) ? '-0.03em' : undefined }}>Calm evenings</b>
        <i>Evening Tide, Play</i>
      </span>
    );
  }
  if (category === 'layout') {
    const variant = h % 3;
    return (
      <span className="df-opt-visual df-opt-visual--layout" data-testid="category-visual" data-visual-kind="layout" data-variant={variant}>
        <i className="df-wf-bar" /><i className="df-wf-hero" />
        <span className="df-wf-row"><i /><i /><i /></span>
        <span className="df-wf-row df-wf-row--b"><i /><i /><i /><i /></span>
      </span>
    );
  }
  if (category === 'components') {
    const round = /pill|round|soft|friendly/.test(`${option.id} ${option.name} ${option.trait}`.toLowerCase());
    return (
      <span className="df-opt-visual df-opt-visual--components" data-testid="category-visual" data-visual-kind="components">
        <i className="df-wf-btn" style={{ borderRadius: round ? 999 : 6 }}>Play</i>
        <i className="df-wf-field" style={{ borderRadius: round ? 999 : 6 }}>Search</i>
        <i className="df-wf-toggle" />
      </span>
    );
  }
  if (category === 'material') {
    const texture = textureForChoice({ ...option, category: 'materials' }) ?? '/textures/paper-grain.png';
    return (
      <span className="df-opt-visual df-opt-visual--material" data-testid="category-visual" data-visual-kind="material">
        <img src={texture} alt={`${option.name} material example`} />
        <em>{texture.match(/[a-z-]+\.png/)?.[0]}</em>
      </span>
    );
  }
  if (category === 'effects') {
    const hay = `${option.id} ${option.name} ${option.trait} ${option.tokens.join(' ')}`.toLowerCase();
    const texture = /dither|noise|grainy|pixel/.test(hay) ? '/textures/dither.png' : /scan|crt|retro|glow/.test(hay) ? '/textures/scanlines.png' : /edge|shadow|depth|layer/.test(hay) ? '/textures/stone.png' : '/textures/halftone.png';
    return (
      <span className="df-opt-visual df-opt-visual--effects" data-testid="category-visual" data-visual-kind="effects" style={{ backgroundImage: `url(${texture})` }}>
        <i>Evening mix</i>
      </span>
    );
  }
  return null;
}

/* ---------------- main component ---------------- */

export default function DesignFlow({ idea, answers, onPatch, onApply, onOpenLibrary }: DesignFlowProps) {
  const signal = `${idea} ${Object.values(answers ?? {}).join(' ')}`;
  const rec = useMemo(() => recommendAesthetics(signal), [signal]);
  const topSoftwareId = useMemo(() => rankSoftware(signal)[0].item.id, [signal]);
  const [state, setState] = useState<FlowState>(() => {
    const loaded = { ...loadState(rec.recommendedId, idea), ideaKey: idea };
    if (!loaded.designReferenceId) loaded.designReferenceId = loaded.fromScratch ? '' : topSoftwareId;
    if (loaded.fromScratch && !loaded.softwareChosen) loaded.designReferenceRole = 'blank';
    return loaded;
  });
  const [history, setHistory] = useState<FlowState[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  const commit = useCallback((next: FlowState | ((prev: FlowState) => FlowState)) => {
    const prev = stateRef.current;
    const value = typeof next === 'function' ? next(prev) : next;
    if (value === prev) return;
    stateRef.current = value;
    setHistory((stack) => [...stack.slice(-24), prev]);
    setState(value);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage blocked: the flow still works for this session.
    }
    onPatch(buildPatch(state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const card = aestheticById(state.selectedAestheticId);
  const motion = motionById(state.motionId);
  const imagery = imageryById(state.imageryId);
  const materialChoice = state.categoryPicks.material ? optionFor(state.categoryPicks.material) : undefined;
  const texture = textureForChoice(materialChoice) ?? card.texture;

  /* ---------------- aesthetic browsing ---------------- */
  const [filters, setFilters] = useState<AestheticFilter>({});
  const [showFilters, setShowFilters] = useState(false);
  const [showAllSoftware, setShowAllSoftware] = useState(false);
  const [softwareFilters, setSoftwareFilters] = useState<SoftwareFilter>({});
  const [mobilePreview, setMobilePreview] = useState(false);
  const [inColors, setInColors] = useState(false);
  const [viewMode, setViewMode] = useState<'set' | 'other' | 'browse' | 'change' | 'scratch'>('set');
  const [changePart, setChangePart] = useState<string>('software');
  useEffect(() => {
    const onScroll = () => {
      const box = document.querySelector('[data-testid="five-color-selector"]')?.getBoundingClientRect();
      setInColors(Boolean(box && box.top < window.innerHeight * 0.45 && box.bottom > 260));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);
  const facets = useMemo(() => filterFacets(), []);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const sortedCards = useMemo(() => {
    const base = filters.query || filters.family || filters.mood || filters.era || filters.medium || filters.colorFamily || filters.density || filters.motionFeeling || filters.productFit
      ? filterAesthetics(filters).filter((item) => item.lane === 'inspiration')
      : rec.ordered.filter((item) => item.lane === 'inspiration');
    const rejected = new Set(state.rejectedAesthetics);
    const rank = new Map(rec.ordered.map((item, index) => [item.id, index]));
    return [...base]
      .filter((item) => !rejected.has(item.id))
      .sort((a, b) => {
        const like = Number(state.likedAesthetics.includes(b.id)) - Number(state.likedAesthetics.includes(a.id));
        if (like) return like;
        const less = Number(state.lessAesthetics.includes(a.id)) - Number(state.lessAesthetics.includes(b.id));
        if (less) return less;
        return (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99);
      });
  }, [filters, rec, state.rejectedAesthetics, state.likedAesthetics, state.lessAesthetics]);

  const rejectedSoftware = state.softwareRejected ?? [];
  const rankedSoftware = useMemo(() => rankSoftware(signal, rejectedSoftware), [signal, rejectedSoftware]);
  const rankById = useMemo(() => new Map(rankedSoftware.map((entry) => [entry.item.id, entry])), [rankedSoftware]);
  const softwareFiltersActive = Object.values(softwareFilters).some(Boolean);
  const softwareList = useMemo(() => {
    if (softwareFiltersActive) {
      return filterSoftware(softwareFilters, rejectedSoftware).map((item) => rankById.get(item.id) ?? { item, score: 0, hit: (softwareFilters.query ?? softwareFilters.company ?? softwareFilters.shape ?? '').trim().toLowerCase(), match: 'closest' as const });
    }
    if (showAllSoftware) return rankedSoftware;
    return rankedSoftware.filter((entry) => entry.item.meetsWidthStandard).slice(0, 6);
  }, [softwareFiltersActive, softwareFilters, rejectedSoftware, rankById, rankedSoftware, showAllSoftware]);

  const chooseAesthetic = (next: AestheticCard) => {
    commit((prev) => {
      const chosen = chooseAestheticState(prev, next);
      // An artistic supplement never replaces the software main. Choosing one simply turns the supplement on.
      return { ...chosen, referenceRole: next.lane === 'inspiration' ? (prev.referenceRole === 'blank' ? 'base' : prev.referenceRole) : chosen.referenceRole };
    });
  };

  const filtersActive = Boolean(filters.query || filters.family || filters.mood || filters.era || filters.medium || filters.colorFamily || filters.density || filters.motionFeeling || filters.productFit);
  const laneCards = (_lane: 'design' | 'inspiration') => sortedCards;
  const shownLaneCards = (_lane: 'design' | 'inspiration') => sortedCards;
  const designRef = softwareById(state.designReferenceId);
  const softwareActive = Boolean(state.designReferenceId) && state.designReferenceRole !== 'blank' && (!state.fromScratch || Boolean(state.softwareChosen) || state.scratchWorldChosen);

  /* ---------------- motion ---------------- */
  const [playMap, setPlayMap] = useState<Record<string, number>>({});
  const [playingId, setPlayingId] = useState<string | null>(state.motionId);
  const [paused, setPaused] = useState(false);
  const [compareId, setCompareId] = useState<string | null>(null);
  const playMotion = (id: string) => {
    setPlayingId(id);
    setPaused(false);
    setPlayMap((map) => ({ ...map, [id]: (map[id] ?? 0) + 1 }));
  };

  /* ---------------- fine tune ---------------- */
  const [activeCategory, setActiveCategory] = useState<string>('typography');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [customDraft, setCustomDraft] = useState('');
  const categoryOptions = useMemo(() => {
    const def = FINE_TUNE_CATEGORIES.find((item) => item.key === activeCategory);
    if (!def) return [];
    const q = categoryQuery.trim().toLowerCase();
    return ALL_OPTIONS
      .filter((item) => item.category === def.libraryCategory)
      .map((item) => ({ id: item.id, name: item.name, plainEffect: item.plainEffect, trait: item.distinctTrait, tokens: item.tokens ?? [] }))
      .filter((item) => !q || `${item.name} ${item.plainEffect} ${item.trait}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [activeCategory, categoryQuery]);

  /* ---------------- preview ---------------- */
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  const [previewState, setPreviewState] = useState<PreviewState>('default');
  const [compare, setCompare] = useState(false);
  const baselineCard = useRef(aestheticById(rec.recommendedId)).current;
  const baselineColors = useRef({ ...baselineCard.baseColors }).current;
  const [changed, setChanged] = useState<string[]>([]);
  useEffect(() => {
    const list: string[] = [];
    if (card.id !== baselineCard.id) list.push('aesthetic');
    if (softwareActive && state.designReferenceId !== topSoftwareId) list.push('software');
    if (state.colors.accent !== baselineColors.accent || state.colors.ground !== baselineColors.ground || state.colors.surface !== baselineColors.surface || state.colors.ink !== baselineColors.ink || state.colors.soft !== baselineColors.soft) list.push('colors');
    if (state.motionId !== 'calm-fade' || state.motionIntensity !== 50) list.push('motion');
    if (state.imageryId !== baselineCard.imageryId) list.push('imagery');
    if (state.categoryPicks.material) list.push('material');
    if (state.categoryPicks.typography) list.push('typography');
    if (state.templateName) list.push('template');
    setChanged(list);
  }, [state, card, baselineCard, baselineColors]);

  const applyPatch = () => onApply(buildPatch(state));
  const undo = () => {
    if (!history.length) return;
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setState(previous);
  };

  const lightboxCard = lightboxId ? aestheticById(lightboxId) : null;

  const isMusic = /music|library|album|song|playlist|track/.test(signal.toLowerCase());
  const setName = isMusic ? 'Calm Evening Library' : `Calm ${designRef.shapes[0] ?? 'product'} set`;
  const setWhy = isMusic
    ? `Because your prompt asks for a private music library for calm evenings, this set leads with the ${designRef.company} library layout and adds ${card.name} as a gentle visual supplement.`
    : `Because your prompt points to a ${designRef.shapes[0] ?? 'software'} product, this set leads with ${designRef.company} for screen structure and adds ${card.name} for mood and texture.`;
  const typeOption = state.categoryPicks.typography ? optionFor(state.categoryPicks.typography) : undefined;
  const layoutOption = state.categoryPicks.layout ? optionFor(state.categoryPicks.layout) : undefined;
  const materialLabel = materialChoice?.name ?? 'Paper grain';
  const supplementOn = state.referenceRole !== 'blank' && !(state.fromScratch && !state.scratchWorldChosen);
  const topEntry = rankedSoftware[0];
  const altSoftware = rankedSoftware.slice(1, 4);
  const altSupplements = sortedCards.slice(0, 3);
  const partCards: Array<{ key: string; label: string }> = [
    { key: 'software', label: 'Software design reference' }, { key: 'supplement', label: 'Artistic supplement' },
    { key: 'colors', label: 'Five colors' }, { key: 'motion', label: 'Motion' }, { key: 'material', label: 'Material' },
    { key: 'typography', label: 'Typography' }, { key: 'layout', label: 'Layout' }, { key: 'components', label: 'Components' },
    { key: 'effects', label: 'Effects' }, { key: 'imagery', label: 'Picture style' }, { key: 'sound', label: 'Sound feel' },
    { key: 'copyVoice', label: 'Copy voice' }, { key: 'accessibility', label: 'Accessibility' },
  ];

  const hero = (
    <section className="df-hero" data-testid="recommended-set">
      <p className="df-eyebrow">Recommended set</p>
      <h3 className="df-hero__name" data-testid="set-name">{setName}</h3>
      <p className="df-hero__why" data-testid="set-why">{setWhy}</p>
      <div className="df-hero__actions">
        <button type="button" className="df-btn df-btn--primary df-btn--xl" data-testid="accept-all" data-use-set="true" onClick={applyPatch}>Use this set</button>
        <button type="button" className="df-btn df-btn--ghost" data-testid="change-one-part" onClick={() => { setViewMode('change'); setChangePart('software'); }}>Change one part</button>
        <button type="button" className="df-btn df-btn--ghost" data-testid="see-other-sets" onClick={() => setViewMode('other')}>See other sets</button>
        <button type="button" className="df-btn df-btn--ghost" data-testid="path-scratch" aria-pressed={state.fromScratch} onClick={() => { setViewMode('scratch'); commit((prev) => (prev.fromScratch ? prev : startScratchState(prev))); }}>Start from scratch</button>
        {state.fromScratch && <button type="button" className="df-btn df-btn--ghost" data-testid="path-recommended" onClick={() => { setViewMode('set'); commit((prev) => useRecommendedState(prev, rec.recommendedId, topSoftwareId)); }}>Back to the recommended set</button>}
      </div>
      <p className="df-hero__note">Changed any part? The live preview updates at once. Nothing is locked until you lock it.</p>
    </section>
  );

  const partsBlock = (
    <section className="df-hero-parts" data-testid="set-parts">
      <div className="df-hero__parts">
        <article className="df-part df-part--wide" data-testid="set-part-software">
          <img src={designRef.thumb} alt={`${designRef.name}: software reference`} loading="eager" />
          <div><strong>Main screen: {designRef.name}</strong><span>{softwareWhy(topEntry, signal)}</span></div>
        </article>
        <article className="df-part df-part--wide" data-testid="set-part-supplement">
          <img src={card.thumb} alt={`${card.name}: supplement image`} loading="eager" />
          <div><strong>Artistic supplement: {card.name}</strong><span>{supplementOn ? `${card.feeling} It adds mood and texture, never layout, and it never changes your colors.` : 'Skipped. The software main and your colors still lead.'}</span></div>
        </article>
        <article className="df-part" data-testid="set-part-colors">
          <strong>Five colors</strong>
          <div className="df-part__swatches">{PRIMARY_ROLES.map((info) => <i key={info.role} style={{ background: state.colors[info.role] }} title={`${info.label}: ${state.colors[info.role]}`} />)}</div>
          <span>A calm starting palette. Switch any color, lock one, or use your own.</span>
        </article>
        <article className="df-part" data-testid="set-part-material">
          <strong>Material: {materialLabel}</strong>
          <div className="df-part__texture" style={{ backgroundImage: `url(${texture})` }} />
          <span>A tactile surface on cards and panels. It changes the preview texture.</span>
        </article>
        <article className="df-part" data-testid="set-part-motion">
          <strong>Motion: {motion.name}</strong>
          <div className={`df-hero-motion df-motion--${motion.id}${state.reducedMotion ? ' is-reduced' : ''}`} aria-hidden="true"><i /><i /><i /></div>
          <span>{motion.feeling} It eases tracks and controls in the live preview.</span>
        </article>
        <article className="df-part" data-testid="set-part-type">
          <strong>Type: {typeOption?.name ?? 'Editorial serif headings'}</strong>
          <div className="df-part__specimen" style={{ fontFamily: typeOption ? fontForText(`${typeOption.id} ${typeOption.name}`) : card.fontFamily }}>Calm evenings</div>
          <span>Headings and body text in the preview use this type style.</span>
        </article>
        <article className="df-part" data-testid="set-part-layout">
          <strong>Layout: {layoutOption?.name ?? 'Library first with player below'}</strong>
          <div className="df-part__wire" aria-hidden="true"><i /><i /><i /><b /></div>
          <span>{layoutOption?.plainEffect ?? 'Album art leads, then tracks, with playback always close.'}</span>
        </article>
      </div>
    </section>
  );

  const changePanel = (
    <section className="df-change" data-testid="change-panel">
      <div className="df-section__head">
        <h3>Change one part</h3>
        <p>Pick one part to change. Every other choice stays as it is.</p>
      </div>
      <div className="df-cat-chips" role="tablist" aria-label="Part to change">
        {partCards.map((part) => (
          <button key={part.key} type="button" role="tab" aria-selected={changePart === part.key} className={`df-chip${changePart === part.key ? ' is-on' : ''}`} data-testid={`change-part-${part.key}`} onClick={() => setChangePart(part.key)}>{part.label}</button>
        ))}
      </div>
      {changePart === 'software' && (
        <div className="df-part-grid" data-testid="change-software-options">
          {rankedSoftware.filter((entry) => entry.item.meetsWidthStandard).slice(0, 4).map((entry) => {
            const item = entry.item;
            const on = state.designReferenceId === item.id && state.designReferenceRole === 'base';
            return (
              <button key={item.id} type="button" className={`df-pick${on ? ' is-selected' : ''}`} data-testid="change-software-option" data-software-id={item.id} onClick={() => commit((prev) => chooseSoftwareState(prev, item))}>
                <img src={item.thumb} alt={`${item.name} screen`} loading="lazy" />
                <strong>{item.name}</strong>
                <span>{softwareWhy(entry, signal)}</span>
              </button>
            );
          })}
        </div>
      )}
      {changePart === 'supplement' && (
        <div className="df-part-grid" data-testid="change-supplement-options">
          {sortedCards.slice(0, 4).map((item) => {
            const on = state.selectedAestheticId === item.id && supplementOn;
            return (
              <button key={item.id} type="button" className={`df-pick${on ? ' is-selected' : ''}`} data-testid="change-supplement-option" data-aesthetic-id={item.id} onClick={() => chooseAesthetic(item)}>
                <img src={item.thumb} alt={`${item.name} supplement`} loading="lazy" />
                <strong>{item.name}</strong>
                <span>{whyForAesthetic(item, signal)}</span>
              </button>
            );
          })}
        </div>
      )}
      {changePart === 'colors' && (
        <div className="df-part-colors">
          <div className="df-colors-big">{PRIMARY_ROLES.map((info) => <span key={info.role}><i style={{ background: state.colors[info.role] }} /><b>{info.label}</b><em>{state.colors[info.role]}</em></span>)}</div>
          <p className="df-note">Your five colors, shown large. Change any one in the five-colour selector below, or use this starting palette.</p>
          {state.colorSource !== 'aesthetic' && <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="change-use-recommended-colors" onClick={() => commit((prev) => applyRecommendedColors(prev, card))}>Use the starting palette</button>}
        </div>
      )}
      {changePart === 'motion' && (
        <div className="df-part-grid df-part-grid--motion">
          {MOTION_FAMILIES.slice(0, 4).map((item) => (
            <button key={item.id} type="button" className={`df-pick${state.motionId === item.id ? ' is-selected' : ''}`} data-testid="change-motion-option" data-motion-id={item.id} onClick={() => { commit((prev) => ({ ...prev, motionId: item.id })); playMotion(item.id); }}>
              <MotionStage motion={item} intensity={item.intensityDefault} reduced={state.reducedMotion} playing={state.motionId === item.id || playingId === item.id} paused={paused} />
              <strong>{item.name}</strong>
              <span>{motionWhy(item.id, signal)}</span>
            </button>
          ))}
        </div>
      )}
      {changePart === 'imagery' && (
        <div className="df-part-grid">
          {IMAGERY_OPTIONS.slice(0, 4).map((option) => (
            <button key={option.id} type="button" className={`df-pick${state.imageryId === option.id ? ' is-selected' : ''}`} data-testid="change-imagery-option" data-imagery-id={option.id} onClick={() => commit((prev) => ({ ...prev, imageryId: option.id }))}>
              <img src={option.image} alt={`${option.name} picture`} loading="lazy" />
              <strong>{option.name}</strong>
              <span>{option.description}</span>
            </button>
          ))}
        </div>
      )}
      {['typography', 'layout', 'components', 'material', 'effects', 'sound', 'copyVoice', 'accessibility'].includes(changePart) && (() => {
        const def = FINE_TUNE_CATEGORIES.find((item) => item.key === changePart);
        const options = def ? ALL_OPTIONS.filter((item) => item.category === def.libraryCategory).slice(0, 4).map((item) => ({ id: item.id, name: item.name, plainEffect: item.plainEffect, trait: item.distinctTrait, tokens: item.tokens ?? [] })) : [];
        return (
          <div className="df-part-grid">
            {options.map((option) => {
              const on = state.categoryPicks[changePart] === option.id;
              return (
                <button key={option.id} type="button" className={`df-pick${on ? ' is-selected' : ''}`} data-testid={`change-option-${changePart}`} data-option-id={option.id} onClick={() => commit((prev) => ({ ...prev, categoryPicks: { ...prev.categoryPicks, [changePart]: option.id }, categoryCustom: { ...prev.categoryCustom, [changePart]: '' } }))}>
                  {['typography', 'layout', 'components', 'material', 'effects'].includes(changePart) && <CategoryVisual category={changePart} option={option} />}
                  <strong>{option.name}</strong>
                  <span>{optionWhy(option, signal)}</span>
                </button>
              );
            })}
          </div>
        );
      })()}
      <div className="df-hero__actions">
        <button type="button" className="df-btn df-btn--primary" data-testid="accept-all" data-use-set="true" onClick={applyPatch}>Use this set</button>
        <button type="button" className="df-btn df-btn--ghost" data-testid="change-back" onClick={() => setViewMode(state.fromScratch ? 'scratch' : 'set')}>{state.fromScratch ? 'Back to from scratch' : 'Back to the set'}</button>
      </div>
    </section>
  );

  const otherSets = (
    <section className="df-other" data-testid="other-sets">
      <div className="df-section__head">
        <h3>Other complete sets</h3>
        <p>Each one is ready to use as it is. Pick a different main screen and supplement together.</p>
      </div>
      <div className="df-other__grid">
        {altSoftware.map((entry, index) => {
          const item = entry.item;
          const sup = altSupplements[index] ?? card;
          return (
            <article key={item.id} className="df-pick df-other__card" data-testid="other-set-card">
              <div className="df-other__pics"><img src={item.thumb} alt={`${item.name} screen`} loading="lazy" /><img src={sup.thumb} alt={`${sup.name} supplement`} loading="lazy" /></div>
              <strong>{item.name} with {sup.name}</strong>
              <span>{softwareWhy(entry, signal)} {whyForAesthetic(sup, signal)}</span>
              <div className="df-other__swatches">{PRIMARY_ROLES.map((info) => <i key={info.role} style={{ background: sup.baseColors[info.role] }} title={`${info.label}: ${sup.baseColors[info.role]}`} />)}</div>
              <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="other-set-use" onClick={() => {
                commit((prev) => {
                  const next = chooseSoftwareState(prev, item);
                  const withSup = chooseAestheticState(next, sup);
                  return { ...withSup, referenceRole: 'base' };
                });
                setViewMode('set');
              }}>Use this set</button>
            </article>
          );
        })}
      </div>
      <div className="df-hero__actions">
        <button type="button" className="df-btn df-btn--ghost" data-testid="other-back" onClick={() => setViewMode('set')}>Back to the recommended set</button>
        <button type="button" className="df-btn df-btn--ghost" data-testid="other-browse" onClick={() => { setViewMode('browse'); setShowFilters(true); }}>Browse all references</button>
      </div>
    </section>
  );

  const scratchHub = (
    <section className="df-scratch" data-testid="scratch-hub">
      <div className="df-section__head">
        <h3>Start from scratch</h3>
        <p>Every part is open here. Pick any one, or leave it blank. No preset is required.</p>
      </div>
      <p className="df-note" data-testid="scratch-note">From scratch: no preset world is chosen. Pick only what you want, or leave parts blank for Vortex to suggest.</p>
      <div className="df-scratch__grid">
        <button type="button" className="df-scratch__tile" data-testid="scratch-pick-colors" onClick={() => document.querySelector('[data-testid="five-color-selector"]')?.scrollIntoView({ behavior: 'smooth' })}>
          <span className="df-scratch__vis df-scratch__vis--swatches">{PRIMARY_ROLES.map((info) => <i key={info.role} style={{ background: state.colors[info.role] }} />)}</span>
          <strong>Five colors</strong><em>Big swatches. Pick each one, lock it, or keep your own.</em>
        </button>
        <button type="button" className="df-scratch__tile" data-testid="scratch-pick-software" onClick={() => { setChangePart('software'); setViewMode('change'); }}>
          <img src={designRef.thumb} alt={`${designRef.name} reference`} loading="lazy" />
          <strong>Software reference</strong><em>Real screens for layout, navigation and density. {designRef.name} is suggested first.</em>
        </button>
        <button type="button" className="df-scratch__tile" data-testid="scratch-pick-supplement" onClick={() => { setChangePart('supplement'); setViewMode('change'); }}>
          <img src={card.thumb} alt={`${card.name} supplement`} loading="lazy" />
          <strong>Style or aesthetic</strong><em>Real art pictures for mood, texture and colour. {card.name} is suggested first.</em>
        </button>
        <button type="button" className="df-scratch__tile" data-testid="scratch-pick-motion" onClick={() => document.querySelector('[data-testid="motion-selector"]')?.scrollIntoView({ behavior: 'smooth' })}>
          <span className={`df-scratch__vis df-hero-motion df-motion--${motion.id}`} aria-hidden="true"><i /><i /><i /></span>
          <strong>Animation and motion</strong><em>Watch each one move the same product rows. {motion.name} is suggested first.</em>
        </button>
        {FINE_TUNE_CATEGORIES.filter((c) => !['libraries'].includes(c.key)).map((category) => {
          const first = ALL_OPTIONS.find((item) => item.category === category.libraryCategory);
          const opt = first ? { id: first.id, name: first.name, plainEffect: first.plainEffect, trait: first.distinctTrait, tokens: first.tokens ?? [] } : null;
          return (
            <button key={category.key} type="button" className="df-scratch__tile" data-testid={`scratch-pick-${category.key}`} onClick={() => { setChangePart(category.key); setViewMode('change'); }}>
              {opt && ['typography', 'layout', 'components', 'material', 'effects'].includes(category.key) ? <CategoryVisual category={category.key} option={opt} /> : <span className="df-scratch__vis df-scratch__vis--word">{category.label}</span>}
              <strong>{category.label}</strong><em>{category.question}</em>
            </button>
          );
        })}
        <button type="button" className="df-scratch__tile" data-testid="scratch-pick-imagery" onClick={() => { setChangePart('imagery'); setViewMode('change'); }}>
          <img src={imagery.image} alt={`${imagery.name} picture style`} loading="lazy" />
          <strong>Picture style</strong><em>Real licensed pictures. {imagery.name} is suggested first.</em>
        </button>
      </div>
    </section>
  );

  return (
    <section className="df" data-testid="direction-studio">
      <div className="df-top">
        <div>
          <h2 className="df-title">What should it feel like?</h2>
          <p className="df-subtitle">One set is already picked for your idea. Use it, change one part, or start from scratch.</p>
        </div>
        <div className="df-top__actions">
          <button type="button" className="df-btn df-btn--ghost" data-testid="design-undo" onClick={undo} disabled={!history.length}>Undo</button>
        </div>
      </div>

      <div className="df-layout">
        {hero}
        {/* Live preview: same content always */}
        <aside className="df-side" data-testid="design-preview">
          <div className="df-preview-head">
            <div>
              <h3>Live preview</h3>
              <p>Same album, same words. Only the design changes.</p>
            </div>
            <div className="df-toggle" role="group" aria-label="Preview width">
              <button type="button" className={`df-chip${device === 'desktop' ? ' is-on' : ''}`} data-testid="preview-device-desktop" onClick={() => setDevice('desktop')}>Desktop</button>
              <button type="button" className={`df-chip${device === 'phone' ? ' is-on' : ''}`} data-testid="preview-device-phone" onClick={() => setDevice('phone')}>Phone</button>
            </div>
          </div>
          <div className="df-row df-state-row" role="group" aria-label="Preview state">
            {PREVIEW_STATES.map((item) => (
              <button key={item.id} type="button" className={`df-chip${previewState === item.id ? ' is-on' : ''}`} data-testid={`preview-state-${item.id}`} onClick={() => setPreviewState(item.id)}>{item.label}</button>
            ))}
            <button type="button" className={`df-chip${compare ? ' is-on' : ''}`} data-testid="preview-compare" aria-pressed={compare} onClick={() => setCompare((value) => !value)}>Before / After</button>
          </div>
          <ProductPreview
            key={`${motion.id}-${playMap[motion.id] ?? 0}-${previewState}-${device}-${compare ? 'c' : 's'}-${state.reducedMotion ? 'r' : 'f'}`}
            colors={state.colors}
            card={card}
            motion={motion}
            intensity={state.motionIntensity}
            reduced={state.reducedMotion}
            device={device}
            state={previewState}
            imagery={imagery}
            texture={texture}
            compareBefore={compare ? { colors: baselineColors, card: baselineCard, label: `Before (${baselineCard.name})` } : null}
            playKey={playMap[motion.id] ?? 0}
            paused={paused && playingId === motion.id}
            changed={changed}
            picks={state.categoryPicks}
          />
          <ul className="df-recipe" data-testid="design-recipe">
            <li data-testid="recipe-path"><span>Path</span><strong>{state.fromScratch ? 'From scratch (no preset)' : 'Recommended'}</strong></li>
            <li data-testid="recipe-design-ref" data-changed={changed.includes('software') ? 'true' : undefined}><span>Main software</span><strong>{softwareActive ? `${designRef.name} (${state.designReferenceRole}${state.softwareLocked && state.designReferenceRole === 'base' ? ', locked' : ''})` : 'None chosen'}</strong></li>
            <li data-testid="recipe-inspiration-ref" data-changed={changed.includes('aesthetic') ? 'true' : undefined}><span>Supplement</span><strong>{state.referenceRole === 'blank' || (state.fromScratch && !state.scratchWorldChosen) ? 'None chosen' : `${card.name} (${state.referenceRole})`}</strong></li>
            <li data-changed={changed.includes('colors') || changed.includes('template') ? 'true' : undefined}><span>Colors</span><strong>{state.templateName ? `${state.templateName}` : state.colorSourceLabel}{state.lockedRoles.length ? `, ${state.lockedRoles.length} locked` : ''}</strong></li>
            <li data-changed={changed.includes('motion') ? 'true' : undefined}><span>Motion</span><strong>{motion.name}, {state.reducedMotion ? 'reduced' : `${state.motionIntensity}%`}</strong></li>
            <li data-changed={changed.includes('imagery') ? 'true' : undefined}><span>Picture</span><strong>{imagery.name}</strong></li>
            {FINE_TUNE_CATEGORIES.filter((category) => state.categoryPicks[category.key] || state.categoryCustom[category.key]).map((category) => (
              <li key={category.key} data-changed="true"><span>{category.label}</span><strong>{state.categoryCustom[category.key] || optionFor(state.categoryPicks[category.key])?.name}</strong></li>
            ))}
          </ul>
          <p className="df-note" data-testid="preview-changed">{changed.length > 0 ? `Changed from the starting look: ${changed.map((item) => item.replace('template', 'saved template')).join(', ')}.` : 'No changes yet from the starting look.'}</p>
        </aside>

        {partsBlock}
        <div className="df-main">
          {(viewMode === 'other' || viewMode === 'browse' || viewMode === 'scratch') && (<>
          {/* 1. Software references are the MAIN suggestions. Art is a supplement that comes after. */}
          <section className="df-section" data-testid="software-main-section">
            <div className="df-section__head df-section__head--row">
              <div>
                <h3><span className="df-eyebrow">Design references</span>Start with a software reference</h3>
                <p>Real software screens are the main suggestions. They teach layout, navigation and density. They are inspiration only and never exported.</p>
              </div>
              <div className="df-row df-browse-row">
                <button type="button" className={`df-btn df-btn--ghost df-btn--sm${showFilters ? ' is-on' : ''}`} data-testid="browse-more" aria-expanded={showFilters} aria-controls="df-filters" onClick={() => { setShowFilters((value) => !value); setViewMode('browse'); }}>{showFilters ? 'Hide search and filters' : 'Browse more'}</button>
                {onOpenLibrary && <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="open-library" onClick={onOpenLibrary}>See all styles and references</button>}
              </div>
            </div>
            {showFilters && <div className="df-filters" id="df-filters">
              <div className="df-software-filters" data-testid="software-filters">
                <input className="df-input" data-testid="software-search" type="search" placeholder="Search software: music, booking, dashboard, Apple Music" value={softwareFilters.query ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, query: event.target.value }))} aria-label="Search software references" />
                <select className="df-input" data-testid="software-filter-shape" value={softwareFilters.shape ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, shape: event.target.value || undefined }))} aria-label="Product shape">
                  <option value="">Any product shape</option>
                  {SOFTWARE_FACETS.shapes.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select className="df-input" data-testid="software-filter-screen" value={softwareFilters.screen ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, screen: event.target.value || undefined }))} aria-label="Screen type">
                  <option value="">Any screen type</option>
                  {SOFTWARE_FACETS.screens.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select className="df-input" data-testid="software-filter-trait" value={softwareFilters.trait ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, trait: event.target.value || undefined }))} aria-label="Trait it teaches">
                  <option value="">Any trait</option>
                  {SOFTWARE_FACETS.traits.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select className="df-input" data-testid="software-filter-company" value={softwareFilters.company ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, company: event.target.value || undefined }))} aria-label="Company or source">
                  <option value="">Any company or source</option>
                  {SOFTWARE_FACETS.companies.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select className="df-input" data-testid="software-filter-mood" value={softwareFilters.mood ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, mood: event.target.value || undefined }))} aria-label="Mood">
                  <option value="">Any mood</option>
                  {SOFTWARE_FACETS.moods.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select className="df-input" data-testid="software-filter-density" value={softwareFilters.density ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, density: event.target.value || undefined }))} aria-label="Density">
                  <option value="">Any density</option>
                  {SOFTWARE_FACETS.densities.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select className="df-input" data-testid="software-filter-motion" value={softwareFilters.motionFeeling ?? ''} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, motionFeeling: event.target.value || undefined }))} aria-label="Motion feeling">
                  <option value="">Any motion feeling</option>
                  {SOFTWARE_FACETS.motionFeelings.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select className="df-input" data-testid="software-filter-width" value={softwareFilters.narrow ?? 'all'} onChange={(event) => setSoftwareFilters((prev) => ({ ...prev, narrow: event.target.value as SoftwareFilter['narrow'] }))} aria-label="Screenshot width">
                  <option value="all">All widths</option>
                  <option value="standard">Wide only (1200px and up)</option>
                  <option value="narrow">Narrow only (below 1200px)</option>
                </select>
              </div>
              <input className="df-input" data-testid="aesthetic-search" type="search" placeholder="Search: calm, poster, music, 1920s" value={filters.query ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, query: event.target.value }))} aria-label="Search visual worlds" />
              <select className="df-input" data-testid="aesthetic-filter-family" value={filters.family ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, family: event.target.value || undefined }))} aria-label="Source family">
                <option value="">All places</option>
                {facets.family.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
              <select className="df-input" data-testid="aesthetic-filter-mood" value={filters.mood ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, mood: event.target.value || undefined }))} aria-label="Mood">
                <option value="">Any mood</option>
                {facets.mood.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
              <select className="df-input" data-testid="aesthetic-filter-density" value={filters.density ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, density: event.target.value || undefined }))} aria-label="Density">
                <option value="">Any density</option>
                {facets.density.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
              <select className="df-input" data-testid="aesthetic-filter-fit" value={filters.productFit ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, productFit: event.target.value || undefined }))} aria-label="Product fit">
                <option value="">Any product</option>
                {facets.productFit.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>}
            <p className="df-note" data-testid="software-inventory">{softwareFiltersActive ? `${softwareList.length} software references match your search` : showAllSoftware ? `All ${SOFTWARE_REFERENCES.length} recovered software references: ${SOFTWARE_REFERENCES.length - NARROW_SOFTWARE.length} wide at 1200px and up, ${NARROW_SOFTWARE.length} narrow below the standard` : `Main software suggestions, ranked from your idea. ${SOFTWARE_REFERENCES.length - NARROW_SOFTWARE.length} wide at 1200px and up; ${NARROW_SOFTWARE.length} narrow are reported separately.`}</p>
            {softwareList.length === 0 && <p className="df-empty" role="status">No software reference matches that search. Clear the software search to see all {SOFTWARE_REFERENCES.length}.</p>}
            <div className="df-grid df-grid--software" data-testid="software-cards">
              {softwareList.map((entry) => {
                const item = entry.item;
                const isBroken = Boolean(broken[item.id]);
                const isMain = state.designReferenceId === item.id && state.designReferenceRole === 'base' && softwareActive;
                const isAccent = state.designReferenceId === item.id && state.designReferenceRole === 'accent' && softwareActive;
                const isLocked = Boolean(state.softwareLocked) && isMain;
                return (
                  <article key={item.id} className={`df-card df-card--software${isMain ? ' is-selected' : ''}`} data-testid="software-card" data-software-id={item.id} data-reference-id={item.referenceId} data-lane="design" data-width-standard={item.meetsWidthStandard ? 'true' : 'false'} data-role={isMain ? 'base' : isAccent ? 'accent' : 'none'} data-selected={isMain ? 'true' : 'false'} data-broken={isBroken ? 'true' : 'false'}>
                    <div className="df-card__view df-card__view--static">
                      <img src={item.thumb} alt={`${item.name}: real software screenshot, inspiration only`} data-testid="software-card-image" loading="lazy" onError={() => setBroken((prev) => ({ ...prev, [item.id]: true }))} />
                      {isMain && <span className="df-card__badge">Main{isLocked ? ' · Locked' : ''}</span>}
                      {isAccent && <span className="df-card__badge">Accent</span>}
                      <span className="df-lane__tag df-lane__tag--img">Design</span>
                    </div>
                    <div className="df-card__body">
                      <h4>{item.name}</h4>
                      <p className="df-card__meta">{item.company}. {item.screenType}. Inspiration only.</p>
                      <p className="df-card__trait" data-testid="software-trait">Takes: {item.traitRole}.</p>
                      <p className="df-card__why" data-testid="software-why">{softwareWhy(entry, signal)}</p>
                      {!item.meetsWidthStandard && <p className="df-card__narrow" data-testid="software-narrow">Narrow screenshot, {item.width}px. Below the 1200px standard; not a main suggestion.</p>}
                      {isBroken && <p className="df-card__broken" role="alert">This picture did not load. It cannot be chosen as a real reference.</p>}
                      <div className="df-card__actions">
                        <button type="button" className={`df-chip${isMain ? ' is-on' : ''}`} data-testid="software-choose" onClick={() => commit((prev) => chooseSoftwareState(prev, item))} disabled={isBroken}>{isMain ? 'Main' : 'Choose'}</button>
                        <details className="df-more" data-testid="software-overflow">
                          <summary className="df-chip" aria-label={`More options for ${item.name}`}>More</summary>
                          <div className="df-more__menu">
                            <button type="button" className="df-chip" data-testid="software-accent" onClick={() => commit((prev) => setSoftwareRoleState(prev, item.id, 'accent'))}>Borrow as accent only</button>
                            <button type="button" className="df-chip" data-testid="software-reject" onClick={() => commit((prev) => setSoftwareRoleState(prev, item.id, 'reject'))}>Not for me</button>
                            <button type="button" className={`df-chip${isLocked ? ' is-on' : ''}`} data-testid="software-lock" aria-pressed={isLocked} onClick={() => commit((prev) => ({ ...prev, designReferenceId: prev.designReferenceId || item.id, designReferenceRole: prev.designReferenceRole === 'blank' ? 'base' : prev.designReferenceRole, softwareLocked: !(prev.softwareLocked && (prev.designReferenceId || item.id) === item.id) }))}>{isLocked ? 'Unlock main' : 'Lock main'}</button>
                            <p className="df-more__note">{item.widthLabel}. {item.licence}</p>
                            <p className="df-more__note">Screen: {item.layoutShape}. Parts: {item.componentShape}.</p>
                          </div>
                        </details>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="df-row">
              {!softwareFiltersActive && !showAllSoftware && <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="show-all-software" onClick={() => setShowAllSoftware(true)}>Show all {SOFTWARE_REFERENCES.length} software references</button>}
              {!softwareFiltersActive && showAllSoftware && <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="show-main-software" onClick={() => setShowAllSoftware(false)}>Show main suggestions only</button>}
            </div>
            {rejectedSoftware.length > 0 && (
              <p className="df-note" data-testid="software-rejected-list">Not for you: {rejectedSoftware.map((id) => softwareById(id).name).join(', ')}. They stay out until you bring them back. <button type="button" className="df-link" onClick={() => commit((prev) => ({ ...prev, softwareRejected: [], excludedTraits: prev.excludedTraits.filter((name) => !rejectedSoftware.map((id) => softwareById(id).name).includes(name)) }))}>Bring all back</button></p>
            )}
          </section>

          {/* 2. Optional artistic supplement comes after the software main. */}
          <section className="df-section" data-testid="aesthetic-worlds">
            <div className="df-section__head df-section__head--row">
              <div>
                <h3><span className="df-eyebrow">Inspiration references</span>Add an artistic supplement (optional)</h3>
                <p>An extra painting, object or material feeling. Style traits only; it never replaces the software main and never forces its colours.</p>
              </div>
              <button type="button" className={`df-btn df-btn--ghost df-btn--sm${state.referenceRole === 'blank' ? ' is-on' : ''}`} data-testid="supplement-skip" aria-pressed={state.referenceRole === 'blank'} onClick={() => commit((prev) => ({ ...prev, referenceRole: prev.referenceRole === 'blank' ? 'base' : 'blank' }))}>{state.referenceRole === 'blank' ? 'Add a supplement' : 'Skip supplement'}</button>
            </div>
            {state.referenceRole === 'blank' && <p className="df-note" data-testid="supplement-none">No artistic supplement. Your software main and colours stay as chosen.</p>}
            {(['inspiration'] as const).map((lane) => {
              const cardsInLane = shownLaneCards(lane);
              const totalInLane = laneCards(lane).length;
              if (!totalInLane) return null;
              return (
                <div className="df-lane" key={lane} data-lane={lane} data-testid={`lane-${lane}`}>
                  <div className="df-lane__head">
                    <h4>Artistic supplements</h4>
                    <p>Art, objects and material. They teach mood, texture, composition and style traits. Not interface layout, and never a forced palette.</p>
                  </div>
                  <div className="df-grid" data-testid="aesthetic-cards">
                    {cardsInLane.map((item) => {
                      const selected = item.id === state.selectedAestheticId && (!state.fromScratch || state.scratchWorldChosen);
                      const isBroken = Boolean(broken[item.id]);
                      return (
                        <article key={item.id} className={`df-card${selected ? ' is-selected' : ''}`} data-testid="aesthetic-card" data-aesthetic-id={item.id} data-lane={item.lane} data-selected={selected ? 'true' : 'false'} data-broken={isBroken ? 'true' : 'false'}>
                          <button type="button" className="df-card__view" data-testid="aesthetic-open" onClick={() => setLightboxId(item.id)} aria-label={`Open ${item.name} details`}>
                            <img
                              src={item.thumb}
                              alt={`${item.name}: real ${item.sourceFamily.toLowerCase()} image`}
                              data-testid="aesthetic-card-image"
                              loading="lazy"
                              onError={() => setBroken((prev) => ({ ...prev, [item.id]: true }))}
                            />
                            {selected && <span className="df-card__badge">Chosen</span>}
                            <span className="df-lane__tag df-lane__tag--img" data-testid="aesthetic-lane">{item.lane === 'design' ? 'Design' : 'Inspiration'}</span>
                          </button>
                          <div className="df-card__body">
                            <h4>{item.name}</h4>
                            <p className="df-card__feeling">{item.feeling}</p>
                            <p className="df-card__meta">{item.lane === 'design' ? 'Design' : 'Inspiration'}. {item.sourceFamily}. {item.rightsTier === 'exportable' ? 'Open licence' : 'Inspiration only'}</p>
                            <p className="df-card__why" data-testid="aesthetic-card-why">{whyForAesthetic(item, signal)}</p>
                            {isBroken && <p className="df-card__broken" role="alert">This picture did not load. It cannot be chosen as a real look.</p>}
                            <div className="df-card__actions">
                              <button type="button" className={`df-chip${selected ? ' is-on' : ''}`} data-testid="aesthetic-choose" onClick={() => chooseAesthetic(item)} disabled={isBroken}>{selected ? 'Chosen' : 'Choose'}</button>
                              <details className="df-more" data-testid="aesthetic-overflow">
                                <summary className="df-chip" aria-label={`More options for ${item.name}`}>More</summary>
                                <div className="df-more__menu">
                                  <button type="button" className={`df-chip${state.likedAesthetics.includes(item.id) ? ' is-on' : ''}`} data-testid="aesthetic-more" aria-label={`More like ${item.name}`} onClick={() => commit((prev) => ({ ...prev, likedAesthetics: prev.likedAesthetics.includes(item.id) ? prev.likedAesthetics.filter((id) => id !== item.id) : [...prev.likedAesthetics, item.id], lessAesthetics: prev.lessAesthetics.filter((id) => id !== item.id) }))}>More like this</button>
                                  <button type="button" className={`df-chip${state.lessAesthetics.includes(item.id) ? ' is-on' : ''}`} data-testid="aesthetic-less" aria-label={`Less like ${item.name}`} onClick={() => commit((prev) => ({ ...prev, lessAesthetics: prev.lessAesthetics.includes(item.id) ? prev.lessAesthetics.filter((id) => id !== item.id) : [...prev.lessAesthetics, item.id], likedAesthetics: prev.likedAesthetics.filter((id) => id !== item.id) }))}>Less like this</button>
                                  <button type="button" className="df-chip" data-testid="aesthetic-reject" aria-label={`Not for me: ${item.name}`} onClick={() => commit((prev) => ({ ...prev, rejectedAesthetics: prev.rejectedAesthetics.includes(item.id) ? prev.rejectedAesthetics : [...prev.rejectedAesthetics, item.id], excludedTraits: [...new Set([...prev.excludedTraits, item.name])] }))}>Not for me</button>
                                  <button type="button" className={`df-chip${(state.lockedAesthetics ?? []).includes(item.id) ? ' is-on' : ''}`} data-testid="aesthetic-lock" aria-pressed={(state.lockedAesthetics ?? []).includes(item.id)} onClick={() => commit((prev) => ({ ...prev, lockedAesthetics: (prev.lockedAesthetics ?? []).includes(item.id) ? (prev.lockedAesthetics ?? []).filter((id) => id !== item.id) : [...(prev.lockedAesthetics ?? []), item.id] }))}>{(state.lockedAesthetics ?? []).includes(item.id) ? 'Unlock' : 'Lock'}</button>
                                  {item.lane === 'design' && item.id !== state.designReferenceId && (
                                    <button type="button" className="df-chip" data-testid="use-design-reference" onClick={() => commit((prev) => ({ ...prev, designReferenceId: item.id, designReferenceRole: 'base' }))}>Use as design reference</button>
                                  )}
                                  {item.lane === 'design' && <p className="df-more__note">Store page picture: take layout, density and component habits only. Never its colours or brand.</p>}
                                </div>
                              </details>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {state.rejectedAesthetics.length > 0 && (
              <p className="df-note" data-testid="rejected-list">Not for you: {state.rejectedAesthetics.map((id) => aestheticById(id).name).join(', ')}. They stay out of the list until you bring them back. <button type="button" className="df-link" onClick={() => commit((prev) => ({ ...prev, rejectedAesthetics: [] }))}>Bring all back</button></p>
            )}
          </section>
          </>)}
          {viewMode === 'other' && otherSets}
          {viewMode === 'change' && changePanel}
          {viewMode === 'scratch' && scratchHub}

          {viewMode !== 'change' && (<>
          {/* 2. Five-color selector: style traits never force these colours */}
          <div className="df-recommend" data-testid="recommended-colors">
            <div className="df-recommend__head">
              <div>
                <strong>{state.colorSource === 'aesthetic' ? `Recommended colors from ${card.name}: an optional starting template` : `Recommended colors from ${card.name}: not applied`}</strong>
                <p>Style traits and colors are separate. Switch any color, lock the ones you love, or reject this template and build your own.</p>
              </div>
              <div className="df-recommend__actions">
                {state.colorSource !== 'aesthetic' && <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="use-recommended-colors" onClick={() => commit((prev) => applyRecommendedColors(prev, card))}>Use these colors</button>}
                {state.colorSource === 'aesthetic' && <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="reject-recommended-colors" onClick={() => commit((prev) => { const neutral = { ground: '#F7F6F2', surface: '#FFFFFF', ink: '#1E1E1E', soft: '#595959', accent: '#2F5D8A', line: '#D8D6D0' }; const colors = { ...neutral }; for (const role of prev.lockedRoles) colors[role] = prev.colors[role]; return { ...prev, colors, colorSource: 'custom', colorSourceLabel: 'Started from scratch: your colors', templateName: '' }; })}>Reject template, build my own</button>}
              </div>
            </div>
            <div className="df-recommend__swatches" aria-label={`Recommended colors from ${card.name}`}>
              {PRIMARY_ROLES.map((info) => <span key={info.role}><i style={{ background: card.baseColors[info.role] }} />{info.label} <b>{card.baseColors[info.role]}</b></span>)}
            </div>
          </div>
          <ColorStudio
            inlinePreview={
              <div className="df-colors__mobile-preview" data-testid="colors-mobile-preview" style={{ background: state.colors.ground, color: state.colors.ink, fontFamily: card.fontFamily }}>
                <div className="df-cmp__head"><strong>Calm evenings</strong><span style={{ background: state.colors.accent, color: bestOnAccent(state.colors) }}>Evening mix</span></div>
                <div className="df-cmp__art" style={{ borderColor: state.colors.line }}><img src={imagery.image} alt={`${imagery.name} cover art`} /></div>
                <div className="df-cmp__row" style={{ background: state.colors.surface, borderColor: state.colors.accent }}><i style={{ background: state.colors.accent }} /><span>Evening Tide</span><small style={{ color: state.colors.soft }}>Now playing</small></div>
                <div className="df-cmp__chips">{PRIMARY_ROLES.map((info) => <i key={info.role} style={{ background: state.colors[info.role] }} title={info.label} />)}</div>
              </div>
            }
            colors={state.colors}
            lockedRoles={state.lockedRoles}
            templateName={state.templateName}
            harmonyMode={state.harmonyMode}
            source={state.colorSource}
            sourceLabel={state.colorSourceLabel}
            variationSeed={history.length}
            extractSource={{ name: card.name, imagePalette: card.imagePalette }}
            onHarmonyChange={(mode) => commit((prev) => ({ ...prev, harmonyMode: mode as FlowState['harmonyMode'] }))}
            onChange={(next) => commit((prev) => ({ ...prev, colors: next.colors, lockedRoles: next.lockedRoles, templateName: next.templateName, colorSource: next.source, colorSourceLabel: next.sourceLabel }))}
          />

          {/* 3. Motion selector */}
          <section className="df-section" data-testid="motion-selector">
            <div className="df-section__head">
              <h3>Pick motion by watching it</h3>
              <p>Each preview moves the same product rows. Play one at a time, compare two, or turn on reduced motion.</p>
            </div>
            <div className="df-row df-motion-controls">
              <label className="df-check"><input type="checkbox" data-testid="motion-reduced" checked={state.reducedMotion} onChange={(event) => commit((prev) => ({ ...prev, reducedMotion: event.target.checked }))} /> Use reduced motion</label>
              <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="motion-compare-clear" onClick={() => setCompareId(null)} disabled={!compareId}>Stop comparing</button>
              <span className="df-note">Only one motion plays at a time. Reduced motion swaps the move for its calm equivalent.</span>
            </div>
            {compareId && (
              <div className="df-compare-bar" data-testid="motion-compare-bar">
                <div>
                  <strong>Compare: {motionById(state.motionId).name} vs {motionById(compareId).name}</strong>
                  <div className="df-compare-grid">
                    <MotionStage key={`a-${state.motionId}-${playMap[state.motionId] ?? 0}`} motion={motionById(state.motionId)} intensity={state.motionIntensity} reduced={state.reducedMotion} playing={playingId === state.motionId} paused={paused} onPlay={() => playMotion(state.motionId)} label={motionById(state.motionId).name} />
                    <MotionStage key={`b-${compareId}-${playMap[compareId] ?? 0}`} motion={motionById(compareId)} intensity={motionById(compareId).intensityDefault} reduced={state.reducedMotion} playing={playingId === compareId} paused={paused} onPlay={() => playMotion(compareId)} label={motionById(compareId).name} />
                  </div>
                  <button type="button" className="df-btn df-btn--primary df-btn--sm" data-testid="motion-compare-play" onClick={() => { playMotion(state.motionId); playMotion(compareId); }}>Play both</button>
                </div>
              </div>
            )}
            <div className="df-motion-grid" data-testid="motion-cards">
              {MOTION_FAMILIES.map((item) => {
                const selected = item.id === state.motionId;
                const rejected = state.motionRejected.includes(item.id);
                const isPlaying = playingId === item.id;
                return (
                  <article key={item.id} className={`df-motion-card${selected ? ' is-selected' : ''}${rejected ? ' is-rejected' : ''}`} data-testid="motion-card" data-motion-id={item.id} data-selected={selected ? 'true' : 'false'}>
                    <MotionStage
                      key={`${item.id}-${playMap[item.id] ?? 0}-${state.reducedMotion ? 'r' : 'f'}`}
                      motion={item}
                      intensity={selected ? state.motionIntensity : item.intensityDefault}
                      reduced={state.reducedMotion}
                      playing={isPlaying || playMap[item.id] !== undefined}
                      paused={paused && isPlaying}
                      onPlay={() => playMotion(item.id)}
                    />
                    <div className="df-motion-card__body">
                      <h4>{item.name}</h4>
                      <p data-testid="motion-why">{motionWhy(item.id, signal)}</p>
                      <div className="df-card__actions">
                        <button type="button" className={`df-chip${selected ? ' is-on' : ''}`} data-testid={`motion-choose-${item.id}`} onClick={() => { commit((prev) => ({ ...prev, motionId: item.id, motionRejected: prev.motionRejected.filter((id) => id !== item.id) })); playMotion(item.id); }}>{selected ? 'Chosen' : 'Choose'}</button>
                        <button type="button" className="df-chip" data-testid={`motion-replay-${item.id}`} onClick={() => playMotion(item.id)}>Replay</button>
                        <details className="df-more" data-testid={`motion-overflow-${item.id}`}>
                          <summary className="df-chip" aria-label={`More options for ${item.name}`}>More</summary>
                          <div className="df-more__menu">
                            <button type="button" className="df-chip" data-testid={`motion-pause-${item.id}`} onClick={() => { setPaused((value) => (isPlaying ? !value : false)); }}>{paused && isPlaying ? 'Resume' : 'Pause'}</button>
                            <button type="button" className={`df-chip${compareId === item.id ? ' is-on' : ''}`} data-testid={`motion-compare-${item.id}`} onClick={() => setCompareId(compareId === item.id ? null : item.id)}>Compare</button>
                            <button type="button" className={`df-chip${state.motionLocked && selected ? ' is-on' : ''}`} data-testid={`motion-lock-${item.id}`} aria-pressed={state.motionLocked && selected} onClick={() => commit((prev) => ({ ...prev, motionId: item.id, motionLocked: !(prev.motionLocked && prev.motionId === item.id) }))}>Lock</button>
                            <button type="button" className="df-chip" data-testid={`motion-reject-${item.id}`} onClick={() => commit((prev) => ({ ...prev, motionRejected: prev.motionRejected.includes(item.id) ? prev.motionRejected : [...prev.motionRejected, item.id] }))}>Not for me</button>
                            <button type="button" className={`df-chip${state.motionLiked.includes(item.id) ? ' is-on' : ''}`} data-testid={`motion-more-${item.id}`} onClick={() => commit((prev) => ({ ...prev, motionLiked: prev.motionLiked.includes(item.id) ? prev.motionLiked.filter((id) => id !== item.id) : [...prev.motionLiked, item.id] }))}>More like this</button>
                            <button type="button" className={`df-chip${state.motionLess.includes(item.id) ? ' is-on' : ''}`} data-testid={`motion-less-${item.id}`} onClick={() => commit((prev) => ({ ...prev, motionLess: prev.motionLess.includes(item.id) ? prev.motionLess.filter((id) => id !== item.id) : [...prev.motionLess, item.id], motionIntensity: Math.max(10, prev.motionIntensity - 15) }))}>Less like this</button>
                            {selected && (
                              <label className="df-intensity">Intensity {state.motionIntensity}%
                                <input type="range" min={10} max={100} value={state.motionIntensity} data-testid="motion-intensity" onChange={(event) => commit((prev) => ({ ...prev, motionIntensity: Number(event.target.value) }))} />
                              </label>
                            )}
                            <div className="df-details" data-testid={`motion-details-${item.id}`}>
                              <strong>Exact motion tokens</strong>
                              <ul data-testid="motion-tokens">
                                {motionCompilerTokens(item, selected ? state.motionIntensity : item.intensityDefault, state.reducedMotion).map((token) => <li key={token}>{token}</li>)}
                              </ul>
                              <p>Allowed: {item.allowed} Banned: {item.banned} Proof: {item.proof}</p>
                              <p>Reduced motion: {item.reducedReplacement}</p>
                            </div>
                          </div>
                        </details>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 4. Fine tune one part at a time */}
          <section className="df-section" data-testid="fine-tune">
            <div className="df-section__head">
              <h3>Change one part</h3>
              <p>Open one part, pick a visual choice, and the preview keeps every other choice you made.</p>
            </div>
            <div className="df-cat-chips" role="tablist" aria-label="Parts to change">
              {FINE_TUNE_CATEGORIES.map((category) => (
                <button key={category.key} type="button" role="tab" aria-selected={activeCategory === category.key} className={`df-chip${activeCategory === category.key ? ' is-on' : ''}`} data-testid={`category-chip-${category.key}`} data-has-pick={state.categoryPicks[category.key] || state.categoryCustom[category.key] ? 'true' : 'false'} onClick={() => { setActiveCategory(category.key); setCategoryQuery(''); setCustomDraft(state.categoryCustom[category.key] ?? ''); }}>{category.label}{state.categoryLocks.includes(category.key) ? ' (locked)' : ''}</button>
              ))}
              <button type="button" role="tab" aria-selected={activeCategory === 'imagery'} className={`df-chip${activeCategory === 'imagery' ? ' is-on' : ''}`} data-testid="category-chip-imagery" onClick={() => { setActiveCategory('imagery'); setCategoryQuery(''); }}>Picture style</button>
            </div>
            {activeCategory === 'imagery' ? (
              <div>
                <p className="df-note">Real pictures with an open licence. The chosen picture shows on the album art in the preview.</p>
                <div className="df-imagery-grid">
                  {IMAGERY_OPTIONS.map((option) => (
                    <button key={option.id} type="button" className={`df-imagery${state.imageryId === option.id ? ' is-selected' : ''}`} data-testid="imagery-card" data-imagery-id={option.id} onClick={() => commit((prev) => ({ ...prev, imageryId: option.id }))}>
                      <img src={option.image} alt={`${option.name}: real licensed image`} loading="lazy" />
                      <strong>{option.name}</strong>
                      <span>{option.description}</span>
                      <small>Open licence · {option.usage}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div className="df-row">
                  <input className="df-input" data-testid="category-search" type="search" placeholder={`Search ${FINE_TUNE_CATEGORIES.find((item) => item.key === activeCategory)?.label ?? ''}`} value={categoryQuery} onChange={(event) => setCategoryQuery(event.target.value)} aria-label="Search this part" />
                  {state.categoryPicks[activeCategory] && <button type="button" className={`df-chip${state.categoryLocks.includes(activeCategory) ? ' is-on' : ''}`} data-testid={`category-lock-${activeCategory}`} aria-pressed={state.categoryLocks.includes(activeCategory)} onClick={() => commit((prev) => ({ ...prev, categoryLocks: prev.categoryLocks.includes(activeCategory) ? prev.categoryLocks.filter((item) => item !== activeCategory) : [...prev.categoryLocks, activeCategory] }))}>{state.categoryLocks.includes(activeCategory) ? 'Locked' : 'Lock this part'}</button>}
                  <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="category-mix" onClick={() => { const options = categoryOptions; if (options.length < 2) return; const current = state.categoryPicks[activeCategory]; const next = options.find((item) => item.id !== current) ?? options[0]; commit((prev) => ({ ...prev, categoryPicks: { ...prev.categoryPicks, [activeCategory]: next.id }, categoryCustom: { ...prev.categoryCustom, [activeCategory]: '' } })); }}>Mix another choice</button>
                </div>
                <p className="df-note" data-testid="category-custom-note">{FINE_TUNE_CATEGORIES.find((item) => item.key === activeCategory)?.question}</p>
                <div className="df-options">
                  {categoryOptions.slice(0, 3).map((option) => (
                    <button key={option.id} type="button" className={`df-option${state.categoryPicks[activeCategory] === option.id ? ' is-selected' : ''}`} data-testid="category-option" data-option-id={option.id} onClick={() => commit((prev) => ({ ...prev, categoryPicks: { ...prev.categoryPicks, [activeCategory]: option.id }, categoryCustom: { ...prev.categoryCustom, [activeCategory]: '' } }))}>
                      <CategoryVisual category={activeCategory} option={option} />
                      <strong>{option.name}</strong>
                      <span data-testid="option-why">{optionWhy(option, signal)}</span>
                    </button>
                  ))}
                </div>
                {categoryOptions.length > 3 && (
                  <details className="df-details">
                    <summary>More {FINE_TUNE_CATEGORIES.find((item) => item.key === activeCategory)?.label} choices</summary>
                    <div className="df-options">
                      {categoryOptions.slice(3).map((option) => (
                        <button key={option.id} type="button" className={`df-option${state.categoryPicks[activeCategory] === option.id ? ' is-selected' : ''}`} data-testid="category-option" data-option-id={option.id} onClick={() => commit((prev) => ({ ...prev, categoryPicks: { ...prev.categoryPicks, [activeCategory]: option.id }, categoryCustom: { ...prev.categoryCustom, [activeCategory]: '' } }))}>
                          <CategoryVisual category={activeCategory} option={option} />
                          <strong>{option.name}</strong>
                          <span data-testid="option-why">{optionWhy(option, signal)}</span>
                        </button>
                      ))}
                    </div>
                  </details>
                )}
                <div className="df-row">
                  <input className="df-input" data-testid="category-custom-input" placeholder="Type your own value for this part" value={customDraft} onChange={(event) => setCustomDraft(event.target.value)} aria-label="Custom value" />
                  <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="category-custom-apply" onClick={() => { const clean = customDraft.trim(); commit((prev) => ({ ...prev, categoryCustom: { ...prev.categoryCustom, [activeCategory]: clean }, categoryPicks: { ...prev.categoryPicks, [activeCategory]: '' } })); }}>Use my own value</button>
                  {state.categoryCustom[activeCategory] && <button type="button" className="df-chip" data-testid="category-ban" onClick={() => commit((prev) => ({ ...prev, categoryBans: { ...prev.categoryBans, [activeCategory]: [...new Set([...(prev.categoryBans[activeCategory] ?? []), prev.categoryCustom[activeCategory] || state.categoryPicks[activeCategory]])] }, categoryCustom: { ...prev.categoryCustom, [activeCategory]: '' }, categoryPicks: { ...prev.categoryPicks, [activeCategory]: '' } }))}>Never use this</button>}
                </div>
                {state.categoryCustom[activeCategory] && <p className="df-note" role="status">Using your own value: {state.categoryCustom[activeCategory]}. Not replaced by a preset.</p>}
                {(state.categoryBans[activeCategory] ?? []).length > 0 && <p className="df-note">Never use: {(state.categoryBans[activeCategory] ?? []).join(', ')}.</p>}
              </div>
            )}
          </section>
          </>)}
        </div>

      </div>

      <button type="button" className="df-preview-fab" data-testid="mobile-preview-toggle" onClick={() => setMobilePreview(true)}>Preview my look</button>
      {mobilePreview && (
        <div className="df-mobile-preview" role="dialog" aria-modal="true" aria-label="Live preview" data-testid="mobile-preview">
          <div className="df-mobile-preview__panel">
            <div className="df-preview-head">
              <div><h3>Live preview</h3><p>Same album, same words. Only the design changes.</p></div>
              <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="mobile-preview-close" onClick={() => setMobilePreview(false)}>Close</button>
            </div>
            <ProductPreview
              key={`m-${motion.id}-${playMap[motion.id] ?? 0}-${state.reducedMotion ? 'r' : 'f'}`}
              colors={state.colors}
              card={card}
              motion={motion}
              intensity={state.motionIntensity}
              reduced={state.reducedMotion}
              device="phone"
              state={previewState}
              imagery={imagery}
              texture={texture}
              compareBefore={null}
              playKey={playMap[motion.id] ?? 0}
              paused={paused && playingId === motion.id}
              changed={changed}
              picks={state.categoryPicks}
            />
          </div>
        </div>
      )}

      {lightboxCard && (
        <div className="df-lightbox" role="dialog" aria-modal="true" aria-label={`${lightboxCard.name} details`} data-testid="aesthetic-lightbox" onClick={(event) => { if (event.target === event.currentTarget) setLightboxId(null); }}>
          <div className="df-lightbox__panel">
            <button type="button" className="df-btn df-btn--ghost df-btn--sm df-lightbox__close" data-testid="lightbox-close" onClick={() => setLightboxId(null)}>Close</button>
            <img className="df-lightbox__img" src={lightboxCard.image} alt={`${lightboxCard.name} full real image`} />
            <div className="df-lightbox__body">
              <h3>{lightboxCard.name}</h3>
              <p>{lightboxCard.feeling}</p>
              <dl>
                <dt>What we adapt</dt><dd>{lightboxCard.traitToAdapt}</dd>
                <dt>What we never copy</dt><dd>{lightboxCard.traitsNotToCopy.join(' ')}</dd>
                <dt>Where it comes from</dt><dd>{lightboxCard.sourceFamily}. {lightboxCard.sourceName}</dd>
                <dt>Rights</dt><dd>{lightboxCard.rightsTier === 'exportable' ? 'Open licence, exportable' : 'Inspiration only, never exported as an asset'}. {lightboxCard.licence}</dd>
                <dt>Source</dt><dd><a href={lightboxCard.sourceUrl} target="_blank" rel="noreferrer">Open the source page</a></dd>
              </dl>
              <div className="df-lightbox__roles" role="group" aria-label="How to use this reference">
                {(['base', 'accent', 'reject'] as const).map((role) => (
                  <button key={role} type="button" className={`df-chip${state.referenceRole === role ? ' is-on' : ''}`} data-testid={`reference-role-${role}`} aria-pressed={state.referenceRole === role} onClick={() => commit((prev) => ({ ...prev, referenceRole: role, excludedTraits: role === 'reject' ? [...new Set([...prev.excludedTraits, lightboxCard.name])] : prev.excludedTraits.filter((name) => name !== lightboxCard.name) }))}>{role === 'base' ? 'Use as main feeling' : role === 'accent' ? 'Borrow one accent only' : 'Never use this'}</button>
                ))}
              </div>
              <p className="df-note">{lightboxCard.lane === 'design' ? 'Design lane: this software reference gives layout, navigation, density and component habits only. It adds no colours and no mood.' : state.referenceRole === 'accent' ? 'Only a colour accent is borrowed from this picture. Its layout, type and imagery stay out.' : state.referenceRole === 'reject' ? 'This picture is recorded as a rejected reference and never enters the build.' : 'Inspiration lane: style traits only (mood, texture, composition, brushwork). Its palette is not forced; colours stay separate.'}</p>
              <button type="button" className="df-btn df-btn--primary" onClick={() => { chooseAesthetic(lightboxCard); setLightboxId(null); }}>Choose this world</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* small local HSL helpers for the sliders (kept here so the slider state stays in sync) */
