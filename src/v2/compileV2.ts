import { CATALOG } from '../v3/catalog.ts';
import { compileSession } from '../v3/compile.ts';
import { TOOL_LABELS, type Session } from '../v3/schema.ts';
import { stackById } from '../v3/stacks.ts';
import type { V2Compiled } from './contracts.ts';
import { deriveFirstActionFromIdea, deriveNameFromIdea, deriveScopeFromIdea } from './infer.ts';
import { lintPrompt } from './lint.ts';
import { cardById, cardFences, engineIdFor, resolveCardTokens } from './refcards.ts';
import {
  seedTasteProfile,
  tasteAcceptanceLines,
  tasteStackLine,
  tasteToneLine,
  type TasteProfile,
} from './taste.ts';
import { authorLabel, resolveTeamStack, teamRuleLabel, type TeamStandards } from './team.ts';

export function dialLine(dial: number): string {
  if (dial <= 3) return 'Short prompt. One working version. Hard safeguards stay on.';
  if (dial <= 7) return 'Standard prompt. All 12 parts, tokens, states and checks.';
  return 'Maxed prompt. Adds edge cases, performance budget, tests and strict review.';
}

export function dialLabel(dial: number): string {
  if (dial <= 3) return 'Layman';
  if (dial <= 7) return 'Builder';
  return 'Pro';
}

export const V4_DATE = '25 December 2026';

/** Real CLI line for this repo: bin/vortex.mjs accepts --tool, --out and a quoted idea. */
export function cliCommand(raw: string, tool: string): string {
  const idea = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\\`]/g, ' ')
    .replace(/"/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (!idea) return '';
  return `node bin/vortex.mjs "${idea}" --tool ${tool} --out .vortex`;
}

export function scopeLabels(session: Session): string[] {
  const labels = session.functions.filter((id) => id !== 'capture').map((id) => CATALOG.find((item) => item.id === id)?.label ?? id);
  const all = [...labels, ...session.ownAdds].filter((item) => item.trim().length > 0);
  if (all.length > 0) return all;
  const derived = deriveFirstActionFromIdea(session.raw) || deriveScopeFromIdea(session.raw) || session.brief.name.trim() || deriveNameFromIdea(session.raw);
  return derived ? [derived] : [];
}

function part5Body(session: Session, cardId: string, accentId: string | null): string {
  const card = cardById(cardId);
  const accent = accentId && accentId !== card.id ? cardById(accentId) : null;
  const tokens = resolveCardTokens(card.id, accent?.id ?? null);
  const cli = session.functions.includes('cli');
  const mix = accent ? ` Mix: accent ${tokens.accent} from ${accent.name}. Nothing else comes from ${accent.name}.` : '';
  return [
    `Reference: ${card.name} — close to ${card.closeTo}. ${card.line}${mix}`,
    `Reference screenshot: public${card.image} (${card.source === 'github' ? 'live GitHub supplement' : 'Vortex library card'}). Source: ${card.closeTo} ${card.url}.`,
    `Colour tokens: ground ${tokens.ground}, surface ${tokens.surface}, ink ${tokens.ink}, soft ${tokens.soft}, accent ${tokens.accent}, line ${tokens.line}.`,
    `Type: ${tokens.typeDisplay}; ${tokens.typeText}; ${tokens.typeLabel}.`,
    cli
      ? 'Output: plain text, one result per line, at most 80 columns. Colour is optional and never needed to read the output.'
      : `Scale: headlines ${tokens.displayPx}px (${tokens.phoneDisplayPx}px on a phone), body ${tokens.bodyPx}px (${tokens.phoneBodyPx}px on a phone).`,
    `Shape: ${tokens.radius}px corners, ${tokens.spacing}px spacing base, buttons ${tokens.buttonHeight}px tall.`,
    `Surface: ${tokens.textureRule}`,
    '',
    'Design rules:',
    ...[...new Set(cardFences(card, tokens))].map((line) => `- ${line}`),
    '- One accent per screen. One primary action per screen. Every control has a visible 2px focus ring.',
    '- Keep text at 4.5:1 contrast or better on its background. No text under 12px.',
    cli
      ? '- Output must stay readable as plain text at 80 columns, piped to a file or another command.'
      : '- Layout must work at 1440px and 375px with no sideways scroll.',
  ].join('\n');
}

function antiSlopBody(): string {
  return [
    'Floor — always on, every dial position:',
    '- One working end-to-end path for the core task. Empty, loading, error and success states wherever they apply.',
    '- Use the tokens above only. One accent per screen. One primary action per screen. Plain English copy.',
    '- No placeholder text, no lorem, no "coming soon", no dead buttons, no invented facts or numbers.',
    '- Works at 1440 and 375 with no sideways scroll. Visible 2px focus ring on every control. Text contrast 4.5:1 or better.',
    '',
    'Ceiling — the most this prompt asks for:',
    '- The build matches the reference render, the tokens and the function. Screens are complete and failure paths are honest.',
    '- Every acceptance check in Part 11 passes by a command or a click, not by claim.',
    '- The finished app is checked against reference screenshots and a written delta list. No open placeholder ships.',
    '',
    'Bans — hard, no exceptions:',
    '- No purple-blue gradients, glow effects, glass blur, emoji icons or default-Inter-only styling.',
    '- No generic SaaS look: no centered gradient hero, no three identical feature cards, no metric strip with invented numbers, no line under every heading, no filler subtext under every label, no cut-off pill buttons.',
    '- No features outside Scope. No paid services, accounts or tracking unless Scope names them.',
    '- No line, element or word that has no job.',
  ].join('\n');
}

function dialExtras(dial: number): string {
  if (dial <= 3) {
    return [
      '## Build pace — layman',
      'Small and working wins. Build the shortest path that passes every acceptance check.',
      'Do not add extra features, extra settings or extra screens. Stop when the checks pass and the screenshot delta list is empty.',
      'Reply with: what you built, the checks, and one line on what is still open.',
    ].join('\n');
  }
  if (dial <= 7) {
    return [
      '## Build pace — builder',
      'Follow the 12 parts in order. Keep the scope tight and finish every acceptance check before you report.',
      'Use helper subagents only when files do not overlap. A reviewer never approves their own work.',
    ].join('\n');
  }
  return [
    '## Pro depth — maxed',
    'Edge cases: double submit, empty list, very long text, network failure, reload mid-task (where the stack stores data).',
    'Performance: first paint under 1.5s on a 4G phone; every tap gives feedback in under 100ms; any animation stays under 300ms and stops under reduced motion.',
    'Access: full keyboard path for the core task; focus returns after dialogs; labels are real <label> elements; screen-reader names on icon-only controls.',
    'Data: validate stored records on load; corrupted storage falls back cleanly with a visible message; no silent data loss.',
    'Tests: one test per function in Part 11; run the stack commands from Part 11 and paste exit codes only.',
    'Decisions: if two parts conflict, keep the stricter safety rule, write one line in the final reply about the conflict, and continue.',
  ].join('\n');
}

function screenshotLoopBody(session: Session, cardId: string, accentId: string | null, stackName?: string): string {
  const card = cardById(cardId);
  const accent = accentId && accentId !== card.id ? cardById(accentId) : null;
  const tokens = resolveCardTokens(card.id, accent?.id ?? null);
  const stack = stackById(session.stackId);
  const checks = stack.commands.map((command) => `\`${command}\``).join(', ');
  return [
    'This is the last step. Do not report done before it passes.',
    `1. Build the app with the stack in Part 6: ${stackName ?? stack.name}. Run ${checks}.`,
    '2. Start the app and take real screenshots at 1440 x 900 and 375 x 812 for each screen in Part 8. Save them to ./screenshots/ as 1440-<screen>.png and 375-<screen>.png.',
    `3. Open the reference screenshot public${card.image} (source ${card.url}) and the tokens: ground ${tokens.ground}, surface ${tokens.surface}, ink ${tokens.ink}, accent ${tokens.accent}, line ${tokens.line}, ${tokens.radius}px corners.`,
    '4. Write a delta list. One line per difference: "[element] built X, reference Y". No impressions, no adjectives.',
    '5. Fix one delta per pass, then take fresh screenshots. Max 3 passes per screen.',
    '6. Stop when the delta list is empty or after 3 passes. Report the final delta list, files changed, commands with exit codes, and open items.',
  ].join('\n');
}

function designAcceptanceFix(body: string, cardId: string, accentId: string | null): string {
  const card = cardById(cardId);
  const tokens = resolveCardTokens(card.id, accentId);
  return body.replace(/^- \[ \] Design: uses only the .*$/m, `- [ ] Design: uses only the ${tokens.name} tokens with accent ${tokens.accent} and ${tokens.radius}px corners.`);
}

/** Compiles the v2 screen into one prompt. Reuses the 12-part compiler and adds v2 header, law and loop. */
export function compileV2(session: Session, dial: number, taste: TasteProfile = seedTasteProfile(), team?: TeamStandards | null): V2Compiled {
  const cardId = cardById(session.look.reference).id;
  const accentId = session.look.accentFrom && session.look.accentFrom !== cardId ? cardById(session.look.accentFrom).id : null;
  const engineLook = { reference: engineIdFor(cardId), accentFrom: null };
  const resolvedStack = resolveTeamStack(session.stackId, team);
  const baseSession: Session = { ...session, look: engineLook, stackId: resolvedStack.base.id };
  const compiled = compileSession(baseSession);
  const card = cardById(cardId);
  const accent = accentId ? cardById(accentId) : null;
  const stack = resolvedStack.base;
  const name = session.brief.name.trim() || deriveNameFromIdea(session.raw) || 'The build';
  const tool = session.build.tool;
  const scope = scopeLabels(session);
  const firstAction = deriveFirstActionFromIdea(session.raw) || deriveScopeFromIdea(session.raw) || scope[0] || name;
  const tone = tasteToneLine(taste);
  const stackTaste = tasteStackLine(taste);
  const tasteChecks = tasteAcceptanceLines(taste);
  const teamRules = team?.hardRules ?? [];

  const parts = compiled.promptParts.map((part) => {
    if (part.n === 5) return { ...part, body: part5Body(session, cardId, accentId) };
    if (part.n === 6) {
      let nextBody = part.body.replace(`Recipe box: ${stack.name}`, `Recipe box: ${resolvedStack.name}`);
      if (resolvedStack.team) {
        const teamAuthor = authorLabel(resolvedStack.team.author);
        nextBody += `\nTeam default from ${teamAuthor}: ${resolvedStack.name}${resolvedStack.replacedPersonal ? ' replaces the personal default recipe' : ''}. Builds with ${resolvedStack.base.name}. Team wins on any clash.`;
      }
      return { ...part, body: nextBody };
    }
    if (part.n === 11) {
      const base = designAcceptanceFix(part.body, cardId, accentId);
      const tasteExtra = tasteChecks.map((line) => `- [ ] Taste: ${line}`).join('\n');
      const teamExtra = teamRules.map((rule) => `- [ ] ${teamRuleLabel(rule.author)}: ${rule.text}`).join('\n');
      const extra = [tasteExtra, teamExtra].filter(Boolean).join('\n');
      return { ...part, body: extra ? `${base}\n${extra}` : base };
    }
    return part;
  });
  const targetLabel = TOOL_LABELS[tool] ?? tool;

  const header = [
    `# ${name} — Vortex build prompt`,
    '',
    `Paste into ${targetLabel} first. Also works in Claude Code, Codex, OpenCode, Freebuff, or any coding CLI. Target here: ${targetLabel}.`,
    `Written by Vortex v4 on ${V4_DATE}. Source: local rules. No model key is needed.`,
    '',
    '## Assumptions — one line each, edit before build if wrong',
    `- Product: ${name}${session.brief.problem ? ` — ${session.brief.problem}` : ''}`,
    `- Users: ${session.brief.users || 'Not stated in the idea.'}`,
    `- Scope: ${scope.join(', ') || firstAction}`,
    `- Done: ${session.brief.goal || 'The core task works and the acceptance checks pass.'}`,
    `- Defaults: ${resolvedStack.name}; design reference ${card.name}${accent ? ` with accent from ${accent.name}` : ''}; input dial ${dial}/10 (${dialLabel(dial)}).`,
    ...(stackTaste ? [`- Stack taste: ${stackTaste}`] : []),
    ...(tone ? [`- Tone: ${tone}`] : []),
    '',
  ].join('\n');

  const body = parts.flatMap((part) => [part.heading, '', part.body, '']).join('\n');
  const prompt = [
    header,
    body.trimEnd(),
    '',
    '## Anti-slop law (hard-coded)',
    antiSlopBody(),
    '',
    dialExtras(dial),
    '',
    '## Screenshot delta loop (required, last step)',
    screenshotLoopBody(baseSession, cardId, accentId, resolvedStack.name),
    '',
  ]
    .join('\n')
    .replace(/\u2014/g, '-')
    .replace(/Capture the main thing/g, () => firstAction)
    .replace(/finish the main task/g, () => `finish this first action: ${firstAction}`)
    .replace(/runs the main task/g, () => `runs this first action: ${firstAction}`);

  const lint = lintPrompt(prompt, { cardName: card.name, stackName: resolvedStack.name, team });
  const lintFailed = lint.rules.filter((rule) => rule.blocking && !rule.pass).map((rule) => rule.name);
  return {
    prompt,
    fileName: 'prompt.md',
    wordCount: prompt.split(/\s+/).filter(Boolean).length,
    lintPass: lint.pass,
    lintChecks: lint.checks,
    lintPassed: lint.checks - lint.failed.length,
    lintFailed,
    parts: parts.length,
  };
}

