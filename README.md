# Vortex V14

Vortex turns a rough idea into a plain plan, a look (palette, type, feel) and a build prompt. Version **14.0.0**. No key is needed, and nothing is sent to a model.

This README states what is proven as of slice 8 (Dec 2026) and marks everything else as unproven.

See [docs/PROOF.md](docs/PROOF.md) for every screen at 1440×900 and 375×812 with before/after pairs, and [docs/REPORT-SLICE8.md](docs/REPORT-SLICE8.md) for the slice 8 acceptance report. Still unproven: the Electron paths (desktop window, folder picker, real prompt file on disk), the Windows install, live lane runs, and voice dictation on a real mic.

## Install on Windows

Needs Node 22.18 or newer. Run these in Windows PowerShell, in order:

```powershell
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm link
vortex --version
vortex doctor
vortex install --all
```

- `npm install` installs dependencies and builds `dist/`.
- `vortex --version` prints `14.0.0`.
- `vortex doctor` prints one row per check with `PASS`, `MISSING` or `BLOCKED` and a one-line fix.
- `vortex install --all` writes slash and skill adapters for OpenCode, Claude Code, Codex and Freebuff. Add `--project` to also write the project copies.
- The install path on Windows is **not proven yet** (see below).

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

- The Windows install block above (`npm link`, `vortex --version`, `vortex doctor`, `vortex install --all`).
- Every Electron path: opening the desktop window, choosing a folder, writing `.vortex/DESIGN.md` and `.vortex/VORTEX-PROMPT.md` to disk, running a lane, the before/after snapshot and Undo.
- The Tauri desktop build (`npm run desktop:build`).
- Live runs of OpenCode, Claude Code, Codex and Freebuff.
- Voice dictation.

## Tests

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

The unit tests cover the design engine, prompt text, plan wording, delta asks, the CLI and the build core. The slice 8 browser eval is a scratch script and is not committed. Screenshots from slices 0, 3, 4, 6, 7 and 8 are in `docs/shots/`; `docs/PROOF.md` indexes them.

## Legacy web UI

The earlier V2–V10 web UI is untouched for history only. To open it: `npm run dev` and `http://localhost:3000/legacy.html`.
