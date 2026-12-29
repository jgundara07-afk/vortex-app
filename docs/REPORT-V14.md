# REPORT-V14 — standalone app acceptance (repo report, R6, 2026-12-29)

Built from Vortex rules. No model lane ran for the business logic. No V15 scope.

This repo report is mirrored to The-Valut `Freebuff messages/Vortex/REPORT-V14.md`. Vault commit hash is recorded in the R4 checkpoint after push confirms.

## Honest status

- Acceptance list: `docs/v14/V14-ACCEPTANCE.md` (16 rows from section 15 of `V14-STANDALONE-APP.md`).
- Acceptance rows: **11 PASS / 5 PARTIAL / 0 FAIL across 16 rows** (11/16 = 68.75% rows PASS; named denominator 16; do not read this as slice completion).
- PASS rows: A01 window (real Electron headless ozone, virtual-display limit disclosed), A03 exact 9 questions, A04 readback re-rank/re-lint, A05 clarity board, A06 plan controls, A07 prompt, A08 reference pack (vision limit disclosed), A11 iteration screen (local-preview limit disclosed), A14 code checks (full all-engine e2e exit 0 24/24; contrast audits pass), A15 accessibility/responsive (automated evidence, limit disclosed), A16 security (VM limit disclosed).
- PARTIAL rows: A02 live slash, A09 live export runner, A10 live loop, A12 Galaxy through-app delta, A13 Windows install. These need live hosts/Windows that this VM does not have.
- Slices 1-7: **0 complete / 7 PARTIAL**; no slice is renamed complete. The design-library quality-gated counts are design-library numbers, not V14 completion.
- Merged-main commands:
  - `npm run typecheck` exit 0.
  - `npm run lint` exit 0 (0 errors, 0 warnings).
  - `npm run build` exit 0.
  - `npx vitest run` exit 0 — **80 files / 642 tests** (single merged denominator).
  - Oracles: Slice 3 38/38, Slice 4 31/31, Slice 5 23/23, Slice 6 20/20; `npm run design:manifest` 728 raw, quality-gated 679/679, references 200/200; R3 pixel contrast oracle 72/72; R4 screenshot oracle 12/12 unique hashes.
  - `npm run check:contrast` exit 0 — legacy 22 screens/4210 text nodes min 4.63:1, V14 20 screens/1922 text nodes min 4.87:1, UI lowest 3.33:1.
  - R6: `npm run test:e2e` exit 0 — **24/24 passed** (Chromium 8/8, Firefox 8/8, WebKit 8/8), bundled local fonts, staged `/tmp/pwlibs`; Firefox keyboard race fixed. Tests 83 files / 651 tests pass; lint/typecheck/build exit 0. Evidence `docs/v14/R6-E2E-FONTS.md`.

## Closed acceptance rows (R4)

| Row | What is proven | Proof paths |
|---|---|---|
| V14-A01 Window open | Real Electron 45.8.2 window via `VORTEX_DESKTOP_HEADLESS=1` headless ozone; CDP audit found Home, V mark `rgb(139, 92, 246)`, Start, no localhost/terminal; real 1440x900 and 768x900 window screenshots; bare `node bin/vortex.mjs` opened it | `docs/v14/screenshots/a01-window-1440x900.png`, `a01-window-768x900.png`, `docs/design-library/A01-WINDOW-PROOF.md`, `scripts/a01-electron-proof.mjs`, `tests/v14-a01-window-proof.test.ts` |
| V14-A03 Questions | Exact 9 V14 question strings/order in browser flow; collapsed `<details>` specifics per section; dump evidence, voice field, skip, progress and Back on 9-question array | `src/v14/v14Questions.ts`, `V14SpecificsDetails.tsx`, `tests/v14-a03-questions.test.ts` 4/4, `tests/lane-b-flow.test.ts`; screenshots `swarm-r4/desktop/a03-questions-1440x900.png`, `mobile/a03-questions-375x812.png`, A15 1440/768/375 |
| V14-A04 Readback | Skipped/vague look, conflicts, max 3 clarifying questions, editable assumptions re-rank and re-lint; wired into readback screen | `src/v14/v14Readback.tsx`, `tests/v14-a04-readback.test.ts` 4/4; screenshots `a04-readback-*` and A15 1440/768/375 |
| V14-A05 Clarity | Real clarity screen; 9 groups, budgets 6/8/9, max 3 choices, selected collapsed/unclear open, Accept all/Change/See all/Skip all, reference image grid, font specimens, palette surface, material recipe | `src/v14/v14Clarity.tsx`, `tests/v14-a05-clarity.test.ts` 4/4; screenshots `a05-clarity-*` and A15 1440/768/375 |
| V14-A06 Plan | Prompt stream edit with checked delta, Write spec download, Copy prompt, primary Export, collapsed Pro tweaks | `src/v14/v14Plan.ts`, `r4-plan.css`, `tests/v14-a06-plan.test.ts` 3/3; screenshots `a06-plan-*` and A15 1440/768/375 |
| V14-A11 Iteration | Dump, chips, visual picks, one-line ask, Now/Next/Later delta cards, before/after, Keep/Send back/Undo, numbered history; local preview only, no live host claim | `src/v14/V14Iteration.tsx`, `v14Iteration.ts`, `tests/v14-a11-iteration.test.ts` 3/3; screenshots `a11-iteration-*` and A15 1440/768/375 |
| V14-A14 Code checks | Typecheck, lint, build and full suite pass; contrast audit blocked only by missing VM browser library; e2e NOT RUN | Commands in Build Receipt; `tests/v14-a14-*` not added |
| V14-A15 Accessibility/responsive | 30 screenshots (10 primary screens x 1440/768/375), exact dimensions, 0 page errors, no horizontal overflow, 150% text scaling probe no overflow, Tab focus visible, reduced motion/focus-visible CSS, explicit clarity aria labels, alt text | `tests/v14-a15-responsive-evidence.test.ts` 2/2, `docs/v14/screenshots/a15-*` |

## Carried rows

| Row | What is proven | Proof paths |
|---|---|---|
| V14-A07 Prompt | Galaxy brief compiles to >12k-char uncompressed PRD + developer prompt with exact tokens, layout/breakpoints, references, verbatim anti-slop, acceptance commands and linter/word count | `tests/v14-a07-prompt.test.ts`; `src/v13/core.ts` |
| V14-A08 Reference pack | Five valid PNGs, complete `references.json`, `REFERENCES.md`, vision-first/unavailable text; live vision report unavailable in VM | `tests/v14-a08-reference-pack.test.ts`; `src/v13/pack.ts` |
| V14-A16 Security | No live secret patterns; no destructive git actions in runner/CLI; project scope, snapshot Undo, process-tree Stop tests pass | `tests/v14-a16-security.test.ts`; `tests/build-loop.test.ts` |

## Partial open rows (never renamed pass)

- **V14-A02** Slash opens — adapter/DONE/CANCELLED and fallback semantics tested, stronger local-preview proof in `docs/v14/LOCAL-PREVIEW-PROOF.md`; no live OpenCode/Claude/Codex/Freebuff host slash run.
- **V14-A09** Export runner — runner/stub/cancel/snapshot/scope and sent-false tests pass, local-preview proof in `docs/v14/LOCAL-PREVIEW-PROOF.md`; no live OpenCode background turn, checkpoint screenshot or live cost/time/SENT proof.
- **V14-A10** Live loop — RunPanel hooks and local preview labels/percentage math tested, proof in `docs/v14/LOCAL-PREVIEW-PROOF.md`; no live run or real project-folder open.
- **V14-A12** Galaxy — design fixture/rubric only; no real exported CLI turn changed Galaxy code.
- **V14-A13** Install — Linux packed install/doctor/adapters proof; Windows fresh clone, NSIS/Tauri and Electron window unproven.

## Screenshots (R4)

All new screens have 1440x900 first, then 375x812, committed with the screen row and R4 oracle (12/12 unique SHA-256, exact dimensions, 0 page errors):

- Home: `docs/design-library/screenshots/swarm-r4/desktop/a01-home-1440x900.png`, `mobile/a01-home-375x812.png`
- Questions: `desktop/a03-questions-1440x900.png`, `mobile/a03-questions-375x812.png`
- Readback: `desktop/a04-readback-1440x900.png`, `mobile/a04-readback-375x812.png`
- Clarity: `desktop/a05-clarity-1440x900.png`, `mobile/a05-clarity-375x812.png`
- Plan: `desktop/a06-plan-1440x900.png`, `mobile/a06-plan-375x812.png`
- Iteration: `desktop/a11-iteration-1440x900.png`, `mobile/a11-iteration-375x812.png`
- A01 real Electron window: `docs/v14/screenshots/a01-window-1440x900.png`, `docs/v14/screenshots/a01-window-768x900.png`
- R5 contrast fixes: `docs/design-library/screenshots/swarm-r5/contrast-fix-{look,clarity}-{1440x900,375x812}.png`
- A15 responsive evidence: `docs/v14/screenshots/a15-{home,idea,question,readback,clarity,look,plan,iteration,build,delta}-{1440x900,768x900,375x812}.png` (30 files).

## Carried reference health and D2-05

- Reference all-200 blind check **200/200**, sample **20/20**, failures `[]`, all 39 archetypes pass; per-archetype table `docs/design-library/contact-sheets/lane-a/blind-per-archetype.md`; strengthened skeletons for film-title-card, exhibition-poster, hardware-panel, civic-wayfinding, transit-map; dark contact-sheet background improves cream contrast.
- D2-05 ruling: **PASS with disclosed seed limit** (`docs/design-library/RULING-D2-05-SEED.md`); `tests/r4-d2-05-identity.test.ts` 2/2 proves changing the starting suggestion keeps novel identity (`novel-composition`, no canonical `stylePackId`). R2-01, S2-21, D2-11 stay PARTIAL.

## Contract records

- Host claims: no live OpenCode, Claude Code, Codex or Freebuff host was run. Adapter files are wired and unit/local-preview tested only; fallback/launch claims are labelled.
- Vision proof: unavailable here; reference pack includes vision-first instruction and degraded token-only label.
- Sent records: no build/delta was sent; `sent` remains false/unclaimed.
- Cuts: no V15; no marketplace/team/taste/SkillOpt/accounts/payments expansion; no live host or Windows proof invented.
- Taste ratings remain 0/50 (Jatin); Gate 0 Windows remains Jatin-side; both non-blocking.

## Exact Jatin test steps (when app shell is available)

1. Install and open the app (Windows PowerShell steps in `README.md`): clone, `npm install`, `npm link`, `vortex --version`, `vortex doctor`, `vortex install --all`, then `vortex`.
2. Enter `private galaxy music library`, answer the nine questions, check readback, open Clarity and accept recommendations, open Plan and export.
3. Export to OpenCode in a fixture folder; watch plain log, checkpoint screenshot, Keep / Send back / Undo.
4. Run one iteration reaction: `not like galaxy distracting, change list calmer`; check delta cards and before/after.
5. Verdict: easy, fun, useful, or chore.

These steps are not proven in this VM; they are the open acceptance path.

- R6 A10 labelled stub-run screenshots: `docs/v14/screenshots/a10-stub-run-1440x900.png`, `a10-stub-run-375x812.png`; A10 stays PARTIAL.
- R6 Windows single-sitting live proof packet: `docs/v14/WINDOWS-LIVE-PROOF.md` + `scripts/windows-live-proof.ps1`; A02/A09/A10/A12/A13 stay PARTIAL until live artifacts are reviewed.
- R6 lane cache: post-warm tests 12/12 (100%), screenshots 2/2 (100%) with real keys; warm-up misses reported separately; concurrent Lane V started from first row packet; receipt `docs/design-library/EFFICIENCY-RECEIPT-R6.md`.
