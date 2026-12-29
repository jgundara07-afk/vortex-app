// V14 slice 3 build loop core. Shared by the Electron bridge, tests and the proof script.
// Every write stays inside the chosen project folder. Snapshots live in <project>/.vortex/snapshots/<turn>/.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { NEXT_FILE, SENT_FILE } from './hero-core.mjs';
export * from './hero-core.mjs';

// One compiler: the build prompt is always the compiled VORTEX-PROMPT.md, never a thin echo.
// The app passes the compiled outputs in ctx.compiled; other callers compile here with the same module.
const compilerModule = await import('../../src/compiler/index.ts').catch(() => null);

export function compiledForCtx(ctx) {
  if (ctx?.compiled?.prompt) return ctx.compiled;
  if (!compilerModule) throw new Error('The Vortex compiler is not available in this runtime. Pass ctx.compiled from the app.');
  const answers = { ...(ctx?.answers || {}) };
  const input = compilerModule.compileInputFromLegacy(ctx?.idea || answers.idea || '', answers, ctx?.picks);
  return compilerModule.compileFlow(input).graph.outputs;
}

export const LANES = {
  opencode: {
    id: 'opencode', name: 'OpenCode', command: 'opencode', label: 'OpenCode',
    args: (instruction) => ['run', instruction],
    install: 'npm install -g opencode-ai',
  },
  claude: {
    id: 'claude', name: 'Claude Code', command: 'claude', label: 'Claude Code',
    args: (instruction) => ['-p', instruction],
    install: 'npm install -g @anthropic-ai/claude-code',
  },
  codex: {
    id: 'codex', name: 'Codex', command: 'codex', label: 'Codex',
    args: (instruction) => ['exec', instruction],
    install: 'npm install -g @openai/codex',
  },
  freebuff: {
    id: 'freebuff', name: 'Freebuff', command: 'freebuff', label: 'Freebuff',
    args: (instruction) => ['run', instruction],
    install: 'Install Freebuff from freebuff.com, then run freebuff login',
  },
  custom: {
    id: 'custom', name: 'Custom command', command: '', label: 'Custom command',
    args: null,
    install: 'Type the command in the Custom command box.',
  },
  stub: {
    id: 'stub', name: 'Labeled stub lane', command: '', label: 'Labeled stub lane',
    args: null,
    install: 'Built in. Proof only. It writes real files into the chosen folder.',
  },
};

export const LANE_ORDER = ['opencode', 'claude', 'codex', 'freebuff', 'custom', 'stub'];
export const PROMPT_FILE = '.vortex/VORTEX-PROMPT.md';
export const INSTRUCTION = 'Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it.';
const SKIP_DIRS = new Set(['.vortex', 'node_modules', '.git']);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function inside(projectDir, relPath) {
  const root = resolve(projectDir);
  const target = resolve(root, relPath);
  if (target !== root && !target.startsWith(root + sep)) throw new Error(`path leaves the chosen folder: ${relPath}`);
  return target;
}

function isInside(root, target) {
  const base = resolve(root);
  const abs = resolve(target);
  return abs === base || abs.startsWith(base + sep);
}

function walk(projectDir) {
  const root = resolve(projectDir);
  const files = [];
  function visit(dir) {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name === '.DS_Store') continue;
      const full = join(dir, entry.name);
      const rel = relative(root, full).split(sep).join('/');
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        visit(full);
      } else if (entry.isFile()) {
        if (rel === '.vortex' || rel.startsWith('.vortex/')) continue;
        files.push(rel);
      }
    }
  }
  visit(root);
  return files.sort();
}

export function hashProject(projectDir) {
  const root = resolve(projectDir);
  const out = {};
  for (const rel of walk(root)) {
    out[rel] = sha256(readFileSync(join(root, rel)));
  }
  return out;
}

function nextTurnNumber(projectDir) {
  const dir = inside(projectDir, '.vortex/snapshots');
  if (!existsSync(dir)) return 1;
  const turns = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && /^turn-\d+$/.test(e.name)).map((e) => Number(e.name.slice(5)));
  return (turns.length ? Math.max(...turns) : 0) + 1;
}

/** Snapshot every file the agent may touch, with hashes. Copies live under .vortex/snapshots/<turn>/files/. */
export function snapshotProject(projectDir, meta = {}) {
  const root = resolve(projectDir);
  const turn = `turn-${String(nextTurnNumber(root)).padStart(3, '0')}`;
  const base = inside(root, `.vortex/snapshots/${turn}`);
  mkdirSync(join(base, 'files'), { recursive: true });
  const before = hashProject(root);
  const files = {};
  const sizes = {};
  for (const rel of Object.keys(before)) {
    const target = join(base, 'files', rel);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(root, rel), target);
    files[rel] = before[rel];
    sizes[rel] = statSync(join(root, rel)).size;
  }
  const snapshotId = `snap-${sha256(JSON.stringify(files)).slice(0, 10)}`;
  const manifest = { turn, snapshotId, createdAt: new Date().toISOString(), files, sizes, ...meta };
  writeFileSync(join(base, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

export function loadSnapshot(projectDir, turn) {
  const file = inside(projectDir, `.vortex/snapshots/${turn}/manifest.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function listSnapshots(projectDir) {
  const dir = inside(projectDir, '.vortex/snapshots');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, 'manifest.json')))
    .map((e) => JSON.parse(readFileSync(join(dir, e.name, 'manifest.json'), 'utf8')))
    .sort((a, b) => a.turn.localeCompare(b.turn));
}

function lineCount(projectDir, rel) {
  const file = inside(projectDir, rel);
  if (!existsSync(file)) return 0;
  try { return readFileSync(file, 'utf8').split('\n').length; } catch { return 0; }
}

/** Compare current files against a snapshot manifest. */
export function diffSnapshot(projectDir, manifest) {
  const now = hashProject(projectDir);
  const added = [];
  const changed = [];
  const removed = [];
  for (const rel of Object.keys(now)) {
    if (!(rel in manifest.files)) added.push(rel);
    else if (manifest.files[rel] !== now[rel]) changed.push(rel);
  }
  for (const rel of Object.keys(manifest.files)) if (!(rel in now)) removed.push(rel);
  let diffLines = 0;
  for (const rel of [...added, ...changed]) diffLines += lineCount(projectDir, rel);
  for (const rel of removed) diffLines += lineCount(projectDir, rel); // stale count is fine for the removed file
  return { added, changed, removed, diffLines, filesChanged: added.length + changed.length + removed.length };
}

/** Restore the snapshot by hash, remove files added since, verify every file, and print the restored count. */
export function restoreSnapshot(projectDir, turn) {
  const root = resolve(projectDir);
  const manifest = loadSnapshot(root, turn);
  if (!manifest) return { ok: false, turn, restored: 0, removed: 0, verified: 0, mismatches: [], error: `snapshot ${turn} was not found` };
  const base = inside(root, `.vortex/snapshots/${turn}/files`);
  const now = hashProject(root);
  let removed = 0;
  for (const rel of Object.keys(now)) {
    if (!(rel in manifest.files)) {
      const target = inside(root, rel);
      if (!isInside(root, target)) continue;
      rmSync(target, { force: true });
      removed += 1;
    }
  }
  let restored = 0;
  const mismatches = [];
  for (const [rel, hash] of Object.entries(manifest.files)) {
    const from = join(base, rel);
    const to = inside(root, rel);
    if (!existsSync(from)) { mismatches.push(rel); continue; }
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
    restored += 1;
    const after = sha256(readFileSync(to));
    if (after !== hash) mismatches.push(rel);
  }
  const final = hashProject(root);
  for (const [rel, hash] of Object.entries(manifest.files)) if (final[rel] !== hash && !mismatches.includes(rel)) mismatches.push(rel);
  for (const rel of Object.keys(final)) if (!(rel in manifest.files)) mismatches.push(`unexpected:${rel}`);
  const verified = Object.keys(manifest.files).length - mismatches.filter((m) => !m.startsWith('unexpected:') && !m.includes('unexpected')).length;
  return { ok: mismatches.length === 0, turn, snapshotId: manifest.snapshotId, restored, removed, verified, mismatches, files: Object.keys(manifest.files).length };
}

export function readHistory(projectDir) {
  const file = inside(projectDir, '.vortex/history.json');
  if (!existsSync(file)) return [];
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    return Array.isArray(parsed.turns) ? parsed.turns : [];
  } catch { return []; }
}

export function writeHistory(projectDir, turns) {
  const file = inside(projectDir, '.vortex/history.json');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ turns }, null, 2)}\n`, 'utf8');
}

export function appendHistory(projectDir, entry) {
  const turns = readHistory(projectDir);
  const next = { number: turns.length + 1, ...entry };
  turns.push(next);
  writeHistory(projectDir, turns);
  return next;
}

/** Check which CLIs exist on this machine. Never throws. */
export function detectLanes(customCommand = '') {
  const result = {};
  for (const id of LANE_ORDER) {
    const lane = LANES[id];
    if (id === 'stub') {
      result[id] = { id, name: lane.name, command: '', installed: true, live: false, labeled: true, version: 'built-in stub', path: '', install: lane.install, argsPreview: 'built-in stub runner' };
      continue;
    }
    if (id === 'custom') {
      const cmd = String(customCommand || '').trim();
      const first = cmd.split(/\s+/)[0] || '';
      const found = first ? findExecutable(first) : '';
      result[id] = { id, name: lane.name, command: first, installed: Boolean(found && cmd), live: Boolean(found && cmd), labeled: true, version: '', path: found, install: lane.install, argsPreview: cmd || lane.install };
      continue;
    }
    const found = findExecutable(lane.command);
    let version = '';
    if (found) {
      const run = spawnSync(lane.command, ['--version'], { encoding: 'utf8', timeout: 4000, shell: false });
      if (run.status === 0) version = String(run.stdout || run.stderr || '').trim().split('\n')[0].slice(0, 80);
    }
    result[id] = {
      id, name: lane.name, command: lane.command, installed: Boolean(found), live: Boolean(found), labeled: false,
      version, path: found, install: lane.install,
      argsPreview: `${lane.command} ${lane.args(INSTRUCTION).join(' ')}`,
    };
  }
  return result;
}

function findExecutable(command) {
  if (!command) return '';
  const probe = process.platform === 'win32' ? spawnSync('where', [command], { encoding: 'utf8' }) : spawnSync('sh', ['-c', 'command -v "$1"', 'sh', command], { encoding: 'utf8' });
  if (probe.status !== 0) return '';
  return String(probe.stdout || '').trim().split('\n')[0];
}

/** Clear refusal text for a lane that is not on this machine. */
export function laneRefusal(laneId, lanes = detectLanes()) {
  const lane = LANES[laneId];
  const info = lanes[laneId];
  if (!lane) return `Unknown lane "${laneId}". Pick OpenCode, Claude Code, Codex, Freebuff, or a custom command.`;
  if (laneId === 'custom') return 'Custom command lane: type the command to run in the Custom command box. Vortex looked for nothing yet.';
  if (info?.installed) return '';
  return `${lane.name} is not installed. Vortex looked for the "${lane.command}" command on your PATH. To install it: ${lane.install}`;
}

function sectionAnswers(ctx) {
  const answers = ctx.answers || {};
  // A blank answer prints the same plain default the readback shows, never 'Not sure'.
  return [
    '- What do you want to build? ' + (answers.idea || ctx.idea || 'Not stated'),
    '- Who is it for? ' + (answers.who || 'you first'),
    '- What are the main things it should do? ' + (answers.features || 'do the main job well'),
    '- Look and feel: ' + (answers.look || 'something calm and clear'),
    '- Done means: ' + (answers.success || 'the main task works end to end'),
    '- Never: ' + (answers.not || 'no filler'),
    '- Skill: ' + (answers.skill || 'Beginner'),
    '- Time: ' + (answers.time || 'one weekend'),
    '- Optional specifics: ' + (answers.specifics || 'Nothing else.'),
  ];
}

export function buildPromptText(ctx) {
  const compiled = compiledForCtx(ctx);
  const parts = [String(compiled.promptMd || '').trimEnd(), ''];
  parts.push('Build only inside this project folder. Do not write outside it. Do not delete .vortex/.', '');
  parts.push(`Vortex architecture hash: ${compiled.architectureHash}. Compiled files: .vortex/ARCHITECTURE.md, .vortex/DESIGN.md, .vortex/VORTEX-PROMPT.md, .vortex/INFERENCE.json.`, '');
  if (ctx.nextMove) parts.push('## Next move chosen by the person', String(ctx.nextMove), '');
  if (ctx.sentPrompt) {
    parts.push('## Edit turn from .vortex/SENT.md', 'Keep every node not named in this edit turn unchanged. Re-check the acceptance tests that cover the changed nodes.', String(ctx.sentPrompt), '');
  }
  return parts.join('\n');
}

export function writePromptFile(projectDir, ctx) {
  const root = resolve(projectDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Error('The chosen project folder does not exist.');
  const content = buildPromptText(ctx);
  const file = inside(root, PROMPT_FILE);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, 'utf8');
  return { ok: true, path: file, relativePath: PROMPT_FILE, content };
}

function normalizeLines(text) {
  return String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

/** Convert raw agent stdout/stderr into one plain-English line per real event. Never passes raw JSON. */
export function plainEventLine(raw) {
  const line = String(raw || '').trim();
  if (!line) return '';
  if (/^[{[]/.test(line) || /^\s*"[A-Za-z0-9_]+"\s*:/.test(line)) return '';
  const lower = line.toLowerCase();
  if (/(^|\s)(read|reading|scan|list|open)/.test(lower)) return 'reading the folder';
  if (/(^|\s)(write|writing|create|creating|edit|editing|apply|patch)/.test(lower)) return 'writing the plan';
  if (/(fix|failing|failure|failed|debug)/.test(lower)) return 'fixing a failing test';
  if (/(test|check|lint|build)/.test(lower)) return 'running tests';
  if (/(screen|page|component|render)/.test(lower)) return 'building the first screen';
  if (/(done|finish|finished|complete|success)/.test(lower)) return 'done. ready for your review.';
  if (/[\u0000-\u001f]/.test(line)) return '';
  return '';
}

function delay(ms) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, Math.max(0, ms)));
}

function stubFiles(root, ctx) {
  const design = String(ctx.designMd || '');
  const hex = (name, fallback) => {
    const match = new RegExp(`${name}\\s+(#[0-9A-Fa-f]{6})`).exec(design);
    return match ? match[1] : fallback;
  };
  const ground = hex('ground', '#0B0B10');
  const surface = hex('surface', '#14121F');
  const ink = hex('ink', '#F2F0EA');
  const accent = hex('accent', '#A855F7');
  const contrastText = '#0B0B10';
  const soft = hex('soft', '#B7B3C2');
  const line = hex('line', '#2A2738');
  const idea = String(ctx.idea || 'a new app').trim();
  const title = idea.charAt(0).toUpperCase() + idea.slice(1);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <main class="shell">
    <p class="eyebrow">Vortex starter</p>
    <h1>${escapeHtml(title)}</h1>
    <p class="lede">A first working screen. Change anything.</p>
    <section class="panel">
      <h2>Your list</h2>
      <p>Type a line and press Add. Your lines stay after a reload.</p>
      <form id="add-form" class="row">
        <label class="sr" for="item">New line</label>
        <input id="item" name="item" type="text" maxlength="120" placeholder="Type something" autocomplete="off" />
        <button type="submit">Add</button>
      </form>
      <ul id="list"></ul>
      <p id="state" role="status">Nothing added yet.</p>
    </section>
  </main>
  <script src="./app.js"></script>
</body>
</html>
`;
  const css = `:root { --ground: ${ground}; --surface: ${surface}; --ink: ${ink}; --soft: ${soft}; --line: ${line}; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--ground); color: var(--ink); font-family: 'Space Grotesk', 'Segoe UI', sans-serif; }
.shell { max-width: 880px; margin: 0 auto; padding: 56px 24px; display: grid; gap: 18px; }
.eyebrow { font: 500 11px 'IBM Plex Mono', monospace; letter-spacing: .12em; text-transform: uppercase; color: var(--soft); }
h1 { font-size: clamp(32px, 6vw, 56px); line-height: 1.04; margin: 0; max-width: 18ch; }
.lede { color: var(--soft); max-width: 60ch; margin: 0; }
.panel { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 22px; display: grid; gap: 12px; }
.panel h2 { margin: 0; font-size: 18px; }
.panel p { margin: 0; color: var(--soft); }
.row { display: flex; flex-wrap: wrap; gap: 8px; }
input { flex: 1 1 180px; min-width: 0; padding: 10px 12px; border: 1px solid var(--soft); border-radius: 6px; background: var(--ground); color: var(--ink); font: 400 15px 'Space Grotesk', sans-serif; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
li { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; border: 1px solid var(--line); border-radius: 6px; }
button { background: var(--accent); color: ${contrastText}; border: 0; border-radius: 6px; padding: 10px 16px; font: 600 13px 'Space Grotesk', sans-serif; cursor: pointer; }
li button { background: transparent; color: var(--soft); border: 1px solid var(--line); padding: 6px 10px; }
`;
  const js = `// Vortex starter. Real behaviour: add a line, keep it, remove it.\nconst KEY = 'vortex.starter.items';\nconst form = document.getElementById('add-form');\nconst input = document.getElementById('item');\nconst list = document.getElementById('list');\nconst state = document.getElementById('state');\nlet items = [];\ntry { items = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { items = []; }\nif (!Array.isArray(items)) items = [];\nfunction save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage blocked */ } }\nfunction render() {\n  if (!list) return;\n  list.textContent = '';\n  items.forEach((text, index) => {\n    const row = document.createElement('li');\n    const label = document.createElement('span');\n    label.textContent = text;\n    const remove = document.createElement('button');\n    remove.type = 'button';\n    remove.textContent = 'Remove';\n    remove.addEventListener('click', () => { items.splice(index, 1); save(); render(); });\n    row.append(label, remove);\n    list.append(row);\n  });\n  if (state) state.textContent = items.length === 0 ? 'Nothing added yet.' : items.length + ' line' + (items.length === 1 ? '' : 's') + ' saved.';\n}\nif (form && input) form.addEventListener('submit', (event) => {\n  event.preventDefault();\n  const text = input.value.trim();\n  if (!text) return;\n  items.push(text);\n  input.value = '';\n  save();\n  render();\n});\nrender();\n`;
  const checkFail = `import { readFileSync } from 'node:fs';\nconst css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');\nif (!css.includes('--accent:')) { console.error('missing accent token'); process.exit(1); }\nconsole.log('check ok');\n`;
  const checkPass = `import { readFileSync } from 'node:fs';\nconst css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');\nif (!css.includes('--accent:')) { console.error('missing accent token'); process.exit(1); }\nif (!css.includes('--ground:')) { console.error('missing ground token'); process.exit(1); }\nconsole.log('check ok');\n`;
  return { html, css, js, checkFail, checkPass, ground, surface, ink, accent, soft, line };
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

async function runStubBuild({ projectDir, ctx, manifest, onEvent, signal, delayMs = 320 }) {
  const root = resolve(projectDir);
  const started = Date.now();
  const files = stubFiles(root, ctx);
  let step = 'reading the folder';
  let lastLine = '';
  // Named checks verified by the stub itself. Percent comes only from these checks, never a timer.
  const checks = [];
  const record = (name, ok) => {
    const found = checks.findIndex((item) => item.name === name);
    if (found >= 0) checks[found] = { name, ok };
    else checks.push({ name, ok });
  };
  const progress = () => {
    const passed = checks.filter((item) => item.ok).length;
    return { checks: checks.map((item) => ({ ...item })), percent: checks.length ? Math.round((passed / checks.length) * 100) : 0, tokens: 0, costUsd: 0, provenance: 'stub, no model' };
  };
  const emit = (line, kind = 'progress', extra = {}) => {
    if (signal?.aborted) return;
    if (line && line !== lastLine) {
      lastLine = line;
      const filesChanged = diffSnapshot(root, manifest).filesChanged;
      onEvent?.({ type: 'progress', line, kind, step, elapsedMs: Date.now() - started, filesChanged, ...progress(), ...extra });
    }
  };
  const wait = async () => { if (delayMs) await delay(delayMs); if (signal?.aborted) throw new Error('stopped'); };
  try {
    record('Folder snapshot taken', existsSync(join(root, '.vortex')) || Boolean(manifest));
    emit('reading the folder', 'step');
    await wait();
    writePromptFile(root, ctx);
    record('Prompt file written', existsSync(join(root, '.vortex', 'VORTEX-PROMPT.md')));
    emit('writing the plan', 'step');
    await wait();
    writeFileSync(inside(root, 'index.html'), files.html, 'utf8');
    writeFileSync(inside(root, 'styles.css'), files.css.replace('; }', '; }'), 'utf8');
    writeFileSync(inside(root, 'app.js'), files.js, 'utf8');
    record('First screen files written', ['index.html', 'styles.css', 'app.js'].every((name) => existsSync(inside(root, name))));
    emit('building the first screen', 'step');
    await wait();
    // Real test event: the first check fails because the accent token is not defined yet.
    writeFileSync(inside(root, 'check.mjs'), files.checkFail, 'utf8');
    record('Accent token check', false);
    emit('running tests', 'step');
    await wait();
    const first = spawnSync(process.execPath, [inside(root, 'check.mjs')], { cwd: root, encoding: 'utf8', timeout: 15000 });
    if (first.status !== 0) {
      emit('fixing a failing test', 'step');
      await wait();
      writeFileSync(inside(root, 'styles.css'), files.css.replace(':root { --ground:', ':root { --accent: ' + files.accent + '; --ground:'), 'utf8');
      writeFileSync(inside(root, 'check.mjs'), files.checkPass, 'utf8');
      record('Accent token check', true);
      record('Ground token check', true);
      emit('running tests', 'step');
      await wait();
      const second = spawnSync(process.execPath, [inside(root, 'check.mjs')], { cwd: root, encoding: 'utf8', timeout: 15000 });
      if (second.status !== 0) throw new Error('the stub check did not pass');
    }
    await wait();
    if (ctx.sentPrompt) {
      const htmlNow = readFileSync(inside(root, 'index.html'), 'utf8');
      writeFileSync(inside(root, 'index.html'), htmlNow.replace('</main>', '  <!-- edit turn from .vortex/SENT.md -->\n  </main>'), 'utf8');
      const cssNow = readFileSync(inside(root, 'styles.css'), 'utf8');
      writeFileSync(inside(root, 'styles.css'), `${cssNow}/* edit turn from .vortex/SENT.md */\n`, 'utf8');
      emit('applying the edit delta', 'step');
      await wait();
    }
    emit('done. ready for your review.', 'done');
    return { ok: true, stopped: false, lane: 'stub', labeled: true, manifest, projectDir: root };
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.message === 'stopped')) {
      onEvent?.({ type: 'stopped', line: 'Stopped by you. Nothing else was run or written.', step, elapsedMs: Date.now() - started, filesChanged: diffSnapshot(root, manifest).filesChanged });
      return { ok: false, stopped: true, lane: 'stub', labeled: true, manifest, projectDir: root };
    }
    throw error;
  }
}

function runRealLane({ projectDir, laneId, customCommand, manifest, onEvent, signal, delayMs = 0 }) {
  const root = resolve(projectDir);
  const lane = LANES[laneId];
  const started = Date.now();
  const instruction = INSTRUCTION;
  let command;
  let args;
  if (laneId === 'custom') {
    const raw = String(customCommand || '').trim();
    if (!raw) return Promise.resolve({ ok: false, refused: true, message: laneRefusal('custom'), manifest, projectDir: root });
    command = process.platform === 'win32' ? 'cmd' : 'sh';
    args = process.platform === 'win32' ? ['/d', '/s', '/c', `${raw} ${instruction}`] : ['-c', `${raw} "$1"`, 'vortex-custom', instruction];
  } else {
    command = lane.command;
    args = lane.args(instruction);
  }
  return new Promise((resolvePromise) => {
    let child;
    let stopped = false;
    let lastLine = '';
    const emit = (line, kind = 'progress', extra = {}) => {
      if (!line || line === lastLine) return;
      lastLine = line;
      onEvent?.({ type: 'progress', line, kind, step: line, elapsedMs: Date.now() - started, filesChanged: diffSnapshot(root, manifest).filesChanged, ...extra });
    };
    try {
      child = spawn(command, args, {
        cwd: root, env: process.env, detached: process.platform !== 'win32', shell: false,
        stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
      });
    } catch (error) {
      resolvePromise({ ok: false, refused: true, message: `${lane.name} could not start. Vortex looked for the "${lane.command}" command. To install it: ${lane.install}`, manifest, projectDir: root });
      return;
    }
    const stopHandler = () => {
      stopped = true;
      killTree(child);
      setTimeout(() => { try { killTree(child); } catch { /* noop */ } }, 1200);
    };
    signal?.addEventListener('abort', stopHandler, { once: true });
    if (signal?.aborted) stopHandler();
    const handle = (chunk) => {
      for (const raw of normalizeLines(chunk.toString('utf8'))) {
        const line = plainEventLine(raw);
        if (line) emit(line);
      }
      onEvent?.({ type: 'files', elapsedMs: Date.now() - started, filesChanged: diffSnapshot(root, manifest).filesChanged });
    };
    child.stdout?.on('data', handle);
    child.stderr?.on('data', handle);
    child.on('error', (error) => {
      signal?.removeEventListener('abort', stopHandler);
      const missing = error && error.code === 'ENOENT';
      const message = missing
        ? `${lane.name} is not installed. Vortex looked for the "${lane.command}" command on your PATH. To install it: ${lane.install}`
        : `${lane.name} could not start: ${error instanceof Error ? error.message : String(error)}`;
      resolvePromise({ ok: false, refused: missing, message, manifest, projectDir: root });
    });
    child.on('close', (code) => {
      signal?.removeEventListener('abort', stopHandler);
      const filesChanged = diffSnapshot(root, manifest).filesChanged;
      if (stopped) {
        onEvent?.({ type: 'stopped', line: 'Stopped by you. Nothing else was run or written.', elapsedMs: Date.now() - started, filesChanged });
        resolvePromise({ ok: false, stopped: true, lane: laneId, manifest, projectDir: root });
        return;
      }
      if (code === 0) {
        emit('done. ready for your review.', 'done');
        resolvePromise({ ok: true, stopped: false, lane: laneId, manifest, projectDir: root });
      } else {
        emit('fixing a failing test', 'error');
        resolvePromise({ ok: false, failed: true, exitCode: code, message: `${lane.name} exited with code ${code}. The snapshot is still available for Undo.`, manifest, projectDir: root });
      }
    });
  });
}

export function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-child.pid, 'SIGKILL');
  } catch {
    try { child.kill('SIGKILL'); } catch { /* noop */ }
  }
}

/**
 * One build request for every lane: snapshot, prompt file, history entry, run, done/stop.
 * Returns a refusal (not a stack trace) when the lane CLI is not installed.
 */
export async function runBuild({ projectDir, lane = 'opencode', customCommand = '', ctx = {}, onEvent, signal, delayMs, edit = null }) {
  const root = resolve(projectDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    return { ok: false, refused: true, message: 'Choose an existing project folder first. Vortex did not write anything.' };
  }
  const fullCtx = { ...ctx };
  const nextFile = inside(root, NEXT_FILE);
  if (existsSync(nextFile)) {
    const queued = readFileSync(nextFile, 'utf8').trim();
    if (queued) fullCtx.nextMove = queued;
    rmSync(nextFile, { force: true });
  }
  if (!fullCtx.sentPrompt && ctx.editTurn === true) {
    const sentFile = inside(root, SENT_FILE);
    if (existsSync(sentFile)) fullCtx.sentPrompt = readFileSync(sentFile, 'utf8').trim();
  }
  if (lane !== 'stub') {
    if (lane === 'custom') {
      const raw = String(customCommand || '').trim();
      if (!raw) return { ok: false, refused: true, message: laneRefusal('custom') };
    } else if (!LANES[lane]) {
      return { ok: false, refused: true, message: `Unknown lane "${lane}".` };
    } else {
      const info = detectLanes(customCommand)[lane];
      if (!info?.installed) return { ok: false, refused: true, lane, message: laneRefusal(lane) };
    }
  }
  const manifest = snapshotProject(root, { lane, idea: fullCtx.idea || '' });
  const entry = appendHistory(root, {
    turn: manifest.turn, snapshotId: manifest.snapshotId, lane, labeled: lane === 'stub', status: 'running',
    startedAt: manifest.createdAt, filesChanged: 0, note: '',
    ...(edit ? { editTurn: true, dump: String(edit.dump || ''), delta: Array.isArray(edit.delta) ? edit.delta : [], sentPath: SENT_FILE, screenshots: 'snapshot before + files after' } : {}),
  });
  try {
    writePromptFile(root, fullCtx);
  } catch (error) {
    return { ok: false, refused: true, message: error instanceof Error ? error.message : String(error), manifest, projectDir: root };
  }
  onEvent?.({ type: 'started', turn: manifest.turn, snapshotId: manifest.snapshotId, lane, labeled: lane === 'stub', line: 'reading the folder', step: 'reading the folder', elapsedMs: 0, filesChanged: 0 });
  const started = Date.now();
  let result;
  if (lane === 'stub') {
    result = await runStubBuild({ projectDir: root, ctx: fullCtx, manifest, onEvent, signal, delayMs: delayMs ?? 320 });
  } else {
    result = await runRealLane({ projectDir: root, laneId: lane, customCommand, manifest, onEvent, signal, delayMs: delayMs ?? 0 });
  }
  const diff = diffSnapshot(root, manifest);
  const status = result.ok ? 'done' : result.stopped ? 'stopped' : 'failed';
  const turns = readHistory(root).map((turn) => turn.turn === entry.turn ? { ...turn, status, filesChanged: diff.filesChanged, added: diff.added, changed: diff.changed, removed: diff.removed, diffLines: diff.diffLines, exitCode: result.exitCode, finishedAt: new Date().toISOString(), note: result.message || '' } : turn);
  writeHistory(root, turns);
  const final = { ...result, manifest, diff, historyEntry: turns.find((turn) => turn.turn === entry.turn), projectDir: root, elapsedMs: Date.now() - started };
  onEvent?.({ type: 'finished', ...final, filesChanged: diff.filesChanged, elapsedMs: Date.now() - started });
  return final;
}

const EXPORT_TARGETS = {
  codex: { tool: 'Codex', file: 'AGENTS.md', command: 'codex', purpose: 'Codex reads AGENTS.md automatically.' },
  claude: { tool: 'Claude Code', file: 'CLAUDE.md', command: 'claude', purpose: 'Claude Code reads CLAUDE.md automatically.' },
  opencode: { tool: 'OpenCode', file: 'OPENCODE.md', command: 'opencode', purpose: 'OpenCode reads OPENCODE.md. The slash shim lives in .opencode/commands/vortex.md.' },
};

function exportBody(ctx, file) {
  const answers = ctx.answers || {};
  const next = Array.isArray(ctx.nextSteps) && ctx.nextSteps.length ? ctx.nextSteps.slice(0, 3) : ['Open the first screen in a browser.', 'Replace the sample data with real local data.', 'Add the main action and test it end to end.'];
  const plan = ctx.plan || 'Build the first working screen and the core action from the idea.';
  const compiled = ctx.compiled?.prompt ? ctx.compiled : null;
  return [
    `# ${file} — exported by Vortex`,
    '',
    'This file was written by Vortex so the work is never trapped in Vortex.',
    '',
    'Read `.vortex/VORTEX-PROMPT.md` in full and follow it. The compiled architecture is in `.vortex/ARCHITECTURE.md`, design in `.vortex/DESIGN.md`, provenance in `.vortex/INFERENCE.json`.',
    ...(compiled ? [`Architecture hash: ${compiled.architectureHash}. Prompt hash: ${compiled.promptHash}.`] : []),
    '',
    '## Design values (from .vortex/DESIGN.md)',
    String(ctx.designMd || '').trim() || '(No design values supplied.)',
    '',
    '## Plan',
    plan,
    '',
    '## Next three steps',
    ...next.map((step, index) => `${index + 1}. ${step}`),
    '',
  ].join('\n');
}

/** Export the plan and design into the CLI the person already uses. Writes inside the chosen folder only. */
export function exportForTool({ projectDir, tool, ctx = {} }) {
  const root = resolve(projectDir);
  const target = EXPORT_TARGETS[tool] || EXPORT_TARGETS.codex;
  if (!existsSync(root) || !statSync(root).isDirectory()) return { ok: false, error: 'The chosen project folder does not exist.' };
  const content = exportBody(ctx, target.file);
  const file = inside(root, target.file);
  writeFileSync(file, content, 'utf8');
  appendHistory(root, {
    turn: 'export', snapshotId: `export-${tool}`, lane: tool, labeled: false, status: 'exported',
    startedAt: new Date().toISOString(), filesChanged: 1, note: `Wrote ${target.file} for ${target.tool}`,
  });
  return { ok: true, tool: target.tool, file: target.file, path: file, command: target.command, purpose: target.purpose, content };
}

export function exportTargets() {
  return EXPORT_TARGETS;
}

export function finishedSummary({ projectDir, lane = 'stub' }) {
  const root = resolve(projectDir);
  const files = walk(root);
  const history = readHistory(root);
  const target = EXPORT_TARGETS.codex;
  return {
    ok: true, projectDir: root, files, history, lane,
    nextCommand: target.command,
    nextCommandLabel: `cd "${root}" && ${target.command}`,
  };
}

export { walk, inside, isInside };
