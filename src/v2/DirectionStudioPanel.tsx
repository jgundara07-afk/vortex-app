// Slice 5 direction studio: visual Safe/Bold/Wild previews on named product archetypes,
// full direction controls, beginner Accept-all path and section 16 custom composition UI.
// Built from Vortex rules. No model lane ran.
import { useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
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
  const style: CSSProperties = {
    background: p.tokens.find((token) => token.name === 'ground')?.hex ?? '#F4EFE6',
    color: p.tokens.find((token) => token.name === 'ink')?.hex ?? '#1F1B16',
    fontFamily: p.fontFamily,
    borderColor: p.tokens.find((token) => token.name === 'line')?.hex ?? '#D8D2C6',
    borderStyle: p.geometry === 'pixel' ? 'dashed' : 'solid',
    borderWidth: p.borderWidth,
    borderRadius: p.radius,
    imageRendering: p.geometry === 'pixel' ? 'pixelated' : 'auto',
  };
  const surface = p.tokens.find((token) => token.name === 'surface')?.hex ?? '#FFFFFF';
  const soft = p.tokens.find((token) => token.name === 'soft')?.hex ?? '#5D534B';
  const accent = p.tokens.find((token) => token.name === 'accent')?.hex ?? '#2F6F5E';
  return (
    <div className="s5-preview" style={style} data-testid="direction-preview" data-archetype={p.archetype} data-tier={p.tier} data-pack={p.packId} data-geometry={p.geometry}>
      <div className="s5-preview__top">
        <strong>{content.productTitle}</strong>
        <span>{content.eyebrow}</span>
      </div>
      <div className="s5-preview__screen">
        <div className="s5-preview__main" style={{ background: surface, borderColor: p.tokens.find((token) => token.name === 'line')?.hex }}>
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
          <button type="button" className="s5-preview__cta" style={{ background: accent, color: p.ctaText ?? p.tokens.find((token) => token.name === 'ink')?.hex }} tabIndex={-1}>{content.cta}</button>
        </div>
        <div className="s5-preview__type" style={{ borderColor: p.tokens.find((token) => token.name === 'line')?.hex, color: p.tokens.find((token) => token.name === 'ink')?.hex ?? soft }}>
          <span style={{ fontFamily: p.fontFamily }}>Aa</span>
          <span>{direction.typography[0]?.font ?? p.fontFamily}</span>
        </div>
      </div>
      <div className="s5-preview__swatches" aria-label="Palette on surface">
        {p.swatchHexes.map((hex, index) => <i key={`${hex}-${index}`} style={{ background: hex }} />)}
      </div>
      <div className="s5-preview__meta">
        <span>{content.meta}</span>
        <span>{p.texture} · {p.borderWidth}px border · radius {p.radius}px</span>
      </div>
      <div className="s5-preview__motion" aria-label="Motion preview"><i style={{ background: accent }} /></div>
    </div>
  );
}

export default function DirectionStudioPanel({
  input,
  onApplyDirection,
}: {
  input: DirectionStudioInput;
  onApplyDirection?: (patch: ReturnType<typeof directionCompilePatch>, accepted: boolean) => void;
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
  const [savedList, setSavedList] = useState<Array<ReturnType<typeof saveCustomAesthetic>>>([]);
  const [panelMode, setPanelMode] = useState<'cards' | 'compare' | 'change'>('cards');
  const [hybridNames, setHybridNames] = useState<string[]>(['pixel-16bit', 'editorial-paper', 'minimal-utility']);
  const [hybridWeights, setHybridWeights] = useState<string[]>(['60', '25', '15']);
  const [customAxisCategory, setCustomAxisCategory] = useState<DirectionCategory>('material');
  const [customAxisName, setCustomAxisName] = useState('');
  const [customAxisTokens, setCustomAxisTokens] = useState('');
  const [renameText, setRenameText] = useState('');
  const [customSearchQuery, setCustomSearchQuery] = useState('');
  const [exportedText, setExportedText] = useState('');

  // A changed brief resets the studio once; lock/undo within one brief never resets the flow.
  if (studioKey !== inputKey) {
    setStudioKey(inputKey);
    setStudio(createDirectionStudio(input));
  }

  const sharedSignals = useMemo(() => {
    const answers = input.answers ?? {};
    const look = String(answers.look ?? '');
    const anti = String(answers.antiVision ?? answers.not ?? '');
    return { look, anti };
  }, [input.answers]);
  const hardBansText = studio.hardBans.length ? studio.hardBans.join(', ') : sharedSignals.anti;
  const chosen = studio.directions.find((direction) => direction.packId === studio.selectedPackId) ?? studio.directions[0];
  const resolved = resolveAxis(studio, category);
  const alternatives = useMemo(() => axisOptions(studio, category), [studio, category]);
  const searchResults = useMemo(() => searchAxis(studio, category, searchQuery), [studio, category, searchQuery]);
  const compareDirections = compareView(studio);
  const mixSourceDefault = mixSource || studio.directions[1]?.packId || '';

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
    setSavedList((current) => [...current.filter((item) => item.id !== saved.id), saved]);
  }

  return (
    <div className="s5-studio" data-testid="direction-studio" data-selected-direction={studio.selectedPackId} data-accepted={studio.accepted ? 'true' : 'false'}>
      <div className="s5-studio__head">
        <p className="s0-hint">Start from a direction, mix references and categories, or describe something new; Vortex will compose it. Safe, Bold and Wild share the same product content; the difference is the design.</p>
      </div>

      <div className="s5-beginner" data-testid="beginner-surface" role="group" aria-label="Beginner direction controls">
        <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="accept-all" onClick={() => { const next = acceptAll(studio); update(next); applyToBuild(next, true); }}>Accept all</button>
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
      </div>

      <details className="s5-pro" data-testid="direction-pro-details">
        <summary>Pro details: composition, hybrid, search, ban, feedback and custom aesthetic</summary>
        <p className="s5-grounding" data-testid="closest-starting-point"><strong>Closest starting point:</strong> {studio.directions[0]?.name} — a labelled suggestion, not a forced preset. Origin: {studio.grounding.origin} · creation path: {studio.grounding.creationPath ?? 'description-led'}. Canonical 50 are untouched by custom saves.</p>
        <div className="s0-meta" data-testid="creation-paths">Six creation paths with equal dignity: preset start, reference-led, description-led, category-led, weighted hybrid, custom aesthetic. Current: <strong>{studio.grounding.creationPath ?? studio.grounding.origin}</strong>. Novel compositions stay selected; closest canonical packs are suggestions only.</div>
        <div className="s0-meta" data-testid="weighted-influences">Weighted influences: {studio.grounding.influences.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ') || 'none'}{studio.grounding.novelComposition ? ' · novel composition preserved' : ''}</div>
        <div className="s0-meta" data-testid="reference-roles">Reference trait assignments: {(studio.grounding.referenceTraitAssignments ?? []).map((item) => `${item.referenceId} = ${item.role} only (${item.fields.join('/')})`).join('; ') || 'none — no reference role assigned yet'}</div>
        <div className="s5-custom" data-testid="hybrid-composer">
          <strong className="s0-sub">Weighted hybrid</strong>
          <div className="s5-custom__row">
            {[0, 1, 2].map((idx) => (
              <span key={idx}>
                <select className="s0-input" data-testid={`hybrid-influence-${idx}`} value={hybridNames[idx]} onChange={(event) => setHybridNames((current) => current.map((name, i) => i === idx ? event.target.value : name))}>
                  {['pixel-16bit', 'editorial-paper', 'minimal-utility', 'brutalist', 'analog-hardware', 'red-black-beige'].map((pack) => <option key={pack} value={pack}>{pack}</option>)}
                </select>
                <input className="s0-input" data-testid={`hybrid-weight-${idx}`} type="number" min="0" max="100" style={{ width: 64 }} value={hybridWeights[idx]} onChange={(event) => setHybridWeights((current) => current.map((weight, i) => i === idx ? event.target.value : weight))} />%
              </span>
            ))}
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="apply-hybrid" onClick={() => update(composeHybrid(studio, hybridNames.map((name, idx) => ({ name, weight: Number(hybridWeights[idx]) || 0 }))))}>Compose weighted hybrid</button>
          </div>
        </div>
        <div className="s5-custom" data-testid="custom-axis-composer">
          <strong className="s0-sub">Custom axis value</strong>
          <div className="s5-custom__row">
            <select className="s0-input" data-testid="custom-axis-category" value={customAxisCategory} onChange={(event) => setCustomAxisCategory(event.target.value as DirectionCategory)}>
              {(['palette', 'material', 'effects', 'typography', 'layout', 'motion'] as DirectionCategory[]).map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item] ?? item}</option>)}
            </select>
            <input className="s0-input" data-testid="custom-axis-name" value={customAxisName} placeholder="e.g. sun-warmed terracotta" onChange={(event) => setCustomAxisName(event.target.value)} />
            <input className="s0-input" data-testid="custom-axis-tokens" value={customAxisTokens} placeholder="tokens, comma separated" onChange={(event) => setCustomAxisTokens(event.target.value)} />
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="apply-custom-axis" onClick={() => { const next = setCustomAxis(studio, customAxisCategory, customAxisName, customAxisTokens.split(',').map((token) => token.trim()).filter(Boolean)); update(next); if (customAxisName.trim()) applyToBuild(next, false); }}>Apply custom value</button>
          </div>
          {studio.grounding.customValues.length > 0 && <p className="s0-meta" data-testid="custom-values">Custom values: {studio.grounding.customValues.map((item) => `${item.axis} = ${item.value} [${item.provenance}]`).join('; ')}</p>}
        </div>
        <div className="s5-shared" data-testid="shared-signals">
          <strong>Shared signals for all three cards:</strong> <span>{hardBansText || 'no hard bans stated'}</span> <span className="s0-meta">· lock and bans are applied to every direction</span>
        </div>

        <div className="s5-toolbar" role="toolbar" aria-label="Direction controls" onKeyDown={onToolbarKeyDown}>
        <button type="button" className={`s0-btn s0-btn--ghost s0-btn--sm${panelMode === 'compare' ? ' is-on' : ''}`} data-testid="compare-toggle" aria-pressed={panelMode === 'compare'} onClick={() => { setPanelMode(panelMode === 'compare' ? 'cards' : 'compare'); }}>Compare</button>
        <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="undo-direction" onClick={() => update(undoDirection(studio))} disabled={studio.history.length === 0}>Undo</button>
        <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reset-recommended" onClick={() => update(resetToRecommended(studio))}>Reset to recommended</button>
        <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="regenerate-unlocked" onClick={() => { update(regenerateUnlocked(studio)); setPanelMode('change'); }}>Regenerate unlocked</button>
        </div>
        <div className="s5-controls">
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="regenerate-axis" onClick={() => { update(regenerateAxis(studio, category)); setPanelMode('change'); }}>Regenerate one axis</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="change-one-category" onClick={() => setPanelMode('change')}>Change one category</button>
          <label className="s5-field"><span className="s0-meta">Search within {CATEGORY_LABELS[category]}</span>
            <input className="s0-input" data-testid="direction-search" value={searchQuery} placeholder="Search previews, traits, tokens" onChange={(event) => { setSearchQuery(event.target.value); setPanelMode('change'); }} />
          </label>
          <label className="s5-field"><span className="s0-meta">Ban trait</span>
            <input className="s0-input" data-testid="ban-trait-input" value={banText} placeholder="e.g. neon, brutalist" onChange={(event) => setBanText(event.target.value)} />
          </label>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="ban-trait" onClick={() => { if (banText.trim()) { update(banTrait(studio, banText)); setBanText(''); } }}>Ban this trait</button>
        </div>
      <p className="s5-status" role="status" data-testid="direction-status">{studio.lastNote} <span className="s0-meta">· Resolved {CATEGORY_LABELS[category]}: {resolved.name}{studio.locks.includes(category) ? ' (locked)' : ''} · Weights pass to Gate 2 INFERENCE.json when set.</span></p>
      {studio.locks.length > 0 && <p className="s0-meta" data-testid="direction-locks">Locked: {studio.locks.map((item) => CATEGORY_LABELS[item]).join(', ')}</p>}

      {panelMode === 'change' && (
        <div className="s5-change" data-testid="change-category-panel">
          <h3 className="s0-sub">Change one category: {CATEGORY_LABELS[category]}</h3>
          <div className="s5-choice-grid" data-testid="category-three-choices">
            {alternatives.slice(0, 3).map((option) => (
              <button key={option.optionId} type="button" className={`s5-choice${resolved.optionId === option.optionId ? ' is-on' : ''}`} data-testid="category-choice" data-option-id={option.optionId} onClick={() => update(changeOneCategory(studio, category, option.optionId))}>
                <span className="s5-choice__swatch" style={{ background: option.previewArchetype === 'booking-flow' ? '#F5EDE6' : '#222733' }} />
                <strong>{option.name}</strong>
                <span className="s0-meta">{option.plainEffect}</span>
                <span className="s0-meta">Fits: {option.compatibleWith} · {option.locked ? 'Locked' : 'Unlocked'}</span>
              </button>
            ))}
          </div>
          {searchQuery && (
            <div className="s5-search-results" data-testid="direction-search-results">
              <p className="s0-meta">{searchResults.length} result(s) for “{searchQuery}”; bans, rejected traits and locks are respected.</p>
              {searchResults.slice(0, 8).map((option) => (
                <button key={option.optionId} type="button" className="s5-result" data-testid="direction-search-result" data-option-id={option.optionId} onClick={() => update(changeOneCategory(studio, category, option.optionId))}>
                  <strong>{option.name}</strong> <span className="s0-meta">{option.plainEffect} · {option.locked ? 'Locked' : 'Selectable'}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="s5-custom" data-testid="custom-aesthetic-panel">
        <h3 className="s0-sub">Save as custom aesthetic</h3>
        <p className="s0-note">A custom aesthetic is versioned and labelled custom. It does not count toward the canonical 50, and existing projects keep their resolved snapshot.</p>
        <div className="s5-custom__row">
          <input className="s0-input" data-testid="custom-aesthetic-name" value={customName} placeholder="Name this composition" onChange={(event) => setCustomName(event.target.value)} />
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="save-custom-aesthetic" onClick={saveCurrent}>Save as custom aesthetic</button>
          {savedCustom && <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="apply-custom-aesthetic" onClick={() => update(applyCustomAesthetic(savedCustom, studio))}>Apply saved custom</button>}
        </div>
        {savedCustom && <p className="s0-note" data-testid="custom-aesthetic-saved">Saved {savedCustom.name} v{savedCustom.version} (custom; counted in canonical 50: {String(savedCustom.countedInCanonical50)}; origin {savedCustom.origin}; {savedCustom.previewArchetype}).</p>}
        {savedList.length > 0 && <p className="s0-meta" data-testid="custom-aesthetic-list">Custom library: {savedList.map((item) => `${item.name} v${item.version} [${item.label}]`).join(', ')}</p>}
        {savedCustom && (
          <div className="s5-custom__row">
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="duplicate-custom-aesthetic" onClick={() => { const next = duplicateCustomAesthetic(savedCustom); setSavedCustom(next); setSavedList((current) => [...current, next]); }}>Duplicate custom</button>
            <input className="s0-input" data-testid="rename-custom-aesthetic-input" value={renameText} placeholder="New custom name" onChange={(event) => setRenameText(event.target.value)} />
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="rename-custom-aesthetic" onClick={() => { if (!renameText.trim()) return; const next = renameCustomAesthetic(savedCustom, renameText); setSavedCustom(next); setSavedList((current) => [...current.filter((item) => item.id !== next.id), next]); }}>Rename custom</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="export-custom-aesthetic" onClick={() => { const out = exportCustomAesthetic(savedCustom); setExportedText(out); }}>Export structured data</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="mix-custom-aesthetic" onClick={() => update(mixCustomAesthetic(studio, savedCustom))}>Mix saved custom</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="delete-custom-aesthetic" onClick={() => { const result = deleteCustomAesthetic(savedCustom); setSavedList((current) => current.filter((item) => item.id !== savedCustom.id)); setSavedCustom(null); setExportedText(`Deleted ${result.id}; existing projects keep their resolved snapshot.`); }}>Delete custom</button>
          </div>
        )}
        <div className="s5-custom__row">
          <input className="s0-input" data-testid="custom-search" value={customSearchQuery} placeholder="Search custom aesthetics" onChange={(event) => setCustomSearchQuery(event.target.value)} />
        </div>
        {savedList.length > 0 && (
          <div className="s0-meta" data-testid="custom-search-results">Custom search results: {searchCustomAesthetics(savedList, customSearchQuery).map((item) => `${item.name} [${item.label}] v${item.version}`).join(', ') || 'none'}</div>
        )}
        {exportedText && <pre className="s0-meta" data-testid="custom-export-output">{exportedText}</pre>}
      </div>

      {chosen && (
        <p className="s5-selected-line" data-testid="selected-direction-summary">Selected: <strong>{chosen.tier} · {chosen.name}</strong> on {studio.archetype}; {studio.autoFilled.length ? `${studio.autoFilled.length} categories auto-filled by Accept all.` : `${studio.locks.length} locked category(ies), ${Object.keys(studio.overrides).length} edited category(ies).`}</p>
      )}
      </details>

      {panelMode === 'compare' ? (
        <div className="s5-compare" data-testid="compare-view">
          {compareDirections.map((direction) => (
            <article key={direction.packId} className="s5-compare__col" data-compare-pack={direction.packId}>
              <h3 className="s0-sub">{direction.tier} · {direction.name}</h3>
              <ArchetypePreview direction={direction} />
              <p className="s0-note"><strong>Score {direction.score.toFixed(1)}</strong> · {direction.reason}</p>
              <p className="s0-note"><strong>Trade-off:</strong> {direction.tradeoff}</p>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="compare-use-direction" onClick={() => { update(applyDirection(studio, direction.packId)); applyToBuild(applyDirection(studio, direction.packId), false); }}>Use this direction</button>
            </article>
          ))}
        </div>
      ) : (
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
                <h3 className="s5-card__name">{direction.name}</h3>
                <ArchetypePreview direction={direction} />
                <p className="s0-note" data-testid="direction-reason"><strong>{direction.tier}:</strong> {direction.reason}</p>
                <p className="s0-note"><strong>Trade-off:</strong> {direction.tradeoff}</p>
                <details className="s5-card__pro" data-testid="direction-card-pro">
                <summary>Pro: score, type, layout, weight and feedback</summary>
                <dl className="s5-facts">
                  <div><dt>Score</dt><dd data-testid="direction-score">{direction.score.toFixed(1)}</dd></div>
                  <div><dt>Type stance</dt><dd>{direction.typography.map((role) => role.font).slice(0, 2).join(' + ')}</dd></div>
                  <div><dt>Layout stance</dt><dd>{direction.layout[0]}</dd></div>
                  <div><dt>Weight</dt><dd data-testid="direction-weight">{studio.weights[direction.packId] ? `${studio.weights[direction.packId] > 0 ? '+' : ''}${studio.weights[direction.packId]} ${direction.packId}` : 'none (More/Less weights pass to Gate 2 when set)'}</dd></div>
                </dl>
                <div className="s5-card__actions">
                  <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="use-this-direction" onClick={() => { const next = applyDirection(studio, direction.packId); update(next); applyToBuild(next, false); }}>{on ? 'Using this direction' : 'Use this direction'}</button>
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reject-direction" onClick={() => update(rejectDirection(studio, direction.packId))}>Reject</button>
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="more-like-this" onClick={() => update(moreLikeThis(studio, direction.packId))}>More like this</button>
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="less-like-this" onClick={() => update(lessLikeThis(studio, direction.packId))}>Less like this</button>
                </div>
                <div className="s5-feedback">
                  {FEEDBACK.map((item) => (
                    <button key={item.kind} type="button" className="s5-feedback__btn" data-testid="direction-feedback" data-feedback={item.kind} onClick={() => update(feedbackDirection(studio, direction.packId, item.kind))}>{item.label}</button>
                  ))}
                </div>
                </details>
              </article>
            );
          })}
        </div>
      )}

    </div>
  );
}
