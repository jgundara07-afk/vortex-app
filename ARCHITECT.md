# Vortex — ARCHITECT

Frozen 2026-12-24 on branch `redesign/simple-wizard` (base commit `6a4c121`). Updated 2026-12-24 by orchestrator decision (§9). Source of truth for how the app is put together. Design numbers live in `DESIGN.md`; shared types in `src/types/contracts.ts`; house rules in `AGENTS.md`.

## 1. What Vortex is

One local web app. A person answers ten plain-English screens (or pastes a rough idea), checks a build ticket, watches a seven-helper loop write the spec, and leaves with one markdown file for any coding tool. No backend, no accounts, no app API calls, no model calls. One project at a time, kept in `localStorage['vortex.redesign.v1']`. The page loads three Google Fonts families; if that request fails or is blocked, the CSS font stacks take over and the app still works.

## 2. Stack

- React 18 + TypeScript 5.6 (strict) + Vite 5. Tailwind is loaded for base reset only; all product styles are in `src/styles/index.css`.
- Icons: `lucide-react`.
- Tests: Vitest (node) for the engine; Playwright for Chromium, Firefox and WebKit (`playwright.config.ts`).
- Lint: ESLint 9 flat config (`eslint.config.js`): `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-plugin-react-hooks` recommended; `--max-warnings=0`.
- No runtime dependency beyond React and lucide. No router: the view is a field in app state.

## 3. State machine

```
              ┌─────────── Start over (asks first when dirty or built) ───────────┐
              v                                                                    │
  wizard:step 0..8 ──Continue──> wizard:step 9 (review) ──Build my spec──> loop:turnIndex 0..N
        ^                              ^   ^                                  │
        │                              │   └──────── Edit answers ────────────┤
        └────── Back / QuickStart ─────┘                                      │
                                                                              ├─ 100% ─> interop ─ Back to the loop
                                                                              └─ Start over -> ConfirmDialog -> wizard:step 0
```

- `AppState { view: 'wizard'|'loop'|'interop', step, answers, loop: {turnIndex, mode} | null, theme }`.
- `wizard` steps: 0 name, 1 look, 2 purpose, 3 audience, 4 must-haves, 5 never, 6 done, 7 clarify, 8 house rules, 9 review. `REVIEW_STEP = 9`, `STEP_COUNT = 10`.
- `loop` exists only after `answersComplete()`. Reload restores view, step, answers, loop, and theme. An unfinished spec never opens the loop.
- `Start over` opens `ConfirmDialog` whenever `hasAnswers(answers) || loop !== null`. It keeps the theme. The dialog eyebrow is “Clear spec” when a spec exists, “Clear answers” otherwise.
- Auto mode advances one turn after 700ms for the first turn and 1600ms after each later turn. Manual waits for `Next turn`. Both lock at 100%.
- The theme is applied before first paint by a small inline script in `index.html` (reads `vortex.redesign.v1` from `localStorage`); `App` keeps `data-theme`, `color-scheme`, the page background and `theme-color` in sync afterwards.

## 4. Module map

| File | Owns |
|---|---|
| `src/types/contracts.ts` | Frozen shared interfaces: ProjectBrief, DesignFence, BackendOption, SpecContract, DagNode, DecisionItem, AgentWorker, VerificationCheck, HandoffReceipt, LoopEvent, PinFixRequest, CheckpointSnapshot. |
| `src/types.ts` | App-level types (StepId, AgentId, Answers, AppState, LoopTurn…). |
| `src/content/questions.ts` | MUST_HAVES (10), MUST_NOTS (7), HOUSE_RULES (14, charter v2), BUILD_PACES, PURPOSE_EXAMPLES, STEPS. |
| `src/content/references.ts` | Four design references (palette, type, shape, grain, button, never, sources, fences) and `suggestReference()`. |
| `src/content/roles.ts` | Short map labels for the seven helpers. |
| `src/engine/prompts.ts` | `WORKERS` (seven engine roles), `SUBAGENT_PACKET`, `buildSubagentBrief()`. Frozen charter text. |
| `src/engine/clarify.ts` | `buildClarify()`: conflicts first, then must-have questions, then scope. Five conflicts, nine questions. |
| `src/engine/architecture.ts` | `planArchitecture()`: stack, server vs on-device decision, scaffold files (`package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/index.css`), data files, screens files, 4-step build order (`shell → data → screens → checks`), out-of-scope lines, `openItems` (host pick, gap plan), `fileBase()`. |
| `src/engine/spec.ts` | `buildSpec()`, `assembleSpec()`, `specContents()`, `fileNameFor()`, gap logic (payments + custom must-haves have no screen until Critic flags them), 16 section titles, 6-gate check order, merged open-items list, scaffold/package lines, helper-brief section (charter packet with spec-local read-only inputs). |
| `src/engine/loop.ts` | `buildLoop()` (7 helpers; Balanced 28/32, Fast 21/24, Careful 32/36 turns), `progressAt()`, `autoSecondsFor()`. |
| `src/engine/intake.ts` | `parseIntake()`: local, rule-based reader for a rough dump or markdown brief (no model, max 20,000 chars). |
| `src/engine/adapter.ts` | `LoopAdapter` boundary and the single local-stub adapter. ADAPTER LINE at the end. |
| `src/engine/storage.ts` | Key `vortex.redesign.v1`; sanitize answers/clarify/build/theme; step validity and hints. |
| `src/engine/download.ts` | Clipboard with fallback; markdown file download. |
| `src/App.tsx` | State, persistence, theme attribute, plan/progress memo, view switch, reset dialog. |
| `src/components/**` | Wizard, QuickStart, LookStep, ClarifyStep, ReviewStep, LoopScreen, LoopMap, TurnLog, InteropScreen, ui (Wordmark, ThemeToggle, ConfirmDialog…). |
| `index.html` | Fonts, meta, favicon, pre-paint saved-theme script. |
| `eslint.config.js` | ESLint 9 flat config for `src`, `tests`, `scripts`, `eslint.config.js`. |
| `scripts/run-e2e.sh` | Runs Playwright; in a bare Linux sandbox exposes staged `/tmp/pwlibs` libraries, fontconfig, Mesa software GL variables and the GLib TLS module to WebKit. No-op when `/tmp/pwlibs` is absent. |
| `scripts/contrast-audit.mjs` | Headless Chromium contrast audit across 8 states × 2 themes × 2 viewports: text, placeholders, SVG labels/state words, every visible occurrence of each control selector, and focus rings (primary button, toggle box, text well, select). Disabled controls are skipped. Prints node count, unique pairs, sample count and lowest ratios. |
| `scripts/qa-shots.mjs` | 7 states × 2 themes × 2 viewports screenshots, 4 contact sheets composed in Chromium from the saved files, and a layout audit that fails on console errors, sideways scroll, text under 11px or a wrong theme. |
| `tests/*.test.ts` | 7 Vitest files, 65 tests: spec, export, loop, storage, clarify, intake, prompts. `tests/export.test.ts` (11 tests) validates exported files end to end, including the scaffold and the exact reference file list. |
| `tests/e2e/redesign.spec.ts` | 5 Playwright tests, run in chromium, firefox and webkit projects. |

## 5. Engine rules that must not drift

1. **Seven helpers, in this order:** interviewer, references, design, architect, spec, critic, conflicts.
2. **Turn counts:** every helper gets ask → work → verdict (3). Balanced and Careful add a hand-back turn per helper (4 each). Fast drops hand-backs. Careful adds a second read-only Critic pass of 4 turns. A gap adds 4 turns owned by `architect` (fix-ask, fix-work, fix-back unless Fast, fix-verdict by Critic).
   - No gap: Fast 21, Balanced 28, Careful 32.
   - Gap: Fast 24, Balanced 32, Careful 36.
3. **Gap rule:** `payments` and every custom must-have have no screen in the first architecture pass. Critic flags them; Architect adds Checkout and placeholder “To be named” screen(s); the architecture section is revised only at the fix-work turn; final checks unlock at the last Critic verdict.
4. **Spec sections (16 rows in `specContents`):** How to use this file; The short version; What it is for; Who it is for; Must-haves; What it must never do; Done looks like; Build options; Quick answers; Design references; Design direction — {name}; Architecture for the first build; Words and states; Conflicts settled; Checks before launch; House rules.
5. **No invented facts.** Unknowns are written as `NEEDS OWNER: …`. Every line comes from the answers, the chosen reference, or the charter.
6. **Percent** = round(done turns / total turns × 100). Band words: Not started, Just started, About a third, Halfway, Over halfway, Nearly done, Done.
7. **Real LLM plug point:** `src/engine/adapter.ts`, last line:
   `export const orchestratorAdapter: LoopAdapter = createLocalStubAdapter(); // ADAPTER LINE`
   A real adapter must return the same `LoopPlan` shape. No other file reads a key or calls a network.
8. **Version shown in the spec:** `SPEC_DATE = '24 December 2026'`; every file says it was written by local rules, not a model.
9. **Exported file is self-contained:**
   - Four build steps (`Set up the app shell`, `Build the data store`, `Build the screens in order`, `Wire the checks`); each step line is `N. **Title** — owner: <worker name>; after: <earlier step titles | none>. <summary>` followed by `Files: \`path\`, …`. Every step file is listed in “Files to create”, and every listed file belongs to exactly one step.
   - The app-shell step creates every scaffold file the checks call: `package.json` with scripts `dev` (`vite`), `typecheck` (`tsc --noEmit`), `lint` (`eslint .`), `build` (`tsc --noEmit && vite build`), `test` (`vitest run`); `tsconfig.json`; `vite.config.ts` with the React plugin; `eslint.config.js` (flat config with TypeScript, React hooks and browser globals); plus `index.html`, `src/main.tsx`, `src/App.tsx` and `src/styles/index.css`. The Stack block names the packages (`react`, `react-dom`; dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `globals`). The reference barber build names 17 files, scaffold included.
   - The helper brief keeps the charter packet format and JSON receipt, but its read-only inputs are “This spec file” and files named in the helper's lease, and its lease example points at “Files to create”. No Vortex-only path (`docs/ARCHITECT.md`, `src/types/contracts.ts`) appears in the export. `buildSubagentBrief()` still fills the original charter packet.
   - Check order is the six-gate order: `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`, browser check at 1440px and 375px in light and dark, then a separate read-only design check.
   - “Open items” under “Checks before launch” is the single list of every unknown: `architecture.openItems` (host pick, gap plan), “list what {name} must remember” when `entities.length === 0`, and “name and detail the screen for …” for each custom must-have. `SpecBuild.openItems` equals that list.
   - When the data table is empty the data step says so instead of promising records. Extra animations on adds “Large or looping animations” to out of scope; off adds “Extra animation polish”.
   - `tests/export.test.ts` (11 tests) enforces all of the above on 8 answer sets, including balanced fences, no template brackets/braces or double spaces outside fences, no double periods, no `undefined`/`NaN`, a valid JSON receipt in the helper brief, and a golden file list + step-1 scaffold list for the reference barber build.

## 6. Design fences

REQUIRED
- Dark is the default field: `#100b10` with warm white `#f4eee4` text. Light theme is warm paper `#f6f1e8` with ink `#1c0d16`. Same tyrian `#7a345b` for decisions in both.
- Tyrian purple marks decisions (primary buttons, toggles, selected cards, chips, progress). `#c58bb0` pulse marks verified/done/measured state (tyrian in light). Dim marks waiting/idle.
- Mono uppercase labels with 0.16em tracking. Hairlines at `--rule` for dividers and `--rule-strong` for interactive borders. 4px corners everywhere. Flat cards (`.vx-card`): hairline, no shadow, no blur, no gradient.
- All 14 house rules from charter v2 are written into every spec where ticked.
- No-key state is visible and honest: “Local stub” tag on the review ticket, loop, and file screen.
- “Start over” asks first when anything would be lost. One project at a time is stated on the ticket and file screen.
- Text never below 11px. Both themes must pass at 1440px and 375px with no sideways scroll. Reduced motion stops the pulse ring and packet travel.
- Measured contrast, not intent: every text pair ≥ 4.5:1 and every sampled control border and focus indicator ≥ 3:1, enforced by `npm run check:contrast` (2026-12-24: lowest text 4.95:1; 172 border/focus samples, lowest 3.59:1).
- Unknowns and limits are honest: the file screen lists what is tested in this build and what is not.

BANNED
- Any app network call (API, analytics, key prompt, paid provider). Web fonts load from Google Fonts with system fallbacks; the loop itself makes no network calls.
- Gradients, glass blur, glow effects, heavy drop shadows, emoji icons, mascots.
- Hype words in product copy: unlock, supercharge, seamless, elevate, effortlessly, game-changing, revolutionary.
- Saving history or multiple projects behind the person's back.
- Clearing a built spec without a confirm step.
- Fake or dead action cells in the build ticket (for example a static label styled like an Edit link).

## 7. Contracts and invariants

- `src/types/contracts.ts` stays frozen. Runtime types in `src/types.ts` must stay assignable to the contracts they mirror (`AgentWorker` ↔ `WORKERS`, `DecisionItem` ↔ clarify items, `DagNode` ↔ architecture build order, `LoopEvent` ↔ loop turns, `HandoffReceipt` ↔ subagent packet receipt).
- Storage key stays `vortex.redesign.v1`; stored data is always sanitized on load; bad theme falls back to dark; bad pace falls back to balanced.
- The pre-paint theme script reads the same key and the same `theme` field; changing one without the other causes a flash.
- A dev server on port 3000 is reused by Playwright (`playwright.config.ts`).
- No secrets in files, prompts, storage, or the exported spec.

## 8. Verification and current gaps

Order (charter §1.5), run in this sequence:

1. `npm run typecheck` (`tsc --noEmit`)
2. `npm run lint` (`eslint . --max-warnings=0`)
3. `npm run build` (`tsc --noEmit && vite build`)
4. `npm test` (Vitest: 7 files, 65 tests)
5. `npm run test:e2e` (Playwright: 5 tests in each of `chromium`, `firefox`, `webkit`; about 2 min per engine) — or `npm run test:e2e:chromium|firefox|webkit` one engine at a time
6. `npm run check:contrast` (32 screens, 3,860 text nodes, 50 unique text pairs, lowest text 4.95:1; 172 control-border/focus samples, lowest 3.59:1; all ≥ 3:1)
7. `node scripts/qa-shots.mjs` (28 screenshots + 4 contact sheets composed in Chromium + layout audit PASS; console errors fail it)
8. Read-only code and design-fence audit by a separate reviewer (no edits)

- Sandbox note (not an app requirement): Playwright's browsers in a bare Linux sandbox need libraries that are not shipped. The staged set lives in `/tmp/pwlibs` (X11/GTK, GStreamer, Mesa software GL, fontconfig, GLib TLS modules). `scripts/run-e2e.sh` loads them when present and creates symlinks inside Playwright's WebKit wrapper `sys/lib` (the wrapper resets `LD_LIBRARY_PATH`). It also sets `GIO_EXTRA_MODULES` to a directory that exposes only `libgiognutls.so` so WebKit can load HTTPS web fonts. Chromium and Firefox need only `LD_LIBRARY_PATH` + `FONTCONFIG_FILE`; those two are set inside `scripts/contrast-audit.mjs` and `scripts/qa-shots.mjs` too.
- Current gaps (on purpose or unbuilt): real coding tool reading the exported file; real model calls; live reference search; live file-name check; screen reader; Safari on macOS beyond the WebKit engine; exact tool versions; viewports other than 1440/375. Google Fonts is the only external page request.

## 9. Dead ends and decisions log

- **2026-12-24 — Local stub kept.** No model provider or keys were given. Wiring a paid provider was rejected; `adapter.ts` is the only boundary.
- **2026-12-24 — Start over confirms.** Safe side chosen: dialog whenever answers or a built spec exist; test covers Esc, Keep it, and confirm. Cancel is the primary button and takes focus; confirm is ghost. Eyebrow was added so the dialog does not repeat “Start over” three times.
- **2026-12-24 — One project at a time.** No saved-history claim anywhere in the UI or spec copy.
- **2026-12-24 — QuickStart is local rules only.** `parseIntake()` strips markdown, skips negative and audience/done lines, and never invents must-haves. Live web/reference search is not built; copy states it needs a model key. The “Read <file>.” status was removed because `read()` overwrote it in the same tick.
- **2026-12-24 — Live reference search not built.** The Reference hunter uses the fixed reference pack plus source links, and says so in the log.
- **2026-12-24 — Lint gate added (orchestrator decision).** ESLint 9 flat config with js, typescript-eslint and react-hooks recommended; `eslint-plugin-react-refresh` was installed, not used, and removed. Two real findings fixed: an unused `freshAnswers` import in `Wizard.tsx` and a regex escape in `intake.ts` (`[:–—-]` instead of an escaped hyphen before an en dash).
- **2026-12-24 — Contrast measured and fixed (orchestrator decision).** First audit failed on control borders (`--rule-strong` .30 gave 2.4:1 dark and 1.97:1 light), the light placeholder (4.08:1), and borders on `.vx-iconbtn`, `.vx-look`, `.vx-pace` that used `--rule` (1.34–1.4:1). Fixes: `--rule-strong` dark .30 → .42 (3.68:1) and light .30 → .52 (3.45–3.75:1); light `--placeholder` .56 → .64 (5.29:1+); those three components now use `--rule-strong`. Result: lowest text pair 4.95:1, all borders and focus rings ≥ 3:1. Audit bugs fixed on the way (dead end): the first script treated the active mode button's text as sitting on the track (the tyrian thumb is a sibling, not an ancestor) and treated the SVG orchestrator state word as sitting on the page (it sits on the disc). The script now composites the thumb and the disc + `fill-opacity`, so measured ratios match what the eye sees.
- **2026-12-24 — Cross-browser gate added (orchestrator decision).** `playwright.config.ts` now defines `chromium`, `firefox`, `webkit`; `scripts/run-e2e.sh` wraps all runs. Dead ends in the sandbox: (a) the WebKit wrapper resets `LD_LIBRARY_PATH`, so staged libraries are symlinked into its `sys/lib` folder; (b) the WPE WebKit build needs Mesa's software driver on the surfaceless EGL platform (`LIBGL_ALWAYS_SOFTWARE=1`, `GALLIUM_DRIVER=llvmpipe`, `EGL_PLATFORM=surfaceless`, vendor JSON); (c) headed Xvfb failed on missing xkb data and was dropped; (d) without a GLib TLS module WebKit logs “TLS support is not available” for Google Fonts; pointing `GIO_EXTRA_MODULES` at the whole module folder loads `libgiognomeproxy.so` → GSettings abort (“No GSettings schemas are installed”); exposing only `libgiognutls.so` fixes it. Test fix: `context.grantPermissions(['clipboard-read', …])` is Chromium-only, so only Chromium grants it and reads the clipboard back; all three engines still assert the “Spec copied” state and the downloaded file contents. Result: 4/4 tests passed in Firefox and WebKit (and Chromium) at that point; now 5/5 after the audit fixes below.
- **2026-12-24 — Export completed (orchestrator decision).** Full read-through of the exported markdown found and fixed: (a) “Open items” omitted the architecture host pick and gap plan and listed only custom screens — now one merged, deduplicated list from `architecture.openItems` + `buildOpenItems`; (b) checks order omitted the read-only design step and the lint command; (c) build-order `after:` used internal ids (`shell`, `data`) instead of step titles; (d) “a expense”/“a order” → `withArticle()`; (e) “confident..” double period in Design references; (f) duplicate “Colours” bullet in Design rules replaced by an accent rule; (g) missing blank lines after headings and before the flow list; (h) data step promised records when the data table was empty; (i) out-of-scope animation line was reversed (it said extra animations were out of scope when the person turned them on). `tests/export.test.ts` (10 tests, 8 answer sets) locks the format (now 11 tests; see the audit-fixes entry).
- **2026-12-24 — Craft pass.** Removed: the `vx-step-in` entrance animation on question bodies (no re-animation on Continue; DESIGN now matches), the `.vx-log__list` top fade mask (it faded the first visible row), and the static “Auto” cell on the ticket's First build row (looked like a dead Edit action). Added: pre-paint theme script in `index.html` (no light-theme flash), visible hover borders on look and pace cards, confirm-dialog eyebrow, `agents` lede names Codex and Cursor. Kept: 0.3s fade-up on arriving log rows and 0.14–0.22s colour/position transitions (documented in DESIGN §7).
- **2026-12-24 — Independent audit fixes (orchestrator decision).** A read-only reviewer pass scored spec 8, design 7, correctness 7, quality 7 and named these gaps; all material ones were fixed and re-verified. (1) The export was not buildable from an empty folder: the Steps/Files list had no `package.json`, `tsconfig.json`, `vite.config.ts` or `eslint.config.js` while the checks call `npm run typecheck|lint|build|test`, and the helper brief pointed at Vortex's own `docs/ARCHITECT.md` and `src/types/contracts.ts`. Fix: scaffold files added to the app-shell step and Files list, scripts/packages/fonts line added to Stack, helper brief inputs swapped to spec-local files (charter packet in `prompts.ts` untouched), locked with a golden file-list test (`tests/export.test.ts`, now 11 tests). (2) “Tested in this build” claimed copy and download in all engines, viewports and themes while e2e exercised only part of that: a 5th e2e test seeds a light-theme built spec, checks the canvas and `theme-color` on the stored theme and on live toggles, copies and downloads at 1440 and 375 (and downloads `copilot-instructions.md`), the 375 test now also copies, and test 1 downloads `AGENTS.md`. (3) Contact sheets were built by an untracked Pillow script but credited to `scripts/qa-shots.mjs`: sheet composition moved into `qa-shots.mjs` (Chromium lays out a temporary HTML page from the saved PNGs, screenshots it, deletes the page); no Pillow dependency. `qa-shots.mjs` now also fails the audit on any console error and the header says seven states. (4) Theme had two owners: `App` now sets the inline page background as well as `data-theme`, `color-scheme` and `theme-color`, so the canvas follows a live toggle. (5) At 375px the interop top bar ran to x=371 against a 355 content edge: below 520px the Back button shows “Back” (aria-label `Back to the loop` keeps the full name) and both the 375px test and the new light test assert the last top-bar button ends at or before the 20px gutter. (6) Contrast audit sampled only the first match per control selector: it now samples every visible occurrence, skips disabled controls, adds focus checks for the toggle box, text well and select, and prints the sample count and lowest ratio (172 samples, lowest 3.59:1). (7) Mode slider at 100% now dims its labels to `--dim` and hides the thumb. (8) Removed dead CSS `.vx-btn--ink` and the unused `.vx-question:focus` selector, plus unused `ArchitectureInput` fields and their call-site values. Docs refreshed for the drift the audit found (3,860 text nodes, loop project name in the left group, interop grid `minmax(0, 1fr) 300px` with a 760px main cap, 4-row quick-start textarea). Final gates: typecheck, lint, build, 65 unit tests, Chromium 5/5, Firefox 5/5, WebKit 5/5, contrast PASS, qa-shots AUDIT PASS (28 shots + 4 sheets).
- **Gotcha — Clarify conflicts read both lists.** `mustNots` conflicts (`no-signup`, `no-public`) must check `answers.mustNots`; an early helper checked only `mustHaves` and silently dropped three conflicts. Fixed and covered in `tests/clarify.test.ts`.
- **Gotcha — Intake purpose/audience.** A sentence with “called/named” is a name intro: join it with the next sentence for purpose, and strip “called …” from the audience. Label lines (Audience, Done, Never) never name a must-have.
- **Legacy app:** the old workbench UI (Waves 1–5, Express runner) is untouched on `main`; this branch is the plain-English wizard.

---

## 10. v3 architecture — 2026-12-24 (current app; §1–9 describe the legacy wizard and are kept as history)

Authority: `vortex-new-spec-pack.md` (2026-12-24) supersedes the master brief. v3 is a new layer in `src/v3/**`; `src/App.tsx` renders it and `src/main.tsx` imports `src/styles/v3.css`. Legacy `src/engine/**`, `src/components/**`, `src/content/**` and `tests/*.test.ts` are untouched; the CLI imports `REFERENCES` from `src/content/references.ts` for source links. `tests/e2e/redesign.spec.ts` was removed.

### 10.1 Stack

- React 18 + TypeScript 5.6 (strict) + Vite 5. Tailwind stays as base reset for legacy CSS; all v3 product CSS is hand-written in `src/styles/v3.css`.
- Deps added: `zod@3.24.1` (session schema), `@radix-ui/react-dialog@1.1.4` (palette, Change, Session, delete dialogs), `cmdk@1.0.0` (command palette). Motion was not added; CSS transitions cover the small motion.
- Node ≥ 22.18 runs the `.ts` engine files directly. Every v3 relative import uses an explicit `.ts` extension; `tsconfig` allows it; browser, CLI, Vitest and the eval script share one engine.
- Package `v0.3.0`, `bin.vortex = ./bin/vortex.mjs`, scripts include `vortex` and `eval`.

### 10.2 Flow and state

- Screens: `dump → shape → look → decide → ship → loop`. Top bar gating follows `workflow.ts`. Depth is `flow` or `pro`; both share one session.
- Session type lives in `src/v3/schema.ts` (zod): idea, extracted fields, functions / add-ons / non-goals, reference and accent, stack box, linter answers (Ask / Probe / Consent), consents (default No), pace, build options, edits and versions, loop state. Stored in `localStorage['vortex.v3.session']` via `storage.ts`; JSON export/import; delete asks first.
- `linter.ts` has 10 rules in four buckets. Every rule maps to a PRD section and a prompt part. Only relevant checks appear; consents default No with a plain consequence; conflicts are settled in Decide.
- `refs.ts` holds four reference cards and `resolveTokens()` (palette, type sizes including `titlePx`, shape, contrast-safe preview variables). `stacks.ts` holds three recipe boxes (local-web, hosted-web, cli-node) with library versions, a one-line why and a local eval score per brief; a box that cannot fit the brief carries a plain blocked note.
- `compile.ts` builds the PRD (12 sections), the 12-part developer prompt and exports for five tools (`chat`, `claude`, `opencode`, `codex`, `freebuff`). Pure local rules.
- `edit.ts` handles stream edits: delta prompt, delete list, re-lint, before/after preview, version checkpoint and revert. `EDIT_BUDGET = 6`.
- `loop.ts` is a deterministic local stub: 13 steps, 3 approval cards, 2 preview checkpoints. No model adapter exists in v3 and the UI says "Local stub — no model key".
- `score.ts` + `eval.ts` are the local eval harness: 10 briefs plus a GPUer fixture scored against the three stack boxes. SkillOpt training was cut.
- `bin/vortex.mjs` runs the same engine: flags `--tool`, `--look`, `--stack`, `--out`, `--file`, `--edit`, `--stdout`, `--json`, `--no-paste`; writes spec, prompt, tool file, references and session JSON; exit 0 ready, 2 bad input, 3 not ready. Command wrappers in `commands/opencode/vortex.md` and `commands/claude/vortex.md`.

### 10.3 Decisions log (v3)

- **2026-12-24 — New layer, not a rewrite.** v3 lives in `src/v3/**`; legacy code and its 65 tests stay green. Old e2e spec removed because it tested the legacy UI.
- **2026-12-24 — Explicit `.ts` imports.** Node native type stripping needs them; this lets the CLI, eval and tests call the engine with no build step.
- **2026-12-24 — Motion skipped.** CSS transitions do the job; adding Motion would be a dependency with no unique job. Stated in docs instead of faking it.
- **2026-12-24 — SkillOpt cut.** Only the local eval sets and scores were built. No training loop, no claims.
- **2026-12-24 — Honest stub loop.** No model adapter; the 13-step loop is deterministic and labelled.
- **2026-12-24 — OpenCode limit.** The OpenCode CLI binary is absent in the sandbox; exports and CLI file output are tested, but a real paste into OpenCode was not run.
- **2026-12-24 — Decide is dense.** The full 10-pass linter list moved to Ship → Checks; Decide shows a lintbar (`X/10 rules pass`, open count) and only failing checks. Defaults are one compact list.

### 10.4 Verification (v3, 2026-12-24)

1. `npm run typecheck` — exit 0.
2. `npm run lint` — exit 0 (0 warnings).
3. `npm run build` — exit 0 (CSS 38.24 kB / gzip 6.65; JS 426.09 kB / gzip 125.33).
4. `npm test` — 9 files, 95 tests pass (65 legacy + 30 v3: 24 engine, 6 CLI).
5. `npm run eval` — 10/10 briefs pass; GPUer fixture PASS; stack means: local-web 5.7, hosted-web 7.8, cli-node 3.7.
6. Playwright `tests/e2e/v3.spec.ts` — 3/3 Chromium, 3/3 Firefox, 3/3 WebKit.
7. `node scripts/contrast-audit.mjs` — 22 screens, 4,307 text nodes, 17 unique pairs, min 4.63:1; 484 UI samples, lowest 3.36:1, PASS.
8. `node scripts/qa-shots.mjs` — 7 states × 1440/375, 2 contact sheets, AUDIT PASS (no overflow, 11px floor, 0 console errors).

Gaps: real model adapter; real OpenCode CLI paste; SkillOpt; real screen reader; Safari on macOS; viewports other than 1440/375.

### 10.5 Win-condition pass (v3.1, 2026-12-24)

1. `npm run typecheck` — exit 0.
2. `npm run lint` — exit 0 (0 warnings).
3. `npm run build` — exit 0 (CSS 38.26 kB / gzip 6.64; JS 454.47 kB / gzip 134.92).
4. `npm test` — 9 files, 97 tests pass (65 legacy + 32 v3).
5. `npm run eval` — 10/10 briefs pass; GPUer fixture PASS; stack means: local-web 6.8, hosted-web 7.6, cli-node 4.8.
6. Quality gate — objective 14.00/14 on 20 briefs; blind rounds R1 11.00 vs 6.45 → R5 14.00 vs 6.80, 20 wins / 0 ties / 0 losses (`scripts/quality-gate.mjs`, reports in gitignored `qa-quality/`).
7. `node scripts/speed-pro.mjs` — keyboard-only Pro path, first keypress → copied prompt 4.72s (target < 180s).
8. Playwright `tests/e2e/v3.spec.ts` — 5/5 Chromium, 5/5 Firefox, 5/5 WebKit (adds keyboard-only and reliability tests).
9. `node scripts/contrast-audit.mjs` — 22 screens, 4,395 text nodes, 17 unique pairs, min 4.63:1; 508 UI samples, lowest 3.36:1, PASS.
10. `node scripts/qa-shots.mjs` — 15 states × 1440/375 (30 PNGs + 2 sheets) in `qa-shots/v3-2026-12-24-final/`, AUDIT PASS.

Gaps unchanged: real model adapter; real OpenCode CLI paste; SkillOpt; real screen reader; Safari on macOS; viewports other than 1440/375; no async loading state exists to screenshot.

### 10.6 Docs and copy pass (v3.1 final, 2026-12-24)

- `docs/SPEC.md` v3.1 written as the standalone rebuild document (24 December 2026); `README.md` added for first-time users.
- Code fixes found by checking the spec: CLI `ready` now requires `briefComplete(session.brief)` (incomplete brief exits 3, JSON adds `briefComplete` and `briefMissing`); CLI help lists `--file <path>`. One new CLI test.
- Copy pass across Flow on all six steps, palette hints and dialog notes; no layout or token change.
- Checks: typecheck 0 · lint 0 · build 0 (CSS 38.26 kB / gzip 6.64; JS 454.20 kB / gzip 134.84) · 98/98 unit in 9 files · eval 10/10 + GPUer PASS · Playwright 5/5 in Chromium, Firefox, WebKit · contrast PASS (4,393 text nodes, min 4.63:1) · qa-shots 30 images PASS · speed recorded 4.72s (repeats 7.29s, 7.61s; all < 180s).
- Gaps unchanged: real model adapter, SkillOpt, live search, real OpenCode CLI run, real screen reader, Safari on macOS, other viewports.

## 11. V2 simple slice (2026-12-25)

Source of truth: the v2 simple spec. This supersedes the wizard/pages surface for the default route. The v3.1 app stays at `/legacy.html` and its engines stay in place.

### 11.1 Route map and state

- `/` -> `index.html` -> `src/v2/main.tsx` -> `src/v2/App.tsx`. One screen, no steps, no pages.
- `/legacy.html` -> old `src/main.tsx` -> `src/App.tsx` (unchanged v3.1 flow).
- `POST /api/infer` -> Vite middleware plugin in `vite.config.ts`. Reads an optional free/local model from env, recomputes local inference on the server, returns a checked payload. Returns `{ok:false, source:'local'}` when no model is configured.
- State: one `Session` from `src/v3/schema.ts` plus `raw`, `dial` (0-10), `ready`, `scopeText`, `source`, `questions`. Saved in `localStorage['vortex.v2.state']`. No router, no backend store.

### 11.2 Module leases (v2)

| File | Owns |
|---|---|
| `src/v2/contracts.ts` | Frozen v2 types: `V2InferResult`, `V2ModelPayload`, `V2Question`, `V2Compiled`. |
| `src/v2/infer.ts` | `inferLocal` (wraps `extractIdea`), `mergeModelResult` (validates ids), `questionsFor` (max 3, missing fields only), `inferWithFreeLane` (browser fetch, falls back to local), `sessionFromInfer`. |
| `src/v2/freeLane.ts` | `readFreeLaneConfig`, `buildModelMessages`, `parseModelContent`, `callFreeLane`. ADAPTER LINE: `callFreeLane` in `src/v2/freeLane.ts`, called from `vite.config.ts` plugin `freeLanePlugin`. |
| `src/v2/refcards.ts` | Six design reference cards: four engine refs + `field-console` + `gallery-press`; real images `public/refs/<id>.png`; `resolveCardTokens`, `cardFences`. |
| `src/v2/scope.ts` | Scope line <-> functions + own adds (`scopeFromFunctions`, `applyScope`). |
| `src/v2/compileV2.ts` | Reuses `compileSession`; replaces Part 5 with card tokens, fixes the design acceptance line, adds v2 header/assumptions, hard-coded floor+ceiling anti-slop law, dial extras, and ends with the screenshot delta loop. |
| `src/v2/storage.ts` | `vortex.v2.state` load/save with schema check. |
| `src/v2/App.tsx`, `main.tsx`, `v2.css` | The one screen, swirl-flower mark, tyrian tokens, instrument labels, 1440/375 layout. |
| `bin/start.mjs` | One-command launcher for `npm start`: Node check, install if `node_modules` missing, Vite on 127.0.0.1:3000, opens the browser. |
| `scripts/ref-renders.mjs` | Renders the six style-board PNGs with Chromium. |
| `scripts/v2-shots.mjs` | Real flow in Chromium, captures 1440/375 fold + full page, checks broken images, overflow, console errors. |

### 11.3 Invariants and fences (v2)

- Local rules are always the floor. No key request, no hard-coded key, no key in the browser. Missing model -> clean local result.
- Prompt always names tokens, components, states, bans, acceptance checks, OpenCode first, and ends with the screenshot delta loop.
- Dial 0-3 adds layman pace; 8-10 adds pro depth. Floor and ceiling blocks are always present.
- Design cards show real renders (not text cards, not fake previews). No preview mock in v2.
- Visual: ground `#0B0B10`, surface `#14141C`, ink `#F2F0EA`, soft `#A7A5AE`, line `#262633`, tyrian `#7B2D8E`, bright `#A855F7` sparingly. Mono 9-11px uppercase labels, radius 4, hairlines, no line under every heading, no emoji, no purple-blue gradient.

### 11.4 Dead ends

- Do not add the v2 extra cards to `src/content/references.ts`: the engine test fixes that list at 4. Extra cards live in `src/v2/refcards.ts` and map to the closest engine id for the reused compiler.
- Do not ask for a model key in the UI. The free lane is env-only.

### 11.5 V2 slice verification (2026-12-25)

- `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run build` exit 0 (index + legacy pages); `npm test` passes existing + v2 tests.
- `node scripts/ref-renders.mjs` writes 6 PNGs to `public/refs/`.
- `node scripts/v2-shots.mjs` runs the real idea -> prompt flow at 1440 and 375: 0 broken images, no sideways scroll, 0 console errors; writes `docs/screenshots/v2/`.
- `POST /api/infer` with no env returns `{ok:false, source:'local'}`; free lane covered by unit tests with fake fetch.
- Gaps: model lane not tested against a live provider; OpenCode paste not run (no binary in sandbox).

## V4 — prompt console, stream edit, acceptance (2026-12-25)

- **Surface:** same one-screen V2 surface and same tokens. Section order: 01 Idea, 02 Assumptions, 03 Prompt out, 04 Changes · Stream edit, 05 Acceptance · Linter, 06 Reference library (71 cards), 07 Stack, 08 Input dial.
- **Prompt compile:** `compileV2.ts` still wraps the 12-part v3 compiler. It replaces Part 5 with the picked library card tokens, Part 11 design acceptance, a hard-coded anti-slop law, dial extras and the screenshot delta loop. V4 strips em dashes from the final prompt, names the target tool in the paste line, and downloads as `prompt.md`. `cliCommand(raw, tool)` builds the real `node bin/vortex.mjs "<idea>" --tool <tool> --out .vortex` line.
- **Stream edit:** `streamEdit.ts` holds local plain-English edit rules (rename, add requirement, remove to non-goals, generic requirement) and an LCS line diff (`diffLines`). `editAdapter.ts` is the single adapter: local rules run first; the optional model leg is one `POST /api/edit` call (`callEditModel` in `vite.config.ts`) and any failure returns the local result. UI keeps pending deltas with Accept/Revert, accepted deltas with Revert, and stores nothing outside the session.
- **Acceptance linter:** `lint.ts` runs 11 deterministic blocking rules over the compiled prompt: no em dashes, no negated-then-asserted phrasing, no vague adjectives without a token, every section present, every hex valid, no placeholder left, one clear end goal, one screenshot checkpoint, picked card named, stack named, layout rules named. Every rule returns pass state, detail and exact matched text. `fixSessionForRule` applies a one-click fix to the session, recompiles and returns corrected lines. Copy, CLI copy and `prompt.md` download stay locked while any rule fails or a change is pending.
- **Tests:** `tests/v2/v4.test.ts` covers compile, all rule failures, one-click fixes, local edits and diffs, adapter fallback and model parse, CLI line and a real CLI run. Browser proof: `scripts/v2-shots.mjs` writes `docs/screenshots/v4/`.

## V5 — run view, final screen (2026-12-25)

- **Local run engine:** `src/v2/run.ts` holds a deterministic scripted run derived from the real session and compiled prompt: 10 definition-of-done items, 5 agents (lead, plan, design, build, qa) with idle/working/waiting/done/failed states, and a stage machine. Each tick returns a new `RunState`; nothing is stored outside React state. `percentDone` is `Math.round(done / total * 100)`; `doneCount`, `runAgents` and `runStill` read the state.
- **Stages:** 0 start (agents begin, percent stays 0), 1 plan done-list change, 2 token file, 3 main screen, 4 core form path, 5 store + responsive rules (QA starts), 6 enters the 1440 checkpoint at 70% and waits, accept → 8 enters the 375 checkpoint at 80% and waits, accept → 10 final acceptance report at 100% and done. Send-back stages 20/21 (desktop) and 22/23 (mobile): QA fails for one tick, a rework note change is added, then the same checkpoint returns at round + 1 with the note on the still. The acceptance done item only flips at the final report.
- **Changes:** every change has agent, real file path, summary (`+adds -dels` computed from its snippet, or `still · 1440 x 900` / `still · reworked`), detail, snippet lines, real clock time `HH:MM:SS`, kind (file, checkpoint, rework) and status accepted or waiting. Checkpoint rows carry the still.
- **Stills:** `stillFor` builds an inline SVG still from the session: product name/brand, goal, up to 4 scope items, CTA from functions, picked card tokens and radius, round and optional send-back note. Label says local demo still from prompt tokens, not a screenshot of a built app.
- **Single run adapter:** `src/v2/runAdapter.ts`. `startRunThroughAdapter(session, compiled)` builds the local run first, then makes one `POST /api/run` call; only an explicit `{ok, source:'model', narration}` reply overlays narration lines (`buildRun(..., 'model', lines, model)`). Any error, timeout or local reply returns the local run. `vite.config.ts` serves `/api/run` with `callRunModel` using the same free-lane config as the other adapters; no key when unconfigured, no key in the browser. `parseRunNarration` validates and clips lines.
- **UI:** `App.tsx` adds the Start run bar under the prompt CLI, run state, a 850ms tick timer while running, checkpoint accept/send-back handlers with empty-note validation, `AgentMap`, `StillSvg`, `RunPanel`; the run closes when the prompt inputs reset. `refs/05-v5-run-view.md` records the public reference patterns.
- **Tests:** `tests/v2/v5.test.ts` covers done list, percent movement, full tick/accept path, send-back round 2, still tokens, time labels, adapter local fallback, model line overlay and server leg parsing. Browser proof: `scripts/v5-shots.mjs` writes `docs/screenshots/v5/` and checks percent/done-list/status/checkpoint/send-back flow at 1440 and 375 with zero console errors and no sideways scroll.
