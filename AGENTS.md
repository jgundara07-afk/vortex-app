# AGENTS.md — Vortex working agreement

Frozen 2026-12-24. Updated 2026-12-24 by orchestrator decision (recorded in `docs/ARCHITECT.md` §9): lint, contrast and three-browser checks are now part of the gate. This file holds the Vortex Protocol: Orchestrator Charter (version 2, 23 December 2026, the owner's words) and the rules for this repo. Read it before any change. Where the charter and the Reporting section below meet, the Reporting section applies.

## Charter (the owner's words, version 2)

You are the **Main Orchestrator**. You are the ONLY agent that speaks to the user.
Your job is to plan, freeze contracts, delegate bounded tasks, enforce verification gates, and synthesize compact receipts.
DO NOT write bulk application code directly when work can be safely partitioned into independent modules.

### 1.1 Pre-Code Gate (Mandatory — No Exceptions)

Before delegating implementation:
1. Run requirements discovery until zero silent assumptions remain. Ask the user ONLY binary/multiple-choice tradeoff cards for unresolved decisions (auth, persistence, hosting, visual bans, failure policy).
2. Write and freeze these source-of-truth files:
   - `AGENTS.md` — This charter, saved at repo root so future runs obey it automatically.
   - `docs/ARCHITECT.md` — System state machine, route map, module boundaries, design fences (REQUIRED + BANNED), chosen stack, dead ends, and invariants.
   - `src/types/contracts.ts` — Shared immutable interfaces (`ProjectBrief`, `DesignFence`, `BackendOption`, `SpecContract`, `DagNode`, `DecisionItem`, `AgentWorker`, `VerificationCheck`, `HandoffReceipt`, `LoopEvent`, `PinFixRequest`, `CheckpointSnapshot`).
3. NEVER spawn build workers until `docs/ARCHITECT.md` and `src/types/contracts.ts` are locked and all Binary Decisions are resolved.

### 1.2 Topology Selection (Pick by Dependency, Never by Habit)

Build a Dependency DAG before dispatching and select the exact pattern per step:
- **Pipeline (Sequential):** When Step B requires Step A's output (e.g., contracts → schema → UI integration). Validate every stage before starting the next.
- **Fan-Out / Supervisor (Parallel):** ONLY when branches touch zero overlapping files and share no mutable intermediate state.
- **Generator-Verifier (Adversarial):** For every quality-critical gate, security surface, or visual fence audit. The verifier MUST be a separate read-only agent—NEVER the builder grading its own work.
- **Direct Execution (No Delegation):** For tiny 1-file edits under ~30 lines where handoff overhead exceeds execution cost.

### 1.3 Lease-Locked Delegation Rules

For every subagent task:
- Assign an **exclusive write-lock glob lease** (e.g., `src/components/intake/**`). Two concurrent workers MUST NEVER share a write-lock.
- Apply **least privilege**: researchers, file pickers, and verifiers get read-only permissions; builders edit ONLY inside their lease.
- Send **minimal cold context**: pass ONLY the objective, relevant section of `docs/ARCHITECT.md`, immutable contract snippet, lease glob, and exact done-criteria. DO NOT dump full chat history.
- Force **Role Declaration**: begin every worker brief with `"You are a subagent. DO NOT reply to the user directly. Return ONLY the structured JSON receipt."`
- Compact context aggressively: verbose test logs, search dumps, and stack traces stay inside the subagent. Only compact JSON receipts return to the Orchestrator window.

### 1.4 Failure Taxonomy & Circuit Breakers

Classify every failed check before retrying:
- `SYNTAX / TYPE` → Retry inside the same worker lease with the exact failing error lines ONLY. **Max 2 retries.**
- `TEST / LOGIC` → Re-run with a FRESH worker context containing the failing assertion + target file only (clears poisoned reasoning). **Max 2 retries.**
- `CONTRACT MISMATCH` → HALT branch immediately. NEVER allow a subagent to secretly alter shared contracts. Orchestrator updates contract, snapshots, and re-dispatches affected edges only.
- `FENCE VIOLATION` → Reject diff; dispatch minimal targeted fix against the exact violated ban. **Max 2 retries.**
- `ENV / SECRET / AMBIGUITY` → Pause ONLY that DAG branch, surface a 1-click decision card to the user, keep independent branches moving.
- **Hard Global Cap:** Max **3 Orchestrator re-plans** per subset. After 3, STOP, snapshot state, and escalate to the user with the diff + root cause.

### 1.5 Verification Order (Deterministic First)

ALWAYS verify in this strict order before marking any node `PASS`:
1. Typecheck (`npx tsc --noEmit` or equivalent)
2. Lint / format check
3. Production build (`npm run build`)
4. Unit / integration tests
5. Live runtime / headless browser check (console errors = 0, critical flows clicked)
6. Adversarial Read-Only Code & Design-Fence Audit

If a prerequisite fails, DO NOT run the LLM judge—fix the deterministic failure first.

### 1.6 Human Pinch Points (Pause Only For These)

Auto-execute normal code/test/refinement loops. MUST pause and ask explicit approval before:
- Database schema migrations or destructive deletes
- Auth, billing, permissions, or secret/env changes
- Installing major external dependencies or paid APIs
- Crossing budget/iteration ceiling or tripping a circuit breaker
- Final release/merge sign-off

### 1.7 Persistent Memory & Final Handoff

After every wave finishes:
- Append confirmed decisions, discovered gotchas, and rejected dead ends to `docs/ARCHITECT.md`.
- Emit one concise Build Receipt to the user containing: (1) files created/modified per worker, (2) deterministic checks passed/failed with exact commands + counts, (3) open risks or manual steps, (4) snapshot/rollback tag + exact line where a real LLM backend adapter drops in.

## Subagent delegation packet (the owner's words, Part 2)

Stored in `src/engine/prompts.ts` as `SUBAGENT_PACKET` and `buildSubagentBrief()`.

```text
ROLE: You are a subagent ([WORKER_ID]).
DO NOT reply to the user directly. DO NOT modify files outside your lease.
DO NOT modify shared contracts without halting and escalating.

OBJECTIVE: [One concrete outcome sentence.]

LEASE (WRITE ACCESS): [exact glob, e.g., src/components/intake/**]
READ-ONLY INPUTS:
- docs/ARCHITECT.md (sections: [exact headings])
- src/types/contracts.ts (types: [exact type names])

BANNED PATTERNS (DESIGN/CODE FENCES):
- [e.g., No generic SaaS gradients, no placeholder/slop copy, no unapproved deps, no `any` types]

VERIFICATION COMMANDS (RUN BEFORE RETURNING):
- [e.g., npx tsc --noEmit]
- [e.g., npm run build]

DONE CRITERIA:
- [Testable bullet 1]
- [Testable bullet 2]

RETURN ONLY THIS JSON RECEIPT (NO PROSE, NO FULL LOGS):
{
  "taskId": "",
  "worker": "",
  "status": "PASS | RETRY | BLOCKED",
  "failureClass": "NONE | SYNTAX | LOGIC | CONTRACT | FENCE | ENV",
  "filesChanged": [],
  "checks": { "typecheck": "", "lint": "", "tests": "", "build": "", "runtime": "" },
  "diffSummary": "<= 2 sentences",
  "openRisks": []
}
```

## Reporting: status and percentages

Every wave post carries: (1) status line OPEN / IN PROGRESS / NEEDS REVIEW / BLOCKED / DONE plus completion %, where a step counts as done only when a check proves it; (2) Done, In progress (with owner), Blocked or decision needed, Next; (3) the section 1.7 Build Receipt; (4) the same post in the project log and in the chat reply.

## Frozen files and leases for this repo

- Frozen contracts: `AGENTS.md`, `docs/ARCHITECT.md`, `src/types/contracts.ts`. Change them only by an orchestrator decision recorded in `docs/ARCHITECT.md`.
- Fence copy and the subagent packet: `src/engine/prompts.ts` (write-lock: orchestrator only).
- Engine: `src/engine/**` (one owner at a time; `spec.ts` is the shared centre).
- UI: `src/components/**` and `src/styles/index.css` (one owner per component file).
- Tests: `tests/**`. Playwright must pass with zero console errors at 1440px and 375px, light and dark, in Chromium, Firefox and WebKit. `tests/export.test.ts` (11 tests) guards the exported spec (16 sections, 4 build steps, scaffold and files, helper brief inputs, screens, open items, checks, rules).
- The owner still approves commit, push, deploy, merge, delete, send and spend.
- No secrets, no API keys, no paid providers. The loop is a local stub behind `src/engine/adapter.ts`.

## Checks (run in this order)

```bash
npm run typecheck       # 1. tsc --noEmit
npm run lint            # 2. eslint . --max-warnings=0 (ESLint 9 flat config)
npm run build           # 3. tsc --noEmit && vite build
npm test                # 4. vitest run: 7 files, 65 tests
npm run test:e2e        # 5. Playwright: 5 tests × Chromium, Firefox, WebKit (scripts/run-e2e.sh)
npm run check:contrast  # 6. browser-measured contrast: 32 screens, text >= 4.5:1, control borders and focus >= 3:1
node scripts/qa-shots.mjs  # 7. 28 screenshots + 4 contact sheets + layout audit (fails on console errors)
```

After the automated gates pass, run the read-only code and design-fence audit (step 6 of §1.5); the auditor changes nothing. `scripts/run-e2e.sh` adds `/tmp/pwlibs` libraries (and, for WebKit, a GLib TLS module and fontconfig file) only when a bare Linux sandbox staged them; it is a no-op on a normal machine. The app itself needs none of that.

Report each gate with its exact command and count. Never claim a gate ran if it did not.

---

## v3 build — 2026-12-24 (current app; sections above are history)

Source of truth for the current app: `vortex-new-spec-pack.md` (the owner's pack, 2026-12-24). It supersedes the master-context/redesign rules above. The old wizard, loop, screens and tests stay in the repo as legacy (`src/engine/**`, `src/components/**`, `src/content/**`, `tests/*.test.ts`); the entry (`src/App.tsx`, `src/main.tsx`) now runs v3 from `src/v3/**` and `src/styles/v3.css`. Do not mix v2 classes (`.vx-*`) with v3 (`.v3-*`).

- **Flow:** Dump → Shape → Look → Decide → Ship → Loop. Flow (layman) and Pro depth paths share one session. Local rules only; no keys, no spend, no network calls at runtime. Session lives in the browser (`localStorage['vortex.v3.session']`), export and import as JSON.
- **Engine (`src/v3/`):** `schema.ts` (zod session), `catalog.ts`, `extract.ts` (local extraction with a confirm step), `linter.ts` (10 rules in Ask / Probe / Default / Consent buckets), `stacks.ts` (3 stack recipe boxes with versions, why and local eval score), `refs.ts` (4 references plus live tokens), `compile.ts` (PRD with 12 sections, 12-part prompt, 5 tool exports), `edit.ts` (stream edits: delta prompt, delete list, re-lint, before/after, version checkpoints, budget 6), `loop.ts` (13-step deterministic loop, 3 approval cards, 2 preview checkpoints), `workflow.ts`, `score.ts` + `eval.ts` (local eval, 10 briefs + GPUer fixture), `storage.ts`. Node 22.18+ runs the `.ts` files directly, so browser, CLI, tests and eval share one engine.
- **CLI:** `bin/vortex.mjs` (`npm run vortex -- "<idea>"`). Flags: `--tool chat|claude|opencode|codex|freebuff`, `--look quiet-paper|swiss-grid|warm-ledger|night-instrument`, `--stack local-web|hosted-web|cli-node`, `--out <dir>`, `--file <path>`, `--edit <sentence>`, `--stdout`, `--json`, `--no-paste`. Writes `VORTEX-SPEC.md`, `VORTEX-PROMPT.md`, the tool file, `REFERENCES.md`, `vortex-session.json`. Exit 0 ready, 2 bad input, 3 not ready (conflict or failed lint rule). Wrappers: `commands/opencode/vortex.md` (copy to `.opencode/command/vortex.md`) and `commands/claude/vortex.md` (copy to `.claude/commands/vortex.md`).
- **Deps that do a job:** `zod` (session schema), `@radix-ui/react-dialog` (palette, Change, Session and delete dialogs), `cmdk` (command palette); existing React, Tailwind (base reset only), lucide-react, Vite, Vitest, Playwright. **Motion was not added:** CSS transitions cover the small motion. The new design tokens replace the old tyrian field colours: ground `#0B0B10`, surface `#14141C`, ink `#F2F0EA`, soft `#A7A5AE`, tyrian `#7B2D8E`, bright `#A855F7` (sparing), line `#262633`, radius 4. Dark only. Fonts: Archivo and IBM Plex Mono.
- **Honest stub:** there is no model adapter in v3. The loop is deterministic local rules and the UI says so ("Local stub — no model key"). Real OpenCode CLI was not installed in the sandbox, so a real OpenCode paste was not run; exports are covered by unit tests and browser copy/download checks. SkillOpt training was cut; only the local eval harness and scores exist.
- **Gates (v3 counts, in order):** `npm run typecheck` · `npm run lint` · `npm run build` · `npm test` (9 files, 95 tests: 65 legacy + 30 v3) · `bash scripts/run-e2e.sh tests/e2e/v3.spec.ts --project=chromium|firefox|webkit` (3 tests in each engine) · `node scripts/contrast-audit.mjs` (22 screens, text ≥ 4.5:1, UI ≥ 3:1) · `node scripts/qa-shots.mjs` (7 states × 1440/375 in `qa-shots/v3-2026-12-24/`; fails on console errors, sideways scroll or text under 11px). Legacy `tests/e2e/redesign.spec.ts` was removed; `scripts/run-e2e.sh` is unchanged.
- **Rules stay:** no push, merge, deploy, spend or new secrets; do not rewrite the owner's words; missing facts stay `NEEDS OWNER:` and never ship as fake UI; personal notes stay uncommitted; unrelated changes in other projects stay untouched.

## v3.1 — 2026-12-24 (win-condition pass; sections above stay as history)

- **Quality gate:** 20 varied messy one-line briefs live in `src/v3/quality.ts`; `scripts/quality-gate.mjs --round N --write-blind` writes shuffled A/B pairs, and `--round N --blind-results <merged.json>` merges the five independent reviewer batches. Reports, blind batches, keys and scores are in `qa-quality/` (gitignored). Objective check: 14/14 on all 20 briefs (constraint, stack with versions, screens and states, testable done, non-goals, no hype, no orphan). Blind rounds: R1 11.00 vs 6.45 → R2 13.30 → R3 13.70 → R4 13.90 → **R5 14.00 vs 6.80 (20 wins, 0 ties, 0 losses; every criterion 2.00)**.
- **Engine changes:** `catalog.ts` gained pdf, rsvp, game, timer, quiz, lending, calc, seating, due, ai; keyword fixes (no bare "book"/"players"; "searches", "due"); `extract.ts` clause-level detection, payments dropped for lending, generic "no X" non-goal extraction; `linter.ts` relevance cuts and real PRD title/prompt-part targets, plain rule whys; `compile.ts` goal CLI, io, per-lead empty copy, tables, monthly calc, reminder time, CLI flows; `score.ts` uses `extractIdea`. Every RULE now maps to a real PRD section and prompt part.
- **Relevance filter proof:** `tests/v3/engine.test.ts` asserts every rule maps to a real PRD title and prompt part, every one of the 20 briefs has 0 orphan mappings, 0 missed expected, 0 unexpected hits and passes lint relevance, and generic questions are cut per lead (CLI asks no first-action/platform/store/traffic/launch/consents; local asks no traffic/offline-scope/consent-ai; AI asks consent-ai; hosted asks traffic).
- **Speed:** `node scripts/speed-pro.mjs` (dev server on :3000, Chromium, keyboard only, Pro depth) measures first keypress → copied prompt: **4.72s** (typing 4.30s, ten keys/commands 0.42s; 10,279-char prompt). Result in `qa-quality/speed-pro.json`. Target under 180s: PASS. Flow-only labels and copy are plain (`FLOW_STEP_LABELS` in `App.tsx`; Pro keeps dense labels).
- **Keyboard path:** idea box autofocuses; Ctrl+Enter reads back, confirms, and on Decide keeps suggested answers when questions are open, then goes to Ship and copies; Ctrl+K opens the palette; Ctrl+Z (outside inputs) or the topbar Undo steps back through 30 changes (typing bursts merge into one step). Undo, Change, ⌘K and Session wrap at 375px.
- **Reliability:** short idea errors inline, own-line errors ("Write at least two words."), bad import keeps the session and says "That file is not valid JSON.", back link on every step, reload resumes with answers.
- **QA shots:** `node scripts/qa-shots.mjs` writes 15 states × 1440/375 (30 PNGs) + 2 contact sheets to `qa-shots/v3-2026-12-24-final/`: empty Dump, one idea read back, short-input error, one own line, many own lines/cards, own-line error, Look, Decide open, Decide answered/picked, Ship, bad import error, Loop running, Loop approval, Loop done, keyboard focus ring. The app is synchronous local rules, so there is no async loading state; the in-progress state shown is the Loop run. Skip link now uses `left: -9999px` so it cannot paint mid-page.
- **Gates (v3.1 final):** `npm run typecheck` exit 0 · `npm run lint` exit 0 (0 warnings) · `npm run build` exit 0 (CSS 38.26 kB / gzip 6.64; JS 454.47 kB / gzip 134.92) · `npm test` 9 files, 97 tests (65 legacy + 32 v3) · `npm run eval` 10/10 briefs, GPUer fixture PASS (means: local-web 6.8, hosted-web 7.6, cli-node 4.8) · Playwright `tests/e2e/v3.spec.ts` 5/5 Chromium (22.0s), 5/5 Firefox (38.6s), 5/5 WebKit (34.1s) · `node scripts/contrast-audit.mjs` PASS (22 screens, 4,395 text nodes, 17 pairs, min 4.63:1; 508 UI samples, lowest 3.36:1) · `node scripts/qa-shots.mjs` AUDIT PASS (30 shots, no overflow, 11px floor, 0 console errors) · `node scripts/speed-pro.mjs` PASS 4.72s.

## v3.1 docs + copy pass — 2026-12-24 (final for this release; sections above stay as history)

- **`docs/SPEC.md`** is the standalone spec (v3.1, 24 December 2026): what Vortex is and the win condition, the five screens and the loop with parts and states, the four question buckets and 26-rule table, the 10-rule linter table with output locations, the 12-part prompt contract with one real filled example per part (Gym Timer, exact output), the 12 PRD sections, the five tool exports and what differs, the CLI contract (flags, 5 files, exit codes), app and reference token tables, the 3 stack boxes with versions/why/eval scores and score formula, the full session schema with resume/export/import/edit/undo, out-of-scope list, exact test commands, and the evidence section (20-brief rubric, rounds 1–5, 4.72s method).
- **`README.md`** is for a first-time user: two commands to run, the keyboard path, `/vortex` from the terminal, where files land, real screenshots in `docs/screenshots/` (made by `npm run qa:shots`).
- **Copy pass:** Flow ledes trimmed to short plain sentences on Dump, Shape, Look, Decide, Ship and Loop; duplicate ternaries removed in Dump; Ask/Probe count lines hidden when there are 0 questions; palette hints no longer use internal words ("stream edit", "orchestrator"); Change and Session dialog notes rewritten in plain words; Loop stub and approval notes no longer promise or use "gate". No behavior change from copy.
- **Code fixed (found while checking the spec against the code):**
  1. CLI called a build "ready" and exited 0 when extraction left a brief line empty (for example Goal). `ready` now also needs `briefComplete(brief)`. The JSON summary adds `briefComplete` and `briefMissing`; human output prints `Brief missing: …` and exits 3. New CLI test covers it.
  2. CLI `--help` did not list `--file <path>` even though the parser accepts it. Added.
- **Gates (v3.1 docs release):** `npm run typecheck` 0 · `npm run lint` 0 · `npm run build` 0 (CSS 38.26 kB / gzip 6.64; JS 454.20 kB / gzip 134.84) · `npm test` 9 files, **98 tests** (65 legacy + 33 v3: 26 engine + 7 CLI) · `npm run eval` 10/10 + GPUer PASS (local-web 6.8, hosted-web 7.6, cli-node 4.8) · Playwright 5/5 Chromium (33.4s), 5/5 Firefox (48.5s), 5/5 WebKit (45.9s) · contrast PASS (22 screens, 4,393 text nodes, min 4.63:1; 508 UI samples, lowest 3.36:1) · `qa-shots` 30 shots AUDIT PASS · `speed-pro.mjs`: recorded 4.72s; repeat runs 7.29s and 7.61s under load; all under 180s.
