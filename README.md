# Vortex

## Current app: V10 (2026-12-25)

Vortex turns a messy idea into a ranked design direction, a checked prompt and a watched local run. It runs four calm screens on one dark surface. The normal path uses local rules and local files. No key is needed, and nothing is sent to a model unless you set up the optional model lane.

The current app is V2 through V10:

- V2 to V5: the four-screen flow, local engine, reference library, prompt compiler, linter and run view.
- V6: local SkillOpt learned ranking with visible reason lines.
- V7: taste memory in `.vortex/taste.md`, with add, remove and click-to-add offers.
- V8: team standards in `.vortex/team.json`, with share, preview, confirm load, locked team hard rules and remove.
- V9: optional voice input on screen 1, with paste transcript fallback and fake-microphone eval.
- V10: local Marketplace in Pro options, with five seed packs, preview, confirm install, safe uninstall and local bundle file import.

## Four screens

1. **Idea (screen 1).** One large plain-English idea input, focused on load. Two small dials set skill level and time. Optional voice input sits beside the idea box: browser speech, live transcript, Stop, editable fill and paste transcript path. Pro options holds stack, context, constraints, Learning, and collapsed lines for Team standards, Taste and Marketplace. Typing stays the default path.
2. **Designs (screen 2).** Top 6 reference cards ranked for the idea, with reason lines for taste, shared team cards and learned picks. Pick a base card and mix one accent. The top 6 are shown first, with one collapsed `See all 71` line for the rest of the library. One stack line names the recipe and any team default, with `Change` to adjust it. Editable assumptions sit below.
3. **Summary (screen 3).** The editable assumptions are the summary: Product, Users, Scope and Done. Design direction and Stack sit as summary rows. The CLI line sits above Build. One quiet prompt-check line holds the acceptance checks and linter details on click, including taste and team notes. One primary **Build** button and one secondary **Copy prompt** button. Nothing repeats.
4. **Run (screen 4).** The watched final screen with agents, live changes stream, percent against the real done list, narration and two screenshot checkpoints. `Accept still` continues and `Send back` adds a one-line rework note. The run is a local demo scripted from the prompt unless a model is configured.

## What is local only and what needs a model key

### Works with no key and no network

- All four screens, local inference, ranking, prompt compile, linter, scope, run demo and storage.
- The 71-card reference library and local screenshots in `public/library/`.
- Taste lines in `.vortex/taste.md` and local SkillOpt scoring.
- Team standards in `.vortex/team.json`.
- Marketplace seed packs in `marketplace/`, preview, confirm install, uninstall and local bundle files.
- Voice input uses the browser's own speech recognition in the browser. Typing and paste transcript need no microphone and no key.

### Needs a model key or endpoint

- `/api/infer`, `/api/edit` and `/api/run` return `no model configured` when no model environment is set.
- Without a model, screen 1 uses local rules and screen 4 says `Local demo run, scripted from your prompt, no model configured`.
- Optional model lane environment variables are listed below. No real model key was configured or tested in the cloud run, so real model inference, model edits and model narration are not verified.
- Real microphone input was not tested in the cloud run. Voice proof uses a fake recognition object. Test voice on Windows Chrome or Edge with the steps below.

### Not in this app

- No remote Marketplace, no pack fetch from the internet, no accounts, no ratings, no user counts, no payments and no paid service.
- No invented authors. Every Marketplace seed pack is authored `vortex seed`.

## Install and run (clone, install, start)

Needs Node 22.18 or newer. The `engines` field in `package.json` uses this version.

```bash
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm start
```

Run the commands in that order. `npm install` installs packages once. `npm start` starts the app and opens http://localhost:3000. No build step and no separate server are needed. If packages are missing, `npm start` also installs them, but clone, install, start is the normal path. The old v3.1 flow stays at http://localhost:3000/legacy.html.

## Reference library

- 71 real public product pages: landing 7, dashboard 7, booking 7, commerce 7, social 7, music 8, game 7, portfolio 7, tool 7, mobile 7.
- Each card has a local screenshot in `public/library/<id>.jpg` (each file under 400 KB), measured colour tokens, type scale, spacing, layout pattern, components, stack and a one-line why.
- Typing an idea ranks the whole library for that idea. Screen 2 shows the top 6 and one collapsed `See all 71` line. It has no category tabs.
- Pick any card as the base and mix one accent colour from another card. Tokens, layout, components and stack stay underneath and feed the prompt.
- Rebuild or recapture the library with `node scripts/harvest-refs.mjs` (Playwright Chromium, writes `public/library/`, `src/v2/library.generated.ts`, `scripts/library-harvest.json`, `scripts/library-harvest-report.json`). Contact sheets for visual QA: `node scripts/library-sheet.mjs` (writes `/tmp/library-sheet-N.png`). Source metadata and curated copy are in `scripts/library-seed.mjs`.

## Pro options

Pro options is one collapsed block on screen 1. Inside it:

- Stack, Context and Constraints fields.
- **Learning** stays a small block with `Clear what I have learned`.
- **Team standards** is one line with an item count. Open it for loaded shared stacks, cards and hard rules, share builder, load file, preview and remove. Team hard rules appear once here, not in the taste list.
- **What I know about your taste** is one line with a line count. Open it for taste lines, add and remove, and the 40-line cap.
- **Marketplace** is one line with a pack count. Open it for the local pack list with author and adds counts, Preview, confirm `Install pack`, Uninstall, and `Open a bundle file`.

Every existing action stays reachable in one or two clicks from its collapsed line. No new tabs or panels are added.

## Voice input

- Mic button beside the idea box on screen 1. Browser `SpeechRecognition` or `webkitSpeechRecognition` is used when present.
- Live transcript shows a `Listening` state and a `Stop` button. Stop fills the idea box with editable text and never auto-sends.
- First use shows one plain line: the browser speech service may send audio to the browser maker's servers. `Do not use voice again` hides the mic for good and is stored locally under `vortex.voice.hidden`.
- Unsupported browser and denied microphone show one plain line saying typing works and why the mic is off. No broken button and no console error.
- `Paste a transcript` opens a transcript box. It runs the same cleanup, editable fill and `Cleaned` with `Undo`, with no microphone needed.
- Cleanup removes clear filler words, tidies spaces and punctuation, and fixes the first letter and standalone `i` casing. It keeps the speaker's words and does not rewrite meaning.
- Voice records no taste or SkillOpt events. Only the final idea text is used for ranking.
- Eval: `node scripts/voice-eval.mjs` uses a fake recognition object. A real microphone is not tested by this command or by the cloud run.

## Taste and learning

- **Taste:** `.vortex/taste.md` on this device. Seed lines can be removed. Adding a line is explicit, with a click offer when an edit suggests a preference. Cap is 40 lines. Taste lines feed design ranking, stack reason and summary notes.
- **Learning:** local SkillOpt scoring from picks, mixes, edits, send-backs, swaps and tool changes. Cards and stack lines show learned reasons in mono text, such as `picked twice for music ideas`. It is local scoring, not model training. `Clear what I have learned` resets it without touching taste or team files.

## Team standards

- Local file `.vortex/team.json`. Readable JSON with `author`, `date`, `stackDefaults`, `referenceCards` and `hardRules`.
- Share builder writes `vortex-team.json` in the project root with only chosen items. Author name is required.
- Load file previews first, shows merge events, warnings, author labels and any missing author ask. Nothing changes until `Apply team standards`.
- Team stack defaults beat personal defaults on a name clash. Shared cards keep a `Shared from <author>` badge and reason. Team hard rules appear once as locked rules in team standards and as linter checks.
- Remove team standards clears only the team file and installed marketplace notes. Taste and learning stay.

## Marketplace

- Local folder `marketplace/` with five seed bundles: `static-portfolio.json`, `next-marketing.json`, `supabase-app.json`, `music-tool.json`, `agent-console.json`. Every author is `vortex seed`.
- Bundles use the same shape as `vortex-team.json` plus `name` and `description`. One parser handles seeds, team files and local bundles.
- Pro options only. The list shows pack name, one-line description, author and what it adds by stack, card and rule counts.
- Preview shows every item, the author and merge events. Install requires `Install pack` and uses the existing team import path. Shared marks and authors come from the same merged team file.
- Uninstall removes only that pack's items. It leaves other installed packs, personal items and later clash winners intact.
- `Open a bundle file` accepts a local JSON bundle in the same format and uses the same preview and import path. Custom packs show under `Installed from a file`.
- Malformed or empty bundles show one plain line with the pack name and apply nothing.
- Eval: `node scripts/marketplace-eval.mjs`. No network and no keys.

## Run view (screen 4)

- **Build** sits on the summary screen once the quiet prompt check passes. It compiles the prompt, copies it for the chosen coding CLI and opens the run view in the same page.
- **Changes side:** live stream of file and block changes, newest first, with file path, summary, time, agent, ACCEPTED or WAITING badge, detail, snippet and still preview on checkpoint rows.
- **Percentage against done list:** done items out of the full list. Open **Definition of done** to see each item as DONE or OPEN. No progress bar.
- **Agents:** lead swirl with Plan, Design, Build and QA around it. States are idle, working, waiting, done, failed. Active edges carry moving dots and a pulse ring.
- **Narration:** HAPPENED, NEXT and NEEDS FROM YOU in short plain sentences, with recent step lines.
- **Checkpoints:** at 1440 then 375 the run pauses with a local SVG still drawn from the session. Accept continues. Send back takes a one-line note, adds a rework note, marks QA failed for a tick and returns the checkpoint at round + 1.
- **No model needed:** the run is a local demo scripted from the compiled prompt and says so on screen. The optional model adapter (`runAdapter.ts`, `POST /api/run`) may rewrite narration lines; local stays the floor on any error.

## Optional live supplement and model lane

### Live supplement

`POST /api/supplement` uses the public GitHub search API on the server, needs no key, and caches results for 10 minutes. Set `VORTEX_SUPPLEMENT=off` to disable it. The app works with zero network: the 71-card local library and local ranking are always available.

### Optional free model lane

The app works with no model and no key. To add a free or local OpenAI-compatible model, set env before `npm start` (one of these):

- Local Ollama: `OLLAMA_HOST=127.0.0.1:11434` (optional `VORTEX_FREE_MODEL`, default `llama3.2`)
- Any OpenAI-compatible endpoint: `VORTEX_FREE_MODEL_URL`, `VORTEX_FREE_MODEL`, optional `VORTEX_FREE_MODEL_KEY`
- OpenRouter: `OPENROUTER_API_KEY`, optional `VORTEX_FREE_MODEL` (default `meta-llama/llama-3.3-70b-instruct:free`)

Keys stay on the server and are never returned to the browser. If the model is missing, slow or returns bad JSON, the screen uses the local result. Never put a key in a committed file. With no env set, `/api/infer`, `/api/edit` and `/api/run` return `no model configured`.

## Checks and evals

Run from the project root:

```bash
npm run typecheck
npm run lint
npm run build
npm test
node scripts/team-eval.mjs
node scripts/taste-eval.mjs
node scripts/marketplace-eval.mjs
node scripts/voice-eval.mjs
```

Browser screenshot and UI checks need a running dev server and Playwright Chromium. With the dev server on port 3035:

```bash
BASE=http://127.0.0.1:3035 npm run shots:simplify
BASE=http://127.0.0.1:3035 npm run shots:v5
```

- `scripts/voice-eval.mjs` uses a fake recognition object. A real microphone is not tested.
- `scripts/simplify-shots.mjs` checks all four screens at 1440 and 375, including Pro folds, Marketplace, team standards, voice states, screen 2 top 6 plus `See all 71`, screen 3 prompt check details and zero console errors. It writes `docs/screenshots/simple/`.
- `scripts/v5-shots.mjs` checks the run view at 1440 and 375 and writes `docs/screenshots/v5/`.
- The old v3.1 flow keeps its own specs and tests in `docs/SPEC.md`, `src/engine/` and `src/v3/`. Legacy checks include `npm run eval` and `scripts/quality-gate.mjs`.

## Main files

- `src/v2/App.tsx`: four-screen interface and Pro folds.
- `src/v2/compileV2.ts`, `infer.ts`, `rank.ts`, `lint.ts`, `scope.ts`, `run.ts`: local engine.
- `src/v2/taste.ts`, `tasteStore.ts`: taste memory.
- `src/v2/team.ts`, `teamStore.ts`: team standards and share files.
- `src/v2/marketplace.ts`, `marketplaceStore.ts`: local packs and install notes.
- `src/v2/voice.ts`: transcript cleanup, recognition helper and local voice choice.
- `src/v2/library.ts`, `library.generated.ts`, `refcards.ts`: 71-card local library and legacy look mapping.
- `src/v2/freeLane.ts`, `editAdapter.ts`, `runAdapter.ts`, `supplement.ts`: optional model and supplement adapters.
- `src/v2/v2.css`: dark tokens, radius 4, mono labels and screen styles.
- `marketplace/`: five local seed bundles.
- `public/library/`: 71 local reference screenshots.
- `.vortex/`: local runtime files (`team.json`, `taste.md`, `skillopt.json`, `marketplace.json`), gitignored.
- `docs/screenshots/simple/`, `docs/screenshots/v5/`: fresh 1440 and 375 captures.
- `scripts/`: evals, screenshot scripts, library harvest and legacy checks.

## Old flow (v3.1, kept at /legacy.html)

Vortex v3.1 turns a messy idea into a 12-section PRD and a 12-part prompt for a coding tool. It runs in the browser and from a terminal with local rules: no account, no server, no model key, nothing sent. It is kept for history and is not the current four-screen app.

### Run the old flow

Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000/legacy.html.

The full old specification is in [docs/SPEC.md](docs/SPEC.md). Design rules are in [DESIGN.md](DESIGN.md). Repo rules and history are in [AGENTS.md](AGENTS.md).

### Call `/vortex` from the terminal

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

### Where the old CLI files land

The CLI writes five files into the output folder (default `.vortex/`):

| File | What it is |
|---|---|
| `VORTEX-SPEC.md` | The PRD for people. |
| `VORTEX-PROMPT.md` | The 12-part developer prompt. |
| `AGENTS.md`, `CLAUDE.md`, `FREEBUFF-PROMPT.md` | The prompt wrapped for the chosen tool. Only the matching file is written (`AGENTS.md` for OpenCode and Codex, `CLAUDE.md` for Claude Code, `FREEBUFF-PROMPT.md` for Freebuff; Chat uses `VORTEX-PROMPT.md`). |
| `REFERENCES.md` | Design sources and stack libraries. |
| `vortex-session.json` | The whole session. Import it in the legacy Session dialog to keep editing. |

The old Loop screen is a practice run. It calls no model and writes no code.
