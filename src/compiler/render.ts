// Pure renderers from the one VortexGraph to ARCHITECTURE.md, DESIGN.md,
// VORTEX-PROMPT.md and INFERENCE.json. Canonical prompt skeleton (delta 18.3, 20.2, 26.5).
// No renderer branches on raw project prose; every section reads graph fields.
import { buildDesignMd, defaultPicks, type Answers } from '../v2/designEngine.ts';
import { buildReferencePack } from '../designLibrary/referencePack.ts';
import type {
  ArchitectureGraph,
  CompileInput,
  ContrastPair,
  DecisionNode,
  PaletteToken,
  PromptGraph,
  ScalingPlan,
  TypeRole,
  VortexGraph,
} from './types.ts';
import { BLANK_DEFAULTS, QUESTION_LABELS, normalizeAnswers } from './signals.ts';
import { scalingPromptLines } from './scaling.ts';
import { buildDirections, rankingBanTerms, type DirectionRankingReason } from './directions.ts';
import { rankAesthetics, type RankingReason } from '../designLibrary/slice2.ts';

export const PROMPT_HEADINGS = [
  '# ROLE AND MISSION-CRITICAL DIRECTIVE',
  '# PHASE 0: GATEKEEPER / ASSUMPTIONS',
  '# PRD',
  '# 1. STRICT TECH STACK & DEPENDENCIES',
  '# 2. HARD ENGINEERING EDGE CASES',
  '# 3. COMPLETE FEATURE MATRIX',
  '# 4. DESIGN SYSTEM INTEGRATION',
  '# 5. DATA, STATE, FILES, COMMANDS',
  '# 6. ANTI-SLOP AND QUALITY BAR',
  '# 7. CHECKPOINT SELF-VERIFICATION PIPELINE',
  '# 8. SCALING AND CONCURRENCY',
  '# ACCEPTANCE TEST AND REPORT',
] as const;

export const ARCHITECTURE_SECTIONS = [
  'Product thesis and audience',
  'Core loop',
  'Scope by timebox',
  'User journeys',
  'Screens',
  'Systems and responsibilities',
  'Entities and fields',
  'State machines',
  'Algorithms and formulas',
  'Content model and seed content',
  'Design translation',
  'Stack and libraries',
  'File tree and module boundaries',
  'Data storage, migration and privacy',
  'Local interfaces',
  'Accessibility',
  'Performance budgets',
  'Edge cases and failure states',
  'Acceptance tests',
  'Build slices',
  'Risks, open questions, editable assumptions',
  'Anti-slop and domain bans',
  'Inference provenance summary',
] as const;

/** Deterministic canonical JSON with sorted object keys. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().filter((key) => record[key] !== undefined).map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(',')}}`;
}

/** Deterministic 64-bit FNV-1a hash as 16 hex chars. Works in browser and Node. */
export function hashText(text: string): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= BigInt(text.charCodeAt(i) & 0xff);
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function sourceLabel(node: DecisionNode): string {
  if (node.status === 'assumption') return `${node.source} / assumption`;
  return node.source;
}

// ---------- PromptGraph ----------

export function buildPromptGraph(graph: VortexGraph): PromptGraph {
  const a = graph.architecture;
  const d = graph.design;
  const answers = graph.answers;
  const isLearning = graph.domainPackIds[0] === 'learning-game';
  const isMusic = graph.domainPackIds[0] === 'music-library';
  // A music brief that names SQLite and a desktop shell is the desktop/local-backend path.
  const isDesktopMusic = isMusic && /SQLite/i.test(a.dataStorage);
  const isBooking = graph.domainPackIds[0] === 'booking-service';
  const isRedirect = Boolean(a.redirect?.length);
  const name = graph.name.value;
  const skippedName = graph.name.provenance === 'working-title' || graph.name.provenance === 'skipped';
  const nameLabel = skippedName ? `${name} (working title, editable assumption because the user skipped the name question)` : graph.name.provenance === 'explicit' ? name : `${name} (accepted suggestion)`;
  const specificNodes = graph.nodes.filter((n) => n.id.startsWith('specifics.item.'));
  const parkedSpecifics = specificNodes.filter((n) => n.status === 'assumption');
  const specificSummary = (() => {
    const counts = new Map<string, number>();
    for (const item of specificNodes) counts.set(item.label, (counts.get(item.label) ?? 0) + 1);
    return [...counts.entries()].map(([label, count]) => `${count} ${label.toLowerCase()}`).join(', ');
  })();

  const knowns = answers.map((answer) => {
    const text = answer.text || BLANK_DEFAULTS[answer.id];
    if (answer.id === 'build') return `- ${QUESTION_LABELS.build} ${text}`;
    if (answer.id === 'who') return `- ${QUESTION_LABELS.who} ${text}`;
    if (answer.id === 'features') return `- ${QUESTION_LABELS.features} ${text}`;
    if (answer.id === 'look') return `- Look and feel: ${text}`;
    if (answer.id === 'success') return `- Done means: ${text}`;
    if (answer.id === 'antiVision') return `- Never: ${text}`;
    if (answer.id === 'skill') return `- Skill: ${text}`;
    if (answer.id === 'time') return `- Time: ${text}`;
    if (answer.id === 'name') {
      if (graph.name.provenance === 'suggested-accepted') {
        return `- ${QUESTION_LABELS.name} ${answer.text} (accepted suggestion; prompt title FULL VORTEX PROMPT: ${name}; title screen ${name} logo; share title ${name}; folder ${graph.name.slug})`;
      }
      return `- ${QUESTION_LABELS.name} ${answer.text ? `${answer.text} (explicit name; title screen ${answer.text} logo; share title ${answer.text}; folder ${graph.name.slug})` : `skipped; working title ${name}, slug ${graph.name.slug} (working-title provenance; prompt title FULL VORTEX PROMPT: ${name}; title screen ${name} logo; share title ${name}; folder ${graph.name.slug})`}`;
    }
    if (answer.id === 'anythingElseSpecific') {
      if (!answer.text.trim() || /^nothing else\.?$/i.test(answer.text.trim())) return '- Specifics transformed: 0 typed items; raw dump not echoed.';
      return `- Specifics transformed (${specificNodes.length} typed ${specificNodes.length === 1 ? 'item' : 'items'}, ${parkedSpecifics.length} parked ${parkedSpecifics.length === 1 ? 'assumption' : 'assumptions'}; raw dump not echoed): ${specificSummary || 'none'}.`;
    }
    return `- Optional specifics: ${text || 'Nothing else.'}`;
  });

  const domainDefaultLines: string[] = isMusic
    ? [
        'Dedupe is by audio content fingerprint (SHA-256 of the first 1 MiB, last 1 MiB and byte length), never by title alone.',
        'Quality claims come from measured header data: lossless only for measured lossless codec with bit depth 16 or more, lossy with measured codec and bitrate, otherwise unknown with a reason.',
        'Gapless album playback schedules on one AudioContext timeline; crossfade uses an equal-power curve clamped to half the shorter track.',
        isDesktopMusic
          ? 'The library lives in a local SQLite database through the Node API; localStorage is only a rebuildable cache; the local MCP server is token-gated with read tools by default and explicit write and playback toggles.'
          : 'The library index lives locally in IndexedDB; audio bytes stay in the user folder; vault export and the read-only MCP endpoint are off by default.',
      ]
    : isBooking
      ? [
          'All instants are stored in UTC with IANA timezone names; working hours are shop local time; customer times show the customer timezone and name the shop timezone.',
          'A slot is free only when no active booking or blocked time overlaps for that staff member; the conflict guard is a transaction with a unique reservation key, never a UI pre-check.',
          'Each booking stores the policy version it was made under; later policy edits never change existing bookings.',
          graph.bans.some((b) => /\b(payments?|cards?|checkout|stripe|deposits?)\b/i.test(b.value))
            ? 'Payments are banned by an explicit user ban: no payment provider, no checkout page, no card fields.'
            : 'Card data never enters the app: deposits hand off to a provider hosted checkout; only session id, amount, currency and status are stored.',
        ]
      : [
          'Data saves on this device after every action. No accounts unless the answers ask for them.',
          'Each screen has empty, loading, error and success states; empty states explain the first action.',
          'One shell switches the five screen states; no separate build per screen.',
          'Import validates schema and checksum before replacing data and keeps a backup.',
        ];
  const inferredDefaults = isRedirect
    ? [
        'No app is built: screens, systems and software stack stay empty.',
        'The plan is a real-world checklist with owners, dates, budget lines and risks.',
        'A small software companion is offered only as Option B and only if the person asks for it.',
      ]
    : isLearning
    ? [
        'Session contract: one quest is 3 to 7 minutes, built from micro-steps of 30 to 90 seconds. The player can stop after any question and resume at the exact question with rewards already earned preserved.',
        'No accounts in version one. Progress is local. Sharing uses an encoded URL seed, never private progress.',
        'Every question teaches before it tests. The player leaves each quest knowing one useful thing even if every first attempt was wrong.',
        'Difficulty adapts by shrinking the next step, never by punishing. Struggle produces a smaller, more visual, more guided question. Fast success adds exactly one new variable.',
      ]
    : domainDefaultLines;

  const assumptionLines = graph.assumptions.map((item) => `- ${item.label} (${sourceLabel(item)}${item.packRule ? `, rule ${item.packRule}` : ''}): ${item.value}`);

  const journeys = a.journeys.map((j) => `${j.id}: ${j.steps.join(' -> ')}. Failure path: ${j.failure}`);
  const requirements = a.screens.map((s) => `${s.name} (primary action: ${s.primaryAction})`);
  const nonFunctional = [...a.accessibility.map((line) => `Accessibility: ${line}`), ...a.performance.map((line) => `Performance: ${line}`)];
  const out = unique([...a.scope.later.map((item) => `Later (out of this build): ${item}`), ...a.scope.never.map((item) => `Never: ${item}`)]);

  const stackLines = [
    `Runtime: ${a.stack.runtime}`,
    ...a.stack.choices.map((c) => `${c.job}: ${c.name}. Why: ${c.why} Licence: ${c.licence}. Rejected: ${c.rejected.join(', ')}. Revisit trigger: ${c.revisit}`),
    `Rejected as a default: ${a.stack.rejected.join('; ')}`,
  ];

  const edgeCases = a.edgeCases.map((e, i) => `${i + 1}. ${e.title}: ${e.detail} Test: ${e.test}`);
  const featureMatrix: string[] = [];
  if (isLearning) {
    featureMatrix.push(
      '### Learning architecture, exact',
      `Concept graph: ${a.content.model}`,
      `Question schema and types: ${a.content.correctness}`,
      ...a.content.seed.map((line) => `- ${line}`),
      ...a.algorithms.map((alg) => `- ${alg.id}: ${alg.rule} Formula: ${alg.formula}`),
      '',
      '### Scope cap, counted',
      ...a.scopeCap.map((line) => `- ${line}`),
      '',
      '### Game worlds and screens',
      ...a.screens.map((s, i) => `${i + 1}. ${s.name}: ${s.purpose} Primary action: ${s.primaryAction} Behaviour: ${s.behavior.replace(/working-title logo/g, `${name} logo`)} States: ${s.states.join(', ')}.`),
    );
  } else if (isRedirect) {
    featureMatrix.push(
      '### Redirect: not a software idea',
      ...(a.redirect ?? []).map((line) => `- ${line}`),
      '### Real-world plan fields',
      ...a.entities.map((e) => `- ${e.name} (written plan section, not a database table): ${e.fields.map((f) => `${f.name}: ${f.type}`).join('; ')}`),
      ...a.systems.map((sys) => `- ${sys.name}: ${sys.responsibility}`),
      ...a.algorithms.map((alg) => `- ${alg.id}: ${alg.rule}`),
      ...a.scopeCap.map((line) => `- ${line}`),
      '### No fake app',
      '- App screens: 0. App systems: 0. Accounts: none. Software stack: none. No invented users, reviews or statistics.',
    );
  } else {
    featureMatrix.push(
      isBooking ? '### Booking engine, exact' : isMusic ? '### Music library, exact' : '### Feature matrix',
      ...a.screens.map((s, i) => `${i + 1}. ${s.name}: ${s.purpose} Primary action: ${s.primaryAction} Behaviour: ${s.behavior} States: ${s.states.join(', ')}.`),
      ...a.systems.map((sys) => `- ${sys.name}: ${sys.responsibility}`),
      ...a.algorithms.map((alg) => `- ${alg.id}: ${alg.rule} Formula: ${alg.formula}`),
      ...a.scopeCap.map((line) => `- ${line}`),
    );
  }
  if (specificNodes.length > 0) {
    featureMatrix.push(
      '',
      '### Specifics from the final dump',
      ...specificNodes.map((item) => `- ${item.label} [${item.status === 'assumption' ? 'parked assumption' : 'accepted'}; source: specifics-dump; node ${item.id}]: ${item.value}`),
    );
  }
  if (graph.conflicts.length > 0) {
    featureMatrix.push(
      '',
      '### Conflict resolution and clarifying questions',
      'Precedence order, highest first: safety and legal, explicit bans, explicit wants, timebox, domain pack, style pack, model, taste. Unresolved high-impact conflicts become at most three questions.',
      ...graph.conflicts.map((c) => `- ${c.topic}: ${c.winner} beats ${c.loser}. ${c.resolution}${c.question ? ` Question: ${c.question}` : ''}`),
      `Clarifying questions from this compile (${graph.clarifyingQuestions.length}, maximum 3): ${graph.clarifyingQuestions.length ? graph.clarifyingQuestions.join(' | ') : 'none.'}`,
    );
  }

  const designSystem = [
    `Aesthetic: ${d.aestheticName}. ${d.aestheticSummary}`,
    `Style pack: ${d.fallbackLabel}.`,
    `Palette tokens, exact hex: ${d.tokens.map((t) => `--${t.name}: ${t.hex} (${t.role})`).join(', ')}.`,
    ...(d.paletteProvenance?.length ? [`Palette provenance (explicit or style-pack): ${d.paletteProvenance.map((p) => `${p.name} ${p.hex} [${p.provenance}; ${p.source}]`).join('; ')}.`] : []),
    ...(d.paletteStudio ? [`Palette studio: ${d.paletteStudio.label} (mode ${d.paletteStudio.mode}; harmony ${d.paletteStudio.harmony ?? 'none'}; limited ${d.paletteStudio.limited ? 'on (at most 3 distinct colours)' : 'off'}; locked roles ${d.paletteStudio.lockedRoles?.join(', ') || 'none'} stayed exact; ${d.paletteStudio.repairNote ?? ''})`] : []),
    'Contrast pairs, verified:',
    ...d.contrastPairs.map((p) => `- ${p.pair} ${p.ratio}: ${p.use}`),
    'Typography, named fonts with licences:',
    ...d.typography.map((t) => `- ${t.role}: ${t.font} (${t.licence}). ${t.usage} Fallback: ${t.fallback}.`),
    'Layout:',
    ...d.layout.map((line) => `- ${line}`),
    'Rendering and material:',
    ...d.rendering.map((line) => `- ${line}`),
    ...d.material.map((line) => `- ${line}`),
    'Effects:',
    ...d.effects.map((line) => `- ${line}`),
    'Motion:',
    ...d.motion.map((line) => `- ${line}`),
    'Sound:',
    ...d.sound.map((line) => `- ${line}`),
    'Asset pipeline, exact:',
    ...d.assetPipeline.map((line) => `- ${line}`),
    'References:',
    ...(d.references.length
      ? d.references.map((r) => `- ${r.name}: ${r.role}. Traits known: ${r.traitsKnown ? 'yes, from the user' : 'no, traits unknown'}. Editable assumption: ${r.assumption ?? 'none'}. Do-not-clone rule: ${r.doNotClone}`)
      : ['- No named references in the answers. No invented references.']),
    ...(d.librarySelections?.length
      ? [`Library selections (compiled, ${d.librarySelections.length}): ${d.librarySelections.map((item) => `${item.name} [${item.category}${item.locked ? ', locked' : ', selected'}; ${item.id}]: ${item.trait}`).join('; ')}.`]
      : []),
    ...(d.referenceSelections?.length
      ? [
          `Reference selections (compiled, ${d.referenceSelections.length}): ${d.referenceSelections.map((item) => `${item.name} [role ${item.role}; ${item.rightsClass}; ${item.exportable ? 'exportable' : 'inspiration only'}; ${item.id}]`).join('; ')}.`,
          ...(d.referenceComposition ? [
            'Reference composition fields (section 16):',
            ...(['colour', 'type', 'layout', 'material', 'motion', 'mood', 'mechanics'] as const).flatMap((field) => {
              const lines = d.referenceComposition!.fields[field].filter((line) => { const t = line.trim(); return t.length > 0 && !t.endsWith(':'); });
              return lines.length ? [`- ${field}: ${lines.join(' | ')}`] : [];
            }),
            `Reference role weights: ${Object.entries(d.referenceComposition.weights).map(([id, weight]) => `${id}=${weight}`).join(', ') || 'none'}; rejected: ${d.referenceComposition.reject.join(', ') || 'none'}.`,
            ...(d.referenceComposition.tokens.length ? [`Reference exact tokens: ${d.referenceComposition.tokens.join('; ')}.`] : []),
            'Reference vision rule: Before coding, view every image in .vortex/references/ and state what you see in each. If vision is unavailable, stop and report vision unavailable; do not guess from names and use the token-only fallback in .vortex/REFERENCES.md.',
          ] : []),
        ]
      : []),
    ...(d.lockedAxes?.length
      ? [`Locked axes (${d.lockedAxes.length}): ${d.lockedAxes.map((item) => `${item.category}=${item.name} [${item.id}; ${item.mode}; ${item.rule}]`).join('; ')}.`]
      : []),
    ...(d.customComposition
      ? [`Custom composition (section 16): origin ${d.customComposition.origin}; weighted influences: ${d.customComposition.influences.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ') || 'none'}; reference roles: ${(d.customComposition.referenceTraitAssignments ?? []).map((item) => `${item.referenceId}=${item.role} (${item.fields.join('/')})`).join(', ') || 'none'}; custom values: ${d.customComposition.customValues.map((item) => `${item.axis}=${item.value} [${item.provenance}]`).join(', ') || 'none'};${d.customComposition.rejectedChoices?.length ? ` rejected choices: ${d.customComposition.rejectedChoices.join(', ')};` : ''} closest starting point is a suggestion only; not labelled as one canonical aesthetic; provenance: ${(d.customComposition.provenance ?? []).join(', ') || 'composition'}.`]
      : []),
    ...(d.copyVoice ? [`Copy voice (locked): ${d.copyVoice.name} [${d.copyVoice.id}] — headline "${d.copyVoice.headline}"; button "${d.copyVoice.button}"; error "${d.copyVoice.error}"; max ${d.copyVoice.maxWords} words; ${d.copyVoice.rules}`] : []),
    `Design bans: ${d.bans.join(' ')}`,
    ...(d.compatConflicts?.length ? ['Compatibility conflicts:', ...d.compatConflicts.map((line) => `- ${line}`)] : []),
    `Screenshot checks: ${d.screenshotChecks.join(' ')}`,
  ];

  const dataAndCommands = [
    'Entities and fields:',
    ...a.entities.map((e) => `- ${e.name} { ${e.fields.map((f) => `${f.name}: ${f.type}${f.rules.length ? ` (${f.rules.join('; ')})` : ''}`).join(', ')} }. Relationships: ${e.relationships.join('; ')}.`),
    'State machines:',
    ...a.stateMachines.map((sm) => `- ${sm.id}: states ${sm.states.join(', ')}. Transitions: ${sm.transitions.join('; ')}.`),
    `Storage: ${a.dataStorage}`,
    'Local interfaces:',
    ...a.interfaces.map((line) => `- ${line}`),
    'File tree:',
    '```text',
    ...a.files.map((f) => `${f.path}  # ${f.responsibility}`),
    '```',
    'Commands, exact, with expected results:',
    ...a.stack.commands.map((c) => `- \`${c.command}\`: ${c.expected}`),
    ...a.performance.map((line) => `Performance budget: ${line}`),
  ];

  const antiSlop = [
    'Reference first, adapt never clone.',
    ...a.antiSlop.map((line) => `- ${line}`),
    ...graph.nodes.filter((n) => n.kind === 'ban').map((n) => `- Hard ban ${n.id}: ${n.value}`),
    'Domain bans from the style pack:',
    ...d.bans.map((line) => `- ${line}`),
    `- ${graph.fidelity.label} Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.`,
  ];

  const checkpoints = a.buildSlices.map((cp) => `${cp.name}. Goal: ${cp.goal} Files: ${cp.files.join(', ')}. Detail: ${cp.detail} Verify: \`${cp.verify}\` Expected: ${cp.expected}`);

  const acceptance = [
    ...a.acceptance.map((item) => `- [${item.id}] ${item.check} Verify: \`${item.command}\` Expected: ${item.expected}`),
    ...(isRedirect
      ? ['End-to-end journey: the plan shows the redirect block first, keeps zero app screens and zero app systems, gives one written plan with a first action, and lists a software companion only as a conditional option the person must ask for. No fake app, no invented users and no invented numbers appear in any output.']
      : isLearning
      ? [
          'End-to-end journey: A new player opens the game, chooses Data Caverns, completes a correlation-versus-causation quest in under seven minutes, earns crystals and progress toward a relic, explains the concept from the victory recap, shares the quest link, and a friend opens the same initial quest on a phone. The player then starts an AI Engineering quest, answers wrong, receives a kind hint and effort reward with no subtraction anywhere, retries successfully, closes the browser mid-quest, reopens it, and resumes at the exact question. A simulated always-wrong player earns effort rewards and assisted progress but stays under mastery 0.3 with zero relics. Consulting Guildhall is playable as a labeled starter pack when it ships as starter scope. No reward, mastery, or lifetime total ever decreases in any test or play path.',
        ]
      : isMusic
        ? [isDesktopMusic
          ? 'End-to-end journey: the owner imports a folder with two files that share a title and one fake .flac that is really MP3; the library shows two tracks, the fake file is marked lossy with the reason, and a second import adds nothing. The owner plays an album in gapless mode and then with a 4 second crossfade, reloads and sees the same queue, opens provenance for an untagged track, exports to the vault folder, and a local agent lists albums through MCP with the bearer token; a write tool without its toggle is rejected and audited, and a corrupt backup leaves the SQLite library unchanged.'
          : 'End-to-end journey: the owner imports a folder with two files that share a title and one fake .flac that is really MP3; the library shows two tracks, the fake file is marked lossy with the reason, and a second import adds nothing. The owner plays an album in gapless mode and then with a 4 second crossfade, reloads and sees the same queue, opens provenance for an untagged track, exports to the vault folder, and a local agent lists albums read-only through MCP while write requests are rejected. A corrupt backup leaves the library index unchanged.']
        : isBooking
          ? ['End-to-end journey: the owner sets services, staff, working hours and a 24 hour cancellation policy; a customer books a slot in their own timezone with the shop timezone named, and two parallel attempts for the last seat produce one booking and one 409 with the next three open slots. The customer cancels inside the free window and then after it and sees the exact charge; reminders queue once at 24 hours and 2 hours and respect quiet hours; the owner marks one booking done and one no-show; no card number, expiry or CVC ever appears in the app or its logs.']
          : ['End-to-end journey: A new user opens the app, creates the first item from the empty state, edits it, finds it with search or sort, reloads the page and still sees it, exports the data, imports it elsewhere, and an invalid import keeps the prior data with a plain error.']),
  ];
  const report = [
    'At the end of each checkpoint, stop and wait for approval before the next checkpoint.',
    'Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.',
    'Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.',
  ];

  const roleDetail = isRedirect
    ? 'This is not a software idea. Do not build an app, do not invent screens, users, statistics or domain rules. Give the redirect block first, then the real-world plan and checklist. No domain specificity claimed.'
    : isLearning
    ? 'Experience bar: a beginner opens it, understands the next action in under 10 seconds, finishes one quest in 3 to 7 minutes, can explain the concept afterward in plain language, and wants one more quest. If a choice does not serve that bar, cut it. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states. A wrong answer becomes a hint, a smaller step, or another route forward. Hints are free. Effort is rewarded. Mastery and rewards only ever increase.'
    : 'Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.';

  return {
    title: `FULL VORTEX PROMPT: ${name}`,
    role: `You are the builder of ${nameLabel}: ${a.thesis}`,
    roleDetail: `Roles on this build: ${a.roles.join(', ')}. ${roleDetail}`,
    redirect: a.redirect,
    phase0: {
      workspaceRule: 'Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.',
      knowns,
      inferredDefaults,
      assumptions: assumptionLines,
      clarifyingRule: 'Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.',
    },
    prd: {
      problem: a.problem,
      users: `Primary: ${a.usersPrimary} Secondary: ${a.usersSecondary}`,
      goal: `${a.corePromise} ${graph.classification.genericFallback ? `Domain note: ${graph.classification.fallbackLabel}. No domain specificity claimed.` : ''}`.trim(),
      success: `Done means the measurable checks below pass: ${a.acceptance.slice(0, 4).map((x) => x.check).join(' ')}`.trim(),
      antiVision: [...a.scope.never, ...graph.bans.map((b) => b.value)].join('; '),
      journeys,
      requirements,
      nonFunctional,
      out,
    },
    stack: stackLines,
    scaling: scalingPromptLines(graph.scaling),
    edgeCases,
    featureMatrix,
    designSystem,
    dataAndCommands,
    antiSlop,
    checkpoints,
    acceptance,
    report,
  };
}

export function renderPromptText(prompt: PromptGraph): string {
  const line = (text: string) => text;
  return [
    `# ROLE AND MISSION-CRITICAL DIRECTIVE`,
    '',
    prompt.title,
    '',
    prompt.role,
    '',
    prompt.roleDetail,
    '',
    ...(prompt.redirect?.length ? ['REDIRECT BLOCK:', ...prompt.redirect.map((line) => `- ${line}`), ''] : []),
    `# PHASE 0: GATEKEEPER / ASSUMPTIONS`,
    '',
    prompt.phase0.workspaceRule,
    '',
    'User answers, locked:',
    ...prompt.phase0.knowns,
    '',
    'Inferred defaults, editable in readback:',
    ...prompt.phase0.inferredDefaults.map((text, index) => `${index + 1}. ${text}`),
    '',
    'Editable assumptions, labeled with provenance, never presented as user intent:',
    ...prompt.phase0.assumptions,
    '',
    prompt.phase0.clarifyingRule,
    '',
    `# PRD`,
    '',
    `Problem: ${prompt.prd.problem}`,
    '',
    `Users: ${prompt.prd.users}`,
    '',
    `Goal: ${prompt.prd.goal}`,
    '',
    `Success: ${prompt.prd.success}`,
    '',
    `Anti-vision: ${prompt.prd.antiVision}`,
    '',
    'Journeys:',
    ...prompt.prd.journeys.map((j) => `- ${j}`),
    '',
    'Requirements:',
    ...prompt.prd.requirements.map((r) => `- ${r}`),
    '',
    'Non-functional:',
    ...prompt.prd.nonFunctional.map((n) => `- ${n}`),
    '',
    'Out:',
    ...prompt.prd.out.map((o) => `- ${o}`),
    '',
    `# 1. STRICT TECH STACK & DEPENDENCIES`,
    '',
    ...prompt.stack.map((s) => `- ${s}`),
    '',
    `# 2. HARD ENGINEERING EDGE CASES`,
    '',
    ...prompt.edgeCases,
    '',
    `# 3. COMPLETE FEATURE MATRIX`,
    '',
    ...prompt.featureMatrix,
    '',
    `# 4. DESIGN SYSTEM INTEGRATION`,
    '',
    ...prompt.designSystem,
    '',
    `# 5. DATA, STATE, FILES, COMMANDS`,
    '',
    ...prompt.dataAndCommands,
    '',
    `# 6. ANTI-SLOP AND QUALITY BAR`,
    '',
    ...prompt.antiSlop,
    '',
    `# 7. CHECKPOINT SELF-VERIFICATION PIPELINE`,
    '',
    ...prompt.checkpoints.map((c) => line(`- ${c}`)),
    '',
    `# 8. SCALING AND CONCURRENCY`,
    '',
    ...prompt.scaling,
    '',
    `# ACCEPTANCE TEST AND REPORT`,
    '',
    ...prompt.acceptance,
    '',
    ...prompt.report,
    '',
  ].join('\n');
}

export function renderPromptMd(graph: VortexGraph): string {
  return renderPromptText(buildPromptGraph(graph));
}

// ---------- DESIGN.md ----------

function tokensBlock(tokens: PaletteToken[]): string {
  return tokens.map((t) => `- \`--${t.name}: ${t.hex}\` — ${t.role}`).join('\n');
}

function contrastBlock(pairs: ContrastPair[]): string {
  return pairs.map((p) => `- ${p.pair}: ${p.ratio} — ${p.use}`).join('\n');
}

function typeBlock(roles: TypeRole[]): string {
  return roles.map((t) => `- ${t.role}: ${t.font} (${t.licence}). ${t.usage} Fallback: ${t.fallback}.`).join('\n');
}

export function renderDesignMd(graph: VortexGraph): string {
  const d = graph.design;
  const sections: string[] = [
    '# Vortex design',
    '',
    'File: .vortex/DESIGN.md',
    '',
    `Product: ${graph.name.value} (${graph.name.provenance})`,
    `Style pack: ${d.packId} v${d.packVersion} — ${d.fallbackLabel}`,
    '',
    '## Aesthetic',
    `${d.aestheticName}. ${d.aestheticSummary}`,
    '',
    '## Palette tokens',
    tokensBlock(d.tokens),
    '',
    ...(d.paletteProvenance?.length ? ['## Palette provenance', ...d.paletteProvenance.map((p) => `- ${p.name}: ${p.hex} — ${p.provenance} (${p.source})`), ''] : []),
    '## Contrast pairs',
    contrastBlock(d.contrastPairs),
    '',
    '## Typography',
    typeBlock(d.typography),
    '',
    '## Layout',
    ...d.layout.map((line) => `- ${line}`),
    '',
    '## Rendering and material',
    ...d.rendering.map((line) => `- ${line}`),
    ...d.material.map((line) => `- ${line}`),
    '',
    '## Effects',
    ...d.effects.map((line) => `- ${line}`),
    '',
    '## Motion',
    ...d.motion.map((line) => `- ${line}`),
    '',
    '## Sound',
    ...d.sound.map((line) => `- ${line}`),
    '',
    ...(d.librarySelections?.length
      ? ['## Library selections', ...d.librarySelections.map((item) => `- ${item.name} (${item.id}, ${item.category}, ${item.locked ? 'locked' : 'selected'}): ${item.trait}`), '']
      : []),
    ...(d.referenceSelections?.length
      ? [
          '## Reference selections and roles',
          ...d.referenceSelections.map((item) => `- ${item.name} (${item.id}) — role ${item.role}; ${item.rightsClass}; ${item.exportable ? 'exportable' : 'inspiration only'}`),
          '',
          ...(d.referenceComposition ? [
            '### Reference composition (section 16)',
            ...(['colour', 'type', 'layout', 'material', 'motion', 'mood', 'mechanics'] as const).flatMap((field) => d.referenceComposition!.fields[field].filter((line) => { const t = line.trim(); return t.length > 0 && !t.endsWith(':'); }).map((line) => `- ${field}: ${line}`)),
            `- role weights: ${Object.entries(d.referenceComposition.weights).map(([id, weight]) => `${id}=${weight}`).join(', ') || 'none'}`,
            `- rejected: ${d.referenceComposition.reject.join(', ') || 'none'}`,
            '- preset identity required: no; roles compose traits; adapt, never clone.',
            '',
          ] : []),
        ]
      : []),
    ...(d.lockedAxes?.length
      ? ['## Locked axes', ...d.lockedAxes.map((item) => `- ${item.category}: ${item.name} (${item.id}) — ${item.mode} via ${item.rule}`), '']
      : []),
    ...(d.customComposition
      ? ['## Custom composition (section 16)', `- origin: ${d.customComposition.origin}${d.customComposition.creationPath ? ` via ${d.customComposition.creationPath}` : ''}`, `- weighted influences: ${d.customComposition.influences.map((item) => `${item.name} (${Math.round(item.weight * 100)}%)`).join(', ') || 'none'}`, `- reference roles: ${(d.customComposition.referenceTraitAssignments ?? []).map((item) => `${item.referenceId} = ${item.role} -> ${item.fields.join('/')}`).join('; ') || 'none'}`, `- custom values: ${d.customComposition.customValues.map((item) => `${item.axis} = ${item.value} [${item.provenance}]`).join('; ') || 'none'}`, `- closest starting point: ${d.customComposition.closestStartingPoint ?? 'not forced'}`, ...(d.customComposition.rejectedChoices?.length ? [`- rejected choices: ${d.customComposition.rejectedChoices.join(', ')}`] : []), `- provenance: ${(d.customComposition.provenance ?? []).join(', ') || 'composition'}`, '']
      : []),
    ...(d.copyVoice
      ? ['## Copy voice', `- ${d.copyVoice.name} (${d.copyVoice.id}, locked): headline "${d.copyVoice.headline}"; button "${d.copyVoice.button}"; error "${d.copyVoice.error}"; max words ${d.copyVoice.maxWords}. Rules: ${d.copyVoice.rules}`, '']
      : []),
    '## Asset pipeline',
    ...d.assetPipeline.map((line) => `- ${line}`),
    '',
    '## References',
    ...(d.references.length
      ? d.references.map((r) => `- ${r.name} (${r.role}). Traits known: ${r.traitsKnown ? 'yes' : 'no'}. ${r.assumption ?? ''} Do not clone: ${r.doNotClone}`)
      : ['- No named references in the answers.']),
    '',
    '## Bans',
    ...d.bans.map((line) => `- ${line}`),
    '',
    '## Screenshot checks',
    ...d.screenshotChecks.map((line) => `- ${line}`),
    '',
    ...(d.compatConflicts?.length ? ['## Compatibility conflicts', ...d.compatConflicts.map((line) => `- ${line}`), ''] : []),
    ...(d.evalBrief ? ['## Eval brief', `- ${d.evalBrief.id}: ${d.evalBrief.brief}`, `- Expect: ${d.evalBrief.expect}`, ''] : []),
    '## Accessibility',
    ...d.accessibility.map((line) => `- ${line}`),
    '',
  ];
  const explicitPalette = d.paletteProvenance?.some((p) => p.provenance === 'explicit') ?? false;
  const explicitType = graph.nodes.some((n) => n.id === 'design.typography');
  if (d.packId !== 'default-clean') {
    sections.push('## Design picks resolved by the style pack', `- Base: ${d.picks.cardName}`, `- Colour: ${d.picks.paletteName}`, `- Type: ${d.picks.fontPairing}`, `- Material: ${d.picks.materialName}`, '');
  } else if (explicitPalette || explicitType) {
    sections.push('## Design picks resolved by the brief', `- Palette: ${d.paletteName} (see Palette tokens and provenance).`, `- Type: ${[...new Set(d.typography.map((t) => t.font))].join(' + ')} (see Typography).`, '- Layout, material and motion: labelled default-clean rules.', '');
  } else if (!d.lockedAxes?.length) {
    // Legacy picks section renderer, used only when the default style follows the picks.
    // Locked axes replace those roles, so the legacy picks block must not contradict them.
    const idea = graph.answers.find((a) => a.id === 'build')?.text || 'a new app idea';
    const picks = defaultPicks(idea);
    const legacy = buildDesignMd(idea, picks, {
      idea,
      who: graph.answers.find((a) => a.id === 'who')?.text ?? '',
      features: graph.answers.find((a) => a.id === 'features')?.text ?? '',
      look: graph.answers.find((a) => a.id === 'look')?.text ?? '',
      success: graph.answers.find((a) => a.id === 'success')?.text ?? '',
      not: graph.answers.find((a) => a.id === 'antiVision')?.text ?? '',
      skill: graph.answers.find((a) => a.id === 'skill')?.text ?? '',
      time: graph.answers.find((a) => a.id === 'time')?.text ?? '',
      specifics: graph.answers.find((a) => a.id === 'anythingElseSpecific')?.text ?? '',
    } as Answers);
    sections.push('## Picks section (legacy renderer)', legacy.split('\n').slice(2).join('\n'));
  }
  sections.push('## Provenance', ...graph.nodes.filter((n) => n.kind === 'design' || n.id.startsWith('look.') || n.id.startsWith('assumption.mood')).map((n) => `- ${n.id}: ${n.value.slice(0, 140)}${n.value.length > 140 ? '…' : ''} [${sourceLabel(n)}${n.packRule ? `, ${n.packRule}` : ''}]`), '');
  return sections.join('\n');
}

// ---------- ARCHITECTURE.md ----------

export function renderArchitectureMd(graph: VortexGraph): string {
  const a: ArchitectureGraph = graph.architecture;
  const d = graph.design;
  const cite = (ids: string[]) => ids.filter((id) => graph.nodes.some((n) => n.id === id)).map((id) => `[${id}]`).join(' ');
  const specificNodes = graph.nodes.filter((n) => n.id.startsWith('specifics.item.'));
  return [
    '# Vortex architecture',
    '',
    'File: .vortex/ARCHITECTURE.md',
    '',
    `Product: ${a.productName} (${a.titleProvenance})`,
    `Domain pack: ${graph.domainPackIds.join(', ')} — ${graph.classification.fallbackLabel}`,
    `Shape: ${graph.classification.shape} (confidence: ${graph.classification.confidence})`,
    `Fidelity: ${graph.fidelity.label}`,
    '',
    '## 1. Product thesis and audience',
    `${a.thesis} ${cite(['intent.learning-game', 'intent.primary', 'answer.user'])}`,
    '',
    ...(a.redirect?.length ? ['Redirect block:', ...a.redirect.map((line) => `- ${line}`), ''] : []),
    `Primary audience: ${a.usersPrimary} Secondary: ${a.usersSecondary}`,
    '',
    '## 2. Core loop',
    a.coreLoop.map((step, i) => `${i + 1}. ${step}`).join('\n'),
    '',
    cite(['session.short-segments', 'system.session-engine']),
    '',
    '## 3. Scope by timebox',
    `Timebox: ${graph.answers.find((x) => x.id === 'time')?.text || BLANK_DEFAULTS.time}. Skill: ${graph.answers.find((x) => x.id === 'skill')?.text || BLANK_DEFAULTS.skill}.`,
    '',
    'In version one:',
    ...a.scope.v1.map((x) => `- ${x}`),
    '',
    'Later:',
    ...a.scope.later.map((x) => `- ${x}`),
    '',
    'Never:',
    ...a.scope.never.map((x) => `- ${x}`),
    '',
    ...(specificNodes.length ? ['Specifics from the final dump:', ...specificNodes.map((item) => `- ${item.label} [${item.status === 'assumption' ? 'parked assumption' : 'accepted'}; source: specifics-dump; node ${item.id}]: ${item.value}`), ''] : []),
    cite(['constraint.one-day-scope-cap', 'timebox.primary', 'skill.level']),
    '',
    '## 4. User journeys',
    ...a.journeys.map((j) => `### ${j.id}\n${j.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\nFailure: ${j.failure}`),
    '',
    '## 5. Screens',
    ...a.screens.map((s) => `- **${s.name}** (${s.id}): ${s.purpose} Primary action: ${s.primaryAction}. States: ${s.states.join(', ')}. ${s.behavior} ${cite([`screen.${s.id}`])}`),
    '',
    '## 6. Systems and responsibilities',
    ...a.systems.map((s) => `- **${s.name}** (${s.id}): ${s.responsibility} Inputs: ${s.inputs.join(', ')}. Outputs: ${s.outputs.join(', ')}. ${cite([`system.${s.id}`])}`),
    '',
    '## 7. Entities and fields',
    ...a.entities.map((e) => `- **${e.name}**: ${e.fields.map((f) => `${f.name}: ${f.type}${f.rules.length ? ` (${f.rules.join('; ')})` : ''}`).join('; ')}. Relationships: ${e.relationships.join('; ')}. ${cite([`entity.${e.name.toLowerCase()}`])}`),
    '',
    '## 8. State machines',
    ...a.stateMachines.map((sm) => `- **${sm.id}**: states ${sm.states.join(', ')}. Transitions: ${sm.transitions.join('; ')}.`),
    '',
    '## 9. Algorithms and formulas',
    ...a.algorithms.map((alg) => `- **${alg.id}**: ${alg.rule} Formula: \`${alg.formula}\`. ${cite([`algorithm.${alg.id}`])}`),
    '',
    '## 10. Content model and seed content',
    a.content.model,
    '',
    ...a.content.seed.map((x) => `- ${x}`),
    '',
    `Authoring: ${a.content.authoring}`,
    '',
    `Correctness: ${a.content.correctness}`,
    '',
    cite(['system.content-authoring', 'constraint.content-review', 'constraint.no-placeholder']),
    '',
    '## 11. Design translation',
    `Style pack: ${d.packId} — ${d.fallbackLabel}`,
    `Aesthetic: ${d.aestheticName}. ${d.aestheticSummary}`,
    `Tokens: ${d.tokens.map((t) => `${t.name} ${t.hex}`).join(', ')}`,
    `Type: ${d.typography.map((t) => `${t.role} ${t.font}`).join('; ')}`,
    `Layout: ${d.layout.join(' ')}`,
    `Material and motion: ${[...d.material, ...d.motion].join(' ')}`,
    `Effects: ${d.effects.join(' ')}`,
    `Sound: ${d.sound.join(' ')}`,
    `Accessibility: ${d.accessibility.join(' ')}`,
    ...(d.librarySelections?.length
      ? [`Compiled library selections: ${d.librarySelections.map((item) => `${item.name} (${item.id}${item.locked ? ', locked' : ', selected'})`).join('; ')}`]
      : []),
    ...(d.lockedAxes?.length
      ? [`Locked axes: ${d.lockedAxes.map((item) => `${item.category}=${item.name} (${item.id}; ${item.mode}; ${item.rule})`).join('; ')}`]
      : []),
    ...(d.customComposition
      ? [`Custom composition: origin=${d.customComposition.origin}; influences=${d.customComposition.influences.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ') || 'none'}; reference roles=${(d.customComposition.referenceTraitAssignments ?? []).map((item) => `${item.referenceId}=${item.role} (${item.fields.join('/')})`).join(', ') || 'none'}; custom values=${d.customComposition.customValues.map((item) => `${item.axis}=${item.value} [${item.provenance}]`).join(', ') || 'none'};${d.customComposition.rejectedChoices?.length ? ` rejected choices=${d.customComposition.rejectedChoices.join(', ')};` : ''} closest starting point: ${d.customComposition.closestStartingPoint ?? 'not forced'} (a suggestion only; not labelled as one canonical aesthetic).`]
      : []),
    ...(d.copyVoice ? [`Copy voice: ${d.copyVoice.name} (${d.copyVoice.id}) — "${d.copyVoice.headline}" / "${d.copyVoice.button}" / "${d.copyVoice.error}"`] : []),
    cite(['style.pack', 'style.tokens', 'look.pixel-16bit', 'style.motion', 'style.sound']),
    '',
    '## 12. Stack and libraries',
    `Runtime: ${a.stack.runtime}`,
    ...a.stack.choices.map((c) => `- **${c.job}**: ${c.name}. Why: ${c.why} Licence: ${c.licence}. Rejected: ${c.rejected.join(', ')}. Revisit: ${c.revisit}.`),
    `Rejected as defaults: ${a.stack.rejected.join('; ')}`,
    `Scaling label: ${graph.scaling.label} — ${graph.scaling.reason}`,
    ...scalingPromptLines(graph.scaling),
    '',
    '## 13. File tree and module boundaries',
    '```text',
    ...a.files.map((f) => `${f.path}  # ${f.responsibility}`),
    '```',
    '',
    '## 14. Data storage, migration and privacy',
    a.dataStorage,
    '',
    cite(['system.save-system', 'requirement.local-save', 'data.local-save']),
    '',
    '## 15. Local interfaces',
    ...a.interfaces.map((x) => `- ${x}`),
    '',
    '## 16. Accessibility',
    ...a.accessibility.map((x) => `- ${x}`),
    ...(d.referenceComposition ? [
      '',
      'Reference role composition (section 16 composition inputs):',
      ...(['colour', 'type', 'layout', 'material', 'motion', 'mood', 'mechanics'] as const).flatMap((field) => d.referenceComposition!.fields[field].filter((line) => { const t = line.trim(); return t.length > 0 && !t.endsWith(':'); }).map((line) => `- ${field}: ${line}`)),
      `- role weights: ${Object.entries(d.referenceComposition.weights).map(([id, weight]) => `${id}=${weight}`).join(', ') || 'none'}${d.referenceComposition.reject.length ? `; rejected: ${d.referenceComposition.reject.join(', ')}` : ''}`,
    ] : []),
    '',
    '## 17. Performance budgets',
    ...a.performance.map((x) => `- ${x}`),
    '',
    '## 18. Edge cases and failure states',
    ...a.edgeCases.map((e, i) => `${i + 1}. **${e.title}**: ${e.detail} Test: ${e.test}`),
    '',
    '## 19. Acceptance tests',
    ...a.acceptance.map((x) => `- [${x.id}] ${x.check} Command: \`${x.command}\` Expected: ${x.expected}`),
    '',
    '## 20. Build slices',
    ...a.buildSlices.map((cp) => `- **${cp.name}**: ${cp.goal} Files: ${cp.files.join(', ')}. Detail: ${cp.detail} Verify: \`${cp.verify}\`. Expected: ${cp.expected}`),
    '',
    '## 21. Risks, open questions, editable assumptions',
    'Risks:',
    ...a.risks.map((x) => `- ${x}`),
    '',
    'Assumptions:',
    ...graph.assumptions.map((item) => `- ${item.id} (${item.label}, ${sourceLabel(item)}): ${item.value}`),
    '',
    'Conflict resolutions:',
    ...(graph.conflicts.length ? graph.conflicts.map((c) => `- ${c.id}: ${c.topic}. Winner ${c.winner} over ${c.loser}. ${c.resolution}${c.question ? ` Question: ${c.question}` : ''}`) : ['- None. Precedence order: safety and legal, explicit bans, explicit wants, timebox, domain pack, style pack, model, taste.']),
    '',
    'Clarifying questions from this compile:',
    ...(graph.clarifyingQuestions.length ? graph.clarifyingQuestions.map((q) => `- ${q}`) : ['- None.']),
    '',
    '## 22. Anti-slop and domain bans',
    ...a.antiSlop.map((x) => `- ${x}`),
    ...d.bans.map((x) => `- Style ban: ${x}`),
    '',
    '## 23. Inference provenance summary',
    `Decision nodes: ${graph.nodes.length}. Non-echo inference nodes: ${graph.nodes.filter((n) => !n.echo).length}. Assumptions: ${graph.assumptions.length}. Bans: ${graph.bans.length}.`,
    ...graph.nodes.map((n) => `- ${n.id} [${n.kind}] (${sourceLabel(n)}${n.packRule ? `, ${n.packRule}` : ''}${n.invalidatedBy ? `, invalidated by ${n.invalidatedBy}` : ''}, ${n.confidence}): ${n.label}`),
    '',
  ].join('\n');
}

// ---------- INFERENCE.json ----------

export interface InferenceJson {
  version: 1;
  fidelity: VortexGraph['fidelity'];
  modelLaneNotes?: string[];
  modelLaneRun?: VortexGraph['modelLaneRun'];
  classification: VortexGraph['classification'];
  name: VortexGraph['name'];
  domainPackIds: string[];
  stylePackIds: string[];
  stackRecipeId: string;
  counts: { nodes: number; nonEchoNodes: number; assumptions: number; bans: number; signals: number };
  signals: Array<{ id: string; kind: string; value: string; normalized: string; hardness: string; confidence: string; evidence: Array<{ answerId: string; quote: string }> }>;
  nodes: Array<{
    id: string;
    kind: string;
    label: string;
    value: string;
    source: string;
    evidence: Array<{ answerId: string; quote: string }>;
    packRule?: string;
    confidence: string;
    affects: string[];
    editable: boolean;
    status: string;
    echo: boolean;
    dependsOn?: string[];
    invalidatedBy?: string;
  }>;
  assumptions: Array<{ id: string; label: string; value: string; source: string; confidence: string; editable: boolean }>;
  bans: Array<{ value: string; evidence: Array<{ answerId: string; quote: string }> }>;
  honesty: { domainSpecificity: string; redirect: boolean };
  scaling: ScalingPlan;
  conflicts: Array<{ id: string; topic: string; winner: string; loser: string; resolution: string; resolved: boolean; question?: string }>;
  precedenceOrder: string[];
      clarifyingQuestions: string[];
    tokens: VortexGraph['design']['tokens'];
    typography: VortexGraph['design']['typography'];
    layout: string[];
    material: string[];
    effects: string[];
    motion: string[];
    sound: string[];
    accessibility: string[];
    librarySelections?: VortexGraph['design']['librarySelections'];
    lockedAxes?: VortexGraph['design']['lockedAxes'];
    copyVoice?: VortexGraph['design']['copyVoice'];
    ranking: {
    brief: string;
    weights: Array<{ trait: string; delta: number }>;
    directions: Array<{ id: string; name: string; stylePackId: string; recommended: boolean } & DirectionRankingReason>;
    aestheticRanking: {
      brief: string;
      bans: string[];
      novelComposition: boolean;
      excludedCount: number;
      banLeakage: number;
      top: Array<{
        id: string;
        name: string;
        score: number;
        signalsFired: string[];
        traitsMatched: string[];
        closestStartingPoint: boolean;
        reason: RankingReason;
      }>;
    };
  };
  architectureHash: string;
  promptHash: string;
}

export function buildInferenceJson(graph: VortexGraph): InferenceJson {
  const directionResult = buildDirections(graph);
  const briefParts = [
    graph.sourceInput.idea,
    graph.answers.find((answer) => answer.id === 'build')?.text,
    graph.answers.find((answer) => answer.id === 'look')?.text,
    graph.answers.find((answer) => answer.id === 'antiVision')?.text,
  ].filter((value, index, list): value is string => Boolean(value && value.trim()) && list.indexOf(value) === index);
  const brief = briefParts.join('. ').trim() || graph.name.value;
  const bans = rankingBanTerms(graph);
  const ranked = rankAesthetics(brief, { bans, limit: 3 });
  const weights = Object.entries(graph.sourceInput.rankingWeights ?? {})
    .map(([trait, delta]) => ({ trait, delta: Number(delta) }))
    .filter((item) => Number.isFinite(item.delta) && item.delta !== 0)
    .sort((a, b) => a.trait.localeCompare(b.trait));
  const ranking: InferenceJson['ranking'] = {
    brief,
    weights,
    directions: directionResult.directions.map((direction) => ({
      id: direction.id,
      name: direction.name,
      stylePackId: direction.stylePackId,
      recommended: direction.recommended,
      ...direction.ranking,
    })),
    aestheticRanking: {
      brief,
      bans,
      novelComposition: ranked[0]?.novelComposition ?? false,
      excludedCount: ranked[0]?.reason.banFiltering.excludedCount ?? 0,
      banLeakage: ranked.reduce((sum, row) => sum + row.reason.banFiltering.leaked.length, 0),
      top: ranked.map((row) => ({
        id: row.option.id,
        name: row.option.name,
        score: row.score,
        signalsFired: row.signalsFired,
        traitsMatched: row.matchedTraits,
        closestStartingPoint: row.closestStartingPoint,
        reason: row.reason,
      })),
    },
  };
  return {
    version: 1,
    fidelity: graph.fidelity,
    ...(graph.modelLaneNotes?.length ? { modelLaneNotes: graph.modelLaneNotes } : {}),
    ...(graph.modelLaneRun ? { modelLaneRun: graph.modelLaneRun } : {}),
    classification: graph.classification,
    name: graph.name,
    domainPackIds: graph.domainPackIds,
    stylePackIds: graph.stylePackIds,
    stackRecipeId: graph.stackRecipeId,
    counts: {
      nodes: graph.nodes.length,
      nonEchoNodes: graph.nodes.filter((n) => !n.echo).length,
      assumptions: graph.assumptions.length,
      bans: graph.bans.length,
      signals: graph.signals.length,
    },
    signals: graph.signals.map((s) => ({ id: s.id, kind: s.kind, value: s.value, normalized: s.normalized, hardness: s.hardness, confidence: s.confidence, evidence: s.evidence })),
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      kind: n.kind,
      label: n.label,
      value: n.value,
      source: n.source,
      evidence: n.evidence,
      ...(n.packRule ? { packRule: n.packRule } : {}),
      confidence: n.confidence,
      affects: n.affects,
      editable: n.editable,
      status: n.status,
      echo: Boolean(n.echo),
      ...(n.dependsOn ? { dependsOn: n.dependsOn } : {}),
      ...(n.invalidatedBy ? { invalidatedBy: n.invalidatedBy } : {}),
    })),
    assumptions: graph.assumptions.map((n) => ({ id: n.id, label: n.label, value: n.value, source: n.source, confidence: n.confidence, editable: n.editable })),
    bans: graph.bans.map((b) => ({ value: b.value, evidence: b.evidence })),
    honesty: {
      domainSpecificity: graph.classification.genericFallback
        ? `no domain specificity claimed (${graph.classification.fallbackLabel})`
        : `domain pack: ${graph.domainPackIds.join(', ')}`,
      redirect: Boolean(graph.architecture.redirect?.length),
    },
    scaling: graph.scaling,
    conflicts: graph.conflicts,
    precedenceOrder: ['safety-legal', 'explicit-ban', 'explicit-want', 'timebox', 'domain-pack', 'style-pack', 'model', 'taste'],
    clarifyingQuestions: graph.clarifyingQuestions,
    tokens: graph.design.tokens,
    typography: graph.design.typography,
    layout: graph.design.layout,
    material: graph.design.material,
    effects: graph.design.effects,
    motion: graph.design.motion,
    sound: graph.design.sound,
    accessibility: graph.design.accessibility,
    ...(graph.design.copyVoice ? { copyVoice: graph.design.copyVoice } : {}),
    ...(graph.design.librarySelections?.length ? { librarySelections: graph.design.librarySelections } : {}),
    ...(graph.design.referenceSelections?.length ? { referenceSelections: graph.design.referenceSelections } : {}),
    ...(graph.design.referenceComposition ? { referenceComposition: graph.design.referenceComposition } : {}),
    ...(graph.design.lockedAxes?.length ? { lockedAxes: graph.design.lockedAxes } : {}),
    ...(graph.design.customComposition ? { customComposition: graph.design.customComposition } : {}),
    ...(graph.design.copyVoice ? { copyVoice: graph.design.copyVoice } : {}),
    ranking,
    architectureHash: graph.outputs?.architectureHash ?? '',
    promptHash: graph.outputs?.promptHash ?? '',
  };
}

export function renderInferenceJson(graph: VortexGraph): string {
  // Compact role pairs for reference selections stay machine-greppable while the rest of the JSON is indented.
  const json = JSON.stringify(buildInferenceJson(graph), null, 2);
  return `${json.replace(/"role": "(base|accent|colour-only|layout-only|type-only|material-only|motion-only|mood-only|mechanics-flow-only|reject|avoid)"/g, '"role":"$1"')}\n`;
}

function referencePackForGraph(graph: VortexGraph) {
  const d = graph.design;
  const token = (name: string, fallback: string) => d.tokens.find((item) => item.name === name)?.hex ?? fallback;
  const palette = {
    ground: token('ground', '#F4EFE6'),
    surface: token('surface', '#FFFDF8'),
    ink: token('ink', '#2A2520'),
    soft: token('soft', '#6B6058'),
    accent: token('accent', '#3F6B5E'),
    line: token('line', '#D8D2C6'),
  };
  const typeAt = (index: number, fallback: string) => d.typography[index]?.font ?? fallback;
  return buildReferencePack({
    title: graph.name.value,
    selections: (d.referenceSelections ?? [])
      .filter((item) => item.role !== 'reject' && item.role !== 'avoid')
      .map((item) => ({ id: item.id, role: item.role as Parameters<typeof buildReferencePack>[0]['selections'][number]['role'] })),
    palette,
    typography: { display: typeAt(0, 'Georgia'), body: typeAt(1, typeAt(0, 'system-ui')), label: typeAt(2, typeAt(1, 'IBM Plex Mono')) },
    material: d.material[0] ?? 'Warm paper',
  });
}

// ---------- Hash and all outputs ----------

export function architectureHashOf(graph: VortexGraph): string {
  return hashText(
    stableStringify({
      name: graph.name,
      classification: graph.classification,
      domainPackIds: graph.domainPackIds,
      stylePackIds: graph.stylePackIds,
      architecture: graph.architecture,
      design: graph.design,
      nodes: graph.nodes.map((n) => ({ id: n.id, kind: n.kind, value: n.value, source: n.source, status: n.status, packRule: n.packRule })),
    }),
  );
}

export function renderOutputs(graph: VortexGraph): { prompt: PromptGraph; outputs: VortexGraph['outputs'] } {
  const prompt = buildPromptGraph(graph);
  const promptMd = renderPromptText(prompt);
  const withPrompt: VortexGraph = { ...graph, prompt };
  const architectureMd = renderArchitectureMd(withPrompt);
  const designMd = renderDesignMd(withPrompt);
  const references = referencePackForGraph(withPrompt);
  const referencesMd = references.referencesMd;
  const referencesJson = references.referencesJson;
  const architectureHash = architectureHashOf(withPrompt);
  const promptHash = hashText(promptMd);
  const outputs = {
    architectureMd,
    designMd,
    promptMd,
    referencesMd,
    referencesJson,
    inferenceJson: renderInferenceJson({ ...withPrompt, outputs: { architectureMd, designMd, promptMd, referencesMd, referencesJson, inferenceJson: '', promptHash, architectureHash } }),
    promptHash,
    architectureHash,
  };
  return { prompt, outputs };
}

/** Plain-language plan summary for the app plan screen, read from the compiled graph. */
export function plainPlanOf(graph: VortexGraph): {
  whatItIs: string;
  coreLoop: string[];
  screens: string[];
  systems: string[];
  look: string;
  stack: string;
  outOfScope: string[];
  assumptions: Array<{ id: string; label: string; value: string; source: string }>;
} {
  const a = graph.architecture;
  const d = graph.design;
  return {
    whatItIs: a.thesis,
    coreLoop: a.coreLoop,
    screens: a.screens.map((s) => s.name),
    systems: a.systems.map((s) => s.name),
    look: `${d.aestheticName}. ${d.typography[0]?.font ?? 'system-ui'} type. ${d.paletteName}.`,
    stack: a.stack.choices.slice(0, 3).map((c) => c.name).join('; '),
    outOfScope: a.scope.later,
    assumptions: graph.assumptions.filter((n) => n.editable).map((n) => ({ id: n.id, label: n.label, value: n.value, source: n.source })),
  };
}

export function compileInputFromLegacy(
  idea: string,
  answers: Partial<Answers>,
  picks?: CompileInput['picks'],
  name?: { value?: string; status?: 'explicit' | 'suggested-accepted' | 'working-title' | 'skipped' },
): CompileInput {
  const nameValue = (name?.value ?? answers.name ?? '').trim();
  const merged: CompileInput['answers'] = {
    idea,
    build: idea,
    who: answers.who ?? '',
    features: answers.features ?? '',
    look: answers.look ?? '',
    success: answers.success ?? '',
    antiVision: answers.not ?? '',
    skill: answers.skill ?? '',
    time: answers.time ?? '',
    name: nameValue,
    anythingElseSpecific: answers.specifics ?? '',
  };
  return {
    idea,
    answers: merged,
    name: { value: nameValue, status: name?.status ?? (nameValue ? 'explicit' : 'working-title') },
    picks,
  };
}

void normalizeAnswers;
