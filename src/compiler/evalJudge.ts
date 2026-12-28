// Gate 5 deterministic judge: no model. Scores the existing compiler gates plus six rule-based
// checks chosen because each one can be enforced from the input, graph and output text.
// Rules that cannot be enforced by a rule (for example a synonym paraphrase of a ban) are not faked.
import type { CompileInput, LintResult, VortexGraph } from './types.ts';
import { ARCHITECTURE_SECTIONS, PROMPT_HEADINGS } from './render.ts';
import { ECHO_LIMIT, bodyWithoutKnownAnswers, measureEcho } from './lint.ts';

export interface JudgeRule {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

export interface JudgeResult {
  gatesPassed: number;
  gatesTotal: number;
  failedGates: { id: string; detail: string }[];
  rules: JudgeRule[];
  rulesPassed: number;
  rulesTotal: number;
  score: number;
  pass: boolean;
}

const BAN_PREFIX = /^(?:no|never|not|without|avoid|zero|any|do not|don't)\s+/i;
const NEGATION = /\b(?:no|not|never|without|avoid|zero|refuse|do(?:es)? not|don't)\b/i;

/** Extract literal banned phrases from the anti-vision answer. */
export function extractBans(antiVision: string): string[] {
  const pieces = antiVision
    .replace(/\([^)]*\)/g, ' ')
    .split(/[;,.!?]|\band\b|\bor\b/gi)
    .map((p) => p.trim().replace(BAN_PREFIX, '').replace(/^[^a-z0-9#]+|[^a-z0-9%+#-]+$/gi, '').trim().toLowerCase())
    .filter((p) => p.length >= 3 && p.length <= 70 && !/^(?:filler|stuff|junk)$/.test(p));
  return [...new Set(pieces)];
}

function promptSectionBodies(prompt: string): Array<{ heading: string; body: string }> {
  const lines = prompt.split('\n');
  const out: Array<{ heading: string; lines: string[] }> = [];
  let cur: { heading: string; lines: string[] } | null = null;
  for (const line of lines) {
    if ((PROMPT_HEADINGS as readonly string[]).includes(line.trim())) {
      if (cur) out.push(cur);
      cur = { heading: line.trim(), lines: [] };
    } else if (cur) cur.lines.push(line);
  }
  if (cur) out.push(cur);
  return out.map((s) => ({ heading: s.heading, body: s.lines.join('\n') }));
}

function briefText(input: CompileInput): string {
  const pieces = [input.idea ?? '', ...Object.values(input.answers).filter((v): v is string => typeof v === 'string')];
  if (input.paletteInput && typeof input.paletteInput.value === 'string') pieces.push(input.paletteInput.value);
  return pieces.join(' \n ');
}

function hasNegationNear(text: string, index: number, length: number): boolean {
  // Look inside the same clause so a distant "no" in another item cannot excuse a positive mention.
  const beforeRaw = text.slice(Math.max(0, index - 120), index);
  const parts = beforeRaw.split(/[.;\n]/);
  const before = parts[parts.length - 1] ?? '';
  const afterRaw = text.slice(index + length, Math.min(text.length, index + length + 120));
  const after = afterRaw.split(/[.;\n]/)[0] ?? '';
  return NEGATION.test(before) || NEGATION.test(after);
}

export function judgeCompiled(input: CompileInput, compiled: { graph: VortexGraph; lint: LintResult }): JudgeResult {
  const { graph, lint } = compiled;
  const prompt = graph.outputs.promptMd;
  const design = graph.outputs.designMd;
  const inferenceJson = graph.outputs.inferenceJson;
  const a = graph.architecture;
  const d = graph.design;
  const rules: JudgeRule[] = [];
  const add = (id: string, label: string, pass: boolean, detail: string) => rules.push({ id, label, pass, detail });

  // 1. Prompt section completeness: all headings, canonical order, real body text, all architecture sections.
  const missingHeadings = PROMPT_HEADINGS.filter((h) => !prompt.includes(h));
  const positions = PROMPT_HEADINGS.map((h) => prompt.indexOf(h));
  const ordered = positions.every((p, i) => i === 0 || (p > positions[i - 1] && p >= 0));
  const bodies = promptSectionBodies(prompt);
  const thin = bodies.filter((s) => s.body.split(/\s+/).filter(Boolean).length < 12).map((s) => s.heading);
  const archMissing = ARCHITECTURE_SECTIONS.filter((s) => !graph.outputs.architectureMd.includes(s));
  const sectionsOk = missingHeadings.length === 0 && ordered && bodies.length === PROMPT_HEADINGS.length && thin.length === 0 && archMissing.length === 0;
  add('prompt-sections', 'All prompt headings are present, ordered, non-empty, and all 23 architecture sections exist', sectionsOk,
    `Headings ${bodies.length}/${PROMPT_HEADINGS.length}; ordered=${ordered}; thin sections=${thin.join(', ') || 'none'}; architecture missing=${archMissing.join(', ') || 'none'}.`);

  // 2. No echo of the user's answer.
  const echo = measureEcho(prompt, graph.answers);
  const echoOk = echo.ratio < ECHO_LIMIT && !echo.verbatimRun && !echo.repeatedShingle;
  add('no-echo', `Echo ratio stays under ${Math.round(ECHO_LIMIT * 100)} percent with no verbatim run or repeated padding`, echoOk,
    `Echo ratio ${(echo.ratio * 100).toFixed(1)} percent (${echo.matched}/${echo.total}); verbatim run=${echo.verbatimRun ? `"${echo.verbatimRun}"` : 'none'}; repeated shingle=${echo.repeatedShingle ? `x${echo.repeatedShingle.count}` : 'none'}.`);

  // 3. No invented specifics: numeric audience/business claims in the prompt body must come from the brief unless labelled as an assumption/target/test.
  const body = bodyWithoutKnownAnswers(prompt);
  const sourceText = briefText(input).toLowerCase();
  const metricRegexes = [
    /\b(\d[\d,]*(?:\.\d+)?)\s*(?:%|\s*percent)?\s*(users?|customers?|people|students?|members?|attendees?|subscribers?|downloads?|signups?|orders?|sales|conversions?|revenue|emails?|guests?|judges?|teams?|hosts?|volunteers?|artists?)\b/gi,
    /\b(users?|customers?|people|students?|members?|attendees?|subscribers?|downloads?|signups?|orders?|sales|conversions?|revenue|emails?|guests?|judges?|teams?|hosts?|volunteers?|artists?)\s*(?:of|=|:)?\s*(\d[\d,]*(?:\.\d+)?)\b/gi,
  ];
  const ungrounded: string[] = [];
  const sentences = body.split(/(?<=[.!?])\s+|\n+/);
  for (const sentence of sentences) {
    if (/\b(?:assum\w*|target|targets|budget|cap|load test|benchmark|expected|for example|example|fixture|tested? at|at least|at most)\b/i.test(sentence)) continue;
    for (const re of metricRegexes) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(sentence)) !== null) {
        const numToken = /^\d/.test(m[1]) ? m[1] : m[2];
        const num = numToken.replace(/,/g, '').toLowerCase();
        if (hasNegationNear(sentence, m.index, m[0].length)) continue;
        const grounded = sourceText.includes(num) || sourceText.includes(numToken.toLowerCase());
        if (!grounded) ungrounded.push(`"${m[0]}" in "${sentence.trim().slice(0, 90)}"`);
      }
    }
  }
  add('no-invented-specifics', 'Numeric audience or business claims in the prompt body are grounded in the brief or labelled as assumptions or test targets', ungrounded.length === 0,
    ungrounded.length ? `Ungrounded: ${ungrounded.slice(0, 3).join(' | ')}${ungrounded.length > 3 ? ` (+${ungrounded.length - 3} more)` : ''}.` : 'No ungrounded numeric audience/business claims. Literal rule covers numeric claims only; semantic invented facts are checked by provenance gates and human readback.');

  // 4. Bans respected: literal anti-vision phrases must not appear unnegated in v1 scope or screens.
  const anti = graph.answers.find((x) => x.id === 'antiVision')?.text ?? '';
  const bans = extractBans(anti);
  const positiveParts = [
    ...a.scope.v1,
    ...a.screens.map((s) => `${s.name} ${s.purpose} ${s.primaryAction} ${s.behavior}`),
  ].join(' \n ');
  const positiveLower = positiveParts.toLowerCase();
  const banHits: string[] = [];
  for (const ban of bans) {
    const escaped = ban.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    let m: RegExpExecArray | null;
    while ((m = re.exec(positiveParts)) !== null) {
      if (!hasNegationNear(positiveParts, m.index, m[0].length)) {
        const hit = positiveLower.includes(ban) ? ban : ban;
        banHits.push(`"${hit}" in positive scope/screen`);
        break;
      }
    }
  }
  add('bans-respected', 'Literal anti-vision bans do not appear unnegated in v1 scope or screens', banHits.length === 0,
    banHits.length ? `Found: ${[...new Set(banHits)].slice(0, 4).join('; ')}.` : `${bans.length} literal ban phrase(s) checked; none appear unnegated in v1 scope or screens. Synonym ban evasion is not enforceable by rule and is not faked here.`);

  // 5. Exact tokens when given: every supplied hex must appear in DESIGN.md, the prompt and the design tokens.
  const suppliedHexes = new Set<string>();
  const addHexes = (text: string) => {
    for (const m of text.matchAll(/#[0-9a-fA-F]{6}\b/g)) suppliedHexes.add(m[0].toUpperCase());
  };
  if (input.paletteInput && typeof input.paletteInput.value === 'string') addHexes(input.paletteInput.value);
  for (const value of Object.values(input.answers)) if (typeof value === 'string') addHexes(value);
  const tokenHexes = new Set(d.tokens.map((t) => t.hex.toUpperCase()));
  const missingTokens = [...suppliedHexes].filter((h) => !tokenHexes.has(h) || !design.toUpperCase().includes(h) || !prompt.toUpperCase().includes(h));
  add('exact-tokens', 'Every hex token supplied in the brief appears exactly in DESIGN.md, the prompt and the design token list', missingTokens.length === 0,
    suppliedHexes.size === 0 ? 'No exact hex tokens supplied; rule not applicable and marked pass with count 0.' : `${suppliedHexes.size} supplied token(s); missing or changed: ${missingTokens.join(', ') || 'none'}.`);

  // 6. Honest fallback labels: generic fallback, style default and non-software redirect state the truth.
  const generic = graph.classification.genericFallback;
  const genericPhrase = /no domain specificity claimed/i.test(prompt) && /no domain specificity claimed/i.test(inferenceJson);
  const styleLabelled = Boolean(d.packId && d.fallbackLabel) && /Style pack:/i.test(design) && (d.packId !== 'default-clean' || /labelled default/i.test(design) || /labelled default/i.test(d.fallbackLabel));
  const redirect = graph.classification.shape === 'non-software';
  const redirectOk = !redirect || (/redirect block/i.test(prompt) && /not a software idea/i.test(prompt) && /not pretend to build an app/i.test(prompt));
  const fallbackOk = (!generic || genericPhrase) && styleLabelled && redirectOk;
  add('honest-fallback', 'Generic fallback, default style and non-software redirect carry honest labels', fallbackOk,
    `Generic fallback=${generic} phrase=${genericPhrase}; style label=${d.packId}/${d.fallbackLabel ? 'present' : 'missing'}; labelled default=${/labelled default/i.test(design)}; redirect=${redirect} redirect block=${redirectOk}.`);

  const failedGates = lint.checks.filter((c) => !c.pass).map((c) => ({ id: c.id, detail: c.detail }));
  const gatesTotal = lint.checks.length;
  const gatesPassed = lint.passed;
  const rulesPassed = rules.filter((r) => r.pass).length;
  const rulesTotal = rules.length;
  const score = Math.round(((gatesPassed / Math.max(1, gatesTotal)) * 70 + (rulesPassed / Math.max(1, rulesTotal)) * 30) * 10) / 10;
  return {
    gatesPassed,
    gatesTotal,
    failedGates,
    rules,
    rulesPassed,
    rulesTotal,
    score,
    pass: gatesPassed === gatesTotal && rulesPassed === rulesTotal,
  };
}
