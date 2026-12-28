// Slice 4 palette studio: 100 presets, search/filters, swatches on the calm booking surface,
// custom anchors, describe/extract/mix, harmony variants, lock-safe contrast repair, role assignment,
// CSS/JSON/Tailwind token export and limited palette mode.
// Built from Vortex rules. No model lane ran.
import { useMemo, useRef, useState } from 'react';
import { Lock, Search, Unlock } from 'lucide-react';
import {
  PALETTE_ROLES,
  assignPaletteRole,
  buildHarmonyVariants,
  buildPalettePresets,
  colorsFromPaletteState,
  customAnchorsPalette,
  describePaletteText,
  exportPaletteTokens,
  extractPalette,
  filterPalettePresets,
  limitedPaletteMode,
  lockedRolesOf,
  mixPalettes,
  paletteFamilies,
  palettePresetById,
  paletteStateFromColors,
  repairContrast,
  togglePaletteLock,
  type ContrastRepairResult,
  type PaletteColors,
  type PalettePreset,
  type PaletteRole,
  type PaletteState,
} from '../designLibrary/slice4Palettes.ts';

export interface AppliedPalette {
  presetId?: string;
  colors: PaletteColors;
  label: string;
  mode: string;
  harmony?: string;
  limited?: boolean;
  lockedRoles: PaletteRole[];
}

const ROLE_LABELS: Record<PaletteRole, string> = {
  ground: 'Ground',
  surface: 'Surface',
  ink: 'Ink text',
  soft: 'Soft text',
  accent: 'Accent',
  line: 'Line',
};

const SAMPLE_PIXELS = [
  250, 248, 242, 255, 250, 248, 242, 255, 244, 239, 230, 255, 20, 20, 20, 255, 20, 20, 20, 255,
  40, 38, 34, 255, 190, 30, 30, 255, 190, 30, 30, 255, 60, 90, 140, 255, 60, 90, 140, 255,
  245, 240, 230, 255, 230, 220, 200, 255, 0, 0, 0, 0,
];

function stateFromPreset(preset: PalettePreset, locked: PaletteRole[] = []): PaletteState {
  return paletteStateFromColors(preset.colors, `preset:${preset.id}`, locked);
}

export default function PaletteStudioPanel({
  onApplyPalette,
  applied,
}: {
  onApplyPalette: (palette: AppliedPalette) => void;
  applied: AppliedPalette | null;
}) {
  const presets = useMemo(() => buildPalettePresets(), []);
  const families = useMemo(() => paletteFamilies(), []);
  const first = presets[0];
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('');
  const [lightness, setLightness] = useState('');
  const [temperature, setTemperature] = useState('');
  const [harmonyFilter, setHarmonyFilter] = useState('');
  const [mode, setMode] = useState<'preset' | 'custom' | 'describe' | 'extract' | 'mix'>('preset');
  const [selectedId, setSelectedId] = useState(first.id);
  const [label, setLabel] = useState(first.name);
  const [state, setState] = useState<PaletteState>(() => stateFromPreset(first));
  const [editedAnchors, setEditedAnchors] = useState<PaletteRole[]>([]);
  const [repairResult, setRepairResult] = useState<ContrastRepairResult | null>(null);
  const [limitedOn, setLimitedOn] = useState(false);
  const [limitedNote, setLimitedNote] = useState('');
  const [exportFormat, setExportFormat] = useState<'css' | 'json' | 'tailwind'>('css');
  const [exportText, setExportText] = useState('');
  const [harmony, setHarmony] = useState('analogous');
  const [describeText, setDescribeText] = useState('warm paper with a deep red stamp and black ink');
  const [mixA, setMixA] = useState(first.id);
  const [mixB, setMixB] = useState(presets[9].id);
  const [mixRatio, setMixRatio] = useState(50);
  const [extractNote, setExtractNote] = useState('Sample local pixels ready. Upload an image to extract real pixels.');
  const [describeNote, setDescribeNote] = useState('');
  const [mixNote, setMixNote] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const preLimitedRef = useRef<PaletteState | null>(null);

  const filtered = useMemo(() => filterPalettePresets({ query, family: family || undefined, lightness: lightness || undefined, temperature: temperature || undefined, harmony: harmonyFilter || undefined }), [query, family, lightness, temperature, harmonyFilter]);
  const colors = colorsFromPaletteState(state);
  const lockedRoles = lockedRolesOf(state);
  const selectedPreset = palettePresetById(selectedId) ?? first;
  const harmonyVariants = useMemo(() => buildHarmonyVariants(colors, lockedRoles), [colors, lockedRoles]);
  const contrastPairs = useMemo(() => repairContrast(colors, lockedRoles).before, [colors, lockedRoles]);

  function choosePreset(preset: PalettePreset) {
    setSelectedId(preset.id);
    setLabel(preset.name);
    setMode('preset');
    preLimitedRef.current = null;
    setEditedAnchors([]);
    setState(stateFromPreset(preset, lockedRoles));
    setRepairResult(null);
    setLimitedOn(false);
    setLimitedNote('');
    setExportText('');
  }

  // Any edit or non-limited action leaves limited mode cleanly: no stale snapshot or stale note survives.
  function leaveLimited() {
    const snapshot = preLimitedRef.current;
    preLimitedRef.current = null;
    setLimitedOn(false);
    setLimitedNote('');
    return snapshot;
  }

  function updateRole(role: PaletteRole, hex: string) {
    const snapshot = leaveLimited();
    setState((current) => assignPaletteRole(snapshot ?? current, role, hex));
    setEditedAnchors((current) => current.includes(role) ? current : [...current, role]);
    setMode('custom');
    setRepairResult(null);
  }

  // Keep locked roles exact after describe/extract and let repair report any conflict instead of hiding it.
  function preserveLocks(nextColors: PaletteColors) {
    const merged: PaletteColors = { ...nextColors };
    for (const role of lockedRoles) merged[role] = colors[role];
    return repairContrast(merged, lockedRoles);
  }

  function runRepair(useZeroLocks = false) {
    const snapshot = leaveLimited();
    const locks = useZeroLocks ? [] : lockedRoles;
    const baseColors = snapshot ? colorsFromPaletteState(snapshot) : colors;
    const result = repairContrast(baseColors, locks);
    setState((current) => paletteStateFromColors(result.colors, snapshot?.ground.source ?? current.ground.source, locks));
    setRepairResult(result);
    setExportText('');
  }

  function applyAnchors() {
    const anchorRoles = PALETTE_ROLES.filter((role) => editedAnchors.includes(role) || lockedRoles.includes(role));
    if (anchorRoles.length === 0) {
      setDescribeNote('Edit at least one role hex, or lock a role, before deriving the other roles from anchors.');
      return;
    }
    const snapshot = leaveLimited();
    const baseColors = snapshot ? colorsFromPaletteState(snapshot) : colors;
    const anchors: Partial<PaletteColors> = {};
    for (const role of anchorRoles) anchors[role] = baseColors[role];
    const result = customAnchorsPalette(anchors, selectedPreset.colors, { lockedRoles });
    setState(paletteStateFromColors(result.colors, 'custom-anchors', lockedRoles));
    setEditedAnchors(anchorRoles);
    setRepairResult(result.repair);
    setMode('custom');
    setLabel(`Custom anchors palette (${anchorRoles.join(', ')})`);
    setLimitedOn(false);
    setDescribeNote(result.errors.length ? `Anchor notes: ${result.errors.join(' ')}` : `Derived remaining roles from ${anchorRoles.join(', ')}; locked roles stayed exact.`);
    setExportText('');
  }

  function runDescribe() {
    leaveLimited();
    const result = describePaletteText(describeText, selectedPreset.colors);
    const repaired = preserveLocks(result.colors);
    setState(paletteStateFromColors(repaired.colors, 'describe', lockedRoles));
    setEditedAnchors(lockedRoles);
    setRepairResult(repaired);
    setMode('describe');
    setLabel(result.label);
    setDescribeNote(lockedRoles.length ? `${result.label}; locked roles (${lockedRoles.join(', ')}) stayed exact.` : result.label);
    setLimitedOn(false);
    setExportText('');
  }

  function runExtractPixels(pixels: number[], imageName: string) {
    leaveLimited();
    const result = extractPalette(pixels, imageName, selectedPreset.colors);
    const repaired = preserveLocks(result.colors);
    setState(paletteStateFromColors(repaired.colors, `extract:${imageName}`, lockedRoles));
    setEditedAnchors(lockedRoles);
    setRepairResult(repaired);
    setMode('extract');
    setLabel(result.label);
    setExtractNote(lockedRoles.length ? `${result.label}; locked roles (${lockedRoles.join(', ')}) stayed exact.` : result.label);
    setLimitedOn(false);
    setExportText('');
  }

  function handleExtractFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const width = Math.min(96, image.naturalWidth || 96);
        const height = Math.min(96, image.naturalHeight || 96);
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) { setExtractNote('Could not read image pixels in this browser.'); return; }
        context.drawImage(image, 0, 0, width, height);
        const data = context.getImageData(0, 0, width, height).data;
        runExtractPixels(Array.from(data), file.name);
      };
      image.onerror = () => setExtractNote('Could not decode that image; no palette changed.');
      image.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  }

  function runMix() {
    leaveLimited();
    const a = palettePresetById(mixA) ?? first;
    const b = palettePresetById(mixB) ?? presets[9];
    const result = mixPalettes(a.colors, b.colors, mixRatio / 100, lockedRoles);
    setState(paletteStateFromColors(result.colors, 'mix', lockedRoles));
    setEditedAnchors(lockedRoles);
    setRepairResult(result.repair);
    setMode('mix');
    setLabel(result.label);
    setMixNote(result.label);
    setLimitedOn(false);
    setExportText('');
  }

  function applyHarmony() {
    leaveLimited();
    const variant = harmonyVariants.find((item) => item.id === harmony);
    if (!variant) return;
    setState(paletteStateFromColors(variant.colors, `harmony:${variant.id}`, lockedRoles));
    setEditedAnchors(lockedRoles);
    setRepairResult(repairContrast(variant.colors, lockedRoles));
    setLabel(`${label.split(' · ')[0]} · ${variant.label}`);
    setMode('custom');
    setLimitedOn(false);
    setExportText('');
  }

  function toggleLimited(checked: boolean) {
    if (!checked) {
      setLimitedOn(false);
      if (preLimitedRef.current) { setState(preLimitedRef.current); preLimitedRef.current = null; }
      setLimitedNote('Limited palette mode off; full palette restored.');
      setRepairResult(null);
      return;
    }
    const snapshot = state;
    const result = limitedPaletteMode(colors, 3, lockedRoles);
    setLimitedNote(result.message);
    if (result.ok) {
      preLimitedRef.current = snapshot;
      setLimitedOn(true);
      setState(paletteStateFromColors(result.colors, 'limited', lockedRoles));
      setRepairResult(result.repair);
      setExportText('');
    } else {
      preLimitedRef.current = null;
      setLimitedOn(false);
    }
  }

  function doExport(format: 'css' | 'json' | 'tailwind') {
    setExportFormat(format);
    const text = exportPaletteTokens(colors, format);
    setExportText(text);
    const blob = new Blob([text], { type: format === 'json' ? 'application/json' : 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = format === 'json' ? 'palette-tokens.json' : format === 'tailwind' ? 'palette-tailwind.cjs' : 'palette-tokens.css';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function applyToBuild() {
    onApplyPalette({
      presetId: mode === 'preset' ? selectedPreset.id : undefined,
      colors,
      label,
      mode,
      harmony: mode === 'custom' || mode === 'preset' ? harmony : undefined,
      limited: limitedOn,
      lockedRoles,
    });
  }

  return (
    <div className="dl-pal" data-testid="palette-studio" data-palette-mode={mode}>
      <div className="dl-pal__head">
        <p className="s0-note"><strong>100 authored presets</strong> + custom. Search and filter presets, then edit roles, lock colours, repair contrast, try harmony, mix, describe, extract or limited mode. Locked roles are never changed by repair; if two locked colours fail contrast, repair reports it instead of hiding it.</p>
        <div className="dl-pal__modebar">
          <button type="button" className={`s0-choice${mode === 'preset' ? ' is-on' : ''}`} data-testid="palette-mode-preset" aria-pressed={mode === 'preset'} onClick={() => setMode('preset')}>preset</button>
          <button type="button" className={`s0-choice${mode === 'custom' ? ' is-on' : ''}`} data-testid="palette-mode-custom" aria-pressed={mode === 'custom'} onClick={() => setMode('custom')}>custom</button>
          <button type="button" className={`s0-choice${mode === 'describe' ? ' is-on' : ''}`} data-testid="palette-mode-describe" aria-pressed={mode === 'describe'} onClick={() => setMode('describe')}>describe</button>
          <button type="button" className={`s0-choice${mode === 'extract' ? ' is-on' : ''}`} data-testid="palette-mode-extract" aria-pressed={mode === 'extract'} onClick={() => setMode('extract')}>extract</button>
          <button type="button" className={`s0-choice${mode === 'mix' ? ' is-on' : ''}`} data-testid="palette-mode-mix" aria-pressed={mode === 'mix'} onClick={() => setMode('mix')}>mix</button>
        </div>
      </div>

      <div className="dl-pal__controls">
        <label className="dl-search">
          <Search size={15} aria-hidden="true" />
          <span className="v2-sr">Search palettes</span>
          <input type="search" data-testid="palette-search" placeholder="Search name, family, hex, mood or harmony" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label className="dl-select"><span className="s0-meta">Family</span>
          <select data-testid="palette-family" value={family} onChange={(event) => setFamily(event.target.value)}>
            <option value="">All families</option>
            {families.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="dl-select"><span className="s0-meta">Lightness</span>
          <select data-testid="palette-lightness" value={lightness} onChange={(event) => setLightness(event.target.value)}>
            <option value="">Light and dark</option><option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
        <label className="dl-select"><span className="s0-meta">Temperature</span>
          <select data-testid="palette-temperature" value={temperature} onChange={(event) => setTemperature(event.target.value)}>
            <option value="">Any</option><option value="warm">Warm</option><option value="cool">Cool</option><option value="neutral">Neutral</option>
          </select>
        </label>
        <label className="dl-select"><span className="s0-meta">Preset harmony</span>
          <select data-testid="palette-harmony-filter" value={harmonyFilter} onChange={(event) => setHarmonyFilter(event.target.value)}>
            <option value="">Any harmony</option>
            <option value="analogous">Analogous</option><option value="complementary">Complementary</option><option value="split-complementary">Split complementary</option><option value="triadic">Triadic</option><option value="monochromatic">Monochromatic</option>
          </select>
        </label>
        <span className="dl-count" data-testid="palette-count">{filtered.length} of {presets.length} presets</span>
      </div>

      <div className="dl-pal__layout">
        <div className="dl-pal__presets" data-testid="palette-preset-grid">
          {filtered.map((preset) => (
            <button key={preset.id} type="button" className={`dl-pal-card${selectedPreset.id === preset.id && mode === 'preset' ? ' is-on' : ''}`} data-testid="palette-preset" data-palette-id={preset.id} onClick={() => choosePreset(preset)}>
              <span className="dl-pal-swatches" aria-hidden="true">{PALETTE_ROLES.map((role) => <i key={role} style={{ background: preset.colors[role] }} />)}</span>
              <strong>{preset.name}</strong>
              <span className="s0-meta">{preset.family} · {preset.lightness} · {preset.harmony}</span>
              {preset.limited && <span className="dl-pill">limited-friendly</span>}
            </button>
          ))}
          {filtered.length === 0 && <p className="s0-note" data-testid="palette-empty">No preset matches these filters. Clear the search or pick another family.</p>}
        </div>

        <div className="dl-pal__editor">
          <h3 className="s0-sub" data-testid="palette-current-name">{label}</h3>
          <p className="s0-note">{selectedPreset.family} · {selectedPreset.mood} · source {state.ground.source}</p>

          <div className="dl-pal-surface" data-testid="palette-surface" style={{ background: colors.ground, color: colors.ink, borderColor: colors.line }}>
            <div className="dl-pal-surface__top" style={{ borderColor: colors.line }}>
              <strong style={{ color: colors.ink }}>Chair &amp; Comb</strong>
              <span style={{ color: colors.soft }}>Barber booking</span>
            </div>
            <div className="dl-pal-surface__panel" style={{ background: colors.surface, borderColor: colors.line }}>
              <span className="s0-meta" style={{ color: colors.soft }}>Beard trim · 30 min · $28</span>
              <div className="dl-pal-surface__slots">
                {['10:00', '10:30', '11:00'].map((slot, index) => (
                  <span key={slot} className="dl-pal-surface__slot" style={index === 1 ? { background: colors.accent, color: colors.ground, borderColor: colors.accent } : { borderColor: colors.line, color: colors.ink, background: colors.surface }}>{slot}</span>
                ))}
              </div>
              <button type="button" className="dl-pal-surface__cta" style={{ background: colors.accent, color: colors.ground }}>Book a slot</button>
              <p className="dl-pal-surface__copy" style={{ color: colors.soft }}>Open times are shown in your timezone. Cancel free up to 24 hours before.</p>
            </div>
            <div className="dl-pal-surface__swatches" data-testid="palette-surface-swatches">
              {PALETTE_ROLES.map((role) => <span key={role} title={`${role} ${colors[role]}`} style={{ background: colors[role] }} />)}
            </div>
          </div>

          <div className="dl-pal-roles" data-testid="palette-roles">
            {PALETTE_ROLES.map((role) => (
              <div key={role} className={`dl-pal-role${state[role].locked ? ' is-locked' : ''}`} data-palette-role={role} data-ref-locked={state[role].locked ? 'true' : 'false'}>
                <input type="color" aria-label={`${ROLE_LABELS[role]} colour picker`} value={colors[role]} onChange={(event) => updateRole(role, event.target.value)} />
                <label>
                  <span className="s0-meta">{ROLE_LABELS[role]}</span>
                  <input type="text" className="dl-pal-hex" data-testid={`palette-anchor-${role}`} data-palette-hex={role} value={state[role].hex} onChange={(event) => updateRole(role, event.target.value)} aria-label={`${ROLE_LABELS[role]} hex`} />
                </label>
                <button type="button" className={`s0-btn s0-btn--ghost s0-btn--sm dl-pal-lock${state[role].locked ? ' is-on' : ''}`} data-testid={`palette-lock-${role}`} aria-pressed={state[role].locked} onClick={() => { setState((current) => togglePaletteLock(current, role)); setRepairResult(null); }}>
                  {state[role].locked ? <Lock size={13} aria-hidden="true" /> : <Unlock size={13} aria-hidden="true" />} {state[role].locked ? 'Locked' : 'Unlocked'}
                </button>
              </div>
            ))}
          </div>
          <p className="s0-note" data-testid="palette-zero-lock">Locked roles: {lockedRoles.join(', ') || 'none'} · {lockedRoles.length === 0 ? 'zero-lock mode leaves every role editable' : `${lockedRoles.length} locked role${lockedRoles.length === 1 ? '' : 's'} stay exact during repair`}.</p>

          <div className="dl-pal-actions">
            <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="palette-repair" onClick={() => runRepair(false)}>Repair contrast (keep locks)</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-zero-lock-repair" onClick={() => runRepair(true)}>Zero-lock repair probe</button>
            <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="palette-apply" onClick={applyToBuild}>Apply palette to build</button>
            {applied && <span className="dl-pill" data-testid="palette-applied">Applied: {applied.label}</span>}
          </div>

          <div className="dl-pal-contrast" data-testid="palette-contrast-pairs">
            {contrastPairs.map((pair) => (
              <span key={pair.id} className={`dl-pill${pair.pass ? ' is-pass' : ' is-fail'}`} data-contrast-pair={pair.id} data-pass={pair.pass ? 'true' : 'false'}>{pair.fg} on {pair.bg}: {pair.ratio.toFixed(2)}:1 / {pair.min}:1</span>
            ))}
          </div>
          {repairResult && (
            <p className={`dl-ref-result${repairResult.ok ? ' is-ok' : ' is-fail'}`} data-testid="palette-repair-result" data-repair-ok={repairResult.ok ? 'true' : 'false'}>
              {repairResult.message} {repairResult.changedRoles.length > 0 && <span>(changed: {repairResult.changedRoles.join(', ')})</span>}
            </p>
          )}

          <div className="dl-pal-sub">
            <h4 className="s0-sub">Harmony variants</h4>
            <div className="dl-pal-row">
              <label className="dl-select"><span className="s0-meta">Harmony</span>
                <select data-testid="palette-harmony" value={harmony} onChange={(event) => setHarmony(event.target.value)}>
                  <option value="analogous">Analogous (±30°)</option>
                  <option value="complementary">Complementary (180°)</option>
                  <option value="split-complementary">Split complementary (150°)</option>
                  <option value="triadic">Triadic (120°)</option>
                  <option value="monochromatic">Monochromatic</option>
                </select>
              </label>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-harmony-apply" onClick={applyHarmony}>Apply harmony</button>
            </div>
            <p className="s0-note">Preview accents: {harmonyVariants.map((variant) => `${variant.label} ${variant.colors.accent}`).join(' · ')}. Locked accent stays exact.</p>
          </div>

          <div className="dl-pal-sub" data-testid="palette-mode-panel">
            {mode === 'custom' && (
              <>
                <p className="s0-note">Edit anchors in the role rows above, lock the ones that must stay exact, then run repair or apply. {describeNote && <span data-testid="palette-anchor-note">{describeNote}</span>}</p>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-anchors-apply" onClick={applyAnchors}>Derive roles from edited anchors</button>
              </>
            )}
            {mode === 'describe' && (
              <>
                <label className="dl-select"><span className="s0-meta">Describe palette words</span>
                  <textarea className="dl-ref-user__input" rows={2} data-testid="palette-describe-text" value={describeText} onChange={(event) => setDescribeText(event.target.value)} />
                </label>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-describe-apply" onClick={runDescribe}>Describe to palette</button>
                {describeNote && <p className="s0-note" data-testid="palette-describe-note">{describeNote}</p>}
              </>
            )}
            {mode === 'extract' && (
              <>
                <label className="dl-select"><span className="s0-meta">Extract from local image pixels</span>
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" data-testid="palette-extract-file" onChange={(event) => handleExtractFile(event.target.files?.[0])} />
                </label>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-extract-sample" onClick={() => runExtractPixels(SAMPLE_PIXELS, 'sample-pixels.png')}>Extract from sample pixels</button>
                <p className="s0-note" data-testid="palette-extract-note">{extractNote}</p>
              </>
            )}
            {mode === 'mix' && (
              <>
                <div className="dl-pal-row">
                  <label className="dl-select"><span className="s0-meta">Palette A</span>
                    <select data-testid="palette-mix-a" value={mixA} onChange={(event) => setMixA(event.target.value)}>{presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}</select>
                  </label>
                  <label className="dl-select"><span className="s0-meta">Palette B</span>
                    <select data-testid="palette-mix-b" value={mixB} onChange={(event) => setMixB(event.target.value)}>{presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}</select>
                  </label>
                </div>
                <label className="dl-select"><span className="s0-meta">Mix {mixRatio}% toward B (locked roles keep A)</span>
                  <input type="range" min={0} max={100} value={mixRatio} data-testid="palette-mix-ratio" onChange={(event) => setMixRatio(Number(event.target.value))} />
                </label>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-mix-apply" onClick={runMix}>Mix palettes</button>
                {mixNote && <p className="s0-note" data-testid="palette-mix-note">{mixNote}</p>}
              </>
            )}
            {mode === 'preset' && <p className="s0-note">Preset selected. Click a preset card above to change it; switch modes to edit anchors, describe, extract or mix.</p>}
          </div>

          <div className="dl-pal-sub">
            <h4 className="s0-sub">Limited palette mode</h4>
            <label className="dl-check">
              <input type="checkbox" data-testid="palette-limited" checked={limitedOn} onChange={(event) => toggleLimited(event.target.checked)} />
              <span className="s0-meta">Limit to 3 distinct colours; locked roles stay exact</span>
            </label>
            {limitedNote && <p className={`dl-ref-result${limitedOn ? ' is-ok' : ''}`} data-testid="palette-limited-result">{limitedNote}</p>}
          </div>

          <div className="dl-pal-sub">
            <h4 className="s0-sub">Token export</h4>
            <div className="dl-pal-row">
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-export-css" onClick={() => doExport('css')}>Export CSS variables</button>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-export-json" onClick={() => doExport('json')}>Export JSON tokens</button>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="palette-export-tailwind" onClick={() => doExport('tailwind')}>Export Tailwind</button>
            </div>
            {exportText && <pre className="dl-pal-export" data-testid="palette-export-output" data-export-format={exportFormat}>{exportText}</pre>}
          </div>
        </div>
      </div>
    </div>
  );
}
