// Inference graph builder, merge rules and provenance checks (delta 4 and 13).
// Explicit user intent beats domain pack, style pack, model and taste.
// Domain-pack and style-pack nodes need a pack rule id. Explicit nodes need an exact quote.
import type {
  ArchitectureGraph,
  CompileInput,
  DecisionNode,
  DesignGraph,
  Evidence,
  RawAnswer,
  Signal,
  VortexGraph,
} from './types.ts';
import { BLANK_DEFAULTS, extractSignals, normalizeAnswers, quoteIsGrounded } from './signals.ts';
import { classify } from './classify.ts';
import { genericScreensAndScope, redirectPlan } from './packs/domain/genericWebApp.ts';
import { learningGameScreensAndScope } from './packs/domain/learningGame.ts';
import { musicScreensAndScope } from './packs/domain/musicLibrary.ts';
import { bookingScreensAndScope } from './packs/domain/bookingService.ts';
import { campaignScreensAndScope } from './packs/domain/campaignOutreach.ts';
import { conflictNodes, detectConflicts, questionsFromConflicts } from './conflicts.ts';
import { node, slugify, titleCase, type NodeDraft, type PackContext } from './packs/domain/common.ts';
import { buildStylePack, chooseStylePack, SHIPPED_STYLE_PACK_IDS } from './packs/style/index.ts';
import { renderOutputs } from './render.ts';
import { applyScalingToArchitecture, applyScalingToNodes, buildScalingPlan } from './scaling.ts';
import { buildReferenceRecords, composeReferenceRoles, type ReferenceRole } from '../designLibrary/slice3References.ts';
import { applyPaletteColors, applyPaletteInput } from './palette.ts';
import { PALETTE_ROLES, limitedPaletteMode, normalizeHex, palettePresetById, repairContrast, type PaletteColors, type PaletteRole } from '../designLibrary/slice4Palettes.ts';
import { lockedPaletteChoice, transformSpecifics, type SpecificKind } from '../designLibrary/closing.ts';
import { applyLockedLibrarySelections } from './libraryCompile.ts';

function firstSignal(signals: Signal[], prefix: string, kind?: Signal['kind']): Signal | undefined {
  return signals.find((s) => s.normalized.startsWith(prefix) && (!kind || s.kind === kind));
}

function signalEvidence(signals: Signal[], prefix: string, kind?: Signal['kind']): Evidence | null {
  return firstSignal(signals, prefix, kind)?.evidence[0] ?? null;
}

function answerText(answers: RawAnswer[], id: RawAnswer['id']): string {
  return answers.find((a) => a.id === id)?.text ?? '';
}

function deriveWorkingTitle(answers: RawAnswer[], domainPack: string, pixel: boolean): string {
  const idea = answerText(answers, 'build') || BLANK_DEFAULTS.build;
  if (domainPack === 'learning-game') return pixel ? 'Crystal Quest Academy' : 'Quest Academy';
  const words = idea.replace(/^(a|an|the)\s+/i, '').split(/\s+/).slice(0, 4).join(' ');
  return titleCase(words) || 'New Project';
}

function workingAssumptionValue(signals: Signal[], name: string): string {
  const named = signals.find((s) => s.kind === 'reference' && !/example/i.test(s.normalized));
  if (!named) return 'No named reference in the answers; use the domain pack defaults only.';
  if (named.value.toLowerCase() === 'krillion') {
    return `Take short joyful quests, a friendly guide character, instant celebration and visible progress growth (editable assumption for ${named.value}; its traits were not supplied). If the user later supplies ${named.value} traits or images, replace this assumption and rerun only affected design and loop nodes. Do not invent facts about ${named.value} and do not copy its assets, characters, music or layouts.`;
  }
  void name;
  return `Treat ${named.value} as a ${named.evidence[0]?.quote ? 'named reference' : 'reference'} only: its traits were not supplied, so adapt mood and craft from an editable assumption and never copy its assets, characters, music, logos or layouts.`;
}

function buildContext(answers: RawAnswer[], signals: Signal[], timebox: string, skill: string, workingTitle: string): PackContext {
  return {
    signals,
    answers,
    timebox,
    skill,
    subjects: signals.filter((s) => s.kind === 'subject').map((s) => s.value),
    additive: Boolean(firstSignal(signals, 'reward:additive-only')),
    noPunishment: Boolean(firstSignal(signals, 'ban:punishment')),
    noFiller: Boolean(firstSignal(signals, 'ban:filler')) || /\b(filler|placeholder)\b/i.test(answerText(answers, 'antiVision')),
    sharing: Boolean(firstSignal(signals, 'sharing:seed-link')),
    localSave: Boolean(firstSignal(signals, 'data:local-save')),
    responsiveBrowser: Boolean(firstSignal(signals, 'platform:browser-responsive')),
    pixel: Boolean(firstSignal(signals, 'style:pixel-16bit', 'style')),
    workingTitle,
    banPayments: signals.some((s) => s.kind === 'ban' && /\b(payments?|cards?|checkout|stripe|deposits?)\b/i.test(s.value)),
    shortTimebox: /one hour|1 hour|an hour/i.test(timebox),
  };
}

function explicitNodes(answers: RawAnswer[], signals: Signal[]): DecisionNode[] {
  const out: DecisionNode[] = [];
  const add = (draft: NodeDraft) => {
    const created = node(draft);
    out.push(created);
  };
  const buildQuote = signalEvidence(signals, 'domain:learning', 'intent') ?? { answerId: 'build' as const, quote: answerText(answers, 'build') || BLANK_DEFAULTS.build };

  if (firstSignal(signals, 'product-shape:game', 'intent') || firstSignal(signals, 'domain:learning', 'intent')) {
    add({ id: 'intent.learning-game', kind: 'intent', label: 'Learning game intent', value: 'A video game that teaches hard subjects easily and keeps study fun and low-friction.', source: 'explicit', evidence: buildQuote, confidence: 'high', affects: ['classification', 'core-loop', 'screens'] });
  } else if (firstSignal(signals, 'domain:music-library', 'intent')) {
    add({ id: 'intent.music-library', kind: 'intent', label: 'Music library intent', value: 'A local-first music library built from the person\'s own audio files: honest metadata, fingerprint dedupe, quality truth and gapless playback.', source: 'explicit', evidence: firstSignal(signals, 'domain:music-library', 'intent')!.evidence[0], confidence: 'high', affects: ['classification', 'core-loop', 'screens'] });
  } else if (firstSignal(signals, 'domain:booking-service', 'intent')) {
    add({ id: 'intent.booking-service', kind: 'intent', label: 'Booking service intent', value: 'A single-shop booking service with timezone-correct availability, a conflict guard and clear policy terms.', source: 'explicit', evidence: firstSignal(signals, 'domain:booking-service', 'intent')!.evidence[0], confidence: 'high', affects: ['classification', 'core-loop', 'screens'] });
  } else {
    add({ id: 'intent.primary', kind: 'intent', label: 'Primary intent', value: answerText(answers, 'build') || BLANK_DEFAULTS.build, source: answerText(answers, 'build') ? 'explicit' : 'default', evidence: { answerId: 'build', quote: answerText(answers, 'build') || BLANK_DEFAULTS.build }, confidence: answerText(answers, 'build') ? 'high' : 'low', affects: ['classification', 'screens'], status: answerText(answers, 'build') ? 'accepted' : 'assumption' });
  }

  if (firstSignal(signals, 'reward:additive-only') || firstSignal(signals, 'ban:punishment')) {
    add({ id: 'reward.additive-only', kind: 'mechanic', label: 'Additive-only rewards', value: 'Correct answers and effort add coins, stars and unlocks. Wrong answers never remove currency, lives, streaks or progress.', source: 'explicit', evidence: signalEvidence(signals, 'reward:additive-only') ?? signalEvidence(signals, 'ban:punishment') ?? buildQuote, confidence: 'high', affects: ['economy', 'screens.feedback', 'algorithm.mastery', 'acceptance'], echo: false });
  }
  const punishment = firstSignal(signals, 'ban:punishment');
  if (punishment) {
    add({ id: 'ban.punishment', kind: 'ban', label: 'No punishment ban', value: 'No lives lost, no streak loss, no score subtraction, no shame screens, no locked-out learner. A wrong answer gives a hint, a smaller step and an effort reward.', source: 'explicit', evidence: punishment.evidence[0], confidence: 'high', affects: ['economy', 'screens.feedback', 'tests'] });
  }
  const filler = firstSignal(signals, 'ban:filler');
  if (filler || answerText(answers, 'antiVision')) {
    add({ id: 'ban.filler', kind: 'ban', label: 'No filler ban', value: 'No filler, no placeholder lessons or screens, no invented stats or fake progress. Every line earns its place.', source: 'explicit', evidence: filler?.evidence[0] ?? { answerId: 'antiVision', quote: answerText(answers, 'antiVision') }, confidence: 'high', affects: ['content', 'anti-slop', 'tests'] });
  }
  const segments = firstSignal(signals, 'session:short-segments');
  if (segments) {
    add({ id: 'session.short-segments', kind: 'requirement', label: 'Small study segments', value: 'One quest is 3 to 7 minutes, built from 30 to 90 second micro-steps. The player can stop after any question and resume at the exact question with rewards preserved.', source: 'explicit', evidence: segments.evidence[0], confidence: 'high', affects: ['core-loop', 'save', 'edge-cases', 'acceptance'] });
  }
  const paymentBan = signals.find((s) => s.kind === 'ban' && /\b(payments?|cards?|checkout|stripe|deposits?)\b/i.test(s.value));
  if (paymentBan) {
    add({ id: 'ban.payments', kind: 'ban', label: 'No payments ban', value: 'No payments: no payment provider, no checkout, no card fields and no payment records. Price is information only.', source: 'explicit', evidence: paymentBan.evidence[0], confidence: 'high', affects: ['scope', 'screens', 'tests'] });
  }
  for (const ban of signals.filter((s) => s.kind === 'ban' && !/\b(payments?|cards?|checkout|stripe|deposits?)\b/i.test(s.value))) {
    const id = `ban.${slugify(ban.value).slice(0, 32)}`;
    if (ban.normalized === 'ban:punishment' || ban.normalized === 'ban:filler') continue;
    if (out.some((item) => item.id === id)) continue;
    add({ id, kind: 'ban', label: `User ban: ${ban.value.slice(0, 60)}`, value: `Never include: ${ban.value}.`, source: 'explicit', evidence: ban.evidence[0], confidence: 'high', affects: ['anti-slop', 'tests'] });
  }
  const share = firstSignal(signals, 'sharing:seed-link');
  if (share) {
    add({ id: 'share.seed-link', kind: 'requirement', label: 'Share with friends', value: 'Deterministic share link or code encodes subject, quest and seed; same initial quest for a friend; no account; no private progress in the link.', source: 'explicit', evidence: share.evidence[0], confidence: 'high', affects: ['share', 'scope', 'acceptance'] });
  }
  const theme = firstSignal(signals, 'sound:theme');
  if (theme) {
    add({ id: 'sound.theme', kind: 'requirement', label: 'Catchy original theme', value: 'Original synthesized theme tune with unlockable layers; no copied melodies; mute always reachable.', source: 'explicit', evidence: theme.evidence[0], confidence: 'high', affects: ['design.sound', 'screens.settings'] });
  }
  const platform = firstSignal(signals, 'platform:browser-responsive') ?? firstSignal(signals, 'platform:', 'platform');
  if (platform) {
    add({ id: 'platform.browser', kind: 'constraint', label: 'Platform from the final specifics', value: platform.value, source: 'explicit', evidence: platform.evidence[0], confidence: 'high', affects: ['stack', 'design.layout'] });
  }
  const localSave = firstSignal(signals, 'data:local-save');
  if (localSave) {
    add({ id: 'data.local-save', kind: 'constraint', label: 'Device-local data', value: 'Data saved on this device to start; no accounts in version one; export/import available.', source: 'explicit', evidence: localSave.evidence[0], confidence: 'high', affects: ['stack', 'save'] });
  }
  const timebox = firstSignal(signals, 'timebox:');
  add({ id: 'timebox.primary', kind: 'constraint', label: 'Timebox', value: timebox?.value ?? BLANK_DEFAULTS.time, source: timebox ? 'explicit' : 'default', evidence: timebox?.evidence[0] ?? { answerId: 'time', quote: BLANK_DEFAULTS.time }, confidence: timebox ? 'high' : 'low', affects: ['scope', 'checkpoints'], status: timebox ? 'accepted' : 'assumption' });
  const skill = firstSignal(signals, 'skill:');
  add({ id: 'skill.level', kind: 'constraint', label: 'Builder skill level', value: skill?.value ?? BLANK_DEFAULTS.skill, source: skill ? 'explicit' : 'default', evidence: skill?.evidence[0] ?? { answerId: 'skill', quote: BLANK_DEFAULTS.skill }, confidence: skill ? 'high' : 'low', affects: ['stack', 'scope', 'ux'], status: skill ? 'accepted' : 'assumption' });

  for (const ref of signals.filter((s) => s.kind === 'reference' && !/named-example/.test(s.normalized))) {
    add({ id: `reference.${slugify(ref.value)}`, kind: 'requirement', label: `Named reference: ${ref.value}`, value: `${ref.value} was named by the user as a reference. Traits were not supplied, so they stay unknown and the prompt keeps the name with a labeled editable assumption. Do not invent facts about ${ref.value} and do not copy its assets, characters, music, logos or layouts.`, source: 'explicit', evidence: ref.evidence[0], confidence: 'medium', affects: ['design.references', 'phase0', 'assumptions'] });
    add({ id: `assumption.reference.${slugify(ref.value)}`, kind: 'assumption', label: `Assumption for ${ref.value}`, value: workingAssumptionValue([ref], ref.value), source: 'default', evidence: ref.evidence[0], confidence: 'low', affects: ['design.references', 'core-loop'], status: 'assumption' });
  }

  // Evidence-only echo nodes: they quote answers for Phase 0 and never count as inference.
  add({ id: 'answer.user', kind: 'intent', label: 'Who it is for', value: answerText(answers, 'who') || BLANK_DEFAULTS.who, source: answerText(answers, 'who') ? 'explicit' : 'default', evidence: { answerId: 'who', quote: answerText(answers, 'who') || BLANK_DEFAULTS.who }, confidence: 'high', affects: ['phase0'], echo: true });
  add({ id: 'answer.success', kind: 'intent', label: 'Success as stated', value: answerText(answers, 'success') || BLANK_DEFAULTS.success, source: answerText(answers, 'success') ? 'explicit' : 'default', evidence: { answerId: 'success', quote: answerText(answers, 'success') || BLANK_DEFAULTS.success }, confidence: 'high', affects: ['phase0'], echo: true });
  return out;
}

function styleNodes(design: DesignGraph, styled: boolean): DecisionNode[] {
  const source = styled ? 'style-pack' : 'default';
  const rule = (id: string) => `${design.packId}:${id}`;
  const hex = design.tokens.map((t) => `${t.name} ${t.hex}`).join(', ');
  return [
    node({ id: 'style.pack', kind: 'design', label: 'Style pack', value: `${design.aestheticName}: ${design.aestheticSummary}`, source, packRule: rule('aesthetic'), affects: ['design', 'screens'], echo: false }),
    node({ id: 'style.tokens', kind: 'design', label: 'Palette tokens', value: hex, source, packRule: rule('tokens'), affects: ['design.tokens', 'screens'], echo: false }),
    node({ id: 'style.contrast', kind: 'design', label: 'Contrast pairs', value: design.contrastPairs.map((p) => `${p.pair} ${p.ratio}`).join('; '), source, packRule: rule('contrast'), affects: ['design.tokens', 'accessibility'], echo: false }),
    node({ id: 'style.typography', kind: 'design', label: 'Typography roles', value: design.typography.map((t) => `${t.role}: ${t.font} (${t.licence})`).join('; '), source, packRule: rule('typography'), affects: ['design.typography'], echo: false }),
    node({ id: 'style.layout', kind: 'design', label: 'Layout and targets', value: design.layout.join(' '), source, packRule: rule('layout'), affects: ['design.layout', 'screens'], echo: false }),
    node({ id: 'style.rendering', kind: 'design', label: 'Rendering and material', value: [...design.rendering, ...design.material].join(' '), source, packRule: rule('rendering'), affects: ['design.material', 'design.effects'], echo: false }),
    node({ id: 'style.motion', kind: 'design', label: 'Motion', value: design.motion.join(' '), source, packRule: rule('motion'), affects: ['design.motion'], echo: false }),
    node({ id: 'style.sound', kind: 'design', label: 'Sound', value: design.sound.join(' '), source, packRule: rule('sound'), affects: ['design.sound'], echo: false }),
    node({ id: 'style.bans', kind: 'design', label: 'Style bans', value: design.bans.join(' '), source, packRule: rule('bans'), affects: ['lint', 'anti-slop'], echo: false }),
  ];
}

function styleExplicitNodes(signals: Signal[], design: DesignGraph, answers: RawAnswer[]): DecisionNode[] {
  const out: DecisionNode[] = [];
  const pixel = firstSignal(signals, 'style:pixel-16bit', 'style');
  if (pixel) {
    out.push(node({ id: 'look.pixel-16bit', kind: 'style', label: 'Explicit pixel 16-bit look', value: 'Simple pixel art at Super Nintendo or Sega Genesis peak: pixel tiles and sprites, limited palette, chunky HUD, pixel display type with readable body, frame-stepped motion, chiptune sound.', source: 'explicit', evidence: pixel.evidence[0], affects: ['design', 'style.pack'], echo: false }));
  }
  const mood = firstSignal(signals, 'mood:happy');
  if (design.packId !== 'pixel-16bit' && design.packId !== 'default-clean' && !out.some((n) => n.id === `look.${design.packId}`)) {
    const selection = chooseStylePack(answers);
    if (selection.packId === design.packId && selection.quote && selection.answerId) {
      out.push(node({ id: `look.${design.packId}`, kind: 'style', label: `Explicit look: ${design.aestheticName}`, value: `${design.aestheticName}: ${design.traits.join(', ')}.`, source: 'explicit', evidence: { answerId: selection.answerId as RawAnswer['id'], quote: selection.quote }, affects: ['design', 'style.pack'], echo: false }));
    }
  }
  if (design.packId === 'pixel-16bit') {
    out.push(node({ id: 'assumption.mood', kind: 'assumption', label: 'Default visual mood (not user intent)', value: 'Visual mood default: an original 16-bit cavern kingdom of deep teal, purple stone, amber light, red banners, glowing crystals and friendly monsters, in the spirit of a late-game Super Mario World world such as Valley of Bowser. This specific mood is a default assumption, not a user answer. Alternatives offered in readback: bright meadow kingdom, sky observatory, undersea grotto. Adapt mood and craft only. Never copy Nintendo characters, sprites, music, logos, maps or level layouts.', source: 'default', evidence: mood?.evidence[0], confidence: 'low', affects: ['design.tokens', 'design.references'], status: 'assumption', dependsOn: ['look.pixel-16bit'] }));
  }
  return out;
}

const SPECIFIC_NODE_KIND: Record<SpecificKind, DecisionNode['kind']> = {
  requirement: 'requirement',
  constraint: 'constraint',
  screen: 'screen',
  entity: 'entity',
  'edge-case': 'constraint',
  test: 'requirement',
  'non-goal': 'ban',
  parked: 'assumption',
};

/** One shared specifics pipeline: raw dump -> typed decision nodes and parked assumptions with exact evidence. */
function specificsNodes(answers: RawAnswer[]): DecisionNode[] {
  const raw = answerText(answers, 'anythingElseSpecific').trim();
  if (!raw || /^nothing else\.?$/i.test(raw)) return [];
  const tx = transformSpecifics(raw, { antiVision: answerText(answers, 'antiVision') });
  return tx.items.map((item, index) =>
    node({
      id: `specifics.item.${index + 1}.${slugify(item.value).slice(0, 32)}`,
      kind: SPECIFIC_NODE_KIND[item.kind],
      label: item.kind === 'parked' ? 'Parked specifics item' : item.kind === 'edge-case' ? 'Specific edge case' : item.kind === 'test' ? 'Specific acceptance test' : item.kind === 'non-goal' ? 'Specific non-goal' : `Specific ${item.kind}`,
      // Keep each node's own content; only parked/conflict items carry the resolution reason to avoid repeated padding.
      value: item.kind === 'parked' ? `${item.value}. ${item.reason}` : item.value,
      source: 'explicit',
      evidence: { answerId: 'anythingElseSpecific', quote: item.quote },
      confidence: item.kind === 'parked' ? 'medium' : 'high',
      affects: item.affectedStages,
      status: item.kind === 'parked' ? 'assumption' : 'accepted',
      echo: false,
    }),
  );
}

function nameNode(answers: RawAnswer[], nameValue: string, provenance: VortexGraph['name']['provenance']): DecisionNode {
  const typed = answerText(answers, 'name');
  if (typed) {
    return node({ id: 'name.primary', kind: 'constraint', label: 'Product name', value: typed, source: 'explicit', evidence: { answerId: 'name', quote: typed }, affects: ['title', 'screens.title', 'share', 'slug'] });
  }
  void provenance;
  return node({ id: 'name.working-title', kind: 'assumption', label: 'Working title (editable assumption)', value: nameValue, source: 'default', evidence: { answerId: 'name', quote: '' }, confidence: 'low', affects: ['title', 'screens.title', 'share', 'slug'], status: 'assumption' });
}

/** Validate provenance: exact-quote evidence for explicit nodes, pack rule for derived nodes. */
export function provenanceProblems(nodes: DecisionNode[], answers: RawAnswer[]): string[] {
  const problems: string[] = [];
  for (const item of nodes) {
    if (!item.source) problems.push(`${item.id}: node has no provenance source`);
    if (item.source === 'explicit') {
      if (!item.evidence.length) {
        problems.push(`${item.id}: explicit node has no evidence quote`);
      } else {
        for (const ev of item.evidence) {
          if (ev.quote && !quoteIsGrounded(ev.quote, ev.answerId, answers)) problems.push(`${item.id}: quote is not an exact substring of answer "${ev.answerId}"`);
        }
      }
    } else if (item.source === 'domain-pack' || item.source === 'style-pack') {
      if (!item.packRule) problems.push(`${item.id}: ${item.source} node has no pack rule id`);
    }
    if (item.status === 'accepted' && item.source !== 'explicit' && item.confidence === 'low' && !item.packRule) {
      problems.push(`${item.id}: low-confidence node must carry an assumption or pack rule`);
    }
  }
  return problems;
}

export function buildGraph(input: CompileInput): VortexGraph {
  const answers = normalizeAnswers(input);
  const signals = extractSignals(answers);
  const classification = classify(answers, signals);
  const pixel = classification.stylePackIds.includes('pixel-16bit');
  const oneDay = /one day|one hour/i.test(answerText(answers, 'time') || '');
  const timebox = firstSignal(signals, 'timebox:')?.value ?? BLANK_DEFAULTS.time;
  const skill = firstSignal(signals, 'skill:')?.value ?? BLANK_DEFAULTS.skill;
  const workingTitle = deriveWorkingTitle(answers, classification.domainPackIds[0], pixel);
  const ctx = buildContext(answers, signals, timebox, skill, workingTitle);
  const edits = input.edits ?? {};

  // Name resolution: explicit > accepted suggestion > skipped/working title.
  const typedName = answerText(answers, 'name');
  const requestedNameStatus = input.name?.status;
  const nameValue = edits['name.working-title'] || typedName || workingTitle;
  const nameProvenance: VortexGraph['name']['provenance'] = typedName
    ? (requestedNameStatus === 'suggested-accepted' ? 'suggested-accepted' : 'explicit')
    : requestedNameStatus === 'skipped'
      ? 'skipped'
      : 'working-title';
  if (nameValue !== workingTitle) ctx.workingTitle = nameValue;

  // Pack-specific scope edits: promoting a labelled starter pack is content-only.
  const promoteConsulting = /full|restore|promote/i.test(edits['assumption.consulting-starter'] ?? '');
  const buildCtx: PackContext = { ...ctx, workingTitle: nameValue, promoteConsulting };

  let architecture: ArchitectureGraph;
  let packNodes: DecisionNode[];
  const ideaText = answerText(answers, 'build') || BLANK_DEFAULTS.build;
  if (classification.shape === 'non-software') {
    const built = redirectPlan(buildCtx, ideaText);
    architecture = built.architecture;
    packNodes = built.draftNodes;
  } else if (classification.domainPackIds[0] === 'learning-game') {
    const built = learningGameScreensAndScope(buildCtx);
    architecture = built.architecture;
    packNodes = built.draftNodes;
  } else if (classification.domainPackIds[0] === 'music-library') {
    const built = musicScreensAndScope(buildCtx, ideaText);
    architecture = built.architecture;
    packNodes = built.draftNodes;
  } else if (classification.domainPackIds[0] === 'booking-service') {
    const built = bookingScreensAndScope(buildCtx, ideaText);
    architecture = built.architecture;
    packNodes = built.draftNodes;
  } else if (classification.domainPackIds[0] === 'campaign-outreach') {
    const built = campaignScreensAndScope(buildCtx, ideaText);
    architecture = built.architecture;
    packNodes = built.draftNodes;
  } else {
    const built = genericScreensAndScope(buildCtx, ideaText);
    architecture = built.architecture;
    if (input.picks?.cardName) architecture.thesis = `${architecture.thesis}`;
    architecture = { ...architecture, productName: nameValue, titleSlug: slugify(nameValue), thesis: architecture.thesis.replace(/^[^:]+:/, `${nameValue}:`) };
    packNodes = built.draftNodes;
  }
  architecture.productName = nameValue;
  architecture.titleSlug = slugify(nameValue);
  architecture.titleProvenance = typedName ? 'explicit' : 'working-title';

  // Scaling label comes from the domain pack plus explicit user words (Jatin's multi-user note).
  const scaling = buildScalingPlan({ text: [ideaText, ...answers.map((a) => a.text)].join('. '), domainPack: classification.domainPackIds[0] ?? 'generic-web-app', shape: classification.shape });
  architecture = applyScalingToArchitecture(architecture, scaling, classification.domainPackIds[0] ?? 'generic-web-app');
  packNodes = applyScalingToNodes(packNodes, scaling);

  // A picked direction overrides the detected style pack when it is a shipped pack.
  const pickedStyle = input.stylePackId && SHIPPED_STYLE_PACK_IDS.includes(input.stylePackId) ? input.stylePackId : null;
  const styleId = pickedStyle ?? classification.stylePackIds[0] ?? 'default-clean';
  let design: DesignGraph = buildStylePack(styleId, input.picks, input.picks?.cardName);
  const lockedPalette = input.picks?.paletteId
    ? lockedPaletteChoice({
        id: input.picks.paletteId,
        name: design.paletteName,
        mood: [design.paletteName, design.picks.paletteName, design.paletteMode ?? ''].join(' '),
        hexes: design.tokens.map((token) => token.hex),
      })
    : null;
  const lockedPicks = [
    ...(lockedPalette ? [lockedPalette.id] : []),
    ...(input.picks?.fontId ? [`typography:${input.picks.fontId}`] : []),
    ...(input.picks?.materialName ? [`material:${slugify(input.picks.materialName)}`] : []),
  ];
  design = { ...design, banned: [...design.bans], locked: lockedPicks };
  const subjectCount = signals.filter((s) => s.kind === 'subject').length;
  const resolved = detectConflicts({ signals, answers, domainPackId: classification.domainPackIds[0], stylePackId: design.packId, shape: classification.shape, timebox, design, subjectCount });
  const conflicts = resolved.conflicts;
  design = { ...resolved.design, conflicts: [...resolved.conflicts], banned: [...resolved.design.bans] };
  // Explicit palette input (custom hex, described words or image pixels) applies after style bans.
  const paletteProvided = Boolean(input.paletteInput && classification.shape !== 'non-software');
  if (paletteProvided && input.paletteInput) {
    design = applyPaletteInput(design, input.paletteInput);
    design = {
      ...design,
      provenance: [
        ...design.provenance,
        { id: `palette-input:${design.paletteMode ?? 'custom'}`, label: 'Palette input', source: 'user-edit', detail: design.paletteName },
      ],
    };
  }
  // Slice 4: palette studio preset or explicit role colours; locked roles are never changed by repair.
  let studioColors: PaletteColors | null = null;
  let studioLabel = input.paletteStudioLabel || 'Custom palette';
  let studioMode: DesignGraph['paletteMode'] = (input.paletteStudioMode as DesignGraph['paletteMode']) || 'custom';
  let studioSource = studioLabel;
  if (input.palettePresetId) {
    const preset = palettePresetById(input.palettePresetId);
    if (preset) {
      studioColors = { ...preset.colors };
      studioLabel = preset.name;
      studioMode = 'preset';
      studioSource = `palette preset ${preset.id}`;
      if (!input.paletteStudioLabel || input.paletteStudioLabel === preset.name) studioLabel = preset.name;
    }
  }
  if (input.paletteColors) {
    const supplied: Partial<PaletteColors> = {};
    for (const role of PALETTE_ROLES) {
      const normalized = normalizeHex(input.paletteColors[role] ?? '');
      if (normalized) supplied[role] = normalized;
    }
    if (PALETTE_ROLES.every((role) => supplied[role])) studioColors = supplied as PaletteColors;
  }
  if (studioColors) {
    const lockedRoles = (input.paletteLockedRoles ?? []).filter((role): role is PaletteRole => (PALETTE_ROLES as readonly string[]).includes(role));
    let repair = repairContrast(studioColors, lockedRoles);
    let studioLimited = false;
    let limitNote = '';
    let finalColors = repair.colors;
    if (input.paletteLimited) {
      const limited = limitedPaletteMode(studioColors, 3, lockedRoles);
      if (limited.ok) {
        finalColors = limited.colors;
        repair = limited.repair;
        studioLimited = true;
      } else {
        limitNote = limited.message;
      }
    }
    design = applyPaletteColors(design, finalColors, studioMode, studioLabel, studioSource);
    design = {
      ...design,
      paletteStudio: {
        label: studioLabel,
        mode: studioMode ?? 'custom',
        harmony: input.paletteHarmony,
        limited: studioLimited,
        limitNote: limitNote || undefined,
        lockedRoles,
        changedRoles: repair.changedRoles,
        repairNote: limitNote ? `${repair.message} ${limitNote}` : repair.message,
      },
      provenance: [
        ...design.provenance,
        { id: `palette-studio:${studioMode ?? 'custom'}`, label: 'Palette studio', source: 'user-edit', detail: studioLabel },
      ],
    };
  }
  // Slice 2: selected and locked library options compile into state, provenance and prompt.
  const librarySelections = (input.librarySelections ?? [])
    .filter((item) => item && typeof item.id === 'string' && item.id.trim() && typeof item.name === 'string' && item.name.trim() && typeof item.trait === 'string' && item.trait.trim())
    .slice(0, 24)
    .map((item) => ({
      id: item.id.trim(),
      name: item.name.trim(),
      category: typeof item.category === 'string' ? item.category : 'library',
      trait: item.trait.trim(),
      locked: Boolean(item.locked),
      ...(Array.isArray((item as { overrideTokens?: unknown }).overrideTokens)
        ? { overrideTokens: ((item as { overrideTokens?: unknown[] }).overrideTokens ?? []).filter((line): line is string => typeof line === 'string') }
        : {}),
    }));
  design = {
    ...design,
    selected: [...new Set([...design.selected, ...librarySelections.map((item) => item.id)])],
    locked: [...new Set([...design.locked, ...librarySelections.filter((item) => item.locked).map((item) => item.id)])],
    provenance: [
      ...design.provenance,
      ...librarySelections.map((item) => ({ id: item.id, label: item.category, source: 'user-edit' as const, detail: item.name })),
    ],
    librarySelections,
  };
  // Slice 3: reference selections and base/accent/reject roles feed composition and prompt.
  const referenceRecords = [
    ...buildReferenceRecords(),
    ...(input.customReferences ?? []).filter((record) => record && typeof record.id === 'string' && typeof record.name === 'string' && record.category === 'references'),
  ];
  const referenceRecordById = new Map(referenceRecords.map((record) => [record.id, record]));
  const referenceSelectionsInput = (input.referenceSelections ?? [])
    .filter((item) => item && typeof item.id === 'string' && item.id.trim() && typeof item.role === 'string' && item.role.trim())
    .slice(0, 12)
    .map((item) => ({ id: item.id.trim(), role: item.role.trim() as ReferenceRole }));
  const referenceComposition = composeReferenceRoles(referenceSelectionsInput, referenceRecords);
  // Design-flow guard: if a reference's recorded colour tokens are near black, do not pass them off
  // as an extracted palette. Label extraction as unavailable so the user's palette stays authoritative.
  if (input.customComposition) {
    const colourLines = referenceComposition.fields.colour ?? [];
    const darkHexes = colourLines.join(' ').match(/#[0-9a-fA-F]{6}/g) ?? [];
    const nearBlack = darkHexes.filter((hex) => {
      const r = parseInt(hex.slice(1, 3), 16); const g = parseInt(hex.slice(3, 5), 16); const b = parseInt(hex.slice(5, 7), 16);
      return Math.max(r, g, b) < 28;
    });
    if (darkHexes.length >= 3 && nearBlack.length >= Math.ceil(darkHexes.length / 2)) {
      referenceComposition.fields.colour = ['Extraction unavailable: this reference has near-black colour tokens, so no palette is derived from it.'];
      referenceComposition.tokens = referenceComposition.tokens.filter((token) => !/^(ground|ink|soft|accent|line):/i.test(token));
    }
  }
  const referenceSelections = referenceSelectionsInput.map((item) => {
    const record = referenceRecordById.get(item.id);
    return {
      id: item.id,
      name: record?.name ?? item.id,
      role: item.role,
      exportable: Boolean(record?.exportable),
      rightsClass: record?.rightsClass ?? 'unknown',
    };
  });
  design = {
    ...design,
    referenceSelections,
    referenceComposition: {
      fields: referenceComposition.fields,
      weights: referenceComposition.weights,
      reject: referenceComposition.reject,
      avoid: referenceComposition.avoid,
      tokens: referenceComposition.tokens,
      baseId: referenceComposition.base?.id,
      accentId: referenceComposition.accent?.id,
      presetIdentityRequired: false,
    },
  };
  // Explicit typography from the brief wins over the labelled default style. Deep style
  // packs keep their own named type; this covers a brief that names its fonts directly.
  let explicitTypographyNode: DecisionNode | null = null;
  if (design.packId === 'default-clean') {
    const fontAnswer = answers.find((a) => a.id !== 'name' && /\bInter(?: Variable)?\b/i.test(a.text) && /\bIBM Plex Mono\b/i.test(a.text));
    if (fontAnswer) {
      const interName = /\bInter Variable\b/i.test(fontAnswer.text) ? 'Inter Variable' : 'Inter';
      design = {
        ...design,
        typography: [
          { role: 'Display', font: interName, licence: 'SIL Open Font License', usage: 'Headings and screen titles; weight 600 or 700, minimum 26px, tight tracking.', fallback: 'system-ui, sans-serif' },
          { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Labels, counts and small meta text at 12px or larger; never body copy.', fallback: 'ui-monospace, monospace' },
          { role: 'Body', font: interName, licence: 'SIL Open Font License', usage: 'Body copy at 16px or larger, line height 1.5.', fallback: 'system-ui, sans-serif' },
        ],
      };
      explicitTypographyNode = node({
        id: 'design.typography',
        kind: 'design',
        label: 'Explicit typography from the brief',
        value: `${interName} for headings and body, IBM Plex Mono for labels and counts.`,
        source: 'explicit',
        evidence: { answerId: fontAnswer.id, quote: fontAnswer.text },
        affects: ['design.typography'],
        echo: false,
      });
    }
  }
  if (design.packId === 'default-clean' && (paletteProvided || explicitTypographyNode)) {
    const fontNames = [...new Set(design.typography.map((t) => t.font))].join(' + ');
    design = {
      ...design,
      aestheticName: 'Labelled default style with explicit palette and type',
      aestheticSummary: `Default-clean layout and motion with the brief's own palette input (${design.paletteName}) and typography (${fontNames}). No shipped style pack matched; this is a labelled default, not a claimed style pack match.`,
    };
  }
  // Section 16: a novel composition brings its own composed base instead of borrowing a
  // canonical style pack identity. Explicit palette input still wins over the composed palette.
  if (input.customComposition?.novelComposition && input.customComposition.composedBase) {
    const cb = input.customComposition.composedBase;
    design = {
      ...design,
      packId: 'novel-composition',
      packVersion: 1,
      fallbackLabel: `Novel composition — closest starting suggestion only: ${cb.startingSuggestion}`,
      aestheticId: 'novel-composition',
      aestheticName: cb.aestheticName,
      aestheticSummary: `Composed base built from ${cb.paletteSource}. Axis sources: ${cb.axisSources ? Object.entries(cb.axisSources).map(([axis, source]) => `${axis}: ${source}`).join('; ') : 'composed axes'}. Closest starting suggestion only: ${cb.startingSuggestion}.`,
      ...(paletteProvided ? {} : {
        paletteName: cb.paletteName,
        tokens: cb.tokens,
        paletteProvenance: cb.tokens.map((token) => ({ name: token.name, hex: token.hex, provenance: 'explicit' as const, source: cb.paletteSource })),
      }),
      typography: cb.typography,
      layout: cb.layout,
      material: cb.material,
      motion: cb.motion,
      effects: cb.effects,
      rendering: [
        `Novel composed base: palette from ${cb.paletteSource}; axis sources: ${cb.axisSources ? Object.entries(cb.axisSources).map(([axis, source]) => `${axis}: ${source}`).join('; ') : 'composed axes'}. Closest starting suggestion only: ${cb.startingSuggestion}.`,
        ...design.rendering,
      ],
      picks: {
        ...design.picks,
        cardId: 'novel-composition',
        cardName: cb.aestheticName,
        paletteName: paletteProvided ? design.paletteName : cb.paletteName,
        materialName: cb.material[0] ?? design.picks.materialName,
      },
      provenance: [
        ...design.provenance,
        { id: 'novel-base', label: 'novel composed base', source: 'user-edit' as const, detail: `${cb.paletteSource}; starting suggestion ${cb.startingSuggestion}` },
      ],
    };
  }
  // Locked library picks replace their default role, merge by a named rule, or record a
  // conflict in readback. Typography is the model; all nine locked axes use the same path.
  const lockedResult = applyLockedLibrarySelections(design, librarySelections);
  if (lockedResult.applied.length || lockedResult.conflicts.length) {
    design = { ...lockedResult.design, conflicts: [...conflicts, ...lockedResult.conflicts] };
    if (lockedResult.applied.some((item) => item.category === 'typography')) explicitTypographyNode = null;
  }
  if (input.customComposition) {
    const cc = input.customComposition;
    const influenceText = cc.influences.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ') || 'none';
    const customText = cc.customValues.map((item) => `${item.axis}: ${item.value} [${item.provenance}]`).join('; ') || 'none';
    const roleText = (cc.referenceTraitAssignments ?? []).map((item) => `${item.referenceId} role ${item.role} -> ${item.fields.join('/')}`).join('; ') || 'none';
    const baseAestheticName = cc.composedBase?.startingSuggestion ?? design.aestheticName;
    const novel = Boolean(cc.novelComposition);
    design = {
      ...design,
      ...(novel ? {
        aestheticName: cc.customValues.some((item) => item.axis === 'aesthetic-world') ? (cc.influences[0]?.name ?? design.aestheticName) : `Custom composition (${cc.origin})`,
        aestheticSummary: `Composed from ${influenceText}; reference roles ${roleText}; custom values ${customText}. Closest canonical starting suggestion only: ${baseAestheticName}. Not one canonical aesthetic.`,
      } : {}),
      customComposition: cc,
      rendering: [
        ...design.rendering,
        `Custom composition (section 16): origin ${cc.origin}${cc.creationPath ? ` via ${cc.creationPath}` : ''}; weighted influences: ${influenceText}; reference roles: ${roleText}; custom values: ${customText}.${cc.rejectedChoices?.length ? ` Rejected choices: ${cc.rejectedChoices.join(', ')}.` : ''}${cc.closestStartingPoint ? ` ${cc.closestStartingPoint}` : ''} Nearest canonical packs are suggestions only, not the project aesthetic.`,
        ...cc.customValues.flatMap((item) => item.axis === 'effects' || item.axis === 'material' ? [`Custom ${item.axis} value: ${item.value} (not replaced by a preset).`] : []),
      ],
      provenance: [
        ...design.provenance,
        ...cc.influences.map((item) => ({ id: `influence:${item.name}`, label: 'composition-influence', source: 'user-edit' as const, detail: `${item.name} weight ${Math.round(item.weight * 100)}%` })),
        ...cc.customValues.map((item) => ({ id: `custom:${item.axis}:${item.value}`, label: 'custom-axis', source: 'user-edit' as const, detail: `${item.axis}: ${item.value} (${item.provenance})` })),
        ...(cc.provenance ?? []).map((line, idx) => ({ id: `custom-composition:${idx}`, label: 'custom-composition', source: 'user-edit' as const, detail: line })),
      ],
    };
  }
  const allConflicts = [...conflicts, ...lockedResult.conflicts];
  const clarifyingQuestions = questionsFromConflicts(allConflicts);
  if (pixel) {
    // References and mood traits are attached by the reference step, not invented by the style pack.
    const refs = signals
      .filter((s) => s.kind === 'reference' && !/named-example/.test(s.normalized))
      .map((ref) => ({
        name: ref.value,
        role: 'named by the user; traits unknown',
        traitsKnown: false,
        assumption: workingAssumptionValue([ref], ref.value),
        doNotClone: `Never copy ${ref.value} assets, characters, music, logos, maps or layouts.`,
      }));
    if (firstSignal(signals, 'style:pixel-16bit', 'style')) {
      refs.push({
        name: 'Valley of Bowser (late-game Super Mario World mood)',
        role: 'default mood assumption, not user intent',
        traitsKnown: false,
        assumption: 'Editable default mood: deep teal cavern, purple stone, amber light, red banners. Alternatives: bright meadow kingdom, sky observatory, undersea grotto. Adapt mood and craft only.',
        doNotClone: 'Never copy Nintendo characters, sprites, music, logos, maps or level layouts.',
      });
    }
    design.references = refs;
  } else {
    const userRefs = signals
      .filter((s) => s.kind === 'reference' && !/named-example/.test(s.normalized))
      .map((ref) => ({ name: ref.value, role: 'named by the user; traits unknown', traitsKnown: false, assumption: workingAssumptionValue([ref], ref.value), doNotClone: `Never copy ${ref.value} assets, music, logos or layouts.` }));
    if (design.packId !== 'default-clean') design.references = [...design.references, ...userRefs];
    else if (userRefs.length) design.references = userRefs;
  }

  const paletteNodes: DecisionNode[] = paletteProvided
    ? [node({ id: 'design.palette', kind: 'design', label: 'Palette input', value: `${design.paletteMode}: ${design.paletteName}. ${(design.paletteProvenance ?? []).map((p) => `${p.name} ${p.hex} [${p.provenance}: ${p.source}]`).join('; ')}`, source: 'user-edit', affects: ['design.tokens', 'palette-provenance'], echo: false })]
    : [];
  const scalingNodes: DecisionNode[] = [
    node({ id: 'scaling.label', kind: 'constraint', label: 'Scaling label', value: `${scaling.label}: ${scaling.reason}`, source: 'domain-pack', packRule: `${classification.domainPackIds[0]}:scaling`, affects: ['stack', 'data-storage', 'edge-cases', 'tests'], echo: false }),
  ];
  const allNodes: DecisionNode[] = [
    ...explicitNodes(answers, signals),
    nameNode(answers, nameValue, nameProvenance),
    ...specificsNodes(answers),
    ...styleExplicitNodes(signals, design, answers),
    ...styleNodes(design, design.packId !== 'default-clean'),
    ...(explicitTypographyNode ? [explicitTypographyNode] : []),
    ...paletteNodes,
    ...scalingNodes,
    ...packNodes,
    ...conflictNodes(conflicts),
  ];

  // Remove the empty-quote evidence on default-assumption nodes: defaults do not claim a quote.
  for (const item of allNodes) {
    item.evidence = item.evidence.filter((ev) => ev.quote.length > 0 || item.source === 'explicit');
    if (item.source === 'default' && item.kind === 'assumption') item.status = 'assumption';
  }

  // Apply user edits over the composed graph: the edited node is explicit user-edit and its dependents are marked invalid.
  for (const [editId, editValue] of Object.entries(edits)) {
    const target = allNodes.find((item) => item.id === editId);
    if (target) {
      target.value = editValue;
      target.source = 'user-edit';
      target.status = 'accepted';
      target.evidence = [];
      for (const dep of allNodes) {
        if (dep.dependsOn?.includes(editId)) dep.invalidatedBy = editId;
      }
    }
  }
  if (edits['name.working-title']) {
    const nameItem = allNodes.find((item) => item.id === 'name.working-title');
    if (nameItem) {
      nameItem.source = 'user-edit';
      nameItem.status = 'accepted';
      for (const dep of allNodes) if (dep.affects.some((a) => a === 'title' || a === 'screens.title')) dep.invalidatedBy = 'name.working-title';
    }
  }

  // Deduplicate by id, first node wins (explicit before pack).
  const seen = new Set<string>();
  const nodes = allNodes.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  // Only assumption nodes are editable in readback; explicit and pack decision nodes change through answers.
  for (const item of nodes) item.editable = item.status === 'assumption' && item.source !== 'explicit';

  const dashes = answers;
  void dashes;
  void oneDay;
  void slugify;

  const graph: VortexGraph = {
    version: 1,
    sourceInput: { ...input, answers: input.answers ?? {} },
    edits,
    fidelity: { deterministic: true, modelLane: 'off', label: 'Built from Vortex rules. No model lane ran.' },
    answers,
    signals,
    classification,
    domainPackIds: classification.domainPackIds,
    stylePackIds: [design.packId],
    stackRecipeId: classification.domainPackIds[0] === 'learning-game' ? 'static-web-local-game' : 'static-web-local',
    name: { value: nameValue, provenance: nameProvenance, slug: slugify(nameValue) },
    architecture,
    design,
    prompt: null as never,
    nodes,
    assumptions: nodes.filter((item) => item.status === 'assumption' || item.kind === 'assumption'),
    bans: signals.filter((s) => s.kind === 'ban'),
    conflicts: allConflicts,
    clarifyingQuestions,
    scaling,
    outputs: null as never,
  };
  return graph;
}

/** Finalize a graph: render outputs and attach them. */
export function finalizeGraph(graph: VortexGraph): VortexGraph {
  const rendered = renderOutputs({ ...graph, prompt: null as never, outputs: null as never });
  return { ...graph, prompt: rendered.prompt, outputs: rendered.outputs };
}

/** Edit one editable assumption and rerender everything from the shared graph. */
export function editAssumption(graph: VortexGraph, nodeId: string, newValue: string): VortexGraph {
  const target = graph.nodes.find((item) => item.id === nodeId);
  if (!target) throw new Error(`Unknown assumption node: ${nodeId}`);
  if (!target.editable) throw new Error(`Node is not editable: ${nodeId}`);
  const edits = { ...graph.edits, [nodeId]: newValue };
  return finalizeGraph(buildGraph({ ...graph.sourceInput, edits }));
}
