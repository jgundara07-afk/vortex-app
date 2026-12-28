// learning-game domain pack, version 1. Deterministic knowledge, not model output.
// This pack encodes the approved golden learning-game quality bar (delta 19 and 27)
// as structured architecture, screens, entities, algorithms, scope cap and tests.
import type {
  AcceptanceSpec,
  AlgorithmSpec,
  ArchitectureGraph,
  CheckpointSpec,
  DecisionNode,
  EdgeCaseSpec,
  EntitySpec,
  FileSpec,
  JourneySpec,
  ScreenSpec,
  StackChoice,
  StateMachineSpec,
  SystemSpec,
} from '../../types.ts';
import { evidenceFor, node, titleCase, type NodeDraft, type PackContext } from './common.ts';

export const PACK_ID = 'learning-game';
export const PACK_VERSION = 1;

export interface SubjectSpec {
  id: string;
  name: string;
  world: string;
  concepts: string[];
  questionsPerConcept: number;
  starterScope: boolean;
  missing: boolean;
}

const SUBJECT_BOOK: Record<string, { world: string; concepts: string[]; qpc: number }> = {
  'data science': { world: 'Data Caverns', concepts: ['Variable', 'Distribution', 'Mean and Median', 'Variance', 'Correlation', 'Causation', 'Sampling and Bias', 'Overfitting'], qpc: 3 },
  'ai engineering': { world: 'AI Observatory', concepts: ['Token', 'Embedding', 'Attention', 'Context Window', 'Retrieval', 'Evaluation'], qpc: 2 },
  'chromatic music theory': { world: 'Chromatic Conservatory', concepts: ['Semitone', 'Chromatic Scale', 'Interval', 'Major Scale', 'Chord', 'Chromatic Passing Tone'], qpc: 2 },
  consulting: { world: 'Consulting Guildhall', concepts: ['Problem Framing', 'Issue Tree', 'Hypothesis', 'Recommendation', 'MECE', 'Pyramid Principle', 'Sizing', 'Storyline'], qpc: 3 },
};

export function buildSubjects(subjectNames: string[], timebox: string, promoteConsulting = false): SubjectSpec[] {
  const names = subjectNames.length > 0 ? subjectNames : ['data science', 'ai engineering', 'chromatic music theory'];
  const oneDay = timebox === 'one day' || timebox === 'one hour';
  return names.map((name) => {
    const known = SUBJECT_BOOK[name.toLowerCase()];
    if (known) {
      const isConsulting = name.toLowerCase() === 'consulting';
      const starter = isConsulting && oneDay && !promoteConsulting;
      const concepts = isConsulting && starter ? known.concepts.slice(0, 4) : timebox === 'one hour' && !isConsulting ? known.concepts.slice(0, 3) : known.concepts;
      const qpc = isConsulting && starter ? 2 : known.qpc;
      return { id: name.replace(/\s+/g, '-'), name: titleCase(name), world: known.world, concepts, questionsPerConcept: qpc, starterScope: starter, missing: false };
    }
    return {
      id: name.replace(/\s+/g, '-'),
      name: titleCase(name),
      world: `${titleCase(name)} Hall`,
      concepts: ['First idea', 'Core pattern', 'Practice'],
      questionsPerConcept: 2,
      starterScope: true,
      missing: true,
    };
  });
}

export const CONCEPT_FIELDS = '`id`, `subjectId`, `title`, `plainExplanation` (max 60 words), `whyItMatters` (max 30 words), `prerequisiteIds`, `misconceptions` (array of `{wrongIdea, correction}`), `example`, `sceneType`, `relicId`, `reviewStatus` (`draft`, `reviewed`, `golden`), `sourceNote`';

export const QUESTION_FIELDS = '`id`, `conceptId`, `learningGoal`, `sceneSetup`, `prompt`, `actionType` (`choose-path`, `sort`, `number-line`, `tune-interval`, `predict`, `spot-pattern`, `fix-machine`, `sequence`), `choices` (array of `{id, label, isCorrect, feedback}`), `correctReasoning`, `hintLadder` (exactly 3 hints: nudge, worked mini-example, near-answer), `difficulty` (integer 1 to 5), `estimatedSeconds`, `rewardCrystals`, `accessibilityText`, `reviewStatus`, `sourceNote`';

export function learningGameScreens(): ScreenSpec[] {
  const states = ['empty', 'loading', 'error', 'success'];
  return [
    { id: 'title', name: 'Title', purpose: 'Open the game with one primary action, working-title logo, parallax cavern and Play, Continue (only if a save exists), Share Quest, Settings.', primaryAction: 'Play starts or resumes the next quest in under three clicks.', states, behavior: 'Original pixel kingdom, working-title logo. Theme starts only after first interaction.' },
    { id: 'world-select', name: 'World Select', purpose: 'Show every subject world with progress, next concept, relic count and estimated quest time.', primaryAction: 'Choose one subject world.', states, behavior: 'Data Caverns, AI Observatory, Chromatic Conservatory, Consulting Guildhall (starter pack labeled when demoted).' },
    { id: 'world-map', name: 'World Map', purpose: 'Show the node path on pixel terrain: completed nodes shine, current node pulses, rematch nodes glow, future nodes are silhouettes with an assisted-path entry.', primaryAction: 'Select a quest node and start it.', states, behavior: 'Selecting a node shows concept, time, reward and Start Quest. Prerequisites guide order but never hard-block.' },
    { id: 'quest-intro', name: 'Quest Intro', purpose: 'Introduce the guide, one-sentence goal, visual preview and reward before the first question.', primaryAction: 'Start the quest.', states, behavior: 'One clear learning goal per quest.' },
    { id: 'learning-scene', name: 'Learning Scene', purpose: 'Teach through a tiny interactive scene of at most 90 words before interaction, with replay and plain-language explanation.', primaryAction: 'Continue to the question.', states, behavior: 'Every question teaches before it tests.' },
    { id: 'question-scene', name: 'Question Scene', purpose: 'Ask one large readable question with a game action, answer tablets, a free hint button, progress gems and pause. No countdown timer.', primaryAction: 'Answer through a game action.', states, behavior: 'Optional speed bonus never reduces base reward.' },
    { id: 'feedback', name: 'Feedback', purpose: 'Celebrate a correct answer with crystal burst, explanation and reward tally. Meet a wrong answer with a kind guide reaction, why, a free hint or smaller step, an effort reward and retry or continue.', primaryAction: 'Retry or continue.', states, behavior: 'No punishment motion, no shame copy, no subtraction.' },
    { id: 'victory', name: 'Victory', purpose: 'Show the concept learned, plain recap, rewards, relic if earned, map progress, Next Quest, Replay and Share.', primaryAction: 'Next Quest, Replay or Share.', states, behavior: 'Screenshot-worthy composition.' },
    { id: 'collection', name: 'Collection', purpose: 'Show relics, mastered concepts, decorations, subject progress and titles as proof of learning, not a stats wall.', primaryAction: 'Inspect one relic or mastered concept.', states, behavior: 'Titles and relics only from earned evidence.' },
    { id: 'settings', name: 'Settings', purpose: 'Control music volume, effects volume, reduced motion, text size (100, 125, 150 percent), high contrast, colorblind-safe markers, reset progress with confirmation, export and import save.', primaryAction: 'Change one setting or export/import save.', states, behavior: 'Import validates schema before replacing anything and keeps a backup.' },
  ];
}

export function learningGameSystems(): SystemSpec[] {
  return [
    { id: 'subject-packs', name: 'Subject pack loader', responsibility: 'Load JSON subject packs with concepts, questions, explanations, difficulty, tags and prerequisites.', inputs: ['pack JSON'], outputs: ['validated SubjectPack'] },
    { id: 'concept-graph', name: 'Concept graph', responsibility: 'Directed graph of concepts with prerequisites, mastery 0 to 1 and review scheduling. Mastery never decreases.', inputs: ['Concept[]', 'Attempt[]'], outputs: ['next unlocked concepts', 'prerequisite path'] },
    { id: 'session-engine', name: 'Session / quest engine', responsibility: 'Build 3 to 7 minute quests from 30 to 90 second micro-steps, choose questions, ramp difficulty, open the hint ladder and reveal explanations.', inputs: ['quest seed', 'mastery', 'settings'], outputs: ['Question[]', 'CurrentQuestState'] },
    { id: 'question-types', name: 'Question action types', responsibility: 'Render and score choose-path, sort, number-line, tune-interval, predict, spot-pattern, fix-machine and sequence actions through DOM controls.', inputs: ['Question', 'player action'], outputs: ['choice outcome'] },
    { id: 'mastery-engine', name: 'Mastery engine', responsibility: 'Apply evidence-tier mastery gains, daily gain caps and the relic gate. Wrong answers never lower mastery.', inputs: ['Attempt', 'MasteryRecord'], outputs: ['MasteryRecord', 'relic unlock'] },
    { id: 'reward-economy', name: 'Reward economy', responsibility: 'Append-only reward ledger for Knowledge Crystals, Effort Sparks (cap 20 per quest), Map Stars and Relics. Hints cost nothing. No negative transactions exist in the schema.', inputs: ['attempt outcome'], outputs: ['RewardLedgerEntry[]'] },
    { id: 'map-progression', name: 'Map progression', responsibility: 'World map, quest nodes, assisted-path unlock and at most 3 due rematch nodes offered per session, mixed before new concepts.', inputs: ['mastery', 'review queue'], outputs: ['map state'] },
    { id: 'share-system', name: 'Share system', responsibility: 'Encode subject, quest, pool and seed into a base64url URL hash under 512 characters. Same seed gives the same initial quest. Adaptation may branch after the first answer; the result records branching and never declares a loser.', inputs: ['ShareState'], outputs: ['share URL', 'shared result comparison'] },
    { id: 'content-authoring', name: 'Content authoring and validator', responsibility: 'Pack JSON schema, content validator, sample packs, draft/reviewed/golden review status. Draft or unreviewed content cannot ship.', inputs: ['pack JSON'], outputs: ['plain-English validation errors'] },
    { id: 'save-system', name: 'Save and resume', responsibility: 'Save after every meaningful action to IndexedDB, export and import with schema version and checksum, keep corrupted copies under a backup key, resume at the exact question.', inputs: ['progress state'], outputs: ['PlayerProgress', 'CurrentQuestState'] },
    { id: 'audio', name: 'Audio', responsibility: 'Synthesized WebAudio chiptune theme with three unlockable layers and eight short effects. Mute and volume always reachable; blocked audio starts muted.', inputs: ['game events'], outputs: ['oscillator and noise buffers'] },
    { id: 'accessibility', name: 'Accessibility', responsibility: 'Canvas is decorative and aria-hidden. Every question, answer, hint and control is a real DOM element in focus order with visible focus rings and an aria-live region.', inputs: ['UI state'], outputs: ['announcements', 'focus order'] },
  ];
}

export function learningGameEntities(): EntitySpec[] {
  const f = (name: string, type: string, ...rules: string[]) => ({ name, type, rules });
  return [
    { name: 'SubjectPack', fields: [f('id', 'string'), f('title', 'string'), f('worldName', 'string'), f('accentToken', 'string'), f('conceptIds', 'string[]'), f('starterScope', 'boolean')], relationships: ['has many Concept', 'has many Question'] },
    { name: 'Concept', fields: [f('id', 'string'), f('subjectId', 'string'), f('title', 'string'), f('plainExplanation', 'string', 'max 60 words'), f('whyItMatters', 'string', 'max 30 words'), f('prerequisiteIds', 'string[]'), f('misconceptions', '{wrongIdea, correction}[]'), f('example', 'string'), f('sceneType', 'string'), f('relicId', 'string'), f('reviewStatus', '"draft"|"reviewed"|"golden"'), f('sourceNote', 'string')], relationships: ['belongs to SubjectPack', 'has many Question', 'has one MasteryRecord'] },
    { name: 'Question', fields: [f('id', 'string', 'unique'), f('conceptId', 'string'), f('learningGoal', 'string'), f('sceneSetup', 'string'), f('prompt', 'string'), f('actionType', 'enum of 8 actions'), f('choices', '{id,label,isCorrect,feedback}[]', 'exactly one correct choice unless actionType declares multi-answer'), f('correctReasoning', 'string'), f('hintLadder', 'string[3]', 'nudge, worked mini-example, near-answer'), f('difficulty', 'integer', '1 to 5'), f('estimatedSeconds', 'number', '30 to 90'), f('rewardCrystals', 'positive integer'), f('accessibilityText', 'string'), f('reviewStatus', '"draft"|"reviewed"|"golden"', 'draft cannot ship'), f('sourceNote', 'string')], relationships: ['belongs to Concept'] },
    { name: 'Quest', fields: [f('id', 'string'), f('subjectId', 'string'), f('conceptIds', 'string[]'), f('seed', 'integer'), f('questionIds', 'string[]'), f('estimatedMinutes', 'number', '3 to 7')], relationships: ['has many Question'] },
    { name: 'MasteryRecord', fields: [f('mastery', 'number', '0 to 1, never decreases'), f('evidence', '{firstTry, hinted, retry, delayedReview}', 'counts per tier'), f('gainsToday', 'integer', 'max 2 counted gains per concept per calendar day'), f('lastGainDate', 'string'), f('reviewIntervalDays', 'number', '1, 3, 7, 16 or 35'), f('nextReviewAt', 'string'), f('lastSuccessAt', 'string')], relationships: ['belongs to Concept'] },
    { name: 'RewardLedgerEntry', fields: [f('id', 'string'), f('kind', '"crystal"|"effort-spark"|"map-star"|"relic"'), f('amount', 'positive integer', 'schema rejects amount <= 0'), f('questId', 'string'), f('conceptId', 'string'), f('at', 'string')], relationships: ['belongs to PlayerProgress', 'append-only'] },
    { name: 'RewardLedger', fields: [f('crystals', 'integer', 'monotonic'), f('effortSparks', 'integer', 'monotonic, cap 20 per quest'), f('mapStars', 'integer', 'monotonic'), f('lifetimeEarned', '{crystals, effortSparks, mapStars}', 'any write that lowers a lifetime total throws in development and is rejected in production')], relationships: ['has many RewardLedgerEntry'] },
    { name: 'Unlock', fields: [f('id', 'string'), f('kind', '"relic"|"decoration"|"title"|"music-layer"'), f('unlockedAt', 'string'), f('evidence', 'string', 'named check that unlocked it')], relationships: ['belongs to PlayerProgress'] },
    { name: 'Attempt', fields: [f('id', 'string'), f('questionId', 'string'), f('hintsUsed', 'integer'), f('firstTry', 'boolean'), f('eventualSolve', 'boolean'), f('wrongCount', 'integer', 'no failure penalty field')], relationships: ['belongs to Run'] },
    { name: 'Run', fields: [f('id', 'string'), f('questId', 'string'), f('seed', 'integer'), f('answers', 'Attempt[]'), f('rewardsEarnedThisQuest', 'integer'), f('startedAt', 'string')], relationships: ['has many Attempt'] },
    { name: 'PlayerProgress', fields: [f('schemaVersion', 'integer'), f('mastery', 'Record<conceptId, MasteryRecord>'), f('rewards', 'RewardLedger'), f('completedQuestIds', 'string[]'), f('relicIds', 'string[]'), f('decorations', 'string[]'), f('titles', 'string[]'), f('lastPlayedAt', 'string')], relationships: ['has one CurrentQuestState', 'has many Unlock'] },
    { name: 'CurrentQuestState', fields: [f('questId', 'string'), f('seed', 'integer'), f('questionIndex', 'integer'), f('answers', 'Attempt[]'), f('hintsUsed', 'integer'), f('rewardsEarnedThisQuest', 'number'), f('startedAt', 'string')], relationships: ['belongs to PlayerProgress', 'saved after every answer'] },
    { name: 'ShareState', fields: [f('v', '1'), f('subjectId', 'string'), f('questId', 'string'), f('seed', 'integer'), f('challengerName', 'string?')], relationships: ['encoded base64url in the URL hash, max 512 characters, version-checked'] },
    { name: 'Settings', fields: [f('musicVolume', 'number', '0 to 1'), f('effectsVolume', 'number', '0 to 1'), f('muted', 'boolean'), f('reducedMotion', 'boolean'), f('textScale', '100|125|150'), f('highContrast', 'boolean'), f('colorblindMarkers', 'boolean'), f('scanlines', 'boolean')], relationships: ['belongs to PlayerProgress'] },
  ];
}

export function learningGameAlgorithms(): AlgorithmSpec[] {
  return [
    { id: 'mastery', rule: 'Mastery per concept is 0 to 1 and never decreases. Gains apply as mastery = mastery + (1 - mastery) * gain.', formula: 'gains: first-try correct without hint 0.35; correct after one or more hints 0.18; correct on retry after a wrong answer and explanation 0.12; delayed review correct at least 20 hours after first success 0.25; reading an explanation or using a hint alone 0. At most 2 mastery gains per concept per calendar day count. Relics unlock only at mastery >= 0.7 with at least one delayed-review success. An always-wrong simulation stays below mastery 0.3 and unlocks zero relics.' },
    { id: 'srs', rule: 'Spaced repetition ladder on each correct answer: 1, 3, 7, 16, 35 days, then stays at 35. A wrong answer resets the interval to 1 day and returns the concept as a friendly rematch with no overdue language, debt or penalty.', formula: 'intervalDays = [1, 3, 7, 16, 35][min(successStreak, 4)], nextReviewAt = lastSuccessAt + intervalDays. Due reviews: at most 3 due reviews offered per session, mixed before new concepts, always optional.' },
    { id: 'adaptive', rule: 'Two wrong answers in a row shrink the next step: difficulty - 1 (floor 1), switch to a more visual actionType, pre-open hint level 1. Two first-try correct answers raise difficulty + 1 (ceiling 5) and add one new variable.', formula: 'if consecutiveWrong >= 2: difficulty = max(1, difficulty - 1), hintLevel = max(hintLevel, 1); if consecutiveFirstTryCorrect >= 2: difficulty = min(5, difficulty + 1).' },
    { id: 'rewards', rule: 'Additive only. Knowledge Crystals for completed learning steps, Effort Sparks for retrying or reading explanations after a wrong answer with cap 20 per quest, Map Stars for quest completion, Relics at the mastery gate, decorations per subject progress, music layers at milestones, curiosity titles. Hints cost nothing. No currency buys power, skips learning or expires. Nothing is subtracted, decayed or reset by absence.', formula: 'ledger.amount > 0 enforced by schema; lifetimeEarned only increases; effortSparksThisQuest <= 20.' },
    { id: 'share', rule: 'A share link fixes subject, quest, question pool and initial question order from its seed (mulberry32). Adaptation may branch after the first answer based on each player response. The shared result compares concepts learned and rewards earned, records that paths branched, and never declares a loser.', formula: 'seed = share.seed; questionOrder = shuffle(pool, mulberry32(seed)); branchAfterAnswer = 1.' },
    { id: 'content-validator', rule: 'Reject duplicate ids, broken prerequisites, missing hints, missing accessibility text, more than one correct choice unless actionType declares multi-answer, any question whose correct choice is also listed as a misconception, and any draft or unreviewed question.', formula: 'valid = schemaOk && hints.length === 3 && reviewStatus in [reviewed, golden] && !misconceptionIsCorrect.' },
  ];
}

export function learningGameStateMachines(): StateMachineSpec[] {
  return [
    { id: 'quest', states: ['idle', 'intro', 'learning', 'question', 'feedback-correct', 'feedback-wrong', 'retry', 'victory', 'paused', 'resume'], transitions: ['idle -> intro (Start Quest)', 'intro -> learning (Start)', 'learning -> question (Continue)', 'question -> feedback-correct (correct)', 'question -> feedback-wrong (wrong, no penalty)', 'feedback-wrong -> retry (Retry) or question (Continue with hint)', 'retry -> feedback-correct (retry correct)', 'feedback-correct -> question (Next) or victory (last question)', 'question -> paused (Pause); paused -> resume (exact question)', 'victory -> idle (Next Quest, Replay or Share)'] },
    { id: 'mastery', states: ['new', 'learning', 'familiar', 'mastered', 'due-rematch'], transitions: ['new -> learning (first evidence)', 'learning -> familiar (mastery >= 0.4)', 'familiar -> mastered (mastery >= 0.7 and delayed-review success)', 'mastered -> due-rematch (nextReviewAt <= now, optional)', 'due-rematch -> mastered (review correct, additive)'] },
  ];
}

export function learningGameEdgeCases(): EdgeCaseSpec[] {
  return [
    { id: 'repeated-wrong', title: 'Repeated wrong answers', detail: 'Shrink the step, show a worked example, reward effort, assisted path always reaches the next learning goal. Progress is never blocked.', test: 'Always-wrong player still advances through assisted path and stays under mastery 0.3.' },
    { id: 'close-mid-quest', title: 'Close mid-quest', detail: 'Resume at the exact question, rewards and hints preserved.', test: 'Save after every answer; reload restores questionIndex, hintsUsed and rewardsEarnedThisQuest.' },
    { id: 'malformed-share', title: 'Malformed or oversized share link', detail: 'Friendly recovery screen, fresh quest offered, existing save untouched. Length cap 512 characters, version checked.', test: 'Tampered base64url and overlong payload route to recovery without touching the save.' },
    { id: 'corrupt-save', title: 'Corrupted save', detail: 'Preserve the corrupted copy under a backup key, explain in plain language, offer import or fresh start, never silently wipe.', test: 'Invalid JSON keeps backup key and shows plain recovery copy.' },
    { id: 'blocked-audio', title: 'Blocked audio', detail: 'Muted start, clear sound button, game fully playable. Audio starts only after user interaction.', test: 'Audio context rejected leaves every flow working and sound button visible.' },
    { id: 'narrow-phone', title: 'Narrow phone', detail: 'Scene stacks above answers, body text stays 16px or larger, targets stay 48px or larger, 150 percent text scaling without overlap at 375px.', test: '375 x 812 screenshot has no overlap and no sideways scroll.' },
    { id: 'missing-content', title: 'Concept without a reviewed question', detail: 'Hidden from the playable path, logged in development, never a placeholder lesson.', test: 'A concept with only draft questions does not appear as a playable node.' },
    { id: 'keyboard-only', title: 'Keyboard only', detail: 'Every action reachable, focus visible, no hover-only controls, logical focus order, aria-live announcements.', test: 'Keyboard-only Playwright script completes a full quest.' },
    { id: 'reduced-motion', title: 'Reduced motion', detail: 'Parallax, shake, wipe and count-up off; feedback and rewards unchanged; motion never required to understand state.', test: 'Reduced-motion run completes and shows the same rewards.' },
    { id: 'shared-existing-save', title: 'Shared quest with existing progress', detail: 'A shared quest plays without overwriting the player save. Rewards from shared play merge additively only after completion confirmation.', test: 'Play a share link with an existing save; prior progress stays intact until confirm.' },
    { id: 'always-wrong-farming', title: 'Always-wrong farming', detail: 'Effort cap (20 per quest), two daily counted mastery gains and the delayed-review relic gate keep an always-wrong player under mastery 0.3 with zero relics while still feeling rewarded.', test: 'Simulated always-wrong player: mastery < 0.3, zero relics, rewards only increase.' },
    { id: 'clock-change', title: 'Clock changes', detail: 'Spaced repetition uses stored timestamps defensively. A clock moved backward never makes reviews overdue-punitive or erases progress.', test: 'Moving system clock back keeps progress and does not show debt copy.' },
  ];
}

export function learningGameScreensAndScope(ctx: PackContext): {
  architecture: ArchitectureGraph;
  draftNodes: DecisionNode[];
} {
  const subjects = buildSubjects(ctx.subjects, ctx.timebox, Boolean(ctx.promoteConsulting));
  const totalConcepts = subjects.reduce((sum, s) => sum + s.concepts.length, 0);
  const totalQuestions = subjects.reduce((sum, s) => sum + s.concepts.length * s.questionsPerConcept, 0);
  const oneDay = ctx.timebox === 'one day' || ctx.timebox === 'one hour';
  const capConcepts = oneDay ? totalConcepts : totalConcepts;
  const capQuestions = oneDay ? totalQuestions : totalQuestions;
  const subjectsLine = subjects.map((s) => `${s.name}${s.starterScope ? ' starter' : ''} (${s.concepts.length}): ${s.concepts.join(', ')}`).join('. ');
  const contentCap = `Total content cap: ${capConcepts} concepts, ${capQuestions} questions. Every question carries explanation, misconception notes, three-level hint ladder and accessibility text. Content beyond the cap is later scope, listed as non-goals, never placeholder lessons.`;
  const subjectPacksLine = subjects.map((s) => {
    const label = s.id === 'consulting' && ctx.promoteConsulting ? `${s.name} full pack (restored by user edit)` : `${s.name}${s.starterScope ? ' starter pack' : ' pack'}`;
    return `${label}: ${s.concepts.length} concepts, ${s.concepts.length * s.questionsPerConcept} questions (${s.questionsPerConcept} per concept)${s.starterScope ? ', same format, labeled starter scope' : ''}.`;
  }).join('\n- ');

  const stackChoices: StackChoice[] = [
    { name: 'Node 22 LTS with npm and a committed package-lock.json', job: 'runtime and package manager', why: 'Pinned installs, no floating ranges beyond patch.', licence: 'MIT', rejected: ['pnpm workspace', 'bun'], revisit: 'Revisit only if a dependency requires another runtime.' },
    { name: 'React 19 + TypeScript 5 strict + Vite 6', job: 'app shell, static build', why: 'One static site output deployable to any host with no backend.', licence: 'MIT', rejected: ['Next.js server rendering', 'Phaser first'], revisit: 'Revisit only if server features become required.' },
    { name: 'Zustand 5', job: 'state store', why: 'One store with slices progress, quest, settings and ui.', licence: 'MIT', rejected: ['Redux Toolkit', 'Context only'], revisit: 'None for version one.' },
    { name: 'Canvas 2D for scenes; DOM for every control, question and answer', job: 'rendering', why: 'Scene count and sprite count do not justify a game engine. Canvas stays decorative and aria-hidden.', licence: 'MIT', rejected: ['PixiJS in version one'], revisit: 'Frame time above 16ms on a mid-tier phone with all layers animating.' },
    { name: 'WebAudio API directly with a small synth module', job: 'audio', why: 'All sound is synthesized, nothing to stream.', licence: 'MIT', rejected: ['Howler', 'Tone.js'], revisit: 'Sampled instruments or recorded voice added later.' },
    { name: 'IndexedDB through a typed wrapper in src/lib/save.ts; localStorage only for a save-version pointer and settings mirror', job: 'storage', why: 'Progress, mastery, rewards, settings and current quest state survive reloads and phone browsers.', licence: 'MIT', rejected: ['localStorage as the only store', 'remote database'], revisit: 'None for version one.' },
    { name: 'Vitest for unit and content validation, Playwright for end-to-end quest, keyboard-only completion, share-link reproduction and 1440/375 screenshots', job: 'tests', why: 'Unit rules and real browser flows are both proven.', licence: 'MIT', rejected: ['Jest', 'Cypress'], revisit: 'None for version one.' },
    { name: 'CSS variables and plain CSS modules', job: 'styling', why: 'The pixel identity is custom and small.', licence: 'MIT', rejected: ['Tailwind', 'component library'], revisit: 'None for version one.' },
  ];

  const commands = [
    { command: 'npm install', expected: 'Installs pinned dependencies, exit 0.' },
    { command: 'npm run dev', expected: 'Serves the game locally with hot reload.' },
    { command: 'npm run validate:content', expected: `Runs the content validator; exit 0 only when all ${capQuestions} questions pass schema, hint, accessibility and review-status rules.` },
    { command: 'npm test', expected: 'Vitest: all tests pass, including mastery farming, SRS intervals, seed determinism and save corruption recovery.' },
    { command: 'npm run build', expected: 'Produces dist/ static output; exit 0, bundle report printed, gzip total under 600 KB excluding fonts.' },
    { command: 'npm run preview', expected: 'Serves the production build for manual play.' },
    { command: 'npm run test:e2e', expected: 'Playwright: first quest completable by mouse, keyboard and touch emulation; screenshots written to test-results/shots/.' },
  ];

  const files: FileSpec[] = [
    { path: 'index.html', responsibility: 'Static entry document with the app root.' },
    { path: 'package.json', responsibility: 'Pinned versions and exact scripts: dev, validate:content, test, build, preview, test:e2e.' },
    { path: 'vite.config.ts', responsibility: 'Static build, base path and React plugin.' },
    { path: 'tsconfig.json', responsibility: 'TypeScript strict mode.' },
    { path: 'public/fonts/', responsibility: 'Self-hosted woff2 subsets for Press Start 2P, Nunito 400/700 and IBM Plex Mono with OFL licence files.' },
    { path: 'src/main.tsx', responsibility: 'React root and style imports.' },
    { path: 'src/App.tsx', responsibility: 'One shell switching the ten screen states.' },
    { path: 'src/styles/tokens.css', responsibility: 'Palette, type, spacing, radius and motion tokens as CSS variables.' },
    { path: 'src/styles/app.css', responsibility: 'Shared component recipes, layout and responsive rules.' },
    { path: 'src/store/gameStore.ts', responsibility: 'Zustand store with slices progress, quest, settings, ui.' },
    { path: 'src/lib/save.ts', responsibility: 'IndexedDB wrapper, export/import with checksum, corruption recovery.' },
    { path: 'src/lib/share.ts', responsibility: 'ShareState base64url encode and decode, version and length checks.' },
    { path: 'src/lib/rng.ts', responsibility: 'Seeded mulberry32 random source.' },
    { path: 'src/lib/mastery.ts', responsibility: 'Mastery evidence tiers, daily cap and relic gate.' },
    { path: 'src/lib/srs.ts', responsibility: 'Review interval ladder and due queue.' },
    { path: 'src/lib/rewards.ts', responsibility: 'Additive reward ledger with monotonic guard and effort cap.' },
    { path: 'src/game/tiles.ts', responsibility: '16 by 16 palette-indexed tile maps rendered to a boot-time atlas.' },
    { path: 'src/game/sprites.ts', responsibility: 'Palette-indexed guide and prop sprite frames.' },
    { path: 'src/game/renderer.ts', responsibility: 'Canvas 2D scene renderer with parallax layers.' },
    { path: 'src/game/audio.ts', responsibility: 'WebAudio synth: theme layers and eight effects.' },
    { path: 'src/content/types.ts', responsibility: 'SubjectPack, Concept and Question types.' },
    { path: 'src/content/dataScience.ts', responsibility: 'Data Science pack content.' },
    { path: 'src/content/aiEngineering.ts', responsibility: 'AI Engineering pack content.' },
    { path: 'src/content/musicTheory.ts', responsibility: 'Chromatic Music Theory pack content.' },
    { path: 'src/content/consulting.ts', responsibility: 'Consulting starter pack content, labeled starter scope.' },
    { path: 'src/content/validate.ts', responsibility: 'Content validator with plain-English errors.' },
    { path: 'src/screens/Title.tsx', responsibility: 'Title screen.' },
    { path: 'src/screens/WorldSelect.tsx', responsibility: 'World select screen.' },
    { path: 'src/screens/WorldMap.tsx', responsibility: 'World map screen with assisted paths and rematch nodes.' },
    { path: 'src/screens/Quest.tsx', responsibility: 'Quest intro, learning, question, feedback and pause states.' },
    { path: 'src/screens/Victory.tsx', responsibility: 'Victory recap, rewards and share.' },
    { path: 'src/screens/Collection.tsx', responsibility: 'Relics, mastered concepts, decorations and titles.' },
    { path: 'src/screens/Settings.tsx', responsibility: 'Settings and save import/export.' },
    { path: 'src/components/Hud.tsx', responsibility: 'HUD: coins, stars, world, quest, mastery bar.' },
    { path: 'src/components/AnswerTablet.tsx', responsibility: 'Answer control with 48px minimum target and keyboard support.' },
    { path: 'src/components/Guide.tsx', responsibility: 'Guide sprite with idle, celebrate, think and wave frames.' },
    { path: 'src/components/ProgressGems.tsx', responsibility: 'Quest progress gems.' },
    { path: 'tests/mastery.test.ts', responsibility: 'Mastery tiers, farming cap and always-wrong simulation.' },
    { path: 'tests/srs.test.ts', responsibility: 'SRS interval ladder and due queue.' },
    { path: 'tests/share.test.ts', responsibility: 'Seed determinism, branching after first answer and malformed link recovery.' },
    { path: 'tests/save.test.ts', responsibility: 'Exact resume, export/import round trip and corruption recovery.' },
    { path: 'tests/content.test.ts', responsibility: 'Content validator rejects duplicate, broken, unreviewed and contradictory questions.' },
    { path: 'tests/e2e/quest.spec.ts', responsibility: 'Playwright: mouse, keyboard and touch quest completion with screenshots at 1440 and 375.' },
  ];

  const acceptance: AcceptanceSpec[] = [
    { id: 'a1', check: 'Start a run from Title in under three clicks.', command: 'npm run test:e2e', expected: 'Playwright reaches Question Scene from Title in at most three clicks.', automated: true, nodes: ['screen.title', 'screen.world-select', 'screen.world-map'] },
    { id: 'a2', check: 'Complete one Data Science correlation-versus-causation quest in under seven minutes; victory recap explains the concept in plain language.', command: 'npm run test:e2e', expected: 'Quest completes; recap lists the concept and reward total.', automated: true, nodes: ['algorithm.mastery', 'algorithm.rewards'] },
    { id: 'a3', check: 'No reward, mastery or lifetime total ever decreases in any test or play path; always-wrong player stays under mastery 0.3 with zero relics.', command: 'npm test', expected: 'tests/mastery.test.ts and tests/rewards.test.ts pass; simulated always-wrong player mastery < 0.3, relics = 0.', automated: true, nodes: ['algorithm.mastery', 'algorithm.rewards', 'constraint.additive-ledger'] },
    { id: 'a4', check: 'A wrong answer gives a kind hint, effort reward and smaller step; hints are free; no subtraction anywhere.', command: 'npm test', expected: 'Feedback copy contains no subtraction, streak loss or lives; hint opens free; effort sparks increase by 1 up to cap 20.', automated: true, nodes: ['ban.punishment', 'algorithm.rewards', 'algorithm.adaptive'] },
    { id: 'a5', check: 'Close the browser mid-quest and resume at the exact question with rewards and hints preserved.', command: 'npm test', expected: 'Save after every answer restores questionIndex, hintsUsed and rewardsEarnedThisQuest.', automated: true, nodes: ['system.save-system', 'screen.question-scene'] },
    { id: 'a6', check: 'A share link reproduces the same initial quest; two players with different answers branch after the first answer and never see a loser screen.', command: 'npm test', expected: 'tests/share.test.ts passes determinism, branching and malformed-link recovery.', automated: true, nodes: ['system.share-system', 'algorithm.share'] },
    { id: 'a7', check: 'Content validator exits 0 only when every shipped question is reviewed or golden, has three hints, accessibility text and valid misconceptions.', command: 'npm run validate:content', expected: `Exit 0 for ${capQuestions} questions; seeded duplicate, unreviewed and contradictory questions fail in tests.`, automated: true, nodes: ['system.content-authoring', 'constraint.content-review'] },
    { id: 'a8', check: 'Keyboard-only and reduced-motion play complete a full quest; text scales to 150 percent at 375px without overlap.', command: 'npm run test:e2e', expected: 'Keyboard script and reduced-motion script finish a quest; 375 x 812 screenshots show no overlap.', automated: true, nodes: ['system.accessibility', 'screen.settings'] },
    { id: 'a9', check: 'Screenshots at 1440 and 375 show the pixel identity: pixel tiles and sprites, limited palette, HUD, no blurry sprites.', command: 'npm run test:e2e', expected: 'Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812 with image-rendering pixelated.', automated: true, nodes: ['style.tokens', 'style.layout', 'style.rendering'] },
    { id: 'a10', check: 'No placeholder lesson, screen, stat or TODO ships.', command: 'npm run validate:content', expected: 'Validator rejects placeholder copy and draft content; grep for TODO and lorem is empty.', automated: true, nodes: ['ban.filler', 'constraint.no-placeholder'] },
    { id: 'a11', check: 'Imported invalid subject pack shows plain errors and does not corrupt the existing save.', command: 'npm test', expected: 'Import validation rejects bad JSON and keeps the prior save with a backup.', automated: true, nodes: ['system.content-authoring', 'system.save-system'] },
    { id: 'a12', check: `Timebox fit: one ${ctx.timebox} build ships ${capConcepts} concepts and ${capQuestions} questions, one guide, one tileset, one synthesized theme and eight effects with zero external art or audio files.`, command: 'npm run build', expected: 'Build report prints bundle under 600 KB gzipped and font payload under 180 KB.', automated: true, nodes: ['constraint.one-day-scope-cap'] },
  ];

  const checkpoints: CheckpointSpec[] = [
    { id: 'cp1', name: 'Checkpoint 1, playable shell', goal: 'Title, World Select, World Map, Quest Intro, Learning, Question, Feedback and Victory screens with one Data Science quest completable start to finish with procedural tiles and guide.', files: ['src/App.tsx', 'src/screens/', 'src/game/tiles.ts', 'src/game/sprites.ts', 'src/components/'], detail: 'One shell with screen states. Guide sprite with named frame counts. Answer targets at least 48px.', verify: 'npm run build && npm run test:e2e', expected: 'Exit 0; Playwright completes the quest by mouse, keyboard and touch.' },
    { id: 'cp2', name: 'Checkpoint 2, learning engine', goal: 'Concept graph, mastery formula, SRS intervals, adaptive difficulty, hint ladder, additive ledger with monotonic guard, save and exact resume, export and import, corruption recovery.', files: ['src/lib/mastery.ts', 'src/lib/srs.ts', 'src/lib/rewards.ts', 'src/lib/save.ts', 'src/store/gameStore.ts'], detail: 'Evidence tiers 0.35/0.18/0.12/0.25/0, cap 2 counted gains per concept per day, relic gate 0.7 with delayed-review success. Effort sparks cap 20 per quest.', verify: 'npm test', expected: 'Exit 0; mastery farming, SRS progression, exact resume, corruption recovery and monotonic reward tests pass.' },
    { id: 'cp3', name: 'Checkpoint 3, content packs at cap', goal: `${capConcepts} concepts and ${capQuestions} questions across ${subjects.length} packs, consulting labeled starter when present, every question reviewed with hints, misconceptions and accessibility text.`, files: ['src/content/dataScience.ts', 'src/content/aiEngineering.ts', 'src/content/musicTheory.ts', 'src/content/consulting.ts', 'src/content/validate.ts'], detail: 'Draft content cannot ship. Planned concepts never render placeholder lessons.', verify: 'npm run validate:content', expected: `Exit 0; seeded wrong, duplicate and unreviewed questions fail validation in tests.` },
    { id: 'cp4', name: 'Checkpoint 4, pixel world and audio', goal: 'Parallax worlds, guide animation, dithering, crystal effects, synthesized theme with 3 layers, 8 effects and reduced motion.', files: ['src/game/renderer.ts', 'src/game/audio.ts', 'src/styles/tokens.css'], detail: '16 by 16 tiles, 32 by 32 guide, zero raster downloads, atlas under 50ms. Original melody at 112 BPM, no copied music.', verify: 'npm run test:e2e', expected: 'Screenshots at 1440 and 375 in test-results/shots/; no blurry sprites; theme loops without clicks; contrast pairs match tokens.' },
    { id: 'cp5', name: 'Checkpoint 5, sharing and collection', goal: 'Deterministic share links with branching adaptation, relics at the mastery gate, collection screen and complete settings.', files: ['src/lib/share.ts', 'src/screens/Collection.tsx', 'src/screens/Settings.tsx'], detail: 'ShareState in URL hash, base64url, max 512 chars, version checked. Malformed input recovers to a friendly screen.', verify: 'npm test && npm run test:e2e', expected: 'Shared link reproduces the initial quest; malformed link recovers; two-player branching test passes; export and import round trip passes.' },
    { id: 'cp6', name: 'Checkpoint 6, final audit', goal: 'Accessibility script, performance budgets, phone layout, keyboard flow, save corruption, blocked audio and anti-slop review against tokens.', files: ['tests/e2e/quest.spec.ts', 'README.md'], detail: 'Report named checks passed over checks total, blocked items and screenshot paths.', verify: 'npm test && npm run build && npm run test:e2e', expected: 'All pass; screenshots reviewed; no placeholder content; no filler screens.' },
  ];

  const journeys: JourneySpec[] = [
    { id: 'first-run', steps: ['Open title', 'Press Play', 'Choose Data Caverns', 'Select the glowing quest node', 'Read quest intro', 'Learn in one interactive scene', 'Answer through a game action', 'Celebrate or get a kind hint with effort reward', 'See victory recap, rewards and next quest'], failure: 'Missing content or broken save shows a plain recovery screen and offers a fresh quest without losing prior progress.' },
    { id: 'returning', steps: ['Open title', 'Continue restores the exact question and rewards', 'World map shows a due rematch node', 'Play the rematch or a new quest'], failure: 'Corrupted current quest state drops only the current quest; completed mastery and rewards stay.' },
    { id: 'sharing', steps: ['Victory screen', 'Share', 'Copy deterministic link', 'Friend opens link on a phone', 'Same initial quest starts', 'Paths branch after the first answer', 'Result compares concepts learned and rewards earned'], failure: 'Malformed or oversized link shows friendly recovery and never touches an existing save.' },
    { id: 'failure', steps: ['Wrong answer', 'Kind explanation and free hint', 'Smaller step or retry', 'Effort reward', 'Assisted path to the learning goal'], failure: 'Repeated wrong answers lower difficulty to floor 1 and pre-open hint 1; progress is never blocked.' },
  ];

  const architecture: ArchitectureGraph = {
    productName: ctx.workingTitle,
    titleProvenance: 'working-title',
    titleSlug: ctx.workingTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    thesis: `A browser learning game that makes studying difficult subjects feel exciting, generous and easy to start, built for ${ctx.skill === 'Beginner' ? 'a beginner' : 'a builder'} in ${ctx.timebox}. Quality bar: a beginner understands the next action in under 10 seconds, finishes one quest in 3 to 7 minutes, can explain the concept afterward in plain language, and wants one more quest.`,
    problem: 'Studying hard subjects feels heavy before it begins. Existing tools turn learning into flashcards, streak pressure or long lessons. The player wants the excitement of a 16-bit adventure and confidence that five good minutes move them forward.',
    usersPrimary: ctx.answers.some((a) => a.id === 'who' && a.text) ? 'A student who has a hard time starting and sustaining hard study sessions, plus other students like them.' : 'A student studying hard subjects who has difficulty starting and sustaining study sessions.',
    usersSecondary: 'Friends who open a shared quest link and learn the same topic with no install and no account.',
    corePromise: 'Open the game, choose a world, play one short quest, understand one idea better, earn visible rewards and want one more quest.',
    coreLoop: [
      'Choose a subject world.',
      'See a colorful world map with the next quest glowing. Future nodes are visible silhouettes, never hard-locked: prerequisites guide order, and any node can be entered through an assisted path that teaches prerequisites first.',
      'Enter a quest with a friendly guide and one clear learning goal.',
      'Learn through a tiny interactive scene, maximum 90 words before interaction.',
      'Answer through a game action: choose a path, move a character, place a crystal, tune an interval, sort objects, predict an outcome, or select an answer.',
      'Receive immediate celebration, explanation and additive rewards. Wrong answers receive a kind explanation, a free hint or smaller step, and an effort reward.',
      'Unlock a map star, collect a relic, grow the kingdom, or reveal a shortcut.',
      'Victory screen: what was learned in plain language, rewards earned, next quest.',
      'Share the quest or continue.',
    ],
    scope: {
      v1: [
        `${subjects.length} subject worlds with ${capConcepts} concepts and ${capQuestions} questions counted under the cap`,
        'One guide character, one procedural tileset and sprite atlas, one synthesized chiptune theme with 3 unlockable layers, 8 synthesized sound effects, zero external art or audio files',
        'Local save with exact resume, export and import, corruption recovery; deterministic share links; keyboard, touch, screen-reader, reduced-motion and text-scaling support through DOM controls',
        'Additive rewards only: Knowledge Crystals, Effort Sparks capped at 20 per quest, Map Stars, Relics at mastery 0.7 with a delayed-review success',
      ],
      later: ['accounts', 'cloud sync', 'leaderboards', 'user-generated lessons', 'generated curriculum for arbitrary topics', 'native mobile apps', 'payments', 'multiplayer'],
      never: ['lives lost, streak loss, score subtraction or shame screens', 'placeholder lessons or filler screens', 'copied Nintendo or third-party sprites, music, logos or level layouts', 'hard-locked learners with no assisted path'],
    },
    journeys,
    screens: learningGameScreens(),
    systems: learningGameSystems(),
    entities: learningGameEntities(),
    stateMachines: learningGameStateMachines(),
    algorithms: learningGameAlgorithms(),
    content: {
      model: `Subject pack JSON: each subject is a directed concept graph. Concept fields: ${CONCEPT_FIELDS}. Question fields: ${QUESTION_FIELDS}.`,
      seed: [`Shipped concept paths, capped per scope: ${subjectsLine}.`, subjectPacksLine, contentCap],
      authoring: 'Packs live in src/content/*.ts and validate with npm run validate:content. Pack import accepts pasted or uploaded JSON with plain-English validation errors. Full future paths may be listed as plannedConcepts with no playable questions; planned concepts never render placeholder lessons.',
      correctness: 'Every shipped question is reviewed or golden before release. A validator rejects duplicate ids, broken prerequisites, missing hints, missing accessibility text, more than one correct choice unless actionType declares multi-answer, and any question whose correct choice is also listed as a misconception. Model-generated content enters as draft and cannot ship until a human or second independent review pass marks it reviewed. Seeded wrong questions in tests are flagged, not shipped as truth.',
    },
    stack: { runtime: `${ctx.responsiveBrowser ? 'Browser static site (browser on desktop and phone)' : 'Browser static site'}: Node 22 LTS for tooling, no backend`, choices: stackChoices, commands, rejected: ['No Phaser as default for quiz runs (optional upgrade path only if physics or tile movement becomes core)', 'No Howler, no Tone.js: all sound is synthesized, nothing to stream', 'No Tailwind or component library for the custom pixel identity', 'No PixiJS in version one: the scene count and sprite count do not justify it'] },
    files,
    dataStorage: `${ctx.localSave ? 'Data saved on this device to start. ' : ''}Save after every meaningful action to IndexedDB through src/lib/save.ts. localStorage holds only a save-version pointer and settings mirror for instant boot. Export downloads one JSON file with schema version and checksum. Import validates schema and checksum before replacing anything, keeps a backup of the prior save, and reports plainly what changed. Corrupted save: preserve the corrupted copy under a backup key, explain in plain language, offer import or fresh start, never silently wipe.`,
    interfaces: ['src/lib/save.ts: loadProgress, saveProgress, exportSave, importSave, loadCurrentQuest, saveCurrentQuest', 'src/lib/share.ts: encodeShare, decodeShare', 'src/lib/mastery.ts: applyEvidence(mastery, tier), relicEligible(record)', 'src/lib/srs.ts: nextInterval(record, correct), dueReviews(records, now)', 'src/lib/rewards.ts: addCrystals, addEffortSpark (cap 20 per quest), addMapStar', 'src/content/validate.ts: validatePack(pack): { ok, errors[] }'],
    accessibility: ['Canvas is decorative and aria-hidden. Every question, answer, hint and control is a real DOM element in logical focus order with visible focus rings.', 'An aria-live="polite" region announces feedback, rewards and screen changes. Correct and wrong states use icon plus text plus color, never color alone.', 'Colorblind-safe markers add shape coding to answer states. Text scales to 150 percent without overlap at 375px width. Touch targets at least 48px. Captions describe audio cues in the feedback panel.', 'A keyboard-only Playwright script completes a full quest, and a screen-reader script outline in the test file documents the announcement sequence.'],
    performance: ['First playable screen under 2 seconds on a mid-tier phone connection, no layout shift during questions, animation pauses when the tab is hidden, 60fps scene rendering on mid-tier phones.', 'Total JavaScript bundle under 600 KB gzipped, fonts under 180 KB, atlas generated at boot under 50ms, zero raster image downloads.'],
    edgeCases: learningGameEdgeCases(),
    acceptance,
    buildSlices: checkpoints,
    risks: ['Content correctness: every question needs review status and a source note; draft content cannot ship.', 'Scope creep under a one-day cap: content units are counted and anything beyond the cap is listed as later, never placeholder.', 'Farming mastery with effort alone: daily counted gain cap and delayed-review relic gate prevent it.'],
    assumptions: ['Working title Crystal Quest Academy (working-title, name question skipped).', 'Visual mood default: an original 16-bit cavern kingdom of deep teal, purple stone, amber light, red banners, glowing crystals and friendly monsters, in the spirit of a late-game Super Mario World world such as Valley of Bowser. This specific mood is a default, not a user answer. Alternatives offered in readback: bright meadow kingdom, sky observatory, undersea grotto. Adapt mood and craft only. Never copy Nintendo characters, sprites, music, logos, maps or level layouts.', 'Krillion assumption: take short joyful quests, a friendly guide character, instant celebration and visible progress growth. If the user later supplies Krillion traits or images, replace this assumption and rerun only affected design and loop nodes.', 'Consulting ships as a starter pack under the one-day cap. One-tap restore promotes it to a full pack with content changes only.'],
    antiSlop: ['Reference first, adapt never clone. Tokens are law: exact hex, named fonts, spacing scale, radius and motion timings.', 'One focal point per screen. Real learning content only, reviewed before shipping. No placeholder lessons, invented statistics or fake progress.', 'Plain labels that help the player act. No dot-separated clutter, tiny decorative labels, generic gradients, glassmorphism, glow, emoji icons, default SaaS cards, dense settings walls, or dashboard statistics pretending to be a game.', 'Every screen has empty, loading, error and success states. Motion has intent and a reduced-motion variant. Screenshot at 1440 and 375 and revise until the game reads clearly in two seconds.'],
    roles: ['learning game designer', 'frontend engineer', 'pixel interface designer', 'accessible web engineer'],
    scopeCap: [`10 screens sharing one component system: Title, World Select, World Map, Quest Intro, Learning Scene, Question Scene, Feedback, Victory, Collection, Settings. Screens are states of one shell, not 10 separate builds.`, `Shipped subject packs: ${subjectPacksLine.replace(/\n- /g, ' ')}`, contentCap, 'One guide character, one tileset, one sprite atlas generated procedurally in code, one synthesized chiptune theme with 3 unlockable layers, 8 synthesized sound effects. No external art or audio files to source, license or wait for.', 'Local save with exact resume, export and import, corruption recovery. Deterministic share links. Full keyboard, touch, screen-reader, reduced-motion and text-scaling support through DOM controls.'],
  };

  const subjectNodes: NodeDraft[] = subjects.map((subject) => {
    const subjectEvidence = evidenceFor(ctx.signals, `subject:${subject.name.toLowerCase()}`);
    return {
      id: `subject.${subject.id}`,
      kind: 'requirement' as const,
      label: `Subject pack: ${subject.name}`,
      value: `${subject.world}${subject.starterScope ? ' (labeled starter pack, one-tap restore to full pack)' : subject.id === 'consulting' && ctx.promoteConsulting ? ' (full pack restored by user edit)' : ''}: ${subject.concepts.length} concepts, ${subject.concepts.length * subject.questionsPerConcept} questions`,
      source: subjectEvidence ? ('explicit' as const) : ('domain-pack' as const),
      packRule: subject.missing ? 'learning-game:unknown-subject-skeleton' : subjectEvidence ? 'learning-game:subject-pack' : 'learning-game:default-subjects',
      evidence: subjectEvidence,
      confidence: subjectEvidence ? ('high' as const) : ('low' as const),
      affects: ['content', 'screens.world-select', 'acceptance'],
      status: subjectEvidence ? ('accepted' as const) : ('assumption' as const),
      dependsOn: subject.id === 'consulting' ? ['assumption.consulting-starter'] : undefined,
    };
  });

  const draftNodes: NodeDraft[] = [
    { id: 'system.subject-packs', kind: 'system', label: 'Subject pack loader', value: 'JSON packs with concepts, questions, explanations, difficulty, tags and prerequisites; extensible format ships subjects without engine changes.', source: 'domain-pack', packRule: 'learning-game:subject-packs', affects: ['content', 'screens.world-select'], echo: false },
    { id: 'system.concept-graph', kind: 'system', label: 'Concept graph', value: 'Directed graph of concepts with prerequisites, mastery 0 to 1 and review scheduling. Prerequisites guide order and never hard-block.', source: 'domain-pack', packRule: 'learning-game:concept-graph', affects: ['architecture', 'screens.world-map'], echo: false },
    { id: 'system.session-engine', kind: 'system', label: 'Session engine', value: '3 to 7 minute quests built from 30 to 90 second micro-steps, question selection, difficulty ramp, hint ladder, explanation reveal, exact resume.', source: 'domain-pack', packRule: 'learning-game:session-engine', affects: ['core-loop', 'screens.quest-intro', 'acceptance'], echo: false },
    { id: 'system.question-types', kind: 'system', label: 'Question action types', value: 'choose-path, sort, number-line, tune-interval, predict, spot-pattern, fix-machine, sequence rendered as DOM controls with game-action framing.', source: 'domain-pack', packRule: 'learning-game:question-types', affects: ['screens.question-scene', 'content'], echo: false },
    { id: 'system.mastery-engine', kind: 'system', label: 'Mastery engine', value: 'mastery = mastery + (1 - mastery) * gain with gains 0.35 / 0.18 / 0.12 / 0.25 / 0, at most 2 counted gains per concept per day; mastery never decreases.', source: 'domain-pack', packRule: 'learning-game:mastery', affects: ['algorithms', 'acceptance'], echo: false },
    { id: 'algorithm.mastery', kind: 'algorithm', label: 'Mastery formula', value: 'Evidence tiers and gains: first-try correct 0.35; hinted 0.18; retry after wrong and explanation 0.12; delayed review at least 20h 0.25; explanation or hint alone 0. Relic gate: mastery >= 0.7 with at least one delayed-review success. Always-wrong simulation stays below 0.3 with zero relics.', source: 'domain-pack', packRule: 'learning-game:mastery-formula', affects: ['acceptance', 'tests'], echo: false },
    { id: 'algorithm.srs', kind: 'algorithm', label: 'Spaced repetition ladder', value: 'Intervals 1, 3, 7, 16, 35 days then stay at 35. Wrong answer resets to 1 day as a friendly rematch, no overdue language or debt. At most 3 due reviews offered per session, mixed before new concepts, always optional.', source: 'domain-pack', packRule: 'learning-game:srs-ladder', affects: ['architecture', 'tests'], echo: false },
    { id: 'algorithm.adaptive', kind: 'algorithm', label: 'Adaptive difficulty', value: 'Two wrong in a row: difficulty - 1 (floor 1), more visual actionType, pre-open hint 1. Two first-try correct: difficulty + 1 (ceiling 5), add one new variable.', source: 'domain-pack', packRule: 'learning-game:adaptive-difficulty', affects: ['screens.question-scene', 'acceptance'], echo: false },
    { id: 'algorithm.share', kind: 'algorithm', label: 'Share seed and branching', value: 'Share link fixes subject, quest, pool and initial question order from the seed. Adaptation branches after the first answer; result compares concepts and rewards, records branching, never declares a loser.', source: 'domain-pack', packRule: 'learning-game:share-branching', affects: ['system.share-system', 'screens.victory'], echo: false },
    { id: 'system.reward-ledger', kind: 'system', label: 'Additive reward ledger', value: 'Knowledge Crystals, Effort Sparks capped at 20 per quest, Map Stars, Relics, decorations, guide celebration, music layers and titles. Hints cost nothing. No currency buys power or expires.', source: 'domain-pack', packRule: 'learning-game:reward-ledger', affects: ['economy', 'screens.feedback', 'acceptance'], echo: false },
    { id: 'constraint.additive-ledger', kind: 'constraint', label: 'Monotonic reward ledger', value: 'RewardLedgerEntry.amount must be positive and lifetime totals only increase; any write that lowers a total throws in development and is rejected in production.', source: 'domain-pack', packRule: 'learning-game:monotonic-ledger', affects: ['entities.RewardLedger', 'tests'], echo: false },
    { id: 'system.map-progression', kind: 'system', label: 'Map progression', value: 'World map, quest nodes, assisted-path unlock, completed stars and at most 3 due rematch nodes offered per session.', source: 'domain-pack', packRule: 'learning-game:map-progression', affects: ['screens.world-map'], echo: false },
    { id: 'system.share-system', kind: 'system', label: 'Share system', value: 'ShareState { v, subjectId, questId, seed, challengerName? } as base64url in the URL hash, max 512 chars, version checked; no account, no private progress in the URL; malformed input recovers.', source: 'domain-pack', packRule: 'learning-game:share-system', affects: ['screens.victory', 'acceptance'], echo: false },
    { id: 'system.content-authoring', kind: 'system', label: 'Content authoring and validator', value: 'Pack JSON schema, validator, sample packs, draft/reviewed/golden status. Draft content cannot ship; validator rejects duplicate ids, broken prerequisites, missing hints, missing accessibility text and wrong-choice misconceptions.', source: 'domain-pack', packRule: 'learning-game:content-validator', affects: ['content', 'tests'], echo: false },
    { id: 'constraint.content-review', kind: 'constraint', label: 'Content review status', value: 'Every shipped question is reviewed or golden before release. Model-generated content enters as draft and needs human or second independent review.', source: 'domain-pack', packRule: 'learning-game:content-review', affects: ['content', 'lint'], echo: false },
    { id: 'constraint.assisted-unlock', kind: 'constraint', label: 'Assisted unlock, never hard lock', value: 'Prerequisites guide order only. Any node can be entered through an assisted path that teaches prerequisites first, so a struggling learner is never blocked.', source: 'domain-pack', packRule: 'learning-game:assisted-unlock', affects: ['screens.world-map', 'acceptance'], echo: false },
    { id: 'constraint.no-placeholder', kind: 'constraint', label: 'No placeholder lessons', value: 'Planned concepts never render placeholder lessons; a concept without a reviewed question is hidden from the playable path and logged in development.', source: 'domain-pack', packRule: 'learning-game:no-placeholder', evidence: evidenceFor(ctx.signals, 'ban:filler'), affects: ['content', 'lint'], echo: false },
    { id: 'system.save-system', kind: 'system', label: 'Save and resume', value: 'IndexedDB save after every answer, exact resume at the same question, export/import with schema version and checksum, backup of prior save, corrupted copy preserved under a backup key.', source: 'domain-pack', packRule: 'learning-game:save-resume', affects: ['screens.settings', 'acceptance'], echo: false },
    { id: 'system.audio', kind: 'system', label: 'Synthesized audio', value: 'WebAudio chiptune theme at 112 BPM with square lead, triangle bass, noise hats and unlockable layers at subject milestones; 8 effects under 600ms; blocked audio starts muted; mute always reachable.', source: 'style-pack', packRule: 'pixel-16bit:audio', affects: ['design.sound', 'screens.settings'], echo: false },
    { id: 'system.accessibility', kind: 'system', label: 'DOM-overlay accessibility', value: 'Canvas is decorative and aria-hidden; every control, question and answer is a real DOM element in focus order; aria-live announcements; icon plus text plus color; shape-coded colorblind markers; 150 percent text at 375px; 48px targets.', source: 'domain-pack', packRule: 'learning-game:accessibility', affects: ['acceptance', 'screens.settings'], echo: false },
    { id: 'constraint.one-day-scope-cap', kind: 'constraint', label: `Timebox scope cap (${ctx.timebox})`, value: `Counted units: 10 screens on one shell, ${capConcepts} concepts, ${capQuestions} questions, one guide, one tileset and sprite atlas, one theme with 3 layers, 8 effects, zero external art or audio files. Accounts, sync, multiplayer, payments and native apps are later.`, source: 'domain-pack', packRule: 'learning-game:scope-cap', evidence: evidenceFor(ctx.signals, 'timebox:'), affects: ['scope', 'acceptance', 'checkpoints'], echo: false },
    ...subjectNodes,
    ...learningGameScreens().map<NodeDraft>((screen) => ({
      id: `screen.${screen.id}`,
      kind: 'screen' as const,
      label: `Screen: ${screen.name}`,
      value: `${screen.purpose} Primary action: ${screen.primaryAction} States: ${screen.states.join(', ')}.`,
      source: 'domain-pack' as const,
      packRule: 'learning-game:screens',
      affects: ['screens', 'acceptance'],
      echo: false,
    })),
    { id: 'entity.reward-ledger', kind: 'entity', label: 'RewardLedger entity', value: 'RewardLedger { crystals, effortSparks, mapStars, lifetimeEarned } plus append-only RewardLedgerEntry { id, kind, amount > 0, questId, conceptId, at }. Schema rejects negative entries.', source: 'domain-pack', packRule: 'learning-game:entities', affects: ['data', 'acceptance'], echo: false },
    { id: 'entity.mastery-record', kind: 'entity', label: 'MasteryRecord entity', value: 'MasteryRecord { mastery, evidence: { firstTry, hinted, retry, delayedReview }, gainsToday, lastGainDate, reviewIntervalDays, nextReviewAt, lastSuccessAt }.', source: 'domain-pack', packRule: 'learning-game:entities', affects: ['data', 'algorithm.mastery'], echo: false },
    { id: 'entity.question', kind: 'entity', label: 'Question entity', value: 'Question fields include learningGoal, sceneSetup, prompt, actionType, choices, correctReasoning, 3-step hintLadder, difficulty 1 to 5, estimatedSeconds, rewardCrystals, accessibilityText, reviewStatus, sourceNote.', source: 'domain-pack', packRule: 'learning-game:entities', affects: ['content', 'system.content-authoring'], echo: false },
    { id: 'entity.player-progress', kind: 'entity', label: 'PlayerProgress entity', value: 'PlayerProgress { schemaVersion, mastery, rewards, completedQuestIds, relicIds, decorations, titles, lastPlayedAt } plus CurrentQuestState saved after every answer.', source: 'domain-pack', packRule: 'learning-game:entities', affects: ['system.save-system'], echo: false },
    { id: 'requirement.responsive-browser', kind: 'requirement', label: 'Responsive browser architecture', value: 'Static browser app on desktop and phone; 1440 and 375 widths; scene stacks above answers on phone without shrinking body text below 16px.', source: 'domain-pack', packRule: 'learning-game:browser-platform', evidence: evidenceFor(ctx.signals, 'platform:browser-responsive') ?? evidenceFor(ctx.signals, 'platform:'), affects: ['stack', 'design.layout'], echo: false },
    { id: 'requirement.local-save', kind: 'requirement', label: 'Device-local save', value: 'Progress saved on this device in IndexedDB with exact resume and export/import; no accounts in version one.', source: 'domain-pack', packRule: 'learning-game:local-save', evidence: evidenceFor(ctx.signals, 'data:local-save'), affects: ['stack', 'system.save-system'], echo: false },
    { id: 'assumption.consulting-starter', kind: 'assumption', label: 'Consulting starter pack under timebox cap', value: subjects.some((s) => s.id === 'consulting' && s.starterScope) ? 'Consulting ships as a playable starter pack (4 concepts, 8 questions) under the one-day cap. One-tap restore promotes it to a full pack with content changes only.' : `${subjects.filter((s) => s.starterScope).length} subject pack(s) ship as labeled starter scope under the ${ctx.timebox} cap; one-tap restore promotes them.`, source: 'domain-pack', packRule: 'learning-game:consulting-starter', evidence: evidenceFor(ctx.signals, 'subject:consulting'), confidence: 'medium', affects: ['content', 'scope'], echo: false },
    { id: 'test.always-wrong', kind: 'requirement', label: 'Always-wrong simulation test', value: 'A simulated always-wrong player earns effort rewards and assisted progress but stays under mastery 0.3 and unlocks zero relics.', source: 'domain-pack', packRule: 'learning-game:test-always-wrong', affects: ['tests', 'acceptance'], echo: false },
    { id: 'test.no-subtraction', kind: 'requirement', label: 'No-subtraction negative test', value: 'No reward, mastery or lifetime total ever decreases in any test or play path; seeded wrong, duplicate and unreviewed questions fail validation.', source: 'domain-pack', packRule: 'learning-game:test-no-subtraction', evidence: evidenceFor(ctx.signals, 'ban:punishment'), affects: ['tests', 'acceptance'], echo: false },
    { id: 'requirement.share-no-account', kind: 'requirement', label: 'Share without accounts', value: 'Share uses an encoded URL seed carrying no private progress; no accounts in version one; shared play never overwrites the player save.', source: 'domain-pack', packRule: 'learning-game:share-no-account', evidence: evidenceFor(ctx.signals, 'sharing:seed-link'), affects: ['system.share-system', 'scope'], echo: false },
    { id: 'checkpoint.sequence', kind: 'requirement', label: 'Six build checkpoints with verify commands', value: checkpoints.map((cp) => `${cp.name}: ${cp.verify}`).join(' | '), source: 'domain-pack', packRule: 'learning-game:checkpoints', affects: ['checkpoints'], echo: false },
  ];

  return {
    architecture,
    draftNodes: draftNodes.map((draft) => {
      const created = node(draft);
      if (draft.id === 'assumption.consulting-starter') created.status = 'assumption';
      if (draft.id === 'assumption.consulting-starter') created.editable = true;
      return created;
    }),
  };
}

export type { DecisionNode };
void node;
