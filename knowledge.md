# VORTEX — knowledge

Last updated: 2026-12-24 · branch `redesign/simple-wizard` · base commit `6a4c121` · legacy workbench UI kept on `main`.

## What this is

VORTEX helps a non-technical person turn a rough idea into a complete product spec and first-build architecture without a long back-and-forth. A person answers ten plain-English screens (or pastes a messy idea or brief on step one), checks the build ticket, watches a seven-helper loop write the spec, and leaves with one markdown file any coding tool can follow.

This branch is a plain-English redesign of the app. Stack: React 18 + TypeScript + Vite, lucide-react icons, Tailwind base reset only (product CSS is `src/styles/index.css`), ESLint 9 for lint, Vitest for unit tests, Playwright for browser tests. No backend, no accounts, no app API calls, no model calls. The loop is a local stub behind `src/engine/adapter.ts`. The only outside request is the Google Fonts stylesheet in `index.html`; if it is blocked, the CSS font stacks take over and the app still works.

Read first: [`AGENTS.md`](AGENTS.md) (charter v2), [`docs/ARCHITECT.md`](docs/ARCHITECT.md) (architecture, fences, decisions), [`DESIGN.md`](DESIGN.md) (tokens and numbers).

## Run it

```bash
npm ci
npm run dev            # http://localhost:3000
npm run typecheck      # tsc --noEmit
npm run lint           # eslint . --max-warnings=0
npm run build          # typecheck + vite build
npm test               # vitest: 7 files, 65 tests
npm run test:e2e       # Playwright: 5 tests × Chromium, Firefox, WebKit (about 2 min per engine)
npm run test:e2e:chromium   # one engine: chromium | firefox | webkit
npm run check:contrast # measured contrast audit on 8 states × 2 themes × 2 viewports (32 screens)
node scripts/qa-shots.mjs   # 28 screenshots + 4 contact sheets + layout audit (needs the dev server)
```

- Lint: ESLint 9 flat config (`eslint.config.js`) with `@eslint/js` recommended, `typescript-eslint` recommended and `react-hooks` recommended rules; 0 warnings allowed.
- Sandbox note: `scripts/run-e2e.sh` adds `/tmp/pwlibs` libraries, a fontconfig file, Mesa software-driver variables for WebKit and a GLib TLS module directory if they exist. It also symlinks the staged libraries into Playwright's WebKit wrapper `sys/lib` folder. All of this is needed only in a bare Linux sandbox; it is not an app requirement, and every block is skipped when `/tmp/pwlibs` is absent.
- The contrast audit and screenshot script include the same small library shim for `/tmp/pwlibs`, so `npm run check:contrast` works in the sandbox without extra exports.

## How it works

### Wizard (10 steps, one question per screen)

1. **Name** — project name. Below it, **Quick start**: paste a rough idea or upload a `.md`/`.txt` brief, and `parseIntake()` (local rules, max 20,000 chars) fills name, look, purpose, audience, must-haves, never, done and build options, then jumps to the next unfinished step or the review ticket.
2. **Look** — one of four references: Quiet paper, Swiss grid, Warm ledger, Night instrument (`src/content/references.ts`). Each has palette, type sizes, shape, grain, button rules, a never list, source links and a suggested tag from `suggestReference()`. Copy notes that live Mobbin/GitHub/web search needs a model key.
3. **Purpose** — one or two sentences; three “Try one” examples fill purpose, audience and done together.
4. **Audience** — who it is for most.
5. **Must-haves** — ten catalogue items plus custom chips.
6. **Never** — seven catalogue rules plus custom chips (optional).
7. **Done** — one checkable result.
8. **Clarify** — derived rapid yes/no questions (`src/engine/clarify.ts`), conflicts first, then questions tied to picked must-haves, then scope. Each starts on its suggested answer and shows what the answer means. Same screen: **Build options** — team pace Fast (no hand-backs), Balanced (recommended), Careful (second read-only Critic pass), each showing its real turn count for this project; plus Extra animations (off by default).
9. **House rules** — 14 rules from charter v2, all on by default.
10. **Review** — build ticket with Edit on every editable line, word count, section count, turn count, Auto estimate, “Inside the spec file” list of the 16 sections, and a Local stub notice. Then Build my spec.

State is saved to `localStorage['vortex.redesign.v1']` (view, step, answers, clarify, build, loop turnIndex/mode, theme). Bad or partial data is sanitized; an unfinished spec never opens the loop. One project at a time; no saved history.

### Loop (local stub, seven helpers)

- Helpers, in engine order: Interviewer, Reference hunter, Design researcher, Architect, Spec writer, Critic, Conflict detector (`src/engine/loop.ts`, labels in `src/content/roles.ts`).
- Each helper runs ask → work → (hand back) → verdict. Balanced and Careful keep the hand-back turn; Fast drops it. Careful adds a 4-turn second read-only Critic pass. If Critic finds a gap (Takes payments and/or any custom must-have has no screen yet), Architect gets 4 more turns to add Checkout and/or “To be named” placeholder screen(s); the architecture section is revised at fix-work; final checks unlock at the last Critic verdict.
- Turn counts: no gap Fast 21 / Balanced 28 / Careful 32; gap Fast 24 / Balanced 32 / Careful 36.
- `progressAt(plan, turnIndex)` returns percent, band word, done sections, revised sections, real markdown built so far, word count, next turn, per-helper done counts, active helper, complete.
- The side log shows one plain sentence per turn with its own percent. Auto advances on its own (first turn 700ms, then 1.6s); Manual waits for Next turn. Arrows work on the slider; at 100% it locks (labels turn `--dim`, the thumb hides). Copy and Download enable at 100%.
- **No-key state is shown in the UI:** “Local stub — no model key is connected. These N turns follow local rules, and nothing leaves this browser.” (loop), on the review ticket, and on the file screen. The loop makes no network calls; the seven helpers are local rules.

### Spec file (16 sections)

How to use this file · The short version · What it is for · Who it is for · Must-haves · What it must never do · Done looks like · Build options · Quick answers · Design references · Design direction — {name} · Architecture for the first build · Words and states · Conflicts settled · Checks before launch · House rules.

- `src/engine/spec.ts` builds the markdown from the answers, the reference pack, `src/engine/clarify.ts` and `src/engine/architecture.ts` (stack, server vs on-device choice, data table, screens and flow, files, 4-step build order, out of scope, helper brief).
- **Clean markdown:** blank line after every heading and before the flow list; no trailing spaces; balanced `text` fences; singular/plural fixes (“an expense”, “a booking”); no double periods.
- **Build order:** 4 steps (app shell → data store → screens in order → wire the checks). Each step names its owner, its `after` steps by title, a one-line summary and the exact files from “Files to create”. Every file in the list belongs to exactly one step. The app-shell step creates every scaffold file the checks call: `package.json` (scripts `dev`, `typecheck`, `lint`, `build`, `test`), `tsconfig.json`, `vite.config.ts` with the React plugin, `eslint.config.js` (flat TypeScript + React hooks + browser globals), `index.html`, `src/main.tsx`, `src/App.tsx` and `src/styles/index.css`; the Stack block lists the packages. The reference barber build therefore names 17 files, scaffold included.
- **Open items:** every unknown is marked `NEEDS OWNER: …` and repeated in one “Open items” list under “Checks before launch”: host choice and gap-plan items from the architecture plan, “list what {name} must remember” when no must-have names a stored thing, and “name and detail the screen for …” for each custom must-have. When nothing is unknown the file says “Open items: none. Every line in this spec comes from your answers.”
- **Checks before launch:** six gates in order — `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`, a browser check at 1440px and 375px in light and dark, then a separate read-only design check. Followed by must-have, never, done, selected house rule checks and open items.
- `src/engine/prompts.ts` holds the seven `WORKERS` and the owner's exact subagent packet (version 2), kept inside one fenced block with its bracketed fill-in format and valid JSON receipt. The exported spec keeps that packet format but swaps its two read-only input lines for “This spec file” and files named in the helper's lease, and its lease example points at “Files to create”, so the export never refers to Vortex's own docs or contracts. `buildSubagentBrief()` still fills the original charter packet.
- `tests/export.test.ts` (11 tests) validates 8 answer sets (hosted with gap, on-device full coverage, custom-only, admin-only, two custom must-haves, no rules, fast + animations, careful + another reference): 16 sections in order, fence balance, no template leftovers outside fences, valid build steps and file links, the scaffold scripts and packages the checks call, the exact reference file list (golden), helper-brief inputs, screen files, data table, design numbers, words and states, checks gate order, house rules, open items coverage and no stray `NEEDS OWNER:` lines.

### File handover (interop)

File name picker (VORTEX-SPEC.md, AGENTS.md, CLAUDE.md, GEMINI.md, copilot-instructions.md), Copy, Download, five tool rows with Official docs links, “or paste it in” steps, the 16-section contents read from the real markdown, “What Vortex checked” (tested / not tested cards), a stub note, and the one-project line.

- Choosing the `agents` file names both tools that read it: “For OpenAI Codex and Cursor, save the file as AGENTS.md in the project root.”
- Tested card: answers reach the finished file and every exported file passes the full check; copy and download work in Chromium, Firefox and WebKit at 1440px and 375px in light and dark; text and control borders pass a measured contrast check; all 14 house rules are written in; start over asks first.
- Not tested card: a real coding tool reading the file; real model calls (local stub, no key); a real screen reader and Safari on a Mac beyond the WebKit engine; the reader's exact tool version.

### Theme and start over

- Dark is default (`#100b10` field, `#f4eee4` text); light is warm paper (`#f6f1e8` + ink). Theme toggle in every top bar; saved in app state; start over keeps it.
- A tiny inline script in `index.html` reads the saved state before first paint and sets `data-theme`, `color-scheme`, the page background and `theme-color`, so light mode never flashes dark. `App` keeps the same attributes in sync, including the page canvas background and `theme-color` on a live toggle.
- Start over opens a confirm dialog whenever there are answers or a built spec. Eyebrow “Clear spec” or “Clear answers”; buttons “Keep it” (primary, focused) and “Start over and clear it” (ghost). Esc, backdrop click and “Keep it” cancel; confirm resets and keeps the theme.

### Accessibility and craft checks

- Every change of view or wizard step moves focus to the heading (`tabIndex={-1}`, no outline); focus returns to the opener when the confirm dialog closes; Tab stays inside the dialog.
- Mode slider is a radiogroup with roving tabindex and Arrow keys; ToggleList rows are whole-row labels with focus-visible on the drawn box; file upload label shows focus-within outline.
- `prefers-reduced-motion: reduce` removes the pulse ring and snaps packet travel; log rows and bars stop animating.
- No entrance animation on question bodies; only log rows fade up on arrival.

## File map

```
index.html                     fonts, pre-paint saved-theme script, dark ground, title
src/main.tsx                   React root + styles import
src/App.tsx                    state, persistence, theme attr, plan/progress, confirm dialog
src/types.ts                   app types
src/types/contracts.ts         frozen shared contracts (charter v2)
src/content/questions.ts       MUST_HAVES, MUST_NOTS, HOUSE_RULES (14), BUILD_PACES, examples, STEPS
src/content/references.ts      4 references + fences + suggestReference
src/content/roles.ts           map labels for the seven helpers
src/engine/prompts.ts          WORKERS, SUBAGENT_PACKET, buildSubagentBrief
src/engine/clarify.ts          buildClarify, clarifyValue, clarifySummary
src/engine/architecture.ts     planArchitecture (stack, files, 4-step build order, openItems), fileBase
src/engine/spec.ts             buildSpec, assembleSpec, specContents, fileNameFor, bands, percentFor
src/engine/loop.ts             buildLoop, progressAt, autoSecondsFor
src/engine/intake.ts           parseIntake (local rough-idea reader)
src/engine/adapter.ts          LoopAdapter + local stub (ADAPTER LINE last line)
src/engine/storage.ts          sanitize, load/save, step validity, hints
src/engine/download.ts         clipboard + download
src/styles/index.css           tokens, themes, components, responsive, reduced motion
src/components/ui.tsx          Wordmark, ThemeToggle, ConfirmDialog, QuestionHead, ToggleList, CustomAdd, StepRail
src/components/Wizard.tsx      the 10 steps
src/components/steps/*         QuickStart, LookStep, ClarifyStep, ReviewStep
src/components/LoopScreen.tsx  stage, ModeSlider, Auto timer, live region
src/components/LoopMap.tsx     SVG map (7 helpers, packet)
src/components/TurnLog.tsx     side log, meter, copy/download footer
src/components/InteropScreen.tsx  file handover + tested/not tested
eslint.config.js               ESLint 9 flat config (js, typescript-eslint, react-hooks)
scripts/run-e2e.sh             Playwright launcher + sandbox library shim (no-op on a normal machine)
scripts/contrast-audit.mjs     browser-measured contrast audit (text, all visible control occurrences, focus rings)
scripts/qa-shots.mjs           screenshots + 4 contact sheets (composed in the browser) + layout audit
tests/*.test.ts                spec, export, loop, storage, clarify, intake, prompts (65 tests)
tests/e2e/redesign.spec.ts     5 Playwright tests (run in chromium, firefox, webkit)
AGENTS.md                      charter v2 + repo leases + checks
docs/ARCHITECT.md              state machine, modules, fences, invariants, decision log
DESIGN.md                      tokens, type, layout numbers, map geometry, motion, verified list
refs/                          reference pack + selected screenshots in refs/ours/
qa-shots/final-2026-12-24/     fresh dark/light × 1440/375 screenshots (gitignored)
```

## Verified, not verified, next

Verified on 2026-12-24:

- `npm run typecheck`, `npm run lint`, `npm run build`: exit 0.
- `npm test`: 65 tests in 7 files, including 11 export-validation tests over 8 answer sets (with a golden file list for the reference barber build).
- Playwright: 5 tests per engine in Chromium, Firefox and WebKit, zero console errors, at 1440×900 and 375×812: dark copy/download at 1440 and copy + download at 375, light copy/download at 1440 and 375 (same three engines; Chromium reads the clipboard back), `copilot-instructions.md` download, theme canvas + meta, top bar inside the 20px gutter at 375, 28-turn Auto run at 375px, reduced motion, keyboard mode slider.
- `npm run check:contrast`: 32 screens, 3,860 text nodes, 50 unique text pairs, minimum 4.95:1; 172 sampled control borders and focus indicators (all visible occurrences of each control selector plus toggle, well and select focus), lowest 3.59:1, all ≥ 3:1.
- `node scripts/qa-shots.mjs`: 28 screenshots across 7 states × 2 themes × 2 viewports + 4 contact sheets composed in the browser, audit PASS; console errors, sideways scroll, text under 11px or a wrong theme fail it.
- Read-only design-fence audit against charter v2 and `DESIGN.md`, plus an independent read-only reviewer pass; the material findings from that pass are listed in `docs/ARCHITECT.md` §9 and fixed in the final commit.

Not verified / not built:

- A real coding tool reading the exported file; real model calls (no key is requested, stored or used); live reference search; live file-name checking.
- A real screen reader; Safari on a Mac beyond the Playwright WebKit engine; the reader's exact tool version; viewports other than 1440 and 375.
- Google Fonts is an external request on page load; offline it falls back to system fonts.

Next after the owner's review: push or open a PR (needs approval), then a model adapter if a provider is picked. The adapter line in `src/engine/adapter.ts` stays the single swap point.

---

# v3 — 2026-12-24 (current app; everything above describes the legacy wizard)

## What changed

The `vortex-new-spec-pack.md` pack superseded the old master brief. v3 is a new layer in `src/v3/**` (engine + UI) and `src/styles/v3.css`; `src/App.tsx` runs it. The legacy engine, components and their 65 unit tests stay in place and still pass. The old `tests/e2e/redesign.spec.ts` was removed.

- **Win condition:** a half-formed idea goes in; Vortex asks only the questions that change the build; out come a PRD, a 12-part developer prompt and five tool exports, plus a `/vortex` CLI wrapper. Local rules only: curated stacks, rule-based linter, local session store, deterministic stub loop. No keys, no spend.
- **Screens:** 01 Dump → 02 Shape → 03 Look → 04 Decide → 05 Ship → Loop. Top bar has step nav (gated), Flow/Pro depth, Change, ⌘K palette and Session (export / import / delete). Ctrl/Cmd+Enter moves on.
- **Dump:** paste an idea, pick an example (Chair & Comb, Ledger, Noteclip), or upload `.md`/`.txt`; local extraction shows four fields to confirm (name, problem, users, goal) before Shape.
- **Shape:** function cards grouped by kind (core, access, money, operations, growth, extras), add-ons and non-goals; every choice changes the spec.
- **Look:** four references (quiet-paper, swiss-grid, warm-ledger, night-instrument), optional accent from another reference, live token preview (labelled as a token mock, not a screenshot), three stack recipe boxes (local-web, hosted-web, cli-node) with pinned versions, a one-line why per library, a local eval score per brief, and a plain blocked note (for example a server-only box for a browser-only build).
- **Decide:** relevance-filtered checks appear in four buckets — Ask (questions that change the build), Probe, Default (logged, shown in one compact list), Consent (default No, plain consequence). Conflicts are settled here; Build options pick pace (fast / balanced / deep); every decision lands in the decision log.
- **Ship:** PRD (12 sections), 12-part prompt, exports for chat, Claude Code, OpenCode, Codex and Freebuff, copy and download, completeness meter (`X/10 rules pass`, open questions), full Checks tab with each of the 10 lint rules and where it maps (PRD section + prompt part).
- **Stream edits (EditPanel, on Ship and Loop):** one sentence gives a delta prompt, a delete list, a re-lint, before/after token previews, and version checkpoints; budget is 6 edits per session, versions can be reverted.
- **Loop:** deterministic local stub with 13 steps, 3 approval cards and 2 preview checkpoints, worker status list, orchestrator narration, step log and decision log. It says "Local stub — no model key". No model adapter exists.
- **Storage:** `localStorage['vortex.v3.session']` (zod-validated). Export and import session JSON; delete asks first (default button "Keep it"). One session in this browser.
- **Local eval:** `npm run eval` scores 10 briefs plus a GPUer fixture against the three stack boxes. Current means over 11 cases: local-web 5.7 (score ≥ 8 on 1/11), hosted-web 7.8 (8/11), cli-node 3.7 (2/11); 10/10 briefs pass; GPUer fixture PASS. The scores are a local rule metric, not a model benchmark.
- **SkillOpt:** cut. No training loop was built; only the eval sets and local scores exist.

## Run it

```bash
npm ci
npm run dev                 # http://localhost:3000
npm run typecheck
npm run lint
npm run build
npm test                    # vitest: 9 files, 95 tests (65 legacy + 30 v3)
npm run eval                # 10 briefs + GPUer fixture
npm run vortex -- "a booking page for my barber shop"   # CLI wrapper
bash scripts/run-e2e.sh tests/e2e/v3.spec.ts --project=chromium|firefox|webkit
node scripts/qa-shots.mjs   # 7 states × 1440/375 → qa-shots/v3-2026-12-24/
npm run check:contrast      # 22 screens
```

- **CLI:** `bin/vortex.mjs`, `bin.vortex`, Node ≥ 22.18 (runs `.ts` directly, so CLI, browser, tests and eval share `src/v3/**`). Flags: `--tool`, `--look`, `--stack`, `--out`, `--file`, `--edit`, `--stdout`, `--json`, `--no-paste`, `--help`, `--version`. Exit codes: 0 ready, 2 bad input, 3 not ready. Writes `VORTEX-SPEC.md`, `VORTEX-PROMPT.md`, the tool file, `REFERENCES.md`, `vortex-session.json`.
- **Command wrappers:** `commands/opencode/vortex.md` (copy to `.opencode/command/vortex.md`), `commands/claude/vortex.md` (copy to `.claude/commands/vortex.md`). Both call `node bin/vortex.mjs "$ARGUMENTS" --stdout` and tell the tool to follow the prompt.

## File map (v3)

```
src/App.tsx                  v3 controller: top bar, step gating, palette, dialogs, keyboard, notices
src/styles/v3.css            dark-only tokens and all v3 components
src/v3/schema.ts            zod session schema, tool ids, pace ids
src/v3/catalog.ts           function / add-on / non-goal catalogue
src/v3/extract.ts           local idea extraction and confirmation
src/v3/linter.ts            10 rules in Ask / Probe / Default / Consent buckets
src/v3/stacks.ts            3 stack recipe boxes with versions, why, eval score
src/v3/refs.ts              4 references, live tokens, contrast-safe preview resolver
src/v3/compile.ts           PRD (12 sections), 12-part prompt, 5 tool exports
src/v3/edit.ts              stream edit: delta, delete list, re-lint, versions, budget 6
src/v3/loop.ts              13-step local-stub loop, 3 approvals, 2 checkpoints
src/v3/workflow.ts          step navigation, completeness, next action
src/v3/score.ts / eval.ts   local eval harness and briefs
src/v3/storage.ts           localStorage['vortex.v3.session'], sanitise, export/import
src/v3/ui/*.tsx             Dump, Shape, Look, Decide, Ship, Loop, common, types
bin/vortex.mjs              CLI wrapper; package.json bin.vortex
commands/{opencode,claude}/vortex.md   command wrappers
scripts/eval.mjs            eval entry
scripts/qa-shots.mjs        v3 screenshots + contact sheets + audit
scripts/contrast-audit.mjs  v3 measured contrast (incl. overlays)
tests/v3/engine.test.ts     24 tests
tests/v3/cli.test.ts        6 tests
tests/e2e/v3.spec.ts        3 Playwright tests × chromium, firefox, webkit
```

## Verified on 2026-12-24 (v3)

- `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run build` exit 0 (CSS 38.24 kB / gzip 6.65, JS 426.09 kB / gzip 125.33).
- `npm test`: 9 files, 95 tests pass (65 legacy + 30 v3).
- `npm run eval`: 10/10 briefs pass; GPUer fixture PASS.
- Playwright: 3/3 Chromium, 3/3 Firefox, 3/3 WebKit — full path, 375px path, design law (tokens, fonts, no placeholder text, no gradients or blur, file upload, keyboard). Zero console errors.
- Contrast: 22 screens, 4,307 text nodes, 17 unique pairs, minimum 4.63:1; 484 UI samples, lowest 3.36:1, all ≥ 3:1.
- QA: 14 screenshots (7 states × 1440/375) plus 2 contact sheets in `qa-shots/v3-2026-12-24/`; AUDIT PASS (no overflow, 11px floor, 0 console errors).

## Not built / not verified

- Real model adapter: none. The loop is an honest deterministic stub.
- Real OpenCode CLI paste: not run; the binary is not installed in this sandbox. Export text and CLI files are tested; the browser copy/download path is tested in all three engines.
- SkillOpt layer: cut on purpose.
- Motion library: not installed; CSS transitions only.
- Real screen reader; Safari on macOS beyond WebKit; viewports other than 1440 and 375.

## Verified on 2026-12-24 (v3.1 win-condition pass)

- `npm run typecheck` exit 0; `npm run lint` exit 0 (0 warnings); `npm run build` exit 0 (CSS 38.26 kB / gzip 6.64, JS 454.47 kB / gzip 134.92).
- `npm test`: 9 files, 97 tests pass (65 legacy + 32 v3).
- `npm run eval`: 10/10 briefs pass; GPUer fixture PASS; stack means local-web 6.8, hosted-web 7.6, cli-node 4.8.
- Quality gate: objective 14.00/14 × 20 briefs, 0 orphan mappings, 0 missed, 0 unexpected. Blind reviewers: R1 11.00 vs 6.45, R2 13.30 vs 6.45, R3 13.70 vs 6.70, R4 13.90 vs 6.60, R5 14.00 vs 6.80 (20 wins, 0 ties, 0 losses; every criterion 2.00).
- Speed: Pro depth, keyboard only, first keypress → copied prompt 4.72s (`scripts/speed-pro.mjs`; typing 4.30s, 199 chars typed at 0ms scripted delay).
- Playwright: 5/5 Chromium (22.0s), 5/5 Firefox (38.6s), 5/5 WebKit (34.1s) — full path, 375px path, design law, keyboard-only path, reliability (errors, undo, back, bad import, reload resume). Zero console errors.
- Contrast: 22 screens, 4,395 text nodes, 17 unique pairs, min 4.63:1; 508 UI samples, lowest 3.36:1, all ≥ 3:1.
- QA: 30 screenshots (15 states × 1440/375) + 2 contact sheets in `qa-shots/v3-2026-12-24-final/`; AUDIT PASS.
- Not re-verified after v3.1 edits: none of the gates above; see "Not built / not verified" below for standing limits (no model adapter, no real OpenCode CLI run, SkillOpt cut, real screen reader, Safari on macOS, other viewports).

## Verified on 2026-12-24 (v3.1 docs + copy pass, final)

- `docs/SPEC.md` (v3.1) and `README.md` written and checked line by line against the code.
- Code fixes from that check: CLI readiness now requires a complete brief (exit 3 with `Brief missing: …`), plus `briefComplete`/`briefMissing` in `--json`; `--file` added to CLI help. New CLI test added.
- UI copy edits: Flow ledes and notes on all six steps, Dump cleanup, Ask/Probe count lines hidden at 0, palette hints, Change/Session notes, Loop stub and approval note.
- `npm run typecheck` 0; `npm run lint` 0; `npm run build` 0 (CSS 38.26 kB / gzip 6.64, JS 454.20 kB / gzip 134.84).
- `npm test`: 9 files, 98 tests (65 legacy + 33 v3: 26 engine + 7 CLI).
- `npm run eval`: 10/10 briefs pass; GPUer fixture PASS; means local-web 6.8, hosted-web 7.6, cli-node 4.8.
- Playwright: 5/5 Chromium (33.4s), 5/5 Firefox (48.5s), 5/5 WebKit (45.9s).
- Contrast: PASS — 22 screens, 4,393 text nodes, min 4.63:1; 508 UI samples, lowest 3.36:1.
- QA shots: 30 images + 2 sheets regenerated in `qa-shots/v3-2026-12-24-final/`, AUDIT PASS.
- Speed: recorded run 4.72s (typing 4.30s); repeat runs on the busy machine 7.29s and 7.61s (typing dominates). All under 180s. `qa-quality/speed-pro.json` holds the latest run.
- Quality gate unchanged: objective 14.00 vs 5.95; blind R5 14.00 vs 6.80, 20 wins, 0 losses.
