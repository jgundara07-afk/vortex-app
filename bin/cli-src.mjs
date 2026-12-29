#!/usr/bin/env node
// Vortex V14 CLI: desktop app window launcher, slash launcher, non-interactive run, doctor and install adapters.
// Needs Node 22.18+ (native TypeScript type stripping). No key needed for local rules.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TOOLS,
  TOOL_LABELS,
  answersFromIdea,
  compileV13,
  sessionSummary,
} from '../src/v13/core.ts';
import { VORTEX_VERSION } from '../src/v13/version.ts';
import {
  ADAPTER_TOOLS,
  adapterFiles,
  doctorChecks,
  markCancelled,
  markDone,
  mechanismFor,
} from '../src/v13/adapters.ts';
import { runTui, tryClipboard } from '../src/v13/tui.ts';
import { writeReferencePack } from '../src/v13/pack.ts';
import { iterationContext, saveIteration, translateAsk, undoLast } from '../src/v13/iterate.ts';
import { SHIPPED_STYLE_PACK_IDS, STYLE_SPECS } from '../src/compiler/packs/style/index.ts';
import { SHIPPED_DOMAIN_PACKS } from '../src/compiler/classify.ts';

const HELP = `vortex ${VORTEX_VERSION} - turn a rough idea into a full PRD and developer prompt in a desktop app window

Usage:
  vortex                              open the Vortex app window in this folder
  vortex "private galaxy music library"   open the app window with the idea prefilled
  vortex run "<idea>" [options]       non-interactive run for agents and scripts
  vortex run --file brief.md          read the idea from a file
  cat brief.md | vortex run           read the idea from stdin
  vortex launch --tool <tool> --idea "<idea>" --return-file .vortex/VORTEX-PROMPT.md
  vortex iterate [options]            Iteration mode in this project: one simple ask becomes one delta
  vortex doctor                       check Node, PATH, library, taste, model lane and adapters
  vortex packs [--json]               list shipped domain packs and style packs from the compiler library
  vortex install --all                write slash and skill adapters for OpenCode, Claude Code, Codex, Freebuff

Run options:
  --tool <chat|claude|opencode|codex|freebuff>   target coding tool (default chat)
  --who <text> --features <text> --look-stream <text> --success <text> --not <text>
  --skill <beginner|builder|pro>  --time <text>   answers for the nine questions
  --file <path>                    read the idea from a file
  --out <dir>                      output folder (default .vortex)
  --stdout                         print only the prompt to stdout (summary goes to stderr)
  --json                           print a JSON summary to stdout
  --no-paste                       never touch the clipboard
  --attach <file>                  add a screenshot or brief to .vortex/references/user-attach-N.png
  --edit "<sentence>"              apply one stream edit before compiling
  -h, --help                       show this help
  -v, --version                    print the version

Install options:
  --opencode --claude --codex --freebuff --all   adapters to write
  --project                        also write the project copy (.opencode, .claude, .agents)
  --yes                            overwrite a differing existing adapter after a timestamped backup

Iteration options (same project as an earlier build):
  --not-like "<text>" --change "<text>" --add "<text>" --talk "<text>"   the three rows plus talk to agent
  --category "<name>" --detail "<text>"   More specific dropdown
  --undo                              revert the last iteration from its before snapshot
  --stdout / --json                   print the full delta / a JSON summary
  Re-running vortex in a folder that has .vortex/vortex-session.json opens Iteration mode.

vortex run writes .vortex/VORTEX-SPEC.md, VORTEX-PROMPT.md, the tool file, REFERENCES.md and vortex-session.json.
Exit code is 0 only when the prompt linter passes. Nonzero means a check failed and the failing checks are printed.

Desktop window:
  Uses the Tauri window when built (npm run desktop:build). Otherwise opens the labeled Electron fallback window.
  Neither shell uses a localhost page or a terminal questionnaire.`;

function fail(message, code = 2) {
  console.error(`vortex: ${message}`);
  process.exit(code);
}

function readStdinSync(max = 20000) {
  if (process.stdin.isTTY) return '';
  const chunks = [];
  const buffer = Buffer.alloc(65536);
  for (;;) {
    let bytes = 0;
    try {
      bytes = readSync(0, buffer, 0, buffer.length, null);
    } catch {
      break;
    }
    if (!bytes) break;
    chunks.push(Buffer.from(buffer.subarray(0, bytes)));
    if (chunks.reduce((sum, chunk) => sum + chunk.length, 0) > max) break;
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parse(argv) {
  const opts = {
    command: null,
    tool: 'chat',
    look: null,
    out: '.vortex',
    stdout: false,
    json: false,
    paste: true,
    file: null,
    edit: null,
    help: false,
    version: false,
    words: [],
    who: undefined,
    features: undefined,
    success: undefined,
    not: undefined,
    skill: undefined,
    time: undefined,
    pro: {},
    project: false,
    yes: false,
    flags: new Set(),
    idea: null,
    returnFile: null,
    session: null,
    noWait: false,
    headless: false,
    autoBuild: false,
    waitSeconds: 300,
    attaches: [],
    notLike: '',
    change: '',
    add: '',
    talk: '',
    category: '',
    detail: '',
    undo: false,
    scripted: false,
  };
  const valueFlags = new Map([
    ['--tool', 'tool'],
    ['--look', 'look'],
    ['--look-stream', 'look'],
    ['--out', 'out'],
    ['--file', 'file'],
    ['--edit', 'edit'],
    ['--who', 'who'],
    ['--features', 'features'],
    ['--success', 'success'],
    ['--not', 'not'],
    ['--skill', 'skill'],
    ['--time', 'time'],
    ['--idea', 'idea'],
    ['--return-file', 'returnFile'],
    ['--session', 'session'],
    ['--stack', 'stack'],
    ['--context', 'context'],
    ['--constraints', 'constraints'],
    ['--wait-seconds', 'waitSeconds'],
    ['--not-like', 'notLike'],
    ['--change', 'change'],
    ['--add', 'add'],
    ['--talk', 'talk'],
    ['--category', 'category'],
    ['--detail', 'detail'],
  ]);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '-v' || arg === '--version') opts.version = true;
    else if (arg === '--stdout') opts.stdout = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--no-paste') opts.paste = false;
    else if (arg === '--project') opts.project = true;
    else if (arg === '--yes' || arg === '-y') opts.yes = true;
    else if (arg === '--no-wait') opts.noWait = true;
    else if (arg === '--headless') opts.headless = true;
    else if (arg === '--auto-build') opts.autoBuild = true;
    else if (arg === '--undo') opts.undo = true;
    else if (arg === '--attach') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) fail('--attach needs a file path.');
      i += 1;
      opts.attaches.push(value);
    } else if (arg.startsWith('--attach=')) opts.attaches.push(arg.slice(9));
    else if (arg.startsWith('--') && arg.includes('=')) {
      const index = arg.indexOf('=');
      const key = arg.slice(0, index);
      const value = arg.slice(index + 1);
      if (valueFlags.has(key)) applyValue(opts, valueFlags.get(key), value);
      else if (key.startsWith('--') && ADAPTER_TOOLS.includes(key.slice(2))) opts.flags.add(key.slice(2));
      else fail(`unknown option ${key}. Run with --help.`);
    } else if (valueFlags.has(arg)) {
      const value = argv[i + 1];
      if (value === undefined || (value.startsWith('--') && value.length > 2)) fail(`${arg} needs a value.`);
      i += 1;
      applyValue(opts, valueFlags.get(arg), value);
    } else if (arg.startsWith('--') && ADAPTER_TOOLS.includes(arg.slice(2))) opts.flags.add(arg.slice(2));
    else if (arg === '--all') opts.flags.add('all');
    else if (arg.startsWith('-')) fail(`unknown option ${arg}. Run with --help.`);
    else if (opts.command === null && ['run', 'doctor', 'packs', 'install', 'launch', 'app', 'iterate'].includes(arg)) opts.command = arg;
    else opts.words.push(arg);
  }
  if (opts.command === null) opts.command = 'app';
  return opts;
}

function applyValue(opts, key, value) {
  if (key === 'waitSeconds') opts.waitSeconds = Math.max(5, parseInt(value, 10) || 300);
  else if (key === 'stack') opts.pro.stack = value;
  else if (key === 'context') opts.pro.context = value;
  else if (key === 'constraints') opts.pro.constraints = value;
  else if (key === 'tool') {
    opts.tool = value;
    opts.scripted = true;
  } else if (key === 'out') {
    opts.out = value;
    opts.scripted = true;
  } else opts[key] = value;
}

function validateTool(tool) {
  if (!TOOLS.includes(tool)) fail(`--tool must be one of: ${TOOLS.join(', ')}.`);
}

function writeOutputFiles(outDir, compiled, tool, picks, cwd = process.cwd(), attaches = []) {
  mkdirSync(outDir, { recursive: true });
  const written = [];
  Object.entries(compiled.files).forEach(([name, content]) => {
    if (content === undefined) return;
    const path = join(outDir, name);
    writeFileSync(path, `${content}\n`, 'utf8');
    written.push(path);
  });
  const summary = sessionSummary(compiled, tool, picks);
  const sessionPath = join(outDir, 'vortex-session.json');
  writeFileSync(sessionPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  written.push(sessionPath);
  const pack = writeReferencePack({ cwd, outDir, compiled, attaches });
  pack.files.forEach((path) => written.push(path));
  return { written, summary };
}

// ---------- desktop window shell ----------
function projectRoot() {
  // Source lives in bin/; the bundled CLI lives in dist/cli/. Walk up to the package root that holds package.json.
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 6; i += 1) {
    if (existsSync(join(dir, 'package.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(dirname(fileURLToPath(import.meta.url)), '..');
}

/** Picks the Tauri binary when present, then the labeled Electron fallback. VORTEX_APP_BIN is for tests and manual checks. */
function findDesktopShell() {
  const root = projectRoot();
  const override = process.env.VORTEX_APP_BIN;
  if (override) {
    if (!existsSync(override)) return null;
    return { kind: 'override', bin: override, prefix: [], label: 'Vortex window', foundAt: override };
  }
  const exeNames = process.platform === 'win32' ? ['vortex.exe', 'Vortex.exe'] : ['vortex', 'Vortex'];
  const tauriCandidates = [];
  if (process.env.VORTEX_TAURI_BIN) tauriCandidates.push(process.env.VORTEX_TAURI_BIN);
  for (const profile of ['release', 'debug']) {
    for (const name of exeNames) tauriCandidates.push(join(root, 'src-tauri', 'target', profile, name));
  }
  for (const candidate of tauriCandidates) {
    if (existsSync(candidate)) return { kind: 'tauri', bin: candidate, prefix: [], label: 'Tauri window', foundAt: candidate };
  }
  const electronRoot = join(root, 'node_modules', 'electron', 'dist');
  const electronBin = process.platform === 'win32'
    ? join(electronRoot, 'electron.exe')
    : process.platform === 'darwin'
      ? join(electronRoot, 'Electron.app', 'Contents', 'MacOS', 'Electron')
      : join(electronRoot, 'electron');
  const electronMain = join(root, 'desktop', 'electron', 'main.cjs');
  if (existsSync(electronMain) && existsSync(join(root, 'dist', 'index.html'))) {
    if (existsSync(electronBin)) {
      const prefix = [];
      if (process.env.VORTEX_DESKTOP_HEADLESS === '1') prefix.push('--ozone-platform=headless', '--disable-gpu');
      if (process.platform !== 'win32' && process.env.VORTEX_DESKTOP_NO_SANDBOX === '1') prefix.push('--no-sandbox');
      prefix.push(electronMain);
      return { kind: 'electron-fallback', bin: electronBin, prefix, label: 'Electron fallback window', foundAt: electronBin };
    }
    // Electron 45 downloads its runtime on first use. The package's cli.js handles that, so a fresh
    // global npm install can still open the window without a separate electron install step.
    const electronCli = join(root, 'node_modules', 'electron', 'cli.js');
    if (existsSync(electronCli)) {
      const cliPrefix = [electronCli];
      if (process.env.VORTEX_DESKTOP_HEADLESS === '1') cliPrefix.push('--ozone-platform=headless', '--disable-gpu');
      if (process.platform !== 'win32' && process.env.VORTEX_DESKTOP_NO_SANDBOX === '1') cliPrefix.push('--no-sandbox');
      cliPrefix.push(electronMain);
      return { kind: 'electron-fallback', bin: process.execPath, prefix: cliPrefix, label: 'Electron fallback window (runtime downloads on first launch)', foundAt: electronCli };
    }
  }
  return null;
}

/** Clears stale flags so a window that closes without a build always counts as a cancel. */
function prepareLaunchOut(outAbs) {
  mkdirSync(outAbs, { recursive: true });
  for (const name of ['DONE', 'CANCELLED']) {
    try {
      rmSync(join(outAbs, name), { force: true });
    } catch {
      // Missing flags are fine.
    }
  }
}

/** Opens the standalone window. No localhost server, no terminal questionnaire. */
async function openAppWindow(opts, idea, { launched = false, noWait = false } = {}) {
  const shell = findDesktopShell();
  if (!shell) {
    fail('no desktop window shell is available. From the vortex-app folder run npm install for the Electron fallback, or npm run desktop:build for the Tauri window.', 1);
  }
  const cwd = process.cwd();
  const outAbs = resolve(cwd, opts.out);
  prepareLaunchOut(outAbs);
  const launchArgs = [`--idea=${idea}`, `--cwd=${cwd}`, `--tool=${opts.tool}`, `--out=${outAbs}`];
  const child = spawn(shell.bin, [...shell.prefix, ...launchArgs], {
    cwd,
    stdio: 'ignore',
    detached: noWait,
  });
  const spawnError = await new Promise((resolveSpawn) => {
    child.once('error', (error) => resolveSpawn(error));
    child.once('spawn', () => resolveSpawn(null));
  });
  if (spawnError) fail(`could not open the Vortex window: ${spawnError.message}`, 1);
  console.log(`Vortex ${VORTEX_VERSION} - opening the ${shell.label}.`);
  if (noWait) {
    child.unref();
    return;
  }
  await new Promise((resolveClose) => child.once('close', resolveClose));
  const donePath = join(outAbs, 'DONE');
  const cancelPath = join(outAbs, 'CANCELLED');
  if (existsSync(donePath)) {
    if (!launched) return;
    let flag = {};
    try {
      flag = JSON.parse(readFileSync(donePath, 'utf8'));
    } catch {
      flag = {};
    }
    console.log(`Vortex finished in ${flag.tool ?? opts.tool}. Read ${join(opts.out, 'VORTEX-PROMPT.md')} in full, plus ${join(opts.out, 'REFERENCES.md')} and ${join(opts.out, 'VORTEX-SPEC.md')}. Do not compress or summarize the prompt. Obey anti-slop, acceptance commands, screenshot or terminal checkpoint, report percentage blocked decision, then stop and wait.`);
    console.log(`DONE flag: ${flag.timestamp ?? 'written'}. Linter ${flag.linter?.passed ?? '?'}/${flag.linter?.total ?? '?'}.`);
    return;
  }
  if (!existsSync(cancelPath)) markCancelled(outAbs, opts.tool);
  if (launched) console.log('Vortex cancelled. .vortex/CANCELLED written. Do nothing. Report cancelled to the user.');
  else console.log('Vortex window closed without a build. Nothing was sent.');
}

// ---------- run ----------
function runNonInteractive(opts) {
  validateTool(opts.tool);
  let raw = '';
  if (opts.file) {
    try {
      raw = readFileSync(resolve(opts.file), 'utf8');
    } catch {
      fail(`cannot read file ${opts.file}.`);
    }
  } else if (opts.words.length > 0) {
    raw = opts.words.join(' ');
  } else {
    raw = readStdinSync();
  }
  raw = raw.replace(/\s+/g, ' ').trim();
  if (raw.length < 4) fail('no idea given. Pass it in quotes, use --file brief.md, or pipe it on stdin. Run with --help.');
  const answers = answersFromIdea(raw, {
    who: opts.who,
    features: opts.features,
    look: opts.look,
    success: opts.success,
    not: opts.not,
    skill: opts.skill,
    time: opts.time,
    pro: { stack: opts.pro.stack, context: opts.pro.context, constraints: opts.pro.constraints },
  });
  if (opts.edit) {
    answers.idea = `${answers.idea}. ${opts.edit}`.replace(/\.\./g, '.');
    answers.features = `${answers.features} ${opts.edit}`.trim();
  }
  const compiled = compileV13(answers, { tool: opts.tool });
  const outDir = resolve(opts.out);
  const picks = {
    palette: compiled.paletteIndex,
    cardId: compiled.card.id,
    accentCardId: compiled.accentCardId,
    screens: compiled.screens.map((screen) => screen.name),
    upgrades: [],
    inspiration: [],
  };
  const { written } = writeOutputFiles(outDir, compiled, opts.tool, picks, process.cwd(), opts.attaches);
  // Clarifying questions go to stderr with defaults chosen. Never block.
  compiled.readback.clarifying.forEach((question) => {
    console.error(`vortex: clarifying (default used): ${question.question} Chosen: ${question.chosen || question.options[0]?.label}`);
  });
  const defaultsUsed = compiled.readback.assumptions.filter((item) => item.source === 'default').map((item) => item.label);
  const jsonSummary = {
    version: VORTEX_VERSION,
    title: compiled.title,
    category: compiled.category,
    tool: opts.tool,
    toolLabel: TOOL_LABELS[opts.tool],
    words: compiled.wordCount,
    acceptance: compiled.acceptance.length,
    reference: compiled.card.id,
    palette: compiled.palette.id,
    stack: compiled.stackName,
    ready: compiled.lint.pass,
    lintPass: compiled.lint.pass,
    lintPassed: compiled.lint.passed,
    lintTotal: compiled.lint.total,
    lintFailed: compiled.lint.failed,
    lint: compiled.lint,
    defaultsUsed,
    clarifying: compiled.readback.clarifying,
    out: outDir,
    files: written,
    promptPath: join(outDir, 'VORTEX-PROMPT.md'),
  };
  const promptText = compiled.promptMarkdown;
  if (opts.stdout) {
    process.stdout.write(`${promptText}\n`);
    console.error(`vortex: ${compiled.title} - ${compiled.wordCount} words - lint ${compiled.lint.passed}/${compiled.lint.total}${compiled.lint.pass ? '' : ` FAILED: ${compiled.lint.failed.join(', ')}`} - tool ${opts.tool} - files in ${opts.out}`);
  } else if (opts.json) {
    console.log(JSON.stringify(jsonSummary, null, 2));
  } else {
    console.log(`Vortex ${VORTEX_VERSION} - ${compiled.title}`);
    console.log(`Category: ${compiled.category} - reference: ${compiled.card.name} - palette: ${compiled.palette.name}`);
    console.log(`Prompt: ${compiled.wordCount} words, ${compiled.acceptance.length} acceptance checks`);
    console.log(`Linter: ${compiled.lint.passed}/${compiled.lint.total} pass${compiled.lint.pass ? '' : ` (failing: ${compiled.lint.failed.join(', ')})`}`);
    console.log(`Files: ${written.map((path) => path.replace(`${process.cwd()}/`, '')).join(', ')}`);
    if (defaultsUsed.length > 0) console.log(`Defaults used: ${defaultsUsed.join(', ')}`);
    if (!compiled.lint.pass) console.log('Fix the failing checks in the prompt or answers and run again.');
    else if (!opts.paste) console.log(`Prompt ready: open ${join(opts.out, 'VORTEX-PROMPT.md')} and paste it into ${TOOL_LABELS[opts.tool]}.`);
    else {
      const pasted = tryClipboard(promptText);
      console.log(pasted ? `Prompt copied to the clipboard (${pasted}). Open ${TOOL_LABELS[opts.tool]} and paste.` : `No clipboard command found. Open ${join(opts.out, 'VORTEX-PROMPT.md')} and paste it into ${TOOL_LABELS[opts.tool]}.`);
    }
  }
  process.exit(compiled.lint.pass ? 0 : 3);
}

// ---------- packs ----------
function runPacks() {
  const jsonMode = process.argv.includes('--json');
  const domainDescriptions = {
    'learning-game': 'learning game with quests, hints and effort rewards',
    'music-library': 'owned music library and player',
    'booking-service': 'service booking and day list',
    'campaign-outreach': 'campaign board, next-action queue and follow-up planning for cold outreach',
    'generic-web-app': 'honest generic fallback when no specific domain pack matches',
  };
  const payload = {
    lane: 'off',
    laneLabel: 'Built from Vortex rules. No model lane ran.',
    domainPacks: SHIPPED_DOMAIN_PACKS.map((id) => ({ id, description: domainDescriptions[id] || 'shipped domain pack' })),
    stylePacks: SHIPPED_STYLE_PACK_IDS.map((id) => {
      const spec = STYLE_SPECS.find((entry) => entry.id === id);
      return spec
        ? { id, name: spec.name, maxUiColors: spec.maxUiColors ?? null, colours: spec.tokens.map((token) => token[1]) }
        : { id, name: id === 'pixel-16bit' ? 'Pixel 16-bit platformer' : 'Labelled default clean', maxUiColors: null, colours: [] };
    }),
  };
  if (jsonMode) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  console.log('Vortex shipped packs');
  console.log(payload.laneLabel);
  console.log('');
  console.log(`Domain packs (${payload.domainPacks.length}):`);
  for (const pack of payload.domainPacks) console.log(`- ${pack.id}: ${pack.description}`);
  console.log('');
  console.log(`Style packs (${payload.stylePacks.length}):`);
  for (const pack of payload.stylePacks) {
    const limit = pack.maxUiColors ? ` (maximum ${pack.maxUiColors} UI colours: ${pack.colours.join(', ')})` : '';
    console.log(`- ${pack.id}: ${pack.name}${limit}`);
  }
}

// ---------- doctor ----------
function runDoctor() {
  const jsonMode = process.argv.includes('--json');
  const checks = doctorChecks({ cwd: process.cwd(), home: homedir() });
  if (!jsonMode) {
    console.log(`Vortex ${VORTEX_VERSION} doctor`);
    console.log(`Folder: ${process.cwd()}`);
  }
  let blocked = 0;
  let missing = 0;
  const rows = [];
  const words = { PASS: 'OK', MISSING: 'NOT SET UP', BLOCKED: 'NEEDS A FIX' };
  const plainName = (name) => name
    .replace(/^CLI lane: ([A-Za-z ]+?) \(.*\)$/, '$1 tool')
    .replace(/^(.+?) adapter \(.*\)$/, '$1 shortcut')
    .replace(/^Design file \(.*\)$/, 'Design file')
    .replace(/^Snapshot folder \(.*\)$/, 'Snapshot folder')
    .replace(/^Library data present$/, 'Reference library')
    .replace(/^Taste file path$/, 'Taste file')
    .replace(/^Model lane or local mode$/, 'AI model (optional)')
    .replace(/^Node 22\.18 or newer$/, 'Node')
    .replace(/^vortex on PATH$/, 'Terminal command')
    .replace(/^Build folder$/, 'Project folder');
  // Drop developer prose from the row text so a beginner reads one plain line per check.
  const tidy = (value) => String(value || '')
    .replace(/\s*Auto-push:[\s\S]*$/, '')
    .replace(/\s*Test:[\s\S]*$/, '')
    .replace(/The lane refuses cleanly; the labeled stub lane still works\./, 'You can still build with the built-in starter.')
    .replace(/\s+/g, ' ')
    .trim();
  const row = (status, name, detail, fix) => {
    if (status === 'BLOCKED') blocked += 1;
    if (status === 'MISSING') missing += 1;
    const plainDetail = tidy(detail);
    const plainFix = status !== 'PASS' && fix && fix !== 'No fix needed.' ? tidy(fix) : '';
    rows.push({ name: plainName(name), status: words[status] || status, detail: plainDetail, fix: plainFix });
    if (!jsonMode) {
      console.log(`${(words[status] || status).padEnd(12)} ${plainName(name)}: ${plainDetail}`);
      if (plainFix) console.log(`             Fix: ${plainFix}`);
    }
  };
  checks.forEach((check) => {
    row(check.status ?? (check.pass ? 'PASS' : 'MISSING'), check.name, tidy(check.detail), check.fix || 'No fix needed.');
  });
  const shell = findDesktopShell();
  if (shell) {
    row('PASS', 'Desktop window', `${shell.label}, found at ${shell.foundAt ?? shell.bin}${shell.kind === 'electron-fallback' ? ' (fallback window; Tauri window not built)' : ''}`, 'No fix needed.');
  } else {
    row('BLOCKED', 'Desktop window', 'No Tauri window or Electron fallback found, or the built app is missing.', 'In the vortex-app folder run npm install for the Electron window, or npm run desktop:build for the Tauri window.');
  }
  if (jsonMode) {
    console.log(JSON.stringify(rows));
    process.exit(0);
  }
  console.log('');
  if (blocked === 0) {
    console.log(missing === 0 ? 'All checks OK.' : `No fixes needed. ${missing} item${missing === 1 ? ' is' : 's are'} not set up yet and optional until you install or build.`);
  } else {
    console.log(`${blocked} check${blocked === 1 ? ' needs' : 's need'} a fix. Run the Fix lines above.`);
  }
  process.exit(blocked === 0 ? 0 : 1);
}

// ---------- install ----------
async function runInstall(opts) {
  const tools = [];
  if (opts.flags.has('all')) ADAPTER_TOOLS.forEach((tool) => tools.push(tool));
  else ADAPTER_TOOLS.forEach((tool) => {
    if (opts.flags.has(tool)) tools.push(tool);
  });
  if (tools.length === 0) fail('pick an adapter: --opencode, --claude, --codex, --freebuff or --all.');
  const result = installAdaptersInteractive({ tools, projectRoot: process.cwd(), project: opts.project, yes: opts.yes });
  console.log(`Vortex ${VORTEX_VERSION} install${opts.project ? ' (global and project)' : ' (global)'}`);
  result.written.forEach((path) => console.log(`wrote     ${path}`));
  result.unchanged.forEach((path) => console.log(`unchanged ${path}`));
  result.backups.forEach((path) => console.log(`backup    ${path}`));
  result.skipped.forEach((entry) => console.log(`skipped   ${entry.path}\n          reason: ${entry.reason}`));
  console.log('');
  tools.forEach((tool) => {
    const mech = mechanismFor(tool);
    const invocation = tool === 'codex' ? 'use $vortex or the skills picker (Codex has no custom /vortex slash command)' : tool === 'freebuff' ? 'use /vortex (installed skill) or the /skills picker' : `use /vortex in ${TOOL_LABELS[tool]}`;
    console.log(`${TOOL_LABELS[tool]}: ${invocation}. Auto-push: ${mech.kind}.`);
  });
  console.log('');
  if (result.skipped.length > 0) console.log('Some files were not overwritten. Re-run with --yes to replace a differing adapter after a timestamped backup.');
  else console.log('Adapters are launcher shims only. They open the Vortex app and read the finished prompt.');
}

function installAdaptersInteractive(options) {
  // Merge the shared ~/.agents/skills/vortex/SKILL.md path so --all writes one file that fits Codex and Freebuff.
  const home = homedir();
  const map = new Map();
  options.tools.forEach((tool) => {
    adapterFiles(tool, options.projectRoot, options.project, home).forEach((file) => {
      const key = resolve(file.path);
      const existing = map.get(key);
      if (existing) existing.tools.push({ tool, content: file.content });
      else map.set(key, { ...file, tools: [{ tool, content: file.content }] });
    });
  });
  const files = [...map.values()];
  // Write the merged list by temporarily passing it through the shared installer with a custom home.
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const result = { written: [], unchanged: [], skipped: [], backups: [] };
  for (const file of files) {
    let content = file.content;
    if (file.tools.length > 1) {
      content = sharedSkill();
    }
    if (existsSync(file.path)) {
      const existing = readFileSync(file.path, 'utf8');
      if (existing === content) {
        result.unchanged.push(file.path);
        continue;
      }
      const a = existing.split('\n');
      const b = content.split('\n');
      const diff = `${a.filter((line) => !b.includes(line)).length} line(s) removed, ${b.filter((line) => !a.includes(line)).length} line(s) added`;
      let ok = options.yes;
      if (!ok) {
        // Synchronous confirm for TTY: prompt by reading one line from stdin.
        if (process.stdin.isTTY) {
          process.stdout.write(`Exists and differs: ${file.path}\n  Diff summary: ${diff}\nOverwrite and keep a timestamped backup? [y/N] `);
          const buf = Buffer.alloc(64);
          let line = '';
          try {
            for (;;) {
              const bytes = readSync(0, buf, 0, buf.length, null);
              if (!bytes) break;
              line += buf.subarray(0, bytes).toString('utf8');
              if (line.includes('\n')) break;
            }
          } catch {
            line = '';
          }
          ok = /^y(es)?/i.test(line.trim());
        }
      }
      if (!ok) {
        result.skipped.push({ path: file.path, reason: `existing file differs (${diff}); not overwritten` });
        continue;
      }
      const backup = `${file.path}.bak-${stamp}`;
      const old = readFileSync(file.path, 'utf8');
      writeFileSync(backup, old, 'utf8');
      result.backups.push(backup);
    }
    mkdirSync(join(file.path, '..'), { recursive: true });
    writeFileSync(file.path, content, 'utf8');
    result.written.push(file.path);
  }
  return result;
}

function sharedSkill() {
  return `---
name: vortex
description: Launch the Vortex app window for a rough idea, then read the finished prompt and build at the checkpoint.
---

# Vortex

Vortex is a standalone desktop app window. Codex runs this skill as \`$vortex\` or from the skills picker. Freebuff runs installed skills as \`/vortex\` or from \`/skills\`. Do not write a spec yourself and do not improvise the interview.

1. In the project folder, run the launcher for your host with the user's arguments (keep the quotes):
   - Codex: \`vortex launch --tool codex --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md\`
   - Freebuff: \`vortex launch --tool freebuff --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md\`
2. If \`vortex\` is not found, tell the user to run \`vortex doctor\` and stop.
3. The launcher opens the standalone Vortex app window. When it exits, check \`.vortex/DONE\`. If \`.vortex/CANCELLED\` exists, report cancelled and do nothing.
4. If \`.vortex/DONE\` exists, read \`.vortex/VORTEX-PROMPT.md\` in full, plus \`.vortex/REFERENCES.md\` and \`.vortex/VORTEX-SPEC.md\`. Do not compress, summarize or rewrite the prompt.
5. Build from the prompt. Obey the anti-slop block, run the acceptance commands, take the screenshot or terminal checkpoint, report percentage, blocked and decision needed. Then stop and wait.
6. If the launcher could not wait for the app, tell the user to finish the Vortex window, then check \`.vortex/DONE\` and read the prompt.
`;
}

// ---------- launch ----------
async function runLaunch(opts) {
  validateTool(opts.tool);
  const cwd = process.cwd();
  const outDir = resolve(opts.out);
  const idea = opts.idea ?? opts.words.join(' ');
  const sessionId = opts.session || process.env.OPENCODE_SESSION_ID || process.env.CLAUDE_SESSION_ID || process.env.CODEX_SESSION_ID || null;

  if (opts.headless) {
    // Scripted headless fixture for tests and proof runs. A slash command never uses this path.
    mkdirSync(outDir, { recursive: true });
    const result = await runTui({
      tool: opts.tool,
      idea,
      out: opts.out,
      cwd,
      launched: true,
      waitSameTurn: true,
      sessionId,
      headlessAutoBuild: opts.autoBuild,
      attaches: opts.attaches,
      width: 100,
      height: 34,
      color: false,
    });
    if (!result.cancelled && opts.autoBuild && result.state.compiled) {
      const compiled = result.state.compiled;
      if (!result.state.doneFlag) markDone(outDir, opts.tool, '.vortex/VORTEX-PROMPT.md', { pass: compiled.lint.pass, passed: compiled.lint.passed, total: compiled.lint.total });
      if (!existsSync(join(outDir, 'VORTEX-PROMPT.md'))) {
        Object.entries(compiled.files).forEach(([name, content]) => writeFileSync(join(outDir, name), `${content}\n`, 'utf8'));
      }
      const sentLog = existsSync(join(outDir, 'SENT.md')) ? 'SENT.md written' : 'no SENT.md';
      console.log(`Vortex finished. Read ${join(opts.out, 'VORTEX-PROMPT.md')} in full, plus ${join(opts.out, 'REFERENCES.md')} and ${join(opts.out, 'VORTEX-SPEC.md')}. Do not compress or summarize the prompt. Obey anti-slop, acceptance commands, screenshot or terminal checkpoint, report percentage blocked decision, then stop and wait.`);
      console.log(`Linter ${compiled.lint.passed}/${compiled.lint.total}. DONE flag written. ${sentLog}.`);
      return;
    }
    if (result.cancelled) {
      console.log('Vortex cancelled. .vortex/CANCELLED written. Do nothing.');
      return;
    }
    console.log('Vortex closed without a build. Nothing sent.');
    return;
  }

  // Slash and direct launch both open the same standalone window. A slash launch waits for DONE or cancel.
  await openAppWindow({ ...opts, tool: opts.tool }, idea, { launched: true, noWait: opts.noWait });
}

// ---------- iterate ----------
function runIterate(opts) {
  validateTool(opts.tool);
  const cwd = process.cwd();
  if (opts.undo) {
    const res = undoLast(cwd, opts.out, opts.tool);
    console.log(res.message);
    if (res.sent) console.log(`Revert push: ${res.sent.mechanism} - ${res.sent.note}`);
    process.exit(res.ok ? 0 : 1);
  }
  const ictx = iterationContext(cwd, opts.out);
  if (!ictx.existing) fail('No existing Vortex session in this folder. Run the first build first.');
  const ask = { notLike: opts.notLike, change: opts.change, add: opts.add, talk: opts.talk, category: opts.category, detail: opts.detail, attaches: opts.attaches };
  if (!ask.notLike.trim() && !ask.change.trim() && !ask.add.trim() && !ask.talk.trim() && !ask.detail.trim() && ask.attaches.length === 0) {
    fail('give a one-line ask: --not-like, --change, --add or --talk.');
  }
  const delta = translateAsk(ictx, ask);
  if (delta.pushback) console.log(`Pushback: ${delta.pushback}`);
  if (!delta.lintPass) fail(`Delta linter failed: ${delta.lintFailed.join(', ')}`);
  const saved = saveIteration({ cwd, outDir: opts.out, tool: opts.tool, ask, waitSameTurn: false, sessionId: opts.session || null });
  const record = saved.record;
  if (opts.json) {
    console.log(JSON.stringify({ iteration: record.n, title: ictx.title, summary: delta.summary, classifications: delta.classifications, keep: delta.keep, doNotTouch: delta.doNotTouch, remove: delta.remove, add: delta.add, files: delta.files, tokens: delta.tokens, acceptance: delta.acceptance, lint: { passed: delta.lintPassed, total: delta.lintTotal }, deltaPath: record.deltaPath, sentMessage: record.sentMessage, mechanism: saved.sent.mechanism, sent: saved.sent.sent, note: saved.sent.note, percentageBefore: record.percentageBefore, percentageAfter: record.percentageAfter }, null, 2));
  } else if (opts.stdout) {
    console.log(delta.deltaPrompt);
    console.log(`PUSH MESSAGE: ${record.sentMessage}`);
  } else {
    console.log(`Iteration ${record.n}: ${ictx.title}  (${record.percentageBefore}% before, ${record.percentageAfter}% after expected)`);
    console.log(`Delta linter: ${delta.lintPassed}/${delta.lintTotal} pass. Saved: ${record.deltaPath}`);
    console.log(`What the agent receives: ${delta.summary}`);
    console.log(`Keep: ${delta.keep.join('; ')}`);
    console.log(`Do not touch: ${delta.doNotTouch.join('; ')}`);
    console.log(`Push: ${saved.sent.mechanism} - ${saved.sent.note}`);
    console.log(`Sent: ${record.sentMessage}`);
    console.log(`Undo: vortex iterate --undo`);
  }
  process.exit(0);
}

// ---------- main ----------
const opts = parse(process.argv.slice(2));
if (opts.help) {
  console.log(HELP);
  process.exit(0);
}
if (opts.version) {
  console.log(VORTEX_VERSION);
  process.exit(0);
}

if (opts.command === 'run') {
  runNonInteractive(opts);
} else if (opts.command === 'iterate') {
  runIterate(opts);
} else if (opts.command === 'doctor') {
  runDoctor();
} else if (opts.command === 'packs') {
  runPacks();
} else if (opts.command === 'install') {
  try {
    await runInstall(opts);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
} else if (opts.command === 'launch') {
  try {
    await runLaunch(opts);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
} else {
  validateTool(opts.tool);
  const idea = (opts.idea ?? (opts.words.length > 0 ? opts.words.join(' ') : '')).trim();
  if (opts.file || opts.stdout || opts.json || (opts.scripted && !process.stdin.isTTY)) {
    // Scripted run: same engine, labeled defaults, no blocking prompts. The old command shape
    // `vortex "idea" --tool opencode --out <dir>` stays scripted when there is no terminal.
    runNonInteractive({ ...opts, words: idea ? [idea] : opts.words });
    // runNonInteractive exits.
  }
  // Plain `vortex` and `vortex "idea"` always open the app window. Scripts use `vortex run`.
  await openAppWindow(opts, idea, { launched: false, noWait: true });
}
