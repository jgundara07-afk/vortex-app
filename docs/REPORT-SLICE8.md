# Vortex — Slice 8 Final Acceptance Report

Date: 28 December 2026. Branch: `main`, local only (not pushed). Slice 8 sits on top of `ea60184`.

## Status

**Done: about 95% of slice 8, about 90% of the whole V14 push.** Everything that can be proven on this Linux machine is proven and recorded below. The remaining 5–10% needs a Windows PC with a display and write access to the GitHub repo.

## What got done tonight

| Slice | What landed | Commit |
| --- | --- | --- |
| 0 | Baseline freeze and repo truth audit | `f7c567a` |
| 4 | Prompt and build core: shared `buildPromptText`, build lanes, prompt file path, folder guard | `2b5aca1` |
| 5 | Installer/doctor polish | skipped |
| 6 | Home, settings and annotate screens; plain labels; New idea entry | `8624417` |
| 7 | Intent beats saved taste; readback "Looks right" re-derives picks; plan wording helper; four fixes | `ea60184` |
| 8 | Plan score now reacts to the plan; blank answers print the readback defaults; 10-brief eval; README rewritten; this report; 8 screenshots | see commit below |

## Build receipt

Run on `main` after all slice 8 edits:

| Check | Command | Result |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | pass, 0 errors |
| Lint | `npm run lint` (`eslint . --max-warnings=0`) | pass, 0 warnings |
| Tests | `npm test` (Vitest) | **29 files, 267 tests, all passed** (5.81 s) |
| Build | `npm run build` (`tsc --noEmit && vite build --base=./`) | pass, built in 2.23 s |
| Build core syntax | `node --check desktop/electron/build-core.mjs` | pass |

Before slice 8 the baseline at `ea60184` was 28 files / 257 tests. Slice 8 added `tests/slice8.test.ts` (10 tests in that file, 3 of them added after the eval).

## Eval: 10 real briefs

Environment: Chromium via Playwright, **1440×900**, empty `localStorage` for each brief, Vite dev server at `http://127.0.0.1:3000/`. Pro was on for every brief because the eval also turns on Pro to see taste cards and extra styles; the beginner brief (B01) never touched any control.

**Console errors across all 10 briefs and both timing runs: 0.**

Prompt word counts are for the prompt text recomposed in Node by calling the shipped `buildPromptText` from `desktop/electron/build-core.mjs` with the values captured from the live run (answers, readback, `DESIGN.md`, clarity suggestions, plan, rubric, taste cards). The browser cannot open a folder, so no `.vortex/VORTEX-PROMPT.md` was written to disk in this eval.

| # | Brief (one line) | Style | Colour | Type | Feel | Score | Words | Findings after fixes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B01 | Fresh beginner: a barber booking app for a small local shop (defaults only) | Booksy | Galaxy Night | Archivo | Paper ledger | 47/50 Excellent | 1067 | None. Defaults printed as "you first", "do the main job well", "something calm and clear". |
| B02 | Builder delta on existing folder: Galaxy Music Library — add lossless file support with metadata source and fake-lossless flags | Splice | Galaxy Night | Space Grotesk | Solid panels | 47/50 Excellent | 1326 | None. Plan opens "Add this change to the existing app"; delta wording held. |
| B03 | Explicit light/paper: a bright paper-and-ink booking app for a small hair salon | Fresha | Paper and Ink | Archivo | Paper ledger | 47/50 Excellent | 1126 | None. Teal-stamp ask correctly got Paper and Ink. |
| B04 | Dark: a midnight cinema listings app for a small art-house cinema | It's Nice That | Galaxy Night | Fraunces | Solid panels | 47/50 Excellent | 1071 | Palette, type and dark ask correct. Style card is a portfolio site (see open findings). |
| B05 | Blue: a flight delay tracker for small regional airports | Flighty | Signal Blue | Instrument Sans | Solid panels | 47/50 Excellent | 1080 | None. |
| B06 | Green: a plant care reminder app for a garden centre | GitHub | Moss Studio | Instrument Sans | Solid panels | 47/50 Excellent | 1103 | Palette and type correct. Style card is GitHub (see open findings). |
| B07 | Non-software: a plan for a Saturday street food night at our community hall | Discord | Galaxy Night | Instrument Sans | Solid panels | 47/50 Excellent | 1082 | Treated as an app build ("Build the first working screen for a plan…"); Discord card (see open findings / decisions). |
| B08 | Very short answers: "a todo app", **Not sure** on every text question | GitHub | Galaxy Night | Instrument Sans | Solid panels | 47/50 Excellent | 910 | Fixed: blank answers printed "Not sure" in the prompt and "Not set yet" in the plan row and DESIGN.md. Now all print the readback defaults. |
| B09 | Very long specific answers: rota and timesheet app for a 12-person cafe | GitHub | Galaxy Night | Archivo | Paper ledger | 47/50 Excellent | 1501 | No truncation; all long answers kept. Style card GitHub (see open findings). |
| B10 | Conflicts with saved taste: a bright white daylight recipe box for a small bakery (warm cream paper, amber accent, no dark, no purple) | GitHub | Warm Ledger | Fraunces | Paper ledger | 47/50 Excellent | 1101 | Fixed: the word "daylight" picked Paper and Ink (teal) over the explicit cream/amber ask. Now Warm Ledger. |

Scans run on each prompt, readback and plan: `Not sure`, `Not set yet`, `Not supplied`, `sample content`, `placeholder`, `undefined`, `NaN`, `[object`, `..`, double spaces, `TBD`, `coming soon`, `lorem`, and capitalised words after "It should / feel like / Done means". After the fixes: **0 hits in all 10 briefs.**

### Beginner path time to Build

Same pacing as slice 7: 80 ms per typed character, 1.5 s per question, 2 s on Readback, Look and Plan.

- Human-paced beginner run (B01, defaults only, idea → Build screen): **25,132 ms (about 25 seconds)**.
- Fast machine-paced run (no think time): **2,244 ms**.
- Both runs: 0 console errors. The build screen in the browser shows "No folder set" (Electron only).

## Bugs found and fixed in slice 8

| Bug | Where it showed | Fix | File | Test |
| --- | --- | --- | --- | --- |
| Plan score was static (always 47/50 no matter the plan) | Plan screen | `scoreRubric` now computes each of the 10 areas from the picks: taste cards on/off, material (`star-depth`), palette contrast, composition. Evidence text is plan-grounded ("Left column spacing is in the plan. The final rhythm is set at build."), no finished-code claims. Measured: default plan 47/50; no impeccable 45; no unslop 44; no star-depth 46; no taste cards 41 (fails); adding shadcn-ui or spectral-js 48; star-depth material 48. | `src/v2/designEngine.ts` | `tests/slice8.test.ts` |
| Blank answers printed "Not sure" in the prompt | Beginner prompt, B08 | `sectionAnswers` prints the same default the readback shows for each blank answer. | `desktop/electron/build-core.mjs` | `tests/slice8.test.ts` |
| Blank answers printed "Not set yet" in the plan row and DESIGN.md (while the prompt said "do the main job well") | Plan screen, B08 | One shared `ANSWER_DEFAULTS` used by DESIGN.md; the plan row uses the readback value. | `src/v2/designEngine.ts`, `src/v2/Slice2App.tsx` | `tests/slice8.test.ts` |
| Readback sentence read "It should Import lossless files…", "feel like Dark calm galaxy…", "Done means A lossless file…" | Prompt readback for B02, B03, B05, B06, B09, B10 | `readbackSentence` uses labels: "Must do: … Look and feel: … Done when: …". | `src/v2/Slice2App.tsx` | `tests/slice8.test.ts` |
| Explicit cream/amber ask got Paper and Ink (teal) because the idea said "daylight" | Look screen, B10 | Palette priority: teal / paper-and-ink / stamp first, then warm / cream / amber / orange, then paper. "Daylight" alone still gets Paper and Ink. | `src/v2/designEngine.ts` | `tests/slice8.test.ts` |

## Findings left open

1. **Style recommendation fit for non-obvious ideas.** B04 cinema → "It's Nice That" (a portfolio site card), B06 plant care → GitHub, B07 event plan → Discord, B09 rota → GitHub, B10 recipe box → GitHub. Cause: the category guesser falls back to the tool category, and the library has no cinema, plant, events or rota cards. The palette, type and plan were still right.
2. **Non-software ideas are built as apps.** B07 ("a plan for a Saturday street food night") produced "Build the first working screen for a plan…" and a web-app plan. Vortex has no non-software mode.
3. **All 10 briefs scored 47/50.** The score now reacts to picks (taste cards, material, cards, contrast, composition), but the eval used the default picks, so the total did not move. The evidence text did change per brief.
4. **Browser cannot open a folder.** The build screen in the dev server says "No folder set. Open Vortex from your project folder." Only the Electron window can write `.vortex/VORTEX-PROMPT.md`.
5. **Electron paths are unproven in slice 8** (no display on this machine): desktop window, folder picker, real `.vortex/DESIGN.md` and `.vortex/VORTEX-PROMPT.md` on disk, lane runs, snapshots, Undo, `vortex doctor` rows, `vortex install --all`.
6. **Unchanged from earlier slices:** voice dictation is untestable headless; Tauri build unproven; live OpenCode / Claude Code / Codex / Freebuff runs unproven; slice 5 (installer) skipped.

## Decisions for Jatin

1. **What should Vortex do with a non-software idea?** Either say plainly "Vortex builds software" on the idea screen, or add a non-app path. Today it builds an app plan for an event plan.
2. **Style library coverage.** Add cards for cinema, plants, events and scheduling, or accept that the tool category is the fallback. This is curation, not a code bug.
3. **Should the beginner default palette be Galaxy Night?** A barber shop default came out dark purple. It is consistent and readable, but it is a taste call.
4. **Score range.** Default plans all land on 47/50. If the score should separate briefs without touching taste cards, the rubric weights need a product decision.
5. **Score says "Design check" and the pass mark is 42.** Confirm the wording and thresholds you want to show to beginners.

## Closing

Vortex today is a plain nine-question interview that turns an idea into a readable plan, a concrete look (real palette hexes, real fonts, a material) and a build prompt, with a design check score that now actually reads the plan it is scoring. Ten very different briefs ran clean in a real browser with no console errors, no "Not sure" and no placeholder text in the prompt, and the beginner can finish in about 25 seconds at a human pace. What is still unproven is everything that touches a Windows desktop: the install, the Electron window, writing the prompt file into a real folder and running a coding lane. Those need one run on Jatin's PC.
