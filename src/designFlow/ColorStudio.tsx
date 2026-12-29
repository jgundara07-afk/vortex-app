// One shared five-color surface: the big role tiles, picker, harmony, contrast repair, search,
// describe, extract and the saved "Yours" palette templates. Used by the design flow and by the
// design library, so there is one color selector everywhere and saved palettes are reachable in both.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PALETTE_ROLES, type PaletteColors } from '../designLibrary/slice4Palettes.ts';
import {
  deletePaletteTemplate,
  duplicatePaletteTemplate,
  loadPaletteTemplates,
  renamePaletteTemplate,
  savePaletteTemplate,
  type PaletteTemplate,
} from '../v2/customTemplates.ts';
import {
  HARMONY_MODES,
  PRIMARY_ROLES,
  accentTextRisk,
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

export type ColorSource = 'preset' | 'custom' | 'describe' | 'extract' | 'template' | 'harmony';
type HarmonyId = (typeof HARMONY_MODES)[number]['id'];

export interface ColorStudioNext {
  colors: PaletteColors;
  lockedRoles: PrimaryRole[];
  templateName: string;
  harmonyMode: string;
  source: ColorSource;
  sourceLabel: string;
}

export interface ColorStudioProps {
  colors: PaletteColors;
  lockedRoles: PrimaryRole[];
  templateName: string;
  harmonyMode: string;
  source?: ColorSource | 'aesthetic';
  sourceLabel?: string;
  variationSeed?: number;
  extractSource?: { name: string; imagePalette: string[] } | null;
  onHarmonyChange: (mode: string) => void;
  onChange: (next: ColorStudioNext) => void;
  templatesNote?: string;
  /** Compact live preview shown inside the colour section on small screens. */
  inlinePreview?: ReactNode;
}

function hexToHslLocal(hex: string): { h: number; s: number; l: number } {
  const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#808080';
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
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
  const [r1, g1, b1] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  const m = l - c / 2;
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r1)}${to(g1)}${to(b1)}`.toUpperCase();
}

export default function ColorStudio({
  colors,
  lockedRoles,
  templateName,
  harmonyMode,
  source,
  sourceLabel,
  variationSeed = 0,
  extractSource,
  onHarmonyChange,
  onChange,
  templatesNote,
  inlinePreview,
}: ColorStudioProps) {
  const [activeRole, setActiveRole] = useState<PrimaryRole>('accent');
  const [pickerHsl, setPickerHsl] = useState<{ h: number; s: number; l: number }>(() => hexToHslLocal(colors.accent));
  const [swapFrom, setSwapFrom] = useState<PrimaryRole>('accent');
  const [swapTo, setSwapTo] = useState<PrimaryRole>('soft');
  const [describeText, setDescribeText] = useState('warm paper with a deep teal and soft night blue');
  const [describeNote, setDescribeNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFamily, setSearchFamily] = useState('');
  const [extractNote, setExtractNote] = useState('');
  const [repairNote, setRepairNote] = useState('');
  const [templates, setTemplates] = useState<PaletteTemplate[]>(() => loadPaletteTemplates());
  const [nameDraft, setNameDraft] = useState(templateName || 'My palette');

  const families = useMemo(() => paletteFamiliesList(), []);
  const paletteResults = useMemo(() => searchPaletteRepository(searchQuery, searchFamily || undefined), [searchQuery, searchFamily]);
  const contrast = useMemo(() => contrastReport(colors, lockedRoles), [colors, lockedRoles]);
  const contrastRows = useMemo(() => previewContrast(colors), [colors]);
  const risk = accentTextRisk(colors);

  useEffect(() => {
    setPickerHsl(hexToHslLocal(colors[activeRole]));
  }, [activeRole, colors]);
  useEffect(() => {
    setNameDraft(templateName || 'My palette');
  }, [templateName]);

  const emit = (next: Partial<ColorStudioNext> & { source?: ColorSource; sourceLabel?: string }) => {
    onChange({
      colors: next.colors ?? colors,
      lockedRoles: next.lockedRoles ?? lockedRoles,
      templateName: next.templateName ?? templateName,
      harmonyMode: next.harmonyMode ?? harmonyMode,
      source: next.source ?? (source && source !== 'aesthetic' ? source : 'custom'),
      sourceLabel: next.sourceLabel ?? sourceLabel ?? 'Hand-picked colors',
    });
  };

  const updateColor = (role: PrimaryRole, hex: string) => {
    const result = setRoleColor(colors, role, hex, lockedRoles);
    emit({ colors: result.colors, lockedRoles: result.locked, source: 'custom', sourceLabel: 'Hand-picked colors', templateName: '' });
  };
  const editHsl = (part: 'h' | 's' | 'l', value: number) => {
    const baseRgb = hexToHslLocal(colors[activeRole]);
    const next = { ...baseRgb, [part]: value };
    setPickerHsl(next);
    updateColor(activeRole, hslToHexLocal(next.h, next.s, next.l));
  };
  const modeInfo = HARMONY_MODES.find((mode) => mode.id === harmonyMode);
  const extractReady = Boolean(extractSource && extractSource.imagePalette.length >= 5);

  return (
    <section className="df-section df-colors" data-testid="five-color-selector">
      <div className="df-section__head">
        <h3>Pick your five colors</h3>
        <p>Tap a color to edit it. Every change shows in the preview at once. Lock the ones you love.</p>
      </div>
      {inlinePreview}
      <div className="df-roles">
        {PRIMARY_ROLES.map((info) => {
          const locked = lockedRoles.includes(info.role);
          return (
            <div key={info.role} className={`df-role${activeRole === info.role ? ' is-active' : ''}${locked ? ' is-locked' : ''}`} data-testid="color-role" data-role={info.role} data-locked={locked ? 'true' : 'false'} onClick={() => setActiveRole(info.role)}>
              <label className="df-role__swatch" style={{ background: colors[info.role] }}>
                <input type="color" value={colors[info.role]} data-testid={`color-pick-${info.role}`} aria-label={`Pick ${info.label} color`} onChange={(event) => { setActiveRole(info.role); updateColor(info.role, event.target.value); }} />
                <span className="df-role__hex">{colors[info.role]}</span>
              </label>
              <div className="df-role__body">
                <strong>{info.label}</strong>
                <span className="df-role__job">{info.job}</span>
                {activeRole === info.role && (
                  <input className="df-input df-input--sm df-role__hex-input" data-testid={`color-hex-${info.role}`} value={colors[info.role]} aria-label={`${info.label} hex value`} onChange={(event) => { setActiveRole(info.role); updateColor(info.role, event.target.value); }} onFocus={() => setActiveRole(info.role)} />
                )}
                <div className="df-role__controls">
                  <button type="button" className={`df-chip${locked ? ' is-on' : ''}`} data-testid={`color-lock-${info.role}`} aria-pressed={locked} onClick={() => emit({ lockedRoles: toggleRoleLock(lockedRoles, info.role) })}>{locked ? 'Locked' : 'Lock'}</button>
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
            <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-swap" onClick={() => { const result = swapRoleColors(colors, lockedRoles, swapFrom, swapTo); emit({ colors: result.colors, lockedRoles: result.locked, source: 'custom', sourceLabel: 'Hand-picked colors', templateName: '' }); }}>Swap with</button>
            <select className="df-input" data-testid="color-swap-to" value={swapTo} onChange={(event) => setSwapTo(event.target.value as PrimaryRole)}>{PRIMARY_ROLES.map((item) => <option key={item.role} value={item.role}>{item.label}</option>)}</select>
          </div>
        </div>
        <div className="df-tool">
          <label htmlFor="df-harmony">Colour harmony</label>
          <div className="df-row">
            <select id="df-harmony" className="df-input" data-testid="color-harmony" value={harmonyMode} onChange={(event) => onHarmonyChange(event.target.value)}>
              {HARMONY_MODES.map((mode) => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
            </select>
            <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-regenerate" onClick={() => { const result = regenerateUnlocked(colors, lockedRoles, harmonyMode as HarmonyId, variationSeed); emit({ colors: result.colors, source: 'harmony', sourceLabel: `Harmony: ${modeInfo?.label ?? ''}`, templateName: '' }); }}>Regenerate unlocked</button>
            <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-randomize" onClick={() => { const result = randomizeHarmony(colors, lockedRoles, harmonyMode as HarmonyId, variationSeed + Math.floor(Date.now() % 997)); emit({ colors: result.colors, source: 'harmony', sourceLabel: 'Harmony: surprise variant', templateName: '' }); }}>Surprise me</button>
          </div>
          <p className="df-note">{modeInfo?.plain} Technical name: {harmonyMode}.</p>
        </div>
      </div>

      <div className="df-tools">
        <div className="df-tool">
          <label htmlFor="df-describe">Describe colors in words</label>
          <div className="df-row">
            <input id="df-describe" className="df-input" data-testid="color-describe-input" value={describeText} onChange={(event) => setDescribeText(event.target.value)} placeholder="warm paper, deep teal, soft night blue" />
            <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-describe-apply" onClick={() => { const result = describeColors(describeText, colors); setDescribeNote(result.label); emit({ colors: result.colors, lockedRoles: [], source: 'describe', sourceLabel: 'Described colors', templateName: '' }); }}>Make five colors</button>
          </div>
          {describeNote && <p className="df-note" role="status">{describeNote}. Assumption: colors you did not name kept their current role.</p>}
        </div>
        <div className="df-tool">
          <label>From a picture</label>
          <div className="df-row">
            <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-extract" disabled={!extractReady} onClick={() => { if (!extractSource || !extractReady) return; const result = extractColorsFromReference({ ground: extractSource.imagePalette[0], ink: extractSource.imagePalette[1], soft: extractSource.imagePalette[2], accent: extractSource.imagePalette[3], line: extractSource.imagePalette[4] }); setExtractNote(result.note); emit({ colors: result.colors, lockedRoles: [], source: 'extract', sourceLabel: `Colors from ${extractSource.name}`, templateName: '' }); }}>{extractReady && extractSource ? `Take colors from ${extractSource.name}` : 'Take colors from a picture'}</button>
            <span className="df-note">{extractNote || (extractReady ? 'Uses the colors recorded from the real image pixels of the chosen world.' : 'Pick a world in the design flow to take colors from its picture.')}</span>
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
              <button key={preset.id} type="button" className="df-result" data-testid="color-search-result" onClick={() => emit({ colors: { ...preset.colors }, lockedRoles: [], source: 'preset', sourceLabel: preset.name, templateName: '' })}>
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
              <button type="button" className="df-btn df-btn--ghost df-btn--sm" data-testid="color-repair" onClick={() => { const result = contrastReport(colors, lockedRoles); setRepairNote(result.message); emit({ colors: result.colors, source: 'custom', sourceLabel: 'Contrast repaired', templateName: '' }); }}>Fix contrast without touching locked colors</button>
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
        {templatesNote && <p className="df-note" data-testid="color-templates-note">{templatesNote}</p>}
        <div className="df-row">
          <input className="df-input" data-testid="color-template-name" value={nameDraft} placeholder="Name this color scheme" onChange={(event) => setNameDraft(event.target.value)} aria-label="Template name" />
          <button type="button" className="df-btn df-btn--primary df-btn--sm" data-testid="color-template-save" onClick={() => { const saved = savePaletteTemplate({ name: nameDraft, colors, lockedRoles }); setTemplates(loadPaletteTemplates()); setNameDraft(saved.name); emit({ templateName: saved.name, source: 'template', sourceLabel: `${saved.name} (Yours)` }); }}>Save template</button>
        </div>
        {templates.length === 0 && <p className="df-note">No saved templates yet.</p>}
        <ul className="df-template-list">
          {templates.map((template) => (
            <li key={template.id} className="df-template" data-testid="color-template-row" data-template-name={template.name}>
              <span className="df-template__swatches">{PRIMARY_ROLES.map((info) => <i key={info.role} style={{ background: template.colors[info.role] }} />)}</span>
              <strong>{template.name}</strong>
              <span className="df-template__yours">Yours</span>
              <div className="df-card__actions">
                <button type="button" className="df-chip" data-testid="color-template-apply" onClick={() => { emit({ colors: { ...template.colors }, lockedRoles: (template.lockedRoles ?? []).filter((role): role is PrimaryRole => PRIMARY_ROLES.some((item) => item.role === role)), templateName: template.name, source: 'template', sourceLabel: `${template.name} (Yours)` }); setNameDraft(template.name); }}>Use</button>
                <button type="button" className="df-chip" data-testid="color-template-rename" onClick={() => { const next = window.prompt('New template name', template.name); if (next) { renamePaletteTemplate(template.id, next); setTemplates(loadPaletteTemplates()); if (templateName === template.name) setNameDraft(next); } }}>Rename</button>
                <button type="button" className="df-chip" data-testid="color-template-duplicate" onClick={() => { const list = duplicatePaletteTemplate(template.id); setTemplates(list); }}>Duplicate</button>
                <button type="button" className="df-chip" data-testid="color-template-delete" onClick={() => { deletePaletteTemplate(template.id); setTemplates(loadPaletteTemplates()); }}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
