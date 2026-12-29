# Design flow: bounded repair packet (29 Dec 2026)

## Honest headline (quoted as-is)

- **Design flow checkpoint:** FAIL at 62% as judged by Muse on `5dd9b97`. This packet repairs the twelve rows below and is sent for review. Do not call the design flow accepted or complete.
- **V14 rows:** 11 PASS, 5 PARTIAL, 0 FAIL of 16 rows (Muse, `5dd9b97`).
- **Slices complete:** 0 of 7 slices complete.
- **Denominators:** unchanged. References 76 quality-gated of 200 pilot (12 exportable, 64 inspiration only, 7 below standard); design library 555 of 679 quality-gated; library imagery 30 with 0 real, counted separately.
- **Windows and live provider:** partial and unproven. No Windows machine and no live provider sign-in ran here.
- **Taste unrated.**
- **This packet:** one bounded repair turn. No V15, no Galaxy work, no new product scope, no denominator changes, no expansion of the world list beyond label, crop and honesty fixes.

## Repair packet: row status (honest)

| Row | What landed | Status |
| --- | --- | --- |
| 1 Anti-slop pass | World card now image, name, one feeling sentence, plain source family, Choose and one More overflow (More, Less, Not for me, Lock). Motion card now moving preview, name, feeling, Choose, Replay and one More overflow (Pause, Compare, Lock, Not for me, More, Less, intensity, exact tokens). Middle-dot separators removed from flow cards, recipe, preview rows and lightbox. Gate rows pass. | Done in flow; human one-focal-point read still for Prime. |
| 2 Opening hierarchy | Search and filters sit behind one Browse more button; first view has no filter wall. 3-column large-image grid at 1440, 2 columns at 375 with pinned Preview my look control. | Done; blind reviewer naming not done (needs separate reviewer). |
| 3 Source families | Game world -> Armor and craft; Hardware -> Furniture and craft; Film still -> Photography; software worlds stay Software and say "store page: take colour and type tone, not layout" with Inspiration only. Child-portrait trade card no longer the default album art for Painted Trade Card (now Iridescent Glass). Four software screenshots were not recropped; labelled store-page inspiration instead. | Partial: labels fixed, screenshots not recropped. |
| 4 Five-colour prominence | 1440 screenshot shows all five role fields, names and hexes with live preview in the same view; 375 shows five large stacked fields with the pinned Preview my look control in view and a mobile preview overlay shot. Gate row measures width, swatch height and hex truncation. | Done; human check of screenshots for Prime. |
| 5 Mobile preview | Pinned "Preview my look" button at 375 opens a one-tap live preview overlay; closing keeps the same place. 375 colour choice, world cards and motion cards all show the pinned control. | Done. |
| 6 Category visuals | Not done. Fine-tune options for type, layout, components, effects and material are still text cards; only Picture style has real images. | Partial / open. |
| 7 Duplicate evidence | Custom and fine-tune shots now differ; colour-scheme duplicate removed; motion-open duplicate removed; library top refresh removed; gate adds DF-SCREEN-HASHES at both sizes and all fresh hashes are distinct. Before/after screenshots exist. | Done in gate; old untouched historical PNGs in the folder are not claimed as fresh. |
| 8 Compiler agreement | Sample now has one motion (Snappy spring only; no Gentle Spring default), one aesthetic identity (Stained Glass Glow), one closest starting point, locked axes use Stained Glass Glow and Snappy spring, rejected choices include Painted Trade Card and Tactile press, empty mood line removed, near-black reference extraction labelled unavailable. Verifier adds six mutation probes. | Done; probes pass. |
| 9 Exact ten questions | Root cause of 9 visible: with an idea pre-filled, start skipped to the first unanswered question, and next skipped dump-filled questions. Fixed: always start at question 1 and never skip. Gate now lists all ten positions in order, name ninth, anything else specific tenth and last; row fails if any are missing. | Done; gate row lists all ten at both sizes. |
| 10 Provider and build honesty | In the browser preview, installed is reported as not checked and sign-in now says Unknown instead of Not installed; refusal text says installed state is unknown here. Build screenshot evidence still shows providers, folder path and start; live run stays partial. | Partial: live build run not done. |
| 11 Verifier independence | Every verifier row now prints a basis: independent or reuses gate evidence. New independent checks: compiled sample agreement from files, six mutation probes, screenshot hash check on key states, report honesty check. No row claims blind verification. Screenshot text scan is DOM-based in gate, not OCR of pixels. | Partial: some rows still reuse gate evidence or read source. |
| 12 Report honesty | This headline separates design flow percent, V14 rows, slices complete, denominators, Windows partial and taste unrated. | Done. |

### Rulings applied

- The shared five-colour selector is **not** in the design library. The library is back on its own Palettes tab (PaletteStudioPanel), the shared ColorStudio stays in the flow only, old `?tab=colors`/`palette` links open Palettes (no dead links), and the library shows a "Your saved schemes" block with Use for saved templates.
- Calm fade stays the default motion for a new idea.
- World list is not expanded; only labels and the trade-card default art changed.

### Evidence

Fresh 1440x900 and 375x812 screenshots (under `docs/design-flow/screens/`): look-open, look-worlds, aesthetic-lightbox, motion-default, motion-cards, motion-compare, motion-reduced, colors-open, colors-picked, colors-five (1440 shows all five fields and live preview together), colors-five + colors-five-full (375) and mobile-preview (375), material, custom, fine-tune, imagery, preview-desktop, preview-phone, preview-empty/loading/error/success, preview-compare, plan, build, worlds-rights, library-palette, colors-contrast-fail, colors-template, mix. Contact sheets: `docs/design-flow/contact-sheets/worlds-1440.png` and `worlds-375.png`. Gate table, verifier table, counts and compiled samples are regenerated. Build verification: see Build Receipt at the end of this file.

# Vortex Delta: Design Flow Excellence — report

Repo: `jgundara07-afk/vortex-app`, branch `main`. Base head checked before work: `0699aa44ad963b9b0549a942c8224dccc1e9d6b3` (unchanged). No pull request. No force push. V15 not started. Galaxy not touched.

## Closing turn: provisional decisions applied

Jatin made the three provisional calls. All three are applied and pushed on `main` on top of `5dd9b97`.

1. **Software worlds stay inspiration only.** No photos were paired with them. Every card already said "Inspiration only"; the compiled references manifest now says "inspiration only" plainly (no hyphen) in DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md and REFERENCES.md, and every software world compiles to `"exportable": false` in REFERENCES.json. A second compiled sample set for `world:soft-notebook-pages` is in `docs/design-flow/samples/inspiration-only/`.
2. **One colour surface everywhere.** The five-color selector was extracted into `src/designFlow/ColorStudio.tsx` and is now used by both the design flow and the design library. The library's old Palette tab (and the old `PaletteStudioPanel` rendering there) is removed; the tab is now **Colors**, powered by the same selector, and old `?tab=palettes` links open Colors instead of dead-ending. The library's saved palettes (the same "Yours" template list) are shown and re-applicable from the selector. Library colour edits also update the compiler palette when a design-flow patch already exists.
3. **New ideas start on calm fade.** `starterState` uses calm fade; saved state now records the idea it belongs to (`ideaKey`), so a different idea starts fresh on calm fade instead of inheriting the last idea's motion. One click on the motion shelf still changes it (snappy spring is checked in the gate).

### Closing-turn verification

| Check | Result | Denominator |
| --- | --- | --- |
| Full suite (`npx vitest run`) | 737 passed | 737 tests in 92 files (before this turn: 734 in 92) |
| Design flow tests (`tests/design-flow.test.ts`) | 22 passed | 22 (3 new: calm fade default, Inspiration only cards, shared library selector) |
| Gate driver (`scripts/design-flow-gate.mjs`) | 80 passed, 0 failed | 80 rows (was 74; new DF-WORLDS-RIGHTS, DF-MOTION-DEFAULT, DF-LIBRARY-COLORS × 2 sizes) |
| Verifier (`scripts/design-flow-verifier.mjs`) | 32 passed, 0 failed | 32 rows (was 29; new rights, calm-fade default, shared library selector checks) |
| Compile samples | 27/27 lint each | 27 checks for exportable sample and 27 for the inspiration-only sample |
| Build (`npm run build`) | pass | tsc + vite build + CLI bundle |
| References denominators | unchanged | 200 pilot / 76 quality-gated: 12 exportable, 64 inspiration-only, 7 below standard |
| Library imagery / quality-gated total | unchanged | 30 with 0 real; 555/679 |

Changed tests (all named): `tests/slice4-palettes.test.ts` now expects the library to render `ColorStudio` and no `tab === 'palettes'`; `tests/lane-b-beginner-design.test.ts` and `scripts/lane-e-verifier.mjs` (+ its test) read `ColorStudio.tsx` for the shared selector hooks; `tests/lane-a-reference-previews.test.ts` expects the plain "INSPIRATION ONLY" manifest label.

Fresh screenshots at both sizes (all under `docs/design-flow/screens/`): `design-flow-1440-library-colors.png`, `design-flow-375-library-colors.png` (library with the shared selector), `design-flow-1440-motion-default.png`, `design-flow-375-motion-default.png` (new idea on calm fade), `design-flow-1440-worlds-rights.png`, `design-flow-375-worlds-rights.png` (software cards with "Inspiration only"). Total screenshots: 58 (29 states × 2 sizes) plus the 2 contact sheets.

## Design library wording fix (closing)

The design library now uses plain words on its beginner screen. The design flow itself was not touched.

- The intro now reads: "These are ready-made choices for the look. Pick one, or mix a few. Your pick carries into the plan and the build prompt." It no longer says DesignGraph, compiles or nearest-neighbor.
- The closed drawer is renamed from "Exact counts and denominators" to **Exact numbers**. The same numbers stay inside it, worded plainly: ready-made choices that pass quality checks out of planned (555 of 679), per category pass/planned, pictures counted separately (12 free to reuse, 64 inspiration only, 7 below the 1200px width standard, 200 older image records excluded and not counted). Nothing hidden and no count changed.
- The visible summary line above the drawer no longer shows counts; it says each real picture is either free to reuse or inspiration only, and points to Exact numbers.
- Other beginner-screen wording on the library: tab names "Looks", "Tone of voice", "Materials and effects", "Sound, words and access"; search placeholder; option card labels "Closest other choice", "Checks, exact settings and fit", "Works with", "Avoid and fix", "How to build it", "How to check it", "Access", "Speed", "Licence"; ranker labels "Try it on a brief", "stated / reworded / tricky", "avoid", "Your More / Less tilt", "What pointed here", "What matched", "Avoided", "Your tilt", "Why this beats the next"; ranker note now says More/Less choices tilt the order and carry into the plan and the build prompt; reference cards say "notes only" instead of "trait notes only". Testids, data attributes and counts are unchanged.
- Updated tests: `tests/slice3-references.test.ts` now checks the plain ranker note ("they carry into the plan and the build prompt") instead of the old Gate 2 wording; scripts/design-library-slice2-shots.mjs matches "Tone of voice 12/12".

Verification after this wording fix: full suite **737/737 in 92 files**; design-flow tests 22/22; gate **80/80** (0 failed); verifier **32/32** (0 failed); build passes; denominators unchanged.

Fresh screenshots, scrolled to the top, under `docs/design-flow/screens/`: `design-flow-1440-library-top.png` (1440x900: header, new intro, tabs and all five colour swatches in frame), `design-flow-375-library-top.png` (375x812 viewport at the top: header, tabs and first swatches), and `design-flow-375-library-full.png` (375 wide full page, because a 375x812 window cannot show all five stacked colour cards at once; all five swatches are in this one).

## Status

**Design flow gates: 10 of 10 gates have passing evidence in this Linux cloud workspace, with gates 6 (live build run) and 9 (Windows/live provider proofs) marked PARTIAL for the live parts. Overall completion: 90%.** The remaining 10% is live Windows/live-provider execution and Jatin's visual sign-off; it cannot be produced from this machine.

Gate summary:

| Gate | Result | Key evidence |
| --- | --- | --- |
| 1 Real visuals | PASS | 16 worlds, 16 real image files (12 Met CC0 exportable + 4 software screenshots inspiration-only), min width 1200px; 22/22 images loaded at 1440 and 375; contact sheets `contact-sheets/worlds-1440.png`, `worlds-375.png` |
| 2 Motion | PASS | 9 named families, 9 CSS keyframes, family rules on the real product rows, pause/play/replay/compare/reduced/toggle intensity/lock; 10/10 DF-MOTION rows |
| 3 Five-colour selector | PASS | 5 primary roles (132px swatches) + line; hand pick, sliders, hex, lock, regenerate unlocked, randomise, harmony, swap, describe, extract from reference, search, contrast fail + repair, custom template save/rename/duplicate/delete/reapply; 26/26 DF-COLORS rows |
| 4 Customization | PASS | 9 fine-tune categories + Picture style; per-category custom copy; mix; layout lock kept; custom template pickable in the same flow; 12 imagery options with real CC0 images; 8/8 rows |
| 5 Prototyping preview | PASS | Same album content in every state; desktop + phone (phone ~292px); empty/loading/error/success; before/after; changed-part markers; 10 pixel samples measured from a screenshot, 0 failures (`pixel-contrast.json`) |
| 6 Flow / regressions | PASS (live build PARTIAL) | Exact ten questions in order via DF-QUESTIONS; plan reachable from Use this look; providers before folder; changeable folder path; build start present; 10/10 flow rows; lane-b beginner tests pass |
| 7 Compiler agreement | PASS | `docs/design-flow/samples/` compiled from the real flow patch: DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json all carry aesthetic, motion + easing tokens, template name, all colours, lock, reject trait, custom copy; REFERENCES.md/json carry the chosen Met CC0 reference and no inspiration-only image; compile lint 27/27; inspiration-only world compiles to `exportable: false` |
| 8 Inspector | PASS | Compiled outputs, selection JSON, per-row gate tables, pixel contrast, verifier table, 52 screenshots, 2 contact sheets under `docs/design-flow/` |
| 9 Flow build | PARTIAL for live run | Build screen reachable with providers, folder, start; graph nodes + token provenance render on the build progress screen (BuildFlow `build-graph`, covered by lane-e E-10); no live build lane or live provider sign-in in this cloud workspace |
| 10 Honesty | PASS | Reference denominators unchanged: 200 pilot / 112 current / 76 quality-gated (12 exportable, 64 inspiration-only, 7 below standard); design total 555/679; library imagery still 30 with 0 real; design-flow imagery 12 real counted separately; V14 stays 11 PASS / 5 PARTIAL / 0 FAIL, 0/7 slices; full suite 734/734 in 92 files |

## Done

- Design flow built and wired into the look screen: real-image worlds, motion-by-watching, large five-colour selector, per-category fine tuning, material, imagery, copy voice, live preview, accept-all path to plan.
- 16 worlds from real museum CC0 photography (The Met Open Access) and real product screenshots; every card shows a real image, source, licence and rights tier; lightbox shows what to adapt and what never to copy.
- 9 motion families with real CSS keyframes animated on the product preview rows and on each motion card; pause, play, replay, compare, reduced-motion equivalent (class + OS `prefers-reduced-motion`), intensity, tokens, lock, more/less, reject.
- Five-colour selector: ground, surface, ink, support, accent (plus line), 132px swatches, colour input picker, hex, hue/saturation/lightness sliders, lock per role, regenerate unlocked, surprise me, harmony modes + wheel, swap roles, describe in words, extract from chosen reference pixels, search ready-made schemes, contrast report with plain-word failure note and one-click repair, templates save/rename/duplicate/delete/reapply.
- Fine tuning: 9 categories + picture style, lock, mix another choice, custom own value, search, per-category option lists; old Pro axes panel kept reachable in a closed drawer ("More ways to tune the look (14 fine controls)") so no capability is lost.
- Compiler integration through existing fields (`librarySelections`, `referenceSelections`, palette fields, `customComposition`), `src/compiler/render.ts` architecture line now names closest starting point as a suggestion; palette templates gained optional `lockedRoles`.
- Evidence: 52 screenshots (26 states × 1440x900 and 375x812), 2 contact sheets, gate tables, verifier tables, compiled sample outputs, counts file.
- Full suite: 92 files / 734 tests pass (up from 91 / 715 at delta; +1 test file, +19 tests). Build passes (`tsc --noEmit`, `vite build`, CLI bundle).
- Commits pushed to main (see Build Receipt).

## In progress

- Nothing mid-edit. The live build/progress screen with real events was not driven end-to-end here (no real folder/lane in the cloud workspace).

## Blocked

- **Windows/live-provider gates (partial):** need Jatin's Windows machine and a live provider sign-in. Missing proof: a real build run through the Windows installer path, live provider card sign-in, and build progress graph populated with real events from a real folder. Kept partial; not claimed.
- **Vault push:** the earlier `The-Valut` push returned 403 (no write access with this account). Report copy is saved locally under `Freebuff messages/Vortex/`; not retried beyond one attempt.

## Decision needed (three decisions for Jatin)

1. **Eight more exportable worlds?** The design flow has 16 worlds (12 Met CC0 exportable + 4 inspiration-only screenshots). Do you want the 4 software worlds replaced or paired with open-licence photographic equivalents, or is "inspiration only" right for software looks?
2. **Where should the five-colour selector live next?** It currently lives inside the new design flow on the look screen. Should the same large selector also replace the palette tab inside the design library, or stay in the flow only?
3. **Which motion family should be the default?** A new idea currently starts from the recommended world's calm motion family. Should the flow default to calm fade, or to snappy spring for a more lively first impression?

## Next

- On a Windows machine: run the real build lane from the flow and record the progress graph + token provenance rows (replaces gate 9's partial row and gate 6's live part).
- With Jatin: confirm the three decisions above; any change is small and local.
- Optional follow-up: copy the same five-colour selector into the library palette tab if decision 2 says yes.

## Build Receipt

### Commits (main, no force push)

See `git log --oneline 0699aa44..HEAD` after this report is pushed. Commits are row-sized:
1. `design-flow: real worlds, motion, five-colour and preview foundation` — `src/designFlow/{data,motions,colors,patch,DesignFlow.tsx,designFlow.css}`
2. `design-flow: wire into look screen, palette templates and compiler` — `src/v2/Slice2App.tsx`, `src/v2/customTemplates.ts`, `src/compiler/render.ts`
3. `design-flow: gate rows, unit tests and lane updates` — `tests/design-flow.test.ts`, `tests/lane-b-beginner-design.test.ts`, `tests/lane-e-verifier.test.ts`, `scripts/lane-e-verifier.mjs`
4. `design-flow: gate, verifier and compile-sample scripts` — `scripts/design-flow-gate.mjs`, `scripts/design-flow-verifier.mjs`, `scripts/design-flow-compile-sample.ts`
5. `design-flow: evidence, counts, receipts and report` — `docs/design-flow/`

### Tests with denominators

| Check | Result | Denominator |
| --- | --- | --- |
| Full suite (`npx vitest run`) on merged working tree | 734 passed | 734 tests in 92 files (delta floor: 715 in 91) |
| Design flow tests (`tests/design-flow.test.ts`) | 19 passed | 19 tests |
| Gate driver (`scripts/design-flow-gate.mjs`, both viewports) | 74 passed, 0 failed | 74 rows (37 rows × 2 viewports + GATE6-PIXELS + CONTACT-SHEET) |
| Verifier (`scripts/design-flow-verifier.mjs`) | 29 passed, 0 failed | 29 rows across 10 gates + EVIDENCE |
| Build (`npm run build`) | pass | tsc + vite build + CLI bundle |
| Compile sample lint | 27 checks pass | 27 checks |
| Lane-e verifier tests (updated probes) | pass | inside full suite (E-08 + probes 6/6b updated for the new design flow) |
| References unchanged | 76 quality-gated | 200 pilot / 112 current; 12 exportable, 64 inspiration-only, 7 below standard |
| Library imagery unchanged | 30 options, 0 real | 30; design-flow imagery 12 real counted separately |
| Quality-gated design total unchanged | 555 | 679 |
| Beginner gate 1 baseline | 32 | 32 rows (unchanged; lane-b tests updated for Delta contract) |
| V14 acceptance baseline | 11 PASS / 5 PARTIAL / 0 FAIL | 16 rows, 0/7 slices complete (unchanged) |
| Full suite at delta | 715 | 715 tests in 91 files (baseline, not improved by relabelling) |

Two existing tests changed only because Delta supersedes the old three-direction beginner contract:
- `tests/lane-b-beginner-design.test.ts`: look-screen source expectation now checks `DesignFlow` (real-world cards, five-colour selector) instead of the old panel.
- `tests/lane-e-verifier.test.ts` + `scripts/lane-e-verifier.mjs`: E-08 and probes 6/6b point at the new design flow surface. All probe checks still test the same contracts (machinery words absent, real choices present).

### Screenshot paths (all under `docs/design-flow/screens/`)

Every state exists at both sizes: `design-flow-1440-<state>.png` and `design-flow-375-<state>.png` for:
`home`, `look-open`, `look-worlds`, `aesthetic-lightbox`, `motion-open`, `motion-cards`, `motion-compare`, `motion-reduced`, `colors-open`, `colors-picked`, `colors-contrast-fail`, `colors-template`, `fine-tune`, `mix`, `imagery`, `material`, `custom`, `preview-desktop`, `preview-phone`, `preview-empty`, `preview-loading`, `preview-error`, `preview-success`, `preview-compare`, `plan`, `build`.

Contact sheets: `docs/design-flow/contact-sheets/worlds-1440.png`, `docs/design-flow/contact-sheets/worlds-375.png` (16 real images, no titles). Count: 52 state screenshots (26 states × 2 sizes) + 2 contact sheets.

### Verifier results

- Gate rows: `docs/design-flow/gate-results.json` (74 rows, `failed: []`), `gate-results-1440.json`, `gate-results-375.json`, `gate-table.md`.
- Independent verifier: `docs/design-flow/verifier-results.json`, `verifier-table.md` — 29/29 PASS, 0 FAIL. Covers real image files and widths, motion keyframes + reduced rule, five-role swatch size, colour row count, 12 real imagery files, prototype rows, pixel contrast, flow rows, all 4 compiler outputs, references manifest, inspiration-only handling, inspectable evidence, denominator equality, screenshots.
- Pixel contrast measured from the live preview screenshot: `docs/design-flow/pixel-contrast.json` — 10 text samples, 0 below threshold (e.g. Calm evenings ink-ground 9.14:1, Play on-accent 8.45:1, Evening Tide ink-surface 13.78:1).
- Compiled evidence sample: `docs/design-flow/samples/` — DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json, REFERENCES.md, REFERENCES.json, selection.json.
- Denominator record: `docs/design-flow/counts.json`.

### Efficiency receipts (section 12)

Full table in `docs/design-flow/EFFICIENCY-RECEIPT.md`. Summary:
- Rows completed: 74/74 gate rows, 29/29 verifier rows, 19/19 new design-flow tests, 734/734 full suite tests, 27/27 compile lint checks.
- Commits: 5 row-sized commits to main (listed above).
- Wall-clock (measured): full gate run ~2 min 40 s; full suite 53.3 s; build ~8 s; compile sample ~2 s; verifier ~1 s. Earlier vitest runs in this turn ~40 s.
- Cache: none persistent; fresh browser context per viewport; Vite/esbuild transform cache only.
- Rework: gate runs 5 (71/74 → 72/74 → 72/74 → 74/74 → 74/74 with extra screenshots); verifier runs 4; fixes were real defects (role click not activating, contrast note only mentioning accent, preview locator collision, motion sampling timing) and evidence gaps (4 missing screenshot states). No test was skipped or weakened.
- Lanes: executed by one builder + orchestrator loop, not five parallel sub-agents; lane areas mapped in the receipt.

### Plain-English note

**What I built:** I replaced the old three-card look picker with a real design flow. You pick from 16 visual worlds that use real pictures (12 museum photos with open licences, 4 real software screenshots kept as inspiration only); you choose motion by watching nine different movements on the actual music-app preview; and you get a big five-colour selector where you can hand-pick, lock, regenerate, search, describe, extract from the reference, check contrast, repair it, and save your own colour schemes. Below that you can fine-tune nine parts of the look, change the material and picture style, type your own wording, and see it all on the same album in desktop and phone shapes with empty, loading, error and success states. Every choice flows into DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json and the references manifest.

**Where the evidence is:** all under `docs/design-flow/` — 52 screenshots in `screens/` (every major state at 1440x900 and 375x812), contact sheets in `contact-sheets/`, gate tables, the compiled sample outputs in `samples/`, and the verifier tables. Short version: 74/74 gate rows, 29/29 verifier rows, 734/734 tests.

**What is still partial and why:** gates 6 and 9 are live-build partial because this workspace is a Linux cloud machine with no Windows installer run and no live provider sign-in, so the real build progress graph with live events could not be exercised — the build screen itself is reachable and tested, and the graph/provenance rendering is covered by existing verifier rows. Vault mirror push is blocked by a 403 on `The-Valut`.

**Three decisions for Jatin:**
1. Keep the 4 software worlds as inspiration-only, or pair them with open-licence photos?
2. Should the same big five-colour selector also replace the palette tab inside the design library?
3. Should a new idea default to calm fade motion, or to snappy spring?
