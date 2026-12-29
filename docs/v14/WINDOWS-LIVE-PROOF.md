# Windows live proof — one sitting for A01, A02, A09, A10, A12, A13

- Purpose: capture the six live proofs that cannot run in this Linux VM, in one Windows sitting.
- Scope: A01 real Electron window, A02 live host slash, A09 live OpenCode background turn with real checkpoint screenshot and real `SENT.md`, A10 live loop, A12 Galaxy through-app delta, A13 fresh Windows install with doctor and NSIS/Tauri.
- Rules: no secrets or API keys in any file. Do not mark a row PASS from this packet until the artifacts are reviewed. A02, A09, A10, A12, A13 stay PARTIAL until their live artifacts exist and are checked. No V15.
- Script: `scripts/windows-live-proof.ps1`. It runs the automatic commands, captures screen shots at the named prompts, collects logs and writes `RESULT.md` plus a zip to send back. At the A02 prompt it records the host and slash in `logs\a02-launch.txt`; at the A10 prompt it records the visible loop labels in `logs\a10-loop.txt`.
- Reviewer: `scripts/review-windows-live-proof.mjs` + `docs/v14/LIVE-PROOF-REVIEW.md`. Run it on the returned zip before any row closes.

## Before you start

1. Windows 10 or 11 x64 laptop, Node 22.18 or newer (Node 24 is fine), Git, PowerShell 5.1 or 7.
2. OpenCode installed and logged in (`opencode --version`). For A02 also install Claude Code, Codex or Freebuff if you want their live slash proof.
3. Network access for `npm install` and the first Electron runtime download.
4. Repo checkout at the R6 commit or later (`git clone https://github.com/jgundara07-afk/vortex-app.git`).
5. A Galaxy checkout for A12 (path passed as `-GalaxyDir`). Use a branch or clean tree; the script records `git status` and a diff patch.
6. Do not paste keys or tokens into any prompt, log or screenshot. The script never asks for secrets.

## Exact commands

From the `vortex-app` folder in Windows PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\windows-live-proof.ps1 -GalaxyDir "C:\path\to\galaxy" -OpenCodeModel ""
```

If the script is blocked by policy, run the same file with:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\windows-live-proof.ps1 -GalaxyDir "C:\path\to\galaxy"
```

The script creates:

```
docs\v14\live-proof\windows-<timestamp>\
  RESULT.md                    summary checklist with PASS/FAIL/MISSING per proof
  summary.json                 machine-readable summary
  logs\                        every command log and exit code
  screenshots\                 expected screenshots listed below
  fixture-project\             A02/A09/A10 OpenCode fixture with .vortex artifacts
  fresh-clone\                 A13 fresh clone, build, doctor, pack, NSIS artifacts
  galaxy\                      A12 before/after git status, diff patch, checks
docs\v14\live-proof\windows-<timestamp>.zip   zip to send back
```

## Automatic steps (script runs these)

- `node --version`, `npm --version`, `git rev-parse HEAD`.
- `npm install`, `npm run build`, `node bin\vortex.mjs --version`, `node bin\vortex.mjs doctor --json` (saved as `logs\doctor.json` and `logs\doctor.txt`).
- `node bin\vortex.mjs install --all` (adapters under `%USERPROFILE%`: OpenCode `~/.config/opencode/commands/vortex.md`, Claude `~/.claude/skills/vortex/SKILL.md`, Codex/Freebuff shared `~/.agents/skills/vortex/SKILL.md`).
- A01 window screenshots through the real Electron window:
  - `node_modules\.bin\electron.cmd desktop\electron\main.cjs --idea="private galaxy music library" --screen=home --screenshot="<out>\screenshots\A01-window-1440x900.png" --width=1440 --height=900`
  - same with `--width=768 --height=900` to `A01-window-768x900.png`.
- Creates `fixture-project` with a `README.md` and opens the app there for the live build.
- Fresh clone for A13: `git clone`, `npm install`, `npm run build`, `node bin\vortex.mjs --version`, `doctor`, `install --all`, `npm pack`, then `npm install --no-save electron-builder` and `npm run desktop:dist:win`. Expected installer: `fresh-clone\release\Vortex-Setup-14.0.0.exe`. Optional Tauri: `npm run desktop:build` (needs Rust and Visual Studio Build Tools); record whether it builds.

## Manual steps, expected screenshots, what to send back

| Row | What to do | Expected screenshot (save in `screenshots\`) | Artifacts checked by the script / send back |
|---|---|---|---|
| A01 window | Script captures the real Electron window automatically on Windows. Confirm no localhost URL bar and no terminal; the V mark, Home title and Start button are visible. | `A01-window-1440x900.png`, `A01-window-768x900.png` | `logs\a01-window.log`, both PNGs; confirm real window (not browser). |
| A02 live slash | In `fixture-project`, start OpenCode and run `/vortex a private galaxy music library`. The Vortex app window should open prefilled with the idea. Finish the ideas/questions in the window until the prompt is written, or close it to cancel. Wait for the prompt when the app closes. | `A02-host-slash.png` (window prefilled with the idea) | `fixture-project\.vortex\VORTEX-PROMPT.md` (not `CANCELLED`), `logs\a02-launch.txt`; host name and slash used. If the host cannot run `/vortex`, record the exact error and try `/skills` for Freebuff or `$vortex` for Codex. |
| A09 live OpenCode turn | In the app: turn Pro on, open Build, choose folder `fixture-project`, choose lane `OpenCode (first)`, press Start build. Let a real OpenCode turn run with a real prompt and files. At the checkpoint take the screenshot, then press Send back with one plain line (for example "Make the heading shorter"); confirm `.vortex\SENT.md` is written and contains tool, folder, mechanism, session and text. Also record the plain log and the collapsed raw log. Stop a second run once to prove cancel kills the process tree if time allows. | `A09-checkpoint.png` (real checkpoint of the built app), `A09-sentback.png` (optional) | `fixture-project\.vortex\SENT.md`, `fixture-project\.vortex\history.json`, `fixture-project\.vortex\snapshots\`, `logs\a09-open-editor.txt`; OpenCode command/version. `sent` must be true only when the host really sent. |
| A10 live loop | During the live A09 run, capture the run/loop view with orchestrator or stage labels, percentage boxes, plain log, checkpoint state, auto/manual choice and blocked/decision copy. Click manual if available and record whether stages wait for approval. When the script prompts, type the visible loop labels so it writes `logs\a10-loop.txt`. If the installed build has no live-loop view, save the current build screen and mark A10 BLOCKED; do not call it PASS. | `A10-live-loop.png`, and `A10-live-blocked.png` if a blocked state appears | `logs\a10-loop.txt` with visible stages, percentages, mode, blocked and decision text. `logs\a10-open-version.txt` is optional manual evidence. |
| A12 Galaxy through-app delta | From the app started in the Galaxy folder (`node bin\vortex.mjs --cwd "C:\path\to\galaxy"`), run a design delta and one metadata delta through the app and live OpenCode. Keep before/after screenshots of the changed screen. Run the Galaxy build and the section 12 functional checks if present. | `A12-galaxy-before.png`, `A12-galaxy-after.png` | Required by the reviewer: `galaxy\before-status.txt`, `galaxy\after-status.txt`, `galaxy\galaxy-diff.patch` (must contain real diff lines, not only the command header). Optional manual evidence if section 12 checks exist: `galaxy\checks.log`, `galaxy\rubric.txt`. |
| A13 fresh install | Script runs the fresh clone install and NSIS build. Manually run the produced `Vortex-Setup-14.0.0.exe` once, open Vortex from the Start menu, then run `vortex doctor` in a new PowerShell. `npm run desktop:build` (Tauri) is optional; record result. | `A13-doctor.png` (short OS-correct doctor), `A13-installed-app.png` (Start-menu app window) | Required by the reviewer: `fresh-clone\release\Vortex-Setup-14.0.0.exe`, `fresh-clone\doctor.txt`, `fresh-clone\pack.txt`, `fresh-clone\desktop-dist-win.log`, both screenshots. Optional: `fresh-clone\tauri.log`. If the NSIS build fails, the log shows why and A13 stays PARTIAL. |

## What to send back

1. Zip `docs\v14\live-proof\windows-<timestamp>.zip` (the script makes it).
2. A short message with the timestamp, the result line from `RESULT.md`, and any step you skipped or that failed.
3. Do not send secrets, API keys or `.env` files. The script never collects them.
4. Before any row closes, the reviewer runs `node scripts/review-windows-live-proof.mjs --zip docs/v14/live-proof/windows-<timestamp>.zip`. Required artifacts and verdict rules are in `docs/v14/LIVE-PROOF-REVIEW.md`. The checker reads real PNG sizes, matches `RESULT.md` and `summary.json` lines, and prints CLOSED / PARTIAL / FAIL per row.

## Pass condition per row

- A01 PASS stays as the existing Electron window PASS; the Windows capture proves the physical desktop window if all three checks hold: real window, V mark/Home/Start visible, no localhost or terminal.
- A02/A09/A10/A12/A13 only close when their real host/turn/folder/Galaxy/Windows artifacts above exist and the reviewer checks them. The checker prints PARTIAL with the exact missing artifact for a missing or empty file, FAIL for an unreadable or invalid artifact, and CLOSED only when all required evidence is valid. A human reviewer still reads the CLOSED artifacts.
- A10 demo evidence (R6 stub-run screen) is not a live proof. It stays PARTIAL until `A10-live-loop.png` and the live log exist.
- No row is marked PASS on a script exit code alone.
