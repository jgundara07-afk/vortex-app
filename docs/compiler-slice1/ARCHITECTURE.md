# Vortex architecture

File: .vortex/ARCHITECTURE.md

Product: Crystal Quest Academy (working-title)
Domain pack: learning-game — learning-game pack, deterministic, no model lane
Shape: game (confidence: high)
Fidelity: Built from Vortex rules. No model lane ran.

## 1. Product thesis and audience
A browser learning game that makes studying difficult subjects feel exciting, generous and easy to start, built for a beginner in one day. Quality bar: a beginner understands the next action in under 10 seconds, finishes one quest in 3 to 7 minutes, can explain the concept afterward in plain language, and wants one more quest. [intent.learning-game] [answer.user]

Primary audience: A student who has a hard time starting and sustaining hard study sessions, plus other students like them. Secondary: Friends who open a shared quest link and learn the same topic with no install and no account.

## 2. Core loop
1. Choose a subject world.
2. See a colorful world map with the next quest glowing. Future nodes are visible silhouettes, never hard-locked: prerequisites guide order, and any node can be entered through an assisted path that teaches prerequisites first.
3. Enter a quest with a friendly guide and one clear learning goal.
4. Learn through a tiny interactive scene, maximum 90 words before interaction.
5. Answer through a game action: choose a path, move a character, place a crystal, tune an interval, sort objects, predict an outcome, or select an answer.
6. Receive immediate celebration, explanation and additive rewards. Wrong answers receive a kind explanation, a free hint or smaller step, and an effort reward.
7. Unlock a map star, collect a relic, grow the kingdom, or reveal a shortcut.
8. Victory screen: what was learned in plain language, rewards earned, next quest.
9. Share the quest or continue.

[session.short-segments] [system.session-engine]

## 3. Scope by timebox
Timebox: one day.. Skill: Beginner..

In version one:
- 4 subject worlds with 24 concepts and 56 questions counted under the cap
- One guide character, one procedural tileset and sprite atlas, one synthesized chiptune theme with 3 unlockable layers, 8 synthesized sound effects, zero external art or audio files
- Local save with exact resume, export and import, corruption recovery; deterministic share links; keyboard, touch, screen-reader, reduced-motion and text-scaling support through DOM controls
- Additive rewards only: Knowledge Crystals, Effort Sparks capped at 20 per quest, Map Stars, Relics at mastery 0.7 with a delayed-review success

Later:
- accounts
- cloud sync
- leaderboards
- user-generated lessons
- generated curriculum for arbitrary topics
- native mobile apps
- payments
- multiplayer

Never:
- lives lost, streak loss, score subtraction or shame screens
- placeholder lessons or filler screens
- copied Nintendo or third-party sprites, music, logos or level layouts
- hard-locked learners with no assisted path

[constraint.one-day-scope-cap] [timebox.primary] [skill.level]

## 4. User journeys
### first-run
1. Open title
2. Press Play
3. Choose Data Caverns
4. Select the glowing quest node
5. Read quest intro
6. Learn in one interactive scene
7. Answer through a game action
8. Celebrate or get a kind hint with effort reward
9. See victory recap, rewards and next quest
Failure: Missing content or broken save shows a plain recovery screen and offers a fresh quest without losing prior progress.
### returning
1. Open title
2. Continue restores the exact question and rewards
3. World map shows a due rematch node
4. Play the rematch or a new quest
Failure: Corrupted current quest state drops only the current quest; completed mastery and rewards stay.
### sharing
1. Victory screen
2. Share
3. Copy deterministic link
4. Friend opens link on a phone
5. Same initial quest starts
6. Paths branch after the first answer
7. Result compares concepts learned and rewards earned
Failure: Malformed or oversized link shows friendly recovery and never touches an existing save.
### failure
1. Wrong answer
2. Kind explanation and free hint
3. Smaller step or retry
4. Effort reward
5. Assisted path to the learning goal
Failure: Repeated wrong answers lower difficulty to floor 1 and pre-open hint 1; progress is never blocked.

## 5. Screens
- **Title** (title): Open the game with one primary action, working-title logo, parallax cavern and Play, Continue (only if a save exists), Share Quest, Settings. Primary action: Play starts or resumes the next quest in under three clicks.. States: empty, loading, error, success. Original pixel kingdom, working-title logo. Theme starts only after first interaction. [screen.title]
- **World Select** (world-select): Show every subject world with progress, next concept, relic count and estimated quest time. Primary action: Choose one subject world.. States: empty, loading, error, success. Data Caverns, AI Observatory, Chromatic Conservatory, Consulting Guildhall (starter pack labeled when demoted). [screen.world-select]
- **World Map** (world-map): Show the node path on pixel terrain: completed nodes shine, current node pulses, rematch nodes glow, future nodes are silhouettes with an assisted-path entry. Primary action: Select a quest node and start it.. States: empty, loading, error, success. Selecting a node shows concept, time, reward and Start Quest. Prerequisites guide order but never hard-block. [screen.world-map]
- **Quest Intro** (quest-intro): Introduce the guide, one-sentence goal, visual preview and reward before the first question. Primary action: Start the quest.. States: empty, loading, error, success. One clear learning goal per quest. [screen.quest-intro]
- **Learning Scene** (learning-scene): Teach through a tiny interactive scene of at most 90 words before interaction, with replay and plain-language explanation. Primary action: Continue to the question.. States: empty, loading, error, success. Every question teaches before it tests. [screen.learning-scene]
- **Question Scene** (question-scene): Ask one large readable question with a game action, answer tablets, a free hint button, progress gems and pause. No countdown timer. Primary action: Answer through a game action.. States: empty, loading, error, success. Optional speed bonus never reduces base reward. [screen.question-scene]
- **Feedback** (feedback): Celebrate a correct answer with crystal burst, explanation and reward tally. Meet a wrong answer with a kind guide reaction, why, a free hint or smaller step, an effort reward and retry or continue. Primary action: Retry or continue.. States: empty, loading, error, success. No punishment motion, no shame copy, no subtraction. [screen.feedback]
- **Victory** (victory): Show the concept learned, plain recap, rewards, relic if earned, map progress, Next Quest, Replay and Share. Primary action: Next Quest, Replay or Share.. States: empty, loading, error, success. Screenshot-worthy composition. [screen.victory]
- **Collection** (collection): Show relics, mastered concepts, decorations, subject progress and titles as proof of learning, not a stats wall. Primary action: Inspect one relic or mastered concept.. States: empty, loading, error, success. Titles and relics only from earned evidence. [screen.collection]
- **Settings** (settings): Control music volume, effects volume, reduced motion, text size (100, 125, 150 percent), high contrast, colorblind-safe markers, reset progress with confirmation, export and import save. Primary action: Change one setting or export/import save.. States: empty, loading, error, success. Import validates schema before replacing anything and keeps a backup. [screen.settings]

## 6. Systems and responsibilities
- **Subject pack loader** (subject-packs): Load JSON subject packs with concepts, questions, explanations, difficulty, tags and prerequisites. Inputs: pack JSON. Outputs: validated SubjectPack. [system.subject-packs]
- **Concept graph** (concept-graph): Directed graph of concepts with prerequisites, mastery 0 to 1 and review scheduling. Mastery never decreases. Inputs: Concept[], Attempt[]. Outputs: next unlocked concepts, prerequisite path. [system.concept-graph]
- **Session / quest engine** (session-engine): Build 3 to 7 minute quests from 30 to 90 second micro-steps, choose questions, ramp difficulty, open the hint ladder and reveal explanations. Inputs: quest seed, mastery, settings. Outputs: Question[], CurrentQuestState. [system.session-engine]
- **Question action types** (question-types): Render and score choose-path, sort, number-line, tune-interval, predict, spot-pattern, fix-machine and sequence actions through DOM controls. Inputs: Question, player action. Outputs: choice outcome. [system.question-types]
- **Mastery engine** (mastery-engine): Apply evidence-tier mastery gains, daily gain caps and the relic gate. Wrong answers never lower mastery. Inputs: Attempt, MasteryRecord. Outputs: MasteryRecord, relic unlock. [system.mastery-engine]
- **Reward economy** (reward-economy): Append-only reward ledger for Knowledge Crystals, Effort Sparks (cap 20 per quest), Map Stars and Relics. Hints cost nothing. No negative transactions exist in the schema. Inputs: attempt outcome. Outputs: RewardLedgerEntry[]. 
- **Map progression** (map-progression): World map, quest nodes, assisted-path unlock and at most 3 due rematch nodes offered per session, mixed before new concepts. Inputs: mastery, review queue. Outputs: map state. [system.map-progression]
- **Share system** (share-system): Encode subject, quest, pool and seed into a base64url URL hash under 512 characters. Same seed gives the same initial quest. Adaptation may branch after the first answer; the result records branching and never declares a loser. Inputs: ShareState. Outputs: share URL, shared result comparison. [system.share-system]
- **Content authoring and validator** (content-authoring): Pack JSON schema, content validator, sample packs, draft/reviewed/golden review status. Draft or unreviewed content cannot ship. Inputs: pack JSON. Outputs: plain-English validation errors. [system.content-authoring]
- **Save and resume** (save-system): Save after every meaningful action to IndexedDB, export and import with schema version and checksum, keep corrupted copies under a backup key, resume at the exact question. Inputs: progress state. Outputs: PlayerProgress, CurrentQuestState. [system.save-system]
- **Audio** (audio): Synthesized WebAudio chiptune theme with three unlockable layers and eight short effects. Mute and volume always reachable; blocked audio starts muted. Inputs: game events. Outputs: oscillator and noise buffers. [system.audio]
- **Accessibility** (accessibility): Canvas is decorative and aria-hidden. Every question, answer, hint and control is a real DOM element in focus order with visible focus rings and an aria-live region. Inputs: UI state. Outputs: announcements, focus order. [system.accessibility]

## 7. Entities and fields
- **SubjectPack**: id: string; title: string; worldName: string; accentToken: string; conceptIds: string[]; starterScope: boolean. Relationships: has many Concept; has many Question. 
- **Concept**: id: string; subjectId: string; title: string; plainExplanation: string (max 60 words); whyItMatters: string (max 30 words); prerequisiteIds: string[]; misconceptions: {wrongIdea, correction}[]; example: string; sceneType: string; relicId: string; reviewStatus: "draft"|"reviewed"|"golden"; sourceNote: string. Relationships: belongs to SubjectPack; has many Question; has one MasteryRecord. 
- **Question**: id: string (unique); conceptId: string; learningGoal: string; sceneSetup: string; prompt: string; actionType: enum of 8 actions; choices: {id,label,isCorrect,feedback}[] (exactly one correct choice unless actionType declares multi-answer); correctReasoning: string; hintLadder: string[3] (nudge, worked mini-example, near-answer); difficulty: integer (1 to 5); estimatedSeconds: number (30 to 90); rewardCrystals: positive integer; accessibilityText: string; reviewStatus: "draft"|"reviewed"|"golden" (draft cannot ship); sourceNote: string. Relationships: belongs to Concept. [entity.question]
- **Quest**: id: string; subjectId: string; conceptIds: string[]; seed: integer; questionIds: string[]; estimatedMinutes: number (3 to 7). Relationships: has many Question. 
- **MasteryRecord**: mastery: number (0 to 1, never decreases); evidence: {firstTry, hinted, retry, delayedReview} (counts per tier); gainsToday: integer (max 2 counted gains per concept per calendar day); lastGainDate: string; reviewIntervalDays: number (1, 3, 7, 16 or 35); nextReviewAt: string; lastSuccessAt: string. Relationships: belongs to Concept. 
- **RewardLedgerEntry**: id: string; kind: "crystal"|"effort-spark"|"map-star"|"relic"; amount: positive integer (schema rejects amount <= 0); questId: string; conceptId: string; at: string. Relationships: belongs to PlayerProgress; append-only. 
- **RewardLedger**: crystals: integer (monotonic); effortSparks: integer (monotonic, cap 20 per quest); mapStars: integer (monotonic); lifetimeEarned: {crystals, effortSparks, mapStars} (any write that lowers a lifetime total throws in development and is rejected in production). Relationships: has many RewardLedgerEntry. 
- **Unlock**: id: string; kind: "relic"|"decoration"|"title"|"music-layer"; unlockedAt: string; evidence: string (named check that unlocked it). Relationships: belongs to PlayerProgress. 
- **Attempt**: id: string; questionId: string; hintsUsed: integer; firstTry: boolean; eventualSolve: boolean; wrongCount: integer (no failure penalty field). Relationships: belongs to Run. 
- **Run**: id: string; questId: string; seed: integer; answers: Attempt[]; rewardsEarnedThisQuest: integer; startedAt: string. Relationships: has many Attempt. 
- **PlayerProgress**: schemaVersion: integer; mastery: Record<conceptId, MasteryRecord>; rewards: RewardLedger; completedQuestIds: string[]; relicIds: string[]; decorations: string[]; titles: string[]; lastPlayedAt: string. Relationships: has one CurrentQuestState; has many Unlock. 
- **CurrentQuestState**: questId: string; seed: integer; questionIndex: integer; answers: Attempt[]; hintsUsed: integer; rewardsEarnedThisQuest: number; startedAt: string. Relationships: belongs to PlayerProgress; saved after every answer. 
- **ShareState**: v: 1; subjectId: string; questId: string; seed: integer; challengerName: string?. Relationships: encoded base64url in the URL hash, max 512 characters, version-checked. 
- **Settings**: musicVolume: number (0 to 1); effectsVolume: number (0 to 1); muted: boolean; reducedMotion: boolean; textScale: 100|125|150; highContrast: boolean; colorblindMarkers: boolean; scanlines: boolean. Relationships: belongs to PlayerProgress. 

## 8. State machines
- **quest**: states idle, intro, learning, question, feedback-correct, feedback-wrong, retry, victory, paused, resume. Transitions: idle -> intro (Start Quest); intro -> learning (Start); learning -> question (Continue); question -> feedback-correct (correct); question -> feedback-wrong (wrong, no penalty); feedback-wrong -> retry (Retry) or question (Continue with hint); retry -> feedback-correct (retry correct); feedback-correct -> question (Next) or victory (last question); question -> paused (Pause); paused -> resume (exact question); victory -> idle (Next Quest, Replay or Share).
- **mastery**: states new, learning, familiar, mastered, due-rematch. Transitions: new -> learning (first evidence); learning -> familiar (mastery >= 0.4); familiar -> mastered (mastery >= 0.7 and delayed-review success); mastered -> due-rematch (nextReviewAt <= now, optional); due-rematch -> mastered (review correct, additive).

## 9. Algorithms and formulas
- **mastery**: Mastery per concept is 0 to 1 and never decreases. Gains apply as mastery = mastery + (1 - mastery) * gain. Formula: `gains: first-try correct without hint 0.35; correct after one or more hints 0.18; correct on retry after a wrong answer and explanation 0.12; delayed review correct at least 20 hours after first success 0.25; reading an explanation or using a hint alone 0. At most 2 mastery gains per concept per calendar day count. Relics unlock only at mastery >= 0.7 with at least one delayed-review success. An always-wrong simulation stays below mastery 0.3 and unlocks zero relics.`. [algorithm.mastery]
- **srs**: Spaced repetition ladder on each correct answer: 1, 3, 7, 16, 35 days, then stays at 35. A wrong answer resets the interval to 1 day and returns the concept as a friendly rematch with no overdue language, debt or penalty. Formula: `intervalDays = [1, 3, 7, 16, 35][min(successStreak, 4)], nextReviewAt = lastSuccessAt + intervalDays. Due reviews: at most 3 due reviews offered per session, mixed before new concepts, always optional.`. [algorithm.srs]
- **adaptive**: Two wrong answers in a row shrink the next step: difficulty - 1 (floor 1), switch to a more visual actionType, pre-open hint level 1. Two first-try correct answers raise difficulty + 1 (ceiling 5) and add one new variable. Formula: `if consecutiveWrong >= 2: difficulty = max(1, difficulty - 1), hintLevel = max(hintLevel, 1); if consecutiveFirstTryCorrect >= 2: difficulty = min(5, difficulty + 1).`. [algorithm.adaptive]
- **rewards**: Additive only. Knowledge Crystals for completed learning steps, Effort Sparks for retrying or reading explanations after a wrong answer with cap 20 per quest, Map Stars for quest completion, Relics at the mastery gate, decorations per subject progress, music layers at milestones, curiosity titles. Hints cost nothing. No currency buys power, skips learning or expires. Nothing is subtracted, decayed or reset by absence. Formula: `ledger.amount > 0 enforced by schema; lifetimeEarned only increases; effortSparksThisQuest <= 20.`. 
- **share**: A share link fixes subject, quest, question pool and initial question order from its seed (mulberry32). Adaptation may branch after the first answer based on each player response. The shared result compares concepts learned and rewards earned, records that paths branched, and never declares a loser. Formula: `seed = share.seed; questionOrder = shuffle(pool, mulberry32(seed)); branchAfterAnswer = 1.`. [algorithm.share]
- **content-validator**: Reject duplicate ids, broken prerequisites, missing hints, missing accessibility text, more than one correct choice unless actionType declares multi-answer, any question whose correct choice is also listed as a misconception, and any draft or unreviewed question. Formula: `valid = schemaOk && hints.length === 3 && reviewStatus in [reviewed, golden] && !misconceptionIsCorrect.`. 

## 10. Content model and seed content
Subject pack JSON: each subject is a directed concept graph. Concept fields: `id`, `subjectId`, `title`, `plainExplanation` (max 60 words), `whyItMatters` (max 30 words), `prerequisiteIds`, `misconceptions` (array of `{wrongIdea, correction}`), `example`, `sceneType`, `relicId`, `reviewStatus` (`draft`, `reviewed`, `golden`), `sourceNote`. Question fields: `id`, `conceptId`, `learningGoal`, `sceneSetup`, `prompt`, `actionType` (`choose-path`, `sort`, `number-line`, `tune-interval`, `predict`, `spot-pattern`, `fix-machine`, `sequence`), `choices` (array of `{id, label, isCorrect, feedback}`), `correctReasoning`, `hintLadder` (exactly 3 hints: nudge, worked mini-example, near-answer), `difficulty` (integer 1 to 5), `estimatedSeconds`, `rewardCrystals`, `accessibilityText`, `reviewStatus`, `sourceNote`.

- Shipped concept paths, capped per scope: Data Science (8): Variable, Distribution, Mean and Median, Variance, Correlation, Causation, Sampling and Bias, Overfitting. AI Engineering (6): Token, Embedding, Attention, Context Window, Retrieval, Evaluation. Consulting starter (4): Problem Framing, Issue Tree, Hypothesis, Recommendation. Chromatic Music Theory (6): Semitone, Chromatic Scale, Interval, Major Scale, Chord, Chromatic Passing Tone.
- Data Science pack: 8 concepts, 24 questions (3 per concept).
- AI Engineering pack: 6 concepts, 12 questions (2 per concept).
- Consulting starter pack: 4 concepts, 8 questions (2 per concept), same format, labeled starter scope.
- Chromatic Music Theory pack: 6 concepts, 12 questions (2 per concept).
- Total content cap: 24 concepts, 56 questions. Every question carries explanation, misconception notes, three-level hint ladder and accessibility text. Content beyond the cap is later scope, listed as non-goals, never placeholder lessons.

Authoring: Packs live in src/content/*.ts and validate with npm run validate:content. Pack import accepts pasted or uploaded JSON with plain-English validation errors. Full future paths may be listed as plannedConcepts with no playable questions; planned concepts never render placeholder lessons.

Correctness: Every shipped question is reviewed or golden before release. A validator rejects duplicate ids, broken prerequisites, missing hints, missing accessibility text, more than one correct choice unless actionType declares multi-answer, and any question whose correct choice is also listed as a misconception. Model-generated content enters as draft and cannot ship until a human or second independent review pass marks it reviewed. Seeded wrong questions in tests are flagged, not shipped as truth.

[system.content-authoring] [constraint.content-review] [constraint.no-placeholder]

## 11. Design translation
Style pack: pixel-16bit — pixel-16bit style pack (explicit user look intent)
Aesthetic: 16-bit pixel platformer. 16-bit pixel platformer, lush cavern kingdom under the labeled mood assumption, warm light against deep teal and purple stone, red banners as focal accents, amber crystals, cream text panels. Rich but readable. One focal point per screen. Happy, not scary: friendly monsters, warm light, no horror palette.
Tokens: cavern-teal #123B3C, dark-stone #241B33, purple-rock #4B2E5F, amber #F2B544, crystal-cyan #62D6D0, banner-red #C63B3B, leaf-green #58A65C, cream #FFF1CF, ink #1D1626, lavender #D8CDE8
Type: Display Press Start 2P; Body Nunito; Mono IBM Plex Mono
Layout: Internal game resolution 480 by 270, integer-scaled to fit, letterboxed with cavern color. Desktop stage 16:9. Phone portrait stacks scene above answers without shrinking body text below 16px. HUD at edges. Question text in a cream parchment panel with ink text. Answer targets at least 48px tall, 8px minimum gap. Map nodes at least 56px touch targets. Spacing scale 4, 8, 12, 16, 24, 32px. Radius 8px panels, 4px tablets, pill only for progress gems.
Material and motion: Limited-palette shading: each material gets base, shadow and highlight from the token set plus one darker and one lighter step. No smooth gradients, no glassmorphism, no generic glow. Light comes from crystals, torches and windows as deliberate pixel clusters. Dithering allowed for cavern depth and sky transitions. Panels use hard pixel edges, 2px borders and stepped shadows. Squash and stretch on jumps, crystal sparkle, map node pulse, banner wave, guide celebration, screen wipe between worlds, reward tally count-up. Durations 180 to 350ms, easing cubic-bezier(.2,.8,.2,1). No flashing above 3 flashes per second. Reduced motion disables parallax, shake, wipe and count-up while preserving every state change and reward.
Sound: WebAudio chiptune theme, original melody in C major pentatonic over a I-V-vi-IV loop at 112 BPM, square-wave lead, triangle bass, noise-hat percussion, arpeggio layer. Layers unlock at subject milestones: bass at start, arpeggio after first quest, harmony after first relic. Eight effects: select, correct, wrong-kind, hint, crystal, relic, map unlock, victory, each under 600ms, synthesized from oscillators and noise buffers. No copied melodies or effects from any existing game. Mute and volume always reachable. Audio starts only after user interaction; blocked audio starts muted with a clear sound button and never fails the game.
[style.pack] [style.tokens] [look.pixel-16bit] [style.motion] [style.sound]

## 12. Stack and libraries
Runtime: Browser static site (browser on desktop and phone): Node 22 LTS for tooling, no backend
- **runtime and package manager**: Node 22 LTS with npm and a committed package-lock.json. Why: Pinned installs, no floating ranges beyond patch. Licence: MIT. Rejected: pnpm workspace, bun. Revisit: Revisit only if a dependency requires another runtime..
- **app shell, static build**: React 19 + TypeScript 5 strict + Vite 6. Why: One static site output deployable to any host with no backend. Licence: MIT. Rejected: Next.js server rendering, Phaser first. Revisit: Revisit only if server features become required..
- **state store**: Zustand 5. Why: One store with slices progress, quest, settings and ui. Licence: MIT. Rejected: Redux Toolkit, Context only. Revisit: None for version one..
- **rendering**: Canvas 2D for scenes; DOM for every control, question and answer. Why: Scene count and sprite count do not justify a game engine. Canvas stays decorative and aria-hidden. Licence: MIT. Rejected: PixiJS in version one. Revisit: Frame time above 16ms on a mid-tier phone with all layers animating..
- **audio**: WebAudio API directly with a small synth module. Why: All sound is synthesized, nothing to stream. Licence: MIT. Rejected: Howler, Tone.js. Revisit: Sampled instruments or recorded voice added later..
- **storage**: IndexedDB through a typed wrapper in src/lib/save.ts; localStorage only for a save-version pointer and settings mirror. Why: Progress, mastery, rewards, settings and current quest state survive reloads and phone browsers. Licence: MIT. Rejected: localStorage as the only store, remote database. Revisit: None for version one..
- **tests**: Vitest for unit and content validation, Playwright for end-to-end quest, keyboard-only completion, share-link reproduction and 1440/375 screenshots. Why: Unit rules and real browser flows are both proven. Licence: MIT. Rejected: Jest, Cypress. Revisit: None for version one..
- **styling**: CSS variables and plain CSS modules. Why: The pixel identity is custom and small. Licence: MIT. Rejected: Tailwind, component library. Revisit: None for version one..
Rejected as defaults: No Phaser as default for quiz runs (optional upgrade path only if physics or tile movement becomes core); No Howler, no Tone.js: all sound is synthesized, nothing to stream; No Tailwind or component library for the custom pixel identity; No PixiJS in version one: the scene count and sprite count do not justify it

## 13. File tree and module boundaries
```text
index.html  # Static entry document with the app root.
package.json  # Pinned versions and exact scripts: dev, validate:content, test, build, preview, test:e2e.
vite.config.ts  # Static build, base path and React plugin.
tsconfig.json  # TypeScript strict mode.
public/fonts/  # Self-hosted woff2 subsets for Press Start 2P, Nunito 400/700 and IBM Plex Mono with OFL licence files.
src/main.tsx  # React root and style imports.
src/App.tsx  # One shell switching the ten screen states.
src/styles/tokens.css  # Palette, type, spacing, radius and motion tokens as CSS variables.
src/styles/app.css  # Shared component recipes, layout and responsive rules.
src/store/gameStore.ts  # Zustand store with slices progress, quest, settings, ui.
src/lib/save.ts  # IndexedDB wrapper, export/import with checksum, corruption recovery.
src/lib/share.ts  # ShareState base64url encode and decode, version and length checks.
src/lib/rng.ts  # Seeded mulberry32 random source.
src/lib/mastery.ts  # Mastery evidence tiers, daily cap and relic gate.
src/lib/srs.ts  # Review interval ladder and due queue.
src/lib/rewards.ts  # Additive reward ledger with monotonic guard and effort cap.
src/game/tiles.ts  # 16 by 16 palette-indexed tile maps rendered to a boot-time atlas.
src/game/sprites.ts  # Palette-indexed guide and prop sprite frames.
src/game/renderer.ts  # Canvas 2D scene renderer with parallax layers.
src/game/audio.ts  # WebAudio synth: theme layers and eight effects.
src/content/types.ts  # SubjectPack, Concept and Question types.
src/content/dataScience.ts  # Data Science pack content.
src/content/aiEngineering.ts  # AI Engineering pack content.
src/content/musicTheory.ts  # Chromatic Music Theory pack content.
src/content/consulting.ts  # Consulting starter pack content, labeled starter scope.
src/content/validate.ts  # Content validator with plain-English errors.
src/screens/Title.tsx  # Title screen.
src/screens/WorldSelect.tsx  # World select screen.
src/screens/WorldMap.tsx  # World map screen with assisted paths and rematch nodes.
src/screens/Quest.tsx  # Quest intro, learning, question, feedback and pause states.
src/screens/Victory.tsx  # Victory recap, rewards and share.
src/screens/Collection.tsx  # Relics, mastered concepts, decorations and titles.
src/screens/Settings.tsx  # Settings and save import/export.
src/components/Hud.tsx  # HUD: coins, stars, world, quest, mastery bar.
src/components/AnswerTablet.tsx  # Answer control with 48px minimum target and keyboard support.
src/components/Guide.tsx  # Guide sprite with idle, celebrate, think and wave frames.
src/components/ProgressGems.tsx  # Quest progress gems.
tests/mastery.test.ts  # Mastery tiers, farming cap and always-wrong simulation.
tests/srs.test.ts  # SRS interval ladder and due queue.
tests/share.test.ts  # Seed determinism, branching after first answer and malformed link recovery.
tests/save.test.ts  # Exact resume, export/import round trip and corruption recovery.
tests/content.test.ts  # Content validator rejects duplicate, broken, unreviewed and contradictory questions.
tests/e2e/quest.spec.ts  # Playwright: mouse, keyboard and touch quest completion with screenshots at 1440 and 375.
```

## 14. Data storage, migration and privacy
Data saved on this device to start. Save after every meaningful action to IndexedDB through src/lib/save.ts. localStorage holds only a save-version pointer and settings mirror for instant boot. Export downloads one JSON file with schema version and checksum. Import validates schema and checksum before replacing anything, keeps a backup of the prior save, and reports plainly what changed. Corrupted save: preserve the corrupted copy under a backup key, explain in plain language, offer import or fresh start, never silently wipe.

[system.save-system] [requirement.local-save] [data.local-save]

## 15. Local interfaces
- src/lib/save.ts: loadProgress, saveProgress, exportSave, importSave, loadCurrentQuest, saveCurrentQuest
- src/lib/share.ts: encodeShare, decodeShare
- src/lib/mastery.ts: applyEvidence(mastery, tier), relicEligible(record)
- src/lib/srs.ts: nextInterval(record, correct), dueReviews(records, now)
- src/lib/rewards.ts: addCrystals, addEffortSpark (cap 20 per quest), addMapStar
- src/content/validate.ts: validatePack(pack): { ok, errors[] }

## 16. Accessibility
- Canvas is decorative and aria-hidden. Every question, answer, hint and control is a real DOM element in logical focus order with visible focus rings.
- An aria-live="polite" region announces feedback, rewards and screen changes. Correct and wrong states use icon plus text plus color, never color alone.
- Colorblind-safe markers add shape coding to answer states. Text scales to 150 percent without overlap at 375px width. Touch targets at least 48px. Captions describe audio cues in the feedback panel.
- A keyboard-only Playwright script completes a full quest, and a screen-reader script outline in the test file documents the announcement sequence.

## 17. Performance budgets
- First playable screen under 2 seconds on a mid-tier phone connection, no layout shift during questions, animation pauses when the tab is hidden, 60fps scene rendering on mid-tier phones.
- Total JavaScript bundle under 600 KB gzipped, fonts under 180 KB, atlas generated at boot under 50ms, zero raster image downloads.

## 18. Edge cases and failure states
1. **Repeated wrong answers**: Shrink the step, show a worked example, reward effort, assisted path always reaches the next learning goal. Progress is never blocked. Test: Always-wrong player still advances through assisted path and stays under mastery 0.3.
2. **Close mid-quest**: Resume at the exact question, rewards and hints preserved. Test: Save after every answer; reload restores questionIndex, hintsUsed and rewardsEarnedThisQuest.
3. **Malformed or oversized share link**: Friendly recovery screen, fresh quest offered, existing save untouched. Length cap 512 characters, version checked. Test: Tampered base64url and overlong payload route to recovery without touching the save.
4. **Corrupted save**: Preserve the corrupted copy under a backup key, explain in plain language, offer import or fresh start, never silently wipe. Test: Invalid JSON keeps backup key and shows plain recovery copy.
5. **Blocked audio**: Muted start, clear sound button, game fully playable. Audio starts only after user interaction. Test: Audio context rejected leaves every flow working and sound button visible.
6. **Narrow phone**: Scene stacks above answers, body text stays 16px or larger, targets stay 48px or larger, 150 percent text scaling without overlap at 375px. Test: 375 x 812 screenshot has no overlap and no sideways scroll.
7. **Concept without a reviewed question**: Hidden from the playable path, logged in development, never a placeholder lesson. Test: A concept with only draft questions does not appear as a playable node.
8. **Keyboard only**: Every action reachable, focus visible, no hover-only controls, logical focus order, aria-live announcements. Test: Keyboard-only Playwright script completes a full quest.
9. **Reduced motion**: Parallax, shake, wipe and count-up off; feedback and rewards unchanged; motion never required to understand state. Test: Reduced-motion run completes and shows the same rewards.
10. **Shared quest with existing progress**: A shared quest plays without overwriting the player save. Rewards from shared play merge additively only after completion confirmation. Test: Play a share link with an existing save; prior progress stays intact until confirm.
11. **Always-wrong farming**: Effort cap (20 per quest), two daily counted mastery gains and the delayed-review relic gate keep an always-wrong player under mastery 0.3 with zero relics while still feeling rewarded. Test: Simulated always-wrong player: mastery < 0.3, zero relics, rewards only increase.
12. **Clock changes**: Spaced repetition uses stored timestamps defensively. A clock moved backward never makes reviews overdue-punitive or erases progress. Test: Moving system clock back keeps progress and does not show debt copy.

## 19. Acceptance tests
- [a1] Start a run from Title in under three clicks. Command: `npm run test:e2e` Expected: Playwright reaches Question Scene from Title in at most three clicks.
- [a2] Complete one Data Science correlation-versus-causation quest in under seven minutes; victory recap explains the concept in plain language. Command: `npm run test:e2e` Expected: Quest completes; recap lists the concept and reward total.
- [a3] No reward, mastery or lifetime total ever decreases in any test or play path; always-wrong player stays under mastery 0.3 with zero relics. Command: `npm test` Expected: tests/mastery.test.ts and tests/rewards.test.ts pass; simulated always-wrong player mastery < 0.3, relics = 0.
- [a4] A wrong answer gives a kind hint, effort reward and smaller step; hints are free; no subtraction anywhere. Command: `npm test` Expected: Feedback copy contains no subtraction, streak loss or lives; hint opens free; effort sparks increase by 1 up to cap 20.
- [a5] Close the browser mid-quest and resume at the exact question with rewards and hints preserved. Command: `npm test` Expected: Save after every answer restores questionIndex, hintsUsed and rewardsEarnedThisQuest.
- [a6] A share link reproduces the same initial quest; two players with different answers branch after the first answer and never see a loser screen. Command: `npm test` Expected: tests/share.test.ts passes determinism, branching and malformed-link recovery.
- [a7] Content validator exits 0 only when every shipped question is reviewed or golden, has three hints, accessibility text and valid misconceptions. Command: `npm run validate:content` Expected: Exit 0 for 56 questions; seeded duplicate, unreviewed and contradictory questions fail in tests.
- [a8] Keyboard-only and reduced-motion play complete a full quest; text scales to 150 percent at 375px without overlap. Command: `npm run test:e2e` Expected: Keyboard script and reduced-motion script finish a quest; 375 x 812 screenshots show no overlap.
- [a9] Screenshots at 1440 and 375 show the pixel identity: pixel tiles and sprites, limited palette, HUD, no blurry sprites. Command: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812 with image-rendering pixelated.
- [a10] No placeholder lesson, screen, stat or TODO ships. Command: `npm run validate:content` Expected: Validator rejects placeholder copy and draft content; grep for TODO and lorem is empty.
- [a11] Imported invalid subject pack shows plain errors and does not corrupt the existing save. Command: `npm test` Expected: Import validation rejects bad JSON and keeps the prior save with a backup.
- [a12] Timebox fit: one one day build ships 24 concepts and 56 questions, one guide, one tileset, one synthesized theme and eight effects with zero external art or audio files. Command: `npm run build` Expected: Build report prints bundle under 600 KB gzipped and font payload under 180 KB.

## 20. Build slices
- **Checkpoint 1, playable shell**: Title, World Select, World Map, Quest Intro, Learning, Question, Feedback and Victory screens with one Data Science quest completable start to finish with procedural tiles and guide. Files: src/App.tsx, src/screens/, src/game/tiles.ts, src/game/sprites.ts, src/components/. Detail: One shell with screen states. Guide sprite with named frame counts. Answer targets at least 48px. Verify: `npm run build && npm run test:e2e`. Expected: Exit 0; Playwright completes the quest by mouse, keyboard and touch.
- **Checkpoint 2, learning engine**: Concept graph, mastery formula, SRS intervals, adaptive difficulty, hint ladder, additive ledger with monotonic guard, save and exact resume, export and import, corruption recovery. Files: src/lib/mastery.ts, src/lib/srs.ts, src/lib/rewards.ts, src/lib/save.ts, src/store/gameStore.ts. Detail: Evidence tiers 0.35/0.18/0.12/0.25/0, cap 2 counted gains per concept per day, relic gate 0.7 with delayed-review success. Effort sparks cap 20 per quest. Verify: `npm test`. Expected: Exit 0; mastery farming, SRS progression, exact resume, corruption recovery and monotonic reward tests pass.
- **Checkpoint 3, content packs at cap**: 24 concepts and 56 questions across 4 packs, consulting labeled starter when present, every question reviewed with hints, misconceptions and accessibility text. Files: src/content/dataScience.ts, src/content/aiEngineering.ts, src/content/musicTheory.ts, src/content/consulting.ts, src/content/validate.ts. Detail: Draft content cannot ship. Planned concepts never render placeholder lessons. Verify: `npm run validate:content`. Expected: Exit 0; seeded wrong, duplicate and unreviewed questions fail validation in tests.
- **Checkpoint 4, pixel world and audio**: Parallax worlds, guide animation, dithering, crystal effects, synthesized theme with 3 layers, 8 effects and reduced motion. Files: src/game/renderer.ts, src/game/audio.ts, src/styles/tokens.css. Detail: 16 by 16 tiles, 32 by 32 guide, zero raster downloads, atlas under 50ms. Original melody at 112 BPM, no copied music. Verify: `npm run test:e2e`. Expected: Screenshots at 1440 and 375 in test-results/shots/; no blurry sprites; theme loops without clicks; contrast pairs match tokens.
- **Checkpoint 5, sharing and collection**: Deterministic share links with branching adaptation, relics at the mastery gate, collection screen and complete settings. Files: src/lib/share.ts, src/screens/Collection.tsx, src/screens/Settings.tsx. Detail: ShareState in URL hash, base64url, max 512 chars, version checked. Malformed input recovers to a friendly screen. Verify: `npm test && npm run test:e2e`. Expected: Shared link reproduces the initial quest; malformed link recovers; two-player branching test passes; export and import round trip passes.
- **Checkpoint 6, final audit**: Accessibility script, performance budgets, phone layout, keyboard flow, save corruption, blocked audio and anti-slop review against tokens. Files: tests/e2e/quest.spec.ts, README.md. Detail: Report named checks passed over checks total, blocked items and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e`. Expected: All pass; screenshots reviewed; no placeholder content; no filler screens.

## 21. Risks, open questions, editable assumptions
Risks:
- Content correctness: every question needs review status and a source note; draft content cannot ship.
- Scope creep under a one-day cap: content units are counted and anything beyond the cap is listed as later, never placeholder.
- Farming mastery with effort alone: daily counted gain cap and delayed-review relic gate prevent it.

Assumptions:
- assumption.reference.krillion (Assumption for Krillion, default / assumption): Take short joyful quests, a friendly guide character, instant celebration and visible progress growth (editable assumption for Krillion; its traits were not supplied). If the user later supplies Krillion traits or images, replace this assumption and rerun only affected design and loop nodes. Do not invent facts about Krillion and do not copy its assets, characters, music or layouts.
- name.working-title (Working title (editable assumption), default / assumption): Crystal Quest Academy
- assumption.mood (Default visual mood (not user intent), default / assumption): Visual mood default: an original 16-bit cavern kingdom of deep teal, purple stone, amber light, red banners, glowing crystals and friendly monsters, in the spirit of a late-game Super Mario World world such as Valley of Bowser. This specific mood is a default assumption, not a user answer. Alternatives offered in readback: bright meadow kingdom, sky observatory, undersea grotto. Adapt mood and craft only. Never copy Nintendo characters, sprites, music, logos, maps or level layouts.
- assumption.consulting-starter (Consulting starter pack under timebox cap, domain-pack / assumption): Consulting ships as a playable starter pack (4 concepts, 8 questions) under the one-day cap. One-tap restore promotes it to a full pack with content changes only.

Conflict resolutions:
- scope-vs-timebox: Full domain pack scope versus one day timebox. Winner timebox over domain-pack. Timebox wins: one day keeps the core screens, rules and tests, and moves the rest to the later list. Nothing is silently dropped; each trimmed item is named as later scope.

Clarifying questions from this compile:
- None.

## 22. Anti-slop and domain bans
- Reference first, adapt never clone. Tokens are law: exact hex, named fonts, spacing scale, radius and motion timings.
- One focal point per screen. Real learning content only, reviewed before shipping. No placeholder lessons, invented statistics or fake progress.
- Plain labels that help the player act. No dot-separated clutter, tiny decorative labels, generic gradients, glassmorphism, glow, emoji icons, default SaaS cards, dense settings walls, or dashboard statistics pretending to be a game.
- Every screen has empty, loading, error and success states. Motion has intent and a reduced-motion variant. Screenshot at 1440 and 375 and revise until the game reads clearly in two seconds.
- Style ban: No glassmorphism, no smooth gradients, no generic glow, no generic SaaS cards, no dashboard defaults.
- Style ban: Use the pixel display font for headings and HUD with readable sans for body text. No body text in the pixel display font. No tiny uppercase decorative labels.
- Style ban: No copied Nintendo characters, sprites, music, logos, maps or level layouts.

## 23. Inference provenance summary
Decision nodes: 74. Non-echo inference nodes: 72. Assumptions: 4. Bans: 3.
- intent.learning-game [intent] (explicit, high): Learning game intent
- reward.additive-only [mechanic] (explicit, high): Additive-only rewards
- ban.punishment [ban] (explicit, high): No punishment ban
- ban.filler [ban] (explicit, high): No filler ban
- session.short-segments [requirement] (explicit, high): Small study segments
- share.seed-link [requirement] (explicit, high): Share with friends
- sound.theme [requirement] (explicit, high): Catchy original theme
- platform.browser [constraint] (explicit, high): Platform from the final specifics
- data.local-save [constraint] (explicit, high): Device-local data
- timebox.primary [constraint] (explicit, high): Timebox
- skill.level [constraint] (explicit, high): Builder skill level
- reference.krillion [requirement] (explicit, medium): Named reference: Krillion
- assumption.reference.krillion [assumption] (default / assumption, low): Assumption for Krillion
- answer.user [intent] (explicit, high): Who it is for
- answer.success [intent] (explicit, high): Success as stated
- name.working-title [assumption] (default / assumption, low): Working title (editable assumption)
- look.pixel-16bit [style] (explicit, high): Explicit pixel 16-bit look
- assumption.mood [assumption] (default / assumption, low): Default visual mood (not user intent)
- style.pack [design] (style-pack, pixel-16bit:aesthetic, high): Style pack
- style.tokens [design] (style-pack, pixel-16bit:tokens, high): Palette tokens
- style.contrast [design] (style-pack, pixel-16bit:contrast, high): Contrast pairs
- style.typography [design] (style-pack, pixel-16bit:typography, high): Typography roles
- style.layout [design] (style-pack, pixel-16bit:layout, high): Layout and targets
- style.rendering [design] (style-pack, pixel-16bit:rendering, high): Rendering and material
- style.motion [design] (style-pack, pixel-16bit:motion, high): Motion
- style.sound [design] (style-pack, pixel-16bit:sound, high): Sound
- style.bans [design] (style-pack, pixel-16bit:bans, high): Style bans
- system.subject-packs [system] (domain-pack, learning-game:subject-packs, high): Subject pack loader
- system.concept-graph [system] (domain-pack, learning-game:concept-graph, high): Concept graph
- system.session-engine [system] (domain-pack, learning-game:session-engine, high): Session engine
- system.question-types [system] (domain-pack, learning-game:question-types, high): Question action types
- system.mastery-engine [system] (domain-pack, learning-game:mastery, high): Mastery engine
- algorithm.mastery [algorithm] (domain-pack, learning-game:mastery-formula, high): Mastery formula
- algorithm.srs [algorithm] (domain-pack, learning-game:srs-ladder, high): Spaced repetition ladder
- algorithm.adaptive [algorithm] (domain-pack, learning-game:adaptive-difficulty, high): Adaptive difficulty
- algorithm.share [algorithm] (domain-pack, learning-game:share-branching, high): Share seed and branching
- system.reward-ledger [system] (domain-pack, learning-game:reward-ledger, high): Additive reward ledger
- constraint.additive-ledger [constraint] (domain-pack, learning-game:monotonic-ledger, high): Monotonic reward ledger
- system.map-progression [system] (domain-pack, learning-game:map-progression, high): Map progression
- system.share-system [system] (domain-pack, learning-game:share-system, high): Share system
- system.content-authoring [system] (domain-pack, learning-game:content-validator, high): Content authoring and validator
- constraint.content-review [constraint] (domain-pack, learning-game:content-review, high): Content review status
- constraint.assisted-unlock [constraint] (domain-pack, learning-game:assisted-unlock, high): Assisted unlock, never hard lock
- constraint.no-placeholder [constraint] (domain-pack, learning-game:no-placeholder, high): No placeholder lessons
- system.save-system [system] (domain-pack, learning-game:save-resume, high): Save and resume
- system.audio [system] (style-pack, pixel-16bit:audio, high): Synthesized audio
- system.accessibility [system] (domain-pack, learning-game:accessibility, high): DOM-overlay accessibility
- constraint.one-day-scope-cap [constraint] (domain-pack, learning-game:scope-cap, high): Timebox scope cap (one day)
- subject.data-science [requirement] (explicit, learning-game:subject-pack, high): Subject pack: Data Science
- subject.AI-engineering [requirement] (explicit, learning-game:subject-pack, high): Subject pack: AI Engineering
- subject.consulting [requirement] (explicit, learning-game:subject-pack, high): Subject pack: Consulting
- subject.chromatic-music-theory [requirement] (explicit, learning-game:subject-pack, high): Subject pack: Chromatic Music Theory
- screen.title [screen] (domain-pack, learning-game:screens, high): Screen: Title
- screen.world-select [screen] (domain-pack, learning-game:screens, high): Screen: World Select
- screen.world-map [screen] (domain-pack, learning-game:screens, high): Screen: World Map
- screen.quest-intro [screen] (domain-pack, learning-game:screens, high): Screen: Quest Intro
- screen.learning-scene [screen] (domain-pack, learning-game:screens, high): Screen: Learning Scene
- screen.question-scene [screen] (domain-pack, learning-game:screens, high): Screen: Question Scene
- screen.feedback [screen] (domain-pack, learning-game:screens, high): Screen: Feedback
- screen.victory [screen] (domain-pack, learning-game:screens, high): Screen: Victory
- screen.collection [screen] (domain-pack, learning-game:screens, high): Screen: Collection
- screen.settings [screen] (domain-pack, learning-game:screens, high): Screen: Settings
- entity.reward-ledger [entity] (domain-pack, learning-game:entities, high): RewardLedger entity
- entity.mastery-record [entity] (domain-pack, learning-game:entities, high): MasteryRecord entity
- entity.question [entity] (domain-pack, learning-game:entities, high): Question entity
- entity.player-progress [entity] (domain-pack, learning-game:entities, high): PlayerProgress entity
- requirement.responsive-browser [requirement] (domain-pack, learning-game:browser-platform, high): Responsive browser architecture
- requirement.local-save [requirement] (domain-pack, learning-game:local-save, high): Device-local save
- assumption.consulting-starter [assumption] (domain-pack / assumption, learning-game:consulting-starter, medium): Consulting starter pack under timebox cap
- test.always-wrong [requirement] (domain-pack, learning-game:test-always-wrong, high): Always-wrong simulation test
- test.no-subtraction [requirement] (domain-pack, learning-game:test-no-subtraction, high): No-subtraction negative test
- requirement.share-no-account [requirement] (domain-pack, learning-game:share-no-account, high): Share without accounts
- checkpoint.sequence [requirement] (domain-pack, learning-game:checkpoints, high): Six build checkpoints with verify commands
- conflict.scope-vs-timebox [constraint] (domain-pack, conflict:timebox>domain-pack, high): Conflict: Full domain pack scope versus one day timebox
