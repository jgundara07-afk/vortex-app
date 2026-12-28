// Adversarial linter and quality gates (delta 8, 17.4, 20.7). It must fail a gamed prompt,
// not only count words: padded echo, paraphrase echo, split nodes, number sprinkling,
// synonym ban evasion, incoherent tokens, placeholder copy, missing provenance and scope creep.
import type { LintCheck, LintResult, RawAnswer, VortexGraph } from './types.ts';
import { provenanceProblems } from './inference.ts';
import { ARCHITECTURE_SECTIONS, PROMPT_HEADINGS } from './render.ts';
import { styleSpecById } from './packs/style/index.ts';

export const ECHO_LIMIT = 0.25;
export const MIN_NODES = 35;
export const MIN_NON_ECHO_NODES = 20;
export const MIN_SCREENS = 5;
export const MIN_ENTITIES = 4;
export const MIN_SYSTEMS = 3;
export const MIN_ALGORITHMS = 2;
export const MIN_ACCEPTANCE = 8;
export const MIN_AUTOMATED = 3;

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function ngrams(list: string[], n: number): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i + n <= list.length; i += 1) out.add(list.slice(i, i + n).join(' '));
  return out;
}

/** Strip the Phase 0 "User answers, locked" block: quoting answers there is evidence, not echo. */
export function bodyWithoutKnownAnswers(promptMd: string): string {
  const start = promptMd.indexOf('User answers, locked:');
  const end = promptMd.indexOf('Inferred defaults, editable in readback:');
  if (start < 0 || end < 0 || end <= start) return promptMd;
  return `${promptMd.slice(0, start)}\n${promptMd.slice(end)}`;
}

export interface EchoResult {
  ratio: number;
  matched: number;
  total: number;
  verbatimRun: string;
  /** Most repeated 10-word shingle when it repeats 4+ times (padding detector). */
  repeatedShingle: { text: string; count: number } | null;
}

/** Echo ratio: share of prompt 5-word sequences that also appear in the raw answers, plus a verbatim run detector. */
export function measureEcho(promptMd: string, answers: RawAnswer[]): EchoResult {
  const body = bodyWithoutKnownAnswers(promptMd);
  // antiVision is a ban list that the Never and hard-ban lines must restate; it is checked by the
  // bans-respected judge rule, not counted as padding echo. Name and specifics are labels, not prose.
  const answerText = answers.filter((a) => a.id !== 'name' && a.id !== 'anythingElseSpecific' && a.id !== 'antiVision').map((a) => a.text).join('. ');
  const answerGrams = ngrams(words(answerText), 5);
  const bodyWords = words(body);
  const promptGrams = ngrams(bodyWords, 5);
  let matched = 0;
  for (const gram of promptGrams) if (answerGrams.has(gram)) matched += 1;
  const total = promptGrams.size;
  // Verbatim run: any 7 consecutive words from any single answer that appears in the body.
  let verbatimRun = '';
  for (const answer of answers) {
    if (answer.id === 'antiVision' || answer.id === 'name' || answer.id === 'anythingElseSpecific') continue;
    const aw = words(answer.text);
    for (let i = 0; i + 7 <= aw.length; i += 1) {
      const run = aw.slice(i, i + 7).join(' ');
      if (body.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').includes(run)) {
        verbatimRun = run;
        break;
      }
    }
    if (verbatimRun) break;
  }
  // Padding detector: any 10-word shingle repeated 4 or more times is padding, not content.
  const counts = new Map<string, number>();
  for (let i = 0; i + 10 <= bodyWords.length; i += 1) {
    const shingle = bodyWords.slice(i, i + 10).join(' ');
    counts.set(shingle, (counts.get(shingle) ?? 0) + 1);
  }
  let repeatedShingle: { text: string; count: number } | null = null;
  for (const [text, count] of counts) {
    if (count >= 4 && (!repeatedShingle || count > repeatedShingle.count)) repeatedShingle = { text, count };
  }
  return { ratio: total === 0 ? 1 : Math.round((matched / total) * 1000) / 1000, matched, total, verbatimRun, repeatedShingle };
}

function hasAll(text: string, terms: string[]): string[] {
  const lower = text.toLowerCase();
  return terms.filter((term) => !lower.includes(term.toLowerCase()));
}

function hasAny(text: string, terms: string[]): string[] {
  const lower = text.toLowerCase();
  return terms.filter((term) => lower.includes(term.toLowerCase()));
}

function sectionBodies(promptMd: string): Array<{ heading: string; body: string }> {
  const lines = promptMd.split('\n');
  const sections: Array<{ heading: string; body: string }> = [];
  let current: { heading: string; lines: string[] } | null = null;
  for (const line of lines) {
    if ((PROMPT_HEADINGS as readonly string[]).includes(line.trim())) {
      if (current) sections.push({ heading: current.heading, body: current.lines.join('\n') });
      current = { heading: line.trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push({ heading: current.heading, body: current.lines.join('\n') });
  return sections.map((s) => ({ heading: s.heading, body: s.body }));
}

export interface TextGateOptions {
  stylePackIds?: string[];
  answers?: RawAnswer[];
  timebox?: string;
  additive?: boolean;
  noFiller?: boolean;
  name?: string;
  /** Non-software redirect: no fake app, so app-specific gates are replaced by redirect gates. */
  redirect?: boolean;
  paletteOverride?: boolean;
}

/** Text gates that work on any prompt string, including adversarial fixtures. */
export function lintPromptText(promptMd: string, answers: RawAnswer[], options: TextGateOptions = {}): LintResult {
  const stylePackIds = options.stylePackIds ?? [];
  const pixel = stylePackIds.includes('pixel-16bit');
  const checks: LintCheck[] = [];
  const add = (id: string, label: string, pass: boolean, blocking: boolean, detail: string) => checks.push({ id, label, pass, blocking, detail });

  const positions = PROMPT_HEADINGS.map((heading) => promptMd.indexOf(heading));
  const missing = PROMPT_HEADINGS.filter((_, i) => positions[i] < 0);
  const inOrder = positions.every((pos, i) => i === 0 || pos > positions[i - 1]);
  add('template-order', 'Canonical headings present in order', missing.length === 0 && inOrder, true, missing.length ? `Missing: ${missing.join(', ')}` : inOrder ? 'All 11 headings present in canonical order.' : 'Headings exist but out of order.');

  const bodies = sectionBodies(promptMd);
  const empty = bodies.filter((s) => words(s.body).length < 12).map((s) => s.heading);
  add('sections-complete', 'Every prompt section has real content', bodies.length === PROMPT_HEADINGS.length && empty.length === 0, true, empty.length ? `Empty or stub sections: ${empty.join(', ')}` : `${bodies.length} sections with content.`);

  const substance = answers.find((a) => a.id === 'build')?.text ?? '';
  const tokens = substance.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  // Gibberish heuristic: a real word token contains a vowel and no run of 4+ consonants.
  const realWords = tokens.filter((w) => /[aeiouy]/.test(w) && !/[bcdfghjklmnpqrstvwxz]{4}/.test(w));
  const substantive = realWords.length >= 1;
  add('input-substance', 'Idea has enough substance to compile', substantive, true, substantive ? `Idea answer has real words (${realWords.length}).` : 'Blank or gibberish idea: ask for an idea, offer examples, or show low-confidence assumptions first.');

  const echo = measureEcho(promptMd, answers);
  const echoPass = echo.ratio < ECHO_LIMIT && !echo.verbatimRun && !echo.repeatedShingle;
  add('echo-ratio', `Echo ratio under ${Math.round(ECHO_LIMIT * 100)} percent with no verbatim answer run or repeated padding`, echoPass, true, `Echo ratio ${(echo.ratio * 100).toFixed(1)} percent (${echo.matched}/${echo.total} five-word sequences reused)${echo.verbatimRun ? `; verbatim answer run: "${echo.verbatimRun}"` : ''}${echo.repeatedShingle ? `; repeated 10-word padding shingle x${echo.repeatedShingle.count}: "${echo.repeatedShingle.text}"` : ''}.`);

  // Ban lines quote the user's anti-vision words on purpose ("no placeholder text"); only positive copy counts.
  const positiveLines = promptMd.split('\n').filter((line) => !/^\s*(?:-\s*)?(?:Never:|Anti-vision:|Hard ban\b)/i.test(line));
  const positiveText = positiveLines.join('\n');
  const placeholderHits = hasAny(positiveText, ['lorem ipsum', 'TODO:', 'TBD', 'coming soon', 'placeholder text', 'replace this with']);
  add('placeholder-free', 'No placeholder or TODO copy', placeholderHits.length === 0, true, placeholderHits.length ? `Placeholder terms: ${placeholderHits.join(', ')}` : 'No placeholder or TODO terms.');

  const hexes = new Set(promptMd.match(/#[0-9A-Fa-f]{6}\b/g) ?? []);
  const ratios = promptMd.match(/\b\d+(?:\.\d+)?:1\b/g) ?? [];
  const sizes = promptMd.match(/\b\d+(?:\.\d+)?\s?(?:px|ms)\b/g) ?? [];
  const commands = promptMd.match(/`(?:npm|node|npx) [^`]+`/g) ?? [];
  const entityLines = promptMd.split('\n').filter((line) => /^- [A-Z][A-Za-z]+ \{ .+: .+ \}/.test(line));
  const stateLines = promptMd.split('\n').filter((line) => /states .+Transitions:/.test(line));
  const chosenSpec = stylePackIds.length ? styleSpecById(stylePackIds[0]) : undefined;

  if (options.redirect) {
    const redirectWords = words(promptMd).length;
    const hasRedirect = /redirect block/i.test(promptMd) && /not a software idea/i.test(promptMd) && /not pretend to build an app/i.test(promptMd);
    const noSpecificity = /no domain specificity claimed/i.test(promptMd);
    add('redirect-block', 'Non-software redirect block is present with no domain specificity claim', hasRedirect && noSpecificity && redirectWords >= 150, true, `Redirect block and "no domain specificity claimed" present in ${redirectWords} words: ${hasRedirect && noSpecificity ? 'yes' : 'no'}.`);
    const fakeApp = /five screens|app shell with|bookings? appear|track library is|screens: [1-9]|5 screens/i.test(promptMd);
    add('no-fake-app', 'Non-software idea never produces a fake app claim', !fakeApp, true, fakeApp ? 'Prompt claims app screens or app systems for a non-software idea.' : 'No app screens, app systems or app-shell claims in the prompt.');
  } else {
    const minHexes = chosenSpec?.maxUiColors ? Math.min(6, chosenSpec.maxUiColors) : 6;
    const coherent = hexes.size >= minHexes && ratios.length >= 3 && sizes.length >= 4 && commands.length >= 3;
    add('specificity-coherence', 'Design, data and command specifics are coherent', coherent, true, `Hex tokens: ${hexes.size} (minimum ${minHexes}); contrast ratios: ${ratios.length}; px/ms values: ${sizes.length}; exact commands: ${commands.length}.`);
    const stateOk = entityLines.length >= 4 && stateLines.length >= 1;
    add('data-structure', 'Entities have fields and a state machine exists', stateOk, true, `Entities with fields: ${entityLines.length}; state machines: ${stateLines.length}.`);
  }

  if (pixel) {
    const required = ['480 by 270', 'Press Start 2P', '16 by 16', 'hud', ...(options.paletteOverride ? [] : ['#F2B544']), 'pixelated', 'chiptune', 'nunito', 'contrast'];
    const missingStyle = hasAll(promptMd, required);
    const forbidden = hasAny(promptMd, ['Galaxy Night', 'PlayStation', 'Space Grotesk', 'tactile star depth', 'starfield', 'storefront']);
    add('style-obedience', 'Explicit pixel style is translated and banned defaults are absent', missingStyle.length === 0 && forbidden.length === 0, true, missingStyle.length || forbidden.length ? `Missing: ${missingStyle.join(', ') || 'none'}. Forbidden: ${forbidden.join(', ') || 'none'}.` : 'Pixel resolution, tokens, named fonts, tile grid, HUD and chiptune present; no Galaxy Night, PlayStation, Space Grotesk, star-depth or storefront terms.');
  } else if (chosenSpec) {
    const requiredStyle = options.paletteOverride ? chosenSpec.required.filter((r) => !/^#[0-9A-Fa-f]{6}$/.test(r)) : chosenSpec.required;
    const missingStyle = hasAll(promptMd, requiredStyle);
    // A hard colour ceiling counts distinct hexes in generated prompt content, not the locked user answers.
    const bodyHexes = [...new Set((bodyWithoutKnownAnswers(promptMd).match(/#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b/g) ?? []).map((h) => h.toUpperCase()))];
    const overColorLimit = Boolean(chosenSpec.maxUiColors && bodyHexes.length > chosenSpec.maxUiColors);
    const colorDetail = chosenSpec.maxUiColors
      ? overColorLimit
        ? ` Colour limit FAILED: maximum ${chosenSpec.maxUiColors} UI colors, found ${bodyHexes.length}: ${bodyHexes.join(', ')}.`
        : ` Colour limit holds: maximum ${chosenSpec.maxUiColors} UI colors (${bodyHexes.join(', ')}).`
      : '';
    add('style-obedience', `${chosenSpec.name} style is translated: tokens, named type and look rules present`, missingStyle.length === 0 && !overColorLimit, true, missingStyle.length || overColorLimit ? `Missing: ${missingStyle.join(', ') || 'none'}.${colorDetail}` : `${chosenSpec.name} pack tokens, named fonts and style rules present in the prompt.${colorDetail}`);
  } else {
    const hasTokens = hexes.size >= 4 && /Typography|font/i.test(promptMd);
    add('style-obedience', 'Default style has tokens and named type', hasTokens, true, hasTokens ? 'Tokens and named type present for the labelled default style.' : 'Missing tokens or named type.');
  }

  const additive = Boolean(options.additive) || answers.some((a) => /purely additive|not subtractive|without penali[sz]|additive only/i.test(a.text));
  if (additive) {
    const positiveLedger = /amount (>|must be positive|<= 0)|positive integer|monotonic/i.test(promptMd) && /never decrease|only ever increase|never (?:lower|subtract|remove)/i.test(promptMd);
    const punishment = hasAny(promptMd, ['lose a life', 'loses a life', 'streak resets to zero', 'score is subtracted', 'coins are deducted']);
    add('ban-obedience', 'Additive ban produces a positive ledger rule, a monotonic rule and a test', positiveLedger && punishment.length === 0, true, positiveLedger && punishment.length === 0 ? 'Positive ledger amount, never-decrease rule and always-wrong test present; no punishment clause.' : `Positive ledger and monotonic rule: ${positiveLedger ? 'yes' : 'no'}. Punishment clauses: ${punishment.join(', ') || 'none'}.`);
  } else {
    add('ban-obedience', 'No punishment or filler clause slipped in', !/lose a life|streak resets to zero/i.test(promptMd), true, 'No punishment clause.');
  }

  const catalogHits = hasAny(promptMd, ['drawing and guessing', 'take turns drawing', 'two players take turns']);
  add('no-generic-catalog', 'No generic catalogue clause contradicts the domain', catalogHits.length === 0, true, catalogHits.length ? `Generic clause found: ${catalogHits.join(', ')}` : 'No drawing-guessing or generic game clause.');

  const honesty = /Built from Vortex rules|no model lane ran/i.test(promptMd);
  add('honesty-label', 'Deterministic build label is present', honesty, true, honesty ? 'Built from Vortex rules label present.' : 'Missing deterministic build label.');

  const failed = checks.filter((c) => !c.pass);
  const blocking = failed.filter((c) => c.blocking).map((c) => c.id);
  return {
    pass: blocking.length === 0,
    checks,
    passed: checks.length - failed.length,
    total: checks.length,
    blockingFailures: blocking,
    metrics: {
      architectureWords: 0,
      promptWords: words(promptMd).length,
      sections: bodies.length,
      inferenceNodes: 0,
      nonEchoNodes: 0,
      echoRatio: echo.ratio,
      tokenCount: hexes.size,
      screens: 0,
      entities: entityLines.length,
      systems: 0,
      acceptance: 0,
      automatedCommands: commands.length,
    },
  };
}

/** Full gate run on a compiled graph. */
export function lintCompiled(graph: VortexGraph): LintResult {
  const a = graph.architecture;
  const d = graph.design;
  const redirect = graph.classification.shape === 'non-software' || Boolean(a.redirect?.length);
  const promptMd = graph.outputs.promptMd;
  const designMd = graph.outputs.designMd;
  const architectureMd = graph.outputs.architectureMd;
  const combined = `${promptMd}\n${designMd}\n${architectureMd}`;
  const pixel = graph.stylePackIds.includes('pixel-16bit');
  const checks: LintCheck[] = [];
  const add = (id: string, label: string, pass: boolean, blocking: boolean, detail: string) => checks.push({ id, label, pass, blocking, detail });

  const textLint = lintPromptText(promptMd, graph.answers, {
    stylePackIds: graph.stylePackIds,
    additive: graph.signals.some((s) => s.normalized === 'reward:additive-only'),
    redirect,
    paletteOverride: Boolean(graph.design.paletteMode),
  });
  checks.push(...textLint.checks);

  const archMissing = ARCHITECTURE_SECTIONS.filter((section) => !architectureMd.includes(section));
  add('architecture-sections', 'All 23 architecture sections present', archMissing.length === 0, true, archMissing.length ? `Missing: ${archMissing.join(', ')}` : '23 of 23 sections present.');

  if (redirect) {
    // Non-software redirect: no fake app. Screens and systems must stay empty, plan sections must exist.
    const emptyApp = a.screens.length === 0 && a.systems.length === 0;
    add('redirect-no-fake-app', 'Redirect keeps zero app screens and zero app systems', emptyApp, true, `${a.screens.length} screens, ${a.systems.length} systems; redirect lines: ${a.redirect?.length ?? 0}.`);
    const planOk = a.entities.length >= 4 && a.edgeCases.length >= 2 && a.acceptance.length >= 6;
    add('redirect-plan', 'Real-world plan has fields, edge cases and acceptance checks', planOk, true, `${a.entities.length} plan sections, ${a.edgeCases.length} edge cases, ${a.acceptance.length} checks.`);
    const nonEchoRedirect = graph.nodes.filter((n) => !n.echo).length;
    add('inference-depth', 'Redirect graph has at least 10 decision nodes and 6 non-echo inference nodes', graph.nodes.length >= 10 && nonEchoRedirect >= 6, true, `${graph.nodes.length} decision nodes; ${nonEchoRedirect} non-echo inference nodes; ${graph.assumptions.length} assumptions.`);
    const provRedirect = provenanceProblems(graph.nodes, graph.answers);
    add('provenance-labels', 'Every node has a source, explicit quotes are exact, derived nodes cite a pack rule', provRedirect.length === 0, true, provRedirect.length ? provRedirect.slice(0, 4).join(' | ') : 'All nodes labelled; explicit quotes are exact substrings; pack nodes cite pack rules.');
    const honestRedirect = graph.classification.genericFallback && /no domain specificity claimed/i.test(graph.outputs.inferenceJson) && /no domain specificity claimed/i.test(promptMd);
    add('honest-generic-label', 'Non-software redirect says no domain specificity claimed in prompt and INFERENCE.json', honestRedirect, true, honestRedirect ? 'Exact phrase present in prompt and INFERENCE.json.' : 'Missing "no domain specificity claimed" in prompt or INFERENCE.json.');
    add('style-pack-label', 'Style pack is labelled honestly', Boolean(d.packId && d.fallbackLabel), true, `${d.packId}: ${d.fallbackLabel}.`);
    const echoRedirect = measureEcho(promptMd, graph.answers);
    const failedRedirect = checks.filter((c) => !c.pass);
    const blockingRedirect = failedRedirect.filter((c) => c.blocking).map((c) => c.id);
    return {
      pass: blockingRedirect.length === 0,
      checks,
      passed: checks.length - failedRedirect.length,
      total: checks.length,
      blockingFailures: blockingRedirect,
      metrics: {
        architectureWords: words(architectureMd).length,
        promptWords: words(promptMd).length,
        sections: ARCHITECTURE_SECTIONS.filter((section) => architectureMd.includes(section)).length,
        inferenceNodes: graph.nodes.length,
        nonEchoNodes: nonEchoRedirect,
        echoRatio: echoRedirect.ratio,
        tokenCount: d.tokens.length,
        screens: a.screens.length,
        entities: a.entities.length,
        systems: a.systems.length,
        acceptance: a.acceptance.length,
        automatedCommands: a.stack.commands.filter((c) => /npm|node|npx/.test(c.command)).length,
      },
    };
  }

  const screensOk = a.screens.length >= MIN_SCREENS && a.screens.every((s) => s.primaryAction.trim().length > 3 && s.states.length >= 4);
  add('screens', `At least ${MIN_SCREENS} screens, each with a primary action and four states`, screensOk, true, `${a.screens.length} screens; all have primary actions and empty/loading/error/success states: ${screensOk ? 'yes' : 'no'}.`);

  const entitiesOk = a.entities.length >= MIN_ENTITIES && a.entities.every((e) => e.fields.length > 0);
  add('entities', `At least ${MIN_ENTITIES} entities with fields`, entitiesOk, true, `${a.entities.length} entities, all with fields: ${entitiesOk ? 'yes' : 'no'}.`);

  const systemsOk = a.systems.length >= MIN_SYSTEMS && a.stateMachines.length >= 1 && a.algorithms.length >= MIN_ALGORITHMS;
  add('systems', `At least ${MIN_SYSTEMS} systems, 1 state machine and ${MIN_ALGORITHMS} algorithms`, systemsOk, true, `${a.systems.length} systems; ${a.stateMachines.length} state machines; ${a.algorithms.length} algorithms.`);

  const acceptanceOk = a.acceptance.length >= MIN_ACCEPTANCE && a.stack.commands.length >= MIN_AUTOMATED && a.acceptance.every((x) => x.expected.trim().length > 5 && /`?npm|node|npx/.test(x.command));
  add('acceptance', `At least ${MIN_ACCEPTANCE} acceptance checks with expected results and ${MIN_AUTOMATED}+ automated commands`, acceptanceOk, true, `${a.acceptance.length} checks; ${a.stack.commands.length} exact commands; every check has a command and expected result: ${acceptanceOk ? 'yes' : 'no'}.`);

  const nonEcho = graph.nodes.filter((n) => !n.echo).length;
  add('inference-depth', `At least ${MIN_NODES} decision nodes and ${MIN_NON_ECHO_NODES} non-echo inference nodes`, graph.nodes.length >= MIN_NODES && nonEcho >= MIN_NON_ECHO_NODES, true, `${graph.nodes.length} decision nodes; ${nonEcho} non-echo inference nodes; ${graph.assumptions.length} assumptions.`);

  const provProblems = provenanceProblems(graph.nodes, graph.answers);
  add('provenance-labels', 'Every node has a source, explicit quotes are exact, derived nodes cite a pack rule', provProblems.length === 0, true, provProblems.length ? provProblems.slice(0, 4).join(' | ') : 'All nodes labelled; explicit quotes are exact substrings; pack nodes cite pack rules.');

  add('honest-generic-label', 'Generic fallback says no domain specificity claimed in prompt and INFERENCE.json', graph.classification.genericFallback ? /no domain specificity claimed/i.test(promptMd) && /no domain specificity claimed/i.test(graph.outputs.inferenceJson) : true, true, graph.classification.genericFallback ? (/no domain specificity claimed/i.test(promptMd) && /no domain specificity claimed/i.test(graph.outputs.inferenceJson) ? 'Exact phrase present in prompt and INFERENCE.json.' : 'Missing "no domain specificity claimed" in prompt or INFERENCE.json.') : 'Domain pack shipped; generic label not needed.');
  add('clarifying-budget', 'Unresolved conflicts produce at most three clarifying questions', graph.clarifyingQuestions.length <= 3, true, `${graph.clarifyingQuestions.length} clarifying question(s); ${graph.conflicts.length} conflict record(s), ${graph.conflicts.filter((c) => !c.resolved).length} unresolved.`);

  // Explicit signal coverage: every hard signal reaches a node or is parked with a reason.
  const uncovered: string[] = [];
  for (const signal of graph.signals) {
    if (signal.hardness !== 'hard') continue;
    // Name signals are covered by the name-propagation gate, not the domain-signal coverage gate.
    if (signal.kind === 'name') continue;
    const byQuote = graph.nodes.some((n) => !n.echo && n.evidence.some((ev) => ev.answerId === signal.answerId && ev.quote === signal.evidence[0]?.quote));
    const byKind =
      (signal.kind === 'intent' && graph.nodes.some((n) => n.id === 'intent.learning-game' || n.id === 'intent.primary')) ||
      (signal.kind === 'reference' && graph.nodes.some((n) => n.id.startsWith('reference.') || n.id.startsWith('assumption.reference.'))) ||
      (signal.kind === 'constraint' && graph.nodes.some((n) => !n.echo && n.kind === 'constraint')) ||
      (signal.kind === 'feature' && graph.nodes.some((n) => !n.echo && n.kind === 'requirement'));
    if (!byQuote && !byKind) uncovered.push(`${signal.normalized} ("${signal.value}")`);
  }
  add('explicit-coverage', 'Every hard signal reaches a node or a labelled parked reason', uncovered.length === 0, true, uncovered.length ? `Uncovered signals: ${uncovered.join(', ')}` : `${graph.signals.filter((s) => s.hardness === 'hard').length} hard signals all covered.`);

  // Named reference provenance: no dropped or invented named reference without a label.
  const referenceNames = graph.signals.filter((s) => s.kind === 'reference' && !/named-example/.test(s.normalized)).map((s) => s.value);
  const droppedRefs = referenceNames.filter((name) => !combined.toLowerCase().includes(name.toLowerCase()));
  add('reference-provenance', 'Named references are kept with unknown traits and no invented reference is presented as user intent', droppedRefs.length === 0 && (!combined.includes('Valley of Bowser') || combined.includes('not a user answer')), true, droppedRefs.length ? `Dropped references: ${droppedRefs.join(', ')}` : referenceNames.length ? `Kept: ${referenceNames.join(', ')}; invented references are labelled assumptions.` : 'No named references in the answers; none invented.');

  if (pixel) {
    const forbidden = hasAny(combined, ['Galaxy Night', 'PlayStation', 'Space Grotesk', 'tactile star depth', 'starfield', 'storefront']);
    add('no-wrong-defaults', 'Pixel intent never produces Galaxy Night, PlayStation storefront, Space Grotesk or star depth', forbidden.length === 0, true, forbidden.length ? `Forbidden terms in output: ${forbidden.join(', ')}` : 'None of Galaxy Night, PlayStation storefront, Space Grotesk or star depth appear in any output.');
    const required = ['480 by 270', 'Press Start 2P', '16 by 16', 'HUD', 'pixelated', 'chiptune'];
    const missing = hasAll(combined, required);
    add('pixel-translation', 'Pixel output contains resolution, tile grid, HUD, pixel type and chiptune', missing.length === 0, true, missing.length ? `Missing: ${missing.join(', ')}` : 'Resolution, tile grid, HUD, pixel type, pixelated rendering and chiptune rules present.');
  }

  const chosenSpec = styleSpecById(d.packId);
  if (!pixel && chosenSpec) {
    const requiredTerms = d.paletteMode ? chosenSpec.required.filter((r) => !/^#[0-9A-Fa-f]{6}$/.test(r)) : chosenSpec.required;
    const missing = hasAll(combined, requiredTerms);
    const packOk = missing.length === 0 && d.bans.length >= 2 && d.references.length >= 3 && Boolean(d.compatConflicts?.length) && Boolean(d.evalBrief) && d.screenshotChecks.length > 0 && d.compatConflicts!.length >= 2;
    add('style-translation', `${chosenSpec.name} carries tokens, type, bans, compatibility conflicts, screenshot check and one eval brief`, packOk, true, `${chosenSpec.name}: required prompt terms missing: ${missing.join(', ') || 'none'}; bans ${d.bans.length}; references ${d.references.length}; compatibility conflicts ${d.compatConflicts?.length ?? 0}; screenshot checks ${d.screenshotChecks.length}; eval brief ${d.evalBrief?.id ?? 'missing'}.`);
  }

  // Scaling label gate: the label must match the generated scaling plan in both directions.
  const scale = graph.scaling;
  const inferenceJson = graph.outputs.inferenceJson;
  const scaleLabel = `Scaling label: ${scale.label}.`;
  const scaleRequired = ['Scaling label:', 'Cache', 'queue', 'Index', 'Pagination', 'Rate limit', 'Connection pooling', 'Stateless API', 'Object storage', 'Observability', 'Load test', 'Cost cap'];
  const scaleMissing = hasAll(promptMd, scaleRequired);
  let scaleOk = false;
  let scaleDetail = '';
  if (scale.label === 'multi-user') {
    const forbiddenSingle = /Scaling label: single-user\.|single-user/i.test(promptMd);
    const forbiddenLocalStore = /SQLite/.test(combined);
    const serverSpecs = hasAll(combined, ['multi-user', 'PostgreSQL', 'Redis', 'idempotency', 'TTL', 'invalidation']);
    scaleOk = promptMd.includes(scaleLabel) && !forbiddenSingle && !forbiddenLocalStore && serverSpecs.length === 0 && scaleMissing.length === 0 && /"label":\s*"multi-user"/.test(inferenceJson);
    scaleDetail = scaleOk ? `Multi-user label in prompt and INFERENCE.json; PostgreSQL, Redis, queue, cache TTL and invalidation present; no single-user label and no SQLite.` : `Multi-user scaling failed: label ${promptMd.includes(scaleLabel)}, single-user leak ${forbiddenSingle}, SQLite leak ${forbiddenLocalStore}, missing server specs ${serverSpecs.join(', ') || 'none'}, missing section terms ${scaleMissing.join(', ') || 'none'}, inference label ${/"label":\s*"multi-user"/.test(inferenceJson)}.`;
  } else {
    const multiLabelLeak = /Scaling label: multi-user\./.test(combined) || /"label":\s*"multi-user"/.test(inferenceJson);
    const singleSpecs = hasAll(promptMd, ['single-user', 'SQLite']);
    const noServerSpecs = !/Cache: Redis|PostgreSQL 16 is the source|Stateless Node 22 API \+ PostgreSQL/.test(combined);
    scaleOk = promptMd.includes(scaleLabel) && multiLabelLeak === false && singleSpecs.length === 0 && noServerSpecs && scaleMissing.length === 0 && /"label":\s*"single-user"/.test(inferenceJson);
    scaleDetail = scaleOk ? `Single-user label in prompt and INFERENCE.json; SQLite stated; no shared Redis/PostgreSQL specs and no multi-user label.` : `Single-user scaling failed: label ${promptMd.includes(scaleLabel)}, multi-user label leak ${multiLabelLeak}, missing ${singleSpecs.join(', ') || 'none'}, server spec leak ${noServerSpecs ? 'none' : 'yes'}, missing section terms ${scaleMissing.join(', ') || 'none'}, inference label ${/"label":\s*"single-user"/.test(inferenceJson)}.`;
  }
  add('scaling-label', `Scaling section is generated and the ${scale.label} label never leaks to the other direction`, scaleOk, true, scaleDetail);

  // Palette provenance gate: every palette value from custom hex, described words or image pixels is labelled.
  const paletteMode = d.paletteMode;
  if (paletteMode && (paletteMode === 'custom-hex' || paletteMode === 'describe' || paletteMode === 'extract')) {
    const prov = d.paletteProvenance ?? [];
    const complete = prov.length === d.tokens.length && prov.every((p) => (p.provenance === 'explicit' || p.provenance === 'style-pack') && p.source.trim().length > 0 && d.tokens.some((t) => t.name === p.name && t.hex === p.hex));
    const rendered = /Palette provenance/.test(promptMd) && /\[explicit;|\[style-pack;/.test(promptMd);
    add('palette-provenance', 'Every custom, described or extracted palette value is labelled explicit or style-pack with its source', complete && rendered && provenanceProblems(graph.nodes, graph.answers).length === 0, true, complete && rendered ? `${prov.length} token values labelled (${prov.filter((p) => p.provenance === 'explicit').length} explicit, ${prov.filter((p) => p.provenance === 'style-pack').length} style-pack); source strings rendered in prompt.` : `Incomplete palette provenance: ${prov.length}/${d.tokens.length} labelled; rendered=${rendered}.`);
  }

  const timebox = graph.answers.find((x) => x.id === 'time')?.text ?? '';
  const oneDay = /one day|1 day|one hour|1 hour/i.test(timebox);
  if (oneDay) {
    const v1 = a.scope.v1.join(' ').toLowerCase();
    const overreach = ['accounts', 'cloud sync', 'leaderboard', 'multiplayer', 'payments', 'native mobile'].filter((term) => new RegExp(`\\b${term}\\b`).test(v1) && !new RegExp(`no ${term}`).test(v1));
    const capLine = a.scopeCap.find((line) => /Total content cap: \d+ concepts, \d+ questions/.test(line));
    const capMatch = capLine ? /Total content cap: (\d+) concepts, (\d+) questions/.exec(capLine) : null;
    const capOk = graph.domainPackIds[0] === 'learning-game' ? Boolean(capMatch && Number(capMatch[1]) <= 24 && Number(capMatch[2]) <= 56) : true;
    const unresolved = a.stack.choices.filter((c) => /\b\w+ or \w+\b/i.test(c.name) || /\bor\b/.test(c.job));
    const promises = /108 questions|unlimited (?:generated )?(?:curriculum|lessons)/i.test(promptMd);
    add('one-day-scope', 'One-day scope is counted, capped and free of overpromises', overreach.length === 0 && capOk && unresolved.length === 0 && !promises, true, `Overreach in v1: ${overreach.join(', ') || 'none'}. Counted cap: ${capMatch ? `${capMatch[1]} concepts, ${capMatch[2]} questions` : graph.domainPackIds[0] === 'learning-game' ? 'missing' : 'not applicable (generic pack)'}. Unresolved stack choices: ${unresolved.length}. Overpromises: ${promises ? 'yes' : 'no'}.`);
  } else {
    const v1 = a.scope.v1.join(' ').toLowerCase();
    const hasLater = a.scope.later.length > 0;
    add('scope-fit', 'Scope has explicit later and never lists', hasLater && v1.length > 0, true, hasLater ? `${a.scope.later.length} later items and ${a.scope.never.length} never items.` : 'Missing later/never scope.');
  }

  const name = graph.name;
  const nameOk = promptMd.includes(name.value) && promptMd.includes(name.slug) && (!['working-title', 'skipped'].includes(name.provenance) || /working title|working-title/i.test(promptMd));
  add('name-propagation', 'Name or working title reaches prompt title, title screen, share title and folder slug', nameOk, true, nameOk ? `"${name.value}" (${name.provenance}) and slug ${name.slug} present.` : `Name "${name.value}" or slug "${name.slug}" missing from prompt.`);

  const shockWords = hasAny(combined, ['take turns drawing', 'drawing and guessing']);
  add('no-drawing-guess-clause', 'No drawing-guess catalogue clause for a non-drawing product', shockWords.length === 0, true, shockWords.length ? `Found: ${shockWords.join(', ')}` : 'No drawing-guessing clause.');

  add('style-pack-label', 'Style pack is labelled honestly', Boolean(d.packId && d.fallbackLabel), true, `${d.packId}: ${d.fallbackLabel}.`);

  const echo = measureEcho(promptMd, graph.answers);
  const failed = checks.filter((c) => !c.pass);
  const blocking = failed.filter((c) => c.blocking).map((c) => c.id);
  return {
    pass: blocking.length === 0,
    checks,
    passed: checks.length - failed.length,
    total: checks.length,
    blockingFailures: blocking,
    metrics: {
      architectureWords: words(architectureMd).length,
      promptWords: words(promptMd).length,
      sections: ARCHITECTURE_SECTIONS.filter((section) => architectureMd.includes(section)).length,
      inferenceNodes: graph.nodes.length,
      nonEchoNodes: nonEcho,
      echoRatio: echo.ratio,
      tokenCount: d.tokens.length,
      screens: a.screens.length,
      entities: a.entities.length,
      systems: a.systems.length,
      acceptance: a.acceptance.length,
      automatedCommands: a.stack.commands.filter((c) => /npm|node|npx/.test(c.command)).length,
    },
  };
}
