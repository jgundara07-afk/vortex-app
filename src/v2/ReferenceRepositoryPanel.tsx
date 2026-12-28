// Slice 3 reference repository panel: rights ledger, 200 image-backed references, role composition and export preview.
// Built from Vortex rules. No model lane ran.
import { useMemo, useState, type ChangeEvent } from 'react';
import { Search } from 'lucide-react';
import {
  auditLegacyReferences,
  buildReferenceRecords,
  handleUserReference,
  referenceRightsLedger,
  type ReferenceDistribution,
  type ReferenceRecord,
  type ReferenceRole,
  type ReferenceSelection,
} from '../designLibrary/slice3References.ts';
import { buildReferencePack } from '../designLibrary/referencePack.ts';

const ROLE_OPTIONS: ReferenceRole[] = ['base', 'accent', 'colour-only', 'layout-only', 'type-only', 'material-only', 'motion-only', 'mood-only', 'mechanics-flow-only', 'reject', 'avoid'];

const USER_MODES: Array<{ id: 'upload' | 'link' | 'paste-image' | 'named' | 'described'; label: string }> = [
  { id: 'upload', label: 'Upload image' },
  { id: 'link', label: 'Link (not fetched)' },
  { id: 'paste-image', label: 'Paste image data' },
  { id: 'named', label: 'Named only' },
  { id: 'described', label: 'Describe traits' },
];

const PAGE_SIZE = 12;

function normalize(text: string): string {
  return text.toLowerCase();
}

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
  const builtin = useMemo(() => buildReferenceRecords(), []);
  const ledger = useMemo(() => referenceRightsLedger(), []);
  const legacy = useMemo(() => auditLegacyReferences(), []);
  const allRecords = useMemo(() => [...builtin, ...customRecords], [builtin, customRecords]);
  const [query, setQuery] = useState('');
  const [distribution, setDistribution] = useState<'' | ReferenceDistribution>('');
  const [roleFilter, setRoleFilter] = useState<'' | ReferenceRole>('');
  const [onlyExportable, setOnlyExportable] = useState(false);
  const [page, setPage] = useState(0);
  const [activeId, setActiveId] = useState(builtin[0]?.id ?? '');
  const [userMode, setUserMode] = useState<'upload' | 'link' | 'paste-image' | 'named' | 'described'>('described');
  const [userValue, setUserValue] = useState('');
  const [userName, setUserName] = useState('');
  const [userResult, setUserResult] = useState<{ ok: boolean; label: string } | null>(null);
  const [showPack, setShowPack] = useState(true);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return allRecords.filter((record) => {
      if (distribution && record.distribution !== distribution) return false;
      if (roleFilter && record.role !== roleFilter && !record.roles.includes(roleFilter)) return false;
      if (onlyExportable && !record.exportable) return false;
      if (!q) return true;
      const haystack = normalize(`${record.name} ${record.traitToTake} ${record.distribution} ${record.role} ${record.roles.join(' ')} ${record.tokens.join(' ')} ${record.rightsClass} ${record.sourceName}`);
      return haystack.includes(q);
    });
  }, [allRecords, query, distribution, roleFilter, onlyExportable]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRecords = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const active = allRecords.find((record) => record.id === activeId) ?? pageRecords[0] ?? allRecords[0];
  const selectionFor = (id: string) => selections.find((item) => item.id === id);

  function assignRole(id: string, role: ReferenceRole) {
    // One base and one accent: assigning a new base/accent replaces the previous one.
    const next = role === 'base' || role === 'accent'
      ? selections.filter((item) => item.id === id || item.role !== role)
      : selections;
    const existing = next.find((item) => item.id === id);
    if (existing) onChange(next.map((item) => (item.id === id ? { ...item, role } : item)));
    else onChange([...next, { id, role }]);
  }

  function removeSelection(id: string) {
    onChange(selections.filter((item) => item.id !== id));
  }

  function changeFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(0);
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUserName(file.name);
    const reader = new FileReader();
    reader.onload = () => setUserValue(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
  }

  function addUserReference() {
    const result = handleUserReference({ mode: userMode, value: userValue, fileName: userName || undefined });
    setUserResult({ ok: result.ok, label: result.label });
    if (result.record) {
      const record = result.record as ReferenceRecord;
      onCustomAdded?.(record);
      setActiveId(record.id);
    }
  }

  const pack = useMemo(() => buildReferencePack({
    title: 'Current reference selections',
    selections,
    records: allRecords,
    palette: { ground: '#F4EFE6', surface: '#FFFDF8', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' },
    typography: { display: 'Georgia', body: 'system-ui', label: 'IBM Plex Mono' },
    material: 'Warm paper',
  }), [selections, allRecords]);

  function downloadText(name: string, text: string) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="dl-ref" data-testid="reference-repository">
      <div className="dl-ref__ledger" data-testid="reference-ledger">
        <div><span className="s0-meta">Image-backed records</span><strong data-ref-total>{ledger.total}/200</strong></div>
        <div><span className="s0-meta">Exportable (separate)</span><strong data-ref-exportable>{ledger.exportableTotal}/{ledger.total}</strong></div>
        <div><span className="s0-meta">Inspiration-only (separate)</span><strong data-ref-inspiration>{ledger.inspirationOnlyTotal}/{ledger.total}</strong></div>
        <div><span className="s0-meta">Distribution limit</span><strong data-ref-distribution>{ledger.byDistribution.software} software · {ledger.byDistribution.games} games · {ledger.byDistribution['editorial-print']} print · {ledger.byDistribution['other-non-software']} other</strong></div>
        <div><span className="s0-meta">Legacy 87 audit</span><strong data-ref-legacy>{legacy.passed} passed · {legacy.failed} failed</strong></div>
      </div>
      <p className="s0-note">Rights ledger first: every record carries source, acquisition date, rights class and exportability. Exportable and inspiration-only are separate denominators and are never merged. The 87 legacy references (71 library images + 16 taste cards) did not enter the ledger because rights, product-archetype preview or trait checks failed.</p>

      {selections.length > 0 && (
        <div className="dl-selection-bar" data-testid="reference-selection-bar">
          <span><strong>{selections.length}</strong> reference role{selections.length === 1 ? '' : 's'} assigned</span>
          {selections.map((item) => {
            const record = allRecords.find((entry) => entry.id === item.id);
            return (
              <span key={item.id} className="dl-chip" data-ref-selected={item.id} data-ref-role={item.role}>
                {record?.name ?? item.id} · <strong>{item.role}</strong>
                <button type="button" className="dl-chip__x" aria-label={`Remove ${record?.name ?? item.id}`} onClick={() => removeSelection(item.id)}>×</button>
              </span>
            );
          })}
          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="reference-clear" onClick={() => onChange([])}>Clear references</button>
        </div>
      )}

      <div className="dl-controls dl-ref__controls">
        <label className="dl-search">
          <Search size={15} aria-hidden="true" />
          <span className="v2-sr">Search references</span>
          <input type="search" data-testid="reference-search" placeholder="Search name, trait, token, rights or role" value={query} onChange={(event) => changeFilter(setQuery, event.target.value)} />
        </label>
        <label className="dl-select">
          <span className="s0-meta">Distribution</span>
          <select data-testid="reference-distribution-filter" value={distribution} onChange={(event) => changeFilter((value) => setDistribution(value as '' | ReferenceDistribution), event.target.value)}>
            <option value="">All distributions</option>
            <option value="software">Software ({ledger.byDistribution.software})</option>
            <option value="games">Games ({ledger.byDistribution.games})</option>
            <option value="editorial-print">Editorial / print ({ledger.byDistribution['editorial-print']})</option>
            <option value="other-non-software">Other non-software ({ledger.byDistribution['other-non-software']})</option>
          </select>
        </label>
        <label className="dl-select">
          <span className="s0-meta">Role</span>
          <select data-testid="reference-role-filter" value={roleFilter} onChange={(event) => changeFilter((value) => setRoleFilter(value as '' | ReferenceRole), event.target.value)}>
            <option value="">Any role</option>
            {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role}</option>)}
          </select>
        </label>
        <label className="dl-check">
          <input type="checkbox" checked={onlyExportable} onChange={(event) => { setOnlyExportable(event.target.checked); setPage(0); }} />
          <span className="s0-meta">Exportable only</span>
        </label>
        <span className="dl-count" data-testid="reference-count">{filtered.length} image-backed records · page {safePage + 1}/{pageCount}</span>
      </div>

      <div className="dl-ref__layout">
        <div className="dl-ref__browse">
          <div className="dl-ref-grid">
            {pageRecords.map((record) => (
              <button
                key={record.id}
                type="button"
                className={`dl-ref-card${active?.id === record.id ? ' is-on' : ''}`}
                data-testid="reference-card"
                data-ref-id={record.id}
                onClick={() => setActiveId(record.id)}
              >
                <img src={record.thumb || record.preview} alt={record.previewOption.alt} loading="lazy" width={180} height={120} />
                <span className="dl-ref-card__body">
                  <strong>{record.name}</strong>
                  <span className="s0-meta">{record.distribution} · {record.role}</span>
                  <span className={`dl-ref-badge${record.exportable ? ' is-export' : ' is-inspire'}`}>{record.exportable ? `exportable · ${record.rightsClass}` : `inspiration-only · ${record.rightsClass}`}</span>
                </span>
              </button>
            ))}
          </div>
          {pageRecords.length === 0 && <p className="s0-note" data-testid="reference-empty">No reference matches these filters. Clear the search or pick another distribution.</p>}
          {pageCount > 1 && (
            <div className="dl-pager">
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" disabled={safePage === 0} onClick={() => setPage(Math.max(0, safePage - 1))}>Previous</button>
              <span className="s0-meta">Page {safePage + 1} of {pageCount}</span>
              <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" disabled={safePage >= pageCount - 1} onClick={() => setPage(Math.min(pageCount - 1, safePage + 1))}>Next</button>
            </div>
          )}
        </div>

        {active && (
          <aside className="dl-ref-detail" data-testid="reference-detail" data-ref-id={active.id}>
            {active.preview || active.thumb ? (
              <img className="dl-ref-detail__preview" src={active.preview || active.thumb} alt={active.previewOption.alt} width={360} height={240} />
            ) : (
              <div className="dl-ref-detail__noimg" data-testid="reference-no-image">No image: trait notes only. Add an upload or described traits; this record never pretends to have a preview.</div>
            )}
            <h3 className="s0-sub">{active.name}</h3>
            <p className="s0-note"><strong>Source:</strong> {active.sourceName} · <strong>Date:</strong> {active.acquisitionDate} · <strong>By:</strong> {active.acquisitionMethod}</p>
            <p className="s0-note"><strong>Rights:</strong> {active.rightsClass} · {active.rightsStatus} · {active.exportable ? 'exportable' : 'inspiration-only, never export the image'} · {active.licence}</p>
            <p className="s0-note"><strong>Distribution:</strong> {active.distribution} ({active.medium}). <strong>Role:</strong> {active.role}. <strong>All roles:</strong> {active.roles.join(', ')}.</p>
            <p className="s0-note"><strong>Trait to take:</strong> {active.traitToTake}</p>
            <p className="s0-note"><strong>Do:</strong> {active.doAdapt.join('; ')}</p>
            <p className="s0-note"><strong>Do not:</strong> {active.doNot.join('; ')}</p>
            <p className="s0-note"><strong>Exact tokens:</strong> {active.tokens.join('; ')}</p>
            <p className="s0-note"><strong>Provenance:</strong> {active.provenance}{active.sourceUrl ? ` · ${active.sourceUrl}` : ''} · hash {active.imageHash.slice(0, 16)}…</p>
            <div className="dl-ref-detail__roles">
              <label className="dl-select">
                <span className="s0-meta">Assign role</span>
                <select data-testid="reference-role-select" value={selectionFor(active.id)?.role ?? ''} onChange={(event) => { if (event.target.value) assignRole(active.id, event.target.value as ReferenceRole); }}>
                  <option value="">Choose role…</option>
                  {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
              </label>
              <div className="dl-ref-detail__quick">
                <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-ref-assign-base={active.id} onClick={() => assignRole(active.id, 'base')}>Set base</button>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-ref-assign-accent={active.id} onClick={() => assignRole(active.id, 'accent')}>Set accent</button>
                <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-ref-assign-reject={active.id} onClick={() => assignRole(active.id, 'reject')}>Reject</button>
                {selectionFor(active.id) && <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => removeSelection(active.id)}>Remove</button>}
              </div>
            </div>
          </aside>
        )}
      </div>

      <div className="dl-ref-user" data-testid="reference-user-modes">
        <h3 className="s0-sub">Add your own reference</h3>
        <p className="s0-note">Local only. Links are never fetched and nothing is scraped. Unknown rights stay inspiration-only; uploaded and described references keep explicit labels.</p>
        <div className="dl-ref-user__row">
          <label className="dl-select">
            <span className="s0-meta">Mode</span>
            <select data-testid="reference-user-mode" value={userMode} onChange={(event) => { setUserMode(event.target.value as typeof userMode); setUserResult(null); }}>
              {USER_MODES.map((mode) => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
            </select>
          </label>
          {userMode === 'upload' && (
            <label className="dl-select">
              <span className="s0-meta">Image file</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" data-testid="reference-upload" onChange={handleFile} />
            </label>
          )}
          {userMode === 'named' && (
            <label className="dl-select">
              <span className="s0-meta">Name</span>
              <input type="text" data-testid="reference-user-name" value={userName} onChange={(event) => setUserName(event.target.value)} placeholder="e.g. Airport wayfinding board" />
            </label>
          )}
        </div>
        {userMode !== 'upload' && (
          <textarea
            className="dl-ref-user__input"
            data-testid="reference-user-value"
            rows={2}
            value={userValue}
            onChange={(event) => setUserValue(event.target.value)}
            placeholder={userMode === 'link' ? 'Paste a link; Vortex will not fetch it' : userMode === 'paste-image' ? 'Paste data:image/png;base64,…' : userMode === 'named' ? 'Write the reference name' : 'Warm paper, red stamp, dense three-column print'}
          />
        )}
        <div className="dl-ref-user__actions">
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reference-user-add" onClick={addUserReference}>Add local reference</button>
          {userResult && <span className={`dl-ref-result${userResult.ok ? ' is-ok' : ' is-fail'}`} data-testid="reference-user-result">{userResult.ok ? 'Added: ' : 'Not added: '}{userResult.label}</span>}
        </div>
        {customRecords.length > 0 && (
          <ul className="dl-ref-user__list">
            {customRecords.map((record) => (
              <li key={record.id}><button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => setActiveId(record.id)}>{record.name}</button> <span className="s0-meta">{record.rightsClass} · {record.exportable ? 'exportable' : 'inspiration-only'}</span></li>
            ))}
          </ul>
        )}
      </div>

      <div className="dl-ref-pack" data-testid="reference-pack">
        <div className="dl-ref-pack__head">
          <h3 className="s0-sub">Export pack preview (.vortex/references)</h3>
          <div className="dl-ref-pack__actions">
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" onClick={() => setShowPack((value) => !value)}>{showPack ? 'Hide preview' : 'Show preview'}</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reference-download-md" onClick={() => downloadText('REFERENCES.md', pack.referencesMd)}>Download REFERENCES.md</button>
            <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="reference-download-json" onClick={() => downloadText('references.json', pack.referencesJson)}>Download references.json</button>
          </div>
        </div>
        <p className="s0-note">Required files: {pack.requiredFiles.join(', ')}. Base and accent images are copied only when the record is exportable; inspiration-only records keep trait instructions and source links only. Vision instruction is included in both the pack and the builder prompt; no-vision builds must report the degraded token-only label.</p>
        {showPack && (
          <div className="dl-ref-pack__panes">
            <pre data-testid="reference-pack-md">{pack.referencesMd}</pre>
            <pre data-testid="reference-pack-json">{pack.referencesJson}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
