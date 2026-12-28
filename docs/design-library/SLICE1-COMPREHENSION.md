# Design Library Delta — Slice 1 comprehension (written before code)

Built from Vortex rules. No model lane ran.

Date: 2026-12-28

## What I inspected

- Delta copy attached to this turn: `delta.md`, 56,429 characters. Read in full, sections 1 to 15.
- `vortex-app` repository HEAD: `dc4e163ec4c0fdaca9c7524540bb0067d043aed6` on `main`.
- The local vault checkout at `/workspace/chats/0ffb26b229793f0602a6dad3` does not contain commit `d0e75ba` or `Freebuff messages/Vortex/DESIGN-LIBRARY-COMPLETION-DELTA.md`. I used the attached copy and state that limit here.
- Current design-flow code: `src/v2/Slice2App.tsx`, `src/v2/designEngine.ts`, `src/compiler/types.ts`, `src/compiler/inference.ts`, `src/compiler/render.ts`, `src/compiler/readback.ts`, `src/compiler/signals.ts`, `src/compiler/dump.ts`, `src/compiler/conflicts.ts`, `src/compiler/packs/style/*`.
- Current data: 13 shipped style packs (`SHIPPED_STYLE_PACK_IDS`), 36 text reference fixtures inside those packs, 71 legacy library cards in `src/v2/library.generated.ts` (71 images in `public/library/`), 16 legacy taste cards in `src/v2/designEngine.ts`.
- Current UI fact: the live flow has nine questions. Question 9 is “Anything else I should know? (optional)”. There is no visible name question. Compiler code has closing answers (`name`, `anythingElseSpecific`), but the UI does not ask the name question.
- Current compiler fact: `renderPromptGraph` prints raw `Optional specifics: ...` in the prompt, which breaks the delta rule that specifics are never echoed raw.
- Current DesignGraph fact: `DesignGraph` has no selected, locked, rejected, banned, provenance, structured conflicts, or preview asset fields.

## Plain-language outcome

A user can see the two closing questions in the right order: name second-to-last, anything-else-specific last. A skipped name still produces a working title in readback. A typed name or accepted suggestion reaches the prompt title, title screen text, share title, and folder slug. The final open dump becomes typed items and conflict diffs, not raw text pasted into the prompt.

Behind that, the repo has one design-option schema, a category registry with exact pilot counts, a data-generated count manifest that honestly shows the gap, and a migration ledger for the 71 legacy reference cards and 16 legacy taste cards. The DesignGraph now carries the state fields the later slices need.

## Exact slice

Slice 1: truth manifest, taxonomy schema, and closing questions UI. Turn budget: this is turn 1 of maximum 2.

### In scope

- Unified design option schema with required preview, rights, tokens, compatibility, conflicts, accessibility, performance, implementation, verification, provenance, distinct trait, and state fields.
- Category registry with exact pilot denominators from delta section 2.
- Data-generated count manifest with current versus pilot per category, quality-gate counts, completion-mode check, and duplicate checks.
- Migration plan for all 71 legacy reference cards and all 16 legacy taste cards, with dedupe status and quality-gate status. No legacy card counts as integrated.
- Visible 10-question flow: existing 8 questions, then name, then anything-else-specific.
- Name question with typing, three grounded suggestions, accepted suggestion, and skip. Working title readback on skip.
- Name propagation through the shared compiler to prompt title, title screen, share title, slug, and design file.
- Specifics dump parsed into typed items with reasons and assumptions. Raw specifics never echo into the prompt.
- Conflict diff for specifics against earlier bans or locked choices, with a revert helper and a visible readback diff.
- No interview question after specifics.
- DesignGraph fields: selected, locked, rejected, banned, provenance, conflicts, preview asset.
- Executable contracts, property checks, mutation/fault checks, screenshot oracle, relevant user simulations, independent blind verifier reconstruction, and checkpoint report.
- Screenshots at 1440 x 900 and 375 x 812 for name question, specifics dump, readback with working title, and readback with named project. Before screenshots for the changed readback surface.

### Out of scope

- Slice 2: canonical 50 aesthetics, expanded typography, layouts, materials, motion, effects, sound, copy voices, accessibility settings, or integrated library cards.
- Slice 3: 200 image-backed references, legacy reference migration execution, reference pack export.
- Slice 4: 100 palettes and full color controls.
- Slice 5: Safe/Bold/Wild visual previews and direction controls.
- Slice 6: 60 component recipes, 30 imagery styles, editable Pro axes, full compiler filtering of unselected options.
- Any new gate, model lane, Cloud speech, or provider work.
- Any write to The-Valut.

## Denominators

- Pilot options: **679 exact** quality-gated options.
  - aesthetics 50, palettes 100, references 200, typography pairings 40, layouts 30, components 60, imagery 30, materials 40, motion 35, effects 30, sound 15, copy voices 12, accessibility/performance settings 12, libraries/cards 25.
- Current bundled data record count, generated from source data (not a completion claim): **149**.
  - aesthetics 13, palettes 13, references 36 text fixtures, typography 13, layouts 13, components 0, imagery 0, materials 13, motion 13, effects 13, sound 5, copy voices 0, accessibility 1, libraries 16 disconnected taste cards. See `CONTRACT-CHANGES.md`: the initial 150/sound 6 contract was corrected from a live data scan before implementation finished.
- Quality-gated pilot progress at Slice 1 start: **0 / 679** options. No option has a product-archetype preview yet. This slice does not claim library completion.
- Legacy migration ledger: references **71 / 71 accounted**, libraries **16 / 16 accounted**. Integrated legacy records at start: **0 / 87**.
- Closing flow order: **10 / 10 questions**; name **9 of 10**; specifics **10 of 10**.
- Closing requirements in traceability matrix: **25 rows**. Deferred rows are named in the matrix and not counted as passing slice evidence.
- Screenshot surfaces required: **4 surfaces x 2 viewports = 8 after screenshots**, plus **2 before readback screenshots**.
- Direction controls, Pro axes, preview archetypes: **not part of Slice 1**. No completion percentage is reported for them.

## Files, modules, data, and surfaces expected to change

- New design library module: `src/designLibrary/schema.ts`, `registry.ts`, `current.ts`, `manifest.ts`, `migration.ts`, `closing.ts`, `index.ts`.
- Generated evidence: `docs/design-library/count-manifest.json`, `docs/design-library/migration-plan.json`, `docs/design-library/SLICE1-CHECKPOINT.md`, fail-first log, test and verification logs.
- Compiler types and graph: `src/compiler/types.ts`, `src/compiler/packs/style/*` builders, `src/compiler/inference.ts`, `src/compiler/render.ts`, `src/compiler/readback.ts`, `src/compiler/lint.ts`.
- UI state and screens: `src/v2/designEngine.ts`, `src/v2/Slice2App.tsx`, `src/v2/slice0.css` or `slice2.css`.
- Tests: new Slice 1 contract, property, and mutation tests; update the existing 9-question expectation in `tests/design-engine.test.ts`.
- Screenshots: `docs/shots/design-library-slice1/`.
- Scripts: manifest generator, verification runner, screenshot oracle, user-simulation/screenshot script as needed.

## Acceptance tests and screenshots

1. Count manifest generated from data shows current versus pilot per category. Completion mode fails below every unmet denominator.
2. Schema validation rejects an option that lacks preview, rights, tokens, compatibility, implementation, or verification. Duplicate ids and near duplicates without a distinct trait fail the catalog check.
3. Migration plan lists 71 legacy reference cards and 16 taste cards with dedupe and quality-gate status; none are counted as integrated.
4. DesignGraph carries selected, locked, rejected, banned, provenance, conflicts, and preview asset.
5. Flow-order contracts prove: name then specifics; skip name; named propagation; specifics transformation; conflict diff and revert; no question after specifics.
6. Prompt contract proves the raw specifics dump is not echoed.
7. Screenshots at 1440 and 375: name question, specifics dump, readback with working title, readback with named project. No horizontal overflow. Distinct hashes.
8. Before/after screenshots for readback.
9. Property, mutation, screenshot-oracle, user-simulation, and coverage reports are recorded.
10. Independent blind verifier reconstructs the slice and reports findings.

## Unknowns and assumptions

See `docs/design-library/SLICE1-UNKNOWNS.md` for the full ledger with owner, reason, affected requirement IDs, and reversal path.

## Failure examples that fail this slice even if tests pass

- Counting 13 style packs or 16 disconnected taste cards toward pilot completion.
- Marking a text fixture as an image-backed or exportable reference.
- Calling an option quality-gated without a product-archetype preview.
- Hiding the 679 denominator or replacing it with a smaller one.
- Showing a name question before anything-else-specific instead of second-to-last.
- Echoing the raw specifics dump in the prompt.
- Claiming screenshots as live proof when they show fixture data only; screenshots will state their route and fixture brief.
- Screenshot duplicates, wrong dimensions, clipped controls, or horizontal overflow.
- Missing traceability row or orphan test.

## Stop condition

Stop after Slice 1 evidence packet and checkpoint. Do not start Slice 2. Delta-only corrections only after Jatin reviews the checkpoint.
