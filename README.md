# Vortex

## Vortex V5 (current, 2026-12-25)

Four calm screens, one job each. **Fill out easy:** one big plain-English idea input, two small dials (skill level and time available), and a collapsed Pro options block for stack, context and constraints. **Recommendations:** real reference cards ranked for the idea, six large with the rest behind category tabs, simple base pick and accent mix, one stack line with a reason, and assumptions editable one line each. **Bring it together:** one clear summary of product, users, scope, design direction, stack and acceptance checks, editable assumptions, a quiet prompt check with details on click, the CLI line shown small once, and one primary **Build** button. **Live run:** the watched final screen with agents, a live changes stream, percent against the real done list, narration and screenshot checkpoints you accept or send back. References, tokens, curated stack, anti-slop rules and the 11-check linter still run underneath. The full loop works with local rules and no key.

### Reference library

- 71 real public product pages: landing 7, dashboard 7, booking 7, commerce 7, social 7, music 8, game 7, portfolio 7, tool 7, mobile 7.
- Each card has a local screenshot (`public/library/<id>.jpg`, every file under 400 KB), measured colour tokens, type scale, spacing, layout pattern, components, stack and a one-line why.
- Typing an idea ranks the whole library for that idea (category hints, functions, tags, light/dark tone). Booking shows Square Appointments, Booksy, Fresha first; music shows Apple Music, Deezer, Audius first.
- Pick any card as the base; mix one accent colour from another card. Tokens, layout, components and stack stay underneath and feed the prompt.
- Category tabs reveal the rest of the library behind the top six. The optional `/api/supplement` endpoint for public GitHub repos stays on the server; if offline, the local library stays as the floor.
- Rebuild the library with `node scripts/harvest-refs.mjs` (Playwright Chromium, writes `public/library/`, `src/v2/library.generated.ts`, `scripts/library-harvest-report.json`). Source candidates and curated copy are in `scripts/library-seed.mjs`.

### Optional live supplement

The supplement uses the public GitHub search API on the server (`POST /api/supplement`), needs no key, and caches results for 10 minutes. Set `VORTEX_SUPPLEMENT=off` to disable it. The app works with zero network: the 71-card local library and local ranking are always available.

### Install and run (clone, install, start)

Needs Node 22.18 or newer. The `engines` field in `package.json` and both flows use this same version. In PowerShell, macOS or Linux:

```bash
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm start
```

Run the commands in that order. `npm install` installs packages once. `npm start` starts the app and opens http://localhost:3000. No build step and no separate server. If packages are missing, `npm start` also installs them, but clone, install, start is the normal path. The old v3.1 flow stays at http://localhost:3000/legacy.html.

### Optional free model lane

The app works with no model and no key. Local rules are the always-on floor. To add a free or local OpenAI-compatible model, set env before `npm start` (one of these):

- Local Ollama: `OLLAMA_HOST=127.0.0.1:11434` (optional `VORTEX_FREE_MODEL`, default `llama3.2`)
- Any OpenAI-compatible endpoint: `VORTEX_FREE_MODEL_URL`, `VORTEX_FREE_MODEL`, optional `VORTEX_FREE_MODEL_KEY`
- OpenRouter: `OPENROUTER_API_KEY`, optional `VORTEX_FREE_MODEL` (default `meta-llama/llama-3.3-70b-instruct:free`)

The key stays on the server and is never returned to the browser. If the model is missing, slow or returns bad JSON, the screen uses the local result. Never put a key in a committed file.

### V5 run view (final screen)

- **Build** sits on the summary screen once the quiet prompt check passes. It compiles the prompt, copies it for the chosen coding CLI and opens the run view in the same page.
- **Changes side:** live stream of file and block changes (newest first): file path, diff summary or still size, real clock time, agent, ACCEPTED or WAITING badge, detail, snippet lines, and a still preview on checkpoint rows.
- **Percentage against done list:** 10 done items from the session and prompt. The big percent is done items / full list; click **Definition of done** to see every item as DONE or OPEN. There is no progress bar and the percent moves only when an item finishes.
- **Agents:** lead swirl (dark disc, five petals that read as a violette flower) with Plan, Design, Build and QA around it. States idle / working / waiting / done / failed; active edges carry moving packet dots and a pulse ring.
- **Narration:** HAPPENED, NEXT and NEEDS FROM YOU in short plain sentences, one ask at a time, with the last step lines under it.
- **Checkpoints:** at 1440 then 375 the run pauses and puts a still in the stream and stage. The still is drawn as inline SVG from the real session tokens, product, scope and CTA, and is captioned as a local demo still, not a screenshot of a built app. **Accept still** continues; **Send back** takes a one-line note, adds a rework note change, marks QA failed for a tick, then returns the same checkpoint at round + 1 with the note.
- **No model needed:** the run is a scripted local demo from your compiled prompt and says so on screen. The optional model path is one adapter (`runAdapter.ts`, `POST /api/run`) that may rewrite narration lines; local stays the floor on any error.
- **Kept underneath:** idea, assumptions, max 3 questions (defaults fill the floor), curated stack, skill and time dials, 71-card ranked library, tokens, prompt compile, anti-slop law, 11-check linter with one-click fix, and the live run engine. Thin ideas get a real name, scope, users and done line read from the idea.
- **One calm surface:** one primary button per screen, no dense panels or gilded decoration. The quiet prompt check line opens its 11 rule details on click and still blocks Build and copy until every check passes.

### Under the hood

- **Prompt compile:** the idea, assumptions, picked and mixed card tokens, ranked references and stack compile into one prompt block. It names hex tokens, layout rules, anti-slop law, the picked reference card, stack and the screenshot loop. **Copy prompt** copies it for the chosen CLI.
- **Paste for a CLI:** the CLI line is shown small once: `node bin/vortex.mjs "<idea>" --tool <tool> --out .vortex`.
- **Acceptance linter:** 11 deterministic blocking checks run over the prompt. The quiet line reads `Prompt check passed`; open it for PASS or FAIL, matched text and a Fix button on failure (one click, corrected text shown). Build and copy stay locked until all checks pass.
- **Stream edit engine:** the local rules and line-diff engine stay in `streamEdit.ts` and `editAdapter.ts`; the four-screen surface keeps them off the main path.

### v2/v4 files

- `src/v2/` — screen (`App.tsx`), prompt compiler wrapper (`compileV2.ts`), local inference (`infer.ts`), free lane adapter (`freeLane.ts`), library access and accents (`library.ts`), generated card data (`library.generated.ts`), ranking (`rank.ts`), cards and legacy look mapping (`refcards.ts`), live supplement (`supplement.ts`), acceptance linter and one-click fixes (`lint.ts`), local stream edit rules and line diff (`streamEdit.ts`), single edit adapter (`editAdapter.ts`), local run engine (`run.ts`), single run adapter (`runAdapter.ts`), scope edit (`scope.ts`), storage, tokens (`v2.css`).
- `docs/screenshots/simple/` — fresh 1440 and 375 captures of all four screens from `BASE=http://127.0.0.1:3001 npm run shots:simplify`: idea, designs, summary and live run.
- `docs/screenshots/v5/` — fresh 1440 and 375 captures of the run view from `BASE=http://127.0.0.1:3001 npm run shots:v5`: working run, 1440 checkpoint waiting, send-back round 2, done with definition of done open. Older V4 captures stay in `docs/screenshots/v4/`.
- `public/library/*.jpg` — 71 real homepage screenshots (local, < 400 KB each). Old 6 style-board renders stay in `public/refs/` for legacy tests only.
- `docs/screenshots/v4/` — fresh 1440 and 375 browser captures from `BASE=http://127.0.0.1:3001 npm run shots:v2`: accepted stream edit (`1440.png`, `1440-fold.png`, `375.png`, `375-fold.png`), lint fail and one-click fix (`1440-fixed-fold.png`, `375-fixed-fold.png`) and the music ranking proof (`1440-music.png`, `1440-music-fold.png`). Older V2 captures stay in `docs/screenshots/v2/`.
- Reused engines: `src/v3/compile.ts` (12-part prompt), `src/v3/linter.ts`, `src/v3/schema.ts`, `src/v3/stacks.ts`, `src/v3/extract.ts`, `bin/vortex.mjs`, existing tests.

## Old flow (v3.1, kept at /legacy.html)

Vortex v3.1 turns a messy idea into a 12-section PRD and a 12-part prompt for a coding tool. It runs in the browser and from a terminal. Everything uses local rules: no account, no server, no model key, nothing sent.

The full specification is in [docs/SPEC.md](docs/SPEC.md). Design rules are in [DESIGN.md](DESIGN.md). Repo rules and history are in [AGENTS.md](AGENTS.md).

### Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000/legacy.html.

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
