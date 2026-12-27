// V13 slash adapters, install, doctor and host push. No network, no keys.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { LIBRARY } from '../v2/library.ts';
import { TOOLS, TOOL_LABELS, type ToolId } from './core.ts';

export const PUSH_MESSAGE =
  'Build from .vortex/VORTEX-PROMPT.md. Read it in full, plus .vortex/REFERENCES.md and .vortex/VORTEX-SPEC.md. Do not compress or summarize the prompt. Obey anti-slop, acceptance commands, screenshot or terminal checkpoint, report percentage blocked decision, then stop and wait.';

/** Exact pushed message plus per-host reference image delivery (section 17). */
export function pushMessageFor(tool: ToolId, hasPack = true): string {
  if (!hasPack || tool === 'chat') return PUSH_MESSAGE;
  if (tool === 'claude') return `${PUSH_MESSAGE}\nReference pack: @.vortex/references/base.png @.vortex/references/accent.png @.vortex/references/font-specimen.png @.vortex/references/palette.png @.vortex/references/material.png. View every image in .vortex/references before coding and state what you see, or report vision unavailable and do not guess.`;
  if (tool === 'codex') return `${PUSH_MESSAGE}\nReference pack: view .vortex/references/base.png, accent.png, font-specimen.png, palette.png and material.png with @.vortex/references/base.png or the view_image tool before coding. State what you see, or report vision unavailable and do not guess.`;
  if (tool === 'freebuff') return `${PUSH_MESSAGE}\nReference pack: read every image in .vortex/references before coding. State what you see, or report vision unavailable and do not guess.`;
  return `${PUSH_MESSAGE}\nReference pack: @.vortex/references/base.png @.vortex/references/accent.png @.vortex/references/font-specimen.png @.vortex/references/palette.png @.vortex/references/material.png. View every image in .vortex/references before coding and state what you see, or report vision unavailable and do not guess.`;
}

export interface AdapterFile {
  tool: ToolId;
  scope: 'global' | 'project';
  path: string;
  content: string;
}

function shimLines(tool: ToolId, home: string): string[] {
  void home;
  const head = (name: string, description: string) => ['---', `name: ${name}`, `description: ${description}`, '---', '', '# Vortex', ''];
  const step = (arg: string) => [`1. In the project folder, run this shell command with the user arguments (keep the quotes):`, '   `' + arg + '`'];
  const common = [
    '2. If `vortex` is not found, tell the user to run `vortex doctor` and stop.',
    '3. The launcher opens the standalone Vortex app window. Do not write a spec yourself and do not improvise the interview. When it exits, check `.vortex/DONE`. If `.vortex/CANCELLED` exists, report cancelled and do nothing.',
    '4. If `.vortex/DONE` exists, read `.vortex/VORTEX-PROMPT.md` in full, plus `.vortex/REFERENCES.md` and `.vortex/VORTEX-SPEC.md`. Do not compress, summarize or rewrite the prompt.',
    '5. Build from the prompt. Obey the anti-slop block, run the acceptance commands, take the screenshot or terminal checkpoint, report percentage, blocked and decision needed. Then stop and wait.',
    '6. If the launcher could not wait for the app, tell the user to finish the Vortex window, then check `.vortex/DONE` and read the prompt.',
  ];
  if (tool === 'claude') {
    return [...head('vortex', 'Run Vortex to turn a rough idea into a full PRD and developer prompt, then build from that prompt and stop at the checkpoint.'), ...step('vortex launch --tool claude --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md'), ...common];
  }
  if (tool === 'codex') {
    return [...head('vortex', 'Launch the Vortex app window for a rough idea, then read the finished prompt and build at the checkpoint.'), '', 'Invoke this skill as `$vortex` or pick Vortex from the skills picker. Codex has no custom /vortex slash command.', ...step('vortex launch --tool codex --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md'), ...common];
  }
  if (tool === 'freebuff') {
    return [...head('vortex', 'Launch the Vortex app window for a rough idea, then read the finished prompt and build at the checkpoint.'), '', 'Freebuff runs installed skills as `/vortex` or from the `/skills` picker. Desktop also reads project `.agents/skills`.', ...step('vortex launch --tool freebuff --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md'), ...common];
  }
  return ['---', 'description: Launch the Vortex app window for a rough idea, then read the finished prompt and build at the checkpoint.', '---', '', '# Vortex', '', 'Vortex is a standalone desktop app window. Do not write a spec yourself and do not improvise the interview. The app asks the plain questions, shows recommendations, writes the prompt and runs the linter.', ...step('vortex launch --tool opencode --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md'), ...common];
}

function shimBody(tool: ToolId): string {
  return `${shimLines(tool, '').join('\n')}\n`;
}
/** Adapter files are small launcher shims only. They never hold the Vortex flow or compress the prompt. */
export function adapterFiles(tool: ToolId, projectRoot: string, project: boolean, home: string = homedir()): AdapterFile[] {
  const files: AdapterFile[] = [];
  const content = shimBody(tool);
  if (tool === 'opencode') {
    files.push({ tool, scope: 'global', path: join(home, '.config', 'opencode', 'commands', 'vortex.md'), content });
    if (project) files.push({ tool, scope: 'project', path: join(projectRoot, '.opencode', 'commands', 'vortex.md'), content });
  } else if (tool === 'claude') {
    files.push({ tool, scope: 'global', path: join(home, '.claude', 'skills', 'vortex', 'SKILL.md'), content });
    if (project) files.push({ tool, scope: 'project', path: join(projectRoot, '.claude', 'skills', 'vortex', 'SKILL.md'), content });
  } else if (tool === 'codex') {
    files.push({ tool, scope: 'global', path: join(home, '.agents', 'skills', 'vortex', 'SKILL.md'), content });
    if (project) files.push({ tool, scope: 'project', path: join(projectRoot, '.agents', 'skills', 'vortex', 'SKILL.md'), content });
  } else if (tool === 'freebuff') {
    files.push({ tool, scope: 'global', path: join(home, '.agents', 'skills', 'vortex', 'SKILL.md'), content });
    if (project) files.push({ tool, scope: 'project', path: join(projectRoot, '.agents', 'skills', 'vortex', 'SKILL.md'), content });
  }
  return files;
}

export function allAdapterFiles(projectRoot: string, project: boolean, home: string = homedir()): AdapterFile[] {
  // Codex and Freebuff share ~/.agents/skills/vortex/SKILL.md with a generic body, so install once.
  const list: AdapterFile[] = [];
  const seen = new Set<string>();
  (['opencode', 'claude', 'codex', 'freebuff'] as ToolId[]).forEach((tool) => {
    adapterFiles(tool, projectRoot, project, home).forEach((file) => {
      const key = resolve(file.path);
      if (seen.has(key)) return;
      seen.add(key);
      // Shared skill path: use the neutral body that works for Codex and Freebuff.
      if (key.endsWith(join('.agents', 'skills', 'vortex', 'SKILL.md')) && (tool === 'codex' || tool === 'freebuff')) {
        const content = shimBody('codex');
        const fixed = tool === 'freebuff' ? content.replace('--tool codex', '--tool freebuff') : content;
        list.push({ ...file, content: fixed });
      } else {
        list.push(file);
      }
    });
  });
  return list;
}

export interface InstallResult {
  written: string[];
  unchanged: string[];
  skipped: Array<{ path: string; reason: string }>;
  backups: string[];
}

export interface InstallOptions {
  tools: ToolId[];
  projectRoot: string;
  project?: boolean;
  home?: string;
  yes?: boolean;
  confirm?: (path: string, diff: string) => boolean;
  stamp?: string;
}

function diffSummary(existing: string, next: string): string {
  const a = existing.split('\n');
  const b = next.split('\n');
  const removed = a.filter((line) => !b.includes(line)).length;
  const added = b.filter((line) => !a.includes(line)).length;
  return `${removed} line(s) removed, ${added} line(s) added`;
}

export function installAdapters(options: InstallOptions): InstallResult {
  const home = options.home ?? homedir();
  const result: InstallResult = { written: [], unchanged: [], skipped: [], backups: [] };
  const stamp = options.stamp ?? new Date().toISOString().replace(/[:.]/g, '-');
  const files = options.tools.flatMap((tool) => adapterFiles(tool, options.projectRoot, Boolean(options.project), home));
  const seen = new Set<string>();
  files.forEach((file) => {
    const target = resolve(file.path);
    if (seen.has(target)) return;
    seen.add(target);
    if (existsSync(target)) {
      const existing = readFileSync(target, 'utf8');
      if (existing === file.content) {
        result.unchanged.push(target);
        return;
      }
      const diff = diffSummary(existing, file.content);
      const ok = options.yes || (options.confirm ? options.confirm(target, diff) : false);
      if (!ok) {
        result.skipped.push({ path: target, reason: `existing file differs (${diff}); not overwritten` });
        return;
      }
      const backup = `${target}.bak-${stamp}`;
      renameSync(target, backup);
      result.backups.push(backup);
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.content, 'utf8');
    result.written.push(target);
  });
  return result;
}

export type DoctorStatus = 'PASS' | 'MISSING' | 'BLOCKED';

export interface DoctorCheck {
  name: string;
  pass: boolean;
  status: DoctorStatus;
  detail: string;
  fix: string;
}

/** Probes one CLI lane for presence and version. Never throws. */
function probeLane(command: string): { installed: boolean; version: string } {
  const res = spawnSync(command, ['--version'], { encoding: 'utf8', shell: process.platform === 'win32', timeout: 8000 });
  if (res.error || res.status !== 0) return { installed: false, version: '' };
  const lines = `${res.stdout || ''}\n${res.stderr || ''}`.split('\n').map((line) => line.trim()).filter(Boolean);
  return { installed: true, version: (lines[0] || 'version not printed').slice(0, 80) };
}

function parseNode(version: string): [number, number, number] {
  const parts = version.replace(/^v/, '').split('.').map((part) => parseInt(part, 10));
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

export function nodeOk(version: string): boolean {
  const [major, minor] = parseNode(version);
  return major > 22 || (major === 22 && minor >= 18);
}

export function nodeFix(version: string): string {
  return `Node ${version} is too old. Install Node 22.18 or newer from https://nodejs.org (LTS), or with nvm: nvm install 22 && nvm use 22. Then run: git clone https://github.com/jgundara07-afk/vortex-app.git && cd vortex-app && npm install && npm link. On Windows with winget: winget install OpenJS.NodeJS.LTS, open a new terminal, then clone again.`;
}

export function mechanismFor(tool: ToolId): { kind: 'same-turn' | 'session-push' | 'fallback'; label: string; test: string; note: string } {
  if (tool === 'opencode') {
    return {
      kind: 'same-turn',
      label: 'same-turn return via .vortex/DONE, then session push with opencode run --session ID if the host cannot wait, then clipboard fallback',
      test: 'cd /tmp && mkdir -p vortex-test && cd vortex-test && vortex launch --tool opencode --idea "test" --headless --auto-build && cat .vortex/DONE && cat .vortex/SENT.md',
      note: 'Same-turn needs OpenCode to keep the slash command shell process open until Vortex closes. Not verified against a live OpenCode install in this build.',
    };
  }
  if (tool === 'claude') {
    return {
      kind: 'same-turn',
      label: 'same-turn return via .vortex/DONE, then session push with claude -p --resume SESSION_ID if the host cannot wait, then clipboard fallback',
      test: 'cd /tmp && mkdir -p vortex-test && cd vortex-test && vortex launch --tool claude --idea "test" --headless --auto-build && cat .vortex/DONE && cat .vortex/SENT.md',
      note: 'Same-turn needs Claude Code to keep the skill shell process open until Vortex closes. Not verified against a live Claude Code install in this build.',
    };
  }
  if (tool === 'codex') {
    return {
      kind: 'same-turn',
      label: 'same-turn return via .vortex/DONE, then session push with codex exec resume SESSION_ID if the host cannot wait, then clipboard fallback',
      test: 'cd /tmp && mkdir -p vortex-test && cd vortex-test && vortex launch --tool codex --idea "test" --headless --auto-build && cat .vortex/DONE && cat .vortex/SENT.md',
      note: 'Codex uses $vortex or the skills picker, not a slash command. Same-turn not verified against a live Codex install in this build.',
    };
  }
  if (tool === 'freebuff') {
    return {
      kind: 'same-turn',
      label: 'same-turn return via .vortex/DONE when Freebuff waits for the skill shell command, then clipboard fallback',
      test: 'cd /tmp && mkdir -p vortex-test && cd vortex-test && vortex launch --tool freebuff --idea "test" --headless --auto-build && cat .vortex/DONE && cat .vortex/SENT.md',
      note: 'Freebuff runs installed skills as /vortex or via /skills. Same-turn not verified in a live Freebuff desktop session in this build.',
    };
  }
  return { kind: 'fallback', label: 'clipboard fallback only (no host CLI)', test: 'vortex run "test" --tool chat --stdout', note: 'No host session to push to.' };
}

export function doctorChecks(options: { cwd: string; home?: string; version?: string }): DoctorCheck[] {
  const home = options.home ?? homedir();
  const version = options.version ?? process.version;
  const checks: DoctorCheck[] = [];
  checks.push({
    name: 'Node 22.18 or newer',
    pass: nodeOk(version),
    status: nodeOk(version) ? 'PASS' : 'BLOCKED',
    detail: nodeOk(version) ? `Node ${version}` : `Node ${version} is older than 22.18`,
    fix: nodeOk(version) ? 'No fix needed.' : nodeFix(version),
  });
  const pathCheck = spawnSync('vortex', ['--version'], { encoding: 'utf8', shell: process.platform === 'win32', timeout: 15000 });
  const onPath = !pathCheck.error && pathCheck.status === 0 && (pathCheck.stdout ?? '').trim().length > 0;
  checks.push({
    name: 'vortex on PATH',
    pass: onPath,
    status: onPath ? 'PASS' : 'MISSING',
    detail: onPath ? `vortex ${(pathCheck.stdout ?? '').trim()} found on PATH` : 'vortex command not found on PATH',
    fix: onPath ? 'No fix needed.' : 'From the vortex-app folder run: npm link. If npm link fails on Windows, run it in PowerShell as Administrator, or add the folder that holds vortex.cmd to PATH and open a new terminal.',
  });
  const libraryOk = LIBRARY.length === 71;
  checks.push({
    name: 'Library data present',
    pass: libraryOk,
    status: libraryOk ? 'PASS' : 'BLOCKED',
    detail: libraryOk ? `${LIBRARY.length} cards loaded with local screenshots in public/library/` : `Expected 71 library cards, found ${LIBRARY.length}`,
    fix: libraryOk ? 'No fix needed.' : 'Run npm install in the vortex-app folder. If data is still missing, clone again: git clone https://github.com/jgundara07-afk/vortex-app.git.',
  });
  const tastePath = join(options.cwd, '.vortex', 'taste.md');
  checks.push({
    name: 'Taste file path',
    pass: true,
    status: 'PASS',
    detail: `${tastePath}${existsSync(tastePath) ? ' (present)' : ' (not created yet; seed taste is used)'}`,
    fix: 'No fix needed. Taste lines are written after you accept a taste line in Vortex.',
  });
  const modelKey = Boolean(process.env.OPENROUTER_API_KEY || process.env.VORTEX_MODEL_KEY || process.env.FREELM_API_KEY);
  checks.push({
    name: 'Model lane or local mode',
    pass: true,
    status: 'PASS',
    detail: modelKey ? 'Model lane key is set in the environment; local rules still work if the call fails.' : 'Local mode: local rules and library, no key needed.',
    fix: 'No fix needed. Optional: set OPENROUTER_API_KEY in the server or shell to enable the model lane.',
  });
  const adapterSpecs: Array<{ tool: ToolId; paths: string[] }> = [
    { tool: 'opencode', paths: [join(home, '.config', 'opencode', 'commands', 'vortex.md'), join(options.cwd, '.opencode', 'commands', 'vortex.md')] },
    { tool: 'claude', paths: [join(home, '.claude', 'skills', 'vortex', 'SKILL.md'), join(options.cwd, '.claude', 'skills', 'vortex', 'SKILL.md')] },
    { tool: 'codex', paths: [join(home, '.agents', 'skills', 'vortex', 'SKILL.md'), join(options.cwd, '.agents', 'skills', 'vortex', 'SKILL.md')] },
    { tool: 'freebuff', paths: [join(home, '.agents', 'skills', 'vortex', 'SKILL.md'), join(options.cwd, '.agents', 'skills', 'vortex', 'SKILL.md')] },
  ];
  adapterSpecs.forEach((spec) => {
    const present = spec.paths.filter((path) => existsSync(path));
    const mech = mechanismFor(spec.tool);
    const invocation = spec.tool === 'codex' ? '$vortex or the skills picker' : spec.tool === 'freebuff' ? '/vortex skill or /skills picker' : '/vortex';
    checks.push({
      name: `${TOOL_LABELS[spec.tool]} adapter (${invocation})`,
      pass: present.length > 0,
      status: present.length > 0 ? 'PASS' : 'MISSING',
      detail: present.length > 0 ? `present: ${present.join(', ')}` : `not installed. Auto-push: ${mech.label}`,
      fix: present.length > 0 ? `Auto-push: ${mech.label}. Test: ${mech.test}` : `Run: vortex install --${spec.tool} (add --project for the project copy). Auto-push: ${mech.label}. Test: ${mech.test}`,
    });
  });
  // Slice 5: build folder, CLI lanes with versions, design file, snapshot folder and last turn.
  const cwdOk = existsSync(options.cwd) && statSync(options.cwd).isDirectory();
  checks.push({
    name: 'Build folder',
    pass: cwdOk,
    status: cwdOk ? 'PASS' : 'BLOCKED',
    detail: cwdOk ? `Will build in ${options.cwd}` : `Folder does not exist: ${options.cwd}`,
    fix: cwdOk ? 'No fix needed.' : 'Open a terminal in the folder you want to build in, then run vortex doctor again.',
  });
  const laneSpecs: Array<{ command: string; label: string; install: string }> = [
    { command: 'opencode', label: 'OpenCode', install: 'npm install -g opencode-ai' },
    { command: 'claude', label: 'Claude Code', install: 'npm install -g @anthropic-ai/claude-code' },
    { command: 'codex', label: 'Codex', install: 'npm install -g @openai/codex' },
    { command: 'freebuff', label: 'Freebuff', install: 'Install Freebuff from freebuff.com, then run freebuff login' },
  ];
  laneSpecs.forEach((lane) => {
    const probe = probeLane(lane.command);
    checks.push({
      name: `CLI lane: ${lane.label} (${lane.command})`,
      pass: probe.installed,
      status: probe.installed ? 'PASS' : 'MISSING',
      detail: probe.installed ? `${lane.label} is on PATH: ${probe.version}` : `${lane.label} is not on PATH. The lane refuses cleanly; the labeled stub lane still works.`,
      fix: probe.installed ? 'No fix needed.' : `Install: ${lane.install}`,
    });
  });
  const designPath = join(options.cwd, '.vortex', 'DESIGN.md');
  const designOk = existsSync(designPath);
  checks.push({
    name: 'Design file (.vortex/DESIGN.md)',
    pass: designOk,
    status: designOk ? 'PASS' : 'MISSING',
    detail: designOk ? `present at ${designPath}` : `not written yet at ${designPath}`,
    fix: designOk ? 'No fix needed.' : 'Open Vortex, finish the plan screen, and it writes .vortex/DESIGN.md.',
  });
  const snapDir = join(options.cwd, '.vortex', 'snapshots');
  let snaps: string[] = [];
  try {
    if (existsSync(snapDir)) snaps = readdirSync(snapDir).filter((name) => statSync(join(snapDir, name)).isDirectory()).sort();
  } catch { snaps = []; }
  checks.push({
    name: 'Snapshot folder (.vortex/snapshots)',
    pass: snaps.length > 0,
    status: snaps.length > 0 ? 'PASS' : 'MISSING',
    detail: snaps.length > 0 ? `${snaps.length} snapshot(s): ${snaps.join(', ')}` : `no snapshot yet at ${snapDir}`,
    fix: snaps.length > 0 ? 'No fix needed.' : 'Run one build turn in Vortex; the snapshot is kept before the lane runs.',
  });
  const historyPath = join(options.cwd, '.vortex', 'history.json');
  let historyBad = false;
  let turns: Array<Record<string, unknown>> = [];
  if (existsSync(historyPath)) {
    try {
      const parsed = JSON.parse(readFileSync(historyPath, 'utf8')) as { turns?: Array<Record<string, unknown>> };
      turns = Array.isArray(parsed.turns) ? parsed.turns.filter((entry) => /^turn-\d+$/.test(String(entry.turn || ''))) : [];
    } catch { historyBad = true; }
  }
  const lastTurn = turns[turns.length - 1];
  checks.push({
    name: 'Last turn',
    pass: Boolean(lastTurn) && !historyBad,
    status: historyBad ? 'BLOCKED' : lastTurn ? 'PASS' : 'MISSING',
    detail: historyBad
      ? `.vortex/history.json cannot be read as JSON`
      : lastTurn
        ? `${String(lastTurn.turn)} · ${String(lastTurn.lane)}${lastTurn.labeled ? ' (labeled stub)' : ''} · ${String(lastTurn.status)} · ${Number(lastTurn.filesChanged ?? 0)} files changed${lastTurn.editTurn ? ' · edit turn' : ''} · snapshot ${String(lastTurn.snapshotId)}`
        : `no build turn recorded in ${historyPath}`,
    fix: historyBad
      ? 'Fix or remove .vortex/history.json, then run vortex doctor again.'
      : lastTurn
        ? 'No fix needed.'
        : 'Run one build turn in Vortex, then run vortex doctor again.',
  });
  return checks;
}

export interface PushTarget {
  tool: ToolId;
  cwd: string;
  outDir: string;
  sessionId?: string | null;
  waitSameTurn: boolean;
  mechanism?: 'auto' | 'session' | 'clipboard';
}

export interface PushResult {
  mechanism: 'same-turn' | 'session-push' | 'fallback';
  command: string;
  sent: boolean;
  logPath: string;
  note: string;
}

export function hostResumeCommand(tool: ToolId, sessionId: string | null | undefined, message: string): { command: string; arity: 'session' | 'last' | 'none' } {
  const quoted = `"${message.replace(/"/g, '\\"')}"`;
  if (tool === 'opencode') {
    return sessionId
      ? { command: `opencode run --session ${sessionId} ${quoted}`, arity: 'session' }
      : { command: `opencode run --continue ${quoted}`, arity: 'last' };
  }
  if (tool === 'claude') {
    return sessionId ? { command: `claude -p --resume ${sessionId} ${quoted}`, arity: 'session' } : { command: `claude -p --continue ${quoted}`, arity: 'last' };
  }
  if (tool === 'codex') {
    return sessionId ? { command: `codex exec resume ${sessionId} ${quoted}`, arity: 'session' } : { command: `codex exec resume --last ${quoted}`, arity: 'last' };
  }
  return { command: '', arity: 'none' };
}

/** Logs every send in .vortex/SENT.md. Never sends to a different project: cwd is recorded and checked by the caller. */
export function logSent(outDir: string, entry: { tool: ToolId; cwd: string; mechanism: string; sessionId?: string | null; text: string }): string {
  mkdirSync(outDir, { recursive: true });
  const path = join(outDir, 'SENT.md');
  const header = existsSync(path) ? '' : '# Sent commands\n\nEvery build or loop command pushed back to a host CLI. Newest last.\n\n';
  const stamp = new Date().toISOString();
  const block = `## ${stamp}\n- tool: ${entry.tool}\n- folder: ${entry.cwd}\n- mechanism: ${entry.mechanism}\n- session: ${entry.sessionId ?? 'same-turn launcher'}\n- text: ${entry.text}\n\n`;
  writeFileSync(path, header + block, { flag: header ? 'a' : 'w', encoding: 'utf8' });
  return path;
}

export function markDone(outDir: string, tool: ToolId, promptPath: string, lint: { pass: boolean; passed: number; total: number }): string {
  mkdirSync(outDir, { recursive: true });
  const path = join(outDir, 'DONE');
  writeFileSync(path, JSON.stringify({ timestamp: new Date().toISOString(), tool, promptPath, linter: lint }, null, 2) + '\n', 'utf8');
  return path;
}

export function markCancelled(outDir: string, tool: ToolId): string {
  mkdirSync(outDir, { recursive: true });
  const path = join(outDir, 'CANCELLED');
  writeFileSync(path, JSON.stringify({ timestamp: new Date().toISOString(), tool }, null, 2) + '\n', 'utf8');
  return path;
}

/** Records the push. Same-turn waits on the launcher and the host reads DONE. Session push runs the host resume command only in the same folder. */
export function pushToHost(target: PushTarget, message: string = PUSH_MESSAGE): PushResult {
  const tool = target.tool;
  const requested = target.mechanism ?? 'auto';
  if (requested === 'clipboard' || tool === 'chat') {
    return { mechanism: 'fallback', command: '', sent: false, logPath: '', note: 'Clipboard fallback: copy .vortex/VORTEX-PROMPT.md by hand.' };
  }
  if (requested !== 'session' && target.waitSameTurn) {
    const logPath = logSent(target.outDir, { tool, cwd: target.cwd, mechanism: 'same-turn', sessionId: target.sessionId, text: message });
    return { mechanism: 'same-turn', command: 'launcher waits for .vortex/DONE', sent: true, logPath, note: 'Same-turn return: launcher waits for the host agent to read .vortex/VORTEX-PROMPT.md.' };
  }
  const resume = hostResumeCommand(tool, target.sessionId, message);
  if (resume.arity === 'session') {
    const logPath = logSent(target.outDir, { tool, cwd: target.cwd, mechanism: 'session-push', sessionId: target.sessionId, text: message });
    return { mechanism: 'session-push', command: resume.command, sent: true, logPath, note: `Session push to ${TOOL_LABELS[tool]} in ${target.cwd}.` };
  }
  if (resume.arity === 'last') {
    // Only use --continue / --last with explicit user confirm in the UI. Never auto-send to an unknown last session.
    return { mechanism: 'fallback', command: resume.command, sent: false, logPath: '', note: `No session ID. Manual command after confirming the right session in this folder: ${resume.command}` };
  }
  return { mechanism: 'fallback', command: '', sent: false, logPath: '', note: 'Clipboard fallback: copy .vortex/VORTEX-PROMPT.md by hand.' };
}

export function allTools(): ToolId[] {
  return [...TOOLS];
}

export const ADAPTER_TOOLS: ToolId[] = ['opencode', 'claude', 'codex', 'freebuff'];
