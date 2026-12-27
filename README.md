# Vortex V14

Vortex turns a rough idea into a plan, a design file and a build loop inside a folder you choose. It runs as a standalone desktop app window (Tauri source is in place; the runnable shell on this repo is the labeled Electron fallback), and it also has `vortex run`, `vortex iterate`, `vortex launch`, `vortex doctor` and `vortex install`. Version **14.0.0**. No key is needed, and nothing is sent to a model unless you set an optional model key.

## Install and open

Needs Node 22.18 or newer. Run these in Windows PowerShell, in order. macOS and Linux use the same commands.

```powershell
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm link
vortex --version
vortex doctor
vortex install --all
vortex "a private galaxy music library"
```

- `npm install` builds `dist/` and installs the Electron fallback window. The Electron binary downloads on the first window open.
- `vortex --version` prints `14.0.0`.
- `vortex doctor` prints one row per check with `PASS`, `MISSING` or `BLOCKED` and a one-line fix.
- `vortex install --all` writes slash and skill adapters for OpenCode, Claude Code, Codex and Freebuff. Add `--project` to also write the project copies.
- `vortex` opens the window empty. `vortex "idea"` opens it with the idea filled in.
- The Tauri window is unproven here. To try it: `npm run desktop:build` (needs Rust, the Tauri 2 prerequisites and WebView2 on Windows). The CLI uses the Tauri binary when it exists.
- The runnable window on this machine is the **Electron fallback**. It is labeled in the app.

Inside a coding tool after `vortex install --all`:

| Tool | How to call it | Adapter file |
| --- | --- | --- |
| OpenCode | `/vortex` | `~/.config/opencode/commands/vortex.md` |
| Claude Code | `/vortex` | `~/.claude/skills/vortex/SKILL.md` |
| Codex | `$vortex` or the skills picker | `~/.agents/skills/vortex/SKILL.md` |
| Freebuff | `/vortex` or the `/skills` picker | `~/.agents/skills/vortex/SKILL.md` |

## What the app does

1. **Nine questions:** idea, who it is for, features, look and feel, success in one line, what it must not be, skill level, time budget, plus optional specifics. Missing answers use labeled defaults.
2. **Readback:** shows what it heard and three editable assumptions.
3. **Clarity board:** three cards (Clear, Vague, Missing), each with a one-click suggested answer.
4. **Design picks:** look (base card from the 71-card library), font specimen, palette with measured contrast, material, composition and motion. Real hex values and font names, not adjectives.
5. **Taste cards:** core and optional cards; turning one on changes the plan and the prompt. MapToPoster, Pixelcore and Cloud Lab are skipped and not offered.
6. **Plan:** a rubric score out of 50 (normal bar 42, hero bar 45, no category below half) and `.vortex/DESIGN.md` written inside the chosen folder.
7. **Build loop:** choose a lane, confirm the folder, then Vortex takes a before snapshot, writes `.vortex/VORTEX-PROMPT.md`, runs the lane, shows plain-English progress and a before/after checkpoint. Keep, Send back or Undo by hash. History is numbered and every turn can be reopened.
8. **Ending screen (hero):** eight agent boxes (Interviewer, Reference hunter, Architect, Design, Spec writer, Critic, Builder, Reviewer) with real states and one plain line each; no fake percentage and no fake tick. Top line: file count, folder and the last agent write.
9. **Next moves:** at most three moves, best first, from real gaps in the folder or plan. One click queues a move into the next turn's prompt (`.vortex/NEXT.md`).
10. **Edit turn:** one dump box, split into parts, a parts picker, one reaction chip per part (keep, bigger, calmer, different, drop), a delta card per part, a grounded prompt with a linter, saved as `.vortex/SENT.md`, a before/after checkpoint and Undo by hash.
11. **Export:** writes `AGENTS.md` (Codex), `CLAUDE.md` (Claude Code) and `OPENCODE.md` (OpenCode), then prints the exact next command (`cd "<folder>" && codex`, or `claude` / `opencode`).

## Build lanes

Every lane gets the same prompt file `.vortex/VORTEX-PROMPT.md`, a before snapshot and a history entry. Every write stays inside the chosen folder.

| Lane | Command line | Status on this machine | Install line |
| --- | --- | --- | --- |
| OpenCode | `opencode run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Not installed here. Clear refusal only. Live run not proven here. | `npm install -g opencode-ai` |
| Claude Code | `claude -p "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Not installed here. Clear refusal only. Live run not proven here. | `npm install -g @anthropic-ai/claude-code` |
| Codex | `codex exec "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Not installed here. Clear refusal only. Live run not proven here. | `npm install -g @openai/codex` |
| Freebuff | `freebuff run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Not installed here. Clear refusal only. Live run not proven here. | Install Freebuff from freebuff.com, then run `freebuff login` |
| Custom command | `<your command> "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Proven with a real long-running process for Stop. | Type the command in the Custom command box. |
| Labeled stub lane | built-in stub runner, no CLI | **Labeled, proof only, live-proven:** writes real files (`index.html`, `styles.css`, `app.js`, `check.mjs`) into the chosen folder. | Built in. |

## Commands

```powershell
vortex                                      open the window in this folder
vortex "a private galaxy music library"    open the window with the idea filled in
vortex run "<idea>" --tool opencode --stdout   non-interactive prompt compile
vortex run --file brief.md --out .vortex   read the idea from a file
vortex launch --tool claude --idea "<idea>" --return-file .vortex/VORTEX-PROMPT.md
vortex iterate --change "make the list calmer"  one delta in an existing project
vortex iterate --undo                      restore the last iteration snapshot
vortex doctor                              check Node, PATH, folder, lanes, design file, snapshots, last turn, adapters
vortex install --all                       write the slash and skill adapters
```

`vortex run` options include `--tool chat|claude|opencode|codex|freebuff`, `--who`, `--features`, `--look-stream`, `--success`, `--not`, `--skill`, `--time`, `--file`, `--out`, `--stdout`, `--json`, `--no-paste`, `--attach <file>`, `--edit "<sentence>"`. Exit code is 0 only when the prompt linter passes.

## `vortex doctor`

Prints one row per check, each marked `PASS`, `MISSING` or `BLOCKED`, with a one-line fix:

- Node 22.18 or newer
- `vortex` on PATH
- Library data present (71 cards)
- Taste file path
- Model lane or local mode
- Adapters: OpenCode, Claude Code, Codex, Freebuff
- Build folder (the folder it will build in)
- CLI lanes: OpenCode, Claude Code, Codex, Freebuff, with the version found on PATH
- Design file (`.vortex/DESIGN.md`)
- Snapshot folder (`.vortex/snapshots`)
- Last turn (from `.vortex/history.json`)
- Desktop window shell

Exit code is 0 when nothing is `BLOCKED`. `MISSING` rows are optional until you install a lane or run a build turn; each row prints its fix.

## Honest labels

- **Proven on this machine (Linux, Electron fallback):** window shell; full idea to export flow on the labeled stub lane; snapshot and Undo by hash; Stop on a custom-lane process; ending agent board; ranked next moves; one-dump edit turn; delta cards; prompt linter; `.vortex/SENT.md`; numbered history; export files; `vortex doctor`; clean install in a fresh temp home.
- **Needs your Windows PC:** Windows run, Tauri compile, WebView2 window, the Windows install path.
- **Not built or not proven here:** live OpenCode, Claude Code, Codex and Freebuff runs (none is installed on this machine, so they refuse clearly); a real screenshot of a live agent's running app; voice dictation; Tauri desktop binary.
- **Screenshots:** the PNG files in `docs/screenshots/` are local Linux fallback captures. They are not on GitHub. The PNG push path is closed.

## Verification and proof

```powershell
npm run typecheck
npm run lint
npm run build
npm test
```

Proof artifacts are in `proof/`. Start with `proof/slice5-runs.txt` (two full runs), `proof/slice5-install.txt` (clean install), `proof/slice5-doctor.txt` (doctor rows), `proof/slice4-proof.txt` (ending, next moves, edit turn) and `proof/slice3-proof.txt` (build loop). The plain-English morning pack is `docs/MORNING.md`, the click-through script is `docs/DEMO-SCRIPT.md`, and the full report is `docs/REPORT-OVERNIGHT-USE-ASAP.md`.

## Legacy web UI (not the product path)

The earlier V2-V10 web UI is untouched for history only. It is not how Vortex is used now. To open it for reference: `npm run dev` and `http://localhost:3000/legacy.html`.
