import type { Session } from '../v3/schema.ts';
import { teamRuleLabel, type TeamHardRule, type TeamStandards } from './team.ts';

export interface LintContext {
  cardName?: string;
  stackName?: string;
  tokens?: { ground: string; surface: string; ink: string; soft: string; accent: string; line: string; radius: number };
  team?: TeamStandards | null;
}

export interface LintRuleResult {
  id: string;
  name: string;
  blocking: boolean;
  pass: boolean;
  /** Exact prompt text the rule matched. Empty for clean negative rules. */
  matched: string[];
  detail: string;
}

export interface LintReport {
  rules: LintRuleResult[];
  pass: boolean;
  failed: string[];
  checks: number;
}

const EM_DASH = /\u2014/g;
const EM_DASH_LINE = /\u2014/;
const NEGATION_PATTERNS: RegExp[] = [
  /\bnot only\b/i,
  /\b(?:is|are|was|were|do|does|did|can|could|should|would)?\s*(?:not|never|no|isn't|aren't|don't|doesn't|didn't|can't|won't)\b[^.\n]{0,80}\b(?:but|just|rather|instead)\b/i,
];
const VAGUE_WORDS =
  /\b(nice|beautiful|modern|clean|sleek|elegant|stunning|gorgeous|awesome|cool|professional|polished|minimal|minimalist|seamless|intuitive|user-friendly|engaging|vibrant|bold|warm|friendly|slick|fancy|pretty|lovely)\b/gi;
const TOKEN_EVIDENCE = /#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|ms|s)\b|\b(?:ground|surface|ink|soft|accent|line|radius|spacing)\b|\b(?:Archivo|IBM Plex Mono)\b/i;
const PLACEHOLDER = /\b(?:TODO|TBD|FIXME|XXX|NEEDS OWNER|undefined|NaN)\b|lorem ipsum|\{\{|\}\}|\[insert[^\]]*\]|coming soon/gi;
const EMOJI_HAS = /\p{Extended_Pictographic}/u;
const EMOJI_ALL = /\p{Extended_Pictographic}\u{FE0F}?/gu;
const FAKE_METRIC =
  /\b(?:trusted|used|loved|joined)\s+by\s+\d[\d,.]*\s*(?:k|m|million|\+)?\s*(?:users?|customers?|teams?|companies|artists?|creators?|businesses|people)?|\b\d[\d,.]*\s*(?:k|m|million)?\+?\s+(?:happy\s+|active\s+)?(?:users?|customers?|teams?|companies|artists?|creators?|businesses|downloads?|installs?|reviews?|ratings?)\b|\b\d(?:\.\d+)?\s*%\s*(?:uptime|faster|more|less|increase|growth|conversion|retention|satisfaction|accuracy)\b|\b\d(?:\.\d+)?\s*\/\s*5\b|\b\d(?:\.\d+)?\s*stars?\b|\b(?:4|5)[- ]star\b|\b10x\b|\b24\/7\b/gi;
const HEX_TOKEN = /#[0-9A-Za-z]+/g;
const VALID_HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const GRADIENT_CSS = /(?:linear|radial|conic)-gradient\s*\(|gradient\s*\(/gi;

function checkTeamHardRule(rule: TeamHardRule, prompt: string): { pass: boolean; matched: string[]; detail: string } {
  const id = rule.id.toLowerCase();
  const text = rule.text.toLowerCase();
  const all = lines(prompt);
  const kind = id.includes('emoji') || text.includes('emoji')
    ? 'emoji'
    : id.includes('em-dash') || text.includes('em dash')
      ? 'emdash'
      : id.includes('fake-metric') || text.includes('fake metric') || text.includes('invented number')
        ? 'metric'
        : id.includes('placeholder') || text.includes('placeholder')
          ? 'placeholder'
          : id.includes('gradient') || text.includes('gradient')
            ? 'gradient'
            : '';
  if (kind === 'emoji') {
    const count = (prompt.match(EMOJI_ALL) ?? []).length;
    return {
      pass: count === 0,
      matched: unique(all.filter((line) => EMOJI_HAS.test(line))),
      detail: count === 0 ? '0 emoji found' : `${count} emoji found`,
    };
  }
  if (kind === 'emdash') {
    const count = (prompt.match(EM_DASH) ?? []).length;
    return {
      pass: count === 0,
      matched: unique(all.filter((line) => EM_DASH_LINE.test(line))),
      detail: count === 0 ? '0 em dashes found' : `${count} em dashes found`,
    };
  }
  if (kind === 'metric') {
    const count = (prompt.match(FAKE_METRIC) ?? []).length;
    return {
      pass: count === 0,
      matched: unique(all.filter((line) => (line.match(FAKE_METRIC) ?? []).length > 0)),
      detail: count === 0 ? '0 fake metrics found' : `${count} fake metric claims found`,
    };
  }
  if (kind === 'placeholder') {
    const hits: string[] = [];
    all.forEach((line) => {
      const trimmed = line.trim();
      if (/^-\s+(?:No\b|Never:)/.test(trimmed)) return;
      const matches = line.match(PLACEHOLDER);
      if (matches) matches.forEach((match) => hits.push(`${match.trim()} in: ${trimmed.slice(0, 120)}`));
    });
    return {
      pass: hits.length === 0,
      matched: unique(hits),
      detail: hits.length === 0 ? '0 placeholder markers found' : `${hits.length} placeholder markers found`,
    };
  }
  if (kind === 'gradient') {
    const count = (prompt.match(GRADIENT_CSS) ?? []).length;
    return {
      pass: count === 0,
      matched: unique(all.filter((line) => (line.match(GRADIENT_CSS) ?? []).length > 0)),
      detail: count === 0 ? '0 CSS gradients found' : `${count} CSS gradients found`,
    };
  }
  return { pass: true, matched: [], detail: `No local match pattern for this rule: ${rule.text}` };
}

function lines(text: string): string[] {
  return text.split('\n');
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function hasSection(prompt: string, heading: string): boolean {
  return lines(prompt).some((line) => line.startsWith(heading));
}

const REQUIRED_SECTIONS = [
  '## Assumptions',
  '## Part 1 ',
  '## Part 2 ',
  '## Part 3 ',
  '## Part 4 ',
  '## Part 5 ',
  '## Part 6 ',
  '## Part 7 ',
  '## Part 8 ',
  '## Part 9 ',
  '## Part 10 ',
  '## Part 11 ',
  '## Part 12 ',
  '## Anti-slop law',
  '## Screenshot delta loop',
];

/** Deterministic acceptance linter for the compiled V4 prompt. */
export function lintPrompt(prompt: string, ctx: LintContext = {}): LintReport {
  const all = lines(prompt);
  const rules: LintRuleResult[] = [];

  // 1. No em dashes.
  const emLines = unique(all.filter((line) => EM_DASH_LINE.test(line)));
  const emCount = (prompt.match(EM_DASH) ?? []).length;
  rules.push({
    id: 'no-em-dash',
    name: 'No em dashes',
    blocking: true,
    pass: emCount === 0,
    matched: emLines,
    detail: emCount === 0 ? '0 em dashes found' : `${emCount} em dashes found`,
  });

  // 2. No negated-then-asserted phrasing.
  const negated = unique(all.filter((line) => NEGATION_PATTERNS.some((pattern) => pattern.test(line))));
  rules.push({
    id: 'no-negated-assertion',
    name: 'No negated-then-asserted phrasing',
    blocking: true,
    pass: negated.length === 0,
    matched: negated,
    detail: negated.length === 0 ? '0 negated assertions found' : `${negated.length} lines use "not ... but / not only" phrasing`,
  });

  // 3. No vague adjectives without a token attached.
  const vagueLines: string[] = [];
  const vagueHits: string[] = [];
  all.forEach((line) => {
    const matches = line.match(VAGUE_WORDS);
    if (!matches) return;
    if (TOKEN_EVIDENCE.test(line)) return;
    vagueLines.push(line);
    unique(matches.map((word) => word.toLowerCase())).forEach((word) => vagueHits.push(word));
  });
  rules.push({
    id: 'no-vague-adjective',
    name: 'No vague adjectives without a token',
    blocking: true,
    pass: vagueLines.length === 0,
    matched: vagueLines,
    detail: vagueLines.length === 0 ? '0 vague adjectives without a token' : `vague words without a token: ${unique(vagueHits).join(', ')}`,
  });

  // 4. Every section present.
  const titleOk = all.length > 0 && /^# \S/.test(all[0]);
  const missing = REQUIRED_SECTIONS.filter((heading) => !hasSection(prompt, heading));
  const sectionMatches = all.filter((line) => line.startsWith('# ') || line.startsWith('## Assumptions') || line.startsWith('## Anti-slop law') || line.startsWith('## Screenshot delta loop'));
  const presentCount = (titleOk ? 1 : 0) + (REQUIRED_SECTIONS.length - missing.length);
  const totalSections = REQUIRED_SECTIONS.length + 1;
  rules.push({
    id: 'sections-present',
    name: 'Every section present',
    blocking: true,
    pass: titleOk && missing.length === 0,
    matched: missing.length > 0 ? [...(titleOk ? [] : ['Missing title line: # ...']), ...missing.map((heading) => `Missing ${heading.trim()}`)] : [...sectionMatches],
    detail: missing.length === 0 && titleOk ? `${presentCount}/${totalSections} sections present` : `${presentCount}/${totalSections} sections present; missing ${missing.map((heading) => heading.replace('## ', '')).join(', ') || 'title'}`,
  });

  // 5. Every hex valid.
  const badHex: string[] = [];
  const goodHex: string[] = [];
  all.forEach((line) => {
    const matches = line.match(HEX_TOKEN);
    if (!matches) return;
    matches.forEach((token) => {
      if (VALID_HEX.test(token)) goodHex.push(token.toUpperCase());
      else badHex.push(`${token} in: ${line.trim()}`);
    });
  });
  const goodUnique = unique(goodHex);
  rules.push({
    id: 'hex-valid',
    name: 'Every hex valid',
    blocking: true,
    pass: badHex.length === 0 && goodHex.length >= 6,
    matched: badHex.length > 0 ? unique(badHex) : goodUnique.slice(0, 12),
    detail: badHex.length > 0 ? `${badHex.length} invalid hex values` : goodHex.length >= 6 ? `${goodHex.length} hex values (${goodUnique.length} unique), all valid` : `only ${goodHex.length} hex values found; 6 token colours needed`,
  });

  // 6. No placeholder left.
  const placeholders: string[] = [];
  all.forEach((line) => {
    const trimmed = line.trim();
    const bansPlaceholder = /^-\s+(?:No\b|Never:)/.test(trimmed);
    if (bansPlaceholder) return;
    const matches = line.match(PLACEHOLDER);
    if (matches) matches.forEach((match) => placeholders.push(`${match.trim()} in: ${trimmed.slice(0, 120)}`));
  });
  rules.push({
    id: 'no-placeholder',
    name: 'No placeholder left',
    blocking: true,
    pass: placeholders.length === 0,
    matched: unique(placeholders),
    detail: placeholders.length === 0 ? '0 placeholder markers found' : `${placeholders.length} placeholder markers found`,
  });

  // 7. One clear end goal.
  const doneLines = all.filter((line) => /^- Done:/.test(line.trim()));
  const doneText = doneLines[0]?.replace(/^- Done:\s*/, '').trim() ?? '';
  const doneWords = doneText.split(/\s+/).filter(Boolean);
  const goalOk = doneLines.length === 1 && doneWords.length >= 3 && !/^what done looks like/i.test(doneText);
  rules.push({
    id: 'one-end-goal',
    name: 'One clear end goal',
    blocking: true,
    pass: goalOk,
    matched: doneLines,
    detail: goalOk ? '1 end goal line with a concrete outcome' : doneLines.length !== 1 ? `${doneLines.length} end goal lines found; exactly 1 needed` : 'end goal line is empty or generic',
  });

  // 8. One screenshot checkpoint.
  const screenshotLines = all.filter((line) => /take real screenshots at 1440 x 900 and 375 x 812/i.test(line));
  const screenshotHeads = all.filter((line) => line.startsWith('## Screenshot delta loop'));
  const shotOk = screenshotLines.length === 1 && screenshotHeads.length === 1;
  rules.push({
    id: 'one-screenshot-checkpoint',
    name: 'One screenshot checkpoint',
    blocking: true,
    pass: shotOk,
    matched: [...screenshotHeads, ...screenshotLines],
    detail: shotOk ? '1 screenshot checkpoint at 1440 x 900 and 375 x 812' : `${screenshotLines.length} screenshot steps and ${screenshotHeads.length} checkpoint headings; exactly 1 of each needed`,
  });

  // 9. Picked reference card named.
  const refLine = all.find((line) => line.startsWith('Reference: '));
  const refShot = all.find((line) => line.startsWith('Reference screenshot: '));
  const cardOk = Boolean(refLine) && Boolean(refShot) && (!ctx.cardName || (refLine ?? '').includes(ctx.cardName));
  rules.push({
    id: 'card-named',
    name: 'Picked reference card named',
    blocking: true,
    pass: cardOk,
    matched: [refLine, refShot].filter((line): line is string => Boolean(line)),
    detail: cardOk ? `reference card ${ctx.cardName ?? 'named'} with local screenshot` : 'reference card name or screenshot line missing',
  });

  // 10. Stack named.
  const stackLine = all.find((line) => line.startsWith('Recipe box: '));
  const stackOk = Boolean(stackLine) && (!ctx.stackName || (stackLine ?? '').includes(ctx.stackName));
  rules.push({
    id: 'stack-named',
    name: 'Stack named',
    blocking: true,
    pass: stackOk,
    matched: stackLine ? [stackLine] : [],
    detail: stackOk ? `stack ${ctx.stackName ?? 'named'} with versions` : 'stack recipe line missing',
  });

  // 11. Layout rules named.
  const layoutLine = all.find((line) => /Layout must work at 1440px and 375px/i.test(line));
  const tokensLine = all.find((line) => line.startsWith('Colour tokens: '));
  const layoutOk = Boolean(layoutLine) && Boolean(tokensLine) && /ground\s+#[0-9a-fA-F]{3,8}/i.test(tokensLine ?? '') && /accent\s+#[0-9a-fA-F]{3,8}/i.test(tokensLine ?? '');
  rules.push({
    id: 'layout-rules-named',
    name: 'Layout rules named',
    blocking: true,
    pass: layoutOk,
    matched: [tokensLine, layoutLine].filter((line): line is string => Boolean(line)),
    detail: layoutOk ? 'token line and 1440/375 layout rule present' : 'token line or 1440/375 layout rule missing',
  });

  // 12. No emoji in UI copy (hard taste rule).
  const emojiLines = unique(all.filter((line) => EMOJI_HAS.test(line)));
  const emojiCount = (prompt.match(EMOJI_ALL) ?? []).length;
  rules.push({
    id: 'no-emoji',
    name: 'No emoji in UI copy',
    blocking: true,
    pass: emojiCount === 0,
    matched: emojiLines,
    detail: emojiCount === 0 ? '0 emoji found' : `${emojiCount} emoji found`,
  });

  // 13. No fake metrics (hard taste rule).
  const fakeMetricLines = unique(all.filter((line) => (line.match(FAKE_METRIC) ?? []).length > 0));
  const fakeMetricCount = (prompt.match(FAKE_METRIC) ?? []).length;
  rules.push({
    id: 'no-fake-metrics',
    name: 'No fake metrics',
    blocking: true,
    pass: fakeMetricCount === 0,
    matched: fakeMetricLines,
    detail: fakeMetricCount === 0 ? '0 fake metrics found' : `${fakeMetricCount} fake metric claims found`,
  });

  // Team hard rules: one named check per rule. Team rules always win over personal taste.
  const teamRules = ctx.team?.hardRules ?? [];
  teamRules.forEach((rule, index) => {
    const check = checkTeamHardRule(rule, prompt);
    rules.push({
      id: `team-rule-${index + 1}-${rule.id}`,
      name: teamRuleLabel(rule.author),
      blocking: true,
      pass: check.pass,
      matched: check.matched,
      detail: `${rule.text} ${check.detail}`,
    });
  });

  const failed = rules.filter((rule) => rule.blocking && !rule.pass).map((rule) => rule.id);
  return { rules, pass: failed.length === 0, failed, checks: rules.length };
}

function cleanLine(text: string): string {
  return text
    .replace(EM_DASH, '-')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function rewriteNegations(text: string): string {
  return text
    .replace(/\bnot only\s+([^,.\n]+?)\s+but also\s+([^.\n]+)/gi, '$1 and $2')
    .replace(/\bnot only\s+([^,.\n]+?)\s+but\s+([^.\n]+)/gi, '$1 and $2')
    .replace(/\b(?:is|are|was|were|do|does|did|can|could|should|would)?\s*not\s+([^,.\n]+?),?\s+but\s+([^.\n]+)/gi, '$2')
    .replace(/\b(?:isn't|aren't|don't|doesn't|didn't|can't|won't)\s+([^,.\n]+?),?\s+but\s+([^.\n]+)/gi, '$2')
    .replace(/\bnot\s+([^,.\n]+?)\s+rather than\s+([^.\n]+)/gi, '$1, not $2')
    .replace(/\bnot\s+([^,.\n]+?),?\s+just\s+([^.\n]+)/gi, '$1 and $2');
}

function stripPlaceholders(text: string): string {
  return text
    .replace(/\b(?:TODO|TBD|FIXME|XXX)\b:?/gi, 'detail')
    .replace(/\blorem ipsum[^.]*\.?/gi, '')
    .replace(/\{\{[^}]*\}\}/g, 'detail')
    .replace(/\[insert[^\]]*\]/gi, 'detail')
    .replace(/\bcoming soon\b/gi, 'in this version')
    .replace(/\b(?:NEEDS OWNER|undefined|NaN)\b/g, 'detail')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function stripBadHex(text: string): string {
  return text.replace(HEX_TOKEN, (token) => (VALID_HEX.test(token) ? token : ''));
}

function tokenClause(tokens: NonNullable<LintContext['tokens']>): string {
  return ` Use tokens: ground ${tokens.ground}, surface ${tokens.surface}, ink ${tokens.ink}, accent ${tokens.accent}, radius ${tokens.radius}px.`;
}

export interface FixResult {
  session: Session;
  corrected: string[];
  changed: boolean;
}

/**
 * One-click fix for a failed rule. Applies the smallest change to the session fields,
 * then the caller recompiles and re-lints. `corrected` lists the lines the fix changed.
 */
export function fixSessionForRule(session: Session, ruleId: string, tokens: NonNullable<LintContext['tokens']>): FixResult {
  const next: Session = {
    ...session,
    brief: { ...session.brief },
    ownAdds: [...session.ownAdds],
    nonGoals: [...session.nonGoals],
  };
  const corrected: string[] = [];
  const touch = (key: 'problem' | 'users' | 'goal', fn: (value: string) => string) => {
    const before = next.brief[key];
    const after = fn(before);
    if (after !== before) {
      next.brief[key] = after;
      corrected.push(after);
    }
  };
  const touchList = (key: 'ownAdds' | 'nonGoals', fn: (value: string) => string) => {
    next[key] = next[key].map((value) => {
      const after = fn(value);
      if (after !== value) corrected.push(after);
      return after;
    });
  };

  if (ruleId === 'no-em-dash') {
    touch('problem', cleanLine);
    touch('users', cleanLine);
    touch('goal', cleanLine);
    touchList('ownAdds', cleanLine);
    touchList('nonGoals', cleanLine);
  } else if (ruleId === 'no-negated-assertion') {
    touch('problem', rewriteNegations);
    touch('users', rewriteNegations);
    touch('goal', rewriteNegations);
    touchList('ownAdds', rewriteNegations);
    touchList('nonGoals', rewriteNegations);
  } else if (ruleId === 'no-vague-adjective') {
    const addTokens = (value: string) => {
      const words = value.match(VAGUE_WORDS);
      if (!words || value.match(/#[0-9a-fA-F]{6}/)) return value;
      return `${value.replace(/[.\s]+$/, '')}.${tokenClause(tokens)}`;
    };
    touch('problem', addTokens);
    touch('users', addTokens);
    touch('goal', addTokens);
    touchList('ownAdds', addTokens);
    touchList('nonGoals', addTokens);
  } else if (ruleId === 'no-placeholder') {
    touch('problem', stripPlaceholders);
    touch('users', stripPlaceholders);
    touch('goal', stripPlaceholders);
    touchList('ownAdds', stripPlaceholders);
    touchList('nonGoals', stripPlaceholders);
  } else if (ruleId === 'no-emoji') {
    const stripEmoji = (value: string) => value.replace(/\p{Extended_Pictographic}\u{FE0F}?/gu, '').replace(/\s{2,}/g, ' ').trim();
    touch('problem', stripEmoji);
    touch('users', stripEmoji);
    touch('goal', stripEmoji);
    touchList('ownAdds', stripEmoji);
    touchList('nonGoals', stripEmoji);
  } else if (ruleId === 'no-fake-metrics') {
    const stripMetrics = (value: string) =>
      value
        .replace(FAKE_METRIC, '')
        .replace(/\s{2,}/g, ' ')
        .replace(/\s+([.,])/g, '$1')
        .trim();
    touch('problem', stripMetrics);
    touch('users', stripMetrics);
    touch('goal', stripMetrics);
    touchList('ownAdds', stripMetrics);
    touchList('nonGoals', stripMetrics);
  } else if (ruleId === 'hex-valid') {
    const fixHex = () => tokenClause(tokens).trim();
    ['problem', 'users', 'goal'].forEach((key) => {
      const field = key as 'problem' | 'users' | 'goal';
      if (HEX_TOKEN.test(next.brief[field])) {
        next.brief[field] = stripBadHex(next.brief[field]);
        if (!next.brief[field].trim()) next.brief[field] = fixHex();
        corrected.push(next.brief[field]);
      }
    });
    touchList('ownAdds', (value) => (HEX_TOKEN.test(value) ? stripBadHex(value) : value));
    touchList('nonGoals', (value) => (HEX_TOKEN.test(value) ? stripBadHex(value) : value));
  } else if (ruleId === 'one-end-goal') {
    if (!next.brief.goal.trim() || next.brief.goal.trim().split(/\s+/).length < 3) {
      next.brief.goal = 'The core task works and the acceptance checks pass.';
      corrected.push(next.brief.goal);
    }
  } else if (ruleId === 'sections-present' || ruleId === 'one-screenshot-checkpoint' || ruleId === 'stack-named' || ruleId === 'layout-rules-named' || ruleId === 'card-named') {
    // These sections come from the compiler template. Recompiling after any edit restores them.
    return { session, corrected: [], changed: false };
  }

  return { session: next, corrected: unique(corrected), changed: corrected.length > 0 };
}
