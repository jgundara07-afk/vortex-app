# Slice 2 traceability matrix (written before code)

Built from Vortex rules. No model lane ran.

Statuses here are the plan. Checkpoint status is in `SLICE2-CHECKPOINT.md`.

| ID | Source | Requirement | State before code | Planned change | Code/data surface | Acceptance check | Evidence | Denominator |
|---|---|---|---|---|---|---|---|---|
| S2-01 | scope | Canonical 50 aesthetics as structured packs, not names | 13 shipped pack aesthetics, 0 quality-gated | Author 50 deep aesthetic options | `slice2Data.ts`, `slice2.ts` | catalog tests | manifest + tests | 50 / 50 |
| S2-02 | scope | Typography to 40 pairings with availability or system fallback, licence, specimen sizes, line height, letter spacing, numeric behaviour, loading cost | 13 role sets, 0 quality-gated | Author 40 system-stack pairings with full type tokens | `slice2Data.ts`, `slice2.ts`, typography UI | catalog + specimen tests | manifest + typography shots | 40 / 40 |
| S2-03 | scope | Layouts to 30 patterns | 13 layout stances, 0 quality-gated | Author 30 layout patterns with grid tokens | `slice2Data.ts`, `slice2.ts`, layout UI | catalog + preview tests | manifest + layout shots | 30 / 30 |
| S2-04 | scope | Materials to 40 options | 13 material sets, 0 quality-gated | Author 40 material recipes | `slice2Data.ts`, material/effects UI | catalog + recipe tests | manifest + picker shots | 40 / 40 |
| S2-05 | scope | Motion to 35 presets with play/pause and reduced-motion static equivalent | 13 motion sets, 0 quality-gated | Author 35 presets; add preview controls and static view | `slice2Data.ts`, `DesignLibraryPanel.tsx` | motion tests + user simulation | motion shots + simulation | 35 / 35 |
| S2-06 | scope | Effects to 30 options | 13 effect sets, 0 quality-gated | Author 30 effect recipes | `slice2Data.ts`, material/effects UI | catalog + recipe tests | manifest + picker shots | 30 / 30 |
| S2-07 | scope | Sound to 15 packs | 5 sound sets, 0 quality-gated | Author 15 UI sound packs with synthesis tokens | `slice2Data.ts`, `slice2.ts`, sound UI | catalog + sound recipe tests | manifest + axis shots | 15 / 15 |
| S2-08 | scope | Copy voices to 12 | 0 bundled | Author 12 copy voices with example strings and rules | `slice2Data.ts`, copy UI | catalog + copy tests | manifest + axis shots | 12 / 12 |
| S2-09 | scope | Accessibility/performance settings to 12 | 1 shared rule, 0 quality-gated | Author 12 selectable settings | `slice2Data.ts`, axis UI | catalog + setting tests | manifest + axis shots | 12 / 12 |
| S2-10 | scope | Libraries/repos/taste cards to 25 integrated cards | 16 disconnected legacy cards, 0 integrated | Author 25 quality-gated repo taste cards; keep legacy ledger at 0 integrated | `slice2Data.ts`, `manifest.ts`, `current.ts` | manifest + migration invariant tests | manifest + checkpoint | 25 / 25 |
| S2-11 | scope, rule | Every option has distinct trait and nearest-neighbor difference; no recolor duplicates or renamed filler | Schema validates trait/neighbor, but no slice 2 catalog | Author distinct traits; computed accurate neighbor diffs; catalog gate | `slice2Data.ts`, `slice2.ts`, `schema.ts` | duplicate/near-duplicate/trait tests | test log | 289 / 289 |
| S2-12 | rule | Every option has preview, quality-gate fields, compatibility, conflicts, implementation, verification | New options absent | Build all fields; procedural preview on shared archetype | `slice2.ts` | quality gate on every option | test log + manifest | 289 / 289 |
| S2-13 | scope | Count manifest passes the Slice 2 categories | Manifest shows 0 quality-gated in all categories | Merge new catalog into current records; regenerate manifest | `current.ts`, `manifest.ts`, JSON | manifest tests + completion subset | `count-manifest.json` | 10 / 10 categories; 289 / 679 |
| S2-14 | rule | Pack-derived options count only when selectable, previewed, searchable, lockable and compiled | New options absent | Select/lock state in UI, passed into compiler and prompt | `DesignLibraryPanel.tsx`, `Slice2App.tsx`, compiler | compile test + UI simulation | test log + simulation | 5 / 5 checks per selected option |
| S2-15 | rule | Typography names no font without availability or licence proof | New pairings absent | System font stacks only; explicit licence and 0 KB loading cost | typography seeds | licence/fallback/loading test | test log | 40 / 40 |
| S2-16 | rule | Motion preview on named archetype with same content, play/pause, reduced-motion static equivalent | No motion preview runner | Shared `calm-booking` content; play/pause; reduced toggle shows static final frame | `slice2.ts`, `DesignLibraryPanel.tsx` | archetype content + control tests | motion shots + simulation | 35 / 35 presets; 1 shared content set |
| S2-17 | rule | Palette presets need role-complete tokens, contrast and surface preview; palettes are Slice 4, do not start controls | Palettes at 13/100 raw, 0 quality-gated | Leave palettes untouched; document deferral | checkpoint | manifest shows palettes not complete | manifest + checkpoint | 0 / 100 in Slice 2 |
| S2-18 | scope | Search and filters work per covered category | No library browser | Add query + mood/performance filter over each category | `slice2.ts`, `DesignLibraryPanel.tsx` | search/filter tests per category | test log + simulation | 10 / 10 categories |
| S2-19 | scope | Seven named briefs rank coherent top directions with no ban leakage | No ranking over canonical aesthetics | Add cue ranking, ban filter, top 3 directions | `slice2.ts` | tests for 7 briefs | test log | 7 / 7 briefs |
| S2-20 | scope | Screenshots 1440 and 375 for six surfaces plus look entry | No Slice 2 shots | Capture 14 after + 0 before (library screen is new; count deviation recorded); run oracle | `docs/shots/design-library-slice2/`, oracle script | oracle + visual review | screenshots + oracle JSON | 14 after + 0 before |
| S2-21 | loop 14/15 | Pre-code docs, contracts first, fail-first, property/mutation/coverage/simulation/blind verifier | Slice 1 evidence only | Write docs/tests first; run all checks; independent verifier | docs, tests, scripts | fail-first log + checks | checkpoint + verifier report | 6 check families |
| S2-22 | loop 15.9 | Checkpoint commit, push, report, stop before Slice 3 | Not done | Commit, push, checkpoint, report | git + checkpoint | remote match + report | Build Receipt | 1 checkpoint |

## Post-implementation row status

All 22 rows pass for the declared Slice 2 scope. S2-17 passes as a deliberate deferral (palettes untouched, 13 raw / 0 quality-gated). S2-20 has a disclosed count deviation: 14 after screenshots and 0 before; the library screen is new, so no before state exists, and look-entry was added as a seventh surface. S2-21 is subject to the independent verifier record in `BLIND-VERIFIER-SLICE2.md`. S2-22 passes when the checkpoint is committed and pushed. See `SLICE2-CHECKPOINT.md` for evidence, limits and the exact remaining shortfall.

## Out of Slice 2 (not counted as pass rows)

- S2-D1: palette controls and 100 role-complete palette presets — Slice 4.
- S2-D2: image-backed references and legacy reference migration — Slice 3.
- S2-D3: component recipes, imagery styles, Pro axis editing, full unselected filtering, incremental rerun, repo overwrite/trademark — Slice 6.
