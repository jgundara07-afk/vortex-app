# Gate 1, slice 2 report: pilot domain packs, honest generic labels, conflicts, held-out and golden coverage

Turns 1 and 2 of slice 2. Status: **slice 2 turns 1 and 2 complete, 100% of both turns; design-screen rework not started**.

**Count reconciliation for turn 2:** the kickoff said "ten remaining deep style packs to reach twelve"; delta 26.4 and the slice 1 list name **11** packs beyond pixel-16bit (red-black-beige reliquary, analog-hardware, editorial-paper, dark-calm, bright-playful, brutalist, minimal-utility, cinematic, handmade, retro-computer, Swiss editorial). I shipped all 11 new packs, so the shipped total is **12: pixel-16bit + 11** — the delta's twelve, including pixel-16bit and the red-black-beige editorial pack.

All proof below is **fixture proof**. The compiler is deterministic. **No model lane ran.** Held-out briefs are fixtures, not live runs. Golden heading coverage is semantic coverage, not a literal hash match; the binding canonical 11-heading skeleton stays.

## Done (turn 1)

### 1. `packs/domain/music-library`
- `src/compiler/packs/domain/musicLibrary.ts`: identity and schema, library index, import and dedupe by track fingerprint (`sha256(first 1 MiB || last 1 MiB || byteLength)`, never title alone), playback and gapless/crossfade math (`nextStartSample = currentStartSample + trackSamples - encoderDelay - encoderPadding`; equal-power `cos/sin` gains), metadata with per-field provenance and quality truth (`lossless = probeOk && codec in [flac, alac, wav, aiff] && bitDepth >= 16`, unknown stays unknown, never upgraded from a file extension), lyrics from sidecar `.lrc` or embedded tags, read-only opt-in vault notes and read-only MCP endpoint, backup/restore.
- 10 screens, 8 systems, 10 entities, 7 algorithms, 12 edge cases, 10 acceptance checks; one-hour timebox variant 7 screens.
- Galaxy's shape only: no Galaxy Night palette, no Space Grotesk, no Galaxy brand in the pack. Fixtures supply caller style picks (Moss Studio + Archivo).
- Verified by `scripts/compiler-slice2-shots.mjs`-style runs? No: by `tests/compiler-slice2.test.ts` (2 tests) and `scripts/compiler-slice2-proof.mjs` (music/pack, music/no-galaxy-brand).

### 2. `packs/domain/booking-service`
- `src/compiler/packs/domain/bookingService.ts`: availability and slot model (UTC storage, staff/service timezone, DST gaps and folds), concurrency on last seat (`BEGIN; select version; insert reservation unique(staffId, startUtc)` plus 409 and hold expiry), conflict guard, reminders at 24 hours and 2 hours with quiet hours, versioned cancellation policy with `cancelFreeUntilHours` and no-show handling, admin agenda, payment boundary: never collect/transmit/store card data, hand off to a provider hosted checkout, store only session id, amount, currency and status. No card fields exist in any entity.
- 11 screens, 8 systems, 9 entities (10 with `PaymentIntent` when payments are on), 8 algorithms, 12 edge cases, 9 acceptance checks; payment-ban mode removes the payment screen, `PaymentIntent`, provider hand-off and Stripe wording; one-hour variant keeps 7 screens.
- Booking outranks commerce for a barber brief (domain `booking-service`, shape `workflow`, not `commerce-store`).

### 3. Non-software and unshipped domains: honest generic label
- `generic-web-app` fallback states the exact phrase **"no domain specificity claimed"** in the prompt, the fallback label and `INFERENCE.json` (`honesty.domainSpecificity`).
- Unshipped ceramics shop: domain `commerce-store`, shape `storefront`, pack `generic-web-app`, `genericFallback: true`, five generic screen states, generic `Item`/`AppData` entities (no fake Cart/Product/Order schema), prompt and INFERENCE.json carry the exact phrase.
- Non-software cinema-night brief: classifier shape `non-software`; compiler emits a **redirect block** after the role section (`This is not a software idea.`, Option A/B, real-world next steps), zero screens, zero systems, five redirect plan rows, no stack choices, 18/18 gates including `redirect-no-fake-app`, `no-fake-app`, `redirect-plan`, `honest-generic-label`.
- A brief with a software noun ("an app for my cinema night") is not treated as non-software.

### 4. Conflict fixtures and precedence
- `src/compiler/conflicts.ts`: fixed precedence `safety-legal > explicit-ban > explicit-want > timebox > domain-pack > style-pack > model > taste`; `MAX_CLARIFYING_QUESTIONS = 3`.
- Fixtures (all in `tests/compiler-slice2.fixtures.ts`, asserted in `tests/compiler-slice2.test.ts` and `scripts/compiler-slice2-proof.mjs`):

| Fixture | Conflict | Winner beats loser | Result |
|---|---|---|---|
| Learning + game + sharing (golden) | `scope-vs-timebox` | `timebox` > `domain-pack` | composition intact (`share.seed-link`, `system.session-engine`, additive reward), 0 questions |
| Booking + payments | `payments-want-vs-safety-legal` | `safety-legal` > `explicit-want` | 0 card fields, provider hosted checkout, 0 questions |
| Booking + explicit "No payments" | `ban-payments-vs-booking-pack` + `scope-vs-timebox` | `explicit-ban` > `domain-pack` | payment screen/entity/provider removed, 7 screens, 0 questions |
| Pixel brief + explicit "no purple" | `ban-color-purple` | `explicit-ban` > `style-pack` | `purple-rock` token `#4B2E5F` -> `#241B33`; old hex absent from prompt, design and architecture; wording scrubbed; 0 questions |
| Barber + one hour + full scope list | `scope-vs-timebox` (+ payments boundary) | `timebox` > `domain-pack` | 7 screens vs 11 full, 7 trimmed items named as later, 0 questions |
| "not sure, whatever works" look | `style-ambiguity` (unresolved) | n/a | exactly 1 clarifying question (<= 3) |
| Synthetic 6 unresolved conflicts | n/a | n/a | `questionsFromConflicts` returns 3 |

### 5. Held-out paraphrase fixtures
`tests/compiler-slice2.fixtures.ts` `HELD_OUT`: 6 non-golden briefs, all mapped to expected pack and shape; 3 on shipped packs, 3 on the honest generic path (2 software generic + 1 non-software redirect). None reuses the golden build answer.

| Fixture | Domain / shape | Pack | Generic | Redirect | Gates |
|---|---|---|---|---|---|
| `heldout-music-vinyl` | `music-library` / `player` | `music-library` | no | no | 26/26 |
| `heldout-booking-barber` | `booking-service` / `workflow` | `booking-service` | no | no | 26/26 |
| `heldout-learning-revise` | `learning-game` / `game` | `learning-game` | no | no | 26/26 |
| `heldout-generic-reading` | `productivity-tracker` / `tracker` | `generic-web-app` | yes | no | 26/26 |
| `heldout-generic-ceramics` | `commerce-store` / `storefront` | `generic-web-app` | yes | no | 26/26 |
| `heldout-non-software-cinema` | `non-software` / `non-software` | `generic-web-app` | yes | yes | 18/18 |

### 6. Golden coverage test
- `tests/compiler-slice2.test.ts` (`GOLDEN_COVERAGE_MAP`): maps all 13 golden headings from the slice 1 report to the emitted canonical section (and subsection marker where folded), asserts each segment is non-trivial (word floor) and carries required content, and asserts each golden heading is not emitted as a top-level heading.
- `docs/compiler-slice2/golden-coverage.txt` carries the test output and names all gaps (13 folded headings, no literal hash match, golden non-prompt parts not produced).
- After the pack changes the golden fixture still passes **28/28 gates** (two added gates since slice 1: `honest-generic-label`, `clarifying-budget`), 0 blocking, echo ratio 0.0, no verbatim answer run, no banned terms in the prompt, 74 nodes (72 non-echo). Gamed prompt fails `echo-ratio`; blank beginner answers pass 26/26.

## Proof artefacts

Generated by `node scripts/compiler-slice2-proof.mjs` into `docs/compiler-slice2/` (**46 pass, 0 fail**; full lines in `proof-lines.txt`, summary in `summary.json`):

- `docs/compiler-slice2/golden-gates.json` — golden gate results, conflicts, echo, gamed and blank checks
- `docs/compiler-slice2/music/{ARCHITECTURE.md,DESIGN.md,VORTEX-PROMPT.md,INFERENCE.json}`
- `docs/compiler-slice2/booking/{ARCHITECTURE.md,DESIGN.md,VORTEX-PROMPT.md,INFERENCE.json}`
- `docs/compiler-slice2/non-software-cinema/{VORTEX-PROMPT.md,INFERENCE.json}` — redirect block, zero screens/systems, "no domain specificity claimed"
- `docs/compiler-slice2/generic-ceramics/{VORTEX-PROMPT.md,INFERENCE.json}` — unshipped domain generic label
- `docs/compiler-slice2/conflicts.json` — precedence order, conflicts by fixture, clarifying questions and cap
- `docs/compiler-slice2/heldout.json` — held-out results table
- `docs/compiler-slice2/golden-coverage.txt` — coverage mapping and named gaps
- `docs/compiler-slice2/proof-lines.txt`, `docs/compiler-slice2/summary.json`
- `docs/compiler-slice2/styles/<id>/{DESIGN.md,VORTEX-PROMPT.md,INFERENCE.json}` for all 11 new style packs, plus `styles/style-packs.json`, `styles/proof-lines-styles.txt`, `styles/styles-summary.json` (turn 2 style proof: **20 pass, 0 fail**)

Golden proof rerun (same answers as slice 1):
- `golden/lint-pass`: 28/28 gates passed; blocking none
- `golden/domain-learning-game`: `learning-game` / `game`
- `golden/style-pixel`: `pixel-16bit`
- `golden/echo-under-limit`: echo ratio 0, verbatim run none
- `golden/banned-terms-absent`: none
- `golden/provenance`: 74 nodes, 72 non-echo, no provenance problems
- `golden/conflict-scope-vs-timebox`: `timebox` beats `domain-pack`
- `golden/questions-max-3`: 0 clarifying questions
- `golden/gamed-prompt-fails-echo`: gamed prompt fails `echo-ratio`
- `golden/blank-beginner-passes`: 26/26 gates

## Checks

- `npm run typecheck` pass (exit 0)
- `npm run lint` pass (exit 0, 0 warnings)
- `npm test` pass (32 files, 334 tests; `tests/compiler-slice2.test.ts` 22 tests, `tests/compiler-style-pack.test.ts` 28 tests)
- `npm run build` pass
- `node scripts/compiler-slice2-proof.mjs` -> 46 pass, 0 fail
- `node scripts/compiler-style-proof.mjs` -> 20 pass, 0 fail

## Screenshots (fresh, same plan screen; golden answers fixture)

No application screen file changed in turn 1 or turn 2 (compiler internals, tests and fixtures only). The plan screen renders compiled output live, so it was retaken to show the current gate count; files:

- `docs/shots/compiler-slice2/1440-01-plan-top.png`
- `docs/shots/compiler-slice2/1440-02-plan-full.png`
- `docs/shots/compiler-slice2/1440-03-plan-compiled.png`
- `docs/shots/compiler-slice2/375-01-plan-top.png`
- `docs/shots/compiler-slice2/375-02-plan-full.png`
- `docs/shots/compiler-slice2/375-03-plan-compiled.png`

I viewed `1440-03-plan-compiled.png` and `375-03-plan-compiled.png`: the compiled plan shows style `16-bit pixel platformer`, `Cavern Kingdom (pixel-16bit, limited)`, `Press Start 2P`, compiled screens/systems/stack, `Compiler check: 28 of 28 gates passed. Built from Vortex rules. No model lane ran.` and the editable assumptions list.

## Done (turn 2): twelve deep style packs

Delta 26.4 and the slice 1 list name 11 packs beyond pixel-16bit; all 11 are now shipped, so the total is **12: pixel-16bit + 11**. Each pack is a full `StyleSpec` in `src/compiler/packs/style/specs.ts`, built into a `DesignGraph` by `buildSpecStyle` with contrast ratios computed from the token hexes. Each has:

- palette tokens + computed contrast pairs (body pairs at 4.5:1 or better; pairs marked large/non-text are called out in their use text)
- named type roles with licence, usage and fallback
- layout, rendering, material, motion, effects and sound rules
- at least 3 reference records (role, assumption, do-not-clone; fixture records, not live lookups; categories: print, hardware, film, architecture, material, software, nature)
- bans (at least 3), compatibility conflicts (at least 2, each saying which side wins or yields), 3 screenshot checks naming 1440 and 375 and 4.5:1, and one eval brief (id, brief, expected checks)

| Pack id | Name | Palette | Display / body / label | Refs | Bans | Compat | Eval brief |
|---|---|---|---|---|---|---|---|
| `red-black-beige` | Red-black-beige reliquary | Reliquary red, black and beige | Fraunces / Inter / IBM Plex Mono | 3 | 3 | 3 | `red-black-beige-music-reliquary` |
| `analog-hardware` | Analog hardware panel | Synth panel charcoal and amber | Archivo / Inter / JetBrains Mono | 3 | 3 | 3 | `analog-hardware-synth-tool` |
| `editorial-paper` | Editorial paper | Editorial paper and ink blue | Fraunces / Source Serif 4 / IBM Plex Mono | 3 | 3 | 3 | `editorial-paper-reading-app` |
| `dark-calm` | Dark calm (Galaxy Night tokens) | Galaxy Night | Space Grotesk / system-ui / IBM Plex Mono | 3 | 3 | 3 | `dark-calm-booking-tool` |
| `bright-playful` | Bright playful | Sunny pop coral and teal | Nunito / Nunito / Archivo | 3 | 3 | 3 | `bright-playful-booking-tool` |
| `brutalist` | Brutalist poster | Concrete, black and signal orange | Archivo Black / Archivo / JetBrains Mono | 3 | 3 | 3 | `brutalist-poster-tool` |
| `minimal-utility` | Minimal utility | Calm utility paper and forest | Instrument Sans / Inter / IBM Plex Mono | 3 | 3 | 3 | `minimal-utility-booking-tool` |
| `cinematic` | Cinematic | Screening room black and gold | Instrument Sans / Inter / IBM Plex Mono | 3 | 3 | 3 | `cinematic-film-night` |
| `handmade` | Handmade | Craft paper and clay | Fraunces / Nunito / IBM Plex Mono | 3 | 3 | 3 | `handmade-ceramics-shop` |
| `retro-computer` | Retro computer | Beige desktop and signal blue | Archivo / Inter / IBM Plex Mono | 3 | 3 | 3 | `retro-computer-booking-tool` |
| `swiss-editorial` | Swiss editorial | Swiss white, black and red | Archivo / Inter / IBM Plex Mono | 3 | 3 | 3 | `swiss-editorial-data-page` |
| `pixel-16bit` | 16-bit pixel platformer (slice 1) | Cavern Kingdom (pixel-16bit, limited) | Press Start 2P / Nunito / IBM Plex Mono | user refs + labelled mood | 3 | unchanged | golden learning game |

- `dark-calm` keeps the Galaxy Night token set (`#0B0B10`, `#14121F`, `#F2F0EA`, `#A855F7`, Space Grotesk + IBM Plex Mono), so the Galaxy fixture keeps its visual identity and build-loop prompt assertions still pass. It carries no pixel-specific bans or chiptune rules.
- `packs/style/select.ts`: deterministic look-cue selection from the user's answers (look answer weighted 3, other answers 1). Negated cues ("not brutalist", "no noir") never select a pack; no cue keeps `default-clean`; explicit pixel intent still wins over other style words (classifier priority). Ambiguous or unknown look still produces the single `style-ambiguity` clarifying question.
- `inference.ts`: builds the selected pack via `buildStylePack`; emits an explicit `look.<pack>` node with the look answer quote, style nodes with `source: style-pack` and `<pack>:<rule>` pack rules; pack references merge with user-named references and no longer get replaced for shipped packs.
- `render.ts`: prompt `# 4` now prints `Compatibility conflicts:`; `DESIGN.md` prints `## Compatibility conflicts` and `## Eval brief` next to tokens, type, rules, references, bans and screenshot checks.
- `lint.ts`: non-pixel shipped packs get a `style-obedience` gate on their required tokens/fonts/look terms (pixel gate unchanged), and `lintCompiled` adds `style-translation` checking tokens, type, bans, references, compatibility conflicts, screenshot checks and eval brief are present. New packs compile at 27/27 gates; golden pixel remains 28/28.
- `tests/compiler-style-pack.test.ts`: 28 tests — 12-pack count and uniqueness, per-pack field completeness and body contrast, dark-calm Galaxy parity, per-pack look selection + prompt/design content, per-pack eval-brief compile with lint pass, negation, ambiguous default, pixel precedence.
- `scripts/compiler-style-proof.mjs`: **20 pass, 0 fail**. Writes `docs/compiler-slice2/styles/<id>/{DESIGN.md,VORTEX-PROMPT.md,INFERENCE.json}` for all 11 new packs plus `style-packs.json`, `proof-lines-styles.txt`, `styles-summary.json` in `docs/compiler-slice2/`.

Style selection fixtures (fixture proof, no model lane):
- 11/11 look cues select their own pack and pass lint (27/27 each); 11/11 eval briefs compile under their pack and pass.
- `"not brutalist, calm minimal utility"` -> `minimal-utility`; `"not cinematic and no noir"` -> `default-clean`.
- `"not sure, whatever works"` -> `default-clean`, one `style-ambiguity` question.
- explicit pixel look with extra cinematic words -> `pixel-16bit`.
- golden learning game after style packs -> `pixel-16bit`, 28/28 gates, blocking none.

Count note: the request's phrase "ten remaining deep style packs to reach twelve" does not match delta's own 12-list; the shipped set is the delta's twelve.

## In progress

- Nothing in slice 2 turns 1 and 2 is left open. Design-screen rework, model lane, eval expansion and library expansion are not started, per scope.

## Blocked / not proven here

- Windows-only proofs remain unproven: Electron window, folder picker, real `.vortex/VORTEX-PROMPT.md` on disk, live lane runs, Tauri, voice.
- No live model lane ran. All held-out and conflict results are fixture proof.
- No eval scoring of generated prompts yet (out of scope). Style pack eval briefs are data and compiled fixtures, not scored live runs.
- Pack reference records are fixture reference cards (no external lookup, no images or `REFERENCES.md`). Screenshot checks are written checks for the builder/QA; they were not run as visual match tests against generated apps.

## Next

- Stop and wait for Jatin's checkpoint review. Remaining outside this slice: design-screen rework, triggering the model lane, eval expansion, library expansion.

## Golden prompt sections not produced

The compiler emits the binding canonical 11-heading skeleton and does not emit the golden's own headings as top-level headings (content is folded into canonical sections/subsections or labelled body blocks):

1. `# ROLE AND MISSION` -> `# ROLE AND MISSION-CRITICAL DIRECTIVE`
2. `# PHASE 0: KNOWNS, INFERRED DEFAULTS, EDITABLE ASSUMPTIONS` -> `# PHASE 0: GATEKEEPER / ASSUMPTIONS`
3. `# ONE-DAY SCOPE CAP` -> `### Scope cap, counted` under `# 3`
4. `# PRODUCT REQUIREMENTS` -> `# PRD`
5. `# LEARNING ARCHITECTURE` (with `## Concept graph`, `## Question schema`, `## Mastery model, exact`, `## Spaced repetition, exact`, `## Adaptive difficulty and share-seed interaction`, `## Additive reward system`) -> `### Learning architecture, exact` and labelled body lines under `# 3`
6. `# GAME WORLDS AND SCREENS` -> `### Game worlds and screens` under `# 3`
7. `# VISUAL DESIGN SYSTEM` -> `# 4. DESIGN SYSTEM INTEGRATION`
8. `# ASSET PIPELINE, EXACT` -> labelled body block in `# 4`
9. `# TECHNICAL ARCHITECTURE` -> split across `# 1` and `# 5`
10. `# HARD EDGE CASES` -> `# 2. HARD ENGINEERING EDGE CASES`
11. `# BUILD CHECKPOINTS` -> `# 7. CHECKPOINT SELF-VERIFICATION PIPELINE`
12. `# ANTI-SLOP RULES` -> `# 6. ANTI-SLOP AND QUALITY BAR`
13. `# ACCEPTANCE TEST` -> `# ACCEPTANCE TEST AND REPORT`

Also not produced: golden non-prompt parts (`## Source answers`, `## Provenance rulings the prompt must carry`, `## Golden flow order and acceptance`, `## Programming breakdown for Freebuff` and its traceability table); field-for-field golden wording (no literal hash match; canonical skeleton stays); `REFERENCES.md` and reference images (style reference records are fixture cards in `DesignGraph`, rendered into `DESIGN.md`), share-link/name UI, `source: model`, buildability/eval scoring.

## Build Receipt

- Commit hash: recorded in the final chat message after commit.
- Remote head hash: recorded in the final chat message after push.
- Match: recorded in the final chat message after `git ls-remote` check.
