import { useMemo, useState } from 'react';
import {
  FONTS,
  MATERIALS,
  PALETTES,
  topCardsFor,
  type Answers,
  type DesignPicks,
} from '../v2/designEngine.ts';

export type V14SkillLevel = 'Beginner' | 'Builder' | 'Pro';
export type ClarityGroupId = 'look' | 'references' | 'typography' | 'palette' | 'material' | 'motion' | 'effects' | 'components' | 'accessibility';

export interface ClarityChoice {
  id: string;
  name: string;
  detail: string;
  image?: string;
  palette?: { ground: string; surface: string; ink: string; accent: string };
  font?: { displayFamily: string; labelFamily: string; specimen: string };
  material?: { recipe: string; texture: string };
}

export interface ClarityGroup {
  id: ClarityGroupId;
  label: string;
  unclear: boolean;
  choices: ClarityChoice[];
}

export const CLARITY_GROUP_ORDER: ClarityGroupId[] = [
  'look', 'references', 'typography', 'palette', 'material', 'motion', 'effects', 'components', 'accessibility',
];

export function clarityBudget(skill: string): number {
  if (skill === 'Beginner') return 6;
  if (skill === 'Pro') return 9;
  return 8;
}

export function clarityGroupsFor(idea: string, answers: Answers): ClarityGroup[] {
  const top = topCardsFor(idea);
  const ranked = top.all.slice(0, 9);
  const lookChoices: ClarityChoice[] = ranked.slice(0, 9).map((entry) => ({
    id: entry.card.id,
    name: entry.card.name,
    detail: `${entry.card.category} · ${entry.card.why}`,
    image: entry.card.image,
  }));
  const refChoices: ClarityChoice[] = ranked.slice(0, 9).map((entry) => ({
    id: entry.card.id,
    name: entry.card.name,
    detail: `${entry.card.category} · ${entry.card.layout}`,
    image: entry.card.image,
  }));
  const fontChoices: ClarityChoice[] = FONTS.slice(0, 9).map((font) => ({
    id: font.id,
    name: font.name,
    detail: `${font.pairing} · ${font.why}`,
    font: { displayFamily: font.displayFamily, labelFamily: font.labelFamily, specimen: font.specimen },
  }));
  const paletteChoices: ClarityChoice[] = PALETTES.slice(0, 9).map((palette) => ({
    id: palette.id,
    name: palette.name,
    detail: palette.mood,
    palette: { ground: palette.ground, surface: palette.surface, ink: palette.ink, accent: palette.accent },
  }));
  const materialChoices: ClarityChoice[] = MATERIALS.slice(0, 9).map((material) => ({
    id: material.id,
    name: material.name,
    detail: material.note,
    material: { recipe: material.values, texture: material.note },
  }));
  const staticChoice = (prefix: string, items: Array<[string, string, string]>): ClarityChoice[] =>
    items.map(([id, name, detail]) => ({ id: `${prefix}-${id}`, name, detail }));
  const lookUnclear = !answers.look.trim() || /\b(nice|beautiful|modern|clean|sleek|minimal|simple)\b/i.test(answers.look);
  return [
    { id: 'look', label: 'Look direction', unclear: lookUnclear, choices: lookChoices },
    { id: 'references', label: 'References', unclear: lookUnclear, choices: refChoices },
    { id: 'typography', label: 'Typography', unclear: false, choices: fontChoices },
    { id: 'palette', label: 'Palette', unclear: false, choices: paletteChoices },
    { id: 'material', label: 'Material', unclear: false, choices: materialChoices },
    {
      id: 'motion',
      label: 'Motion',
      unclear: false,
      choices: staticChoice('motion', [
        ['calm', 'Calm fade', 'Short opacity fade, 180ms, reduced motion respects the system setting.'],
        ['direct', 'Direct snap', 'No travel, instant state change, 0ms.'],
        ['rise', 'Soft rise', 'Small 4px rise with a short ease, 160ms.'],
      ]),
    },
    {
      id: 'effects',
      label: 'Effects',
      unclear: false,
      choices: staticChoice('effects', [
        ['flat', 'Flat surfaces', 'No shadow, thin line border, quiet surface.'],
        ['soft', 'Soft shadow', 'Low blur shadow with one accent edge.'],
        ['offset', 'Hard offset', 'Solid 4px 4px 0 shadow with no blur.'],
      ]),
    },
    {
      id: 'components',
      label: 'Components',
      unclear: false,
      choices: staticChoice('components', [
        ['simple', 'Simple cards', 'One focal card per section with one primary action.'],
        ['dense', 'Dense table', 'Rows with clear labels, no decoration.'],
        ['split', 'Split hero', 'Headline left, product panel right.'],
      ]),
    },
    {
      id: 'accessibility',
      label: 'Accessibility',
      unclear: false,
      choices: staticChoice('accessibility', [
        ['contrast', 'High contrast', 'Text contrast at least 4.5:1 on every surface.'],
        ['large', 'Large text', 'Body text at 16px or more, 150% scaling safe.'],
        ['motion', 'Reduced motion', 'Respect prefers-reduced-motion on every transition.'],
      ]),
    },
  ];
}

export function visibleClarityGroups(groups: ClarityGroup[], skill: string, showAll: boolean): ClarityGroup[] {
  return showAll ? groups : groups.slice(0, clarityBudget(skill));
}

export function defaultSelections(groups: ClarityGroup[], picks: DesignPicks): Record<string, string> {
  const selected: Record<string, string> = {};
  for (const group of groups) {
    if (group.id === 'look') selected[group.id] = group.choices.some((c) => c.id === picks.cardId) ? picks.cardId : group.choices[0]?.id ?? '';
    else if (group.id === 'typography') selected[group.id] = group.choices.some((c) => c.id === picks.fontId) ? picks.fontId : group.choices[0]?.id ?? '';
    else if (group.id === 'palette') selected[group.id] = group.choices.some((c) => c.id === picks.paletteId) ? picks.paletteId : group.choices[0]?.id ?? '';
    else if (group.id === 'material') selected[group.id] = group.choices.some((c) => c.id === picks.materialId) ? picks.materialId : group.choices[0]?.id ?? '';
    else selected[group.id] = group.choices[0]?.id ?? '';
  }
  return selected;
}

export function ClarityBoardV14({
  answers,
  idea,
  picks,
  onApplyPicks,
}: {
  answers: Answers;
  idea: string;
  picks: DesignPicks;
  onApplyPicks?: (next: DesignPicks) => void;
}) {
  const groups = useMemo(() => clarityGroupsFor(idea, answers), [idea, answers]);
  const budget = clarityBudget(answers.skill);
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [selected, setSelected] = useState<Record<string, string>>(() => defaultSelections(groups, picks));
  const [note, setNote] = useState('Pick one choice in a group, or accept all.');
  const visibleGroups = visibleClarityGroups(groups, answers.skill, showAllGroups);
  const applySelections = (next: Record<string, string>) => {
    if (!onApplyPicks) return;
    onApplyPicks({
      ...picks,
      cardId: next.look || picks.cardId,
      fontId: next.typography || picks.fontId,
      paletteId: next.palette || picks.paletteId,
      materialId: next.material || picks.materialId,
    });
  };
  const choose = (groupId: string, choiceId: string) => {
    const next = { ...selected, [groupId]: choiceId };
    setSelected(next);
    setAccepted(false);
    setSkipped(false);
    setNote(`Chose ${choiceId} in ${groupId}.`);
    applySelections(next);
  };
  const acceptAll = () => {
    const next = defaultSelections(groups, picks);
    setSelected(next);
    setAccepted(true);
    setSkipped(false);
    setShowAllGroups(false);
    setNote(`Accepted all ${groups.length} groups. First choice in each group is selected.`);
    applySelections(next);
  };
  const skipAll = () => {
    setSelected({});
    setSkipped(true);
    setAccepted(false);
    setNote('Skipped all groups. Nothing was applied.');
  };
  const referenceChoices = groups.find((group) => group.id === 'references')?.choices.slice(0, 3) ?? [];
  return (
    <section className="s0-card s2-clarity-v14" data-testid="v14-clarity-board" data-budget={budget} data-accepted={accepted ? 'true' : 'false'} data-skipped={skipped ? 'true' : 'false'}>
      <div className="s0-title-row">
        <div>
          <h2 className="s0-h2">Clarity board</h2>
          <p className="s0-hint">Selected choices start collapsed; unclear groups start open. First 3 choices only. {answers.skill || 'Builder'} sees {budget} of {groups.length} groups.</p>
        </div>
        <span className="s0-tag">{answers.skill || 'Builder'}</span>
      </div>
      <div data-testid="v14-clarity-references" className="s2-clarity-references">
        <h3 className="s0-sub">Reference image grid</h3>
        <div className="s2-clarity-reference-grid">
          {referenceChoices.map((choice) => (
            <figure key={choice.id} className="s2-clarity-reference">
              {choice.image && <img src={choice.image} alt={`${choice.name} reference preview`} width={320} height={200} loading="lazy" />}
              <figcaption className="s0-note">{choice.name} · {choice.detail}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div className="s0-actions">
        <button type="button" className="s0-btn s0-btn--primary s0-btn--sm" data-testid="v14-clarity-accept-all" onClick={acceptAll}>Accept all</button>
        <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="v14-clarity-see-all" aria-pressed={showAllGroups} onClick={() => setShowAllGroups((value) => !value)}>{showAllGroups ? `Show ${budget} groups` : `See all ${groups.length} groups`}</button>
        <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="v14-clarity-skip-all" onClick={skipAll}>Skip all</button>
        <button type="button" className="s0-btn s0-btn--text s0-btn--sm" data-testid="v14-clarity-change" onClick={() => { setAccepted(false); setSkipped(false); setNote('Choose one option in any group to change it.'); }}>Change</button>
      </div>
      <p className="s0-status" role="status" data-testid="v14-clarity-status">{note}</p>
      <div className="s2-clarity-groups">
        {visibleGroups.map((group) => {
          const selectedId = selected[group.id];
          const chosen = group.choices.find((choice) => choice.id === selectedId);
          const open = !accepted && !skipped && (group.unclear || !chosen);
          return (
            <details key={group.id} className={`s2-clarity-group${open ? ' is-open' : ''}`} data-testid="v14-clarity-group" data-group={group.id} data-unclear={group.unclear ? 'true' : 'false'} open={open}>
              <summary className="s0-sub">{group.label}: {chosen ? chosen.name : (group.unclear ? 'still unclear' : 'none selected')}</summary>
              <div className="s2-clarity-choices">
                {group.choices.slice(0, 3).map((choice, index) => (
                  <button
                    key={choice.id}
                    type="button"
                    className={`s2-clarity-choice${selectedId === choice.id ? ' is-on' : ''}`}
                    data-testid="v14-clarity-choice"
                    data-choice-id={choice.id}
                    data-choice-index={index}
                    aria-label={`Choose ${group.label}: ${choice.name}`}
                    aria-pressed={selectedId === choice.id}
                    onClick={() => choose(group.id, choice.id)}
                  >
                    {choice.image && <img src={choice.image} alt="" width={96} height={60} loading="lazy" />}
                    {choice.font && <span className="s2-clarity-font" style={{ fontFamily: choice.font.displayFamily }}>{choice.font.specimen}</span>}
                    {choice.palette && (
                      <span className="s2-clarity-palette" style={{ background: choice.palette.ground, color: choice.palette.ink, borderColor: choice.palette.accent }}>
                        <span style={{ background: choice.palette.surface }}>{choice.name}</span>
                        <span style={{ color: choice.palette.accent }}>Accent</span>
                      </span>
                    )}
                    {choice.material && <span className="s2-clarity-material" data-recipe={choice.material.recipe}>{choice.material.recipe} · {choice.material.texture}</span>}
                    <strong>{choice.name}</strong>
                    <span className="s0-note">{choice.detail}</span>
                  </button>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
