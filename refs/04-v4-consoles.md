# 04 — V4 prompt, stream edit and acceptance consoles

Checked 2026-12-25 before the V4 build. These are the tools and patterns studied for the three-panel console on the one-screen Vortex surface. They are references for layout and behaviour only. The Vortex identity stays tyrian on dark with Archivo and IBM Plex Mono.

## Products studied

| Product | What it does well | What V4 takes |
|---|---|---|
| Raycast (raycast.com) | Dark instrument labels, compact mono metadata, one primary action per panel | Panel header with label left and status right; hairline border; no shadows |
| Linear (linear.com) | Dense list rows with state words (not colour alone), inline diffs and small mono badges | PASS/FAIL words beside rules; accepted/pending tags; line-number diff gutter |
| Cursor Composer | Edit as a reviewable delta: removed lines and added lines together, accept or reject per change | Stream edit turns plain English into a line-level diff with Accept and Revert |
| Claude Code / Codex CLI prompt handoff | One copy action, a visible prompt file name, a CLI command the repo really supports | Copy prompt, `prompt.md` download, real `node bin/vortex.mjs` line |
| Storybook / test runners | Deterministic check list with exact matched evidence | 11 acceptance rules, each with state, detail and the exact matched prompt text |
| GitHub pull request checks | Blocking checks stop merge; one fix path; re-run is visible | Copy locked while any blocking rule fails; one-click fix shows corrected text |

## Layout rules taken

- Three panels share one top edge: prompt (wider), changes, acceptance. Each panel is a flat `#14141C` card with a 1px `#262633` border and 4px corners.
- The prompt is the widest column (about 1.45fr). Changes and acceptance are equal weight (1fr and 1.05fr). At 1080px the prompt spans two columns and the other two sit below. At 760px and below all three stack.
- Every changed line carries a sign, a line number and mono text. Removed lines use dim ink with a strike; added lines use ink on the raised surface with a bright plus.
- State always carries a word: `PASS`, `FAIL`, `ACCEPTED`, `LINT FIX`, `Pending`, `COPY LOCKED`, `COPY UNLOCKED`.
- No gradients, glow, glass blur, emoji or fake preview. Real screenshots from the 71-card library stay below the console.

## What V4 does not copy

- No chat bubbles, no streaming token animation, no fake model narration. Local rules are synchronous and the result is a compiled prompt.
- No editor syntax theme beyond one ink colour on the dark ground.
- No "undo history" tree: accepted changes are a short list with one Revert per entry.
