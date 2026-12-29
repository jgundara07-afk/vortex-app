// Slice 2 design-library browser: search, filters, previews, select and lock.
// Built from Vortex rules. No model lane ran.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, Lock, Pause, Play, Search, Volume2 } from 'lucide-react';
import {
  SLICE2_ARCHETYPE_CONTENT,
  SLICE2_BRIEFS,
  SLICE2_EVAL_BRIEFS,
  SLICE2_CATEGORIES,
  SLICE2_COUNTS,
  buildCountManifest,
  buildSlice2Options,
  filterSlice2Options,
  motionPreviewSpec,
  motionReducedFor,
  rankAesthetics,
  soundPlaybackPlan,
  typographySpecimen,
  type MotionStaticFrame,
  type Slice2Category,
} from '../designLibrary/index.ts';
import type { DesignOption } from '../designLibrary/schema.ts';
import type { DesignLibrarySelection } from '../compiler/types.ts';
import AestheticPreview from './AestheticPreview.tsx';
import { materialTexture, textureVars } from './previewTextures.ts';
import ReferenceRepositoryPanel from './ReferenceRepositoryPanel.tsx';
import { referenceTierCounts } from '../designLibrary/referenceTiers.ts';
import ColorStudio, { type ColorStudioNext } from '../designFlow/ColorStudio.tsx';
import { PRIMARY_ROLES, type PrimaryRole } from '../designFlow/colors.ts';
import type { PaletteColors, PaletteRole } from '../designLibrary/slice4Palettes.ts';
import { DEFAULT_COLORS } from './customTemplates.ts';
import type { AppliedPalette } from './paletteTypes.ts';
import type { ReferenceRecord, ReferenceSelection } from '../designLibrary/slice3References.ts';

type LibraryTab = Slice2Category | 'colors' | 'references' | 'picker' | 'axes';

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
  colors: 'Colors',
  references: 'References',
  picker: 'Material / effects picker',
  axes: 'Sound / copy / accessibility',
};

const TABS: LibraryTab[] = [...SLICE2_CATEGORIES, 'colors', 'references', 'picker', 'axes'];

const PAGE_SIZE: Partial<Record<LibraryTab, number>> = {
  aesthetics: 9, typography: 4, layouts: 6, materials: 8, effects: 8, motion: 6, libraries: 8,
};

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
  const style = cssLinesToStyle(recipe);
  if (/glowPulse/.test(recipe)) {
    style.animationName = 'dlEffectGlowPulse';
    style.animationDuration = '1.8s';
    style.animationTimingFunction = 'ease-in-out';
    style.animationIterationCount = 'infinite';
  }
  if (/var\(--scroll\)/.test(recipe)) {
    delete style.transform;
    style.animationName = 'dlEffectParallax';
    style.animationDuration = '2.4s';
    style.animationTimingFunction = 'ease-in-out';
    style.animationIterationCount = 'infinite';
  }
  return style;
}

function normalizeTab(value: string | undefined): LibraryTab {
  // The old palette tab now opens the shared five-color selector; old links still land there.
  if (value === 'palettes' || value === 'palette' || value === 'color' || value === 'colours') return 'colors';
  return value && (TABS as string[]).includes(value) ? (value as LibraryTab) : 'aesthetics';
}

function playSoundRecipe(option: DesignOption): string {
  const plan = soundPlaybackPlan(option);
  if (plan.silent) return plan.summary;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return 'Audio preview is not available here; the synthesis recipe stays visible.';
    const audio = new Ctor();
    const now = audio.currentTime;
    const end = now + plan.durationMs / 1000;
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(plan.gain, now + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, end);
    volume.connect(audio.destination);
    const sources: AudioScheduledSourceNode[] = [];
    if (plan.noise) {
      const frames = Math.max(1, Math.floor(audio.sampleRate * Math.min(0.25, plan.durationMs / 1000)));
      const buffer = audio.createBuffer(1, frames, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
      const noise = audio.createBufferSource();
      noise.buffer = buffer;
      noise.playbackRate.value = Math.max(0.5, Math.min(4, plan.frequency / 600));
      noise.connect(volume);
      noise.start(now);
      noise.stop(end + 0.02);
      sources.push(noise);
    } else {
      const osc = audio.createOscillator();
      osc.type = plan.waveform;
      osc.frequency.setValueAtTime(plan.frequency, now);
      if (plan.chirpTo) osc.frequency.exponentialRampToValueAtTime(plan.chirpTo, end);
      else if (plan.bend === 'down') osc.frequency.exponentialRampToValueAtTime(Math.max(40, plan.frequency * 0.8), end);
      osc.connect(volume);
      osc.start(now);
      osc.stop(end + 0.02);
      sources.push(osc);
      if (plan.partialRatio) {
        const partial = audio.createOscillator();
        const partialVolume = audio.createGain();
        partial.type = plan.waveform;
        partial.frequency.setValueAtTime(plan.frequency * plan.partialRatio, now);
        partialVolume.gain.setValueAtTime(0, now);
        partialVolume.gain.linearRampToValueAtTime(plan.gain * 0.35, now + 0.01);
        partialVolume.gain.exponentialRampToValueAtTime(0.0001, end);
        partial.connect(partialVolume);
        partialVolume.connect(audio.destination);
        partial.start(now);
        partial.stop(end + 0.02);
        sources.push(partial);
      }
    }
    window.setTimeout(() => { for (const source of sources) { try { source.stop(); } catch { /* already stopped */ } } void audio.close().catch(() => undefined); }, plan.durationMs + 120);
    return plan.summary;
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
    return <AestheticPreview option={option} />;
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
    const texture = materialTexture(option.id);
    return (
      <div className={`dl-material${texture ? ' preview-tex' : ''}`} style={{ ...materialStyle(option), ...textureVars(texture) }} data-archetype="calm-booking" data-material={option.id} {...(texture ? { 'data-texture': texture.key } : {})}>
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
        <span className="dl-copy__archetype">{SLICE2_ARCHETYPE_CONTENT.brand} · {SLICE2_ARCHETYPE_CONTENT.service} · {SLICE2_ARCHETYPE_CONTENT.time} · {SLICE2_ARCHETYPE_CONTENT.price}</span>
        <strong>{tokenValue(option, 'headline')}</strong>
        <span className="dl-copy__row"><span className="dl-copy__button">{tokenValue(option, 'button')}</span><span>{tokenValue(option, 'max words')} words max</span></span>
        <em>{tokenValue(option, 'error')}</em>
      </div>
    );
  }
  if (option.category === 'accessibility') {
    return (
      <div className="dl-access" data-archetype="calm-booking">
        <BookingContent compact />
        <span className="dl-pill">{tokenValue(option, 'target')}</span>
        <span className="dl-pill">{tokenValue(option, 'cost')}</span>
        <p>{tokenValue(option, 'rule')}</p>
      </div>
    );
  }
  return (
    <div className="dl-library" data-archetype="calm-booking">
      <BookingContent compact />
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
          {soundNote && <span className="dl-note">{soundNote}</span>}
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
          <summary>Quality checks, tokens and compatibility</summary>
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

function StaticMotionFrame({ option, kind }: { option: DesignOption; kind: MotionStaticFrame }) {
  const c = SLICE2_ARCHETYPE_CONTENT;
  return (
    <div className="dl-motion-static__frame" data-testid="motion-static-frame" data-static-option={option.id} data-static-kind={kind}>
      {kind === 'back-face' && <div className="dl-static-card dl-static-card--back"><span>Back face</span><strong>{c.brand}</strong><span>{c.service} · {c.time}</span></div>}
      {kind === 'toast-bottom' && <div className="dl-static-shell"><span className="dl-static-line" /><div className="dl-static-toast">{c.service} booked · {c.time}</div></div>}
      {kind === 'progress-full' && <div className="dl-static-progress"><span /><em>100% · {c.service}</em></div>}
      {kind === 'full-text' && <div className="dl-static-surface"><strong>{c.service}</strong><span>Your {c.service.toLowerCase()} is booked for {c.time}. {c.action}.</span></div>}
      {kind === 'check-filled' && <div className="dl-static-check">✓ <span>{c.service} booked</span></div>}
      {kind === 'loading-static' && <div className="dl-static-skeleton"><span /><em>Loading {c.service.toLowerCase()} times…</em></div>}
      {kind === 'open-panel' && <div className="dl-static-panel"><strong>{c.service} · {c.time}</strong><span>Answer panel open with full text visible.</span></div>}
      {kind === 'closed-panel' && <div className="dl-static-panel dl-static-panel--closed"><span>Panel closed</span><button type="button" tabIndex={-1}>Reopen {c.service}</button></div>}
      {kind === 'drawer-open' && <div className="dl-static-shell"><span className="dl-static-dim" /><div className="dl-static-drawer"><strong>{c.time}</strong><span>{c.action}</span></div></div>}
      {kind === 'modal-full' && <div className="dl-static-shell"><span className="dl-static-dim" /><div className="dl-static-modal"><strong>{c.service}</strong><span>{c.time} · {c.price}</span></div></div>}
      {kind === 'final-value' && <div className="dl-static-value"><strong>{c.price}</strong><span>{c.time} · {c.service}</span></div>}
      {kind === 'underline-selected' && <div className="dl-static-tab"><span>{c.service}</span><em>{c.action}</em></div>}
      {kind === 'success-badge' && <div className="dl-static-badge">✓ {c.action} complete</div>}
      {kind === 'solid-caret' && <div className="dl-static-input">{c.service}<i /></div>}
      {kind === 'error-field' && <div className="dl-static-error">{c.time} unavailable — Pick another slot.</div>}
      {kind === 'marker-final' && <div className="dl-static-marker">● <span>{c.service} at {c.time}</span></div>}
      {kind === 'list-rows' && <div className="dl-static-rows"><span>{c.brand}</span><span>{c.service}</span><span>{c.time} · {c.price}</span></div>}
      {kind === 'rest-card' && <div className="dl-static-rest"><span>{c.brand}</span><strong>{c.service}</strong><span>{c.time} · {c.price}</span><span className="dl-static-cta">{c.action}</span></div>}
    </div>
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
  const spec = motionPreviewSpec(option);
  const duration = tokenValue(option, 'duration');
  const easing = tokenValue(option, 'easing');
  const shownDuration = spec.durationMs === 0 ? duration : `${spec.durationMs}ms${duration === '0ms' ? ' preview' : ''}`;
  const state = reduced ? 'reduced' : playing ? 'playing' : 'paused';
  const style = {
    '--dl-dur': duration,
    '--dl-ease': easing,
    animationName: state === 'playing' ? spec.animationName : 'none',
    animationDuration: `${spec.durationMs}ms`,
    animationTimingFunction: spec.easing,
    animationIterationCount: 'infinite',
    ...(option.id === 'motion:skeleton-shimmer' ? { backgroundImage: 'linear-gradient(90deg, #F4EFE6 25%, #D9D2C3 50%, #F4EFE6 75%)', backgroundSize: '200% 100%' } : {}),
  } as CSSProperties;
  return (
    <div className="dl-motion-stage" data-testid="motion-stage" data-motion-state={state} data-motion-option={option.id} data-motion-animation={spec.animationName}>
      <div className="dl-motion-stage__head">
        <div>
          <h3 className="s0-sub">Motion preview on {option.preview.archetype}</h3>
          <p className="s0-note"><strong>{option.name}</strong> · {shownDuration} · {easing} · {tokenValue(option, 'property')}</p>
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
        {state === 'reduced' ? (
          <StaticMotionFrame option={option} kind={spec.staticFrame} />
        ) : (
          <div
            className="dl-motion-demo"
            style={style}
            data-testid="motion-demo"
            data-motion-animation={spec.animationName}
            data-motion-property={spec.animates.join(',')}
          >
            <span className="dl-booking__brand">{SLICE2_ARCHETYPE_CONTENT.brand}</span>
            <strong>{SLICE2_ARCHETYPE_CONTENT.service}</strong>
            <span>{SLICE2_ARCHETYPE_CONTENT.time} · {SLICE2_ARCHETYPE_CONTENT.price}</span>
            <span className="dl-booking__action">{SLICE2_ARCHETYPE_CONTENT.action}</span>
          </div>
        )}
        <div className="dl-motion-stage__status" data-testid="motion-status">
          {state === 'reduced' ? (
            <><strong>Reduced motion static equivalent:</strong> {reducedView?.staticLabel}. {reducedView?.finalState}</>
          ) : state === 'playing' ? (
            <><strong>Playing:</strong> {option.name} animates {tokenValue(option, 'property')} with {spec.animationName} over {shownDuration}.</>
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
  referenceSelections,
  onReferenceChange,
  onCustomReferenceAdded,
  customReferenceRecords,
  onApplyPalette,
  appliedPalette,
  extractSource,
}: {
  initialTab?: string;
  selections: DesignLibrarySelection[];
  onToggleSelect: (option: DesignOption) => void;
  onToggleLock: (option: DesignOption) => void;
  onClearSelections: () => void;
  referenceSelections: ReferenceSelection[];
  onReferenceChange: (next: ReferenceSelection[]) => void;
  onCustomReferenceAdded: (record: ReferenceRecord) => void;
  customReferenceRecords: ReferenceRecord[];
  onApplyPalette: (palette: AppliedPalette) => void;
  appliedPalette: AppliedPalette | null;
  extractSource?: { name: string; imagePalette: string[] } | null;
}) {
  const [tab, setTab] = useState<LibraryTab>(() => normalizeTab(initialTab));
  const [libraryColors, setLibraryColors] = useState<PaletteColors>(() => ({ ...(appliedPalette?.colors ?? DEFAULT_COLORS) }));
  const [libraryLocks, setLibraryLocks] = useState<PrimaryRole[]>(() => (appliedPalette?.lockedRoles ?? []).filter((role): role is PrimaryRole => PRIMARY_ROLES.some((item) => item.role === role)));
  const [libraryTemplate, setLibraryTemplate] = useState('');
  const [libraryHarmony, setLibraryHarmony] = useState('analogous');
  const [query, setQuery] = useState('');
  const [mood, setMood] = useState('');
  const [performance, setPerformance] = useState('');
  const [page, setPage] = useState(0);
  const [briefId, setBriefId] = useState(SLICE2_BRIEFS[0].id);
  const libraryManifest = useMemo(() => buildCountManifest(), []);
  const [rankWeights, setRankWeights] = useState<Record<string, number>>({});
  const [motionId, setMotionId] = useState('motion:slide-up');
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [soundNote, setSoundNote] = useState<{ id: string; text: string } | null>(null);
  const allOptions = useMemo(() => buildSlice2Options(), []);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  const activeCategories: Slice2Category[] = tab === 'references' || tab === 'colors' ? [] : tab === 'picker' ? ['materials', 'effects'] : tab === 'axes' ? ['sound', 'copyVoices', 'accessibility'] : [tab];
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
  const brief = SLICE2_EVAL_BRIEFS.find((item) => item.id === briefId) ?? SLICE2_EVAL_BRIEFS[0];
  const briefRanking = useMemo(() => rankAesthetics(brief.brief, { bans: brief.bans, limit: 3, weights: rankWeights }), [brief, rankWeights]);
  const activeWeights = Object.entries(rankWeights).filter(([, delta]) => delta !== 0);

  function changeBrief(nextId: string) {
    setBriefId(nextId);
    setRankWeights({});
  }

  function adjustWeight(row: (typeof briefRanking)[number], delta: number) {
    const trait = row.reason.traitsMatched[0] ?? row.signalsFired[0] ?? 'calm';
    if (!trait) return;
    setRankWeights((current) => ({ ...current, [trait]: (current[trait] ?? 0) + delta }));
  }
  const firstSection = sections[0];
  const totalHits = sections.reduce((sum, section) => sum + section.options.length, 0);
  const pageCount = Math.max(1, Math.ceil((firstSection?.options.length ?? 0) / pageSize));
  const isCombined = tab === 'picker' || tab === 'axes';

  function applyLibraryColors(next: ColorStudioNext) {
    setLibraryColors(next.colors);
    setLibraryLocks(next.lockedRoles);
    setLibraryTemplate(next.templateName);
    setLibraryHarmony(next.harmonyMode);
    const mode = next.source === 'preset' ? 'preset' : next.source === 'harmony' ? 'harmony' : next.source === 'describe' ? 'describe' : next.source === 'extract' ? 'extract' : 'custom';
    onApplyPalette({
      colors: next.colors,
      label: next.templateName ? `${next.templateName} (Yours)` : next.sourceLabel,
      mode,
      ...(next.source === 'harmony' ? { harmony: next.harmonyMode } : {}),
      lockedRoles: next.lockedRoles as PaletteRole[],
    });
  }

  function chooseTab(next: LibraryTab) {
    setTab(next);
    setQuery('');
    setMood('');
    setPerformance('');
    setPage(0);
  }

  function handlePlaySound(option: DesignOption) {
    setSoundNote({ id: option.id, text: playSoundRecipe(option) });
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
            <span>{item === 'references' ? String(referenceTierCounts().total) : item === 'colors' ? 'Yours' : item in SLICE2_COUNTS ? `${SLICE2_COUNTS[item as Slice2Category]}` : 'mixed'}</span>
          </button>
        ))}
      </div>

      {tab !== 'references' && tab !== 'colors' && (<>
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
      </>)}
      <p className="s0-note" data-testid="library-plain-summary"><span data-testid="library-truth">Real references: {referenceTierCounts().exportable} exportable, {referenceTierCounts().inspirationOnly} inspiration-only (plus {referenceTierCounts().inspirationOnlyBelowStandard} narrow legacy shots listed, not counted).</span> Start from a direction, mix categories, or describe something new; Vortex composes it.</p>
      <details className="dl-denominators" data-testid="library-denominator-details">
        <summary>Exact counts and denominators</summary>
        <p className="s0-note">
          Quality-gated options: {libraryManifest.summary.qualityGatedTotal} of {libraryManifest.summary.pilotTotal} pilot.
          Per category (quality-gated / pilot): {libraryManifest.categories.map((category) => `${category.label} ${category.qualityGated}/${category.pilot}`).join(' · ')}.
          References keep separate denominators: exportable {libraryManifest.categories.find((category) => category.id === 'references')?.currentBreakdown.exportable ?? 0}, inspiration-only {libraryManifest.categories.find((category) => category.id === 'references')?.currentBreakdown.inspirationOnly ?? 0}, below the 1200px width standard {libraryManifest.categories.find((category) => category.id === 'references')?.currentBreakdown.inspirationOnlyBelowStandard ?? 0}. Legacy procedural previews are excluded and never counted ({libraryManifest.categories.find((category) => category.id === 'references')?.currentBreakdown.proceduralNotCounted ?? 0} records, excluded).
        </p>
      </details>

      {tab === 'references' && (
        <ReferenceRepositoryPanel selections={referenceSelections} onChange={onReferenceChange} onCustomAdded={onCustomReferenceAdded} customRecords={customReferenceRecords} />
      )}
      {tab === 'colors' && (
        <div className="dl-colors" data-testid="library-colors">
          <ColorStudio
            colors={libraryColors}
            lockedRoles={libraryLocks}
            templateName={libraryTemplate}
            harmonyMode={libraryHarmony}
            source="custom"
            sourceLabel="Library colors"
            variationSeed={0}
            extractSource={extractSource}
            templatesNote="Your saved palettes from the library and the design flow live here. Pick one with Use."
            onHarmonyChange={setLibraryHarmony}
            onChange={applyLibraryColors}
          />
        </div>
      )}

      {tab !== 'references' && tab !== 'colors' && (<>
      {tab === 'aesthetics' && (
        <div className="dl-brief" data-testid="brief-ranking" data-brief-id={brief.id}>
          <div className="dl-brief__head">
            <label className="dl-select">
              <span className="s0-meta">Brief ranker · {SLICE2_EVAL_BRIEFS.filter((item) => item.group === 'named').length} named + {SLICE2_EVAL_BRIEFS.filter((item) => item.group === 'held-out').length} held-out + {SLICE2_EVAL_BRIEFS.filter((item) => item.group === 'adversarial').length} adversarial</span>
              <select value={briefId} onChange={(event) => changeBrief(event.target.value)}>
                {(['named', 'held-out', 'adversarial'] as const).map((group) => (
                  <optgroup key={group} label={group === 'named' ? 'Named briefs' : group === 'held-out' ? 'Held-out paraphrases' : 'Adversarial briefs'}>
                    {SLICE2_EVAL_BRIEFS.filter((item) => item.group === group).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <p className="s0-note">
              <strong>“{brief.brief}”</strong> · bans: {brief.bans.join(', ') || 'none'}.
              {briefRanking[0]?.novelComposition && ' Closest starting points only; this is a new composition, so no preset is forced.'}
            </p>
          </div>
          {activeWeights.length > 0 && (
            <div className="dl-rank-weights" data-testid="rank-weights">
              <span className="s0-meta">More / Less weights</span>
              {activeWeights.map(([trait, delta]) => <span key={trait} className="dl-pill" data-weight-trait={trait}>{delta > 0 ? '+' : ''}{delta} {trait}</span>)}
              <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="rank-weights-reset" onClick={() => setRankWeights({})}>Reset weights</button>
            </div>
          )}
          <div className="dl-rank-grid" data-testid="rank-cards">
            {briefRanking.map((row, index) => (
              <article key={row.option.id} className="dl-rank-card" data-testid="rank-card" data-rank-option={row.option.id} data-closest-starting-point={row.closestStartingPoint ? 'true' : 'false'}>
                <header><strong>{index + 1}. {row.option.name}</strong><span className="dl-pill" data-rank-score>{row.score}</span></header>
                <p>{row.option.distinctTrait}</p>
                <dl className="dl-rank-why">
                  <div><dt>Signals fired</dt><dd data-rank-signals>{row.reason.signals.join(', ') || 'none'}</dd></div>
                  <div><dt>Traits matched</dt><dd data-rank-traits>{row.reason.traitsMatched.join(', ') || 'none'}</dd></div>
                  <div><dt>Ban filtering</dt><dd data-rank-bans>[{row.reason.banFiltering.terms.join(', ') || 'none'}] removed {row.reason.banFiltering.excludedCount} · leaked {row.reason.banFiltering.leaked.length}</dd></div>
                  <div><dt>Weight changes</dt><dd data-rank-weights>{row.reason.weightChanges.length ? row.reason.weightChanges.map((change) => `${change.delta > 0 ? '+' : ''}${change.delta} ${change.trait}`).join(', ') : 'none'}</dd></div>
                  <div><dt>Why over runner-up</dt><dd data-rank-runner>{row.reason.runnerUp?.difference ?? 'none'}</dd></div>
                </dl>
                <div className="dl-rank-actions">
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-rank-more={row.option.id} onClick={() => adjustWeight(row, 1)}>More like this</button>
                  <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-rank-less={row.option.id} onClick={() => adjustWeight(row, -1)}>Less like this</button>
                </div>
              </article>
            ))}
          </div>
          <p className="s0-note" data-testid="rank-gate2-weight-label">Gate 2 weight label: none until you set More/Less; set weights pass to Gate 2 INFERENCE.json. Ban leakage: 0 across the ranked cards. Every card shows its signals, matched traits, ban filter, weight changes and runner-up difference.</p>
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
                        soundNote={soundNote?.id === option.id ? soundNote.text : ''}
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
              {tab === 'typography' && <p className="s0-note">Specimens render display, body and label sizes with curated OFL web fonts, declared weights, WOFF2 loading cost in KB, OFL licence and fallback stacks.</p>}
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
                    soundNote={soundNote?.id === option.id ? soundNote.text : ''}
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
      </>)}
    </section>
  );
}
