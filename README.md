# Vortex V14

Vortex turns a rough idea into a plain plan, a look (palette, type, feel) and a build prompt. Version **14.0.0**. No key is needed, and nothing is sent to a model.

**Built from Vortex rules. No model lane ran.**

This README states what is checked as of Gate 6 turn 2 (Dec 2026) and marks everything else as unproven. See [docs/INSTALL-PROOF.md](docs/INSTALL-PROOF.md) for the exact install checks run here, [docs/SHELL-DECISION.md](docs/SHELL-DECISION.md) for why Electron is the release shell for now, and [docs/PROOF.md](docs/PROOF.md) for earlier screen evidence.

Still unproven: running any command on a Windows laptop, the NSIS installer build and install/uninstall, the Electron window on Windows (and in this Linux container, where required system libraries are missing), the Tauri build, live lane runs, and microphone dictation with a real local speech model.

## Install on Windows

Needs Node 22.18 or newer (Node 24 works). Run these in Windows PowerShell. Two install paths exist: the npm CLI package and the Electron NSIS installer. Each has parts checked on Linux and parts that still need Jatin's Windows laptop.

### A. From source (developer checkout)

```powershell
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm link
vortex --version
vortex doctor
vortex install --all
```

- `npm install` installs dependencies and runs `scripts/postinstall.mjs`, which builds `dist/` when TypeScript and Vite are present.
- `npm link` puts `vortex` on PATH using the `bin.vortex` entry in `package.json`.
- `vortex --version` prints `14.0.0`.
- `vortex doctor` prints one row per check with `PASS` (shown as `OK`), `MISSING` (shown as `NOT SET UP`) or `BLOCKED` (shown as `NEEDS A FIX`) and a one-line fix. `vortex doctor --json` prints the rows as JSON.
- `vortex install --all` writes the launcher shims for OpenCode (`~/.config/opencode/commands/vortex.md`), Claude Code (`~/.claude/skills/vortex/SKILL.md`), and one shared Codex/Freebuff skill (`~/.agents/skills/vortex/SKILL.md`). Add `--project` to also write the project copies next to the current folder.

### B. From the packed npm tarball

```powershell
npm pack
npm install -g ./vortex-14.0.0.tgz
vortex --version
vortex doctor
vortex install --all
```

- `package.json` has a `files` allowlist and stays `private: true` (it is not published to the npm registry). A pack is about 7 MB and includes `bin/`, `src/`, `dist/`, `desktop/`, `src-tauri/`, `commands/`, the postinstall/build helpers and `README.md`; docs and screenshots are excluded.
- Node cannot strip TypeScript under `node_modules`, so the CLI is bundled to plain JavaScript in `dist/cli/vortex.mjs` by `scripts/build-cli.mjs` during `npm run build`. `bin/vortex.mjs` runs that bundle when installed and falls back to `bin/cli-src.mjs` in a source checkout before a build.
- Electron is a production dependency. Electron 45 downloads its runtime on first launch, so the first `vortex` window may take longer and needs a network connection. npm 11 can skip lifecycle scripts; the prebuilt `dist/` still works for the CLI, and `npx install-electron` can fetch the Electron runtime manually if needed.
- `vortex launch` uses a built Tauri binary when present, otherwise the Electron fallback window. The packaged Windows installer (path C) is the normal way to give someone the window without the CLI.

### C. Windows installer (Electron fallback, NSIS)

The shell decision is recorded in [docs/SHELL-DECISION.md](docs/SHELL-DECISION.md): **Electron fallback is the Windows release shell for now**; Tauri stays source-only until it reaches IPC parity and is verified on the laptop.

`desktop/electron/electron-builder.yml` configures a current-user NSIS installer (`Vortex-Setup-14.0.0.exe`, no admin prompt, Start Menu and Desktop shortcuts). To build it on a Windows machine (or Wine):

```powershell
npm install
npm install --no-save electron-builder
npm run desktop:dist:win
```

- `desktop:dist:win` runs `node scripts/make-icons.mjs` (creates `src-tauri/icons/icon.ico`, which is gitignored) and then `electron-builder --win nsis --config desktop/electron/electron-builder.yml`.
- `electron-builder` is **not** a dependency in this repo, and the installer was **not** built or run here.
- The installer is unsigned unless a code-signing certificate is added, so Windows SmartScreen will warn on first run.
- An alternate Tauri NSIS config (`bundle.windows.nsis`, current-user, embedded WebView2 bootstrapper) is in `src-tauri/tauri.conf.json`. It is not built; Tauri needs Rust, Cargo, MSVC Build Tools and WebView2, which were not available here.

### What is checked here and what is not

Checked on Linux (see [docs/INSTALL-PROOF.md](docs/INSTALL-PROOF.md)):
- `npm pack` allowlist and size.
- Global install from the packed tarball into a temporary prefix (`npm install -g --prefix ... --offline`).
- Installed `vortex --version`, `vortex packs --json`, `vortex install --all` into a temporary home, idempotent second run, `--yes` backup, and `vortex doctor --json` before/after.
- Config syntax/fields for the Electron NSIS file and Tauri NSIS block; `scripts/postinstall.mjs` no-op when build tools are absent.

Not checked here (needs Windows):
- PowerShell `npm link`, execution on Windows, and installed Electron window launch on Windows or here (this container lacks `libglib-2.0.so.0`).
- Building or running the NSIS installer, install/uninstall, shortcuts, SmartScreen/antivirus.
- Tauri build and window, live coding-tool lanes, and microphone dictation.

## What the app does today

The flow in the browser UI, which is what the slice 8 eval ran in Chromium:

1. **Idea:** one line, then **Let's go**.
2. **Nine questions:**
   1. What do you want to build?
   2. Who is it for?
   3. What are the main things it should do?
   4. Look and feel?
   5. What would make this successful?
   6. What should it absolutely not be?
   7. Skill level (Beginner or Builder)
   8. Time budget (one weekend, one week, two weeks, Pro)
   9. Anything else? (optional)
3. **Beginner path:** on every question the primary button works with the answer as typed, and **Not sure** fills a plain default. A blank answer is read as the same default everywhere: `you first`, `do the main job well`, `something calm and clear`, `the main task works end to end`, `no filler`, `Beginner`, `one weekend`, `Nothing else.` The readback, the plan, `DESIGN.md` and the prompt all print those same words.
4. **Readback:** what Vortex heard, plus three editable assumptions and one line of clarity suggestions.
5. **Look:** a style card from the style library (up to 71 cards, reordered to fit the idea), a palette (with measured contrast), a type pairing, a material and a composition. Turning **Pro** on shows extra style cards and taste cards; turning a taste card on changes the plan and the prompt.
6. **Plan:** a design check score out of 50 (10 areas, 5 points each; 42 is the pass mark, 45 or more is excellent). The score is computed from the picks in the plan: turning taste cards on or off, changing the material or dropping a card moves it. It is a check on the plan, not on built code.
7. **Build:** choose a lane, confirm the folder. In the Electron window Vortex writes `.vortex/VORTEX-PROMPT.md` inside that folder, runs the lane, and records a history entry. **In the browser (dev server) no folder can be opened**: the build screen says so, and the eval recomposed the prompt text with the same shipped `buildPromptText` function instead.

## Build lanes

Every lane gets the same prompt file `.vortex/VORTEX-PROMPT.md`, which points at `.vortex/DESIGN.md` and the plan.

| Lane | Command line | Status |
| --- | --- | --- |
| OpenCode | `opencode run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Adapter and command wired. Live run not proven. |
| Claude Code | `claude -p "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Adapter and command wired. Live run not proven. |
| Codex | `codex exec "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Adapter and command wired. Live run not proven. |
| Freebuff | `freebuff run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Adapter and command wired. Live run not proven. |
| Custom command | `<your command> "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Command box in the app. Stopping a long-running custom process was shown in slice 3 (Linux Electron); not re-checked in slice 8. |
| Labeled stub lane | built-in stub runner, no CLI | Labeled as a stub in the app. It writes real files (`index.html`, `styles.css`, `app.js`, `check.mjs`) into the chosen folder. |

Prompt file path: `<chosen folder>/.vortex/VORTEX-PROMPT.md`. Design file: `<chosen folder>/.vortex/DESIGN.md`.

## What is proven and what is not

**Proven (Linux, Chromium 1440×900 and 375×812, dev server, empty storage):**

- Unit and logic tests: `npm test` (Vitest). Typecheck, lint and the Vite build pass.
- The browser flow idea → nine questions → readback → look → plan, with 0 console errors across 10 diverse briefs (see `docs/REPORT-SLICE8.md`).
- The plan score reacting to the plan picks, and blank answers printing the readback defaults in the prompt text (both covered by `tests/slice8.test.ts`).
- The prompt text produced by the shipped `buildPromptText` function.

**Not proven (needs a real Windows PC with a display):**

- Running the Windows install path on Windows (`npm link` or the tarball install), the NSIS installer build/install/uninstall, and the Electron window on Windows.
- Every Electron window path on Windows: opening the window, choosing a folder, writing `.vortex/DESIGN.md` and `.vortex/VORTEX-PROMPT.md` to disk, running a lane, the before/after snapshot and Undo. The window could not be launched in this container because system libraries are missing.
- The Tauri desktop build (`npm run desktop:build`).
- Live runs of OpenCode, Claude Code, Codex and Freebuff.
- Microphone dictation with a real local speech model. The typed/paste fallback is checked; the local voice interface, labels and permission step are in place but the microphone path is unproven.

## Tests

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

The unit tests cover the design engine, prompt text, plan wording, delta asks, the CLI, installer/doctor checks and the build core. The slice 8 browser eval is a scratch script and is not committed. Screenshots from slices 0, 3, 4, 6, 7 and 8 are in `docs/shots/`; `docs/PROOF.md` indexes them.

## Legacy web UI

The earlier V2–V10 web UI is untouched for history only. To open it: `npm run dev` and `http://localhost:3000/legacy.html`.
