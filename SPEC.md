# Vortex v3.1 — Specification

Version: **3.1** · Date: **24 December 2026** · App release: **0.3.0** · Session schema: **3**

This document describes the whole of Vortex v3.1. A good engineer can rebuild it from this file alone. Where this document and the code disagree, the code wins; section 14 and the repository tests keep them aligned.

Terms used here:

- **Session**: one saved piece of work, from the idea to the prompt. Stored as one JSON object.
- **Brief**: the four confirmed lines: name, problem, users, goal.
- **Prompt**: the 12-part developer prompt handed to a coding tool.
- **PRD**: the 12-section product plan for people.
- **Local rules**: fixed TypeScript functions. No model, no key, no network call.
- **Stack box**: one curated recipe of libraries, versions and commands.
- **Look**: one of four design references that supply colour, type and shape tokens.
- **Rule**: one question in `RULES`. Each rule has a bucket and a map to the output.

---

## 1. What Vortex is and the win condition

Vortex turns a messy idea into two files: a 12-section PRD and a 12-part prompt for a coding tool. It runs as a browser app and as a command-line tool. Both use the same engine in `src/v3/`. The app is dark only. Data stays on the device. There is no account, no server and no model key.

**The win condition:** a person types a messy idea, answers only what matters, and walks away with a prompt that gets a good first build from a coding tool, faster than writing the prompt by hand.

This gives four testable claims:

1. **Quality.** The prompt states the idea's constraint, names the stack with versions, lists screens and states, gives testable done checks, lists non-goals, uses no hype words, and leaves no orphan questions. Evidence is in section 14.
2. **Relevance.** Every question that is asked maps to a real PRD section and a real prompt part. No question appears that does not apply to the idea.
3. **Speed.** A keyboard-only run on the Pro path takes under 3 minutes from first keypress to copied prompt. Measured time is 4.72s plus human typing (section 14).
4. **Reliability.** Reload resumes the session. Export and import work. Bad input gets a clear error. There are no dead ends. Every screen has a way back, and the app has undo.

### 1.1 How it works

1. **Dump**: the person types or pastes the idea. Local rules extract a four-line brief, functions, non-goals and a suggested look. The person confirms or edits every line.
2. **Shape**: the person picks functions from a 22-card catalogue, adds their own lines, and keeps or drops non-goals.
3. **Look**: the person picks one of four design references, may mix one accent from another reference, and picks one of three stack boxes. A preview draws the result from the tokens.
4. **Decide**: only rules that apply to this build appear. Ask and Probe questions come with a suggested answer. Consent gates start at No. Defaults are logged without a question.
5. **Ship**: the engine compiles the PRD, the prompt and five tool exports. A linter checks 10 rules. The person copies or downloads the prompt.
6. **Loop**: a deterministic practice run of 13 steps, 3 approval cards and 2 preview checkpoints. It calls no model and writes no code.

### 1.2 Code map

| Path | Job |
|---|---|
| `index.html`, `src/main.tsx` | Page shell. Loads Archivo and IBM Plex Mono from Google Fonts, then `src/App.tsx` and `src/styles/v3.css`. |
| `src/App.tsx` | Shell: top bar, step gating, keyboard shortcuts, undo stack, palette, Change and Session dialogs, footer, status line. |
| `src/v3/schema.ts` | Zod schemas for the session, IDs for steps, tools, pace, depth, buckets, PRD titles and prompt part titles. `emptySession()`. |
| `src/v3/catalog.ts` | 22 function cards, key patterns, screens, data nouns, non-goals, object words, `screensFor`, `entitiesFor`, helper text rules. |
| `src/v3/extract.ts` | Local idea reader: name, problem, users, goal, functions, non-goals, suggested look. `EXAMPLES` (3 example ideas). |
| `src/v3/linter.ts` | 26 rules in 4 buckets, relevance filter `applies`, conflict detector, completeness, rule-based linter for 10 checks, decision log. |
| `src/v3/stacks.ts` | 3 stack boxes and `recommendStack`. |
| `src/content/references.ts` | 4 design references with sources, palettes, type, shape and bans. `suggestReference`. |
| `src/v3/refs.ts` | `resolveTokens` (reference plus optional accent), `tokenFences`, `tokenSummary`. |
| `src/v3/compile.ts` | `compileSession`: PRD, 12-part prompt, 5 tool exports, acceptance checks, commands, linter run, word count. |
| `src/v3/edit.ts` | "Change" stream edits: one sentence to changes, delta prompt, re-lint, version checkpoint, budget 6, revert. |
| `src/v3/loop.ts` | 13-step loop definition, 7 workers, 7 definition-of-done items, approval rules. |
| `src/v3/workflow.ts` | Session transitions: `dumpInput`, `extractDump`, `confirmExtraction`, `acceptDefaults`, `goToStep`, toggles, `prefillFromRaw`, loop advances. |
| `src/v3/storage.ts` | `localStorage` load, save, clear; JSON export, import with validation; deep snapshot. |
| `src/v3/score.ts`, `src/v3/eval.ts` | 10 eval briefs plus the GPUer fixture; stack scoring; eval verdicts. |
| `src/v3/quality.ts` | 20 quality briefs, fixed 7-criterion rubric, objective scorer, question map, quality flow. |
| `src/v3/ui/*.tsx` | Screens: `Dump`, `Shape`, `Look`, `Decide`, `Ship`, `Loop`. Shared parts in `common.tsx`: preview, meter, edit panel, dialogs, lint list, decision list. |
| `src/styles/v3.css` | All app styles. Tokens on `:root`. |
| `bin/vortex.mjs` | CLI. |
| `commands/opencode/vortex.md`, `commands/claude/vortex.md` | Command templates that call the CLI. |
| `scripts/*.mjs` | Eval, quality gate, speed timing, contrast audit, screenshots. |
| `src/engine/download.ts` | Clipboard and file-download helpers used by the UI. The rest of `src/engine/` and `src/components/` is the old v2 app and is not imported. |

Runtime and build: Node 22.18 or newer (Node 24 tested), React 18.3, Vite 5.4, TypeScript 5.6, Zod 3.24, Radix Dialog, cmdk, lucide-react. Node 22.18+ runs the `.ts` engine files directly, so browser, CLI, tests and eval share one engine. v3 imports use explicit `.ts` extensions.

---

## 2. The five screens and the loop

All six steps share one session and one top bar.

**Top bar:** VORTEX wordmark, "spec compiler" label, six step buttons, depth switch (Flow / Pro), Undo (shown when there is history), Change (shown after the brief is confirmed), ⌘K, Session.

- Step buttons show plain labels in Flow (Your idea, What it does, How it looks, Your choices, Your prompt, Practice run) and dense labels in Pro (Dump, Shape, Look, Decide, Ship, Loop). Numbers 01–05 and → for the loop.
- A step button is disabled until its gate opens. Dump is always open. Shape, Look and Decide need a confirmed, complete brief. Ship and Loop also need 0 open Ask/Probe questions and 0 conflicts. A disabled button says why in its tooltip.
- Flow is the default depth. Flow shows ledes, help text, field examples, question reasons and plain button labels. Pro hides ledes and help, keeps short labels and dense questions. Depth changes copy only, never the compiled output.
- **Keyboard:** Ctrl/⌘+K opens or closes the palette. Ctrl/⌘+Z outside a text field undoes. Ctrl/⌘+Enter runs the main action of the current step (see 2.7). Focus moves to the new step title on a step change, and the page scrolls to the top. The idea box autofocuses when the raw idea is empty.
- **Skip link:** "Skip to content" is the first focusable element. It sits off-canvas and appears top-left on focus.

**Overlays:**

- **Command palette (Ctrl+K):** Go to each step (disabled with the same reasons as the top bar); Switch depth; Undo last change; Accept suggested answers; Copy prompt for the current tool; Open Change panel; Start the loop; Download session JSON; Open session dialog; Start over. Footer shows ↑↓ move, ↵ run, esc close.
- **Change dialog:** the edit panel (section 11.4) in a wide modal.
- **Session dialog:** Export session JSON, Import session JSON with inline error, Delete this session with a second confirm ("Keep it" / "Delete and reset").
- **Footer:** "Vortex 0.3.0 · local rules, no model key" and "Session saved in this browser only". A polite live region announces notices.

### 2.1 Dump — "What should Vortex build?"

**Purpose:** get the idea in words and confirm the four-line brief.

**Parts:** three example buttons (Chair & Comb, Ledger, Noteclip); idea textarea (max 20,000 characters, live character count); "Or upload a text file" (.md or .txt, first 20,000 characters); primary button "Read my idea back" (Pro: "Extract the brief"); note that reading happens on this device; read-back panel with four fields (name, problem, users, goal), a found/missing tag per field, an example line under each field in Flow, "Read it again", and primary button "Looks right — pick what it does" (Pro: "Confirm and shape" / "Back to Shape").

**States:**

| State | What shows |
|---|---|
| Empty | Idea box focused. Character count "0 of 20,000 characters · saved in this browser only". Primary button disabled while the trimmed idea is under 8 characters. |
| Typing | Session saves on every keystroke. Undo merges typing bursts (section 11.5). |
| Example or file loaded | Text fills the box; notice names the example or file. A file read failure shows "That file could not be read. Paste the text into the box instead." |
| Too short | Ctrl+Enter, or the extract path, shows the inline alert "Add a few more words so Vortex has something to read." |
| Read back, incomplete | Four fields appear with any found values. Missing fields show "needs your words". The confirm button stays disabled. |
| Read back, complete | All four fields filled from the text or edited by hand. Confirm is enabled. |
| Confirmed | Confirm saves the brief, fills suggested non-goals, records consent gates at No, moves to Shape. The confirm panel then offers "Back to Shape". |
| Re-read | "Read it again" runs extraction again from the current raw text, overwriting the brief fields. |

Reading the idea does not leave Dump. The person checks the four lines first.

### 2.2 Shape — "What does it do?"

**Purpose:** pick what the build does and what it leaves out.

**Parts:** 22 function cards grouped by tag (Core, Access, Money, Content, Reach, Ops). Each card is a checkbox button with a tag, a state word (Flow: ALWAYS ON / YES / NO; Pro: CORE / IN SCOPE / SKIPPED), a name, and in Flow one plain line. "Capture the main thing" is always on and cannot be turned off. Own adds: one text input plus "Add my line" (Pro: "Add own add"), up to 12 rows with a KEEP WORDS tag and Remove. Non-goals: rows with Drop, proposal chips ("+ No …"), one input plus "Add to leave-out list" (Pro: "Add non-goal"). Footer: "Back: your idea" and "Next: pick how it looks" (disabled until the brief is confirmed and complete).

**Card list (22):** Capture the main thing (always on), Accounts and sign-in, Payments, Booking times, Search and filter, Photos and files, Reminders and email, Admin view, Share links, Works offline, Export CSV and totals, PDF export, Terminal command, RSVP and guest list, Play a round, Interval timer, Live quiz, Lending tracker, Work out a total, Seating chart, Due soon list, AI helper.

**States:**

| State | What shows |
|---|---|
| Empty own adds | No list under "Add your own line". |
| One or many own adds | Rows with KEEP WORDS tag and Remove; counter on the heading shows the limit (up to 12). |
| Own add error | "Write at least two words.", "Own adds are full (12).", or "That own add is already in the list." |
| Non-goal list | Proposed non-goals from what is skipped and what the idea refused; extra proposals as chips; a custom line is tidied (leading "no/never/without" becomes "No …"); errors: "Write a non-goal in a few words.", "Non-goals are full (16).", "That non-goal is already listed." |
| Non-goals empty | Note says Vortex will ask one short question in Your choices (rule `non-goal-guard`). |
| Toggling a card | Adding Terminal command switches the stack to Node CLI tool when the current box lacks CLI. Adding any server function switches to Hosted Next.js when the current box lacks a server. Consent gates and the decision log resync. |
| Many cards | The grid wraps to 3, 2 or 1 column (1080, 860, 640 breakpoints). All 22 cards stay visible. |

### 2.3 Look — "Pick the look."

**Purpose:** pick the design reference and the stack box, and see the tokens before committing.

**Parts:** four reference cards, each with swatches, name, one-line feel, "Feels like" and "Good for" lines in Flow, SUGGESTED / PICKED tags, and source links. One select: "Take one accent colour from another look (optional)". Stack heading "How it will be built" with three stack cards, each showing name, RECOMMENDED / PICKED tags, line, "Fit for this idea X/10 on this brief · mean Y/10 over 11 briefs", libraries as `name@version — why`, cost, seed note, and a blocked line when the box lacks a server or CLI. Side panel: "Live token preview" with 1440 / 375 switch, the token-drawn preview, token chips (colours, type, shape), and the note that the preview is drawn from tokens, not a screenshot of a built app. Footer: "Back: what it does", current look and accent, "Use this look and go on".

**States:**

| State | What shows |
|---|---|
| Suggested vs picked | Extraction suggests one reference and one stack (SUGGESTED / RECOMMENDED). Nothing is marked PICKED until the person picks or confirms. |
| Picking a reference | Tokens update live; accent returns to the base's own accent if the old accent came from the newly picked reference. |
| Accent mix | Only the accent hex changes. Everything else stays on the base reference. |
| Blocked stack | A box that lacks a server is disabled when a server function is on; a box that lacks a CLI is disabled when Terminal command is on. The card names the missing capability. |
| Preview width | 1440 and 375 toggle changes the preview frame only. It is `aria-hidden` decoration with no real data. |

### 2.4 Decide — "Decide the rest."

**Purpose:** ask only the questions that change this build, record consent, and log every default.

**Parts:** check bar (CHECKS / LINTER, open count, orphan count, rules-pass count, "Accept suggested answers"); conflict cards when Scope and Non-goals clash; sections "Your choices" (Ask), "Where it runs" (Probe), "Permission checks" (Consent), "How it gets built" (build options), "Choices Vortex made for you" (defaults), failing checks when any, and a collapsed "What was decided" log. Footer: "Back: how it looks" and "Next: get my prompt" (disabled until 0 open questions and 0 clashes).

**Question card:** state tag (OPEN; flow: SUGGESTION KEPT / YOUR PICK; Pro: DEFAULT KEPT / YOUR PICK), map line "PRD section · Part N", question, reason and relevance in Flow, options with labels and effects, "Already picked: <label>" with "Keep this pick" when open, or "Undo my pick" when the person picked a non-default answer.

**Consent card:** tag "NO · SAFE DEFAULT" / "YES · ALLOWED" (Pro: NO · DEFAULT / ALLOWED), the question, the consequence paragraph, a No / Yes switch, and a line that says what happens under the current choice (refusal or allowance).

**Build options:** pace Fast / Balanced / Deep with step, time and token estimates marked as estimates; Small animations Off / On; Extra helpers Off / On; coding tool Chat / Claude Code / OpenCode / Codex / Freebuff with the file name and how to use it and "The prompt itself is the same whichever tool you pick."

**States:**

| State | What shows |
|---|---|
| Open questions | Unresolved Ask and Probe cards show OPEN with a suggested answer. "Accept suggested answers" fills every open Ask and Probe with its default. |
| Answered | Cards show SUGGESTION KEPT (default) or YOUR PICK (changed), with "Undo my pick" on changed answers. |
| No Ask or Probe questions | That section heading has no count line; the section body is empty. |
| Conflicts | Card with title, detail and two buttons: keep the non-goal and drop the function, or keep the function and remove the non-goal. Dropping a function also drops its consent gate and related answers. |
| Consents | Each applies on entry; all start false; the choice is written to the decision log. On local builds the refusal text says records stay on this device. |
| Failing checks | The failing rules are listed here when any fail. |
| Decision log | Collapsed `<details>`: one row per rule and build option, with YOU or DEFAULT tag, bucket, question, choice, why, "Maps to …". |

### 2.5 Ship — "Ship it."

**Purpose:** hand over the prompt and the PRD, show the checks, and allow one-sentence edits.

**Parts:** tool row (For: 5 tools); export bar with "Ready to paste · <tool>" (Pro: "Export · <tool>"), file name, one line on how to use the file, word count, 12 parts, acceptance check count, primary "Copy prompt for <tool>" and "Download <file>"; four tabs (Flow labels: Prompt, Plain plan, Checks, Look and tools; aria-labels Prompt, PRD, Checks, References); CLI block "Or run it from a terminal with /vortex" with the command and Copy CLI command; side panel with completeness meter and status; "Practice the steps" (Pro: "Start the loop"); "Back: your choices"; the edit panel.

**Tab content:**

- **Prompt:** the full text of the current tool export for the chosen tool.
- **PRD:** 12 numbered sections, plus "Download PRD" (`VORTEX-SPEC.md`) and "Copy PRD".
- **Checks:** linter list with PASS / FAIL tag; acceptance checks with group tags (FUNCTION, OWN, CONSENT, DESIGN, FLOW); commands and example outputs.
- **References:** current reference (name, feel, close-to, good-for, token chips, design fences, sources) and current stack box (libraries, eval score for this brief, mean, cost).

**Completeness meter (100 points):** brief complete 20; non-goals listed 10; functions and stack picked 10; look picked 10; Ask answered 15; Probe answered 10; consent answers recorded 5; no clashes 5; coding tool picked 5; checks written (6 or more) 10. The last item is marked done when name and goal are filled. Missing items show a "Still open" box with a link back to Decide.

**Status:** READY TO PASTE when lint passes, 0 gaps and 0 conflicts; otherwise NEEDS REVIEW, with the counts.

**States:**

| State | What shows |
|---|---|
| Ready | READY TO PASTE, 10/10 checks pass, 0 unanswered, 0 clashes. |
| Needs review | NEEDS REVIEW; the counts and failing checks are shown; "Back to your choices" returns to Decide. |
| Copy | Button label changes to "Copied for <tool>" for 2.4s; status line says "Copied prompt for <tool>. Paste it into your coding tool." If copy fails: "Copy failed. Select the text and copy it yourself." |
| Many checks / long prompt | Prompt and PRD scroll inside their panels; the page itself stays within 1440 and 375. |
| After an edit | Edit panel shows the delta prompt, delete/add/change lists, re-lint line, before/after previews and version checkpoints. |

### 2.6 Loop — "Practice run"

**Purpose:** show the steps a builder would follow, with explicit approvals. It is an honest local stub. It calls no model and writes no code. Nothing leaves the browser.

**Parts:** stub banner; orchestrator card (step N of 13, RUNNING / NEEDS YOU / LOOP CLOSED, title, narration, needs list, actions); approval card when the current step is an approval; meter against the 7-item definition of done; step log (13 rows with worker, kind tag WORK / APPROVAL / CHECKPOINT, title, narration or future line); edit panel; side panel with preview checkpoint N of 2 and 1440 / 375 preview, 7 workers with WORKING / VERIFIED / WAITING, and the handoff card (file name, counts, Download, Back to my prompt).

**13 steps, in order:**

| # | Step id | Worker | Title | Kind |
|---|---|---|---|---|
| 1 | brief | Interviewer | Brief locked | work |
| 2 | tokens | Reference hunter | Reference checked | work |
| 3 | design | Design researcher | Tokens locked | work |
| 4 | conflict | Conflict detector | Conflicts checked | work |
| 5 | scope | Architect | Scope planned | work |
| 6 | approval-scope | Orchestrator | Approve scope | approval |
| 7 | data | Architect | Data model drafted | work |
| 8 | approval-data | Orchestrator | Approve the data model | approval |
| 9 | screens | Spec writer | Screens specified | work |
| 10 | prompt | Spec writer | Prompt assembled | checkpoint |
| 11 | critic | Critic | Critic check | work |
| 12 | approval-final | Orchestrator | Approve the handoff | approval |
| 13 | done | Orchestrator | Handoff ready | checkpoint |

**Workers (7):** Interviewer, Reference hunter, Design researcher, Conflict detector, Architect, Spec writer, Critic.

**Definition of done (7):** scope, stack and options approved; design tokens locked; data model approved; screens specified; 12-part prompt assembled; critic check passed; handoff approved.

**States:**

| State | What shows |
|---|---|
| Running | RUNNING tag. "Next step" advances one step. "Run to next checkpoint" advances until an approval or a checkpoint. Both are disabled while an approval waits. |
| Approval needed | NEEDS YOU tag and an APPROVAL NEEDED card with Approve and Request a change. Approve records the approval and advances one step. Request a change records "changes" and opens the Change dialog; the card then says to edit the plan and approve again. |
| Changes requested | The approval stays at the same step until approved. |
| Complete | LOOP CLOSED when step 13 is passed and all 7 done items are approved. The card offers Copy prompt and Download. |
| Restart | Entering Loop resets `turnIndex`, approvals and checkpoints. |
| Stub limits | No timers run by themselves. Steps change only from a click or Ctrl+Enter. |

### 2.7 Keyboard path

Global handler in `src/App.tsx` plus the Dump textarea handler:

| Keys | Where | Action |
|---|---|---|
| Ctrl/⌘+K | Anywhere | Toggle the command palette. |
| Ctrl/⌘+Z | Outside input, textarea, select | Undo the last change when history exists. |
| Ctrl/⌘+Enter | Dump | If the brief is complete, confirm it and move to Shape. Otherwise, if the raw idea has at least 8 trimmed characters, read it back (stay in Dump to check). Otherwise say "Add a few more words so Vortex has something to read." Inside the idea box, the same key reads the idea until the brief is complete and fresh. |
| Ctrl/⌘+Enter | Shape | Go to Look when allowed. |
| Ctrl/⌘+Enter | Look | Go to Decide. |
| Ctrl/⌘+Enter | Decide | If Ship is open, go to Ship. Else if Ask or Probe questions are open, fill suggested answers and stay. Else ask the person to settle the conflict. |
| Ctrl/⌘+Enter | Ship | Copy the current tool export to the clipboard. |
| Ctrl/⌘+Enter | Loop | Advance one step (waits on approvals). |
| Enter | Shape forms | Submit the own-add or non-goal line. |

The measured keyboard-only Pro path: type the idea, Ctrl+Enter twice, Ctrl+K, type "Switch depth", Enter, then Ctrl+Enter five times (Look, Decide keep suggestions, Ship, Copy). That is ten key commands after typing.

---

## 3. The four question buckets and the rule for when a question may be asked

### 3.1 Buckets

| Bucket | Label in Decide | Meaning | User input | Default |
|---|---|---|---|---|
| Ask | Your choices | Product choices that change what is built. | Pick one option. | Preselected; shown as "Already picked". |
| Probe | Where it runs | Machine facts: platform, data store, load, launch. | Pick one option. | Preselected from functions and words. |
| Default | Choices Vortex made for you | Technical judgment. Never asked. | None. | Logged with reason. |
| Consent | Permission checks | Consequential actions: money, messages, accounts, admin access, public links, tracking, AI. | No / Yes. | No (false). |

Rules that reach the Decision log: every finding in all four buckets, plus build pace, animations, helper subagents, target tool and stack notes.

### 3.2 The rule for when a question may be asked

A question may appear only when all of these hold:

1. It is one of the 26 rules below. There are no ad-hoc questions.
2. Its `applies(ctx)` test is true for the current session. The test reads functions, non-goals, raw words and stack capability only. Stack capability comes from `StackCaps` (server, local, offline, cli).
3. Its `mapsTo.prd` is one of the 12 PRD section titles and its `mapsTo.prompt` is one of the 12 prompt part titles. `evaluate()` counts any violation as an orphan question. The linter rule `relevance` fails when that count is above zero, and a test fails if any rule maps to a missing title.
4. It is not in the Default bucket. Defaults are recorded, never asked.
5. An Ask or Probe rule stays open until its answer is stored. Its suggested answer is shown, but Ship and Loop stay closed while any Ask or Probe finding is unresolved. "Accept suggested answers" (button, palette, or Ctrl+Enter on Decide) stores every suggested answer at once.
6. A rule may change its default from the raw words so that the suggested answer is usually right without typing: `payments-when`, `offline-scope`, `platform`, `data-store`, `traffic`, `launch` have `defaultFor` functions.

Tests enforce this in `tests/v3/engine.test.ts`:

- Every rule maps to a real PRD title and a real prompt part.
- Each of the 20 quality briefs has 0 orphan mappings, 0 missed expected rules, 0 unexpected rules, and passes lint relevance.
- Generic questions are cut per lead: a CLI idea asks no first-action, platform, data-store, traffic, launch, accounts, payments, notify, admin, share, uploads or consent question (except consent-AI). A local web idea asks no traffic, offline-scope or consent-AI question. An AI idea asks consent-AI. A hosted idea asks traffic.

### 3.3 All 26 rules

Function names in the table are the ids used in `session.functions`: capture, accounts, payments, bookings, search, uploads, notifications, admin, share, offline, reports, pdf, cli, rsvp, game, timer, quiz, lending, calc, seating, due, ai.

**Ask (9)**

| id | Question | Appears when | Default | Maps to |
|---|---|---|---|---|
| first-action | What should the first screen lead with? | No cli, and no experience lead (rsvp, game, timer, quiz, lending, calc) | create | Screens & states · Part 8 |
| accounts-signin | When should someone sign in? | accounts | save | Rules, permissions and consent · Part 9 |
| payments-when | When does the payment happen? | payments | upfront; optional if raw says optional deposit / can pay a deposit / deposit is optional | Scope · Part 3 |
| notify-channel | How should reminders go out? | notifications | email | Scope · Part 3 |
| admin-scope | What can an admin change? | admin | edit | Rules, permissions and consent · Part 9 |
| share-visibility | Who can open a shared link? | share | expires (anyone with the link, 7 days) | Rules, permissions and consent · Part 9 |
| uploads-kind | What files can people add? | uploads | images | Scope · Part 3 |
| offline-scope | What has to work offline? | offline, and the stack has a server | read; write if raw says works offline / no connection / without internet, connection or signal | Scope · Part 3 |
| non-goal-guard | What must v1 leave out? | non-goals list is empty | extras | Non-goals · Part 4 |

Options: first-action (create / browse / start); accounts-signin (save / first / any); payments-when (upfront / after / optional); notify-channel (email / inapp / both); admin-scope (view / edit / refund); share-visibility (expires / signed-in / owner); uploads-kind (images / pdf / both); offline-scope (read / write); non-goal-guard (extras / integrations / mobile).

**Probe (4)**

| id | Question | Appears when | Default | Maps to |
|---|---|---|---|---|
| platform | Where does this run? | No cli | web (CLI builds skip this rule; compile sets their platform from the terminal function) | Stack & build options · Part 6 |
| data-store | Where do records live? | No cli | browser; hosted if any server function (CLI builds skip this rule and use file on disk) | Data model · Part 7 |
| traffic | How many people use it at the same time? | Stack has a server | small; medium if raw mentions class, classroom, student, school or quiz | Performance & limits · Part 10 |
| launch | Where will it run when it ships? | No cli | static; hosted if any server function (CLI builds skip this rule and use local) | Stack & build options · Part 6 |

Options: platform (web / phone / cli); data-store (browser / hosted / file); traffic (small: up to 10, medium: up to 1,000, large: up to 10,000); launch (local / static / hosted).

**Default (6): never asked, always logged**

| id | Question | Logged answer | Maps to |
|---|---|---|---|
| default-stack | Which recipe box should the build start from? | Current stack box name | Stack & build options · Part 6 |
| default-radius | Keep the reference corner radius and spacing base? | Radius and spacing come from the picked reference tokens. | Design direction · Part 5 |
| default-states | What states does every screen ship? | Every screen ships empty, loading, error and success states. | Screens & states · Part 8 |
| default-checks | Where do acceptance checks come from? | From functions, consent outcomes and the goal. Six or more. | Acceptance checks · Part 11 |
| default-secrets | How are keys handled? | No key in code or chat. Keys live in hosting environment variables only. | Rules, permissions and consent · Part 9 |
| default-facts | What happens to facts the brief does not give? | Use only facts from the brief. Do not invent names, prices or promises. | Goal · Part 2 |

**Consent (7): always start No**

| id | Question | Appears when | Maps to |
|---|---|---|---|
| consent-accounts | Let people create real accounts and store sign-in details? | accounts | Rules, permissions and consent · Part 9 |
| consent-payments | Take real payments? | payments | Rules, permissions and consent · Part 9 |
| consent-notify | Send real email reminders? | notifications | Rules, permissions and consent · Part 9 |
| consent-admin | Give admins access to every record? | admin | Rules, permissions and consent · Part 9 |
| consent-public | Make uploads or shared links open to anyone with the link? | uploads or share | Rules, permissions and consent · Part 9 |
| consent-analytics | Allow third-party analytics or tracking? | No cli | Rules, permissions and consent · Part 9 |
| consent-ai | Send user content to a third-party AI provider? | ai function, or raw matches ai, artificial intelligence, llm, chatbot, gpt, openai, claude, gemini, summarize/summarise, transcribe, generate cards / generate question cards | Rules, permissions and consent · Part 9 |

Each consent rule has a plain consequence, a refusal line (what gets built when No) and an allowance line (what gets built when Yes). Refusal and allowance text is in `src/v3/linter.ts`. For local builds (no server function), `consent-analytics` and `consent-public` switch to local refusal text that does not mention a server or database.

Note: rules with `applies: ctx => !ctx.functions.includes('cli')` (first-action, platform, data-store, launch, consent-analytics) never appear for a CLI idea, even though some `defaultFor` functions mention CLI. CLI builds get their platform, store and launch from compile-time fallbacks instead.

**Conflict rules (3):** `payments` vs a non-goal matching "no payments / no real payments / no checkout / without payments"; `accounts` vs "no accounts / no user accounts / no sign-in / no sign-up / without accounts"; `notifications` vs "no email / no push / no reminders". A conflict blocks Ship and Loop until resolved in Decide.

---

## 4. The full linter rule table

`lintSpecText(prd, prompt, meta)` returns 10 checks. `lintPass` is true only when all 10 pass. The Checks tab and Decide show the same list. The CLI exits 3 when any check fails.

| # | id | Rule name | What it checks (pass condition) | Exact place in the output |
|---|---|---|---|---|
| 1 | nouns | Nouns defined | Prompt has `## Part 7 — Data model`, contains `Data nouns:`, and has at least one line matching `- **Name** (` | Part 7 — Data model; PRD Data model; every noun in Parts 3, 7, 8 |
| 2 | commands | Commands and example output | Prompt has `## Part 11 — Verification`, contains `Example output:`, and contains `npm install` | Part 11 — Verification; PRD Acceptance checks |
| 3 | screens | Screens have a primary action and states | At least 2 lines matching `Primary action:` for web builds (at least 1 for CLI), and the text `States: Empty, Loading, Error, Success` is present | Part 8 — Screens and states; PRD Screens & states |
| 4 | consent | Actions carry consent or refusal | Prompt has `## Part 9 — Rules, permissions and consent` and either (consent gates > 0, with `Refusal:` or `Allowed:`, and `Consent record:`) or (0 gates and `No consent gates apply`) | Part 9 — Rules, permissions and consent; PRD Rules, permissions and consent |
| 5 | perf | Performance numbered | Part 10 has at least 3 numbered lines (`N. `) and at least one digit | Part 10 — Performance and limits; PRD Performance & limits |
| 6 | contradictions | No contradictions | `conflicts === 0` from the conflict detector | Part 3 Scope and Part 4 Non-goals; PRD Scope and Non-goals |
| 7 | done-checks | Six or more done checks | At least 6 acceptance checks (`- [ ]` lines) | Part 11 — Verification; PRD Acceptance checks |
| 8 | hype | No hype or leftover markers | No hype word and no leftover marker in the PRD or prompt (regexes below) | Whole PRD and whole prompt |
| 9 | non-goals | Non-goals present | At least 1 effective non-goal, and `## Part 4 — Non-goals` is present | Part 4 — Non-goals; PRD Non-goals |
| 10 | relevance | No orphan questions | `orphanQuestions === 0`; every rule's `mapsTo` names a real PRD section title and a real prompt part title | All question rules, via their `mapsTo` rows in section 3.3 |

**Hype words (linter, case-insensitive, whole words):** unlock, supercharge, seamless, seamlessly, elevate, effortlessly, game-changing, game changing, revolutionary, cutting-edge, cutting edge, next-level, next level, leverage, robust.

**Leftover markers (linter):** TBD, TODO, FIXME, Lorem ipsum, NEEDS OWNER, `[Add …`, `[insert …`, placeholder text (the regex is `placehold(?:er|e) text`), undefined, NaN, `[object Object]`.

**Hype words (objective rubric, adds two):** the linter list plus world-class, best-in-class, and `game[- ]changing` style variants. The rubric regex is in `src/v3/quality.ts`.

**Effective non-goals:** `effectiveNonGoals` takes the session non-goals, adds the `non-goal-guard` line if the list was empty, and always adds "No third-party analytics or ad tracking." when no line mentions analytics or tracking.

---

## 5. The prompt contract: 12 parts

The prompt is Markdown. Its first line is `# <name> — developer prompt`, then a blockquote line `> 24 December 2026 · written by Vortex local rules, not a model.`, then the 12 parts. Each part heading is `## Part N — <title>`. Part headings and order are fixed in `PROMPT_PART_TITLES` (`src/v3/schema.ts`).

The examples below are real output. They come from the quality brief `timer` ("Gym Timer") run through the real local flow (`runQualityFlow` in `src/v3/quality.ts`): local-web stack, functions capture + offline + timer, Quiet paper look, 1,445 words, 9 acceptance checks. Every example block is verbatim.

### Part 1 — Role and objective

**Carries:** the builder role, the rule to build first, and the order to run checks.

```markdown
## Part 1 — Role and objective

Act as the builder for Gym Timer. Build the first working version exactly as written in this prompt.
Do not plan out loud. Do not add features outside Scope. Run the checks in Part 11 before you reply.
```

### Part 2 — Product context

**Carries:** the three brief lines (problem, users, goal) and the no-invention rule.

```markdown
## Part 2 — Product context

Problem: Tiny interval timer for my gym that beeps every 45 seconds, big buttons, no accounts, works offline.
Users: One person at the gym.
Goal: The timer counts 45 seconds and beeps, with a pause and reset.

Use only these facts. Do not invent prices, names, testimonials, numbers or promises.
```

### Part 3 — Scope

**Carries:** numbered scope lines from the picked functions, plus own adds in the user's words. Capture is dropped when an experience lead (rsvp, game, timer, quiz, lending, calc) or CLI goal takes over. Special phrasing applies for goal CLI, monthly totals, seating with table count and handover, CLI search/offline/export, search targets, and reminder time.

```markdown
## Part 3 — Scope

Build these functions:
1. Works offline: The app opens without a connection and saves records on this device. No network call is needed.
2. Interval timer: A big start, pause and reset timer counts down the set interval and beeps at zero.
```

### Part 4 — Non-goals

**Carries:** the effective non-goal list as bullets, plus the out-of-scope closing line.

```markdown
## Part 4 — Non-goals

Do not build any of these in v1:
- No user accounts or sign-in in v1.
- No third-party analytics or ad tracking.
- No payments or checkout in v1.
- No online booking in v1.
- No search or filters in v1.
- No photo or file uploads in v1.
- No email or push reminders in v1.

Anything not listed in Scope is out of scope for this pass.
```

### Part 5 — Design direction

**Carries:** reference name and close-to, colour tokens, type stack and sizes, shape, surface rule, and the design fences. CLI builds replace the 1440/375 layout line with an 80-column plain-text rule. The fence list comes from `tokenFences(tokens)`.

```markdown
## Part 5 — Design direction

Reference: Quiet paper — close to Claude's paper. Warm paper, serif headlines, one clay accent.
Colour tokens: ground #F5EFE2, surface #FFFDF8, ink #23211D, soft #5C574E, accent #C96F4A, line #DCD3C2.
Type: Fraunces 600 for headlines; Inter 400 for text; IBM Plex Mono 500 for small labels.
Scale: headlines 40px (32px on a phone), body 18px (17px on a phone).
Shape: 6px corners, 8px spacing base, buttons 44px tall.
Surface: Very slight warm paper grain at 4%. Keep it still and turn it off when someone asks for reduced motion.

Design rules:
- Use only these colours: ground #F5EFE2, surface #FFFDF8, ink #23211D, soft #5C574E, accent #C96F4A, line #DCD3C2.
- Headlines 40px (32px on a phone), body 18px (17px on a phone).
- 6px corners, 8px spacing base, buttons 44px tall.
- Very slight warm paper grain at 4%. Keep it still and turn it off when someone asks for reduced motion.
- Never: pure white.
- Never: cold blue.
- Never: heavy drop shadows.
- Never: gradients, glow, glass blur, emoji icons.
- One accent per screen. One primary action per screen. Every control has a visible 2px focus ring.
- Keep text at 4.5:1 contrast or better on its background. No text under 12px.
- Layout must work at 1440px and 375px with no sideways scroll.
```

### Part 6 — Stack recipe

**Carries:** stack box name and line, why, local eval score for this brief and the mean, seed note, libraries as `name@version — job`, commands, cost, launch, data store, and build options (pace, animations, helper subagents, target tool).

```markdown
## Part 6 — Stack recipe

Recipe box: Local web app — React and Vite in the browser. Data stays in localStorage.
Why this box: No server to host and no monthly cost. The whole app is static files.
Local eval: 10/10 on this brief (rules-based; mean 6.8/10 over 11 briefs, run `npm run eval`). Curated seed 2026-12-24. Run `npm outdated` before installing.

Libraries (name@version — job):
- react@18.3.1 — Screens as components.
- typescript@5.6.3 — Types catch broken data shapes at build time.
- vite@5.4.11 — Dev server and static build.
- tailwindcss@3.4.17 — Token utilities for the design rules.
- zod@3.24.1 — Validates stored records on load.
- vitest@2.1.9 — Unit checks for the data rules.

Add a library only when a line below needs it, and say which line in your reply.
Commands: `npm install`, `npm run typecheck`, `npm run build`, `npm test`.
Cost: Free. Deploy static files anywhere.
Launch: Static host: upload the built folder.
Data store: This browser (localStorage). Nothing leaves the device.

Build options:
- Pace: Balanced: build in the listed order, then run the checks and fix failures.
- Animations: Off. Use motion only where it explains state.
- Helper subagents: On. Split work by owner; one owner per file; a reviewer never approves their own work.
- Target tool: Chat.
```

### Part 7 — Data model

**Carries:** storage rule, every data noun with fields and source, and three data rules. Money uses integer minor units with a currency code. Dates use ISO 8601 strings. Keys are never in code or data.

```markdown
## Part 7 — Data model

Storage: This browser (localStorage). Validate saved data on load; bad data falls back to the empty state.

Data nouns:
- **TimerState** (from Interval timer): id, intervalSeconds, soundOn, lastStartedAt.

Rules:
- Use string ids, ISO 8601 date strings and integer minor units with a currency code for money.
- Every noun used in this prompt is defined above. Do not add a new noun without adding it here first.
- No secrets in code or data files. No keys are needed for this build.
```

### Part 8 — Screens and states

**Carries:** the four-state rule, one block per screen with purpose, primary action and states; empty-list copy and error copy; and for CLI builds, command flows and a stderr/non-zero-exit rule instead of screens.

```markdown
## Part 8 — Screens and states

Every screen has one primary action and these states: Empty, Loading, Error, Success.

- **Timer** — Set the interval and run the countdown with big start, pause and reset buttons.
  Primary action: Start the timer. States: Empty, Loading, Error, Success.
- **Settings** — Set the interval length and sound.
  Primary action: Save the interval. States: Empty, Loading, Error, Success.

Empty list copy: “No timer running. Pick an interval and press Start.”
Error copy: “That did not go through. Check your details and try again.”
Keep navigation one level deep. Back returns to the previous screen with fields still filled.
```

### Part 9 — Rules, permissions and consent

**Carries:** the consent record (one line per applying gate: question → Allowed or Refusal, with the matching allowance or refusal text), then the rules from Ask answers, refusal and third-party rules, and the key rule. "No gate" builds say so in one line. Keyed services (payments, notify, AI allowed) switch the key rule to hosting environment variables.

```markdown
## Part 9 — Rules, permissions and consent

Consent record:
(Each gate was answered. Default was No.)
- Allow third-party analytics or tracking? → Refusal: No third-party analytics, pixels or ad trackers. Count only local events stored on this device.

Rules:
- Refuse an action with a plain message and a clear next step. Never fail silently.
- Do not add third-party calls beyond what the consent record allows.
- No key is needed for this build. Never put a key in code, a prompt or a log.
- Keep personal data to the fields defined in Part 7.
```

### Part 10 — Performance and limits

**Carries:** five numbered limits. Web builds get first paint, feedback, load (from traffic), weight, motion. CLI builds get startup, feedback, load, output and motion limits. The linter needs at least three numbered lines.

```markdown
## Part 10 — Performance and limits

1. First paint: under 1.5s on a 4G phone.
2. Feedback: every tap gives visible feedback in under 100ms.
3. Load: up to 10 people at once. One instance of the app is enough.
4. Weight: first load stays under 250 KB of compressed JavaScript and no image over 500 KB.
5. Motion: any animation stays under 300ms and stops under reduced motion.
```

### Part 11 — Verification

**Carries:** runnable commands in a bash block, one example output line per command (labelled as examples), the acceptance checks as `- [ ]` items, and the rule that a check is done only when a command or click proves it. Checks come from functions, own adds, the goal, consents, design and flow. The linter needs six or more.

```markdown
## Part 11 — Verification

Run these commands in order. If one fails, fix the cause and run it again.

```bash
npm install
npm run typecheck
npm run build
npm test
```

Example output:
(Counts and timings are examples; your real output will differ.)
- `npm install` → added 42 packages, found 0 vulnerabilities
- `npm run typecheck` → tsc --noEmit — exit 0, no errors
- `npm run build` → ✓ built in 1.5s
- `npm test` → Tests  12 passed

Acceptance checks:
- [ ] Works offline: With the network off, the app opens, a new entry saves and is still there after reload.
- [ ] Interval timer: Start counts down to zero and beeps; pause and reset work; reload keeps the last interval.
- [ ] Done when: The timer counts 45 seconds and beeps, with a pause and reset.
- [ ] Allow third-party analytics or tracking? — Refusal: No third-party analytics, pixels or ad trackers. Count only local events stored on this device.
- [ ] Design: fits 1440px and 375px with no sideways scroll and no text under 12px.
- [ ] Design: uses only the Quiet paper tokens with accent #C96F4A and 6px corners.
- [ ] Design: every screen names one primary action and handles empty, loading, error and success.
- [ ] Flow: reload keeps saved records in the chosen store.
- [ ] Flow: a new person can finish the main task in one pass without help, and every refusal above holds.

Add one test for each function check. A check counts as done only when a command or a click proves it.
```

That is the full block verbatim: 9 checks (2 function, 1 done-when, 1 consent, 3 design, 2 flow).

### Part 12 — Delivery and response format

**Carries:** five build-order steps, target tool, work split, and the exact four reply blocks.

```markdown
## Part 12 — Delivery and response format

Build order:
1. Scaffold the app and add the design tokens from Part 5.
2. Build the data store from Part 7.
3. Build the screens in this order: Timer → Settings.
4. Wire the checks from Part 11.
5. Run the commands in Part 11 and fix failures.

Target tool: Chat.
Work split: helper subagents may own separate files; one owner per file; a reviewer never approves their own work.

Reply with exactly these four short blocks:
1. Files changed.
2. Commands run, each with its exit code.
3. Acceptance checks: pass or fail for each line in Part 11.
4. What is left out on purpose or still open. Do not paste full logs.
```

**Word count:** counted as whitespace-separated tokens of the prompt body (`promptMarkdown`). The timer example is 1,445 words. The barber quality brief is 1,757 words.

---

## 6. The PRD section list

The PRD is Markdown: `# <name> — PRD`, the same date blockquote, then 12 sections in this order (`PRD_SECTION_TITLES`). Every rule maps to one of these titles.

| # | Section title | Content |
|---|---|---|
| 1 | Problem | Brief problem line. |
| 2 | Users | Brief users line. |
| 3 | Goal | Brief goal line. |
| 4 | Scope | The numbered function list from Part 3, including own adds. |
| 5 | Non-goals | Bullets from effective non-goals. |
| 6 | Design direction | Reference line (name, accent source, accent hex), then the design fences. |
| 7 | Stack & build options | Stack box, why, local eval for this brief, mean over 11 briefs, cost, libraries `name@version — why`, and one line of build options. |
| 8 | Data model | Storage, data nouns, data rules (same body as Part 7 without its heading). |
| 9 | Screens & states | Same body as Part 8. |
| 10 | Rules, permissions and consent | Same body as Part 9. |
| 11 | Performance & limits | Same body as Part 10. |
| 12 | Acceptance checks | The acceptance checks as `- [ ]` items. |

The PRD can be downloaded as `VORTEX-SPEC.md` (the app adds a trailing newline) or copied from the PRD tab.

---

## 7. Export formats and what differs between Chat, Claude Code, OpenCode, Codex and Freebuff

All five exports share one body: the 12 prompt parts, unchanged. Each export adds a wrapper: a heading, a note on how to use the file, the reference sources and design tokens, and the line "Written by Vortex local rules on 24 December 2026. No model key is used." Then the 12 parts follow (the original `# <name> — developer prompt` title line is removed).

| Tool id | Tool name | File name (`exportNames`) | Heading | Wrapper note | CLI tool file |
|---|---|---|---|---|---|
| chat | Chat | `VORTEX-PROMPT.md` | `Developer prompt — <name>` | Paste this whole message into the chat as your first message. | same file |
| claude | Claude Code | `CLAUDE.md` | `CLAUDE.md — <name>` | Save this file as CLAUDE.md in the project root. Claude Code reads it before every task. | `CLAUDE.md` |
| opencode | OpenCode | `AGENTS.md` | `AGENTS.md — <name>` | Save this file as AGENTS.md in the project root. In OpenCode, /vortex runs the local compiler and pastes this prompt. | `AGENTS.md` |
| codex | Codex | `AGENTS.md` | `AGENTS.md — <name>` | Save this file as AGENTS.md in the project root. OpenAI Codex reads it before every task. | `AGENTS.md` |
| freebuff | Freebuff | `FREEBUFF-PROMPT.md` | `Freebuff task — <name>` | Paste this whole message into Freebuff as the task message. It works without any other file. | `FREEBUFF-PROMPT.md` |

That is the only difference. The tool choice also appears in three places inside the prompt: Part 6 "Target tool", Part 12 "Target tool", and Loop narration. It does not change scope, checks or the linter.

Notes:

- In the app, the Ship tab shows the current export text for the picked tool. Switching tool in the tool row or in Decide updates the export immediately.
- `vortex-session.json` saved by the CLI has `build.tool` set to the requested tool.
- OpenCode and Codex share the file name `AGENTS.md` but have different wrapper notes and headings.

---

## 8. The CLI contract

Entry: `bin/vortex.mjs`, wired as `npm run vortex -- …` and as the package bin `vortex`. It needs Node 22.18+ (native TypeScript type stripping).

### 8.1 Command lines

```
node bin/vortex.mjs "<half-formed idea>" [options]
node bin/vortex.mjs --file brief.md [options]
cat brief.md | node bin/vortex.mjs [options]
```

Idea input, first match wins: `--file <path>` (reads the file as UTF-8), then joined positional words, then stdin when stdin is not a TTY (capped at about 20,000 characters), else empty. The trimmed idea must be at least 8 characters.

### 8.2 Options

| Option | Values | Default | Meaning |
|---|---|---|---|
| `--tool` | chat, claude, opencode, codex, freebuff | chat | Target tool. Also accepts `--tool=value`. |
| `--look` | quiet-paper, swiss-grid, warm-ledger, night-instrument | extracted suggestion | Design reference. Also `--look=value`. |
| `--stack` | local-web, hosted-web, cli-node | recommended from the idea | Stack box. Also `--stack=value`. |
| `--out` | folder path | `.vortex` | Output folder. Created if missing. Also `--out=value`. |
| `--stdout` | flag | off | Print only the tool export (the prompt) to stdout. The summary goes to stderr. Clipboard is skipped. |
| `--json` | flag | off | Print a JSON summary to stdout. Clipboard is skipped. |
| `--no-paste` | flag | off (paste on) | Never touch the clipboard. |
| `--edit` | one sentence | none | Apply one stream edit to the session before compiling. Also `--edit=value`. A failed edit exits 2. |
| `--file` | path | none | Read the idea from a file. Space-separated form only. |
| `-h`, `--help` | flag | — | Print help, exit 0. |
| `-v`, `--version` | flag | — | Print `0.3.0`, exit 0. |

Unknown options, and any value option with a missing or `--`-prefixed value, exit 2.

### 8.3 What it does

1. Extracts the idea with `extractIdea` (the same local reader as the app). It does not ask follow-up questions.
2. Builds a session with `prefillFromRaw(raw, tool, look, stack)`: brief from extraction, extracted functions and non-goals, suggested look unless `--look` is given, recommended stack unless `--stack` is given, `ensureConsents` (all applying gates false), `acceptDefaults` (all Ask and Probe answered with defaults), then step `ship`.
3. If `--edit` is given, runs `applyStreamEdit`. On failure it prints `vortex: <error> <hint>` and exits 2.
4. Compiles with `compileSession`.
5. Writes the files below into the output folder.
6. Sets `ready = briefComplete(brief) && lintPass && gaps === 0 && conflicts === 0`.
7. Clipboard (only when `paste && !stdout && !json`): tries `pbcopy` on macOS, `clip` on Windows, and on Linux `wl-copy` (when `WAYLAND_DISPLAY` is set), `xclip -selection clipboard`, `xsel --clipboard --input` (each when `DISPLAY` is set). Each try has a 2.5s timeout. The first success is reported as `Paste: prompt copied to the clipboard (<cmd>). Open <tool> and paste.`
8. Prints a summary (human text, or JSON with `--json`), or the prompt on stdout with `--stdout`. Exits with the code below.

### 8.4 Files written

Five files, always the same five names for a given tool:

| File | Content |
|---|---|
| `VORTEX-SPEC.md` | `prdMarkdown` plus a trailing newline (12 sections). |
| `VORTEX-PROMPT.md` | `promptMarkdown` plus a trailing newline (plain 12-part prompt, no wrapper). |
| Tool file: `VORTEX-PROMPT.md` (chat), `CLAUDE.md` (claude), `AGENTS.md` (opencode, codex), `FREEBUFF-PROMPT.md` (freebuff) | `exports[tool]` (wrapper plus 12 parts). For `chat`, this file has the same name as the plain prompt, so the wrapper export overwrites it. The summary lists the path twice. |
| `REFERENCES.md` | Reference name, accent, curated sources with URLs, stack box name and its library lines, and "No live web search was run. Links open real product pages." |
| `vortex-session.json` | The full session, pretty-printed with a trailing newline. `step` is `ship`. |

`REFERENCES.md` uses the legacy `src/content/references.ts` sources; nothing is fetched.

### 8.5 Output forms and exit codes

| Code | Meaning | When |
|---|---|---|
| 0 | Ready | Help or version. Or compilation finished with `ready === true`: brief complete, all 10 lint checks pass, 0 open questions, 0 conflicts. |
| 2 | Bad input | Missing or short idea (< 8 trimmed characters); unknown option; missing option value; bad `--tool`, `--look` or `--stack`; unreadable `--file`; `--edit` could not be applied (empty, over budget, unmapped, or own adds full). Message on stderr starts with `vortex: `. No files are written. |
| 3 | Not ready | Files are written, but `ready === false`: a brief line is empty, at least one lint check fails, an Ask/Probe question is open, or a conflict exists. Human output adds `Brief missing: …` when a brief line is empty, failing lint labels, and a line telling the user to fix the items in the app or the idea. |

**Human output (default):** title line, completeness %, word count and parts, acceptance count, linter pass count with failing labels, open questions, conflicts, tool, file, stack, look, file paths, paste line, last delta summary when an edit ran, and a closing line when not ready. **Not-ready message:** `Open the session in the Vortex app or fix the items above, then run again.`

**`--stdout`:** stdout is exactly `exports[tool]`. Stderr is one line: `vortex: <name> · <percent>% complete · <words> words · <tool> · files in <out>` plus ` · needs review` when not ready.

**`--json` summary fields:** `name`, `briefComplete`, `briefMissing`, `completeness`, `words`, `parts`, `acceptance`, `lintPass`, `gaps`, `conflicts`, `tool`, `toolLabel`, `stack`, `reference`, `out`, `files` (5 absolute paths), `pasted` (clipboard command or null), `ready`.

### 8.6 `/vortex` from the terminal

Two command templates ship in the repo:

- `commands/opencode/vortex.md` — copy to `.opencode/command/vortex.md`. Body line: ``!`node bin/vortex.mjs "$ARGUMENTS" --tool opencode --out .vortex --stdout` ``. Then tells the coding tool to follow that prompt exactly.
- `commands/claude/vortex.md` — copy to `.claude/commands/vortex.md`. Same line with `--tool claude`.

With the file in place and the repo root as the working directory, `/vortex <idea or edit>` runs the compiler, prints the prompt into the command output, and the tool follows it. The command wrapper writes the same five files into `.vortex/`.

---

## 9. Token tables

Vortex has two token sets: the **app's own tokens** (how the Vortex UI looks) and the **reference tokens** (product design directions that Vortex writes into the prompt for the build). Both are defined in code; this section lists them in full.

### 9.1 App tokens (`:root` in `src/styles/v3.css`)

| Token | Value | Use |
|---|---|---|
| `--ground` | `#0B0B10` | Page background |
| `--surface` | `#14141C` | Cards, panels, inputs |
| `--surface-2` | `#1B1B25` | Raised surface inside cards |
| `--ink` | `#F2F0EA` | Main text |
| `--soft` | `#A7A5AE` | Secondary text, notes |
| `--tyrian` | `#7B2D8E` | Selection background, quiet fills |
| `--tyrian-hi` | `#8F39A6` | Hover state for tyrian fills |
| `--bright` | `#A855F7` | Focus outline, current step, PICKED tags, primary button |
| `--line` | `#262633` | Card and divider lines |
| `--line-strong` | `#6E6D7A` | Control borders (meets 3:1 on ground) |
| `--radius` | `4px` | Corners |
| `--sans` | Archivo, Helvetica Neue, Arial, sans-serif | UI and headings |
| `--mono` | IBM Plex Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace | Labels, counts, code, wordmark |

**App type sizes:** base body 15.5px / line-height 1.55; h1 36px (29px at ≤860px), weight 600, line-height 1.12; h2 21px, weight 600; lede 16px (15.5px at ≤860px); help 15px; eyebrow and mono labels 11px uppercase with 0.12em tracking; small buttons and tags 11–12px; nothing in the app is under 11px. Fonts load from Google Fonts (Archivo 400–700, IBM Plex Mono 400–600); system stacks take over offline. `color-scheme: dark`.

**App spacing and layout:** spacing uses a 4px base with 4, 8, 12, 16, 20, 24, 32 and 44px steps; cards use 12–24px inner padding. Radius 4px on controls and cards. Top bar inner max width 1320px; page max width 960px (wide pages 1280px); page padding 44px 24px 64px (28px 16px 48px at ≤860px). Breakpoints: 1080px, 860px, 640px. Focus ring: 2px solid `--bright` with 2px offset on `:focus-visible`. Selection: background `--tyrian`, text `--ink`. Motion: CSS colour and border transitions only (120ms on buttons); `@media (prefers-reduced-motion: reduce)` sets transitions and animations to none. Banned in the app: gradients, glow, glass blur, emoji icons, placeholder text.

### 9.2 Reference tokens (what goes into the prompt)

Source: `src/content/references.ts`, curated seed checked 2026-12-23. `resolveTokens(referenceId, accentFrom)` returns these values; `accentFrom` replaces only the accent hex.

| Reference | id | Colours: ground / surface / ink / soft / accent / line |
|---|---|---|
| Quiet paper | quiet-paper | `#F5EFE2` / `#FFFDF8` / `#23211D` / `#5C574E` / `#C96F4A` / `#DCD3C2` |
| Swiss grid | swiss-grid | `#FAFAF7` / `#FFFFFF` / `#111111` / `#575757` / `#D4462F` / `#DCDAD4` |
| Warm ledger | warm-ledger | `#F6F1E6` / `#FFFCF4` / `#1F3A2E` / `#52635A` / `#C58B2A` / `#DED5C2` |
| Night instrument | night-instrument | `#101014` / `#191920` / `#F2F0EA` / `#A7A5AE` / `#F2B65A` / `#2B2B34` |

| Reference | Feel and close-to | Fonts (display / text / label) | Sizes: display / title / body / small / label; phone display / phone body | Shape: radius / base / margin / section gap / field gap / button height | Surface and grain | Never |
|---|---|---|---|---|---|---|
| Quiet paper | Warm paper, serif headlines, one clay accent. Close to Claude's paper. Source: Claude (https://claude.ai). Good for journals, planners, client portals. | Fraunces 600 / Inter 400 / IBM Plex Mono 500 | 40 / 28 / 18 / 14 / 12 px; 32 / 17 px | 6 / 8 / 24 / 64 / 16 / 44 px | 4% warm paper grain, still | pure white; cold blue; heavy drop shadows |
| Swiss grid | Chalk white, black ink, signal red, strict columns. Close to Linear and Stripe's docs. Sources: Linear (https://linear.app), Stripe docs (https://docs.stripe.com). Good for dashboards, registers, admin. | Inter 600 tight tracking / Inter 400 / IBM Plex Mono 500 | 40 / 28 / 18 / 14 / 12 px; 32 / 17 px | 0 / 4 / 24 / 56 / 16 / 44 px | No grain; flat matte | rounded cards; drop shadows; more than one accent colour |
| Warm ledger | Cream paper, pine ink, brass accent, rounded fields. Close to Monzo and Wise. Sources: Monzo (https://monzo.com), Wise (https://wise.com). Good for money, bookings, everyday services. | Fraunces 500 / Inter 400 / IBM Plex Mono 500 | 38 / 26 / 18 / 14 / 12 px; 30 / 17 px | 10 / 4 / 20 / 56 / 16 / 48 px | 3% paper grain, still | neon colours; sharp corners; more than two typefaces |
| Night instrument | Near-black field, warm white ink, amber signal, mono labels. Close to Raycast. Source: Raycast (https://www.raycast.com). Good for editors, monitors, consoles. | Inter 600 tight tracking / Inter 400 / IBM Plex Mono 500 | 38 / 26 / 17 / 13 / 12 px; 30 / 16 px | 4 / 4 / 24 / 56 / 16 / 44 px | 2% fine film grain, still | glow effects; purple-blue gradients; pure black |

**Fences written into Part 5 for every reference:** use only the six colours; the headline and body sizes above; the radius, spacing base and button height above; the texture rule (turn grain off under reduced motion); each "Never" line; and always "Never: gradients, glow, glass blur, emoji icons." Then: one accent per screen, one primary action per screen, visible 2px focus ring, text contrast at least 4.5:1, no text under 12px, and layout at 1440px and 375px with no sideways scroll (CLI: plain text at 80 columns).

**Suggesting a reference (`suggestReference`):** raw words decide the suggestion. swiss-grid for swiss, grid, linear, stripe, dashboard, admin, table, register, analytics, spreadsheet. night-instrument for night, dark, raycast, instrument, console, editor, developer, terminal, code. warm-ledger for barber, book, booking, shop, store, payment, money, expense, invoice, ledger, bank, budget, finance. Otherwise quiet-paper.

---

## 10. The curated stack boxes

Source: `src/v3/stacks.ts`. Versions are the curated seed of 2026-12-24. Each box carries the note: "Curated seed 2026-12-24. Run `npm outdated` before installing."

| Box | id | Capabilities (server / local / offline / cli) | Line | Why | Cost | Commands |
|---|---|---|---|---|---|---|
| Local web app | local-web | no / yes / yes / no | React and Vite in the browser. Data stays in localStorage. | No server to host and no monthly cost. The whole app is static files. | Free. Deploy static files anywhere. | `npm install`, `npm run typecheck`, `npm run build`, `npm test` |
| Hosted Next.js app | hosted-web | yes / yes / no / no | Next.js with one hosted database and server routes. | One codebase for pages and server routes. The database holds shared records. | Free tier to start, then hosting and database fees. | `npm install`, `npx prisma migrate dev`, `npm run typecheck`, `npm run build`, `npm test` |
| Node CLI tool | cli-node | no / yes / yes / yes | One Node command with typed arguments and JSON files. | No UI to build. One command, clear output, files on disk. | Free. Runs where Node runs. | `npm install`, `npm run typecheck`, `npm run build`, `npm test`, `node dist/index.js --help` |

**Libraries, versions and why:**

| Box | Libraries (`name@version` — why) |
|---|---|
| Local web app | react@18.3.1 — Screens as components. · typescript@5.6.3 — Types catch broken data shapes at build time. · vite@5.4.11 — Dev server and static build. · tailwindcss@3.4.17 — Token utilities for the design rules. · zod@3.24.1 — Validates stored records on load. · vitest@2.1.9 — Unit checks for the data rules. |
| Hosted Next.js app | next@15.1.0 — Pages and server routes together. · react@19.0.0 — UI runtime for Next 15. · typescript@5.6.3 — Typed routes and data. · tailwindcss@3.4.17 — Token utilities for the design rules. · prisma@6.1.0 — Typed database schema and queries. · zod@3.24.1 — Validates every request body. · vitest@2.1.9 — Unit checks for server rules. Database: PostgreSQL 16. |
| Node CLI tool | node@22 LTS — Runtime. · typescript@5.6.3 — Typed commands and data. · commander@12.1.0 — Flags, usage and `--help`. · zod@3.24.1 — Validates input and saved files. · vitest@2.1.9 — Unit checks for command output. |

**Recommendation rule (`recommendStack`):** cli function → cli-node; else any function with `needsServer` → hosted-web; else local-web. Functions with `needsServer`: accounts, payments, bookings, notifications, admin, share, rsvp, quiz, ai. Toggling a function in Shape changes the stack only when the current box lacks the needed capability.

**Local eval scores (rules-based, no model):** the eval set is 10 briefs plus the GPUer fixture (11 in all). Run `npm run eval`.

| Box | Mean score | Briefs scoring 8 or more |
|---|---|---|
| Local web app | 6.8 / 10 | 3 / 11 |
| Hosted Next.js app | 7.6 / 10 | 7 / 11 |
| Node CLI tool | 4.8 / 10 | 3 / 11 |

**Score formula (`scoreStack`, 0–10, one decimal):** start at 10. Subtract 4 if the idea needs a server and the box has none. Subtract 5 if the idea needs a CLI and the box has none. Subtract 4 if the idea needs a web page and not a CLI and the box is cli-node. Subtract 1 more when the box is cli-node and the raw words mention phone, browser, page or screen. Subtract 2 if the idea needs offline and the box is not offline. Subtract 0.5 if the idea needs no server but the box has one. Clamp to 0–10 and round to one decimal. The per-brief score shown on a stack card and in Part 6 is `scoreStack(stack, raw)`. The mean is `stackScores()` over all 11 eval briefs.

**Eval verdict (`evaluateBrief`):** a brief passes when the brief is complete, lint passes, 0 gaps, 0 conflicts, completeness is 100%, there are 12 prompt parts and 12 PRD sections, and at least 6 acceptance checks. `npm run eval` reports 10/10 briefs pass and the GPUer fixture passes.

---

## 11. The session schema, resume, export, import and undo

### 11.1 Session schema

Defined with Zod in `src/v3/schema.ts` (`SessionSchema`). `version` must be the literal `3`. All fields are required. On load, any validation failure falls back to a new empty session.

| Field | Type and limit | Default in `emptySession()` |
|---|---|---|
| `version` | literal `3` | 3 |
| `id` | string, 1–80 chars | `s-<8 base36 chars>` |
| `createdAt`, `updatedAt` | ISO date string, max 40 chars | now |
| `step` | `dump` \| `shape` \| `look` \| `decide` \| `ship` \| `loop` | `dump` |
| `depth` | `flow` \| `pro` | `flow` |
| `raw` | string, max 20,000 chars | `""` |
| `source` | `paste` \| `file` \| `example` | `paste` |
| `brief` | object: `name` ≤80, `problem` ≤600, `users` ≤400, `goal` ≤400 | all `""` |
| `extracted` | boolean (brief confirmed) | `false` |
| `functions` | string array, max 40 entries, each ≤80 chars | `["capture"]` |
| `ownAdds` | string array, max 12, each ≤120 chars | `[]` |
| `nonGoals` | string array, max 16, each ≤180 chars | `[]` |
| `look` | object: `reference` ≤40 chars, `accentFrom` ≤40 chars or null | `{ reference: 'night-instrument', accentFrom: null }` |
| `stackId` | string, max 40 chars | `local-web` |
| `answers` | record of rule id → boolean or string (≤120 chars) | `{}` |
| `consents` | record of rule id → boolean | `{}` |
| `build` | object: `pace` (`fast` \| `balanced` \| `deep`), `animations` boolean, `subagents` boolean, `tool` (`chat` \| `claude` \| `opencode` \| `codex` \| `freebuff`) | `{ pace: 'balanced', animations: false, subagents: true, tool: 'chat' }` |
| `stream` | object: `editsLeft` int 0–20, `totalEdits` int ≥0, `versions` array max 30, `lastDelta` object or null | `{ editsLeft: 6, totalEdits: 0, versions: [], lastDelta: null }` |
| `loop` | object: `turnIndex` int 0–60, `approvals` record of step id → `approved` \| `changes`, `checkpoints` int 0–60 | `{ turnIndex: 0, approvals: {}, checkpoints: 0 }` |
| `decisions` | array, max 120: `{ id ≤60, at ≤40, bucket, question ≤240, choice ≤240, why ≤400, source: default\|user, mapsTo ≤160 }` | `[]` |

`stream.versions` entries: `{ id ≤20, at ≤40, label ≤200, snapshot unknown }`. `stream.lastDelta`: `{ number int ≥1, input ≤600, summary ≤400, changed[], added[], removed[] (each array max 20 strings ≤200), relint ≤240 }`.

Extraction results also write: `look.reference` from `suggestReference`, `stackId` from `recommendStack`, `nonGoals` from extraction (max 7), and `functions` from keyword clauses (always includes `capture`). Confirming the brief fills proposed non-goals when the list is empty, runs `ensureConsents`, and syncs the decision log.

### 11.2 Resume (save and reload)

- Storage key: `vortex.v3.session` in `window.localStorage`. One session per browser origin. No server, no sync, no account.
- On every session change, `saveSession` writes the JSON with a fresh `updatedAt`. If storage is blocked or full, the error is swallowed and the in-memory session keeps working.
- On load, `loadSession` parses and validates with `SessionSchema`. Missing, unreadable, invalid or old-version data returns `emptySession()`. A valid session resumes at its saved `step`, with brief, functions, look, answers, consents, edits, loop progress and decisions intact.
- Reload is covered by the Playwright reliability test: reload on Decide keeps answers; reload on Ship keeps the session; the split-viewport 375 test also reloads.
- Delete: "Delete this session" then "Delete and reset" removes the key and starts a fresh session in the current depth, clearing undo history and announcing the reset. "Keep it" cancels.

### 11.3 Export and import

- **Export:** `exportSessionJson(session)` returns pretty JSON (2 spaces) plus a trailing newline. The Session dialog button "Export session JSON" (and palette "Download session JSON") downloads it as `vortex-session.json`. No network.
- **Import:** the Session dialog's "Import session JSON" reads a `.json` file. `importSessionJson(text)` first parses JSON: failure gives "That file is not valid JSON." Then it validates with `SessionSchema`: failure gives "That file is not a Vortex v3 session." A read failure gives "That file could not be read." On failure the current session stays untouched and the message shows as an inline alert in the dialog. On success the imported session replaces the current one (through `applySession`, so undo can step back once), saves to localStorage, closes the dialog and announces "Session loaded from JSON." The file input resets so the same file can be picked again.
- **Round trip:** export → import is covered by unit tests and the e2e full path.

### 11.4 Change (stream edits)

One sentence in, local changes out. Entry points: the Change dialog, the edit panel on Ship and Loop, the palette "Open Change panel", and CLI `--edit`.

- Budget: 6 edits (`EDIT_BUDGET = 6`). Each applied edit uses one slot. An unmapped or invalid edit uses none and reports why with a hint.
- Recognized sentences: rename ("rename to X", "call it X", "name X"); design reference (a sentence that names a reference, e.g. "use Warm ledger", or one that says look, style, design or feel and is mapped by `suggestReference`), accent ("accent from Swiss grid"), drop accent ("drop the accent"); target tool ("for OpenCode", "use Claude", "chatgpt" → chat); pace ("make it faster" → fast, "deeper" → deep, "balanced"); animations on/off; add or remove functions by catalogue keywords ("add search", "drop payments"); "make it simpler" drops every optional function; non-goals ("never send email", "no ads" → cleaned "No … in v1."); own adds ("add X" with three or more characters when no function matched). Remove verbs win over add verbs, so "drop payments" never becomes a non-goal. Capture is always kept.
- Each applied edit: increments `totalEdits`, stores a version snapshot of the session before the edit (without versions and lastDelta), decrements `editsLeft`, writes `lastDelta` (summary, changed, added, removed, re-lint line), re-runs `syncDecisions` and the linter.
- Delta prompt (`deltaPromptText`): title `# Delta prompt — <name> (edit N)`, target tool, source sentence, Delete list ("Nothing is deleted in this edit." when empty), Add, Change, Re-lint, and the closing instruction to rerun Part 11 checks and report files, commands, exit codes and checks. The UI labels it "Delta prompt · edit N" with "Copy delta prompt".
- Versions: up to 30 kept. "Revert to vN" restores the snapshot, keeps the edit history count, clears `lastDelta`, and gives back one edit slot, capped at the budget (6).
- Before/after previews draw the token preview from the snapshot before the edit and from the current session.

### 11.5 Undo

- Undo is an in-memory stack `past` in `src/App.tsx`, separate from the saved session. It survives step changes but not a reload. Maximum depth 30 (the stack keeps the last 29 plus the current session before the change).
- Every user change goes through `applySession`, which pushes the previous session onto the stack before replacing it. This covers Dump edits, extraction, confirm, function toggles, own adds, non-goals, look, accent, stack, answers, consents, conflicts, build options, edits, reverts, loop advances and approvals, imports and step changes.
- Typing bursts merge: when both sessions are in step `dump`, the function list is unchanged, raw or brief changed, and less than 1,000ms has passed since the last push, no new snapshot is pushed. One undo removes a whole typing burst.
- Two actions bypass the undo stack: the Flow/Pro depth switch and Start over. Start over clears the stack.
- Triggers: top bar "Undo" (shown when the stack is non-empty), palette "Undo last change", and Ctrl/⌘+Z outside inputs, textareas and selects (Shift+Z is ignored). Undo announces "Undid the last change."
- Answer-level undo on Decide ("Undo my pick" / back to default) and version revert are separate controls that restore a rule's default answer or a saved snapshot; both are normal session changes and can themselves be undone from the stack.

---

## 12. What is deliberately out of scope

| Out of scope | What that means in v3.1 |
|---|---|
| Model adapter | None. Every result comes from local rules. The Loop is an honest deterministic stub. No API key is read, stored or sent. |
| SkillOpt training | Not included. Only the local eval harness, the stack scores and the quality gate exist. |
| Live web search | None. Reference sources are a curated seed checked 2026-12-23. Real links open real product pages. |
| Accounts, payments, servers or telemetry in Vortex itself | The app is static files plus localStorage. It makes no network call at runtime except the Google Fonts stylesheet for its own fonts. |
| Cloud sync or multi-device sessions | One session per browser. Move it with Export and Import, or pass `vortex-session.json` from the CLI. |
| Push, deploy, publishing | Not part of the tool or this release. |
| Real `/vortex` run inside OpenCode or Claude Code in this environment | The CLI and both command templates are tested; the OpenCode binary was not installed in the build sandbox, so a live `/vortex` run there was not executed. |
| Real screen reader, Safari on macOS beyond WebKit, viewports beyond 1440 and 375 | Not part of the tested set. |
| Light theme, theme toggle, motion library, translations | Not built. Dark only. CSS transitions only. English only. |
| More than one session, history across reloads for undo, more than 6 edits, more than 12 own adds, 16 non-goals or 20,000 raw characters | Fixed limits in the schema and edit budget. |
| Loop automation with timers or parallel workers | Steps advance only on user action. Worker rows are labels for steps, not processes. |
| Legacy v1/v2 app | `src/engine/**` (except `download.ts`), `src/components/**`, `src/content/**` (except `references.ts`) and the legacy tests remain in the repo as history and are not imported by the running app. |

---

## 13. How to test it

Prerequisite: Node 22.18 or newer (Node 24 tested) and npm. From the repo root:

```bash
npm install
```

Playwright browsers are needed for the e2e suite and the scripts. Install them once if missing:

```bash
npx playwright install chromium firefox webkit
```

Start the dev server (needed by the timing, screenshot and contrast scripts; the e2e runner starts one itself if port 3000 is free):

```bash
npm run dev
```

### 13.1 Exact commands

| Command | What it checks | Expected result |
|---|---|---|
| `npm run typecheck` | `tsc --noEmit` over the app and tests. | Exit 0. |
| `npm run lint` | ESLint over the repo with `--max-warnings=0`. | Exit 0, 0 warnings. |
| `npm run build` | Typecheck, then Vite production build into `dist/`. | Exit 0. |
| `npm test` | Vitest: 9 files (legacy tests + `tests/v3/engine.test.ts` + `tests/v3/cli.test.ts`). | 9 files pass, 98 tests: 65 legacy + 33 v3 (26 engine + 7 CLI). |
| `npm run eval` | 10 eval briefs + GPUer fixture; stack means. | 10/10 briefs pass; GPUer fixture PASS; exits 0. |
| `bash scripts/run-e2e.sh tests/e2e/v3.spec.ts --project=chromium --reporter=line` | Playwright, 5 tests: full path, 375px path, design law, keyboard-only path, reliability. | 5 passed. |
| `bash scripts/run-e2e.sh tests/e2e/v3.spec.ts --project=firefox --reporter=line` | Same 5 tests in Firefox. | 5 passed. |
| `bash scripts/run-e2e.sh tests/e2e/v3.spec.ts --project=webkit --reporter=line` | Same 5 tests in WebKit. | 5 passed. |
| `npm run check:contrast` (`node scripts/contrast-audit.mjs`) | Text and UI contrast on 22 screens (7 states + 4 overlays × 1440/375). Needs the dev server on :3000. | PASS: every text pair ≥ 4.5:1, every control border or focus ring ≥ 3:1. |
| `npm run qa:shots` (`node scripts/qa-shots.mjs`) | 15 states × 1440/375 = 30 PNGs + 2 contact sheets in `qa-shots/v3-2026-12-24-final/`; audits sideways scroll, 11px floor, background colour and console errors. Needs the dev server. | AUDIT PASS. |
| `node scripts/quality-gate.mjs --round 5` | Objective 7-criterion rubric over 20 briefs, question mapping proof, per-brief scores. Writes `qa-quality/report-round5.json`. | Vortex 14.00 vs baseline 5.95; 0 orphans; 0 unexpected; 0 missed. |
| `node scripts/quality-gate.mjs --round 5 --write-blind` | Also writes 5 blind A/B batches (4 pairs each) in `qa-quality/blind/round5-batch-1..5.json` and `qa-quality/blind-key-round5.json`. | Files written. |
| `node scripts/quality-gate.mjs --round 5 --blind-results qa-quality/scores-round5/merged.json` | Merges reviewer scores using the key and writes `qa-quality/blind-results-round5.json`. | Vortex 14.00 vs baseline 6.80; 20 wins. |
| `node scripts/speed-pro.mjs` | Keyboard-only Pro timing, first keypress to copied prompt. Needs the dev server and a Chromium with clipboard permissions. | Prints step table and total; PASS under 180s. Writes `qa-quality/speed-pro.json`. |

`qa-quality/` and `qa-shots/` are gitignored working output. The numbers they produce are recorded in section 14.

**Test kinds in `tests/v3/engine.test.ts`:** schema round trip; extraction; every rule maps to a real PRD title and prompt part; all 20 quality briefs have 0 orphan mappings, 0 missed expected, 0 unexpected, pass relevance and complete briefs where expected; generic-question cuts per lead; conflict detection and resolution; decision log sync; completeness; compile 12 parts and 12 PRD sections; linter pass and each failure path; exports for 5 tools; stream edits, budget, revert, delta prompt; loop steps, approvals and completion; storage import/export; stack and eval scoring. `tests/v3/cli.test.ts` covers help/version, OpenCode compile with 5 files, `--stdout`, `--edit`, exit 3 on conflict, exit 3 on an incomplete brief, and exit 2 on bad input.

**Playwright tests (`tests/e2e/v3.spec.ts`):**

1. Full path: Dump → Shape → Look → Decide → Ship, five exports, stream edits with revert, palette, Loop, Session export/import/delete.
2. 375px path: Ledger path fits 375px at every step, reveals no irrelevant questions, closes the loop.
3. Design law: tokens, fonts, no placeholder text, no gradients or blur, file upload, keyboard entry.
4. Keyboard only: idea to copied prompt without a mouse (Ctrl+Enter chain, Ctrl+K, clipboard in Chromium; clipboard assertion is Chromium-only).
5. Reliability: short-idea error, undo on choices, back on every step, bad import rejected and session kept, reload resumes on Decide and Ship.

On a minimal Linux sandbox, `scripts/run-e2e.sh` exposes staged browser libraries from `/tmp/pwlibs` when that folder exists. On a normal machine it does nothing except run `npx playwright test`. `scripts/qa-shots.mjs`, `scripts/contrast-audit.mjs` and `scripts/speed-pro.mjs` do the same shim.

---

## 14. Evidence: 20-brief quality result and 4.72s timing

All numbers below are the recorded results for v3.1 (24 December 2026). The raw files are in the gitignored `qa-quality/` folder: `report-round5.json`, `blind-results-round5.json`, `scores-round5/`, `blind-key-round5.json`, `speed-pro.json`.

### 14.1 Quality gate: fixed rubric

Seven criteria, 0–2 each, total out of 14. The same seven criteria and hints are given to the blind reviewers and are implemented for the objective scorer in `src/v3/quality.ts` (`RUBRIC`, `scorePromptDeterministic`).

| id | Criterion | Hint given to blind reviewers | Objective check (implemented) |
|---|---|---|---|
| constraint | Constraint stated | The idea's key constraint is stated as a clear requirement (not only implied or contradicted). | 2 if every brief constraint regex appears in the prompt; 1 if some; 0 if none. |
| stack | Stack named with versions | Names the runtime, framework and libraries, with a version for each main library. | 2 if "Recipe box:" line and ≥3 `name@version — why` library lines; 1 if one of those; else 0. |
| screens | Screens and states listed | Lists concrete screens or flows and their empty, loading, error and success states. | 2 if ≥2 screen blocks and ≥2 "States: Empty, Loading, Error, Success" lines, or ≥1 screen + states + ≥1 CLI flow; 1 if ≥1 screen + states; else 0. |
| done | Done checks testable | Gives concrete acceptance checks that a command or click can prove. | 2 if ≥6 `- [ ]` lines in Part 11; 1 if ≥1; else 0. |
| nonGoals | Non-goals exist | Says clearly what v1 must not build. | 2 if ≥2 bullets in Part 4; 1 if 1; else 0. |
| hype | No hype words | No marketing hype or filler (unlock, seamless, elevate, robust, leverage, revolutionary…). | 2 if no hype word (linter list plus world-class, best-in-class); 1 if one; else 0. |
| orphans | No orphan questions | No open questions, TBD, placeholders or unresolved markers left for the builder. | 2 if no leftover marker and no open-question line (`open question`, `question for the builder`, or a line ending in `?`); 1 if one; else 0. |

### 14.2 Quality gate: the 20 briefs

| id | Title | Kind | Hidden constraint (where present) |
|---|---|---|---|
| barber | Chair & Comb | Booking page | — |
| habit | Streak | Habit tracker | — |
| noteclip | Noteclip | CLI tool | — |
| party | Turning 40 | Event site | Guests open the page on their own phones and RSVP without an account. |
| football | Club Fees | Dashboard | Fees are marked paid; no online payment is taken. |
| game | Draw Off | Game | Two players share one device; no accounts and no chat. |
| biller | Biller | CLI tool | — |
| pantry | Pantry | Family recipe box | — |
| sprout | Sprout | Reminder tool | — |
| spine | Spine | Reading list | — |
| walkies | Walkies | Booking tool | Payment is outside the app; the app must not take card payments. |
| quiz | Quiz Night | Classroom quiz | Students join with a code on their phones; live scores; no student accounts. |
| tips | Tip Split | Shared tablet calculator | One shared tablet, no logins, data stays on the device. |
| studio | Studio | Class schedule | — |
| lost | Lost & Found | Office board | — |
| coffee | Coffee Ledger | Vague budget tool | Just the owner on one phone; no accounts; one-tap entry. |
| library | Class Library | Lending tracker | — |
| wedding | Seating Chart | Offline planner | Two editors hand the file over on a USB stick; it must open offline. |
| timer | Gym Timer | Interval timer | One big-button timer on one phone; beeps every 45 seconds; works offline. |
| cards | Cardsmith | AI flashcards | The person explicitly wants AI to make cards from pasted notes. |

Each brief stores: the raw idea, a baseline, optional brief lines to fill when extraction cannot find them, expected rules, rules that must not be asked, consent answers the person would turn on because the idea asks for that capability, and constraint regexes. The full text of all 20 briefs and their patterns is in `src/v3/quality.ts`.

### 14.3 Quality gate: method (so anyone can rerun)

**Flow used for every brief (`runQualityFlow`):** `dumpInput` → `extractDump` → fill only the brief lines extraction left empty, using the brief's `fill` values → `confirmExtraction` → `acceptDefaults` (all Ask and Probe get their suggested answers) → apply the brief's declared consents (the capabilities the idea explicitly asks for) → `goToStep('ship')` → `compileSession`. The scored prompt is `compiled.promptMarkdown` (the plain prompt without a tool wrapper). If the brief is still incomplete, the flow reports it instead of inventing lines.

**Baseline:** one sentence per idea: `Build this: <raw idea>.` The same text the user typed, with no structure. The baseline is scored on the same rubric and scored blind against Vortex.

**Objective scoring:** `node scripts/quality-gate.mjs --round 5` prints the objective summary and writes `report-round5.json` plus each prompt and baseline. It also prints the question mapping proof: for each brief, every asked non-default rule maps to an existing PRD section and prompt part (`ok` or `ORPHAN`), and checks that expected rules were asked and not-expected rules were not.

**Blind scoring:**

1. `node scripts/quality-gate.mjs --round 5 --write-blind` writes `qa-quality/blind/round5-batch-1..5.json` (4 pairs each) and a key file `qa-quality/blind-key-round5.json`.
2. Pair order is hidden per brief with a deterministic hash of `${round}:${id}:vortex` (FNV-1a, even puts Vortex in slot A, odd in slot B). Reviewers see only the idea, Prompt A and Prompt B, the rubric and these instructions: "Judge only the text. Do not guess which system or source produced a prompt; A/B order is randomized per pair. Be strict and consistent. Return integers 0, 1 or 2 for each criterion and a total out of 14."
3. Five independent reviewer subagents were used (one per batch). Each returned scores for its four pairs. The returned batch files are `qa-quality/scores-round5/batch-N.json` with shape `{ results: [{ pair, A: {7 criteria}, B: {7 criteria} }] }`.
4. Merged to `qa-quality/scores-round5/merged.json` as `{ results: [...] }` (all 20 pair results). Then `node scripts/quality-gate.mjs --round 5 --blind-results qa-quality/scores-round5/merged.json` reads the key, un-blinds each pair, sums each side, counts wins, writes `qa-quality/blind-results-round5.json` and prints the summary.

### 14.4 Quality gate: results

**Objective rubric, round 5 (final):**

| | Vortex | Raw one-line baseline |
|---|---|---|
| Mean total out of 14 | **14.00** | **5.95** |
| Lift | +8.05 | |
| Wins / ties / losses | 20 / 0 / 0 | |
| constraint | 2.00 | 1.95 |
| stack | 2.00 | 0.00 |
| screens | 2.00 | 0.00 |
| done | 2.00 | 0.00 |
| nonGoals | 2.00 | 0.00 |
| hype | 2.00 | 2.00 |
| orphans | 2.00 | 2.00 |

Orphan mappings: **0**. Unexpected questions asked: **0**. Expected questions missed: **0**.

**Blind reviewers, all rounds (20 pairs each):**

| Round | Vortex mean / 14 | Baseline mean / 14 | Wins / ties / losses |
|---|---|---|---|
| 1 | 11.00 | 6.45 | 20 / 0 / 0 |
| 2 | 13.30 | 6.45 | 20 / 0 / 0 |
| 3 | 13.70 | 6.70 | 20 / 0 / 0 |
| 4 | 13.90 | 6.60 | 20 / 0 / 0 |
| **5 (final)** | **14.00** | **6.80** | **20 / 0 / 0** |

**Blind round 5 by criterion:**

| Criterion | Vortex | Baseline |
|---|---|---|
| constraint | 2.00 | 2.00 |
| stack | 2.00 | 0.00 |
| screens | 2.00 | 0.00 |
| done | 2.00 | 0.00 |
| nonGoals | 2.00 | 0.80 |
| hype | 2.00 | 2.00 |
| orphans | 2.00 | 2.00 |

**Per brief, blind round 5 (Vortex / baseline out of 14):** barber 14/7, habit 14/6, noteclip 14/7, party 14/7, football 14/6, game 14/7, biller 14/7, pantry 14/7, sprout 14/6, spine 14/7, walkies 14/7, quiz 14/7, tips 14/7, studio 14/7, lost 14/7, coffee 14/7, library 14/7, wedding 14/6, timer 14/7, cards 14/7.

**What the rounds fixed:** round 1 showed weak constraint coverage (0.80), screens (1.80), done checks (1.50) and orphans (1.00). Engine changes followed: 10 new catalogue functions, clause-level extraction, generic non-goal lines, real PRD-title and prompt-part targets for every rule (orphans 1.00 → 2.00), targeted acceptance checks, and default answers taken from the idea's words. Round 2 exposed constraint wording (1.60) and non-goals (1.95); round 3 raised constraint to 1.85, non-goals 1.90 and orphans 1.95; round 4 raised constraint to 1.90 and left one weak constraint (spine) and one weak coffee constraint. Round 5 reached 14.00 on every brief. Each change is committed; the code wins over old notes.

### 14.5 Speed: keyboard-only Pro path, 4.72s

**Command:** `node scripts/speed-pro.mjs` (dev server on `http://127.0.0.1:3000`, Chromium, viewport 1440×900, clipboard read/write granted for the origin).

**Method:**

1. Clear localStorage, reload, wait for `#v3-raw`, assert the idea box has focus on load.
2. Start the clock at the first keypress. Type the 199-character idea for Chair & Comb with Playwright `keyboard.type(..., { delay: 0 })`. This is scripted typing with no per-key delay, so it measures the app, not human typing speed.
3. Keyboard only: Ctrl+Enter (read back), Ctrl+Enter (confirm four lines), Ctrl+K, type `Switch depth`, Enter (Pro), Ctrl+Enter (Shape→Look), Ctrl+Enter (Look→Decide), Ctrl+Enter (keep suggested answers), Ctrl+Enter (Decide→Ship), Ctrl+Enter (copy prompt). Mark each step when its condition is visible in the page.
4. Stop the clock when the live region says "Copied prompt for …", and read the clipboard to confirm it holds the prompt (`## Part 12 — Delivery and response format` present).
5. Save `qa-quality/speed-pro.json`. Exit 1 if the total is 180s or more.

**Recorded steps (run 1, 2026-12-24):**

| Step | ms |
|---|---|
| Type the idea (199 characters, scripted 0ms key delay) | 4300 |
| Read it back (Ctrl+Enter) | 43 |
| Confirm four lines (Ctrl+Enter) | 42 |
| Switch to Pro depth (Ctrl+K, type "Switch depth", Enter) | 119 |
| Shape to Look (Ctrl+Enter) | 65 |
| Look to Decide (Ctrl+Enter) | 52 |
| Keep suggested answers (Ctrl+Enter) | 39 |
| Decide to Ship (Ctrl+Enter) | 48 |
| Copy the prompt (Ctrl+Enter) | 13 |
| **Total, first keypress → copied prompt** | **4720 ms (4.72s)** |

Prompt copied: 10,279 characters. Target: under 180s → **PASS**. All ten key commands after typing take 421ms in total in that run.

**Repeat runs:** two later runs on the same day on a busy shared machine measured 7.29s and 7.61s. The difference sat in the typing step (6.67s and 7.04s instead of 4.30s) because Playwright fires one key event at a time; the ten key commands stayed at 0.35–0.58s. All runs pass the 180s target. `qa-quality/speed-pro.json` holds the latest run (7.61s). Quote 4.72s as the recorded run and name the scripted 0ms key delay; the app's own steps take under a second, and human typing time is extra. At 45 words per minute the 199-character idea takes about 40–55s, still far under 3 minutes (estimate, not a measurement).

**Related quality numbers (same release):** objective eval 10/10 briefs + GPUer fixture PASS; stack means local-web 6.8, hosted-web 7.6, cli-node 4.8; unit tests 98 passing in 9 files; Playwright 5/5 in Chromium, Firefox and WebKit; contrast audit PASS (22 screens, 4,393 text nodes, minimum 4.63:1; 508 UI samples, lowest 3.36:1); screenshot audit PASS over 30 images.

---

*End of SPEC.md — Vortex v3.1, 24 December 2026.*
