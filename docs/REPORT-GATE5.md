# Gate 5 turn 1 report: 50-brief corpus with calibrated deterministic judge

Lane: off. **Built from Vortex rules. No model lane ran.** No model endpoint exists and the model lane was not touched.

## What was built

- **50-brief corpus** in `tests/compiler-gate5.fixtures.ts`: 9 real briefs and 41 synthetic briefs. All 50 have unique IDs and unique idea lines.
  - Real briefs name their repo/vault source: Galaxy Music Library, Vortex, Wii UI Portfolio, Avalanche, Dreamland Halloween 2026, I.R.I.S., The Pipeline, Signal Classroom Access, Zotchella Planning Workspace. No invented facts, users, metrics or shipped features.
  - Synthetic briefs are marked `source: synthetic` and `sourceRef: Gate 5 eval corpus (synthetic; written for this eval)`. Each records difficulty (easy/medium/hard) and domain category.
  - **Cloud 9 is not used as a real brief.** It appears only as a title in `Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md` and a permit-help mention in `02-PROJECTS-QUESTS/Avalanche/People Notes.md`. No brief exists, so none was invented. This is why there are 9 real, not 10.
  - `classroom-accessibility-promptathon` is the Signal candidate proposal (`research/signal-candidate-brief.md`), not a selected product; the brief marks it as a proposal.
  - Galaxy uses the real Tauri 2 shell from the repo. The task wording said Electron; the repo does not.
- **Deterministic judge** in `src/compiler/evalJudge.ts`, exported from the compiler index. It has no model call. Score = `70 * (existing gates passed / existing gates total) + 30 * (judge rules passed / 6)`; pass needs every existing gate and all six judge rules.
- **Rerunnable script** in `scripts/gate5-eval.mjs`; seeded shuffle and two full runs with seed `20261228`.
- **Artifacts** under `docs/evals/gate5/`:
  - `CORPUS.md` — held-out list, coverage tables, all 50 briefs with source and metadata.
  - `corpus.json` — full inputs and source labels.
  - `CALIBRATION.md` — six-brief calibration table, negative controls, enforced rules, limits.
  - `RESULTS.md` — distribution, failures, held-out, real briefs, all 50 scores.
  - `RESULTS.json` — per-brief gates, judge rules, hashes, stability, coverage, calibration and controls.
- **Regression tests** in `tests/compiler-gate5.test.ts`: 9 tests.

## Held-out split (fixed before the first run)

The 10 held-out briefs, all synthetic:

`tattoo-studio-booking`, `radio-station-library`, `spelling-bee-game`, `volunteer-shift-board`, `fantasy-series-tracker`, `community-cookbook`, `community-garden-supper`, `architecture-studio-portfolio`, `wedding-rsvp`, `farm-produce-box`.

Note: the IDs were fixed before the first run. No compiler change below was targeted at a held-out failure; all fixes were driven by dev-set failures. Two held-out fidelity gaps were seen in the final results and **left unfixed** to keep the split clean; they are listed under open defects.

## Coverage table

| Domain | Briefs | Pass | Mean |
|---|---:|---:|---:|
| marketplace | 5 | 5 | 100 |
| booking | 4 | 4 | 100 |
| event | 4 | 4 | 100 |
| game | 4 | 4 | 100 |
| music library | 4 | 4 | 100 |
| non-software | 4 | 4 | 100 |
| portfolio | 4 | 4 | 100 |
| team board | 4 | 4 | 100 |
| reading tracker | 3 | 3 | 100 |
| recipe box | 3 | 3 | 100 |
| other (chat assistant, developer tool, finance, accessibility, health, job search, outreach, social community) | 11 | 11 | 100 |

| Level | Briefs | Pass |
|---|---:|---:|
| Beginner | 11 | 11 |
| Builder | 24 | 24 |
| Pro | 15 | 15 |

| Users | Briefs | Pass |
|---|---:|---:|
| single-user | 27 | 27 |
| multi-user | 23 | 23 |

| Source | Briefs | Pass |
|---|---:|---:|
| real | 9 | 9 |
| synthetic | 41 | 41 |

## Judge rules

Enforced:
1. `prompt-sections` — all prompt headings present in order, every body has at least 12 words, all 23 architecture sections present.
2. `no-echo` — echo ratio under 25 percent, no 7-word verbatim answer run, no repeated 10-word padding shingle.
3. `no-invented-specifics` — numeric audience/business claims in the prompt body must appear in the brief or sit in a sentence labelled as assumption, target, budget, cap, test, benchmark or example.
4. `bans-respected` — literal anti-vision phrases must not appear unnegated in v1 scope or screens.
5. `exact-tokens` — every hex token supplied in the brief must appear exactly in DESIGN.md, the prompt and the design token list.
6. `honest-fallback` — generic fallback says "no domain specificity claimed" in prompt and INFERENCE.json; style pack is labelled; default-clean says labelled default; non-software keeps its redirect block.

Dropped or limited (not faked):
- A general "no invented fact" semantic judge is not enforceable without a model or a second fact list. The numeric audience/business claim rule is enforced; semantic facts stay covered by provenance and reference gates plus human readback.
- Synonym ban evasion is not enforceable by literal rule; the ban rule checks literal anti-vision phrases only.
- Old Gate 3 quality axes (structure, domainDepth, edgeCases, specificity, honesty, designCoherence, actionability) were replaced by existing gates plus the six rules; no subjective axis is scored.

## Calibration against the six briefs already scored

Old score: Gate 3 blind-eval scorecard (`scoreOutput`, max 130). New score: Gate 5 judge (max 100).

| Brief | Old gates | Old total /130 | New gates | New rules | New score /100 | New pass |
|---|---:|---:|---:|---:|---:|---|
| heldout-music-vinyl | 6/6 | 125.7 | 27/27 | 6/6 | 100 | PASS |
| heldout-booking-barber | 6/6 | 126.1 | 27/27 | 6/6 | 100 | PASS |
| heldout-non-software-cinema | 5/6 | 106.8 | 18/18 | 6/6 | 100 | PASS |
| reading-tracker-single | 6/6 | 126.1 | 28/28 | 6/6 | 100 | PASS |
| team-board-multi-user | 6/6 | 125.7 | 28/28 | 6/6 | 100 | PASS |
| recipe-box-single | 6/6 | 122.9 | 28/28 | 6/6 | 100 | PASS |

Six of six known-good briefs pass all new gates and rules. The new score saturates on these six because they already passed every gate; it is a health floor, not a ranking axis.

Negative controls on mutated copies of the Galaxy output (not briefs, not live output): all six rules caught their control:
- removed scaling heading -> `prompt-sections` fail
- pasted full who answer into the body -> `no-echo` fail
- added "Trusted by 4,200 customers in 12 countries." -> `no-invented-specifics` fail
- added "Auto-delete runs nightly after every play." to v1 scope -> `bans-respected` fail
- changed `#120E1E` to `#000000` -> `exact-tokens` fail
- claimed generic fallback without the honest phrase -> `honest-fallback` fail

## Two-run stability, distribution and failures

- Seed: `20261228`. Two full runs.
- Run 1 hash: `ae09aac8792e427a37b7133ff1b1b92c7bc331c64ecb48a7bc4baa33f09ea86d`
- Run 2 hash: `ae09aac8792e427a37b7133ff1b1b92c7bc331c64ecb48a7bc4baa33f09ea86d`
- Identical: **yes**.
- Score distribution: mean 100, min 100, max 100; band 100 = 50, 95–99.9 = 0, 90–94.9 = 0, below 90 = 0.
- Pass 50/50 (dev 40/40, held-out 10/10). Fail 0/50.
- **Briefs that fail a gate or judge rule: none.** Every one of the 50 passes every existing gate and all six judge rules in both runs.
- Honest reading: the score is saturated because the existing gates already define pass/fail and the judge adds only rule checks. A 100 means "no rule failure", not "high quality app" or "proven".

## Defects the 50 briefs exposed and fixed

1. **Bare "music"/"library" intent cue** (`src/compiler/signals.ts`): I.R.I.S. was misclassified as a music library because one tool mentioned music. Cue narrowed to music-library signals (music library, playlist, albums, songs, mp3/flac/lossless, gapless, crossfade, mini-player, play counts, vinyl rips).
2. **Broad booking cue** (`src/compiler/classify.ts`, `src/compiler/signals.ts`): bare "book", "slot", "availability", "editor" contexts made book clubs, reading logs and film call sheets into `booking-service` apps. Booking now needs real booking language (booking page/system, appointment, barber/salon, reserve a slot/court, reschedule, no-show and similar). Book-club and class-reading briefs now stay honest generic fallbacks.
3. **Learning-game fired on one pattern** (`src/compiler/classify.ts`): Signal Classroom Access became a quiz game pack from "teacher" alone. `learning-game` now needs both a learning cue and a game cue.
4. **Bare "team" multi-user cue** (`src/compiler/scaling.ts`): Signal was labelled multi-user from "not selected by the team". Cue now needs real shared/account/sign-in language, not the word team.
5. **Single-user phrase leaked into multi-user prompt** (`src/compiler/scaling.ts`): learning-game scaling assumption said "1 for the local single-user game", failing `scaling-label`. Reworded to "1 for a solo local game".
6. **Verbatim who echo in non-software redirect** (`src/compiler/packs/domain/genericWebApp.ts`): redirect copied the full Who answer into PRD users, failing echo. It now points to the locked answer without repeating the long text.
7. **Anti-vision restatement counted as echo** (`src/compiler/lint.ts`): long anti-vision bans restated in Never/hard-ban lines tripped the 7-word verbatim echo detector. Anti-vision is now excluded from echo prose (it is checked by `bans-respected`); name and specifics stay excluded as labels.
8. **Placeholder gate failed on banned wording** (`src/compiler/lint.ts`): Wii's "no placeholder text" ban tripped `placeholder-free`. Ban lines (Never, Anti-vision, Hard ban) are ignored; real placeholder copy in positive text still fails.
9. **Name signal counted as uncovered domain signal** (`src/compiler/lint.ts`): `I.R.I.S.` name signal tripped `explicit-coverage`. Name signals are covered by `name-propagation`; coverage now skips them.
10. **Judge ban extraction and negation window** (`src/compiler/evalJudge.ts`): leading "no" stayed attached to ban phrases and the negation lookback cut off "no"; fixed trim order and clause-scoped negation.

## Open defects and limits

- **Held-out fidelity gaps left unfixed on purpose**:
  - `wedding-rsvp` is classified as `music-library` because "song request" matches the songs cue. Its gates and rules pass, but the generated pack is wrong for an RSVP site.
  - `community-garden-supper` says "no software" in its specifics. `isNonSoftware` treats "software" as a software word even when negated, so it falls to a generic `social-community` app instead of the non-software redirect. Its gates and rules pass.
  - Both were seen only after the held-out run, so they were not tuned this turn. Next turn: add a dev-set non-software brief that says "no software" and fix the negation; add a dev-set event brief with a song request and narrow the music cue.
- Judge score is saturated at 100/100 and cannot rank quality among passing outputs. Calibration and negative controls show the rules can fail, but passing is a floor.
- 9 real briefs only because Cloud 9 has no brief; no real brief was invented.
- No new style packs, no new domain packs, no Gate 6 work.
- No UI changed. No screenshots needed; Gate 3 screenshots remain unchanged.
- Gate 0 still needs Jatin's Windows laptop. The compiler is not proven.

## Checks

Run before commit:
- `npm run typecheck` — exit 0
- `npm run lint` — exit 0 (0 warnings)
- `npm test` — exit 0: **375 passed in 36 files** (was 366 in 35; added 9 tests in `tests/compiler-gate5.test.ts`)
- `npm run build` — exit 0

Test count: **375**. No test skipped or weakened.
