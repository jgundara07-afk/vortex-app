# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Crystal Quest Academy

You are the builder of Crystal Quest Academy (working title, editable assumption because the user skipped the name question): A browser learning game that makes studying difficult subjects feel exciting, generous and easy to start, built for a beginner in one day. Quality bar: a beginner understands the next action in under 10 seconds, finishes one quest in 3 to 7 minutes, can explain the concept afterward in plain language, and wants one more quest.

Roles on this build: learning game designer, frontend engineer, pixel interface designer, accessible web engineer. Experience bar: a beginner opens it, understands the next action in under 10 seconds, finishes one quest in 3 to 7 minutes, can explain the concept afterward in plain language, and wants one more quest. If a choice does not serve that bar, cut it. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states. A wrong answer becomes a hint, a smaller step, or another route forward. Hints are free. Effort is rewarded. Mastery and rewards only ever increase.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? a video game that can teach me anything really easily and fun.
- Who is it for? me and other students who have a hard time studying hard things.
- What are the main things it should do? get me excited and happy to play, make it easy to study in small segments, reward good results without penalizing bad ones, purely additive not subtractive, think Krillion as the perfect example.
- Look and feel: simple, pixel art, Super Nintendo or Sega Genesis peak.
- Done means: teaches anything easily and fun, looks appealing and aesthetic, shareable with friends, catchy theme or idea.
- Never: no filler.
- Skill: Beginner.
- Time: one day.
- What would you like the name to be? skipped; working title Crystal Quest Academy, slug crystal-quest-academy (working-title provenance; prompt title FULL VORTEX PROMPT: Crystal Quest Academy; title screen Crystal Quest Academy logo; share title Crystal Quest Academy; folder crystal-quest-academy)
- Optional specifics: studying data science, AI engineering, consulting, and chromatic music theory; browser on desktop and phone; data saved on this device to start.

Inferred defaults, editable in readback:
1. Session contract: one quest is 3 to 7 minutes, built from micro-steps of 30 to 90 seconds. The player can stop after any question and resume at the exact question with rewards already earned preserved.
2. No accounts in version one. Progress is local. Sharing uses an encoded URL seed, never private progress.
3. Every question teaches before it tests. The player leaves each quest knowing one useful thing even if every first attempt was wrong.
4. Difficulty adapts by shrinking the next step, never by punishing. Struggle produces a smaller, more visual, more guided question. Fast success adds exactly one new variable.

Editable assumptions, labeled with provenance, never presented as user intent:
- Assumption for Krillion (default / assumption): Take short joyful quests, a friendly guide character, instant celebration and visible progress growth (editable assumption for Krillion; its traits were not supplied). If the user later supplies Krillion traits or images, replace this assumption and rerun only affected design and loop nodes. Do not invent facts about Krillion and do not copy its assets, characters, music or layouts.
- Working title (editable assumption) (default / assumption): Crystal Quest Academy
- Default visual mood (not user intent) (default / assumption): Visual mood default: an original 16-bit cavern kingdom of deep teal, purple stone, amber light, red banners, glowing crystals and friendly monsters, in the spirit of a late-game Super Mario World world such as Valley of Bowser. This specific mood is a default assumption, not a user answer. Alternatives offered in readback: bright meadow kingdom, sky observatory, undersea grotto. Adapt mood and craft only. Never copy Nintendo characters, sprites, music, logos, maps or level layouts.
- Consulting starter pack under timebox cap (domain-pack / assumption, rule learning-game:consulting-starter): Consulting ships as a playable starter pack (4 concepts, 8 questions) under the one-day cap. One-tap restore promotes it to a full pack with content changes only.

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: Studying hard subjects feels heavy before it begins. Existing tools turn learning into flashcards, streak pressure or long lessons. The player wants the excitement of a 16-bit adventure and confidence that five good minutes move them forward.

Users: Primary: A student who has a hard time starting and sustaining hard study sessions, plus other students like them. Secondary: Friends who open a shared quest link and learn the same topic with no install and no account.

Goal: Open the game, choose a world, play one short quest, understand one idea better, earn visible rewards and want one more quest.

Success: Done means the measurable checks below pass: Start a run from Title in under three clicks. Complete one Data Science correlation-versus-causation quest in under seven minutes; victory recap explains the concept in plain language. No reward, mastery or lifetime total ever decreases in any test or play path; always-wrong player stays under mastery 0.3 with zero relics. A wrong answer gives a kind hint, effort reward and smaller step; hints are free; no subtraction anywhere.

Anti-vision: lives lost, streak loss, score subtraction or shame screens; placeholder lessons or filler screens; copied Nintendo or third-party sprites, music, logos or level layouts; hard-locked learners with no assisted path; no punishment: no lives lost, no streak loss, no score subtraction, no shame screens; filler; no filler, no placeholder lessons or screens

Journeys:
- first-run: Open title -> Press Play -> Choose Data Caverns -> Select the glowing quest node -> Read quest intro -> Learn in one interactive scene -> Answer through a game action -> Celebrate or get a kind hint with effort reward -> See victory recap, rewards and next quest. Failure path: Missing content or broken save shows a plain recovery screen and offers a fresh quest without losing prior progress.
- returning: Open title -> Continue restores the exact question and rewards -> World map shows a due rematch node -> Play the rematch or a new quest. Failure path: Corrupted current quest state drops only the current quest; completed mastery and rewards stay.
- sharing: Victory screen -> Share -> Copy deterministic link -> Friend opens link on a phone -> Same initial quest starts -> Paths branch after the first answer -> Result compares concepts learned and rewards earned. Failure path: Malformed or oversized link shows friendly recovery and never touches an existing save.
- failure: Wrong answer -> Kind explanation and free hint -> Smaller step or retry -> Effort reward -> Assisted path to the learning goal. Failure path: Repeated wrong answers lower difficulty to floor 1 and pre-open hint 1; progress is never blocked.

Requirements:
- Title (primary action: Play starts or resumes the next quest in under three clicks.)
- World Select (primary action: Choose one subject world.)
- World Map (primary action: Select a quest node and start it.)
- Quest Intro (primary action: Start the quest.)
- Learning Scene (primary action: Continue to the question.)
- Question Scene (primary action: Answer through a game action.)
- Feedback (primary action: Retry or continue.)
- Victory (primary action: Next Quest, Replay or Share.)
- Collection (primary action: Inspect one relic or mastered concept.)
- Settings (primary action: Change one setting or export/import save.)

Non-functional:
- Accessibility: Canvas is decorative and aria-hidden. Every question, answer, hint and control is a real DOM element in logical focus order with visible focus rings.
- Accessibility: An aria-live="polite" region announces feedback, rewards and screen changes. Correct and wrong states use icon plus text plus color, never color alone.
- Accessibility: Colorblind-safe markers add shape coding to answer states. Text scales to 150 percent without overlap at 375px width. Touch targets at least 48px. Captions describe audio cues in the feedback panel.
- Accessibility: A keyboard-only Playwright script completes a full quest, and a screen-reader script outline in the test file documents the announcement sequence.
- Performance: First playable screen under 2 seconds on a mid-tier phone connection, no layout shift during questions, animation pauses when the tab is hidden, 60fps scene rendering on mid-tier phones.
- Performance: Total JavaScript bundle under 600 KB gzipped, fonts under 180 KB, atlas generated at boot under 50ms, zero raster image downloads.

Out:
- Later (out of this build): accounts
- Later (out of this build): cloud sync
- Later (out of this build): leaderboards
- Later (out of this build): user-generated lessons
- Later (out of this build): generated curriculum for arbitrary topics
- Later (out of this build): native mobile apps
- Later (out of this build): payments
- Later (out of this build): multiplayer
- Never: lives lost, streak loss, score subtraction or shame screens
- Never: placeholder lessons or filler screens
- Never: copied Nintendo or third-party sprites, music, logos or level layouts
- Never: hard-locked learners with no assisted path

# 1. STRICT TECH STACK & DEPENDENCIES

- Runtime: Browser static site (browser on desktop and phone): Node 22 LTS for tooling, no backend
- runtime and package manager: Node 22 LTS with npm and a committed package-lock.json. Why: Pinned installs, no floating ranges beyond patch. Licence: MIT. Rejected: pnpm workspace, bun. Revisit trigger: Revisit only if a dependency requires another runtime.
- app shell, static build: React 19 + TypeScript 5 strict + Vite 6. Why: One static site output deployable to any host with no backend. Licence: MIT. Rejected: Next.js server rendering, Phaser first. Revisit trigger: Revisit only if server features become required.
- state store: Zustand 5. Why: One store with slices progress, quest, settings and ui. Licence: MIT. Rejected: Redux Toolkit, Context only. Revisit trigger: None for version one.
- rendering: Canvas 2D for scenes; DOM for every control, question and answer. Why: Scene count and sprite count do not justify a game engine. Canvas stays decorative and aria-hidden. Licence: MIT. Rejected: PixiJS in version one. Revisit trigger: Frame time above 16ms on a mid-tier phone with all layers animating.
- audio: WebAudio API directly with a small synth module. Why: All sound is synthesized, nothing to stream. Licence: MIT. Rejected: Howler, Tone.js. Revisit trigger: Sampled instruments or recorded voice added later.
- storage: IndexedDB through a typed wrapper in src/lib/save.ts; localStorage only for a save-version pointer and settings mirror. Why: Progress, mastery, rewards, settings and current quest state survive reloads and phone browsers. Licence: MIT. Rejected: localStorage as the only store, remote database. Revisit trigger: None for version one.
- tests: Vitest for unit and content validation, Playwright for end-to-end quest, keyboard-only completion, share-link reproduction and 1440/375 screenshots. Why: Unit rules and real browser flows are both proven. Licence: MIT. Rejected: Jest, Cypress. Revisit trigger: None for version one.
- styling: CSS variables and plain CSS modules. Why: The pixel identity is custom and small. Licence: MIT. Rejected: Tailwind, component library. Revisit trigger: None for version one.
- Rejected as a default: No Phaser as default for quiz runs (optional upgrade path only if physics or tile movement becomes core); No Howler, no Tone.js: all sound is synthesized, nothing to stream; No Tailwind or component library for the custom pixel identity; No PixiJS in version one: the scene count and sprite count do not justify it

# 2. HARD ENGINEERING EDGE CASES

1. Repeated wrong answers: Shrink the step, show a worked example, reward effort, assisted path always reaches the next learning goal. Progress is never blocked. Test: Always-wrong player still advances through assisted path and stays under mastery 0.3.
2. Close mid-quest: Resume at the exact question, rewards and hints preserved. Test: Save after every answer; reload restores questionIndex, hintsUsed and rewardsEarnedThisQuest.
3. Malformed or oversized share link: Friendly recovery screen, fresh quest offered, existing save untouched. Length cap 512 characters, version checked. Test: Tampered base64url and overlong payload route to recovery without touching the save.
4. Corrupted save: Preserve the corrupted copy under a backup key, explain in plain language, offer import or fresh start, never silently wipe. Test: Invalid JSON keeps backup key and shows plain recovery copy.
5. Blocked audio: Muted start, clear sound button, game fully playable. Audio starts only after user interaction. Test: Audio context rejected leaves every flow working and sound button visible.
6. Narrow phone: Scene stacks above answers, body text stays 16px or larger, targets stay 48px or larger, 150 percent text scaling without overlap at 375px. Test: 375 x 812 screenshot has no overlap and no sideways scroll.
7. Concept without a reviewed question: Hidden from the playable path, logged in development, never a placeholder lesson. Test: A concept with only draft questions does not appear as a playable node.
8. Keyboard only: Every action reachable, focus visible, no hover-only controls, logical focus order, aria-live announcements. Test: Keyboard-only Playwright script completes a full quest.
9. Reduced motion: Parallax, shake, wipe and count-up off; feedback and rewards unchanged; motion never required to understand state. Test: Reduced-motion run completes and shows the same rewards.
10. Shared quest with existing progress: A shared quest plays without overwriting the player save. Rewards from shared play merge additively only after completion confirmation. Test: Play a share link with an existing save; prior progress stays intact until confirm.
11. Always-wrong farming: Effort cap (20 per quest), two daily counted mastery gains and the delayed-review relic gate keep an always-wrong player under mastery 0.3 with zero relics while still feeling rewarded. Test: Simulated always-wrong player: mastery < 0.3, zero relics, rewards only increase.
12. Clock changes: Spaced repetition uses stored timestamps defensively. A clock moved backward never makes reviews overdue-punitive or erases progress. Test: Moving system clock back keeps progress and does not show debt copy.
13. Single-user label: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
14. Local store limit: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

# 3. COMPLETE FEATURE MATRIX

### Learning architecture, exact
Concept graph: Subject pack JSON: each subject is a directed concept graph. Concept fields: `id`, `subjectId`, `title`, `plainExplanation` (max 60 words), `whyItMatters` (max 30 words), `prerequisiteIds`, `misconceptions` (array of `{wrongIdea, correction}`), `example`, `sceneType`, `relicId`, `reviewStatus` (`draft`, `reviewed`, `golden`), `sourceNote`. Question fields: `id`, `conceptId`, `learningGoal`, `sceneSetup`, `prompt`, `actionType` (`choose-path`, `sort`, `number-line`, `tune-interval`, `predict`, `spot-pattern`, `fix-machine`, `sequence`), `choices` (array of `{id, label, isCorrect, feedback}`), `correctReasoning`, `hintLadder` (exactly 3 hints: nudge, worked mini-example, near-answer), `difficulty` (integer 1 to 5), `estimatedSeconds`, `rewardCrystals`, `accessibilityText`, `reviewStatus`, `sourceNote`.
Question schema and types: Every shipped question is reviewed or golden before release. A validator rejects duplicate ids, broken prerequisites, missing hints, missing accessibility text, more than one correct choice unless actionType declares multi-answer, and any question whose correct choice is also listed as a misconception. Model-generated content enters as draft and cannot ship until a human or second independent review pass marks it reviewed. Seeded wrong questions in tests are flagged, not shipped as truth.
- Shipped concept paths, capped per scope: Data Science (8): Variable, Distribution, Mean and Median, Variance, Correlation, Causation, Sampling and Bias, Overfitting. AI Engineering (6): Token, Embedding, Attention, Context Window, Retrieval, Evaluation. Consulting starter (4): Problem Framing, Issue Tree, Hypothesis, Recommendation. Chromatic Music Theory (6): Semitone, Chromatic Scale, Interval, Major Scale, Chord, Chromatic Passing Tone.
- Data Science pack: 8 concepts, 24 questions (3 per concept).
- AI Engineering pack: 6 concepts, 12 questions (2 per concept).
- Consulting starter pack: 4 concepts, 8 questions (2 per concept), same format, labeled starter scope.
- Chromatic Music Theory pack: 6 concepts, 12 questions (2 per concept).
- Total content cap: 24 concepts, 56 questions. Every question carries explanation, misconception notes, three-level hint ladder and accessibility text. Content beyond the cap is later scope, listed as non-goals, never placeholder lessons.
- mastery: Mastery per concept is 0 to 1 and never decreases. Gains apply as mastery = mastery + (1 - mastery) * gain. Formula: gains: first-try correct without hint 0.35; correct after one or more hints 0.18; correct on retry after a wrong answer and explanation 0.12; delayed review correct at least 20 hours after first success 0.25; reading an explanation or using a hint alone 0. At most 2 mastery gains per concept per calendar day count. Relics unlock only at mastery >= 0.7 with at least one delayed-review success. An always-wrong simulation stays below mastery 0.3 and unlocks zero relics.
- srs: Spaced repetition ladder on each correct answer: 1, 3, 7, 16, 35 days, then stays at 35. A wrong answer resets the interval to 1 day and returns the concept as a friendly rematch with no overdue language, debt or penalty. Formula: intervalDays = [1, 3, 7, 16, 35][min(successStreak, 4)], nextReviewAt = lastSuccessAt + intervalDays. Due reviews: at most 3 due reviews offered per session, mixed before new concepts, always optional.
- adaptive: Two wrong answers in a row shrink the next step: difficulty - 1 (floor 1), switch to a more visual actionType, pre-open hint level 1. Two first-try correct answers raise difficulty + 1 (ceiling 5) and add one new variable. Formula: if consecutiveWrong >= 2: difficulty = max(1, difficulty - 1), hintLevel = max(hintLevel, 1); if consecutiveFirstTryCorrect >= 2: difficulty = min(5, difficulty + 1).
- rewards: Additive only. Knowledge Crystals for completed learning steps, Effort Sparks for retrying or reading explanations after a wrong answer with cap 20 per quest, Map Stars for quest completion, Relics at the mastery gate, decorations per subject progress, music layers at milestones, curiosity titles. Hints cost nothing. No currency buys power, skips learning or expires. Nothing is subtracted, decayed or reset by absence. Formula: ledger.amount > 0 enforced by schema; lifetimeEarned only increases; effortSparksThisQuest <= 20.
- share: A share link fixes subject, quest, question pool and initial question order from its seed (mulberry32). Adaptation may branch after the first answer based on each player response. The shared result compares concepts learned and rewards earned, records that paths branched, and never declares a loser. Formula: seed = share.seed; questionOrder = shuffle(pool, mulberry32(seed)); branchAfterAnswer = 1.
- content-validator: Reject duplicate ids, broken prerequisites, missing hints, missing accessibility text, more than one correct choice unless actionType declares multi-answer, any question whose correct choice is also listed as a misconception, and any draft or unreviewed question. Formula: valid = schemaOk && hints.length === 3 && reviewStatus in [reviewed, golden] && !misconceptionIsCorrect.

### Scope cap, counted
- 10 screens sharing one component system: Title, World Select, World Map, Quest Intro, Learning Scene, Question Scene, Feedback, Victory, Collection, Settings. Screens are states of one shell, not 10 separate builds.
- Shipped subject packs: Data Science pack: 8 concepts, 24 questions (3 per concept). AI Engineering pack: 6 concepts, 12 questions (2 per concept). Consulting starter pack: 4 concepts, 8 questions (2 per concept), same format, labeled starter scope. Chromatic Music Theory pack: 6 concepts, 12 questions (2 per concept).
- Total content cap: 24 concepts, 56 questions. Every question carries explanation, misconception notes, three-level hint ladder and accessibility text. Content beyond the cap is later scope, listed as non-goals, never placeholder lessons.
- One guide character, one tileset, one sprite atlas generated procedurally in code, one synthesized chiptune theme with 3 unlockable layers, 8 synthesized sound effects. No external art or audio files to source, license or wait for.
- Local save with exact resume, export and import, corruption recovery. Deterministic share links. Full keyboard, touch, screen-reader, reduced-motion and text-scaling support through DOM controls.

### Game worlds and screens
1. Title: Open the game with one primary action, working-title logo, parallax cavern and Play, Continue (only if a save exists), Share Quest, Settings. Primary action: Play starts or resumes the next quest in under three clicks. Behaviour: Original pixel kingdom, Crystal Quest Academy logo. Theme starts only after first interaction. States: empty, loading, error, success.
2. World Select: Show every subject world with progress, next concept, relic count and estimated quest time. Primary action: Choose one subject world. Behaviour: Data Caverns, AI Observatory, Chromatic Conservatory, Consulting Guildhall (starter pack labeled when demoted). States: empty, loading, error, success.
3. World Map: Show the node path on pixel terrain: completed nodes shine, current node pulses, rematch nodes glow, future nodes are silhouettes with an assisted-path entry. Primary action: Select a quest node and start it. Behaviour: Selecting a node shows concept, time, reward and Start Quest. Prerequisites guide order but never hard-block. States: empty, loading, error, success.
4. Quest Intro: Introduce the guide, one-sentence goal, visual preview and reward before the first question. Primary action: Start the quest. Behaviour: One clear learning goal per quest. States: empty, loading, error, success.
5. Learning Scene: Teach through a tiny interactive scene of at most 90 words before interaction, with replay and plain-language explanation. Primary action: Continue to the question. Behaviour: Every question teaches before it tests. States: empty, loading, error, success.
6. Question Scene: Ask one large readable question with a game action, answer tablets, a free hint button, progress gems and pause. No countdown timer. Primary action: Answer through a game action. Behaviour: Optional speed bonus never reduces base reward. States: empty, loading, error, success.
7. Feedback: Celebrate a correct answer with crystal burst, explanation and reward tally. Meet a wrong answer with a kind guide reaction, why, a free hint or smaller step, an effort reward and retry or continue. Primary action: Retry or continue. Behaviour: No punishment motion, no shame copy, no subtraction. States: empty, loading, error, success.
8. Victory: Show the concept learned, plain recap, rewards, relic if earned, map progress, Next Quest, Replay and Share. Primary action: Next Quest, Replay or Share. Behaviour: Screenshot-worthy composition. States: empty, loading, error, success.
9. Collection: Show relics, mastered concepts, decorations, subject progress and titles as proof of learning, not a stats wall. Primary action: Inspect one relic or mastered concept. Behaviour: Titles and relics only from earned evidence. States: empty, loading, error, success.
10. Settings: Control music volume, effects volume, reduced motion, text size (100, 125, 150 percent), high contrast, colorblind-safe markers, reset progress with confirmation, export and import save. Primary action: Change one setting or export/import save. Behaviour: Import validates schema before replacing anything and keeps a backup. States: empty, loading, error, success.

### Conflict resolution and clarifying questions
Precedence order, highest first: safety and legal, explicit bans, explicit wants, timebox, domain pack, style pack, model, taste. Unresolved high-impact conflicts become at most three questions.
- Full domain pack scope versus one day timebox: timebox beats domain-pack. Timebox wins: one day keeps the core screens, rules and tests, and moves the rest to the later list. Nothing is silently dropped; each trimmed item is named as later scope.
Clarifying questions from this compile (0, maximum 3): none.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: 16-bit pixel platformer. 16-bit pixel platformer, lush cavern kingdom under the labeled mood assumption, warm light against deep teal and purple stone, red banners as focal accents, amber crystals, cream text panels. Rich but readable. One focal point per screen. Happy, not scary: friendly monsters, warm light, no horror palette.
Style pack: pixel-16bit style pack (explicit user look intent).
Palette tokens, exact hex: --cavern-teal: #123B3C (cavern ground and shadows), --dark-stone: #241B33 (scene base and panel ground), --purple-rock: #4B2E5F (rock faces and secondary surfaces), --amber: #F2B544 (reward crystals and primary accent), --crystal-cyan: #62D6D0 (crystal glow and secondary accent), --banner-red: #C63B3B (large banners, icons and focal accents only), --leaf-green: #58A65C (foliage and success labels in large text only), --cream: #FFF1CF (parchment text panels and body text on dark), --ink: #1D1626 (body text on cream and amber), --lavender: #D8CDE8 (soft text on dark stone).
Contrast pairs, verified:
- ink on cream 15.68:1: Body text on question parchment panels; WCAG AAA 7:1 or better for normal text.
- cream on dark-stone 14.64:1: Body text on dark panels; WCAG AAA 7:1 or better.
- lavender on dark-stone 10.80:1: Secondary text on dark stone; WCAG AAA 7:1 or better.
- cream on cavern-teal 10.91:1: Body text over cavern ground; WCAG AAA 7:1 or better.
- cream on purple-rock 10.10:1: Body text on rock surfaces; WCAG AAA 7:1 or better.
- amber on dark-stone 8.96:1: Accent labels and reward numbers; WCAG AAA 7:1 or better.
- ink on amber 9.60:1: Primary button label on amber; WCAG AAA 7:1 or better.
- crystal-cyan on cavern-teal 7.02:1: Crystal accents on ground; WCAG AAA 7:1 or better.
- cream on banner-red 4.58:1: Large text and non-text accents only, never body copy.
- ink on leaf-green 5.88:1: Large labels only.
Typography, named fonts with licences:
- Display: Press Start 2P (SIL Open Font License). Title, world names and victory only; minimum 20px; never body text; never long labels. Fallback: ui-monospace.
- Body: Nunito (SIL Open Font License). Weights 400 and 700; minimum 16px on phone; line height 1.5. Fallback: system-ui.
- Mono: IBM Plex Mono (SIL Open Font License). Rewards, quest numbers and concept codes. Fallback: ui-monospace.
Layout:
- Internal game resolution 480 by 270, integer-scaled to fit, letterboxed with cavern color. Desktop stage 16:9.
- Phone portrait stacks scene above answers without shrinking body text below 16px.
- HUD at edges. Question text in a cream parchment panel with ink text.
- Answer targets at least 48px tall, 8px minimum gap. Map nodes at least 56px touch targets.
- Spacing scale 4, 8, 12, 16, 24, 32px. Radius 8px panels, 4px tablets, pill only for progress gems.
Rendering and material:
- image-rendering: pixelated, nearest-neighbor everywhere, 16px tile grid, parallax layers at 0.2, 0.5 and 1.0 scroll factors.
- Animated water, torches, crystals, banners and guide idle. Scanlines optional, off by default. No blurry scaled sprites at any viewport.
- Limited-palette shading: each material gets base, shadow and highlight from the token set plus one darker and one lighter step. No smooth gradients, no glassmorphism, no generic glow.
- Light comes from crystals, torches and windows as deliberate pixel clusters. Dithering allowed for cavern depth and sky transitions.
- Panels use hard pixel edges, 2px borders and stepped shadows.
Effects:
- Ordered dithering for cavern depth and sky transitions, sprite bounce, coin pop and screen wipe. Dithering never sits under body text.
- Optional scanlines off by default with an off switch. No glass blur, no purple gradient, no generic bloom.
Motion:
- Squash and stretch on jumps, crystal sparkle, map node pulse, banner wave, guide celebration, screen wipe between worlds, reward tally count-up.
- Durations 180 to 350ms, easing cubic-bezier(.2,.8,.2,1). No flashing above 3 flashes per second.
- Reduced motion disables parallax, shake, wipe and count-up while preserving every state change and reward.
Sound:
- WebAudio chiptune theme, original melody in C major pentatonic over a I-V-vi-IV loop at 112 BPM, square-wave lead, triangle bass, noise-hat percussion, arpeggio layer.
- Layers unlock at subject milestones: bass at start, arpeggio after first quest, harmony after first relic. Eight effects: select, correct, wrong-kind, hint, crystal, relic, map unlock, victory, each under 600ms, synthesized from oscillators and noise buffers.
- No copied melodies or effects from any existing game. Mute and volume always reachable. Audio starts only after user interaction; blocked audio starts muted with a clear sound button and never fails the game.
Asset pipeline, exact:
- All art is procedural code, so the one-day build never waits on external assets and never copies protected art.
- Tiles: 16 by 16px tiles drawn from a palette-indexed map in src/game/tiles.ts. Tile kinds: stone, stone-shadow, moss, crystal, banner, torch, water, bridge, door. Each tile is a 16 by 16 array of palette indices 0 to 9 mapping to the token palette, rendered to an offscreen canvas atlas at boot.
- Guide sprite: 32 by 32px, frames idle 2, celebrate 4, think 2, wave 2, drawn from palette-indexed arrays in src/game/sprites.ts. Friendly round monster with amber crystal antenna. Original design.
- Monsters and props: 16 by 16px, 2-frame idle each, same palette-index method. Crystal, relic, star and gem icons 16 by 16px.
- Backgrounds: three parallax layers generated from tile maps per world with world accent color swapped. No image files.
- Budget: zero raster image downloads. Atlas generated at boot under 50ms. Total JavaScript bundle under 600 KB gzipped, fonts under 180 KB, first playable screen under 2 seconds on a mid-tier phone connection.
- Fallback: if Canvas is unavailable, DOM tiles with CSS colors render the same layout and every control still works.
References:
- Krillion: named by the user; traits unknown. Traits known: no, traits unknown. Editable assumption: Take short joyful quests, a friendly guide character, instant celebration and visible progress growth (editable assumption for Krillion; its traits were not supplied). If the user later supplies Krillion traits or images, replace this assumption and rerun only affected design and loop nodes. Do not invent facts about Krillion and do not copy its assets, characters, music or layouts.. Do-not-clone rule: Never copy Krillion assets, characters, music, logos, maps or layouts.
- Valley of Bowser (late-game Super Mario World mood): default mood assumption, not user intent. Traits known: no, traits unknown. Editable assumption: Editable default mood: deep teal cavern, purple stone, amber light, red banners. Alternatives: bright meadow kingdom, sky observatory, undersea grotto. Adapt mood and craft only.. Do-not-clone rule: Never copy Nintendo characters, sprites, music, logos, maps or level layouts.
Design bans: No glassmorphism, no smooth gradients, no generic glow, no generic SaaS cards, no dashboard defaults. Use the pixel display font for headings and HUD with readable sans for body text. No body text in the pixel display font. No tiny uppercase decorative labels. No copied Nintendo characters, sprites, music, logos, maps or level layouts.
Screenshot checks: Screenshots at 1440 and 375 show pixel tiles and sprites, limited palette, HUD and no blurry sprites. No glass, no smooth gradient, no generic card grid, no purple SaaS dashboard. Body text meets the listed contrast pairs and stays 16px or larger at 375px.

# 5. DATA, STATE, FILES, COMMANDS

Entities and fields:
- SubjectPack { id: string, title: string, worldName: string, accentToken: string, conceptIds: string[], starterScope: boolean }. Relationships: has many Concept; has many Question.
- Concept { id: string, subjectId: string, title: string, plainExplanation: string (max 60 words), whyItMatters: string (max 30 words), prerequisiteIds: string[], misconceptions: {wrongIdea, correction}[], example: string, sceneType: string, relicId: string, reviewStatus: "draft"|"reviewed"|"golden", sourceNote: string }. Relationships: belongs to SubjectPack; has many Question; has one MasteryRecord.
- Question { id: string (unique), conceptId: string, learningGoal: string, sceneSetup: string, prompt: string, actionType: enum of 8 actions, choices: {id,label,isCorrect,feedback}[] (exactly one correct choice unless actionType declares multi-answer), correctReasoning: string, hintLadder: string[3] (nudge, worked mini-example, near-answer), difficulty: integer (1 to 5), estimatedSeconds: number (30 to 90), rewardCrystals: positive integer, accessibilityText: string, reviewStatus: "draft"|"reviewed"|"golden" (draft cannot ship), sourceNote: string }. Relationships: belongs to Concept.
- Quest { id: string, subjectId: string, conceptIds: string[], seed: integer, questionIds: string[], estimatedMinutes: number (3 to 7) }. Relationships: has many Question.
- MasteryRecord { mastery: number (0 to 1, never decreases), evidence: {firstTry, hinted, retry, delayedReview} (counts per tier), gainsToday: integer (max 2 counted gains per concept per calendar day), lastGainDate: string, reviewIntervalDays: number (1, 3, 7, 16 or 35), nextReviewAt: string, lastSuccessAt: string }. Relationships: belongs to Concept.
- RewardLedgerEntry { id: string, kind: "crystal"|"effort-spark"|"map-star"|"relic", amount: positive integer (schema rejects amount <= 0), questId: string, conceptId: string, at: string }. Relationships: belongs to PlayerProgress; append-only.
- RewardLedger { crystals: integer (monotonic), effortSparks: integer (monotonic, cap 20 per quest), mapStars: integer (monotonic), lifetimeEarned: {crystals, effortSparks, mapStars} (any write that lowers a lifetime total throws in development and is rejected in production) }. Relationships: has many RewardLedgerEntry.
- Unlock { id: string, kind: "relic"|"decoration"|"title"|"music-layer", unlockedAt: string, evidence: string (named check that unlocked it) }. Relationships: belongs to PlayerProgress.
- Attempt { id: string, questionId: string, hintsUsed: integer, firstTry: boolean, eventualSolve: boolean, wrongCount: integer (no failure penalty field) }. Relationships: belongs to Run.
- Run { id: string, questId: string, seed: integer, answers: Attempt[], rewardsEarnedThisQuest: integer, startedAt: string }. Relationships: has many Attempt.
- PlayerProgress { schemaVersion: integer, mastery: Record<conceptId, MasteryRecord>, rewards: RewardLedger, completedQuestIds: string[], relicIds: string[], decorations: string[], titles: string[], lastPlayedAt: string }. Relationships: has one CurrentQuestState; has many Unlock.
- CurrentQuestState { questId: string, seed: integer, questionIndex: integer, answers: Attempt[], hintsUsed: integer, rewardsEarnedThisQuest: number, startedAt: string }. Relationships: belongs to PlayerProgress; saved after every answer.
- ShareState { v: 1, subjectId: string, questId: string, seed: integer, challengerName: string? }. Relationships: encoded base64url in the URL hash, max 512 characters, version-checked.
- Settings { musicVolume: number (0 to 1), effectsVolume: number (0 to 1), muted: boolean, reducedMotion: boolean, textScale: 100|125|150, highContrast: boolean, colorblindMarkers: boolean, scanlines: boolean }. Relationships: belongs to PlayerProgress.
State machines:
- quest: states idle, intro, learning, question, feedback-correct, feedback-wrong, retry, victory, paused, resume. Transitions: idle -> intro (Start Quest); intro -> learning (Start); learning -> question (Continue); question -> feedback-correct (correct); question -> feedback-wrong (wrong, no penalty); feedback-wrong -> retry (Retry) or question (Continue with hint); retry -> feedback-correct (retry correct); feedback-correct -> question (Next) or victory (last question); question -> paused (Pause); paused -> resume (exact question); victory -> idle (Next Quest, Replay or Share).
- mastery: states new, learning, familiar, mastered, due-rematch. Transitions: new -> learning (first evidence); learning -> familiar (mastery >= 0.4); familiar -> mastered (mastery >= 0.7 and delayed-review success); mastered -> due-rematch (nextReviewAt <= now, optional); due-rematch -> mastered (review correct, additive).
Storage: Data saved on this device to start. Save after every meaningful action to IndexedDB through src/lib/save.ts. localStorage holds only a save-version pointer and settings mirror for instant boot. Export downloads one JSON file with schema version and checksum. Import validates schema and checksum before replacing anything, keeps a backup of the prior save, and reports plainly what changed. Corrupted save: preserve the corrupted copy under a backup key, explain in plain language, offer import or fresh start, never silently wipe.
Local interfaces:
- src/lib/save.ts: loadProgress, saveProgress, exportSave, importSave, loadCurrentQuest, saveCurrentQuest
- src/lib/share.ts: encodeShare, decodeShare
- src/lib/mastery.ts: applyEvidence(mastery, tier), relicEligible(record)
- src/lib/srs.ts: nextInterval(record, correct), dueReviews(records, now)
- src/lib/rewards.ts: addCrystals, addEffortSpark (cap 20 per quest), addMapStar
- src/content/validate.ts: validatePack(pack): { ok, errors[] }
File tree:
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
Commands, exact, with expected results:
- `npm install`: Installs pinned dependencies, exit 0.
- `npm run dev`: Serves the game locally with hot reload.
- `npm run validate:content`: Runs the content validator; exit 0 only when all 56 questions pass schema, hint, accessibility and review-status rules.
- `npm test`: Vitest: all tests pass, including mastery farming, SRS intervals, seed determinism and save corruption recovery.
- `npm run build`: Produces dist/ static output; exit 0, bundle report printed, gzip total under 600 KB excluding fonts.
- `npm run preview`: Serves the production build for manual play.
- `npm run test:e2e`: Playwright: first quest completable by mouse, keyboard and touch emulation; screenshots written to test-results/shots/.
Performance budget: First playable screen under 2 seconds on a mid-tier phone connection, no layout shift during questions, animation pauses when the tab is hidden, 60fps scene rendering on mid-tier phones.
Performance budget: Total JavaScript bundle under 600 KB gzipped, fonts under 180 KB, atlas generated at boot under 50ms, zero raster image downloads.

# 6. ANTI-SLOP AND QUALITY BAR

Reference first, adapt never clone.
- Reference first, adapt never clone. Tokens are law: exact hex, named fonts, spacing scale, radius and motion timings.
- One focal point per screen. Real learning content only, reviewed before shipping. No placeholder lessons, invented statistics or fake progress.
- Plain labels that help the player act. No dot-separated clutter, tiny decorative labels, generic gradients, glassmorphism, glow, emoji icons, default SaaS cards, dense settings walls, or dashboard statistics pretending to be a game.
- Every screen has empty, loading, error and success states. Motion has intent and a reduced-motion variant. Screenshot at 1440 and 375 and revise until the game reads clearly in two seconds.
- Hard ban ban.punishment: No lives lost, no streak loss, no score subtraction, no shame screens, no locked-out learner. A wrong answer gives a hint, a smaller step and an effort reward.
- Hard ban ban.filler: No filler, no placeholder lessons or screens, no invented stats or fake progress. Every line earns its place.
Domain bans from the style pack:
- No glassmorphism, no smooth gradients, no generic glow, no generic SaaS cards, no dashboard defaults.
- Use the pixel display font for headings and HUD with readable sans for body text. No body text in the pixel display font. No tiny uppercase decorative labels.
- No copied Nintendo characters, sprites, music, logos, maps or level layouts.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, playable shell. Goal: Title, World Select, World Map, Quest Intro, Learning, Question, Feedback and Victory screens with one Data Science quest completable start to finish with procedural tiles and guide. Files: src/App.tsx, src/screens/, src/game/tiles.ts, src/game/sprites.ts, src/components/. Detail: One shell with screen states. Guide sprite with named frame counts. Answer targets at least 48px. Verify: `npm run build && npm run test:e2e` Expected: Exit 0; Playwright completes the quest by mouse, keyboard and touch.
- Checkpoint 2, learning engine. Goal: Concept graph, mastery formula, SRS intervals, adaptive difficulty, hint ladder, additive ledger with monotonic guard, save and exact resume, export and import, corruption recovery. Files: src/lib/mastery.ts, src/lib/srs.ts, src/lib/rewards.ts, src/lib/save.ts, src/store/gameStore.ts. Detail: Evidence tiers 0.35/0.18/0.12/0.25/0, cap 2 counted gains per concept per day, relic gate 0.7 with delayed-review success. Effort sparks cap 20 per quest. Verify: `npm test` Expected: Exit 0; mastery farming, SRS progression, exact resume, corruption recovery and monotonic reward tests pass.
- Checkpoint 3, content packs at cap. Goal: 24 concepts and 56 questions across 4 packs, consulting labeled starter when present, every question reviewed with hints, misconceptions and accessibility text. Files: src/content/dataScience.ts, src/content/aiEngineering.ts, src/content/musicTheory.ts, src/content/consulting.ts, src/content/validate.ts. Detail: Draft content cannot ship. Planned concepts never render placeholder lessons. Verify: `npm run validate:content` Expected: Exit 0; seeded wrong, duplicate and unreviewed questions fail validation in tests.
- Checkpoint 4, pixel world and audio. Goal: Parallax worlds, guide animation, dithering, crystal effects, synthesized theme with 3 layers, 8 effects and reduced motion. Files: src/game/renderer.ts, src/game/audio.ts, src/styles/tokens.css. Detail: 16 by 16 tiles, 32 by 32 guide, zero raster downloads, atlas under 50ms. Original melody at 112 BPM, no copied music. Verify: `npm run test:e2e` Expected: Screenshots at 1440 and 375 in test-results/shots/; no blurry sprites; theme loops without clicks; contrast pairs match tokens.
- Checkpoint 5, sharing and collection. Goal: Deterministic share links with branching adaptation, relics at the mastery gate, collection screen and complete settings. Files: src/lib/share.ts, src/screens/Collection.tsx, src/screens/Settings.tsx. Detail: ShareState in URL hash, base64url, max 512 chars, version checked. Malformed input recovers to a friendly screen. Verify: `npm test && npm run test:e2e` Expected: Shared link reproduces the initial quest; malformed link recovers; two-player branching test passes; export and import round trip passes.
- Checkpoint 6, final audit. Goal: Accessibility script, performance budgets, phone layout, keyboard flow, save corruption, blocked audio and anti-slop review against tokens. Files: tests/e2e/quest.spec.ts, README.md. Detail: Report named checks passed over checks total, blocked items and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e` Expected: All pass; screenshots reviewed; no placeholder content; no filler screens.

# 8. SCALING AND CONCURRENCY

Scaling label: single-user. Reason: local single-user cue: data stays on this device for one user.
This is a single-user local app: local storage (SQLite file, or IndexedDB in the browser-only golden game) is correct. Do not add accounts, shared cache, a queue or cloud hosting.
Scalability questions (answered or assumed; edit if wrong):
- How many concurrent users? Assumed: 1 (one local user on one device)
- What is the read/write ratio? Assumed: Local reads and saves; no network ratio needed.
- Are realtime needs present? Assumed: No realtime; changes show on this device immediately.
- Are there uploads? Assumed: No uploads beyond local import files.
- What auth and tenancy model? Assumed: No login and one tenant: the person at this device.
- How much data per user? Assumed: One local data set; stays on this device.
Cache: none shared; one in-memory memo with a 60 second TTL, invalidated on the next local save. Key pattern local:{entity}:{id}.
Background jobs: none queued; import, export and backup run inline with a retry prompt on the next open. No worker process.
Indexes: SQLite primary keys plus the lookup indexes needed by the local list and search: (updated_at) and any unique natural key.
Pagination: local list pages of 50 rows in memory; no cursor API needed.
Rate limits: none for one local user; button-level guard stops double submits.
Connection pooling: one SQLite connection in the local process, closed on exit; no server pool.
Stateless API: not applicable; the app runs locally with no server API.
Object storage: none; local files and local exports only.
Observability: local error log in the app folder and one status line on the settings screen; no metrics server.
Load test: 1 local user with 10,000 rows; first list render under 100ms, save under 50ms; record the result in the build report.
Cost cap: $0 per month hosting; no paid services and no cloud spend.

# ACCEPTANCE TEST AND REPORT

- [a1] Start a run from Title in under three clicks. Verify: `npm run test:e2e` Expected: Playwright reaches Question Scene from Title in at most three clicks.
- [a2] Complete one Data Science correlation-versus-causation quest in under seven minutes; victory recap explains the concept in plain language. Verify: `npm run test:e2e` Expected: Quest completes; recap lists the concept and reward total.
- [a3] No reward, mastery or lifetime total ever decreases in any test or play path; always-wrong player stays under mastery 0.3 with zero relics. Verify: `npm test` Expected: tests/mastery.test.ts and tests/rewards.test.ts pass; simulated always-wrong player mastery < 0.3, relics = 0.
- [a4] A wrong answer gives a kind hint, effort reward and smaller step; hints are free; no subtraction anywhere. Verify: `npm test` Expected: Feedback copy contains no subtraction, streak loss or lives; hint opens free; effort sparks increase by 1 up to cap 20.
- [a5] Close the browser mid-quest and resume at the exact question with rewards and hints preserved. Verify: `npm test` Expected: Save after every answer restores questionIndex, hintsUsed and rewardsEarnedThisQuest.
- [a6] A share link reproduces the same initial quest; two players with different answers branch after the first answer and never see a loser screen. Verify: `npm test` Expected: tests/share.test.ts passes determinism, branching and malformed-link recovery.
- [a7] Content validator exits 0 only when every shipped question is reviewed or golden, has three hints, accessibility text and valid misconceptions. Verify: `npm run validate:content` Expected: Exit 0 for 56 questions; seeded duplicate, unreviewed and contradictory questions fail in tests.
- [a8] Keyboard-only and reduced-motion play complete a full quest; text scales to 150 percent at 375px without overlap. Verify: `npm run test:e2e` Expected: Keyboard script and reduced-motion script finish a quest; 375 x 812 screenshots show no overlap.
- [a9] Screenshots at 1440 and 375 show the pixel identity: pixel tiles and sprites, limited palette, HUD, no blurry sprites. Verify: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812 with image-rendering pixelated.
- [a10] No placeholder lesson, screen, stat or TODO ships. Verify: `npm run validate:content` Expected: Validator rejects placeholder copy and draft content; grep for TODO and lorem is empty.
- [a11] Imported invalid subject pack shows plain errors and does not corrupt the existing save. Verify: `npm test` Expected: Import validation rejects bad JSON and keeps the prior save with a backup.
- [a12] Timebox fit: one one day build ships 24 concepts and 56 questions, one guide, one tileset, one synthesized theme and eight effects with zero external art or audio files. Verify: `npm run build` Expected: Build report prints bundle under 600 KB gzipped and font payload under 180 KB.
End-to-end journey: A new player opens the game, chooses Data Caverns, completes a correlation-versus-causation quest in under seven minutes, earns crystals and progress toward a relic, explains the concept from the victory recap, shares the quest link, and a friend opens the same initial quest on a phone. The player then starts an AI Engineering quest, answers wrong, receives a kind hint and effort reward with no subtraction anywhere, retries successfully, closes the browser mid-quest, reopens it, and resumes at the exact question. A simulated always-wrong player earns effort rewards and assisted progress but stays under mastery 0.3 with zero relics. Consulting Guildhall is playable as a labeled starter pack when it ships as starter scope. No reward, mastery, or lifetime total ever decreases in any test or play path.

At the end of each checkpoint, stop and wait for approval before the next checkpoint.
Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.
Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.
