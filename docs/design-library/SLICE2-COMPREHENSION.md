# Design Library Delta — Slice 2 comprehension (written before code)

Built from Vortex rules. No model lane ran.

Date: 2026-12-28

## What I inspected

- Slice 1 truth layer and checkpoint in `docs/design-library/`: schema, registry, current data, manifest, migration plan, closing flow.
- The Slice 2 scope and binding rules supplied by Jatin in this turn, from delta section 10, and the loop rules from delta sections 14 and 15.
- Current code: `src/designLibrary/*`, `src/compiler/types.ts`, `inference.ts`, `render.ts`, `src/v2/Slice2App.tsx`, `src/v2/designEngine.ts`, `src/v2/slice2.css`, `src/compiler/packs/style/*`.
- Current data at Slice 2 start: 149 raw records, 0 quality-gated; 13 shipped style packs; 36 text fixtures; 71 legacy reference cards and 16 legacy taste cards disconnected.
- The local workspace does not contain `Freebuff messages/Vortex/DESIGN-LIBRARY-COMPLETION-DELTA.md`. I use the scope and binding rules in Jatin's message and record the missing file in `SLICE2-UNKNOWNS.md` as S2-A1.

## Plain-language outcome

Vortex now has a canonical design library that a person can browse, search, filter, preview, select and lock. It has 50 real aesthetics, not 13 pack names. It has 40 type pairings with real system fallback stacks and specimens, 30 layout patterns, 40 materials, 35 motion presets with play/pause and a static reduced-motion view, 30 effects, 15 sound packs, 12 copy voices, 12 accessibility/performance settings, and 25 integrated library/taste cards.

Every option has a distinct trait and a nearest-neighbor difference. Every option has a procedural preview on the named `calm-booking` archetype with the same content. A selected or locked library option compiles into the DesignGraph and the prompt. Search and filters work in every covered category. Seven named briefs rank coherent top directions and never leak a banned option into the top results.

## Exact slice

Slice 2: fifty aesthetics and core option axes. Turn budget: this is turn 1 of maximum 2.

### In scope

- Canonical 50 aesthetics as structured packs with traits, compatibility, conflicts, implementation, verification, preview and quality gate.
- Typography to 40 pairings. Each has font stacks with real system fallback, licence text, display/body/label specimen tokens, line height, letter spacing, numeric behaviour and loading cost. No font is named without availability or licence proof.
- Layouts to 30 patterns, materials to 40 options, motion to 35 presets, effects to 30 options.
- Sound to 15 packs, copy voices to 12, accessibility/performance settings to 12, libraries/repos/taste cards to 25 integrated cards.
- Search and filters per covered category.
- Motion preview with play/pause and a reduced-motion static equivalent on the named `calm-booking` archetype with fixed content.
- Select and lock controls. Selected and locked options compile into `DesignGraph.selected`, `DesignGraph.locked`, provenance and the prompt.
- Seven brief rankings: pixel, red-black-beige, analog synth, calm booking, editorial, finance, children's picture book. No ban leakage.
- UI surfaces and screenshots at 1440 x 900 and 375 x 812: aesthetic browser, typography specimens, layout patterns, material/effects picker, motion preview, sound/copy/accessibility axes.
- Executable contracts, fail-first evidence, property checks, mutation probes, screenshot oracle, user simulation, independent blind verifier, checkpoint packet.

### Out of scope

- Slice 3: 200 image-backed references, legacy reference migration, reference pack export.
- Slice 4: 100 palettes and palette custom controls. Palette presets remain 13/100 and 0 quality-gated in this slice.
- Slice 5: Safe/Bold/Wild direction controls.
- Slice 6: 60 component recipes, 30 imagery styles, editable Pro axes, full unselected-library filtering, incremental rerun, repo overwrite/trademark checks.
- Any model lane, provider, cloud speech, new gate, or write to The-Valut.

## Denominators

| Category | Start (current / quality-gated) | Pilot | Slice 2 target |
|---|---:|---:|---:|
| Aesthetics | 13 / 0 | 50 | 50 quality-gated |
| Typography pairings | 13 / 0 | 40 | 40 quality-gated |
| Layouts | 13 / 0 | 30 | 30 quality-gated |
| Materials | 13 / 0 | 40 | 40 quality-gated |
| Motion presets | 13 / 0 | 35 | 35 quality-gated |
| Effects | 13 / 0 | 30 | 30 quality-gated |
| Sound packs | 5 / 0 | 15 | 15 quality-gated |
| Copy voices | 0 / 0 | 12 | 12 quality-gated |
| Accessibility/performance | 1 / 0 | 12 | 12 quality-gated |
| Libraries/taste cards | 16 / 0 | 25 | 25 quality-gated |
| Palettes | 13 / 0 | 100 | untouched (Slice 4) |
| References | 36 text fixtures / 0 | 200 | untouched (Slice 3) |
| Components | 0 / 0 | 60 | untouched (Slice 6) |
| Imagery | 0 / 0 | 30 | untouched (Slice 6) |

- Pilot denominator: **679** exact. Slice 2 target is **289 quality-gated options**: 50 + 40 + 30 + 40 + 35 + 30 + 15 + 12 + 12 + 25.
- Total current records after Slice 2: **338** (289 quality-gated + 13 palettes + 36 reference text fixtures). 0 legacy cards become integrated.
- Legacy migration ledger: **87 / 87 accounted**, **0 / 87 integrated**. The 25 integrated library cards are newly authored repo taste cards, not disconnected legacy cards.
- Search/filter coverage: **10 / 10** categories in Slice 2.
- Brief ranking checks: **7 / 7** named briefs.
- Surfaces: **6 x 2 viewports = 12 after screenshots** plus **2 before** captures of the existing look screen.
- Requirement rows in `SLICE2-TRACEABILITY.md`: **22**.

If any category cannot reach its denominator at real quality, report the exact shortfall and stop. Do not pad.

## Files and surfaces expected to change

- New data/catalog: `src/designLibrary/slice2Data.ts`, `slice2.ts`; manifest/current/index updates.
- New UI: `src/v2/DesignLibraryPanel.tsx`; route and tab handling in `Slice2App.tsx`; styles in `slice2.css`.
- Compiler: `CompileInput.librarySelections`, `DesignGraph.librarySelections`; inference and prompt compile line.
- Scripts/tests: `scripts/design-library-manifest.mjs`, `scripts/design-library-slice2-oracle.mjs`, optional screenshots script; `tests/design-library-slice2.test.ts`, property and mutation updates; Slice 1 count tests updated to the new data truth.
- Docs and screenshots under `docs/design-library/` and `docs/shots/design-library-slice2/`.

## Failure examples that fail this slice even if tests pass

- Counting a renamed copy, recolor duplicate, or generated filler toward a denominator.
- Typography that names a font without licence and real fallback.
- Motion without play/pause or without a static reduced-motion view.
- Preview that is a generic swatch, not the shared named archetype with the same content.
- Search or filter that does not work in one covered category.
- A banned aesthetic appearing in the top directions of any of the seven briefs.
- Selected or locked options that never reach the compiled graph or prompt.
- Claiming palette, reference, component or imagery completion in Slice 2.
- Starting Slice 3 before the Slice 2 checkpoint.

## Stop condition

Finish Slice 2, verify, commit and push, write the checkpoint packet and report. Stop at the checkpoint. Do not start Slice 3 in this slice.
