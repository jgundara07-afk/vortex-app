#!/usr/bin/env node
// /vortex CLI — local compiler wrapper. No model key, no network.
// Needs Node 22.18+ or 24 (native TypeScript type stripping).
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { compileSession } from '../src/v3/compile.ts';
import { briefComplete } from '../src/v3/extract.ts';
import { REFERENCES } from '../src/content/references.ts';
import { STACKS } from '../src/v3/stacks.ts';
import { TOOL_IDS, TOOL_LABELS } from '../src/v3/schema.ts';
import { exportSessionJson } from '../src/v3/storage.ts';
import { prefillFromRaw } from '../src/v3/workflow.ts';

const VERSION = '0.3.0';

const HELP = `vortex ${VERSION} — turn a rough idea into a PRD and a 12-part developer prompt (local rules, no key)

Usage:
  node bin/vortex.mjs "<half-formed idea>" [options]
  node bin/vortex.mjs --file brief.md [options]
  cat brief.md | node bin/vortex.mjs [options]

Options:
  --tool <chat|claude|opencode|codex|freebuff>  target coding tool (default chat)
  --look <reference>                            quiet-paper | swiss-grid | warm-ledger | night-instrument
  --stack <id>                                  local-web | hosted-web | cli-node
  --out <dir>                                   output folder (default .vortex)
  --stdout                                      print only the prompt to stdout (summary goes to stderr)
  --json                                        print a JSON summary to stdout
  --no-paste                                    never touch the clipboard
  --edit "<sentence>"                           apply one stream edit to the idea before compiling
  --file <path>                                 read the idea from a file (instead of quotes or stdin)
  -h, --help                                    show this help
  -v, --version                                 print the version

Writes: VORTEX-SPEC.md (PRD), VORTEX-PROMPT.md, the tool file (AGENTS.md / CLAUDE.md /
FREEBUFF-PROMPT.md / VORTEX-PROMPT.md), REFERENCES.md and vortex-session.json.
The prompt is copied to the clipboard when a clipboard command exists; otherwise the path is printed.`;

function fail(message, code = 2) {
  console.error(`vortex: ${message}`);
  process.exit(code);
}

function parseArgs(argv) {
  const opts = { tool: 'chat', look: null, stack: null, out: '.vortex', stdout: false, json: false, paste: true, file: null, edit: null, help: false, version: false, words: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '-v' || arg === '--version') opts.version = true;
    else if (arg === '--stdout') opts.stdout = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--no-paste') opts.paste = false;
    else if (arg === '--tool' || arg === '--look' || arg === '--stack' || arg === '--out' || arg === '--file' || arg === '--edit') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) fail(`${arg} needs a value.`);
      i += 1;
      if (arg === '--tool') opts.tool = value;
      if (arg === '--look') opts.look = value;
      if (arg === '--stack') opts.stack = value;
      if (arg === '--out') opts.out = value;
      if (arg === '--file') opts.file = value;
      if (arg === '--edit') opts.edit = value;
    } else if (arg.startsWith('--tool=')) opts.tool = arg.slice(7);
    else if (arg.startsWith('--look=')) opts.look = arg.slice(7);
    else if (arg.startsWith('--stack=')) opts.stack = arg.slice(8);
    else if (arg.startsWith('--out=')) opts.out = arg.slice(6);
    else if (arg.startsWith('--edit=')) opts.edit = arg.slice(7);
    else if (arg.startsWith('-')) fail(`unknown option ${arg}. Run with --help.`);
    else opts.words.push(arg);
  }
  return opts;
}

function readStdinSync() {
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
    if (chunks.reduce((sum, chunk) => sum + chunk.length, 0) > 20000) break;
  }
  return Buffer.concat(chunks).toString('utf8');
}

function tryClipboard(text) {
  const platform = process.platform;
  const attempts =
    platform === 'darwin'
      ? [['pbcopy', []]]
      : platform === 'win32'
        ? [['clip', []]]
        : [
            ['wl-copy', []],
            ['xclip', ['-selection', 'clipboard']],
            ['xsel', ['--clipboard', '--input']],
          ];
  for (const [cmd, args] of attempts) {
    if (platform === 'linux' && (cmd === 'wl-copy' ? !process.env.WAYLAND_DISPLAY : !process.env.DISPLAY)) continue;
    const result = spawnSync(cmd, args, { input: text, timeout: 2500, stdio: ['pipe', 'ignore', 'ignore'] });
    if (!result.error && result.status === 0) return cmd;
  }
  return null;
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  console.log(HELP);
  process.exit(0);
}
if (opts.version) {
  console.log(VERSION);
  process.exit(0);
}
if (!TOOL_IDS.includes(opts.tool)) fail(`--tool must be one of: ${TOOL_IDS.join(', ')}.`);
if (opts.look && !REFERENCES.some((ref) => ref.id === opts.look)) fail(`--look must be one of: ${REFERENCES.map((ref) => ref.id).join(', ')}.`);
if (opts.stack && !STACKS.some((stack) => stack.id === opts.stack)) fail(`--stack must be one of: ${STACKS.map((stack) => stack.id).join(', ')}.`);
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
raw = raw.trim();
if (raw.length < 8) {
  fail('no idea given. Pass it in quotes, use --file brief.md, or pipe it on stdin. Run with --help.');
}

let session = prefillFromRaw(raw, opts.tool, opts.look ?? undefined, opts.stack ?? undefined);
if (opts.edit) {
  const { applyStreamEdit } = await import('../src/v3/edit.ts');
  const edit = applyStreamEdit(session, opts.edit);
  if (!edit.ok) fail(`${edit.error} ${edit.hint}`);
  session = edit.session;
}
const compiled = compileSession(session);
const outDir = resolve(opts.out);
mkdirSync(outDir, { recursive: true });

const toolFile = compiled.exportNames[opts.tool];
const files = [
  ['VORTEX-SPEC.md', `${compiled.prdMarkdown}\n`],
  ['VORTEX-PROMPT.md', `${compiled.promptMarkdown}\n`],
  [toolFile, compiled.exports[opts.tool]],
  [
    'REFERENCES.md',
    [
      `# References — ${compiled.title}`,
      '',
      `Design reference: ${compiled.tokens.name} (accent ${compiled.tokens.accent}).`,
      '',
      'Curated seed sources (checked 2026-12-23):',
      ...REFERENCES.find((ref) => ref.id === compiled.tokens.referenceId).sources.map((source) => `- ${source.label}: ${source.url}`),
      '',
      `Stack recipe: ${compiled.stackName} (${compiled.stackId}). Libraries: ${compiled.prdSections
        .find((section) => section.id === 'stack')
        ?.body.split('\n')
        .filter((line) => line.startsWith('- '))
        .join(' ') ?? ''}`,
      '',
      'No live web search was run. Links open real product pages.',
      '',
    ].join('\n'),
  ],
  ['vortex-session.json', exportSessionJson(session)],
];
files.forEach(([name, content]) => writeFileSync(join(outDir, name), content, 'utf8'));

const promptText = compiled.exports[opts.tool];
const lintFails = compiled.lint.filter((check) => !check.pass);
const briefMissing = (['name', 'problem', 'users', 'goal']).filter((field) => !session.brief[field].trim());
const briefOk = briefComplete(session.brief);
const ready = briefOk && compiled.lintPass && compiled.gaps === 0 && compiled.conflicts === 0;
const pasted = opts.paste && !opts.stdout && !opts.json ? tryClipboard(promptText) : null;
const summary = {
  name: compiled.title,
  briefComplete: briefOk,
  briefMissing,
  completeness: compiled.completeness.percent,
  words: compiled.wordCount,
  parts: compiled.promptParts.length,
  acceptance: compiled.acceptance.length,
  lintPass: compiled.lintPass,
  gaps: compiled.gaps,
  conflicts: compiled.conflicts,
  tool: opts.tool,
  toolLabel: TOOL_LABELS[opts.tool],
  stack: compiled.stackId,
  reference: compiled.tokens.referenceId,
  out: outDir,
  files: files.map(([name]) => join(outDir, name)),
  pasted,
  ready,
};

if (opts.json) {
  console.log(JSON.stringify(summary, null, 2));
} else if (opts.stdout) {
  process.stdout.write(promptText);
  console.error(`vortex: ${compiled.title} · ${compiled.completeness.percent}% complete · ${compiled.wordCount} words · ${opts.tool} · files in ${opts.out}${ready ? '' : ' · needs review'}`);
} else {
  console.log(`Vortex (local rules, no key) — ${compiled.title}`);
  console.log(`Completeness: ${compiled.completeness.percent}% · prompt: ${compiled.wordCount} words in ${compiled.promptParts.length} parts · ${compiled.acceptance.length} acceptance checks`);
  console.log(`Linter: ${compiled.lint.filter((check) => check.pass).length}/${compiled.lint.length} pass${lintFails.length > 0 ? ` (failing: ${lintFails.map((check) => check.label).join(', ')})` : ''}${compiled.gaps > 0 ? ` · ${compiled.gaps} open question(s)` : ''}${compiled.conflicts > 0 ? ` · ${compiled.conflicts} conflict(s)` : ''}`);
  console.log(`Tool: ${TOOL_LABELS[opts.tool]} · file: ${toolFile} · stack: ${compiled.stackName} · look: ${compiled.tokens.name}`);
  console.log(`Files: ${files.map(([name]) => join(opts.out, name)).join(', ')}`);
  if (pasted) console.log(`Paste: prompt copied to the clipboard (${pasted}). Open ${TOOL_LABELS[opts.tool]} and paste.`);
  else if (!opts.paste) console.log(`Paste: skipped (--no-paste). Open ${join(opts.out, toolFile)} and copy it.`);
  else console.log(`Paste: no clipboard command found. Open ${join(opts.out, toolFile)} and paste it into ${TOOL_LABELS[opts.tool]}.`);
  if (session.stream.lastDelta) {
    console.log('');
    console.log(session.stream.lastDelta.summary);
    console.log(`Delete list: ${session.stream.lastDelta.removed.length > 0 ? session.stream.lastDelta.removed.join('; ') : 'nothing'}`);
    console.log(session.stream.lastDelta.relint);
  }
  if (!ready) {
    console.log('');
    if (!briefOk) console.log(`Brief missing: ${briefMissing.join(', ')}. Add those lines to the idea and run again.`);
    console.log('Open the session in the Vortex app or fix the items above, then run again.');
  }
}
process.exit(ready ? 0 : 3);
