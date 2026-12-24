# Vortex reference pack

Checked: 2026-12-23. Written before any redesign code.
Scope: the three questions below. Notes only — no vendor screenshots, logos or brand assets were copied. Every example is linked to its source so a reader can check it.

## What this pack answers

1. **Guided spec builders and onboarding wizards for non-technical people** — how they ask one clear question at a time, show progress, and style buttons and type. See [01-spec-builders-and-wizards.md](01-spec-builders-and-wizards.md).
2. **Clear agent-loop and trace viewers** — how they show an orchestrator dispatching to subagents, work moving back and forth, and what happened each turn. See [02-agent-loop-viewers.md](02-agent-loop-viewers.md).
3. **Interoperability** — where a plain markdown instruction file goes for real coding tools, checked against official docs. See [03-interop-and-sources.md](03-interop-and-sources.md).

The exact colours, type, spacing, component recipes and per-screen numbers live in [`../DESIGN.md`](../DESIGN.md).

## How the findings become design decisions

- **One question per screen.** The question is the largest text on the screen. The helper line appears only when it helps. Every wizard screen has one primary button and a Back link. The step count sits in the top bar ("Step 03 / 10"), and no time promise is shown on a question. The only time figure is on the review ticket ("32 turns · about 50 seconds in Auto"), computed from the turn list.
- **Choices are buttons.** Design references, must-haves, must-nots and house rules are clickable rows or cards. Typing is kept to three short answers: name, what it is for, who it is for, and the done line.
- **A clarify pass before build.** A Checks helper tests the plan against the must-haves, the never list and the done line, and routes any gap back to the helper who owns it.
- **Graph and log side by side.** The loop screen shows the orchestrator in the centre with seven helpers around it. The log on the side is one plain-English entry per turn with a completion percent and a word band ("About a third done").
- **Work visibly moves.** A small packet travels along the edge between the orchestrator and the active helper: out on the ask, held at the helper while it works, back on the hand-back. The active edge is brighter than the rest.
- **Working now is explicit.** The active helper gets a pulse ring and a tyrian disc; finished helpers get a pulse badge with a tick and their turn ticks fill in. The next action is written in present tense under the map.
- **No debug vocabulary on the main screen.** No token counts, run IDs, timings, tool-call lists or raw transcripts. The log is readable by the person who wrote the answers.

## What we did not copy

- Playful illustration tone and mascots.
- Dark near-black developer consoles as the base look.
- Lettered A/B/C quiz styling, unlabelled progress dots and adaptive progress that changes mid-flow.
- Invented time estimates on questions ("1 min").
- Corporate memo formats and internal jargon.
- Token totals, cost traces, latency, millisecond timestamps, raw event streams, Gantt charts and LLM prompts.
- Multi-tab debug panels and pan/zoom graph controls.
- Vendor screenshots, logos, icons or any other brand asset.
- Claims that an unlisted coding tool reads a file automatically. See [03-interop-and-sources.md](03-interop-and-sources.md).

## Our screens (what the findings became)

Screenshots of the built redesign, captured 2026-12-24 from the dev server with Playwright (Chromium 1.66.1, dark theme). The full set (7 states × 2 themes × 1440 and 375, plus 4 contact sheets composed in the browser by the same script) is written to `qa-shots/final-2026-12-24/` by `node scripts/qa-shots.mjs` and is ignored by git; the frames below are the ones kept in the repo for the reference pack.

| File | What it shows |
|---|---|
| [`ours/desktop-01-name.png`](ours/desktop-01-name.png) | Step 01 at 1440×900: one question, one field, quick-start panel, step rail, sticky footer. |
| [`ours/desktop-02-look.png`](ours/desktop-02-look.png) | Step 02: the four design-reference cards; the suggested card is tagged. |
| [`ours/desktop-03-clarify.png`](ours/desktop-03-clarify.png) | Step 08: quick yes/no rows, conflict tags, pace cards with real turn counts, extra animations toggle. |
| [`ours/desktop-04-review.png`](ours/desktop-04-review.png) | Step 10: the build ticket with Edit actions, 16-section contents and the Local stub notice. |
| [`ours/desktop-05-loop-mid.png`](ours/desktop-05-loop-mid.png) | Loop mid-run in Manual: working and verified helpers, ticks, packet, log with active row. |
| [`ours/desktop-06-loop-done.png`](ours/desktop-06-loop-done.png) | Loop at 100%: all badges, Copy and Download on, "Open the spec file". |
| [`ours/desktop-07-interop.png`](ours/desktop-07-interop.png) | Interop: file name picker, Copy/Download, tools table with official docs, contents, tested/not-tested cards, side card. |
| [`ours/phone-01-name.png`](ours/phone-01-name.png) | Step 01 at 375×812. |
| [`ours/phone-05-loop-mid.png`](ours/phone-05-loop-mid.png) | Loop at 375: mode slider, compact map, log under the map. |
| [`ours/phone-07-interop.png`](ours/phone-07-interop.png) | Interop at 375: stacked tool rows and controls; top bar reads “Back” and “Start over” inside the 20px gutter. |

## Files

| File | Covers |
|---|---|
| [01-spec-builders-and-wizards.md](01-spec-builders-and-wizards.md) | Six guides: Spec Kit, Typeform, Linear, Government of Alberta Design System, Screenrove onboarding research, Working Backwards PR/FAQ. |
| [02-agent-loop-viewers.md](02-agent-loop-viewers.md) | Eight viewers: Anthropic's research system, OpenBox, Solace Agent Mesh, LangSmith, OASM AI Studio, AgentView, Patchwork, Antigravity swarms. |
| [03-interop-and-sources.md](03-interop-and-sources.md) | Instruction-file table for Claude Code, Codex, Cursor, Gemini CLI and GitHub Copilot, plus what the app claims and does not claim. |

---

## Addendum — 2026-12-24, v3 (current app; the sections above describe the legacy wizard)

- **Study set for v3:** Raycast, Linear, Vercel, Teenage Engineering and Nous. What was taken: dense ruled layouts, mono micro-labels, a near-black field with one violet accent pair, flat surfaces with a 1px line, no decoration without a job. Identity stays original; no logos, screenshots or brand assets are copied.
- **Design law:** dark only; ground `#0B0B10`, surface `#14141C`, ink `#F2F0EA`, soft `#A7A5AE`, tyrian `#7B2D8E`, bright `#A855F7` used sparingly, line `#262633`, radius 4; Archivo + IBM Plex Mono; mono labels 11–12px uppercase, headlines 28–38px, body 15–17px; no gradients, glow, blur, emoji icons or placeholder text.
- **Product references kept:** Quiet paper, Swiss grid, Warm ledger, Night instrument (`src/v3/refs.ts`), each with tokens that feed the live preview. The preview is a token mock and says so; it is not a screenshot of a built app.
- **v3 screenshots (gitignored):** `qa-shots/v3-2026-12-24/1440/01-dump.png` through `07-loop-done.png`, the 375 set, and contact sheets `sheet-1440.png` / `sheet-375.png`, written by `node scripts/qa-shots.mjs`. Legacy frames in `ours/` are kept as history.
- **v3.1 (2026-12-24):** fresh QA set is `qa-shots/v3-2026-12-24-final/` — 15 states × 1440/375 (`01-dump-empty` … `15-keyboard-focus`) plus `sheet-1440.png` / `sheet-375.png`; the earlier `v3-2026-12-24/` set stays as history. Closing the win condition: `scripts/quality-gate.mjs` (20 briefs, blind rounds in gitignored `qa-quality/`) and `scripts/speed-pro.mjs` (keyboard Pro timing, 4.72s).
