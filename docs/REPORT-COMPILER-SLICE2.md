# Gate 1, slice 2 report: pilot domain packs, honest generic labels, conflicts, held-out and golden coverage

Turn 1 of 2 for slice 2. Status: **turn 1 complete, 100% of turn 1 scope; style packs and design-screen rework not started yet (turn 2)**.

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
- `npm test` pass (31 files, 306 tests; `tests/compiler-slice2.test.ts` 22 tests)
- `npm run build` pass

## Screenshots (fresh, same plan screen; golden answers fixture)

No application screen file changed this turn (compiler internals and tests only). The plan screen renders compiled output live, so it was retaken to show the current gate count; files:

- `docs/shots/compiler-slice2/1440-01-plan-top.png`
- `docs/shots/compiler-slice2/1440-02-plan-full.png`
- `docs/shots/compiler-slice2/1440-03-plan-compiled.png`
- `docs/shots/compiler-slice2/375-01-plan-top.png`
- `docs/shots/compiler-slice2/375-02-plan-full.png`
- `docs/shots/compiler-slice2/375-03-plan-compiled.png`

I viewed `1440-03-plan-compiled.png` and `375-03-plan-compiled.png`: the compiled plan shows style `16-bit pixel platformer`, `Cavern Kingdom (pixel-16bit, limited)`, `Press Start 2P`, compiled screens/systems/stack, `Compiler check: 28 of 28 gates passed. Built from Vortex rules. No model lane ran.` and the editable assumptions list.

## In progress

- Turn 2 of slice 2: the remaining deep style packs to reach twelve (incl. pixel-16bit and a red-black-beige editorial pack), each with references, tokens, type roles, layout rules, material, motion, effects, bans, compatibility conflicts, screenshot check and one eval brief. Not started in turn 1, per scope.

## Blocked / not proven here

- Windows-only proofs remain unproven: Electron window, folder picker, real `.vortex/VORTEX-PROMPT.md` on disk, live lane runs, Tauri, voice.
- No live model lane ran. All held-out and conflict results are fixture proof.
- No eval scoring of generated prompts yet (out of scope).

## Next

- Turn 2: style packs, then stop and wait.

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

Also not produced: golden non-prompt parts (`## Source answers`, `## Provenance rulings the prompt must carry`, `## Golden flow order and acceptance`, `## Programming breakdown for Freebuff` and its traceability table); field-for-field golden wording (no literal hash match; canonical skeleton stays); `REFERENCES.md`, reference images, share-link/name UI, `source: model`, other style packs (turn 2), buildability/eval scoring.

## Build Receipt

- Commit hash: recorded in the final chat message after commit.
- Remote head hash: recorded in the final chat message after push.
- Match: recorded in the final chat message after `git ls-remote` check.
