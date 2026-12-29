# Vortex design flow: Software-main amendment report

Date: 2026-12-29 (Pacific) · Repo: `jgundara07-afk/vortex-app` · Amendment: `DELTA-SOFTWARE-MAIN-AMENDMENT.md` (vault `44e27b7`, 12:03 PM Pacific)
Scope: one more turn in the second design-flow packet. No third packet, no V15, no Galaxy changes.

## Screenshot-first

All shots are 1440x900 and 375x812 from a real Chromium browser against the running app. Manifest: `docs/design-flow/screens-manifest.json` (90 entries; route, viewport, fixture, selected state, commit, timestamp, sha256, requirement row).

| Requirement | 1440x900 | 375x812 |
| --- | --- | --- |
| 1. Galaxy-like prompt opens with software main first, supplements next | ![opening 1440](screens/design-flow-1440-look-open.png) | ![opening 375](screens/design-flow-375-look-open.png) |
| 1. Card labels and rights tiers | ![rights 1440](screens/design-flow-1440-worlds-rights.png) | ![rights 375](screens/design-flow-375-worlds-rights.png) |
| 2. Browse and search over the full recovered software set | ![browse 1440](screens/design-flow-1440-software-browse.png) | ![browse 375](screens/design-flow-375-software-browse.png) |
| 3. Software main + painting supplement + custom palette (not the painting palette) | ![painting custom 1440](screens/design-flow-1440-software-painting-custom.png) | ![painting custom 375](screens/design-flow-375-software-painting-custom.png) |
| 4. From-scratch path, no preset element required | ![scratch 1440](screens/design-flow-1440-path-scratch.png) | ![scratch 375](screens/design-flow-375-path-scratch.png) |
| 5. Category substance states | ![typography](screens/design-flow-1440-category-typography.png) ![layout](screens/design-flow-1440-category-layout.png) ![components](screens/design-flow-1440-category-components.png) ![effects](screens/design-flow-1440-category-effects.png) ![material](screens/design-flow-1440-category-material.png) | ![typography](screens/design-flow-375-category-typography.png) ![layout](screens/design-flow-375-category-layout.png) ![components](screens/design-flow-375-category-components.png) ![effects](screens/design-flow-375-category-effects.png) ![material](screens/design-flow-375-category-material.png) |
| 6. Phone five colours + preview, no control covered | ![five colours 1440](screens/design-flow-1440-colors-five.png) | ![five colours 375](screens/design-flow-375-colors-five.png) |
| 7. Plan, provider, folder and build reachable | ![plan 1440](screens/design-flow-1440-plan.png) ![build 1440](screens/design-flow-1440-build.png) | ![plan 375](screens/design-flow-375-plan.png) ![build 375](screens/design-flow-375-build.png) |
| Library Palettes tab after cleanup | ![library palette 1440](screens/design-flow-1440-library-palette.png) | ![library palette 375](screens/design-flow-375-library-palette.png) |

Before/after: second-packet opening had four "software worlds" plus twelve supplements with art first (`docs/design-flow/screens/design-flow-1440-p2-opening.png`); the new opening leads with six real software screens ranked for Galaxy, then optional supplements. New category shots (`category-*`) were not present in the second packet manifest.

## Done

- **Software main lane.** `src/designFlow/software.ts` defines all 71 recovered legacy screenshots as `SOFTWARE_REFERENCES`: 64 wide (1280x800, at or above the 1200px standard) and 7 narrow (860x1864: Cash App, Flighty, Wise, Uber, Airbnb, Strava, Headspace) reported separately. Galaxy opening shows six wide software cards in the first view at 1440, images (120px) taller than their text block (114px), before any supplement, with one Main action, one More, and `Show all 71 software references`.
- **Card honesty.** Each card shows screenshot, `Company web page` name matching source and image slug, screen type, `Inspiration only`, trait role, and one why line tied to the prompt (e.g. `"music": layout and player placement.`). Partial matches say `Closest match` and name a useful trait. Narrow cards carry `Narrow screenshot · Below the 1200px standard` until expanded.
- **Browse and search.** Existing picking interface and Browse more keep their shape; added eight software filters/search (product shape, screen type, trait, company, mood, density, motion feeling, width) plus existing aesthetic filters. Gate search `music`, shape `booking`, company `Apple Music`, selected SoundCloud main, Audius accent, rejected BandLab, then showed the remaining set (70 after one reject: 63 wide + 7 narrow labelled).
- **Rights and export.** All 71 legacy records are inspiration only, `exportable: false`; none enters the exportable reference pack in any sample. Met CC0 and 8 authored textures stay inside their rights tiers.
- **Trait and colour separation.** Choosing a supplement or software main keeps locked/custom palette, typography, material and motion (gate + verifier). Compiler provenance labels `software-main:<slug>:<role>`, `artistic-supplement:<card>:<role>`, and user-specific choices separately; near-black palette anchors are scrubbed from reference colour fields.
- **From-scratch path.** `startScratchState` clears software main, supplement, preset world and selected cards; recipe shows `Path: From scratch (no preset)` and `None chosen`; no preset element is required. Recommended path restored with locks, rejects and custom colours intact.
- **Category substance and placeholders.** Texture tiles, type specimens, layout/component examples, motion demos and 12 licensed imagery options stay. Three text-only sourcing gaps (music library app screen, onboarding flow, native mobile at standard width) sit behind a plain `References to add later (3)` drawer in the library axes tab, each naming missing type, trait, product shape, rights rule and Mobbin supply place; all `countsAsReal: false` and never counted.
- **Sample compiler.** Four flows updated (`main`, `inspiration-only`, `painting-custom`, `from-scratch`) with software provenance; lint 27/27 on all four; calm fade remains default motion.

## Verified reference inventory (exact, unchanged denominators)

| Measure | Count | Note |
| --- | --- | --- |
| References quality-gated | 76 of 200 pilot | unchanged; includes 12 Met CC0 exportable + 64 legacy inspiration only |
| Exportable references | 12 | Met Open Access CC0 1.0 only |
| Inspiration-only references | 64 | 4 aesthetic worlds + 60 other legacy; includes recovered software set |
| Below width standard | 7 | legacy narrow app shots (860x1864), reported separately; never counted as meeting 1200px |
| Recovered legacy software screenshots | 71 | 64 wide (1280x800) + 7 narrow; shown in main lane/browse; not added to denominators |
| Library imagery real images | 0 of 30 | unchanged; 30 procedural recipe options |
| Quality-gated design options | 555 of 679 | unchanged (integrated 479/604) |
| Aesthetic worlds | 16 | 12 exportable + 4 inspiration only |
| Authored textures | 8 | real texture tiles |
| Exportable Met artworks | 12 | CC0 |
| Sourcing placeholder slots | 3 | `countsAsReal:false`, excluded from all counts |

Surfacing the 71 software references into the main lane changes surfacing and selectability only. It does not increase the 76/200, 12 exportable, 64 inspiration-only, 555/679 or library imagery figures.

## Verification (built and proven here)

- `npx tsc --noEmit`: clean.
- `npm run build`: pass (Vite client + CLI bundle).
- `npx vitest run`: 737/737 tests pass (full suite rerun after code fixes; design-flow.test.ts 22/22).
- Browser gate: **104/104 rows pass** on 1440x900 and 375x812 (`docs/design-flow/gate-results.json`, `gate-table.md`); includes new `DF-SOFTWARE-MAIN`, `DF-SOFTWARE-BROWSE`, updated `DF-FIRST-VIEW`, `DF-WORLDS-RIGHTS`, `DF-LANE-LABELS`, `DF-TRAIT-SEPARATION`, `DF-PATH-SCRATCH`, category shots.
- Independent verifier: **52/52 rows pass** (`docs/design-flow/verifier-results.json`, `verifier-table.md`); every row tagged `gate reuse` or `independent ...`; nine new SOFTWARE rows cover 71/64/7 inventory and files, rights/exportable false, Galaxy top ranking, label match, browse facets, placeholders, compiler provenance, and **8/8 amendment mutation probes caught**: abstract-led opening without software, buried software, label mismatch, supplement overwriting locked palette, painting colour leak, from-scratch forced preset, unlabelled nearest snapping, legacy image exported as asset.
- Manifest: 90 shots, all nine fields present, all sha256 matched.
- Compiler samples: lint 27/27 × 4; near-black scrubbed; painting-custom keeps custom palette (not painting palette); from-scratch compiles selected axes with software inspiration only.

### Synthetic beginner walks

- Recommended path actions (open Galaxy prompt, accept/replace software main, add/skip supplements, switch and lock a colour, change motion, reach plan/provider/folder/build) are exercised end-to-end by the browser gate on both viewports. No separate human timing session was run.
- From-scratch walk: the gate covers scratch activation, zero preset selection, retained colours/locks, return to Recommended, custom palette template save/rename/duplicate/delete/reuse, and plan/build reachability. **Not separately scripted as a single timed from-scratch walk that picks every axis independently, saves and reuses a custom template, and reaches plan/build.** Treat that narrow walk as unproven here.

## Built here, proven here, unproven on Jatin's Windows machine

- **Built here:** software model/ranking/why/filters, opening composition, card labels and rights, browse reachability, trait/colour separation, placeholder slots, compiler provenance, tests, gate, verifier, manifest, samples.
- **Proven here (cloud Linux, Chromium):** real-browser screenshots at 1440x900 and 375x812; gate 104/104; verifier 52/52; tsc/build clean; full Vitest suite green; compiled sample lint.
- **Unproven on Jatin's Windows machine:** native Windows browser, live provider sign-in, live folder write/build run, Windows fonts/DPR at 100–150%, and a human timed run of the two synthetic beginner walks. No acceptance or conditional pass is claimed.

## Efficiency receipts

| Measure | Value |
| --- | --- |
| Gate rows attempted / passed / partial | 104 / 104 / 0 |
| Verifier rows attempted / passed | 52 / 52 |
| Amendment gate runs | 4 (first two failed on gate locators for software selection, third on missing recipe testid, fourth clean; plus earlier quick 6-row opening probe) |
| Rework | Updated gate for software lane; shortened why/trait copy to remove truncation; scrubbed near-black from reference colours; fixed test expectation by restoring `Design references` / `Inspiration references` eyebrows; regenerated manifest twice |
| Wall clock | One working session; gate ~3.5–4 min per full run, full Vitest ~2 min, build ~9 s, verifier <2 s |
| Idle / wait cause | Synchronous browser gate waits; no background queue idle |
| Cache hit where measured | Not measured (Vite dev server HMR; no cache metric recorded) |
| Verifier lag | Verifier row corrected twice after gate (sourceName→company, slug field, probe seed); final 52/52 |
| Vault push | 403 seen in prior turn; copied locally only, one push attempt only |

## Blockers and decisions needed

- **Vault push:** remote rejected with 403 (write access not granted) in the prior turn; this turn's vault copy is committed locally only and named below. Jatin/Prime need to grant write or pull the local commit.
- **Decision — supplementary filters:** opening Browse more now shows software filters and the older aesthetic/supplement filters together. They work, but it is visually dense; decide whether to collapse the old filters behind a `Supplement filters` drawer.
- **Decision — software trait scope:** software references contribute layout, navigation, density and component traits only; colours/motion come from user choices or supplement/imagery tokens. Confirm this is the intended boundary.
- **Taste call:** `Start with a software reference` section is displayed at open even on 375 where only the first card is partially visible above the fold; 1440 shows all six as required.

## Violett Direction Playbook · Vortex Protocol Orchestrator Charter v2

- **Status:** Software-main amendment implemented and locally verified; held for Prime review in Muse. Completion: **85%** (implementation, browser gate, verifier, samples, manifest and report done; separately timed from-scratch walk and Windows/live-provider proof not done).
- **Done:** software main lane (71 refs, 64 wide + 7 narrow), Galaxy ranking and why lines, card labels/rights, browse/search reachability, trait/colour separation, from-scratch no-preset path, category shots, 3 labelled sourcing slots, compiler provenance and `exportable:false`, gate 104/104, verifier 52/52 with 8 mutation probes, tests 737/737, build clean, 90-shot manifest, report.
- **In progress:** none in code; waiting on Prime review.
- **Blocked:** vault remote push 403 (local copy only); live Windows provider/folder/build proof; vault write access.
- **Next:** Prime review in Muse; then either accept or list amendments; replace placeholder reference types with Mobbin/owned captures; decide old supplement-filter placement.
- **Build Receipt:** branch `freebuff/f80f0d219326ef0c5b684ffa` → pushed to `main`; code head commit `039b1e6` (this report is in the following docs commit); tests 737/737; gate 104/104; verifier 52/52; gate manifest 90 shots, `docs/design-flow/screens-manifest.json`; samples lint 27/27 ×4; default motion calm fade.

## What changed and what is needed from Jatin

Changed: design flow now opens with real recovered software screens as the main suggestions ranked from the prompt, with why lines and plain rights labels; supplements follow as optional; colours stay separate from style; browse/search reaches all 71 (narrow labelled separately); placeholders are labelled and never counted; compiler separates provenance; evidence, manifest and report regenerated.

Needed from Jatin: (1) vault write access or pull the local vault copy; (2) review the two open decisions (supplement filter placement, software trait boundary); (3) a real Windows pass with provider sign-in, folder build, and the two timed beginner walks. Stop here for Prime review in Muse.
