# Gate 4 turn 1 report: dogfood on two real projects

Lane: off. **Built from Vortex rules. No model lane ran.** No endpoint exists and the model lane was not touched. No fixture output is shown as live.

## Scope and rules followed

- Dogfooded the deterministic compiler on two real briefs: Galaxy Music Library (real repo + vault) and Avalanche Visual Prototype (vault only; no repo).
- Read-only on the Galaxy repo (`/tmp/galaxy-readonly`, HEAD `908c548`) and vault. No writes or pushes there. Avalanche has no repo.
- All artifacts live under `docs/dogfood/` in `vortex-app`.
- No UI or screen changed. No screenshots were needed for this slice; Gate 3 screenshots remain in `docs/shots/compiler-gate3/`.
- No Gate 5 or Gate 6 work started. No library packs added.

## Artifacts (raw paths)

- `docs/dogfood/READBACK.md` — combined human readback (right/wrong per project).
- `docs/dogfood/galaxy/ARCHITECTURE.md`
- `docs/dogfood/galaxy/DESIGN.md`
- `docs/dogfood/galaxy/VORTEX-PROMPT.md`
- `docs/dogfood/galaxy/INFERENCE.json`
- `docs/dogfood/galaxy/BRIEF.json` — sources, dump-first facts, dump fills, answers, palette input.
- `docs/dogfood/galaxy/GATES.md` and `docs/dogfood/galaxy/GATES.json` — per-brief gate results and hashes.
- `docs/dogfood/galaxy/READBACK.md`
- `docs/dogfood/avalanche/ARCHITECTURE.md`
- `docs/dogfood/avalanche/DESIGN.md`
- `docs/dogfood/avalanche/VORTEX-PROMPT.md`
- `docs/dogfood/avalanche/INFERENCE.json`
- `docs/dogfood/avalanche/BRIEF.json`
- `docs/dogfood/avalanche/GATES.md` and `docs/dogfood/avalanche/GATES.json`
- `docs/dogfood/avalanche/READBACK.md`
- `scripts/gate4-dogfood.mjs` — reproducible generator; uses `compileFlow` only (no model call).
- `tests/compiler-gate4.test.ts` — regression tests for the defects below and for both artifact sets.

## Gate results per brief

| Brief | Classification | Style | Scaling | Gates | Dump fills |
|---|---|---|---|---|---|
| Galaxy Music Library | `music-library` / `player` | `default-clean` (labelled default with explicit palette/type) | `single-user` | **PASS 28/28** | 3 |
| Avalanche Visual Prototype | `generic-web-app` / `crud-app` (honest fallback, no domain specificity) | `default-clean` (labelled default, no shipped match) | `single-user` | **PASS 27/27** | 6 |

Hashes (from `GATES.json`):
- Galaxy: prompt `89bd6a7f6c320366`, architecture `e8f72f2d3967aba2`.
- Avalanche: prompt `911e4a14d5290435`, architecture `15e0767029de049f`.

Exact gate id/detail lists: `docs/dogfood/galaxy/GATES.md`, `docs/dogfood/avalanche/GATES.md`.

## Compiler defects found and fixed

1. **Custom palette roles guessed by lightness** (`src/compiler/palette.ts`): a bare cool dark list reversed ground and ink. Named tokens (`ground #120E1E surface #1B1530 ... tyrian #7B2D8E ...`) now map to roles, keep extras (`raised`, `bright`, `glow`) as explicit tokens with provenance. Bare unlabelled hex lists keep the old heuristic.
2. **Default style falsely failed custom palettes** (`src/compiler/palette.ts`): `baseFor()` mapped `default-clean` to `minimal-utility`, so `style-obedience` demanded Instrument Sans from the brief. `default-clean` now stays `default-clean` with explicit tokens.
3. **Typography answer ignored** (`src/compiler/inference.ts`): for `default-clean`, naming Inter/Inter Variable + IBM Plex Mono now sets headings/body to Inter Variable and labels to IBM Plex Mono, adds a `design.typography` decision node with the exact answer quote, and replaces stale legacy pack copy.
4. **Stale default summary and legacy picks** (`src/compiler/inference.ts`, `src/compiler/render.ts`): DESIGN said "Galaxy Night + Space Grotesk" next to explicit Cosmic Plum + Inter, and appended a legacy picks section with the wrong default palette/font. The summary now reflects explicit palette/type and the legacy appendix is skipped when palette or type is explicit.
5. **Avalanche false classification** (`src/compiler/classify.ts`): bare "products?" matched commerce/storefront; full text included anti-vision and backlog sentences ("no invented metrics", "optional snowboarder mini-game is only a backlog idea"). Commerce cues narrowed; classification text drops `name`, `antiVision` and deferred/backlog sentences. Avalanche is now honest `generic-web-app` fallback.
6. **Galaxy desktop branch was browser-only** (`src/compiler/packs/domain/musicLibrary.ts`, `src/compiler/render.ts`): music pack always emitted IndexedDB, read-only MCP, `src/screens/*` checkpoints and a JSON index. Now, only when the brief names Tauri/Electron/desktop/Win+SQLite/Node/local server/bundled runtime, it emits the real desktop stack (Tauri 2 not Electron, bundled Node 24, `node:sqlite`, schema v9), desktop commands/paths/screens/journeys/edge cases/acceptance, full-file SHA-256 dedupe and SQLite table entities from `server/db.mjs`. Browser-only briefs keep the old path (existing tests still pass).

## Open defects (not fixed; need later gates)

- **Avalanche look gap**: no shipped style pack matches black-ink/weathered-print/low-res goggles direction. `default-clean` Galaxy Night purple is used and labelled default; "max 3 UI colors" is not enforced. Needs an aesthetic pack (Gate 6).
- **Avalanche domain gap**: `generic-web-app` fallback writes CRUD screens/entities; campaign board, next-action queue, reply states and follow-up planning do not become real screens/systems. Needs a campaign-outreach domain pack (Gate 6).
- **Existing-repo delta gap**: compiler emits a greenfield rebuild plan, not a small delta against an existing repo. Live edit + screenshot + Keep/Undo from the Gate 4 delta line was not done because repos are read-only for this slice.
- Galaxy data entities summarize real tables but are not a full column dump; scope/timebox labels are generic compiler labels.
- No model lane ran; Gate 0 still needs Jatin's Windows laptop.

## Human readback summary

- **Galaxy**: strong match to real repo after fixes. Correct Tauri 2/Node 24/SQLite v9 stack, MCP permission model, audio features, exact Cosmic Plum tokens and fonts, and honest Windows unproven notes. It also flagged a real contrast issue (tyrian `#7B2D8E` on ground `#120E1E` = 2.36:1; use `bright` `#A855F7` for focus/small action text). Still a rebuild plan, not a repo delta.
- **Avalanche**: honest fallback after classifier fix, no invented metrics, all brief facts preserved, gates pass, but visual identity is the wrong default purple/Space Grotesk and product screens are generic CRUD. Two new packs are the real fix, deferred to Gate 6.

Full text: `docs/dogfood/READBACK.md`.

## Checks

All run before commit and passed:
- `npm run typecheck` — exit 0
- `npm run lint` — exit 0 (0 warnings)
- `npm test` — exit 0: **366 passed in 35 files** (was 360 in 34; added `tests/compiler-gate4.test.ts` with 6 tests)
- `npm run build` — exit 0 (2.59 s; existing >500 kB chunk warning only)

Test count: **366**. No test was skipped or weakened.

## Honesty

- Every compiled artifact carries `Built from Vortex rules. No model lane ran.` and the project name.
- Galaxy repo and vault untouched; Avalanche has no repo.
- Gate pass counts are compiler self-lint checks, not proof of a working app.
- The compiler is not proven. Gate 0 still needs Jatin's Windows laptop.
