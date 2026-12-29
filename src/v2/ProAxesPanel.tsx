// Slice 6 Pro axis editor: every one of the 14 axes is independently editable with a visual
// preview on a named archetype, search, lock, reset, undo, compatibility warnings and repair.
import { useMemo, useState, type CSSProperties } from 'react';
import {
  PRO_AXES,
  addProBan,
  createProAxesState,
  proAxisOptions,
  proAxisPreview,
  proAxisTraitFailures,
  repairProConflict,
  resetAllProAxes,
  resetProAxis,
  setProAxis,
  toggleProLock,
  undoProAxes,
  type ProAxesState,
  type ProAxisId,
} from '../designLibrary/slice6ProAxes.ts';
import type { DesignLibrarySelection } from '../compiler/types.ts';

export default function ProAxesPanel({ onApply }: { onApply?: (selections: DesignLibrarySelection[]) => void }) {
  const [state, setState] = useState<ProAxesState>(() => createProAxesState());
  const [axis, setAxis] = useState<ProAxisId>('palette');
  const [query, setQuery] = useState('');
  const [ban, setBan] = useState('');
  const choice = state.choices[axis];
  const preview = useMemo(() => proAxisPreview(state, axis), [state, axis]);
  const options = useMemo(() => proAxisOptions(axis, query), [axis, query]);
  const v = preview.visual;
  const previewStyle: CSSProperties = {
    background: preview.trait.key === 'material:frosted-glass' ? `linear-gradient(135deg, ${v.accent} 0%, ${v.background} 55%, ${v.surface} 100%)` : v.background,
    color: v.ink,
    fontFamily: v.fontFamily,
    borderColor: v.ink,
    borderStyle: v.borderWidth > 1 ? 'dashed' : 'solid',
    borderWidth: v.borderWidth,
    borderRadius: v.radius,
  };
  const trait = preview.trait;
  const traitStyle: CSSProperties = {
    ...(trait.backdropFilter ? { backdropFilter: trait.backdropFilter, WebkitBackdropFilter: trait.backdropFilter } : {}),
    ...(trait.highlight ? { background: 'linear-gradient(135deg, rgba(255,255,255,0.62), rgba(255,255,255,0.12))', borderColor: trait.highlight, boxShadow: `inset 0 1px 0 ${trait.highlight}` } : {}),
    ...(trait.shadow ? { boxShadow: trait.shadow } : {}),
  };
  const traitFailures = proAxisTraitFailures(preview);
  return (
    <section className="s6-pro" data-testid="pro-axes-panel" data-axis-active={axis}>
      <div className="s6-pro__head">
        <h3 className="s0-sub">Pro axes — 14 independent controls</h3>
        <p className="s0-note">Pick any axis, preview it on its named archetype, search, lock, reset or repair a compatibility warning. Only chosen axes compile; unselected options stay out of the prompt.</p>
      </div>
      <div className="s6-pro__axes" role="tablist" aria-label="Pro axes">
        {PRO_AXES.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={axis === item.id} className={`s6-chip${axis === item.id ? ' is-on' : ''}${state.choices[item.id].provenance === 'edited' ? ' is-edited' : ''}`} data-testid="pro-axis" data-axis={item.id} onClick={() => setAxis(item.id)}>
            {item.label}{state.choices[item.id].locked ? ' (locked)' : ''}
          </button>
        ))}
      </div>
      <div className="s6-pro__grid">
        <div className="s6-pro__preview" style={previewStyle} data-testid="pro-axis-preview" data-axis-preview={axis} data-archetype={preview.archetype} data-option-id={preview.optionId}>
          <div className="s6-pro__preview-top"><strong>{preview.content.productTitle}</strong><span>{axis} · {preview.archetype}</span></div>
          <div className={`s6-pro__trait s6-pro__trait--${axis}`} data-testid="pro-axis-trait" data-trait-axis={trait.axis} data-trait-key={trait.key} data-trait-signature={trait.signature} data-surface-opacity={trait.surfaceOpacity ?? 1} style={{ ...traitStyle, backgroundColor: `${v.surface}${trait.surfaceOpacity !== undefined && trait.surfaceOpacity < 1 ? '8c' : ''}` }} aria-label={`Trait preview: ${trait.signature}`} data-trait-failures={traitFailures.length}>
            <span className="s6-pro__trait-label">{trait.label}</span>
            {trait.waveformBars ? <span className="s6-pro__waveform" aria-hidden="true">{Array.from({ length: trait.waveformBars }, (_, index) => <i key={index} style={{ height: `${8 + ((index * 7) % 18)}px` }} />)}</span> : null}
            {trait.motionMs ? <span className="s6-pro__motion-track" aria-hidden="true"><i style={{ animationDuration: `${trait.motionMs}ms` }} /></span> : null}
            {trait.gridColumns ? <span className="s6-pro__grid-preview" aria-hidden="true">{Array.from({ length: trait.gridColumns }, (_, index) => <i key={index} />)}</span> : null}
            {trait.sample && axis === 'typography' ? <span className="s6-pro__specimen" style={{ fontFamily: v.fontFamily }}>{trait.sample}</span> : null}
            {trait.icon ? <span className={`s6-pro__motif s6-pro__motif--${trait.icon}`} aria-hidden="true">{axis === 'imagery' ? '◆' : '●'}</span> : null}
            {trait.shape ? <span className={`s6-pro__shell s6-pro__shell--${trait.shape}`} aria-hidden="true">{preview.content.cta}</span> : null}
            {trait.focusRing ? <span className="s6-pro__focus-ring" aria-hidden="true">Focus</span> : null}
            {trait.packageBadge ? <span className="s6-pro__package-badge" aria-hidden="true">npm pack</span> : null}
            {trait.frame ? <span className="s6-pro__reference-frame" aria-hidden="true">ref · {trait.frame}</span> : null}
            {trait.sample && axis !== 'typography' ? <span className="s6-pro__sample">{trait.sample}</span> : null}
            <span className="s0-meta s6-pro__trait-note">{trait.effect}</span>
          </div>
          <div className="s6-pro__screen" style={{ background: '#ffffff', color: v.ink }}>
            <span className="s0-meta" style={{ color: v.ink }}>{preview.content.screenTitle}</span>
            <strong>{preview.content.prompt}</strong>
            <div className="s6-pro__items">
              {preview.content.items.map((item) => <span key={item} data-preview-item>{item}</span>)}
            </div>
            <button type="button" tabIndex={-1} style={{ background: v.accent, color: '#ffffff' }}>{preview.content.cta}</button>
          </div>
        </div>
        <div className="s6-pro__controls">
          <p className="s0-meta" data-testid="pro-axis-current"><strong>{choice.name}</strong> · {choice.optionId} · {choice.provenance}{choice.locked ? ' · locked' : ''}</p>
          <label className="s5-field"><span className="s0-meta">Search {axis} options</span>
            <input className="s0-input" data-testid="pro-axis-search" value={query} placeholder="Search by name, trait or token" onChange={(event) => setQuery(event.target.value)} />
          </label>
          <div className="s6-pro__options" role="listbox" aria-label={`${axis} options`}>
            {options.slice(0, 12).map((option) => (
              <button key={option.id} type="button" role="option" aria-selected={choice.optionId === option.id} className={`s6-option${choice.optionId === option.id ? ' is-on' : ''}`} data-testid="pro-axis-option" data-option-id={option.id} onClick={() => setState(setProAxis(state, axis, option.id))}>
                <strong>{option.name}</strong>
                <span className="s0-meta">{option.plainEffect}</span>
              </button>
            ))}
            {options.length === 0 && <p className="s0-meta">No option matches “{query}”; no unselected option is applied.</p>}
          </div>
          <div className="s6-pro__buttons">
            <button type="button" className={`s0-btn s0-btn--ghost s0-btn--sm${choice.locked ? ' is-on' : ''}`} data-testid="pro-axis-lock" aria-pressed={choice.locked} onClick={() => setState(toggleProLock(state, axis))}>{choice.locked ? 'Unlock' : 'Lock'} {axis}</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="pro-axis-reset" onClick={() => setState(resetProAxis(state, axis))}>Reset {axis}</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="pro-axis-reset-all" onClick={() => setState(resetAllProAxes(state))}>Reset unlocked</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="pro-axis-undo" onClick={() => setState(undoProAxes(state))} disabled={state.history.length === 0}>Undo</button>
            <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="pro-axis-apply" onClick={() => onApply?.(PRO_AXES.map((item) => ({ id: state.choices[item.id].optionId, name: state.choices[item.id].name, category: state.choices[item.id].category, trait: state.choices[item.id].trait, locked: true })))}>Apply 14 axes to build</button>
          </div>
          <p className="s0-meta" data-testid="pro-axis-plain">Pro: edit any axis. Search, lock, reset or repair the conflict here; exact tokens, counts and ban controls sit in Pro details.</p>
          <p className="s5-status" role="status" data-testid="pro-axis-status">{state.lastNote}</p>
          <details className="s6-pro__details" data-testid="pro-axis-details">
            <summary>Pro details: axis tokens, counts and ban controls</summary>
            <p className="s0-meta">14 axes · {PRO_AXES.length} editable controls · current option {choice.name} ({choice.optionId}). Only chosen axes compile; unselected options stay out of the prompt.</p>
            <div className="s6-pro__swatches">{preview.swatches.map((hex, index) => <i key={`${hex}-${index}`} style={{ background: hex }} />)}</div>
            <code className="s6-pro__tokens">{preview.tokens.slice(0, 4).join(' · ')}</code>
            <div className="s6-pro__ban">
              <input className="s0-input" data-testid="pro-axis-ban-input" value={ban} placeholder="Ban trait for all axes" onChange={(event) => setBan(event.target.value)} />
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="pro-axis-ban" onClick={() => { if (ban.trim()) { setState(addProBan(state, ban)); setBan(''); } }}>Ban trait</button>
            </div>
          </details>
        </div>
      </div>
      <div className="s6-pro__warnings" data-testid="pro-axis-warnings">
        {state.warnings.length === 0 ? (
          <p className="s0-meta" data-testid="pro-axis-no-warnings">No compatibility warnings for the current 14 choices.</p>
        ) : state.warnings.map((warning) => (
          <div key={warning.id} className="s6-warning" data-testid="pro-axis-warning" data-warning-id={warning.id}>
            <strong>{warning.topic}</strong>
            <span>{warning.repair}</span>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="pro-axis-repair" onClick={() => setState(repairProConflict(state, warning.id))}>{warning.lockedBlocked ? 'Show unlock path' : 'Repair conflict'}</button>
          </div>
        ))}
      </div>
    </section>
  );
}
