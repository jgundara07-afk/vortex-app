// Real reference repository: exportable public-domain art, inspiration-only legacy screenshots and user references.
// Each tier keeps its own denominator. No procedural grey-bar image is shown or counted as a reference here.
import { useEffect, useMemo, useState } from 'react';
import { handleUserReference, type ReferenceRecord, type ReferenceRole, type ReferenceSelection } from '../designLibrary/slice3References.ts';
import { allRealReferences, belowStandardReferences, referenceTierCounts, type RealReferenceRecord, type ReferenceTier } from '../designLibrary/referenceTiers.ts';
import { referenceRecordsFromReal } from '../designLibrary/realReferenceAdapter.ts';
import { buildReferencePack } from '../designLibrary/referencePack.ts';

type TierFilter = 'all' | ReferenceTier;

const ROLE_WORD: Record<string, string> = { base: 'Base', accent: 'Accent', reject: 'Reject' };

export default function ReferenceRepositoryPanel({
  selections,
  onChange,
  onCustomAdded,
  customRecords,
}: {
  selections: ReferenceSelection[];
  onChange: (next: ReferenceSelection[]) => void;
  onCustomAdded?: (record: ReferenceRecord) => void;
  customRecords: ReferenceRecord[];
}) {
  const all = useMemo(() => allRealReferences(), []);
  const belowStandard = useMemo(() => new Set(belowStandardReferences().map((record) => record.id)), []);
  const counts = useMemo(() => referenceTierCounts(customRecords.length), [customRecords.length]);
  const [tier, setTier] = useState<TierFilter>('all');
  const [query, setQuery] = useState('');
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const [userMode, setUserMode] = useState<'described' | 'named' | 'upload'>('described');
  const [userValue, setUserValue] = useState('');
  const [userName, setUserName] = useState('');
  const [userNote, setUserNote] = useState('');
  const [showPack, setShowPack] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((record) => {
      if (tier !== 'all' && record.tier !== tier) return false;
      if (!q) return true;
      return `${record.name} ${record.sourceName} ${record.medium} ${record.era} ${record.traitToTake}`.toLowerCase().includes(q);
    });
  }, [all, tier, query]);

  const lightbox = lightboxId ? all.find((record) => record.id === lightboxId) ?? null : null;

  // Preload the selected base and accent full images so the detail view is instant.
  useEffect(() => {
    for (const selection of selections) {
      if (selection.role !== 'base' && selection.role !== 'accent') continue;
      const record = all.find((item) => item.id === selection.id);
      if (!record) continue;
      const preload = new Image();
      preload.src = record.image;
    }
  }, [selections, all]);

  function selectionFor(id: string) {
    return selections.find((item) => item.id === id);
  }

  function assignRole(id: string, role: ReferenceRole) {
    const existing = selectionFor(id);
    if (existing && existing.role === role) {
      onChange(selections.filter((item) => item.id !== id));
      return;
    }
    const next = role === 'base' || role === 'accent'
      ? selections.filter((item) => item.id === id || item.role !== role)
      : selections;
    if (next.some((item) => item.id === id)) onChange(next.map((item) => (item.id === id ? { ...item, role } : item)));
    else onChange([...next, { id, role }]);
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    setUserName(file.name);
    const reader = new FileReader();
    reader.onload = () => setUserValue(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
  }

  function addUserReference() {
    const result = handleUserReference({ mode: userMode, value: userValue, fileName: userName || undefined });
    setUserNote(result.label);
    if (result.ok && result.record) {
      onCustomAdded?.(result.record);
      setUserValue('');
    }
  }

  const records = useMemo(() => [...referenceRecordsFromReal(), ...customRecords], [customRecords]);
  const pack = useMemo(() => buildReferencePack({
    title: 'Current reference picks',
    selections,
    records,
    palette: { ground: '#F4EFE6', surface: '#FFFDF8', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' },
    typography: { display: 'Georgia', body: 'system-ui', label: 'IBM Plex Mono' },
    material: 'Warm paper',
  }), [selections, records]);

  function downloadText(name: string, text: string) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function card(record: RealReferenceRecord) {
    const sel = selectionFor(record.id);
    const isLoaded = loaded[record.id];
    return (
      <article
        key={record.id}
        className={`ref-card${sel ? ' is-picked' : ''}`}
        data-testid="reference-card"
        data-ref-id={record.id}
        data-tier={record.tier}
      >
        <button
          type="button"
          className="ref-card__view"
          aria-label={`Open ${record.name} full size`}
          onClick={() => setLightboxId(record.id)}
        >
          <span
            className="ref-card__blur"
            aria-hidden="true"
            style={{ backgroundImage: `url(${record.thumb})`, aspectRatio: `${record.width} / ${record.height}` }}
          />
          <img
            className={`ref-card__img${isLoaded ? ' is-loaded' : ''}`}
            src={record.thumb}
            alt={record.name}
            loading="lazy"
            decoding="async"
            width={record.width}
            height={record.height}
            onLoad={() => setLoaded((prev) => ({ ...prev, [record.id]: true }))}
          />
        </button>
        <div className="ref-card__meta">
          <strong>{record.name}</strong>
          <span className="ref-card__tier" data-tier-label={record.tier}>
            {record.tier === 'exportable' ? 'Exportable · ' : belowStandard.has(record.id) ? 'Inspiration only · ' : 'Inspiration only · '}
            {record.tier === 'exportable' ? record.licence.split('.')[0] : belowStandard.has(record.id) ? 'trait notes only, below 1200px width' : 'trait notes only, never exported'}
          </span>
          <p className="ref-card__why">{record.traitToTake}</p>
          <div className="ref-card__roles" role="group" aria-label={`Use ${record.name} as`}>
            {(['base', 'accent', 'reject'] as ReferenceRole[]).map((role) => (
              <button
                key={role}
                type="button"
                className={`ref-role${sel?.role === role ? ' is-on' : ''}`}
                aria-pressed={sel?.role === role}
                data-testid="reference-role-select"
                data-role={role}
                onClick={() => assignRole(record.id, role)}
              >
                {ROLE_WORD[role]}
              </button>
            ))}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="dl-ref" data-testid="reference-repository">
      <div className="ref-head">
        <div>
          <h3 className="s0-sub">Real references</h3>
          <p className="s0-note">Pick a base, an accent and anything to reject. Exportable images can ship with your build. Inspiration-only screenshots send their notes, never the image file.</p>
        </div>
        <dl className="ref-tiers" data-testid="reference-ledger">
          <div><dt>Exportable</dt><dd data-ref-exportable>{counts.exportable}</dd></div>
          <div><dt>Inspiration only</dt><dd data-ref-inspiration>{counts.inspirationOnly}</dd></div>
          <div><dt>Yours</dt><dd data-ref-user>{counts.user}</dd></div>
        </dl>
      </div>

      {selections.length > 0 && (
        <div className="ref-selection-bar" data-testid="reference-selection-bar">
          {selections.map((item) => (
            <button key={item.id} type="button" className="ref-chip" onClick={() => onChange(selections.filter((s) => s.id !== item.id))}>
              {ROLE_WORD[item.role] ?? item.role}: {records.find((r) => r.id === item.id)?.name ?? item.id} ×
            </button>
          ))}
          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="reference-clear" onClick={() => onChange([])}>Clear picks</button>
        </div>
      )}

      <div className="ref-filters">
        <div className="s0-choice-row" role="group" aria-label="Reference tier">
          {([
            ['all', 'All real'],
            ['exportable', 'Exportable'],
            ['inspiration-only', 'Inspiration only'],
          ] as Array<[TierFilter, string]>).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`s0-choice${tier === value ? ' is-on' : ''}`}
              aria-pressed={tier === value}
              data-testid="reference-tier-filter"
              data-tier-filter={value}
              onClick={() => setTier(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="s0-input ref-search"
          data-testid="reference-search"
          placeholder="Search name, medium or trait"
          aria-label="Search references"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="ref-grid" data-testid="reference-grid">
        {filtered.map(card)}
        {customRecords.map((record) => {
          const sel = selectionFor(record.id);
          return (
            <article key={record.id} className={`ref-card${sel ? ' is-picked' : ''}`} data-testid="reference-card" data-ref-id={record.id} data-tier="user">
              <div className="ref-card__view ref-card__view--empty">
                {record.preview ? <img className="ref-card__img is-loaded" src={record.preview} alt={record.name} loading="lazy" decoding="async" /> : <span className="ref-card__noimg">Notes only. No image.</span>}
              </div>
              <div className="ref-card__meta">
                <strong>{record.name}</strong>
                <span className="ref-card__tier" data-tier-label="user">Yours · {record.exportable ? 'exportable' : 'notes only'}</span>
                <p className="ref-card__why">{record.traitToTake}</p>
                <div className="ref-card__roles" role="group" aria-label={`Use ${record.name} as`}>
                  {(['base', 'accent', 'reject'] as ReferenceRole[]).map((role) => (
                    <button key={role} type="button" className={`ref-role${sel?.role === role ? ' is-on' : ''}`} aria-pressed={sel?.role === role} data-testid="reference-role-select" data-role={role} onClick={() => assignRole(record.id, role)}>
                      {ROLE_WORD[role]}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && customRecords.length === 0 && (
          <p className="s0-note" data-testid="reference-empty">No reference matches that search.</p>
        )}
      </div>

      <div className="ref-user" data-testid="reference-user-modes">
        <h4 className="s0-sub">Your references</h4>
        <div className="s0-choice-row" role="group" aria-label="Add your own reference">
          {([
            ['described', 'Describe'],
            ['named', 'Name only'],
            ['upload', 'Upload image'],
          ] as Array<[typeof userMode, string]>).map(([value, label]) => (
            <button key={value} type="button" className={`s0-choice${userMode === value ? ' is-on' : ''}`} aria-pressed={userMode === value} data-testid="reference-user-mode" data-mode={value} onClick={() => { setUserMode(value); setUserValue(''); setUserNote(''); }}>
              {label}
            </button>
          ))}
        </div>
        {userMode === 'upload' ? (
          <label className="s0-select"><span className="s0-meta">Image file, kept in this browser only</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" data-testid="reference-upload" onChange={(event) => handleFile(event.target.files?.[0])} />
          </label>
        ) : (
          <label className="s0-select"><span className="s0-meta">{userMode === 'named' ? 'What is it called?' : 'What should Vortex take from it?'}</span>
            <input
              className="s0-input"
              data-testid="reference-user-value"
              value={userValue}
              placeholder={userMode === 'named' ? 'e.g. Airport wayfinding board' : 'e.g. warm cream paper, tall serif, one red accent'}
              onChange={(event) => setUserValue(event.target.value)}
            />
          </label>
        )}
        <div className="s0-actions">
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reference-user-add" onClick={addUserReference}>Add my reference</button>
          {userNote && <span className="s0-note" data-testid="reference-user-result">{userNote}</span>}
        </div>
      </div>

      <div className="ref-pack" data-testid="reference-pack">
        <div className="ref-pack__head">
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => setShowPack((v) => !v)}>{showPack ? 'Hide reference pack' : 'Preview reference pack'}</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reference-download-md" onClick={() => downloadText('REFERENCES.md', pack.referencesMd)}>Download REFERENCES.md</button>
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reference-download-json" onClick={() => downloadText('references.json', pack.referencesJson)}>Download references.json</button>
        </div>
        {showPack && (
          <div className="ref-pack__body">
            <p className="s0-note" data-testid="reference-pack-summary">
              {pack.files.filter((file) => file.sourcePath || file.dataUrl).length} image files in the pack. Inspiration-only picks add trait notes and source links only.
            </p>
            <pre data-testid="reference-pack-md">{pack.referencesMd}</pre>
          </div>
        )}
      </div>

      {lightbox && (
        <div className="ref-lightbox" role="dialog" aria-modal="true" aria-label={lightbox.name} data-testid="reference-lightbox" onClick={() => setLightboxId(null)}>
          <div className="ref-lightbox__panel" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="s0-btn s0-btn--text s0-btn--sm ref-lightbox__close" onClick={() => setLightboxId(null)} autoFocus>Close</button>
            <img className="ref-lightbox__img" src={lightbox.image} alt={lightbox.name} data-testid="reference-lightbox-image" />
            <div className="ref-lightbox__overlay">
              <h3 className="s0-sub">{lightbox.name}</h3>
              <p className="s0-note"><strong>{lightbox.sourceName}</strong>, {lightbox.era}. {lightbox.medium}.</p>
              <p className="s0-note"><a href={lightbox.sourceUrl} target="_blank" rel="noreferrer">Source</a> · {lightbox.licence}</p>
              <p data-testid="reference-lightbox-trait"><strong>Take:</strong> {lightbox.traitToTake}</p>
              <div className="ref-swatches" aria-label="Palette from this image">
                {Object.entries(lightbox.palette).map(([role, hex]) => (
                  <span key={role} className="ref-swatch"><i style={{ background: hex }} />{role} {hex}</span>
                ))}
              </div>
              <p className="s0-note">Do: {lightbox.doAdapt.join('; ')}.</p>
              <p className="s0-note">Do not: {lightbox.doNot.join('; ')}.</p>
              <div className="ref-card__roles" role="group" aria-label="Use this reference as">
                {(['base', 'accent', 'reject'] as ReferenceRole[]).map((role) => (
                  <button key={role} type="button" className={`ref-role${selectionFor(lightbox.id)?.role === role ? ' is-on' : ''}`} aria-pressed={selectionFor(lightbox.id)?.role === role} onClick={() => assignRole(lightbox.id, role)}>{ROLE_WORD[role]}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
