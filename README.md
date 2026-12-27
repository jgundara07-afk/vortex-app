# Vortex V14

Vortex turns a rough idea into a full PRD, a developer prompt, a visual reference pack and a watched build loop. It runs as a standalone desktop app window (Tauri primary, labeled Electron fallback), as `/vortex` slash adapters in your coding tool, and as a non-interactive `vortex run` command. All paths use one shared core engine. No key is needed, and nothing is sent to a model unless you set up the optional model lane.

## Install and slash (start here)

Needs Node 22.18 or newer. Run these in Windows PowerShell (macOS and Linux use the same commands):

```powershell
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm link
vortex doctor
vortex install --all
```

Then open the folder you want to build in, and use any of these:

```powershell
vortex
vortex "private galaxy music library"
vortex run "barber booking app" --tool opencode --stdout
```

`vortex` and `vortex "idea"` open a standalone Vortex window, with the idea filled in when one is given. They never open a terminal questionnaire or a localhost page as the product. `npm install` builds `dist/` and installs the Electron fallback window. To use the Tauri window instead, run `npm run desktop:build` once (needs Rust, the Tauri 2 prerequisites and WebView2 on Windows); the CLI picks the Tauri binary when it exists. The fallback window is labeled **Electron fallback** in the title bar area of the app.

Inside your coding tool after `vortex install --all`:

- **OpenCode:** type `/vortex`. The launcher opens the same standalone Vortex app window with the idea filled in.
- **Claude Code:** type `/vortex`.
- **Codex:** type `$vortex` or pick `vortex` from the skills picker. Codex has no custom `/vortex` slash command; the skill file is the adapter.
- **Freebuff:** type `/vortex` (installed skill) or pick it from the `/skills` picker. Desktop reads `.agents/skills`. Docs: https://docs.freebuff.page/composer and https://freebuff.com/docs/skills.

The slash command never opens a browser or localhost page. It starts `vortex launch --tool <tool> --idea "..." --return-file .vortex/VORTEX-PROMPT.md`, which opens the same standalone app window and waits for it to close. When you press Build, the launcher arms a same-turn return: `.vortex/DONE` is written and the host reads `.vortex/VORTEX-PROMPT.md` in full. If the host cannot return in the same turn, Vortex logs a session push with the exact resume command in `.vortex/SENT.md`, or falls back to the clipboard and says so. Cancel or closing the window before Build writes `.vortex/CANCELLED` and sends nothing. Every send is logged in `.vortex/SENT.md`.

`vortex install` writes small launcher shims only:

| Tool | Global path | Project path (with `--project`) |
| --- | --- | --- |
| OpenCode | `~/.config/opencode/commands/vortex.md` | `.opencode/commands/vortex.md` |
| Claude Code | `~/.claude/skills/vortex/SKILL.md` | `.claude/skills/vortex/SKILL.md` |
| Codex | `~/.agents/skills/vortex/SKILL.md` | `.agents/skills/vortex/SKILL.md` |
| Freebuff | `~/.agents/skills/vortex/SKILL.md` (shared with Codex) | `.agents/skills/vortex/SKILL.md` |

Flags: `--opencode`, `--claude`, `--codex`, `--freebuff`, `--all`, `--project`, `--yes`. Vortex never overwrites a differing file without a diff summary and a confirm; on confirm it keeps a timestamped `.bak-*` backup first.

## What the app does

1. **Nine plain questions:** idea, who it is for, features, look and feel, success in one line, what it must not be, skill level, time budget, plus optional specifics. Missing answers are labeled defaults or labeled assumptions.
2. **Readback:** at most three clarifying questions for thin answers, then an editable readback of the product.
3. **Clarity recommendation board:** overall recommendations across the whole product. Decisions that are clear stay collapsed with a check, why and change. Unclear or taste-defining groups open with at most three choices: font specimens, colour shown on a real surface, material recipe, base reference rows. Beginner sees at most 6 groups, with defaults preselected. Keys: `Up/Down` move, `Enter` expand or collapse, `1-3` change or pick, `a` accept all, `s` skip all, `v` see all groups, `o` open reference, `Esc` back.
4. **Plan and linter:** the compiled prompt is checked by the prompt linter. The linter count is honest; a failing check blocks the build.
5. **Build loop:** writes `.vortex/VORTEX-SPEC.md`, `.vortex/VORTEX-PROMPT.md`, `.vortex/REFERENCES.md`, `.vortex/vortex-session.json` and the visual reference pack in `.vortex/references/`. Build writes `.vortex/DONE` and pushes the prompt back to your tool.

The prompt is never compressed. It includes the full PRD, the full developer prompt, the anti-slop block verbatim, backend inference, the visual rubric, the reference-pack instruction and acceptance checks. It also writes `.vortex/AGENTS.md` for the coding agent.

## `vortex run` (non-interactive)

```powershell
vortex run "<idea>" --tool opencode --stdout
vortex run --file brief.md --out .vortex
Get-Content brief.md -Raw | vortex run
```

Options: `--tool chat|claude|opencode|codex|freebuff`, `--who`, `--features`, `--look-stream`, `--success`, `--not`, `--skill beginner|builder|pro`, `--time`, `--file`, `--out`, `--stdout`, `--json`, `--no-paste`, `--attach <file>`, `--edit "<sentence>"`. Clarifying questions go to stderr and never block. Exit code is 0 only when the prompt linter passes; otherwise 3 with the failing checks printed. `--attach` adds `user-attach-N.png` to `.vortex/references/` and lists it in `references.json` and `REFERENCES.md`.

## Reference pack

Every first build writes real PNG files:

- `.vortex/references/base.png` (chosen base reference)
- `.vortex/references/accent.png` (accent stamp or mixed card)
- `.vortex/references/font-specimen.png`
- `.vortex/references/palette.png` (palette on a real UI surface)
- `.vortex/references/material.png` (material recipe)
- `.vortex/references/user-attach-N.png` (your screenshots or briefs)
- `.vortex/references.json` and `.vortex/REFERENCES.md`

The prompt's first instruction is: before coding, view every image in `.vortex/references/`, then state in the report what you see in each image. If the host cannot view images, the agent must stop and report vision unavailable, and must not guess design from names.

## Iteration mode (same project)

Run `vortex` (or `/vortex`) again in a project that already has `.vortex/vortex-session.json`. Vortex reads the current prompt, references, session, last report and screenshots, then opens Iteration mode with three rows:

1. What do you not like?
2. What do you want to change?
3. What do you want to add or improve?

Plus a collapsed **More specific** dropdown (`Tab`), **Attach** (`Ctrl+A`), **Talk to agent** (`Ctrl+T`) and one **Send delta** (`Ctrl+S`). Vortex translates the simple ask into one specific delta with exact files, numbers, a **Keep exactly** list, a **Do not touch** list, remove and add lines, and acceptance checks. Sends are pushed into the same host session, logged in `.vortex/SENT.md`, and saved under `.vortex/iterations/NN-ask.md`, `NN-delta.md` and a `NN-before/` snapshot. Before and after percentages show on the result screen. `Ctrl+U` (or `vortex iterate --undo`) restores the last before snapshot and writes a revert delta. If an ask would break the anti-slop rules or scope, Vortex shows a pushback once; press `Ctrl+S` again to override.

Non-interactive iteration:

```powershell
vortex iterate --not-like "the galaxy view is distracting" --change "make the list calmer" --add "sort by most played"
vortex iterate --undo
```

## Design tokens and quality gate

Muted dark purple theme, dark only, no emoji, original marks only:

| Token | Hex |
| --- | --- |
| ground | `#171126` (music builds use `#120E1E`) |
| surface | `#211839` (music `#1B1530`) |
| raised | `#2B2147` (music `#241B42`) |
| ink | `#F4F0FF` |
| soft | `#A99BC7` |
| accent | `#7B2D8E` |
| bright active only | `#A855F7` |
| line | `#382E57` (music `#332A52`) |

Font pairing: Space Grotesk + IBM Plex Mono for music and space builds, Archivo + IBM Plex Mono for booking, Instrument Sans + JetBrains Mono otherwise. Generic Inter is banned unless you pick it on purpose after seeing the alternatives; the clarity board does not offer it by default.

The prompt includes a 10-item visual rubric and a rule that a functional pass with a visual fail is not done. The agent must compare 1440 and 375 screenshots against the chosen reference and has a maximum of 3 visual delta passes. A working Galaxy Music Library proof fixture, before and after screenshots and rubric scores are in `proof/`.

## `vortex doctor`

Checks Node 22.18+ (with the exact upgrade line and fresh-clone recovery when older), `vortex` on PATH, reference library, taste path, model lane (local mode by default), and installed adapters, each with an exact fix. It also prints the auto-push mechanism per host and how to test it.

## Local only and model lane

- Works with no key and no network: all screens, local inference, ranking, the 71-card reference library, prompt compiler, linter, reference pack PNG generation, iteration translator, adapters, doctor and `.vortex` storage.
- Model lane: optional. Without a model configured, `vortex run` uses local rules and says so. `/api/infer`, `/api/edit` and `/api/run` in the legacy web app return `no model configured` when no model environment is set.
- No accounts, no payments, no remote marketplace, no invented authors. Keys never go in committed files.

## Verification and proof

From the repo root:

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

Proof artifacts from the V13 build are in `proof/`: terminal transcripts, clarity board counts, reference pack files, Galaxy before/after screenshots with rubric scores, adapter files, fresh-clone transcript and iteration deltas. `proof/STATUS.json` records slice status and percentages. The full V13 report is in the vault at `Freebuff messages/Vortex/REPORT-V13.md`.

## Legacy web UI (not the product path)

The earlier V2-V10 web UI is untouched for history only. It is not how Vortex is used now and it is not required for install or slash. To open it for reference: `npm run dev` and `http://localhost:3000/legacy.html`. The terminal app, slash adapters and `vortex run` are the V13 product path.
