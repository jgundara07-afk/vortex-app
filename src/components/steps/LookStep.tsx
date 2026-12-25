import { Check } from 'lucide-react';
import { REFERENCES, type ReferenceDef } from '../../content/references';
import type { ReferenceId } from '../../types';

function LookPreview({ reference }: { reference: ReferenceDef }) {
  const p = reference.palette;
  const r = Math.min(reference.shape.radius, 6);
  return (
    <span className="vx-look__preview" style={{ background: p.ground }} aria-hidden="true">
      <span className="vx-look__headline" style={{ background: p.ink, borderRadius: r / 2 }} />
      <span className="vx-look__lines">
        <span className="vx-look__line" style={{ background: p.ink, width: '82%' }} />
        <span className="vx-look__line" style={{ background: p.ink, width: '58%' }} />
      </span>
      <span className="vx-look__foot">
        <span className="vx-look__btn" style={{ background: p.ink, borderRadius: r }} />
        <span className="vx-look__dots">
          {[p.accent, p.soft, p.line, p.surface].map((color, index) => (
            <span key={index} className="vx-look__dot" style={{ background: color }} />
          ))}
        </span>
      </span>
    </span>
  );
}

export function LookStep({
  value,
  suggested,
  onSelect,
}: {
  value: ReferenceId | null;
  suggested: ReferenceId;
  onSelect: (id: ReferenceId) => void;
}) {
  return (
    <div>
      <div className="vx-looks" role="group" aria-label="Design references">
        {REFERENCES.map((reference) => (
          <button
            key={reference.id}
            type="button"
            className="vx-look"
            aria-pressed={value === reference.id}
            onClick={() => onSelect(reference.id)}
          >
            <LookPreview reference={reference} />
            <span
              className={
                reference.id === 'night-instrument' ? 'vx-look__check vx-look__check--light' : 'vx-look__check'
              }
              aria-hidden="true"
            >
              <Check size={16} strokeWidth={1.25} />
            </span>
            <span className="vx-look__body">
              <span className="vx-look__name">{reference.name}</span>
              {suggested === reference.id ? <span className="vx-tag vx-tag--decision">Suggested</span> : null}
              <span className="vx-look__line-text">{reference.line}</span>
              <span className="vx-look__close">Close to {reference.closeTo}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="vx-look__links">
        <span className="vx-eyebrow">Reference links</span>{' '}
        {REFERENCES.map((reference, index) => (
          <span key={reference.id}>
            {index > 0 ? ' · ' : ''}
            {reference.sources.map((source, sourceIndex) => (
              <span key={source.url}>
                {sourceIndex > 0 ? ', ' : ''}
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.label}
                </a>
              </span>
            ))}
          </span>
        ))}
      </p>
      <p className="vx-field-help">
        Live search on Mobbin, GitHub and the web needs a connected model key. These four reference packs work offline,
        and you still pick the look. The suggested card comes from your words.
      </p>
    </div>
  );
}
