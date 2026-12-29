# R5 browser e2e and contrast evidence (lane/r5-browser)

Date: 2026-12-29. Browser libraries staged in `/tmp/pwlibs` from Ubuntu 24.04 packages (download + `dpkg-deb -x`, no root). Chromium launched real; commands run with `LD_LIBRARY_PATH=/tmp/pwlibs/usr/lib/x86_64-linux-gnu:/tmp/pwlibs/lib/x86_64-linux-gnu` and `FONTCONFIG_FILE=/tmp/pwlibs/fonts.conf`.

## Routing

- Default `/` still renders current V14 `Slice2App`.
- Legacy `src/App.tsx` (v3 app) is mounted only when URL has `?app=v3`. `tests/e2e/v3.spec.ts` and the legacy v3 contrast script use that explicit route.
- No assertions were skipped; stale selectors in `tests/e2e/direction-flow.spec.ts` were updated to current V14 DOM (`[data-direction-card]`, Pro/card details opened before clicking controls, more/less asserted on separate cards).

## Real contrast results

- `npm run check:contrast` -> exit 0.
  - Legacy v3 audit: 22 screens, 4210 text nodes, 17 unique pairs, minimum 4.63:1; 532 UI samples, lowest 3.36:1 focus border; PASS.
  - Current V14 audit (`scripts/contrast-audit-v14.mjs`): 20 screens (10 screens x 1440/375), 1922 text nodes, 88 unique pairs, minimum 4.87:1; 220 UI samples, lowest 3.33:1 control border; PASS.
- V14 contrast bugs found and fixed:
  - `src/v2/Slice2App.tsx`: preview primary-action ink threshold changed from 3:1 to 4.5:1.
  - `src/v2/slice0.css`: rail step number `#77758a` -> `#9492a6`.
  - `src/v2/slice5.css`: dark text and controls inside light `.s5-beginner`, `.s5-custom`, `.s5-grounding`, `.s5-shared`, `.s5-status` surfaces.
  - `src/v2/slice6.css`: dark status/trait text inside `.s5-status` and `.s6-pro__trait` light surfaces.
  - `src/v14/r4-clarity.css`: clarity choice cards now use dark surface, light text and 3:1+ border.
- Evidence screenshots of changed rendering: `docs/design-library/screenshots/swarm-r5/contrast-fix-{look,clarity}-{1440x900,375x812}.png`.

## Real e2e results

- `npm run test:e2e:chromium` -> exit 0, **8 passed**:
  - `direction-flow.spec.ts` 1/1
  - `v14-screens.spec.ts` 2/2 (new: Home, exact nine questions, readback, clarity, plan, iteration at 1440/375; build/delta local-preview copy and overflow)
  - `v3.spec.ts` 5/5 on `/?app=v3`
- `npm run test:e2e` (all engines) attempted once: exit 1; Chromium 8 passed, Firefox 6 passed / 2 failed, WebKit 0 passed / 8 failed.
  - WebKit executable missing at `~/.cache/ms-playwright/webkit-2413/pw_run.sh`; not installed in this VM.
  - Firefox executable was installed for this check; its 2 failures are only `downloadable font: download failed ... fonts.gstatic.com` console errors for external Google Fonts (same tests pass in Chromium). No app assertion failed in Firefox.
  - `playwright.config.ts` was not weakened and no engine was dropped.

## Other checks

- `npm run typecheck` exit 0; `npm run lint` exit 0.
- Focused vitest: `tests/v14-a15-responsive-evidence.test.ts`, `tests/v14-a01-home.test.ts`, `tests/v14-a05-clarity.test.ts` -> 3 files / 9 tests passed.
