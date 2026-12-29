// Vortex design flow: real-image aesthetic worlds first, then motion by watching, a large
// five-color selector, fine tuning by category, and a live product preview that always
// shows the same content so Jatin judges design, not copy. Every choice compiles through the
// existing compiler (palette studio, library selections, reference roles, custom composition).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PALETTE_ROLES, type PaletteColors } from '../designLibrary/slice4Palettes.ts';
import {
  loadPaletteTemplates,
  deletePaletteTemplate,
  duplicatePaletteTemplate,
  renamePaletteTemplate,
  savePaletteTemplate,
  type PaletteTemplate,
} from '../v2/customTemplates.ts';
import {
  FINE_TUNE_CATEGORIES,
  IMAGERY_OPTIONS,
  aestheticById,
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
import {
  HARMONY_MODES,
  PRIMARY_ROLES,
  accentTextRisk,
  bestOnAccent,
  contrastReport,
  describeColors,
  extractColorsFromReference,
  paletteFamiliesList,
  previewContrast,
  randomizeHarmony,
  regenerateUnlocked,
  searchPaletteRepository,
  setRoleColor,
  swapRoleColors,
  toggleRoleLock,
  type PrimaryRole,
} from './colors.ts';
import { ALL_OPTIONS, buildPatch, loadState, optionFor, PREVIEW_STATES, STORAGE_KEY, type DesignFlowPatch, type FlowState, type PreviewState } from './patch.ts';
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
}: {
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
    fontFamily: card.fontFamily,
  } as CSSProperties;

  const panel = (side: 'after' | 'before') => {
    const palette = side === 'before' && compareBefore ? compareBefore.colors : colors;
    const look = side === 'before' && compareBefore ? compareBefore.card : card;
    const sideStyle = side === 'before'
      ? ({ ...style, '--df-ground': palette.ground, '--df-surface': palette.surface, '--df-ink': palette.ink, '--df-accent': palette.accent, '--df-soft': palette.soft, '--df-line': palette.line, '--df-on-accent': bestOnAccent(palette), fontFamily: look.fontFamily, '--df-radius': `${look.radius}px` } as CSSProperties)
      : style;
    return (
      <div
        className={`df-product df-product--${device}${side === 'after' && !compareBefore ? ` df-motion df-motion--${motion.id}` : ''}${reduced ? ' is-reduced' : ''}`}
        data-testid={side === 'after' ? 'preview-after' : 'preview-before'}
        data-motion={motion.id}
        data-device={device}
        data-state={state}
        data-paused={paused ? 'true' : 'false'}
        style={sideStyle}
      >
        {side === 'after' && compareBefore && <span className="df-panel-tag">After</span>}
        {side === 'before' && <span className="df-panel-tag">Before</span>}
        <div className="df-tex" style={{ backgroundImage: `url(${texture})` }} aria-hidden="true" />
        <header className="df-product__head" data-changed={changed.includes('aesthetic') || changed.includes('colors') ? 'true' : undefined}>
          <div>
            <p className="df-product__eyebrow">Galaxy Library</p>
            <h4 data-contrast="ink-ground">Calm evenings</h4>
          </div>
          <span className="df-product__pill" data-contrast="on-accent">Evening mix</span>
        </header>
        <div className="df-product__art" data-changed={changed.includes('imagery') ? 'true' : undefined}>
          <img src={imagery.image} alt={`${imagery.name} cover art`} data-testid="preview-image" />
          <div className="df-product__art-text">
            <strong>Evening Tide</strong>
            <span>12 tracks · 48 min</span>
          </div>
        </div>
        <div className="df-product__bar" data-changed={changed.includes('colors') ? 'true' : undefined}>
          <span className="df-product__cta" data-contrast="on-accent" role="button" aria-label="Play">Play</span>
          <span className="df-progress"><i data-contrast="accent-ground" /></span>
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
        <span className="df-panel-label">{side === 'after' ? `${card.name} · ${motion.name}` : ''}</span>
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

/* ---------------- main component ---------------- */

export default function DesignFlow({ idea, answers, onPatch, onApply, onOpenLibrary }: DesignFlowProps) {
  const signal = `${idea} ${Object.values(answers ?? {}).join(' ')}`;
  const rec = useMemo(() => recommendAesthetics(signal), [signal]);
  const [state, setState] = useState<FlowState>(() => loadState(rec.recommendedId));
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
  const facets = useMemo(() => filterFacets(), []);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const sortedCards = useMemo(() => {
    const base = filters.query || filters.family || filters.mood || filters.era || filters.medium || filters.colorFamily || filters.density || filters.motionFeeling || filters.productFit
      ? filterAesthetics(filters)
      : rec.ordered;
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

  const chooseAesthetic = (next: AestheticCard) => {
    commit((prev) => {
      const unchangedPalette = prev.colorSource === 'aesthetic';
      return {
        ...prev,
        selectedAestheticId: next.id,
        rejectedAesthetics: prev.rejectedAesthetics.filter((id) => id !== next.id),
        imageryId: prev.imageryId === aestheticById(prev.selectedAestheticId).imageryId || unchangedPalette ? next.imageryId : prev.imageryId,
        ...(unchangedPalette ? { colors: { ...next.baseColors }, colorSource: 'aesthetic' as const, colorSourceLabel: `${next.name} palette`, templateName: '', lockedRoles: [] } : {}),
      };
    });
  };

  /* ---------------- colors ---------------- */
  const [activeRole, setActiveRole] = useState<PrimaryRole>('accent');
  const [pickerHsl, setPickerHsl] = useState<{ h: number; s: number; l: number }>(() => hexToHslLocal(state.colors.accent));
  const [swapFrom, setSwapFrom] = useState<PrimaryRole>('accent');
  const [swapTo, setSwapTo] = useState<PrimaryRole>('soft');
  const [describeText, setDescribeText] = useState('warm paper with a deep teal and soft night blue');
  const [describeNote, setDescribeNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFamily, setSearchFamily] = useState('');
  const [extractNote, setExtractNote] = useState('');
  const [repairNote, setRepairNote] = useState('');
  const [templates, setTemplates] = useState<PaletteTemplate[]>(() => loadPaletteTemplates());
  const [templateName, setTemplateName] = useState(state.templateName || 'My palette');
  const families = useMemo(() => paletteFamiliesList(), []);
  const paletteResults = useMemo(() => searchPaletteRepository(searchQuery, searchFamily || undefined), [searchQuery, searchFamily]);
  const contrast = useMemo(() => contrastReport(state.colors, state.lockedRoles), [state.colors, state.lockedRoles]);
  const contrastRows = useMemo(() => previewContrast(state.colors), [state.colors]);
  const risk = accentTextRisk(state.colors);

  const updateColor = (role: PrimaryRole, hex: string) => {
    commit((prev) => ({ ...prev, ...setRoleColor(prev.colors, role, hex, prev.lockedRoles), colorSource: 'custom' as const, colorSourceLabel: 'Hand-picked colors', templateName: '' }));
  };
  const editHsl = (part: 'h' | 's' | 'l', value: number) => {
    const base = pickerHsl ?? hexToHslLocal(state.colors[activeRole]);
    const next = { ...base, [part]: value };
    setPickerHsl(next);
    updateColor(activeRole, hslToHexLocal(next.h, next.s, next.l));
  };
  useEffect(() => {
    setPickerHsl(hexToHslLocal(state.colors[activeRole]));
  }, [activeRole, state.colors]);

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

  return (
    <section className="df" data-testid="direction-studio">
      <div className="df-top">
        <div>
          <h2 className="df-title">What should it feel like?</h2>
          <p className="df-why" data-testid="aesthetic-why">{rec.why}</p>
        </div>
        <div className="df-top__actions">
          <button type="button" className="df-btn df-btn--ghost" data-testid="design-undo" onClick={undo} disabled={!history.length}>Undo</button>
          <button type="button" className="df-btn df-btn--primary" data-testid="accept-all" onClick={applyPatch}>Use this look</button>
        </div>
      </div>

      <div className="df-layout">
        <div className="df-main">
          {/* 1. Aesthetics first: real pictures from different places */}
          <section className="df-section" data-testid="aesthetic-worlds">
            <div className="df-section__head">
              <h3>Pick a world you can see</h3>
              <p>Every picture is a real work from a museum or a real product page. Pick the one that feels right.</p>
            </div>
            <div className="df-filters">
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
              {onOpenLibrary && <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="open-library" onClick={onOpenLibrary}>See all styles and references</button>}
            </div>
            {sortedCards.length === 0 && <p className="df-empty" role="status">No world matches that search. Clear the search to see all worlds.</p>}
            <div className="df-grid" data-testid="aesthetic-cards">
              {sortedCards.map((item) => {
                const selected = item.id === state.selectedAestheticId;
                const isBroken = Boolean(broken[item.id]);
                return (
                  <article key={item.id} className={`df-card${selected ? ' is-selected' : ''}`} data-testid="aesthetic-card" data-aesthetic-id={item.id} data-selected={selected ? 'true' : 'false'} data-broken={isBroken ? 'true' : 'false'}>
                    <button type="button" className="df-card__view" data-testid="aesthetic-open" onClick={() => setLightboxId(item.id)} aria-label={`Open ${item.name} details`}>
                      <img
                        src={item.thumb}
                        alt={`${item.name}: real ${item.sourceFamily.toLowerCase()} image`}
                        data-testid="aesthetic-card-image"
                        loading="lazy"
                        onError={() => setBroken((prev) => ({ ...prev, [item.id]: true }))}
                      />
                      {selected && <span className="df-card__badge">Chosen</span>}
                    </button>
                    <div className="df-card__body">
                      <h4>{item.name}</h4>
                      <p className="df-card__feeling">{item.feeling}</p>
                      <p className="df-card__meta">{item.sourceFamily} · {item.rightsTier === 'exportable' ? 'Open licence' : 'Inspiration only'}</p>
                      {isBroken && <p className="df-card__broken" role="alert">This picture did not load. It cannot be chosen as a real look.</p>}
                      <div className="df-card__actions">
                        <button type="button" className={`df-chip${selected ? ' is-on' : ''}`} data-testid="aesthetic-choose" onClick={() => chooseAesthetic(item)} disabled={isBroken}>{selected ? 'Chosen' : 'Choose'}</button>
                        <button type="button" className={`df-chip${state.likedAesthetics.includes(item.id) ? ' is-on' : ''}`} data-testid="aesthetic-more" aria-label={`More like ${item.name}`} onClick={() => commit((prev) => ({ ...prev, likedAesthetics: prev.likedAesthetics.includes(item.id) ? prev.likedAesthetics.filter((id) => id !== item.id) : [...prev.likedAesthetics, item.id], lessAesthetics: prev.lessAesthetics.filter((id) => id !== item.id) }))}>More like this</button>
                        <button type="button" className={`df-chip${state.lessAesthetics.includes(item.id) ? ' is-on' : ''}`} data-testid="aesthetic-less" aria-label={`Less like ${item.name}`} onClick={() => commit((prev) => ({ ...prev, lessAesthetics: prev.lessAesthetics.includes(item.id) ? prev.lessAesthetics.filter((id) => id !== item.id) : [...prev.lessAesthetics, item.id], likedAesthetics: prev.likedAesthetics.filter((id) => id !== item.id) }))}>Less like this</button>
                        <button type="button" className="df-chip" data-testid="aesthetic-reject" aria-label={`Reject ${item.name}`} onClick={() => commit((prev) => ({ ...prev, rejectedAesthetics: prev.rejectedAesthetics.includes(item.id) ? prev.rejectedAesthetics : [...prev.rejectedAesthetics, item.id] }))}>Not for me</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {state.rejectedAesthetics.length > 0 && (
              <p className="df-note" data-testid="rejected-list">Not for you: {state.rejectedAesthetics.map((id) => aestheticById(id).name).join(', ')}. They stay out of the list until you bring them back. <button type="button" className="df-link" onClick={() => commit((prev) => ({ ...prev, rejectedAesthetics: [] }))}>Bring all back</button></p>
            )}
          </section>

          {/* 2. Five-color selector: primary surface */}
          <section className="df-section df-colors" data-testid="five-color-selector">
            <div className="df-section__head">
              <h3>Pick your five colors</h3>
              <p>Tap a color to edit it. Every change shows in the preview at once. Lock the ones you love.</p>
            </div>
            <div className="df-roles">
              {PRIMARY_ROLES.map((info) => {
                const locked = state.lockedRoles.includes(info.role);
                return (
                  <div key={info.role} className={`df-role${activeRole === info.role ? ' is-active' : ''}${locked ? ' is-locked' : ''}`} data-testid="color-role" data-role={info.role} data-locked={locked ? 'true' : 'false'} onClick={() => setActiveRole(info.role)}>
                    <label className="df-role__swatch" style={{ background: state.colors[info.role] }}>
                      <input type="color" value={state.colors[info.role]} data-testid={`color-pick-${info.role}`} aria-label={`Pick ${info.label} color`} onChange={(event) => { setActiveRole(info.role); updateColor(info.role, event.target.value); }} />
                      <span className="df-role__hex">{state.colors[info.role]}</span>
                    </label>
                    <div className="df-role__body">
                      <strong>{info.label}</strong>
                      <span>{info.job}</span>
                      <span className="df-role__use">Shows on: {info.previewUse}</span>
                      <div className="df-role__controls">
                        <input className="df-input df-input--sm" data-testid={`color-hex-${info.role}`} value={state.colors[info.role]} aria-label={`${info.label} hex value`} onChange={(event) => { setActiveRole(info.role); updateColor(info.role, event.target.value); }} onFocus={() => setActiveRole(info.role)} />
                        <button type="button" className={`df-chip${locked ? ' is-on' : ''}`} data-testid={`color-lock-${info.role}`} aria-pressed={locked} onClick={() => commit((prev) => ({ ...prev, lockedRoles: toggleRoleLock(prev.lockedRoles, info.role) }))}>{locked ? 'Locked' : 'Lock'}</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="df-picker" data-testid="color-picker">
              <div className="df-picker__head">
                <strong>Editing {PRIMARY_ROLES.find((item) => item.role === activeRole)?.label}</strong>
                <span>Use the sliders, the color wheel in the swatch, or type a hex value.</span>
              </div>
              <div className="df-sliders">
                  <label>Hue <input type="range" min={0} max={360} value={Math.round(pickerHsl.h)} data-testid="color-slider-h" onChange={(event) => editHsl('h', Number(event.target.value))} /></label>
                  <label>Saturation <input type="range" min={0} max={100} value={Math.round(pickerHsl.s * 100)} data-testid="color-slider-s" onChange={(event) => editHsl('s', Number(event.target.value) / 100)} /></label>
                  <label>Lightness <input type="range" min={4} max={96} value={Math.round(pickerHsl.l * 100)} data-testid="color-slider-l" onChange={(event) => editHsl('l', Number(event.target.value) / 100)} /></label>
                </div>
            </div>

            <div className="df-tools">
              <div className="df-tool">
                <label htmlFor="df-swap-from">Swap roles</label>
                <div className="df-row">
                  <select id="df-swap-from" className="df-input" data-testid="color-swap-from" value={swapFrom} onChange={(event) => setSwapFrom(event.target.value as PrimaryRole)}>{PRIMARY_ROLES.map((item) => <option key={item.role} value={item.role}>{item.label}</option>)}</select>
                  <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-swap" onClick={() => commit((prev) => ({ ...prev, ...swapRoleColors(prev.colors, prev.lockedRoles, swapFrom, swapTo), colorSource: 'custom' as const, colorSourceLabel: 'Hand-picked colors', templateName: '' }))}>Swap with</button>
                  <select className="df-input" data-testid="color-swap-to" value={swapTo} onChange={(event) => setSwapTo(event.target.value as PrimaryRole)}>{PRIMARY_ROLES.map((item) => <option key={item.role} value={item.role}>{item.label}</option>)}</select>
                </div>
              </div>
              <div className="df-tool">
                <label htmlFor="df-harmony">Colour harmony</label>
                <div className="df-row">
                  <select id="df-harmony" className="df-input" data-testid="color-harmony" value={state.harmonyMode} onChange={(event) => commit((prev) => ({ ...prev, harmonyMode: event.target.value as FlowState['harmonyMode'] }))}>
                    {HARMONY_MODES.map((mode) => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
                  </select>
                  <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-regenerate" onClick={() => { const result = regenerateUnlocked(state.colors, state.lockedRoles, state.harmonyMode, history.length); commit((prev) => ({ ...prev, colors: result.colors, colorSource: 'harmony' as const, colorSourceLabel: `Harmony: ${HARMONY_MODES.find((mode) => mode.id === prev.harmonyMode)?.label ?? ''}`, templateName: '' })); }}>Regenerate unlocked</button>
                  <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-randomize" onClick={() => { const result = randomizeHarmony(state.colors, state.lockedRoles, state.harmonyMode, history.length + Math.floor(Date.now() % 997)); commit((prev) => ({ ...prev, colors: result.colors, colorSource: 'harmony' as const, colorSourceLabel: 'Harmony: surprise variant', templateName: '' })); }}>Surprise me</button>
                </div>
                <p className="df-note">{HARMONY_MODES.find((mode) => mode.id === state.harmonyMode)?.plain} Technical name: {state.harmonyMode}.</p>
              </div>
            </div>

            <div className="df-tools">
              <div className="df-tool">
                <label htmlFor="df-describe">Describe colors in words</label>
                <div className="df-row">
                  <input id="df-describe" className="df-input" data-testid="color-describe-input" value={describeText} onChange={(event) => setDescribeText(event.target.value)} placeholder="warm paper, deep teal, soft night blue" />
                  <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-describe-apply" onClick={() => { const result = describeColors(describeText, state.colors); setDescribeNote(result.label); commit((prev) => ({ ...prev, colors: result.colors, lockedRoles: [], colorSource: 'describe' as const, colorSourceLabel: 'Described colors', templateName: '' })); }}>Make five colors</button>
                </div>
                {describeNote && <p className="df-note" role="status">{describeNote}. Assumption: colors you did not name kept their current role.</p>}
              </div>
              <div className="df-tool">
                <label>From a picture</label>
                <div className="df-row">
                  <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-extract" onClick={() => { const result = extractColorsFromReference({ ground: card.imagePalette[0], ink: card.imagePalette[1], soft: card.imagePalette[2], accent: card.imagePalette[3], line: card.imagePalette[4] }); setExtractNote(result.note); commit((prev) => ({ ...prev, colors: result.colors, lockedRoles: [], colorSource: 'extract' as const, colorSourceLabel: `Colors from ${card.name}`, templateName: '' })); }}>Take colors from {card.name}</button>
                  <span className="df-note">{extractNote || 'Uses the colors recorded from the real image pixels of the chosen world.'}</span>
                </div>
              </div>
              <div className="df-tool">
                <label htmlFor="df-palette-search">Search ready-made schemes</label>
                <div className="df-row">
                  <input id="df-palette-search" className="df-input" data-testid="color-search" type="search" placeholder="sage, night, paper, rust" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
                  <select className="df-input" data-testid="color-family" value={searchFamily} onChange={(event) => setSearchFamily(event.target.value)} aria-label="Scheme family">
                    <option value="">All families</option>
                    {families.map((family) => <option key={family} value={family}>{family}</option>)}
                  </select>
                </div>
                <div className="df-results" data-testid="color-search-results">
                  {paletteResults.map((preset) => (
                    <button key={preset.id} type="button" className="df-result" data-testid="color-search-result" onClick={() => commit((prev) => ({ ...prev, colors: { ...preset.colors }, lockedRoles: [], colorSource: 'preset' as const, colorSourceLabel: preset.name, templateName: '' }))}>
                      <span className="df-result__swatches">{PALETTE_ROLES.map((role) => <i key={role} style={{ background: preset.colors[role] }} />)}</span>
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="df-contrast" data-testid="color-contrast">
              <div>
                <strong>Readability check</strong>
                <ul>
                  {contrastRows.map((row) => (
                    <li key={row.label} className={row.pass ? 'is-pass' : 'is-fail'}>
                      <span>{row.label}</span>
                      <b>{row.ratio.toFixed(2)}:1 {row.pass ? 'Pass' : 'Fail'}</b>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="df-contrast__action">
                <p className={risk.risky || !contrast.ok ? 'df-risk' : 'df-pass'} data-testid="color-contrast-note">{risk.risky ? risk.plain : !contrast.ok ? `Some text is hard to read: ${contrastRows.filter((row) => !row.pass).map((row) => `${row.label} (${row.ratio.toFixed(2)}:1, needs ${row.min}:1)`).join('; ')}. Fix it with the button below, or change one of those colors by hand.` : risk.plain}</p>
                {!contrast.ok && (
                  <>
                    <p className="df-note">{contrast.message}</p>
                    <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-repair" onClick={() => { const result = contrastReport(state.colors, state.lockedRoles); setRepairNote(result.message); commit((prev) => ({ ...prev, colors: result.colors, colorSource: 'custom' as const, colorSourceLabel: 'Contrast repaired', templateName: '' })); }}>Fix contrast without touching locked colors</button>
                  </>
                )}
                {repairNote && <p className="df-note" role="status">{repairNote}</p>}
              </div>
            </div>

            <div className="df-templates" data-testid="color-templates">
              <div className="df-section__head">
                <h3>Save your own color template</h3>
                <p>Name this scheme, keep it, and pick it again here or on your next project.</p>
              </div>
              <div className="df-row">
                <input className="df-input" data-testid="color-template-name" value={templateName} placeholder="Name this color scheme" onChange={(event) => setTemplateName(event.target.value)} aria-label="Template name" />
                <button type="button" className="df-btn df-btn--primary df-btn--sm" data-testid="color-template-save" onClick={() => { const saved = savePaletteTemplate({ name: templateName, colors: state.colors, lockedRoles: state.lockedRoles }); setTemplates(loadPaletteTemplates()); setTemplateName(saved.name); commit((prev) => ({ ...prev, templateName: saved.name, colorSourceLabel: `${saved.name} (Yours)`, colorSource: 'template' as const })); }}>Save template</button>
              </div>
              {templates.length === 0 && <p className="df-note">No saved templates yet.</p>}
              <ul className="df-template-list">
                {templates.map((template) => (
                  <li key={template.id} className="df-template" data-testid="color-template-row" data-template-name={template.name}>
                    <span className="df-template__swatches">{PRIMARY_ROLES.map((info) => <i key={info.role} style={{ background: template.colors[info.role] }} />)}</span>
                    <strong>{template.name}</strong>
                    <span className="df-template__yours">Yours</span>
                    <div className="df-card__actions">
                      <button type="button" className="df-chip" data-testid="color-template-apply" onClick={() => { commit((prev) => ({ ...prev, colors: { ...template.colors }, lockedRoles: (template.lockedRoles ?? []).filter((role): role is PrimaryRole => PRIMARY_ROLES.some((item) => item.role === role)), templateName: template.name, colorSource: 'template' as const, colorSourceLabel: `${template.name} (Yours)` })); setTemplateName(template.name); }}>Use</button>
                      <button type="button" className="df-chip" data-testid="color-template-rename" onClick={() => { const next = window.prompt('New template name', template.name); if (next) { renamePaletteTemplate(template.id, next); setTemplates(loadPaletteTemplates()); if (state.templateName === template.name) setTemplateName(next); } }}>Rename</button>
                      <button type="button" className="df-chip" data-testid="color-template-duplicate" onClick={() => { const list = duplicatePaletteTemplate(template.id); setTemplates(list); }}>Duplicate</button>
                      <button type="button" className="df-chip" data-testid="color-template-delete" onClick={() => { deletePaletteTemplate(template.id); setTemplates(loadPaletteTemplates()); }}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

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
                      <p>{item.feeling}</p>
                      <p className="df-motion-card__meta">{item.whereUsed}. {scaledDuration(item, selected ? state.motionIntensity : item.intensityDefault)}ms. {item.easingPlain}.</p>
                      <div className="df-card__actions">
                        <button type="button" className={`df-chip${selected ? ' is-on' : ''}`} data-testid={`motion-choose-${item.id}`} onClick={() => { commit((prev) => ({ ...prev, motionId: item.id, motionRejected: prev.motionRejected.filter((id) => id !== item.id) })); playMotion(item.id); }}>{selected ? 'Chosen' : 'Choose'}</button>
                        <button type="button" className="df-chip" data-testid={`motion-pause-${item.id}`} onClick={() => { setPaused((value) => (isPlaying ? !value : false)); }}>{paused && isPlaying ? 'Resume' : 'Pause'}</button>
                        <button type="button" className={`df-chip${compareId === item.id ? ' is-on' : ''}`} data-testid={`motion-compare-${item.id}`} onClick={() => setCompareId(compareId === item.id ? null : item.id)}>Compare</button>
                        <button type="button" className={`df-chip${state.motionLocked && selected ? ' is-on' : ''}`} data-testid={`motion-lock-${item.id}`} aria-pressed={state.motionLocked && selected} onClick={() => commit((prev) => ({ ...prev, motionId: item.id, motionLocked: !(prev.motionLocked && prev.motionId === item.id) }))}>Lock</button>
                        <button type="button" className="df-chip" data-testid={`motion-reject-${item.id}`} onClick={() => commit((prev) => ({ ...prev, motionRejected: prev.motionRejected.includes(item.id) ? prev.motionRejected : [...prev.motionRejected, item.id] }))}>Not for me</button>
                        <button type="button" className={`df-chip${state.motionLiked.includes(item.id) ? ' is-on' : ''}`} data-testid={`motion-more-${item.id}`} onClick={() => commit((prev) => ({ ...prev, motionLiked: prev.motionLiked.includes(item.id) ? prev.motionLiked.filter((id) => id !== item.id) : [...prev.motionLiked, item.id] }))}>More like this</button>
                        <button type="button" className={`df-chip${state.motionLess.includes(item.id) ? ' is-on' : ''}`} data-testid={`motion-less-${item.id}`} onClick={() => commit((prev) => ({ ...prev, motionLess: prev.motionLess.includes(item.id) ? prev.motionLess.filter((id) => id !== item.id) : [...prev.motionLess, item.id], motionIntensity: Math.max(10, prev.motionIntensity - 15) }))}>Less like this</button>
                      </div>
                      {selected && (
                        <label className="df-intensity">Intensity {state.motionIntensity}%
                          <input type="range" min={10} max={100} value={state.motionIntensity} data-testid="motion-intensity" onChange={(event) => commit((prev) => ({ ...prev, motionIntensity: Number(event.target.value) }))} />
                        </label>
                      )}
                      <details className="df-details" data-testid={`motion-details-${item.id}`}>
                        <summary>Exact motion tokens</summary>
                        <ul data-testid="motion-tokens">
                          {motionCompilerTokens(item, selected ? state.motionIntensity : item.intensityDefault, state.reducedMotion).map((token) => <li key={token}>{token}</li>)}
                        </ul>
                        <p>Allowed: {item.allowed} Banned: {item.banned} Proof: {item.proof}</p>
                        <p>Reduced motion: {item.reducedReplacement}</p>
                      </details>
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
                      <strong>{option.name}</strong>
                      <span>{option.plainEffect}</span>
                      <small>{option.trait}</small>
                    </button>
                  ))}
                </div>
                {categoryOptions.length > 3 && (
                  <details className="df-details">
                    <summary>More {FINE_TUNE_CATEGORIES.find((item) => item.key === activeCategory)?.label} choices</summary>
                    <div className="df-options">
                      {categoryOptions.slice(3).map((option) => (
                        <button key={option.id} type="button" className={`df-option${state.categoryPicks[activeCategory] === option.id ? ' is-selected' : ''}`} data-testid="category-option" data-option-id={option.id} onClick={() => commit((prev) => ({ ...prev, categoryPicks: { ...prev.categoryPicks, [activeCategory]: option.id }, categoryCustom: { ...prev.categoryCustom, [activeCategory]: '' } }))}>
                          <strong>{option.name}</strong>
                          <span>{option.plainEffect}</span>
                          <small>{option.trait}</small>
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
        </div>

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
          />
          <ul className="df-recipe" data-testid="design-recipe">
            <li data-changed={changed.includes('aesthetic') ? 'true' : undefined}><span>World</span><strong>{card.name}</strong></li>
            <li data-changed={changed.includes('colors') || changed.includes('template') ? 'true' : undefined}><span>Colors</span><strong>{state.templateName ? `${state.templateName}` : state.colorSourceLabel}{state.lockedRoles.length ? ` · ${state.lockedRoles.length} locked` : ''}</strong></li>
            <li data-changed={changed.includes('motion') ? 'true' : undefined}><span>Motion</span><strong>{motion.name} · {state.reducedMotion ? 'reduced' : `${state.motionIntensity}%`}</strong></li>
            <li data-changed={changed.includes('imagery') ? 'true' : undefined}><span>Picture</span><strong>{imagery.name}</strong></li>
            {FINE_TUNE_CATEGORIES.filter((category) => state.categoryPicks[category.key] || state.categoryCustom[category.key]).map((category) => (
              <li key={category.key} data-changed="true"><span>{category.label}</span><strong>{state.categoryCustom[category.key] || optionFor(state.categoryPicks[category.key])?.name}</strong></li>
            ))}
          </ul>
          <p className="df-note" data-testid="preview-changed">{changed.length > 0 ? `Changed from the starting look: ${changed.map((item) => item.replace('template', 'saved template')).join(', ')}.` : 'No changes yet from the starting look.'}</p>
        </aside>
      </div>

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
                <dt>Where it comes from</dt><dd>{lightboxCard.sourceFamily} · {lightboxCard.sourceName}</dd>
                <dt>Rights</dt><dd>{lightboxCard.rightsTier === 'exportable' ? 'Open licence, exportable' : 'Inspiration only, never exported as an asset'} · {lightboxCard.licence}</dd>
                <dt>Source</dt><dd><a href={lightboxCard.sourceUrl} target="_blank" rel="noreferrer">Open the source page</a></dd>
              </dl>
              <div className="df-lightbox__roles" role="group" aria-label="How to use this reference">
                {(['base', 'accent', 'reject'] as const).map((role) => (
                  <button key={role} type="button" className={`df-chip${state.referenceRole === role ? ' is-on' : ''}`} data-testid={`reference-role-${role}`} aria-pressed={state.referenceRole === role} onClick={() => commit((prev) => ({ ...prev, referenceRole: role, excludedTraits: role === 'reject' ? [...new Set([...prev.excludedTraits, lightboxCard.name])] : prev.excludedTraits }))}>{role === 'base' ? 'Use as main feeling' : role === 'accent' ? 'Borrow one accent only' : 'Never use this'}</button>
                ))}
              </div>
              <p className="df-note">{state.referenceRole === 'accent' ? 'Only colour is borrowed from this picture. Its layout, type and imagery stay out.' : state.referenceRole === 'reject' ? 'This picture is recorded as a rejected reference and never enters the build.' : 'Main feeling: colour, mood and layout may be adapted. Nothing is copied.'}</p>
              <button type="button" className="df-btn df-btn--primary" onClick={() => { chooseAesthetic(lightboxCard); setLightboxId(null); }}>Choose this world</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* small local HSL helpers for the sliders (kept here so the slider state stays in sync) */
function hexToHslLocal(hex: string): { h: number; s: number; l: number } {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

function hslToHexLocal(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}
