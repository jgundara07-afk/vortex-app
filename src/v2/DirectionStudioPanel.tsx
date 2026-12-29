// Direction studio (live-verdict redesign): beginner sees three direction cards, one recommended,
// one primary action and one plain line of why per card. Change opens one category at a time with
// three visual choices first, search inside the category, and "Make my own" always visible.
// Pro details keep the full control set collapsed. Custom palettes and aesthetics are saved as "Yours".
import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import {
  DIRECTION_CATEGORIES,
  acceptAll,
  applyCustomAesthetic,
  axisOptions,
  banTrait,
  changeOneCategory,
  compareView,
  createDirectionStudio,
  directionCompilePatch,
  feedbackDirection,
  lessLikeThis,
  mixCategory,
  moreLikeThis,
  regenerateAxis,
  regenerateUnlocked,
  rejectDirection,
  resetToRecommended,
  resolveAxis,
  saveCustomAesthetic,
  composeHybrid,
  setCustomAxis,
  duplicateCustomAesthetic,
  renameCustomAesthetic,
  exportCustomAesthetic,
  deleteCustomAesthetic,
  searchCustomAesthetics,
  mixCustomAesthetic,
  searchAxis,
  toggleLock,
  undoDirection,
  useDirection as applyDirection,
  visualPreviewModel,
  type DirectionCategory,
  type DirectionModel,
  type DirectionStudioInput,
  type DirectionStudioState,
  type FeedbackKind,
} from '../designLibrary/slice5Directions.ts';
import { PALETTE_ROLES, normalizeHex, type PaletteColors } from '../designLibrary/slice4Palettes.ts';
import type { AppliedPalette } from './PaletteStudioPanel.tsx';
import {
  DEFAULT_COLORS,
  deletePaletteTemplate,
  duplicatePaletteTemplate,
  exportPaletteTemplateTokens,
  loadAestheticTemplates,
  loadPaletteTemplates,
  renamePaletteTemplate,
  saveAestheticTemplates,
  savePaletteTemplate,
  type PaletteTemplate,
} from './customTemplates.ts';

const CATEGORY_LABELS: Record<DirectionCategory, string> = {
  aesthetic: 'Aesthetic',
  typography: 'Typography',
  layout: 'Layout',
  palette: 'Palette',
  material: 'Material',
  motion: 'Motion',
  effects: 'Effects',
  sound: 'Sound',
  copyVoice: 'Copy voice',
  accessibility: 'Accessibility',
  imagery: 'Imagery',
  components: 'Components',
  libraries: 'Libraries',
  references: 'References',
};

const TEXTURE_BY_PACK: Record<string, string> = {
  'pixel-16bit': 'tex-pixel',
  'pixel-16bit-color': 'tex-pixel',
  editorial: 'tex-paper',
  'editorial-paper': 'tex-paper',
  'brutalist-raw': 'tex-stone',
  industrial: 'tex-metal',
  'analog-synth': 'tex-metal',
  synth: 'tex-metal',
  print: 'tex-halftone',
  retro: 'tex-scanlines',
};

function textureClassFor(direction: DirectionModel): string {
  const key = Object.keys(TEXTURE_BY_PACK).find((token) => direction.packId.includes(token));
  if (key) return TEXTURE_BY_PACK[key];
  const hay = `${direction.name} ${direction.tier}`.toLowerCase();
  if (/pixel|8-bit|16-bit/.test(hay)) return 'tex-pixel';
  if (/paper|editorial|print/.test(hay)) return 'tex-paper';
  if (/metal|synth|industrial/.test(hay)) return 'tex-metal';
  if (/scan|retro|crt/.test(hay)) return 'tex-scanlines';
  if (/stone|brutal/.test(hay)) return 'tex-stone';
  return '';
}

const FEEDBACK: Array<{ kind: FeedbackKind; label: string }> = [
  { kind: 'too-much', label: 'Too much' },
  { kind: 'too-plain', label: 'Too plain' },
  { kind: 'wrong-era', label: 'Wrong era' },
  { kind: 'wrong-colors', label: 'Wrong colours' },
  { kind: 'wrong-type', label: 'Wrong type' },
  { kind: 'wrong-layout', label: 'Wrong layout' },
  { kind: 'wrong-motion', label: 'Wrong motion' },
];

function ArchetypePreview({ direction }: { direction: DirectionModel }) {
  const preview = visualPreviewModel(direction);
  const content = direction.content;
  const p = preview;
  const ground = p.tokens.find((token) => token.name === 'ground')?.hex ?? '#F4EFE6';
  const ink = p.tokens.find((token) => token.name === 'ink')?.hex ?? '#1F1B16';
  const surface = p.tokens.find((token) => token.name === 'surface')?.hex ?? '#FFFFFF';
  const soft = p.tokens.find((token) => token.name === 'soft')?.hex ?? '#5D534B';
  const accent = p.tokens.find((token) => token.name === 'accent')?.hex ?? '#2F6F5E';
  const line = p.tokens.find((token) => token.name === 'line')?.hex ?? '#D8D2C6';
  const style: CSSProperties = {
    background: ground,
    color: ink,
    fontFamily: p.fontFamily,
    borderColor: line,
    borderStyle: p.geometry === 'pixel' ? 'dashed' : 'solid',
    borderWidth: p.borderWidth,
    borderRadius: p.radius,
    imageRendering: p.geometry === 'pixel' ? 'pixelated' : 'auto',
  };
  return (
    <div className={`s5-preview${textureClassFor(direction) ? ` ${textureClassFor(direction)}` : ''}`} style={style} data-testid="direction-preview" data-archetype={p.archetype} data-tier={p.tier} data-pack={p.packId} data-geometry={p.geometry}>
      <div className="s5-preview__top">
        <strong>{content.productTitle}</strong>
        <span>{content.eyebrow}</span>
      </div>
      <div className="s5-preview__screen">
        <div className="s5-preview__main" style={{ background: surface, borderColor: line }}>
          <span className="s5-preview__eyebrow">{content.screenTitle}</span>
          <p className="s5-preview__prompt">{content.prompt}</p>
          {p.archetype === 'booking-flow' ? (
            <div className="s5-preview__slots">
              {content.items.map((item) => <span key={item} className="s5-preview__slot" data-slot>{item}</span>)}
            </div>
          ) : p.archetype === 'game-quest-map' ? (
            <div className="s5-preview__map">
              {content.items.map((item, index) => <span key={item} className="s5-preview__node" data-node style={{ borderColor: index === 0 ? accent : undefined }}><i style={{ background: index === 0 ? accent : soft }} />{item}</span>)}
            </div>
          ) : p.archetype === 'music-library-player' ? (
            <div className="s5-preview__tracks">
              {content.items.map((item, index) => <span key={item} data-track className={index === 0 ? 'is-on' : ''} style={index === 0 ? { borderColor: accent } : undefined}>{item}</span>)}
            </div>
          ) : p.archetype === 'finance-dashboard' ? (
            <div className="s5-preview__table">
              {content.items.map((item) => <span key={item} data-row>{item}</span>)}
            </div>
          ) : p.archetype === 'children-learning' ? (
            <div className="s5-preview__cards">
              {content.items.map((item) => <span key={item} data-card style={{ background: surface, borderColor: accent }}>{item}</span>)}
            </div>
          ) : (
            <div className="s5-preview__knobs">
              {content.items.map((item, index) => <span key={item} data-knob><i style={{ background: index % 2 === 0 ? accent : soft }} />{item}</span>)}
            </div>
          )}
          <button type="button" className="s5-preview__cta" style={{ background: accent, color: p.ctaText ?? ink }} tabIndex={-1}>{content.cta}</button>
        </div>
        <div className="s5-preview__type" style={{ borderColor: line, color: ink }}>
          <span style={{ fontFamily: p.fontFamily }}>Aa</span>
          <span>{direction.typography[0]?.font ?? p.fontFamily}</span>
        </div>
      </div>
      <div className="s5-preview__swatches" aria-label="Palette on surface">
        {p.swatchHexes.map((hex, index) => <i key={`${hex}-${index}`} style={{ background: hex }} />)}
      </div>
    </div>
  );
}

function paletteFromDirection(direction: DirectionModel | undefined): PaletteColors {
  const colors: PaletteColors = { ...DEFAULT_COLORS };
  if (!direction) return colors;
  for (const token of visualPreviewModel(direction).tokens) {
    if ((PALETTE_ROLES as readonly string[]).includes(token.name) && normalizeHex(token.hex)) {
      colors[token.name as keyof PaletteColors] = token.hex.toUpperCase();
    }
  }
  return colors;
}

export default function DirectionStudioPanel({
  input,
  onApplyDirection,
  onApplyPalette,
}: {
  input: DirectionStudioInput;
  onApplyDirection?: (patch: ReturnType<typeof directionCompilePatch>, accepted: boolean) => void;
  onApplyPalette?: (palette: AppliedPalette) => void;
}) {
  const inputKey = `${input.idea ?? ''}|${JSON.stringify(input.answers ?? {})}`;
  const [studio, setStudio] = useState<DirectionStudioState>(() => createDirectionStudio(input));
  const [studioKey, setStudioKey] = useState(inputKey);
  const [category, setCategory] = useState<DirectionCategory>('palette');
  const [mixCategoryId, setMixCategoryId] = useState<DirectionCategory>('effects');
  const [mixSource, setMixSource] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [banText, setBanText] = useState('');
  const [customName, setCustomName] = useState('');
  const [savedCustom, setSavedCustom] = useState<ReturnType<typeof saveCustomAesthetic> | null>(null);
  const [savedList, setSavedListState] = useState<Array<ReturnType<typeof saveCustomAesthetic>>>(() => loadAestheticTemplates<ReturnType<typeof saveCustomAesthetic>>());
  const [panelMode, setPanelMode] = useState<'cards' | 'compare' | 'change'>('cards');
  const [hybridNames, setHybridNames] = useState<string[]>(['pixel-16bit', 'editorial-paper', 'minimal-utility']);
  const [hybridWeights, setHybridWeights] = useState<string[]>(['60', '25', '15']);
  const [customAxisCategory, setCustomAxisCategory] = useState<DirectionCategory>('material');
  const [customAxisName, setCustomAxisName] = useState('');
  const [customAxisTokens, setCustomAxisTokens] = useState('');
  const [renameText, setRenameText] = useState('');
  const [customSearchQuery, setCustomSearchQuery] = useState('');
  const [exportedText, setExportedText] = useState('');
  const [makeOwn, setMakeOwn] = useState(false);

  // Custom palette builder state and saved "Yours" templates.
  const [paletteTemplates, setPaletteTemplates] = useState<PaletteTemplate[]>(() => loadPaletteTemplates());
  const [paletteDraft, setPaletteDraft] = useState<PaletteColors>(() => paletteFromDirection(createDirectionStudio(input).directions[0]));
  const [paletteName, setPaletteName] = useState('');
  const [paletteNote, setPaletteNote] = useState('');
  const [paletteRenameId, setPaletteRenameId] = useState('');
  const [paletteRenameText, setPaletteRenameText] = useState('');
  const [paletteExport, setPaletteExport] = useState('');

  // A changed brief resets the studio once; lock/undo within one brief never resets the flow.
  if (studioKey !== inputKey) {
    setStudioKey(inputKey);
    setStudio(createDirectionStudio(input));
  }

  const chosen = studio.directions.find((direction) => direction.packId === studio.selectedPackId) ?? studio.directions[0];
  const resolved = resolveAxis(studio, category);
  const alternatives = useMemo(() => axisOptions(studio, category), [studio, category]);
  const searchResults = useMemo(() => searchAxis(studio, category, searchQuery), [studio, category, searchQuery]);
  const compareDirections = compareView(studio);
  const mixSourceDefault = mixSource || studio.directions[1]?.packId || '';

  useEffect(() => {
    if (chosen) setPaletteDraft((current) => ({ ...current }));
  }, [chosen]);

  if (studio.directions.length === 0) {
    return (
      <div className="s5-studio" data-testid="direction-studio">
        <p className="s0-hint">No software direction screen for this idea. The redirect plan stays unchanged.</p>
      </div>
    );
  }

  function update(next: DirectionStudioState) {
    setStudio(next);
  }

  function setSavedList(next: Array<ReturnType<typeof saveCustomAesthetic>>) {
    setSavedListState(next);
    saveAestheticTemplates(next);
  }

  // Keyboard navigation: arrow keys move between enabled toolbar controls; native buttons keep Enter/Space.
  function onToolbarKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    if (!buttons.length) return;
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = index < 0 ? 0 : (index + 1) % buttons.length;
    if (event.key === 'ArrowLeft') nextIndex = index <= 0 ? buttons.length - 1 : index - 1;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = buttons.length - 1;
    event.preventDefault();
    buttons[nextIndex].focus();
  }

  function applyToBuild(state: DirectionStudioState, accept: boolean) {
    const patch = directionCompilePatch(state);
    onApplyDirection?.(patch, accept);
  }

  function saveCurrent() {
    const name = customName || `${chosen?.tier ?? 'Custom'} ${chosen?.name ?? 'composition'}`;
    const draft = saveCustomAesthetic(studio, name, 1);
    const previousVersions = savedList.filter((item) => item.id === draft.id).map((item) => item.version);
    const version = previousVersions.length ? Math.max(...previousVersions) + 1 : 1;
    const saved = version === 1 ? draft : saveCustomAesthetic(studio, name, version);
    setSavedCustom(saved);
    setSavedList([...savedList.filter((item) => item.id !== saved.id), saved]);
  }

  // ---- Custom palette lifecycle ----
  function updateDraft(role: keyof PaletteColors, value: string) {
    const clean = normalizeHex(value);
    setPaletteDraft((current) => ({ ...current, [role]: clean ?? value.toUpperCase() }));
  }

  function applyCustomPalette(colors: PaletteColors, label: string) {
    if (!onApplyPalette) return;
    onApplyPalette({ colors, label, mode: 'custom-hex', lockedRoles: [] });
    setPaletteNote(`${label} is now your palette.`);
  }

  function saveDraftPalette() {
    const name = paletteName.trim() || 'My palette';
    const valid = PALETTE_ROLES.every((role) => normalizeHex(paletteDraft[role]));
    if (!valid) {
      setPaletteNote('Every colour needs a hex value like #1A2B3C.');
      return;
    }
    const saved = savePaletteTemplate({ name, colors: paletteDraft });
    setPaletteTemplates(loadPaletteTemplates());
    setPaletteName('');
    setPaletteNote(`Saved "${saved.name}" under Yours. Use it again in any project.`);
  }

  function applyPaletteTemplate(template: PaletteTemplate) {
    setPaletteDraft({ ...template.colors });
    applyCustomPalette(template.colors, template.name);
  }

  return (
    <div className="s5-studio" data-testid="direction-studio" data-selected-direction={studio.selectedPackId} data-accepted={studio.accepted ? 'true' : 'false'}>
      <div
        className="s5-beginner"
        data-testid="beginner-surface"
        role="toolbar"
        aria-label="Direction controls"
        onKeyDown={onToolbarKeyDown}
      >
        <p className="s0-hint s5-beginner__hint">Three ways to build it. Pick one, or change any part.</p>
        <div className="s5-actions-row">
          <button
            type="button"
            className="s0-btn s0-btn--primary"
            data-testid="accept-all"
            onClick={() => { const next = acceptAll(studio); update(next); applyToBuild(next, true); }}
          >
            Use this direction
          </button>
        </div>
        <div className="s5-change-row" role="group" aria-label="Change one part">
          <span className="s5-change-row__label">Change</span>
          {DIRECTION_CATEGORIES.slice(0, 8).map((item) => (
            <button
              key={item}
              type="button"
              className={`s5-change-chip${panelMode === 'change' && category === item ? ' is-on' : ''}`}
              data-testid="change-one-category"
              data-category={item}
              onClick={() => { setPanelMode('change'); setCategory(item); setSearchQuery(''); setMakeOwn(false); setExportedText(''); }}
            >
              {CATEGORY_LABELS[item]}
            </button>
          ))}
        </div>
        <button type="button" className="s5-make-own-link" data-testid="custom-entry" onClick={() => { setPanelMode('change'); setCategory('palette'); setMakeOwn(true); }}>Make my own</button>
      </div>

      <details className="s5-pro" data-testid="direction-pro-details">
        <summary>Pro details: mix, lock, search, never-use and saved styles</summary>
        <div className="s5-pro__toolbar" role="group" aria-label="Pro direction controls">
          <label className="s5-field"><span className="s0-meta">Axis</span>
            <select data-testid="direction-category" value={category} onChange={(event) => setCategory(event.target.value as DirectionCategory)}>
              {DIRECTION_CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}
            </select>
          </label>
          <button type="button" className={`s0-btn s0-btn--ghost s0-btn--sm${studio.locks.includes(category) ? ' is-on' : ''}`} data-testid="lock-axis" aria-pressed={studio.locks.includes(category)} onClick={() => update(toggleLock(studio, category))}>{studio.locks.includes(category) ? 'Unlock' : 'Lock'} {CATEGORY_LABELS[category]}</button>
          <label className="s5-field"><span className="s0-meta">Mix this axis from</span>
            <select data-testid="mix-source" value={mixSourceDefault} onChange={(event) => setMixSource(event.target.value)}>
              {studio.directions.map((direction) => <option key={direction.packId} value={direction.packId}>{direction.tier} · {direction.name}</option>)}
            </select>
          </label>
          <label className="s5-field"><span className="s0-meta">Mix axis</span>
            <select data-testid="mix-category" value={mixCategoryId} onChange={(event) => setMixCategoryId(event.target.value as DirectionCategory)}>
              {DIRECTION_CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}
            </select>
          </label>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="mix-by-category" onClick={() => update(mixCategory(studio, mixCategoryId, mixSourceDefault))}>Mix by category</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="regenerate-axis" onClick={() => update(regenerateAxis(studio, category))}>Regenerate {CATEGORY_LABELS[category]}</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="regenerate-unlocked" onClick={() => update(regenerateUnlocked(studio))}>Regenerate unlocked</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="undo-direction" onClick={() => update(undoDirection(studio))}>Undo</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reset-recommended" onClick={() => update(resetToRecommended(studio))}>Reset to recommended</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="compare-toggle" onClick={() => setPanelMode(panelMode === 'compare' ? 'cards' : 'compare')}>{panelMode === 'compare' ? 'Back to cards' : 'Compare'}</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="change-one-category-pro" onClick={() => { setPanelMode('change'); setMakeOwn(false); }}>Change {CATEGORY_LABELS[category]}</button>
        </div>
        <p className="s5-grounding" data-testid="closest-starting-point"><strong>Closest starting point:</strong> {studio.directions[0]?.name}. A labelled suggestion, not a forced preset.</p>
        <div className="s0-meta" data-testid="creation-paths">Six ways to begin with equal weight: preset start, reference-led, description-led, category-led, weighted hybrid, custom starting style. Current: <strong>{studio.grounding.creationPath ?? studio.grounding.origin}</strong>.</div>
        <div className="s0-meta" data-testid="weighted-influences">Weighted influences: {studio.grounding.influences.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ') || 'none set'}.</div>
        <div className="s5-custom" data-testid="custom-aesthetic-panel">
          <h4 className="s0-sub">Yours: saved starting styles</h4>
          <p className="s0-note">Saved starting styles stay local to you. They are not counted in the 50 starting styles, and existing projects keep their saved copy.</p>
          <div className="s5-custom__row">
            <input className="s0-input" data-testid="custom-aesthetic-name" value={customName} placeholder="Name your starting style" onChange={(event) => setCustomName(event.target.value)} />
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="save-custom-aesthetic" onClick={saveCurrent}>Save as my starting style</button>
            {savedCustom && <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="apply-custom-aesthetic" onClick={() => update(applyCustomAesthetic(savedCustom, studio))}>Use saved style</button>}
          </div>
          {savedCustom && <p className="s0-note" data-testid="custom-aesthetic-saved">Saved {savedCustom.name} v{savedCustom.version} under Yours.</p>}
          {savedList.length > 0 && <p className="s0-meta" data-testid="custom-aesthetic-list">Yours: {savedList.map((item) => `${item.name} v${item.version}`).join(', ')}</p>}
          {savedCustom && (
            <div className="s5-custom__row">
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="duplicate-custom-aesthetic" onClick={() => { const next = duplicateCustomAesthetic(savedCustom); setSavedCustom(next); setSavedList([...savedList, next]); }}>Duplicate</button>
              <input className="s0-input" data-testid="rename-custom-aesthetic-input" value={renameText} placeholder="New name" onChange={(event) => setRenameText(event.target.value)} />
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="rename-custom-aesthetic" onClick={() => { if (!renameText.trim()) return; const next = renameCustomAesthetic(savedCustom, renameText); setSavedCustom(next); setSavedList([...savedList.filter((item) => item.id !== next.id), next]); }}>Rename</button>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="export-custom-aesthetic" onClick={() => { setExportedText(exportCustomAesthetic(savedCustom)); }}>Export data</button>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="mix-custom-aesthetic" onClick={() => update(mixCustomAesthetic(studio, savedCustom))}>Mix saved style</button>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="delete-custom-aesthetic" onClick={() => { const result = deleteCustomAesthetic(savedCustom); setSavedList(savedList.filter((item) => item.id !== savedCustom.id)); setSavedCustom(null); setExportedText(`Deleted ${result.id}. Existing projects keep their saved copy.`); }}>Delete</button>
            </div>
          )}
          <div className="s5-custom__row">
            <input className="s0-input" data-testid="custom-search" value={customSearchQuery} placeholder="Search your styles" onChange={(event) => setCustomSearchQuery(event.target.value)} />
          </div>
          {savedList.length > 0 && (
            <div className="s0-meta" data-testid="custom-search-results">Yours: {searchCustomAesthetics(savedList, customSearchQuery).map((item) => `${item.name} v${item.version}`).join(', ') || 'none'}</div>
          )}
          {exportedText && <pre className="s0-meta" data-testid="custom-export-output">{exportedText}</pre>}
        </div>
        <div className="s5-pro__toolbar" role="group" aria-label="Pro search, never-use and hybrid">
          <input className="s0-input" data-testid="direction-search" value={searchQuery} placeholder={`Search inside ${CATEGORY_LABELS[category]}`} aria-label={`Search ${CATEGORY_LABELS[category]}`} onChange={(event) => setSearchQuery(event.target.value)} />
          <input className="s0-input" data-testid="ban-trait-input" value={banText} placeholder="Never use this trait" aria-label="Never use this trait" onChange={(event) => setBanText(event.target.value)} />
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="ban-trait" onClick={() => { if (banText.trim()) { update(banTrait(studio, banText)); setBanText(''); } }}>Never use this</button>
        </div>
        <div className="s5-hybrid" data-testid="hybrid-composer">
          <span className="s0-meta">Weighted hybrid</span>
          {[0, 1, 2].map((index) => (
            <span key={index} className="s5-hybrid__row">
              <select aria-label={`Style ${index + 1}`} value={hybridNames[index]} onChange={(event) => setHybridNames(hybridNames.map((name, i) => (i === index ? event.target.value : name)))}>
                {studio.directions.map((direction) => <option key={direction.packId} value={direction.packId}>{direction.name}</option>)}
              </select>
              <input aria-label={`Weight ${index + 1}`} value={hybridWeights[index]} onChange={(event) => setHybridWeights(hybridWeights.map((weight, i) => (i === index ? event.target.value : weight)))} />
            </span>
          ))}
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => update(composeHybrid(studio, hybridNames.map((name, index) => ({ id: name, name, weight: Number(hybridWeights[index]) || 0 }))))}>Compose hybrid</button>
        </div>
        <div className="s5-custom__row">
          <select aria-label="Custom entry part" data-testid="custom-axis-category" value={customAxisCategory} onChange={(event) => setCustomAxisCategory(event.target.value as DirectionCategory)}>
            {DIRECTION_CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}
          </select>
          <input className="s0-input" data-testid="custom-axis-name" value={customAxisName} placeholder="Name your own choice" aria-label="Custom choice name" onChange={(event) => setCustomAxisName(event.target.value)} />
          <input className="s0-input" data-testid="custom-axis-tokens" value={customAxisTokens} placeholder="Plain details, comma separated" aria-label="Custom choice details" onChange={(event) => setCustomAxisTokens(event.target.value)} />
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="set-custom-axis" onClick={() => { if (customAxisName.trim()) update(setCustomAxis(studio, customAxisCategory, customAxisName.trim(), customAxisTokens.split(',').map((t) => t.trim()).filter(Boolean))); }}>Use my own choice</button>
        </div>
        <div className="s5-field"><span className="s0-meta">Feedback chips</span>
          <div className="s5-feedback">
            {FEEDBACK.map((item) => (
              <button key={item.kind} type="button" className="s5-feedback__btn" data-testid="direction-feedback" data-feedback={item.kind} onClick={() => chosen && update(feedbackDirection(studio, chosen.packId, item.kind))}>{item.label}</button>
            ))}
          </div>
        </div>
        <div className="s0-meta" data-testid="resolved-axis-line">Resolved {CATEGORY_LABELS[category]}: {resolved.name}{studio.locks.includes(category) ? ' (locked)' : ''}.</div>
        {studio.locks.length > 0 && <p className="s0-meta" data-testid="direction-locks">Locked: {studio.locks.map((item) => CATEGORY_LABELS[item]).join(', ')}</p>}
        {panelMode === 'change' && (
          <div className="s5-change" data-testid="change-category-panel-pro">
            <div className="s5-choice-grid" data-testid="category-three-choices">
              {alternatives.slice(0, 3).map((option) => (
                <button key={option.optionId} type="button" className={`s5-choice${resolved.optionId === option.optionId ? ' is-on' : ''}`} data-testid="category-choice" data-option-id={option.optionId} onClick={() => update(changeOneCategory(studio, category, option.optionId))}>
                  {option.name}
                </button>
              ))}
            </div>
            {searchQuery.trim() && (
              <div className="s5-search-results" data-testid="direction-search-results">
                {searchResults.slice(0, 10).map((option) => (
                  <button key={option.optionId} type="button" className="s5-result" data-testid="direction-search-result" data-option-id={option.optionId} onClick={() => update(changeOneCategory(studio, category, option.optionId))}>
                    {option.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <p className="s5-selected-line" data-testid="selected-direction-summary">Selected: <strong>{chosen?.tier} · {chosen?.name}</strong> on {studio.archetype}.</p>
      </details>

      {panelMode === 'compare' ? (
        <div className="s5-compare" data-testid="compare-view">
          {compareDirections.map((direction) => (
            <article key={direction.packId} className="s5-compare__col" data-compare-pack={direction.packId}>
              <h3 className="s0-sub">{direction.tier} · {direction.name}</h3>
              <ArchetypePreview direction={direction} />
              <p className="s0-note">{direction.reason}</p>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="compare-use-direction" onClick={() => { update(applyDirection(studio, direction.packId)); applyToBuild(applyDirection(studio, direction.packId), false); }}>Use this direction</button>
            </article>
          ))}
        </div>
      ) : (
        <>
          <div className="s5-cards" data-testid="direction-cards">
            {studio.directions.map((direction) => {
              const on = studio.selectedPackId === direction.packId;
              return (
                <article key={direction.packId} className={`s5-card${on ? ' is-on' : ''}`} data-direction-card data-pack={direction.packId} data-selected={on ? 'true' : 'false'}>
                  <div className="s5-card__head">
                    <span className="s5-tier" data-tier-label={direction.tier}>{direction.tier}</span>
                    {direction.recommended && <span className="s0-picked" data-testid="recommended-badge">Recommended</span>}
                    {on && <span className="s0-picked" data-testid="selected-badge">Selected</span>}
                  </div>
                  <button
                    type="button"
                    className="s5-card__pick"
                    aria-label={`Select ${direction.tier} direction: ${direction.name}`}
                    aria-pressed={on}
                    onClick={() => { const next = applyDirection(studio, direction.packId); update(next); applyToBuild(next, false); }}
                  >
                    <h3 className="s5-card__name">{direction.name}</h3>
                    <ArchetypePreview direction={direction} />
                  </button>
                  <p className="s0-note" data-testid="direction-reason">{direction.reason}</p>
                  <div className="s5-card__actions">
                    <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="use-this-direction" onClick={() => { const next = applyDirection(studio, direction.packId); update(next); applyToBuild(next, false); }}>{on ? 'Selected' : 'Use this direction'}</button>
                    <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="more-like-this" onClick={() => update(moreLikeThis(studio, direction.packId))}>More like this</button>
                    <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="less-like-this" onClick={() => update(lessLikeThis(studio, direction.packId))}>Less like this</button>
                    <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reject-direction" onClick={() => update(rejectDirection(studio, direction.packId))}>Not this</button>
                  </div>
                  <details className="s5-card__pro" data-testid="direction-card-pro">
                    <summary>Why not? Details</summary>
                    <dl className="s5-facts">
                      <div><dt>Match</dt><dd data-testid="direction-score">{direction.score.toFixed(1)}</dd></div>
                      <div><dt>Type</dt><dd>{direction.typography.map((role) => role.font).slice(0, 2).join(' + ')}</dd></div>
                      <div><dt>Layout</dt><dd>{direction.layout[0]}</dd></div>
                      <div><dt>Weight</dt><dd data-testid="direction-weight">{studio.weights[direction.packId] ? `${studio.weights[direction.packId] > 0 ? '+' : ''}${studio.weights[direction.packId]}` : 'none yet'}</dd></div>
                    </dl>
                    <p className="s0-note"><strong>Trade-off:</strong> {direction.tradeoff}</p>
                  </details>
                </article>
              );
            })}
          </div>

          {panelMode === 'change' && (
            <div className="s5-change-panel" data-testid="change-panel">
              <div className="s5-change-panel__head">
                <h4 className="s0-sub">Change {CATEGORY_LABELS[category]}</h4>
                <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => { setPanelMode('cards'); setMakeOwn(false); }}>Done</button>
              </div>
              <div className="s5-choice-grid" data-testid="category-three-choices">
                {alternatives.slice(0, 3).map((option) => (
                  <button key={option.optionId} type="button" className={`s5-choice${resolved.optionId === option.optionId ? ' is-on' : ''}`} data-testid="category-choice" data-option-id={option.optionId} onClick={() => update(changeOneCategory(studio, category, option.optionId))}>
                    {option.name}
                  </button>
                ))}
              </div>
              <input className="s0-input" data-testid="change-search" value={searchQuery} placeholder={`Search inside ${CATEGORY_LABELS[category]}`} aria-label={`Search ${CATEGORY_LABELS[category]}`} onChange={(event) => setSearchQuery(event.target.value)} />
              {searchQuery.trim() && (
                <div className="s5-search-results" data-testid="change-search-results">
                  {searchResults.slice(0, 10).map((option) => (
                    <button key={option.optionId} type="button" className="s5-result" data-testid="category-search-result" data-option-id={option.optionId} onClick={() => update(changeOneCategory(studio, category, option.optionId))}>
                      {option.name}
                    </button>
                  ))}
                </div>
              )}
              <details className="s5-more-choices">
                <summary>More {CATEGORY_LABELS[category]} choices</summary>
                <div className="s5-search-results">
                  {alternatives.slice(3).map((option) => (
                    <button key={option.optionId} type="button" className="s5-result" data-testid="category-more-choice" onClick={() => update(changeOneCategory(studio, category, option.optionId))}>{option.name}</button>
                  ))}
                </div>
              </details>

              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="make-my-own" aria-pressed={makeOwn} onClick={() => setMakeOwn(!makeOwn)}>Make my own {CATEGORY_LABELS[category]}</button>

              {makeOwn && category === 'palette' && (
                <div className="s5-palette-maker" data-testid="custom-palette-maker">
                  <h5 className="s0-sub">Make your own palette</h5>
                  <div className="s5-palette-maker__grid">
                    {PALETTE_ROLES.map((role) => (
                      <label key={role} className="s5-palette-maker__field">
                        <span className="s0-meta">{role}</span>
                        <input type="color" aria-label={`${role} colour`} value={normalizeHex(paletteDraft[role]) ?? '#000000'} onChange={(event) => updateDraft(role, event.target.value)} />
                        <input className="s0-input" aria-label={`${role} hex`} data-testid={`palette-hex-${role}`} value={paletteDraft[role]} onChange={(event) => updateDraft(role, event.target.value)} />
                      </label>
                    ))}
                  </div>
                  <div className="s5-custom__row">
                    <input className="s0-input" data-testid="custom-palette-name" value={paletteName} placeholder="Name this palette" aria-label="Palette template name" onChange={(event) => setPaletteName(event.target.value)} />
                    <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="use-custom-palette" onClick={() => applyCustomPalette(paletteDraft, paletteName.trim() || 'My palette')}>Use this palette</button>
                    <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="save-custom-palette" onClick={saveDraftPalette}>Save as template</button>
                  </div>
                  {paletteNote && <p className="s0-note" role="status" data-testid="custom-palette-note">{paletteNote}</p>}
                  {paletteTemplates.length > 0 && (
                    <div className="s5-palette-yours" data-testid="custom-palette-list">
                      <h5 className="s0-sub">Yours</h5>
                      {paletteTemplates.map((template) => (
                        <div key={template.id} className="s5-palette-yours__row" data-testid="custom-palette-template" data-template-id={template.id}>
                          <span className="s5-palette-yours__swatches" aria-hidden="true">
                            {PALETTE_ROLES.map((role) => <i key={role} style={{ background: template.colors[role] }} />)}
                          </span>
                          {paletteRenameId === template.id ? (
                            <>
                              <input className="s0-input" aria-label="Rename palette template" value={paletteRenameText} onChange={(event) => setPaletteRenameText(event.target.value)} />
                              <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="confirm-rename-palette" onClick={() => { setPaletteTemplates(renamePaletteTemplate(template.id, paletteRenameText)); setPaletteRenameId(''); }}>Save name</button>
                            </>
                          ) : (
                            <strong>{template.name}</strong>
                          )}
                          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="use-palette-template" onClick={() => applyPaletteTemplate(template)}>Use</button>
                          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="rename-palette-template" onClick={() => { setPaletteRenameId(template.id); setPaletteRenameText(template.name); }}>Rename</button>
                          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="duplicate-palette-template" onClick={() => setPaletteTemplates(duplicatePaletteTemplate(template.id))}>Duplicate</button>
                          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="delete-palette-template" onClick={() => { setPaletteTemplates(deletePaletteTemplate(template.id)); if (paletteExport.includes(template.name)) setPaletteExport(''); }}>Delete</button>
                          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="export-palette-template" onClick={() => { const tokens = exportPaletteTemplateTokens(template); setPaletteExport(`${tokens.css}\n${tokens.json}`); }}>Export tokens</button>
                        </div>
                      ))}
                    </div>
                  )}
                  {paletteExport && <pre className="s0-meta" data-testid="custom-palette-export">{paletteExport}</pre>}
                </div>
              )}

              {makeOwn && category !== 'palette' && (
                <div className="s5-custom__row" data-testid="custom-axis-maker">
                  <input className="s0-input" data-testid="custom-axis-name-inline" value={customAxisName} placeholder={`Name your own ${CATEGORY_LABELS[category].toLowerCase()}`} aria-label="Custom choice name" onChange={(event) => setCustomAxisName(event.target.value)} />
                  <input className="s0-input" data-testid="custom-axis-tokens-inline" value={customAxisTokens} placeholder="Plain details, comma separated" aria-label="Custom choice details" onChange={(event) => setCustomAxisTokens(event.target.value)} />
                  <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="set-custom-axis-inline" onClick={() => { if (customAxisName.trim()) update(setCustomAxis(studio, category, customAxisName.trim(), customAxisTokens.split(',').map((t) => t.trim()).filter(Boolean))); }}>Use my own choice</button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
