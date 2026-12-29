import { useMemo, useState } from 'react';
import { READBACK_ASSUMPTIONS, type Answers, type DesignPicks } from '../v2/designEngine.ts';
import { lintPrompt } from '../v2/lint.ts';
import { rankLibrary } from '../v2/rank.ts';

export const V14_MAX_CLARIFY = 3;

export interface V14ReadbackAssumption {
  id: string;
  label: string;
  value: string;
}

export interface V14ReadbackLint {
  pass: boolean;
  checks: number;
  failed: string[];
  details: string[];
  passCount: number;
}

export interface V14ReadbackModel {
  skippedLook: boolean;
  conflicts: string[];
  assumptions: V14ReadbackAssumption[];
  clarify: string[];
  ranking: Array<{ id: string; name: string; category: string; score: number }>;
  lint: V14ReadbackLint;
}

const DARK_LOOK = /\b(dark|night|black|galaxy|midnight|space)\b/i;
const LIGHT_LOOK = /\b(light|bright|daylight|paper|white|airy|cream)\b/i;
const LIGHT_PALETTES = new Set(['paper-ink', 'warm-ledger']);
const VAGUE_LOOK = /\b(nice|beautiful|modern|clean|sleek|elegant|stunning|gorgeous|awesome|cool|professional|polished|minimal|minimalist|seamless|intuitive|user-friendly|engaging|vibrant|bold|warm|friendly|slick|fancy|pretty|lovely)\b/i;

export function defaultReadbackAssumptions(): V14ReadbackAssumption[] {
  return READBACK_ASSUMPTIONS.map((item) => ({ id: item.id, label: item.label, value: item.value }));
}

/** Detect explicit contradictions between the look answer, the "not" answer and the chosen palette. */
export function detectReadbackConflicts(answers: Answers, picks: DesignPicks): string[] {
  const conflicts: string[] = [];
  const look = answers.look ?? '';
  const banned = answers.not ?? '';
  const palette = picks.paletteId;
  const paletteIsLight = LIGHT_PALETTES.has(palette);
  if (DARK_LOOK.test(look) && paletteIsLight) {
    conflicts.push(`Look asks for a dark feel, but the chosen palette ${palette} is light.`);
  }
  if (LIGHT_LOOK.test(look) && !DARK_LOOK.test(look) && !paletteIsLight) {
    conflicts.push(`Look asks for a light feel, but the chosen palette ${palette} is dark.`);
  }
  if (/\bno purple\b|\bnot purple\b|\bno violet\b/i.test(banned) && /\bpurple\b|\bviolet\b/i.test(look)) {
    conflicts.push('Look names purple or violet, but the "absolutely not" answer bans it.');
  }
  if (/\bno serif\b|\bnot serif\b/i.test(banned) && /\bserif|fraunces\b/i.test(look)) {
    conflicts.push('Look names a serif face, but the "absolutely not" answer bans serif.');
  }
  if (/\bno animation\b|\bno motion\b/i.test(banned) && /\banimat|motion\b/i.test(look)) {
    conflicts.push('Look asks for animation or motion, but the "absolutely not" answer bans it.');
  }
  return conflicts;
}

/** At most three non-repeating questions to resolve what is skipped, conflicting or still unknown. */
export function clarifyQuestions(answers: Answers, conflicts: string[]): string[] {
  const questions: string[] = [];
  if (!answers.look.trim()) questions.push('What should it look and feel like? Pick colours, type or a mood.');
  if (conflicts.length > 0) questions.push(`Which look should win? ${conflicts[0]}`);
  if (!answers.success.trim()) questions.push('What would make this successful? What must work at the end?');
  if (!answers.features.trim()) questions.push('What are the main things it should do?');
  if (!answers.not.trim()) questions.push('What should this absolutely not be?');
  if (!answers.who.trim()) questions.push('Who is it for?');
  if (!answers.idea.trim()) questions.push('What do you want to build?');
  return [...new Set(questions)].slice(0, V14_MAX_CLARIFY);
}

function rankingText(idea: string, answers: Answers, assumptions: V14ReadbackAssumption[]): string {
  const assumptionText = assumptions.map((item) => item.value).join(' ');
  return `${idea} ${assumptions.find((item) => item.id === 'look')?.value ?? answers.look ?? ''} ${answers.who ?? ''} ${answers.features ?? ''} ${assumptionText}`.trim();
}

function lintText(idea: string, answers: Answers, assumptions: V14ReadbackAssumption[]): string {
  const assumptionLines = assumptions.map((item) => `- ${item.label}: ${item.value}`).join('\n');
  return [
    `# ${answers.name?.trim() || 'Working title'}`,
    '',
    '## Product',
    `Build ${idea || 'a useful app'}.`,
    '',
    '## Users',
    answers.who?.trim() || 'The person who has the idea.',
    '',
    '## Main actions',
    answers.features?.trim() || 'Do the main job well.',
    '',
    '## Look and feel',
    answers.look?.trim() || 'A calm clear interface with one accent.',
    '',
    '## Done',
    answers.success?.trim() || 'The main task works end to end.',
    '',
    '## Absolutely not',
    answers.not?.trim() || 'No ads, no tracking.',
    '',
    '## Assumptions',
    assumptionLines,
    '',
    `## Other specifics`,
    answers.specifics?.trim() || 'None.',
  ].join('\n');
}

export function v14ReadbackModel(
  idea: string,
  answers: Answers,
  picks: DesignPicks,
  edits: Record<string, string> = {},
): V14ReadbackModel {
  const base = defaultReadbackAssumptions();
  const assumptions = base.map((item) => ({ ...item, value: edits[item.id] ?? item.value }));
  const conflicts = detectReadbackConflicts(answers, picks);
  const skippedLook = !answers.look.trim() || VAGUE_LOOK.test(answers.look);
  const clarify = clarifyQuestions(answers, conflicts);
  const ranked = rankLibrary(rankingText(idea, answers, assumptions));
  const ranking = ranked.slice(0, 3).map((entry) => ({
    id: entry.card.id,
    name: entry.card.name,
    category: entry.card.category,
    score: Math.round(entry.score * 10) / 10,
  }));
  const report = lintPrompt(lintText(idea, answers, assumptions));
  const lint: V14ReadbackLint = {
    pass: report.pass,
    checks: report.checks,
    failed: report.failed,
    details: report.rules.filter((rule) => !rule.pass).map((rule) => `${rule.id}: ${rule.matched.join(' | ') || rule.detail}`),
    passCount: report.checks - report.failed.length,
  };
  return { skippedLook, conflicts, assumptions, clarify, ranking, lint };
}

export function ReadbackV14Panel({
  answers,
  idea,
  picks,
  onOpenClarity,
}: {
  answers: Answers;
  idea: string;
  picks: DesignPicks;
  onOpenClarity?: () => void;
}) {
  const [edits, setEdits] = useState<Record<string, string>>({});
  const model = useMemo(() => v14ReadbackModel(idea, answers, picks, edits), [idea, answers, picks, edits]);
  return (
    <section className="s2-readback-v14" data-testid="v14-readback" aria-label="V14 readback">
      <div className="s0-title-row">
        <div>
          <h3 className="s0-sub">Readback and assumptions</h3>
          <p className="s0-note">Check skipped look, conflicts and max three clarifying questions. Edit an assumption and the ranking and prompt lint update.</p>
        </div>
        {onOpenClarity && (
          <button type="button" className="s0-btn s0-btn--ghost s0-btn--sm" data-testid="v14-readback-open-clarity" onClick={onOpenClarity}>
            Open clarity board
          </button>
        )}
      </div>
      <p className="s0-note" data-testid="v14-readback-skipped-look" data-skipped={model.skippedLook ? 'true' : 'false'}>
        {model.skippedLook ? 'Look is skipped or vague. Ask the clarifying question before building.' : 'Look answer is present and specific.'}
      </p>
      <div data-testid="v14-readback-conflicts">
        <strong className="s0-micro">Conflicts: {model.conflicts.length}</strong>
        {model.conflicts.length === 0 ? (
          <p className="s0-note">No conflicts between look, bans and palette.</p>
        ) : (
          model.conflicts.map((conflict) => (
            <p key={conflict} className="s0-note" data-testid="v14-readback-conflict">{conflict}</p>
          ))
        )}
      </div>
      <div className="s2-readback-assumptions" data-testid="v14-readback-assumptions">
        <strong className="s0-micro">Editable assumptions</strong>
        {model.assumptions.map((assumption) => (
          <label key={assumption.id} className="s0-select">
            <span className="s0-meta">{assumption.label}</span>
            <input
              className="s0-input"
              data-testid="v14-readback-assumption"
              data-assumption={assumption.id}
              aria-label={`Edit ${assumption.label} assumption`}
              value={assumption.value}
              onChange={(event) => setEdits((prev) => ({ ...prev, [assumption.id]: event.target.value }))}
            />
          </label>
        ))}
      </div>
      <div data-testid="v14-readback-clarify">
        <strong className="s0-micro">Clarifying questions ({model.clarify.length} of max {V14_MAX_CLARIFY})</strong>
        {model.clarify.length === 0 ? (
          <p className="s0-note">No clarifying questions needed.</p>
        ) : (
          <ol className="s0-note">
            {model.clarify.map((question) => (
              <li key={question} data-testid="v14-readback-clarify-item">{question}</li>
            ))}
          </ol>
        )}
      </div>
      <div className="s2-readback-results">
        <div data-testid="v14-readback-rank" data-rank-ids={model.ranking.map((item) => item.id).join(',')}>
          <strong className="s0-micro">Re-ranked directions</strong>
          <ol className="s0-note">
            {model.ranking.map((item) => (
              <li key={item.id} data-direction-id={item.id}>{item.name} · {item.category} · {item.score}</li>
            ))}
          </ol>
        </div>
        <div data-testid="v14-readback-lint" data-pass={model.lint.pass ? 'true' : 'false'} data-checks={model.lint.checks} data-failed={model.lint.failed.length}>
          <strong className="s0-micro">Prompt lint: {model.lint.passCount} of {model.lint.checks} checks pass</strong>
          {model.lint.failed.length > 0 ? (
            <ul className="s0-note">
              {model.lint.failed.map((name, index) => (
                <li key={name} data-testid="v14-readback-lint-fail" data-lint-detail={model.lint.details[index] ?? ''}>{name}: {model.lint.details[index] ?? ''}</li>
              ))}
            </ul>
          ) : (
            <p className="s0-note">No blocking prompt checks.</p>
          )}
        </div>
      </div>
    </section>
  );
}
