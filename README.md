# Vortex

Vortex turns a messy idea into a 12-section PRD and a 12-part prompt for a coding tool. It runs in the browser and from a terminal. Everything uses local rules: no account, no server, no model key, nothing sent.

The full specification is in [docs/SPEC.md](docs/SPEC.md). Design rules are in [DESIGN.md](DESIGN.md). Repo rules and history are in [AGENTS.md](AGENTS.md).

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Open the page and the idea box already has focus.

## Fast keyboard path

Type the idea the way you would tell a friend, then:

1. **Ctrl/⌘ + Enter** reads it back as four lines.
2. **Ctrl/⌘ + Enter** again confirms those lines and opens Shape.
3. **Ctrl + K**, type `Switch depth`, press **Enter** to switch to Pro. (Flow is the default. It uses plain words and shows why each question is asked.)
4. **Ctrl/⌘ + Enter** opens Look.
5. **Ctrl/⌘ + Enter** opens Decide.
6. **Ctrl/⌘ + Enter** keeps the suggested answers.
7. **Ctrl/⌘ + Enter** opens Ship.
8. **Ctrl/⌘ + Enter** copies the prompt for the chosen tool.

Prefer the mouse? Each step has one primary button, and the top bar shows every step. **Undo** (top bar, Ctrl+Z outside a text box, or the command palette) steps back through changes. **Session** exports and imports the whole session as one JSON file.

The recorded keyboard-only Pro run takes 4.72 seconds from first keypress to copied prompt with scripted typing (repeat runs on a busy machine: 7.3–7.6s), plus the time a person needs to type. Section 14 of the spec gives the method.

## Call `/vortex` from the terminal

Direct command:

```bash
node bin/vortex.mjs "booking page for my one-chair barber shop, clients pay a deposit" --tool opencode --out .vortex
```

Or use the command template inside your coding tool. Copy one file once, then call `/vortex` with an idea or an edit:

```bash
# OpenCode
mkdir -p .opencode/command && cp commands/opencode/vortex.md .opencode/command/vortex.md

# Claude Code
mkdir -p .claude/commands && cp commands/claude/vortex.md .claude/commands/vortex.md
```

Then run `/vortex booking page for my barber shop` from the repo root. The template runs `node bin/vortex.mjs "$ARGUMENTS" --tool opencode --stdout` (or `--tool claude`) and prints the prompt into the tool.

More options: `node bin/vortex.mjs --help`. Exit codes: `0` ready, `2` bad input, `3` written but needs review (incomplete brief, failed check, or a clash).

## Where the files land

The CLI writes five files into the output folder (default `.vortex/`):

| File | What it is |
|---|---|
| `VORTEX-SPEC.md` | The PRD for people. |
| `VORTEX-PROMPT.md` | The 12-part developer prompt. |
| `AGENTS.md`, `CLAUDE.md`, `FREEBUFF-PROMPT.md` | The prompt wrapped for the chosen tool. Only the matching file is written (`AGENTS.md` for OpenCode and Codex, `CLAUDE.md` for Claude Code, `FREEBUFF-PROMPT.md` for Freebuff; Chat uses `VORTEX-PROMPT.md`). |
| `REFERENCES.md` | Design sources and stack libraries. |
| `vortex-session.json` | The whole session. Import it in the app's Session dialog to keep editing. |

In the browser, **Copy prompt** puts the export on the clipboard and **Download** saves it to your Downloads folder. The session stays in this browser's `localStorage`. Use **Session → Export session JSON** to move it, and **Import session JSON** to load it.

## Screenshots

Real captures from the app at 1440 wide, one per step:

![Dump, empty](docs/screenshots/01-dump.png)

![Shape with many items](docs/screenshots/02-shape.png)

![Look with live preview](docs/screenshots/03-look.png)

![Decide with open questions](docs/screenshots/04-decide.png)

![Ship with the prompt and PRD](docs/screenshots/05-ship.png)

![Loop, done](docs/screenshots/06-loop.png)

`npm run qa:shots` regenerates the full set of 30 shots (15 states at 1440 and 375) and the two contact sheets into `qa-shots/`, which is gitignored.

The Loop screen is a practice run. It calls no model and writes no code.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
npm test
npm run eval
```

Browser tests run in three engines against the dev server on port 3000 (started for you if free):

```bash
npm run test:e2e:chromium
npm run test:e2e:firefox
npm run test:e2e:webkit
```
