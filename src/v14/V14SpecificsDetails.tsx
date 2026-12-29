import { SECTION_SPECIFICS, type V14SectionKey } from './v14Questions.ts';
import './a03-questions.css';

export type V14SpecificsValues = Partial<Record<V14SectionKey, string>>;

export default function V14SpecificsDetails({
  value,
  onChange,
  sections,
  idPrefix = 'v14-details',
}: {
  value: V14SpecificsValues;
  onChange: (next: V14SpecificsValues) => void;
  sections: V14SectionKey[];
  idPrefix?: string;
}) {
  return (
    <div className="v14-specifics" data-testid="v14-question-specifics">
      {sections.map((section) => {
        const spec = SECTION_SPECIFICS[section];
        const inputId = `${idPrefix}-${section}`;
        return (
          <details className="v14-specifics__details" key={section} data-section={section} data-testid={`v14-specifics-${section}`}>
            <summary>{spec.label} details (optional)</summary>
            <p className="v14-specifics__hint">{spec.hint}</p>
            <label className="v14-specifics__label" htmlFor={inputId}>{spec.label} specifics</label>
            <textarea
              id={inputId}
              className="v14-specifics__input"
              rows={2}
              value={value[section] ?? ''}
              aria-label={`${spec.label} specifics`}
              placeholder={spec.hint}
              onChange={(event) => onChange({ ...value, [section]: event.target.value })}
            />
          </details>
        );
      })}
    </div>
  );
}
