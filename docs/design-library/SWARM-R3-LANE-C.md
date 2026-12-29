# Swarm R3 Lane C receipt — browser evidence, e2e attempt, pixel contrast

Branch `lane/r3-c` off main `2fb77c9`. Worktree `wt-r3-c`. No main merge, no vault write.

## Rows
| Row | Requirement | Status | Evidence |
|---|---|---|---|
| R3-C1 | One honest attempt to run `npm run test:e2e`; if blocked, state in one line and add headless DOM contract substitute in vitest; label substitute clearly, never passing e2e | CLOSED with disclosure | Attempt: `timeout 60s npm run test:e2e` -> exit 1, 18 failed / 0 passed (6 specs x chromium/firefox/webkit), every failure at browser launch, no page opened. Chromium: `libglib-2.0.so.0: cannot open shared object file`; Firefox: executable missing; WebKit also fails launch. **`npm run test:e2e` is NOT RUN in this VM and is never labelled passed.** Substitute: `tests/r3-browser-evidence.test.ts` renders DirectionStudioPanel and ProAxesPanel headlessly via `react-dom/server` and checks DOM anchors. Labelled **headless DOM contract substitute**, not e2e. |
| R3-C2 | Assert P1-4 contrast fix from screenshot pixels in oracle; fail on low-contrast synthetic fixture | CLOSED | `scripts/design-library-r3-pixel-contrast-oracle.mjs` + `docs/design-library/r3-pixel-contrast-oracle.json` + evidence screenshots under `docs/design-library/screenshots/swarm-r3/contrast/`. Fail-first: 4/72 text boxes failed: Bold and Wild prompt `Beard trim · 30 min · $28` measured 1.29 and 1.17 at 1440 and 375 because `.s5-card p { color: #e9e2d8; }` overrode the preview prompt's inherited ink. Fix: `.s5-preview .s5-preview__prompt { color: inherit; }` in `src/v2/slice5.css`. After fix: 72/72 text boxes pass; min ratios Safe 4.98, Bold 5.91, Wild 5.50 at both 1440x900 and 375x812; low-contrast synthetic 1.26 rejected, high-contrast 21 passes. Scope: sampled pixels in listed text boxes, not full WCAG audit, not live-browser e2e. |

## Fail-first record
- Pixel oracle before CSS fix: `R3 PIXEL CONTRAST FAIL — screenshots 6, text boxes 72, failures 4, min ratios Safe:4.98 Bold:1.29 Wild:1.17; synthetic low contrast rejected false` (synthetic probe bug also fixed to include background padding).
- Failed boxes: `1440x900 Bold "Beard trim · 30 min · $28" 1.29`; `1440x900 Wild ... 1.17`; `375x812 Bold ... 1.29`; `375x812 Wild ... 1.17`.
- This confirms P1-4 was still broken in rendered pixels while token assertions passed. The CSS fix is a real rendered fix, not an oracle threshold change.

## Screenshot evidence
- Six element screenshots at 1440x900 then 375x812: `docs/design-library/screenshots/swarm-r3/contrast/{desktop,mobile}-{safe,bold,wild}-preview.png`.
- Metadata: `docs/design-library/screenshots/swarm-r3/contrast/contrast-samples.json`.
- Capture disclosure: worktree branch cannot be served on the reserved public preview port; `preview_playwright` loaded the existing public preview and injected the exact candidate rule `.s5-preview .s5-preview__prompt { color: inherit; }` before element capture. The same rule is in the branch CSS. 0 page errors. Merged-main recapture after merge is owned by orchestrator.
- Canvas: preview backgrounds distinct (Safe dark, Bold light, Wild paper); 24 text boxes per tier across 2 viewports.

## Tests and checks (lane-local; merged denominator owned by orchestrator)
- `node scripts/design-library-r3-pixel-contrast-oracle.mjs` -> exit 0, `R3 PIXEL CONTRAST PASS — screenshots 6, text boxes 72, failures 0, min ratios Safe:4.98 Bold:5.91 Wild:5.5; synthetic low contrast rejected true`.
- `npx vitest run tests/r3-browser-evidence.test.ts tests/r3-pixel-contrast.test.ts` -> exit 0, 4/4 tests (3 headless DOM substitute + 1 pixel oracle).
- `npm run test:e2e` -> exit 1; **NOT RUN** in VM (browser libraries/executable missing), never passed.
- `npm run typecheck` -> exit 0; `npm run build` -> exit 0; lane-local `npx vitest run` -> exit 0, **66 files / 591 tests** (lane-local; merged denominator owned by orchestrator).
- Oracles on lane: Slice 3 38/38, Slice 4 31/31, Slice 5 23/23, Slice 6 20/20; R3 pixel contrast oracle PASS 72/72 text boxes.

## Limits and strongest counterexample
- E2E is blocked, not replaced with a claim. The headless DOM contract substitute cannot click, scroll, measure layout, or launch a real browser; it is not e2e.
- Pixel oracle samples listed text boxes on 6 element screenshots; it does not run OCR, inspect hover/focus states, or replace a WCAG audit. It did catch the live Bold/Wild prompt failure that token assertions missed.
- Screenshots were captured from public preview with the candidate CSS rule injected (disclosed above); final merged-main screenshots should be recaptured by the orchestrator.
- `npm run test:e2e` remains NOT RUN in this VM.
- No vault write (owned by orchestrator).

## Lane efficiency receipt
- Rows attempted: 2; closed: 2 (R3-C1 with blocked e2e disclosure, R3-C2 pixel contrast with real CSS fix).
- Commits: two row commits on `lane/r3-c` (R3-C2 fix first with fail-first evidence, then R3-C1 substitute + receipt); hashes reported in final message.
- Tests: lane-local **66 files / 591 tests** (new 4 tests); merged single denominator owned by orchestrator. `npm run test:e2e` **NOT RUN** (exit 1 at browser launch).
- Wall clock: started ~02:30 UTC; ended ~02:45 UTC (~15 min).
- Idle time: 0.
