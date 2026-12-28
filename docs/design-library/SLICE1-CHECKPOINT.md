# Slice 1 checkpoint

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Inspected starting commit: `dc4e163ec4c0fdaca9c7524540bb0067d043aed6`. Branch: `main`. Slice: 1 only (truth manifest, taxonomy schema, closing questions UI, DesignGraph state fields). Slice 2 was not started.

## Status

- Slice 1 scope is implemented and checked against the 25 traceability rows.
- **Design library completion: 0 / 679 quality-gated options (0%).** Nothing in this slice claims library completion.
- Current bundled raw records: **149 / 679** (0 quality-gated, 0 integrated). These are raw source records, not quality-gated options.
- Legacy migration ledger: **87 / 87 accounted** (71 reference cards + 16 taste cards), **0 / 87 integrated**, **0 ready to migrate**.
- Closing flow: **10 / 10 questions in order**, name at 9, specifics at 10, readback after specifics, **no interview question after specifics**.
- Screenshots: **8 / 8 after** (4 surfaces x 2 viewports) plus **2 / 2 before**, all distinct, no page horizontal overflow.
- Full test suite: **434 passed / 434 tests across 44 files**.
- Independent verifier first pass rejected the slice for a core compiler gap; a second pass confirmed the core fix but asked for live locked-pick conflicts, removal of dead state, an honest oracle scope, and the verifier record. Those repairs are in the current tree. See `BLIND-VERIFIER.md`.

## Denominators and live counts

| Measure | Current | Pilot / target | Status |
|---|---:|---:|---|
| Quality-gated library options | 0 | 679 | 0% — not complete, honest shortfall |
| Raw bundled records | 149 | 679 | raw only, 0 quality-gated |
| Aesthetics | 13 | 50 | 0 quality-gated |
| Palettes | 13 | 100 | 0 quality-gated |
| Image-backed references | 0 | 200 | 36 text fixtures exist; 0 image-backed; 0 exportable |
| Type pairings | 13 | 40 | 0 quality-gated |
| Layouts | 13 | 30 | 0 quality-gated |
| Component recipes | 0 | 60 | 0 |
| Imagery styles | 0 | 30 | 0 |
| Materials | 13 | 40 | 0 quality-gated |
| Motion presets | 13 | 35 | 0 quality-gated |
| Effects | 13 | 30 | 0 quality-gated |
| Sound packs | 5 | 15 | 0 quality-gated |
| Copy voices | 0 | 12 | 0 |
| Accessibility / performance settings | 1 | 12 | 0 quality-gated |
| Library cards | 16 disconnected taste cards | 25 | 0 integrated; migration evidence only |
| Legacy migration ledger | 87 accounted | 87 | 0 integrated, 0 ready |
| Closing questions | 10 | 10 | pass |
| Traceability rows | 23 pass, 1 partial field set with deferred filtering, 1 deferred integration | 25 | see below |

### Contract change before implementation finished

Initial draft contract said current total 150 and sound 6 from the delta prose “about 6”. A live scan found 5 non-default sound packs (`pixel-16bit`, `analog-hardware`, `bright-playful`, `cinematic`, `retro-computer`), giving 149 raw records. Contract and tests were corrected to data; pilot denominator remained 679. Written reason and affected IDs are in `CONTRACT-CHANGES.md`; S1-02, S1-08 and A2 were updated.

## What was done

- Pre-code docs: `SLICE1-COMPREHENSION.md`, `TRACEABILITY.md`, `SLICE1-PLAN.md`, `SLICE1-UNKNOWNS.md`.
- Executable contracts written before implementation and fail-first log recorded in `fail-first.txt` (missing `src/designLibrary/index.ts`; 9-question UI test failed).
- Truth manifest generated from live data: `count-manifest.json` and `migration-plan.json` (script `scripts/design-library-manifest.mjs`).
- Taxonomy schema and catalog validator: 14 category IDs, required field checks, duplicate ID and near-duplicate checks, DesignGraph state validator.
- Legacy migration plan: 71 reference cards + 16 taste cards, dedupe keys, rights status, quality-gate blockers, 0 integrated.
- Closing questions: 10-question order, name at 9, specifics at 10, no question after specifics, three grounded name suggestions, skip-name working-title readback, explicit and suggested-accepted provenance, propagation to prompt/title/share/slug.
- Specifics pipeline: one compiler-owned transformation from raw dump to typed `specifics.item.*` decision nodes and parked assumptions with exact evidence quotes; prompt and architecture render actual typed content; prompt reports counts from the graph; readback reports counts from the graph; raw multi-clause dump is not pasted into prompt. Ban conflicts are parked with resolution text and revert control.
- DesignGraph state fields added: `selected`, `locked`, `rejected`, `banned`, `provenance`, `conflicts`, `previewAsset`. `locked` is populated from supplied picks; `selected` omits silent sound when a pack has no sound option; preview asset is `null` because no quality-gated preview renderer exists in Slice 1.
- UI surfaces: name question with input, three suggestions, Next and Skip name; specifics textarea with typed preview and conflict diff; readback closing block for name/slug and transformed specifics with conflict diff and revert.

## Check results

| Check | Result | Evidence |
|---|---|---|
| Focused acceptance/property/mutation/design-engine tests | 32 passed / 32 | commands in Build Receipt |
| Full suite | 434 passed / 434, 44 files | `npm test` |
| Typecheck / lint / build | all exit 0 | `npm run typecheck`, `npm run lint`, `npm run build` |
| Fail-first | exit 1 before implementation | `docs/design-library/fail-first.txt` |
| Property checks | 5 passed, 40 randomized names and 30 randomized specifics sets | `tests/design-library-slice1.property.test.ts` |
| Mutation/guard probes | 12 / 12 probes pass (input mutations plus production regression guards; not a full fault-injection suite) | `tests/design-library-mutations.test.ts` |
| Coverage | all target files 89.88% lines, designLibrary 96.72% lines; closing 92.90%, schema 96.84%, inference 72.27%, render 95.86%, readback 83.72% | `docs/design-library/coverage.txt` |
| Screenshot oracle | PASS, 10 PNGs, 0 failures; dimensions, non-blank luminance variance, unique SHA-256, dHash, metadata, readback growth; browser checks are recorded in USER-SIMULATION.md, not claimed by the PNG oracle | `docs/design-library/screenshot-oracle.json` |
| User simulation | skip name, skip button, suggestion accept, explicit rename, conflict revert, no overflow at 1440/375 | `docs/design-library/USER-SIMULATION.md` |
| Visual review | 8 after screenshots reviewed; duplicate conflict row was found and repaired; affected shots recaptured | `docs/shots/design-library-slice1/` |

## Verifier findings and repairs

The first independent verifier rejected the slice because typed specifics items were only in UI presentation, not in graph nodes/assumptions/render outputs; prompt conflict count ignored `antiVision`; UI appended ambient assumptions into raw specifics causing count mismatch; mutation cases were weak; screenshot oracle lacked metadata and perceptual hashes; docs still had 150 in two places; verifier and checkpoint files were absent.

Repairs after that report:

- Compiler-owned `specificsNodes` in `inference.ts` maps raw dump to typed decision nodes and parked assumptions with exact `anythingElseSpecific` evidence quotes.
- Prompt and architecture now render actual typed specifics items and parked assumptions; prompt counts come from graph nodes; readback counts come from graph nodes.
- Raw `antiVision` is passed to the shared transformation, so ban conflicts are parked with resolution text instead of reporting zero conflicts.
- UI no longer appends `assumptionsFor(...)` text into `answers.specifics` before compiling.
- Mutation/guard suite expanded from 8 to 12 probes, including graph specifics presence, conflict parking, production closing order, migration integrated count, and production raw-echo check. The checkpoint calls these probes, not full fault injection.
- Screenshot oracle now records per-file surface, route, fixture brief, requirement IDs, actions, SHA-256, dHash, mean luminance and luminance variance. It no longer claims to re-run browser overflow or control checks; those are recorded in `USER-SIMULATION.md`.
- `SLICE1-PLAN.md` and `TRACEABILITY.md` now say 149 raw; `CONTRACT-CHANGES.md` records the change.
- Second verifier pass follow-up: live UI now derives the locked palette choice from the active palette and passes it into the same specifics transformer; `paper-ink` plus a purple specifics request shows a locked-palette conflict diff and revert in preview and readback. DesignGraph.locked uses the same helper. Dead assumption-edit state and dead manifest validation code were removed. `specificsRawEchoed` now catches a single-clause raw echo on an unprovenanced line while accepting typed specifics lines.

## Row status

- S1-01 pass; S1-02 pass; S1-03 pass; S1-04 pass.
- S1-05 pass; S1-06 pass; S1-07 pass with `previewAsset: null` placeholder and `rejected` empty because no preview renderer or rejection workflow exists in Slice 1; S1-08 pass.
- S1-09 pass; S1-10 pass; S1-11 pass; S1-12 pass; S1-13 pass; S1-14 pass; S1-15 pass for both ban conflicts and live locked-palette conflicts with diff and revert; S1-16 pass.
- S1-17 **deferred** to Slice 6 (no incremental stage cache; affected stages recorded only).
- S1-18 **deferred** to Slice 6 (no repo-write path in Slice 1; no trademark/domain claim).
- S1-19 pass; S1-20 **partial**: selected/provenance fields pass, full unselected library filtering deferred to Slice 6.
- S1-21 pass; S1-22 pass; S1-23 pass; S1-24 pass subject to re-verification note in `BLIND-VERIFIER.md`; S1-25 pass when this checkpoint is committed and pushed.

## Things that cannot be filled at real quality in Slice 1

No quality-gated options were added. Every category is below its pilot denominator. Legacy cards remain at 0 integrated. Preview assets are absent. No filler, recolor duplicates, invented rights or invented references were added.

## Decision needed

Jatin should confirm the data count correction (149 raw / 5 sound packs) and the deferred rows (S1-17, S1-18, S1-20 filtering). Slice 2 must not start until Jatin accepts Slice 1.

## Build receipt

- Starting commit: `dc4e163ec4c0fdaca9c7524540bb0067d043aed6`.
- Commands: `node --experimental-strip-types scripts/design-library-manifest.mjs`; focused Vitest 32 tests; `npm test` (434 tests); `npm run typecheck`; `npm run lint`; `npm run build`; coverage run with provider `@vitest/coverage-v8@2.1.9` installed `--no-save --no-package-lock`; `node scripts/design-library-slice1-oracle.mjs`.
- Implementation checkpoint commit: `ca7c22a7e4d8bee9945a81c419135ef2f0869b50`; remote `origin/main` matched at push time.
- Final verifier verdict: PASS for declared Slice 1 scope with disclosed limits; see `BLIND-VERIFIER.md`.
- Documentation follow-up commit with the final verifier record: recorded in the final reply.
