// Vortex desktop fallback shell (Electron). This is used only when the Tauri binary is not built.
// It loads the built React UI from dist/index.html in a real app window. No localhost server.
const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const SHELL = 'electron-fallback';

function argValue(name, fallback = '') {
  const prefix = `--${name}=`;
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

const idea = argValue('idea', '');
const cwd = path.resolve(argValue('cwd', process.cwd()));
const out = path.resolve(cwd, argValue('out', '.vortex'));
const tool = argValue('tool', 'chat');
const shotScreen = argValue('screen', '');
const screenshotPath = argValue('screenshot', '');
const shotWidth = Math.max(360, parseInt(argValue('width', '1440'), 10) || 1440);
const shotHeight = Math.max(560, parseInt(argValue('height', '900'), 10) || 900);
const screenshotMode = screenshotPath.length > 0;
const launchStart = Date.now();
let cancelWritten = false;

function doneIsFresh() {
  try {
    const file = path.join(out, 'DONE');
    return fs.existsSync(file) && fs.statSync(file).mtimeMs >= launchStart - 1000;
  } catch {
    return false;
  }
}

function markCancelled() {
  if (cancelWritten || screenshotMode || doneIsFresh()) return;
  cancelWritten = true;
  try {
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(
      path.join(out, 'CANCELLED'),
      `${JSON.stringify({ timestamp: new Date().toISOString(), tool, shell: SHELL, reason: 'cancel' }, null, 2)}\n`,
      'utf8',
    );
  } catch {
    // If the folder cannot be written, still close the window and send nothing.
  }
}

if (screenshotMode) app.commandLine.appendSwitch('force-device-scale-factor', '1');
if (process.env.VORTEX_DESKTOP_HEADLESS === '1') {
  app.commandLine.appendSwitch('ozone-platform', 'headless');
  app.commandLine.appendSwitch('disable-gpu');
}
if (process.env.VORTEX_DESKTOP_NO_SANDBOX === '1') app.commandLine.appendSwitch('no-sandbox');
// Manual proof hook only: lets scripts/slice1-window-proof.mjs inspect and click the real window.
if (process.env.VORTEX_DESKTOP_DEBUG_PORT) {
  app.commandLine.appendSwitch('remote-debugging-port', process.env.VORTEX_DESKTOP_DEBUG_PORT);
}

function contextArgument() {
  const context = {
    idea,
    cwd,
    tool,
    out,
    shell: SHELL,
    canCancel: true,
  };
  return `--vortex-context=${encodeURIComponent(JSON.stringify(context))}`;
}

// ---------- Slice 6: Settings doctor rows and the app screenshot for point annotate ----------
ipcMain.handle('vortex:doctor', () => {
  try {
    const cli = path.join(ROOT, 'bin', 'vortex.mjs');
    const res = spawnSync(process.execPath, [cli, 'doctor', '--json'], { cwd, encoding: 'utf8', timeout: 30000 });
    const rows = JSON.parse((res.stdout || '').trim() || '[]');
    if (!Array.isArray(rows)) return { ok: false, error: 'The doctor returned no rows.' };
    return { ok: true, rows };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
});

ipcMain.handle('vortex:app-shot', async (_event, projectDir) => {
  const dir = path.resolve(String(projectDir || cwd));
  const indexPath = path.join(dir, 'index.html');
  if (!fs.existsSync(indexPath)) return { ok: false, error: 'No index.html in this folder yet.' };
  let win = null;
  try {
    win = new BrowserWindow({
      show: false, width: 1440, height: 900, useContentSize: true,
      webPreferences: { offscreen: true, contextIsolation: true, sandbox: false, backgroundThrottling: false },
    });
    await win.loadFile(indexPath);
    await new Promise((resolve) => setTimeout(resolve, 500));
    // Real element boxes and real names from the built page. No names are made up.
    const collect = `(() => {
      const pick = (el, role) => {
        const r = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none') return null;
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
        const label = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('alt') || el.textContent || '';
        const name = label.replace(/\\s+/g, ' ').trim().slice(0, 60);
        if (!name) return null;
        return { role, name, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      const out = [];
      document.querySelectorAll('h1,h2,h3,button,a[href],input:not([type=hidden]),textarea,img,[role=button],[role=tab],[role=search]').forEach((el) => {
        if (out.length >= 80) return;
        const tag = el.tagName.toLowerCase();
        const explicit = el.getAttribute('role');
        const role = explicit || (tag === 'button' ? 'button' : tag === 'a' ? 'link' : tag === 'img' ? 'img' : (tag === 'input' || tag === 'textarea') ? 'textbox' : 'heading');
        const item = pick(el, role);
        if (item) out.push(item);
      });
      return out;
    })()`;
    const elements = await win.webContents.executeJavaScript(collect);
    const image = await win.webContents.capturePage();
    return {
      ok: true,
      image: `data:image/png;base64,${image.toPNG().toString('base64')}`,
      width: 1440,
      height: 900,
      elements: Array.isArray(elements) ? elements : [],
      mapped: Array.isArray(elements) && elements.length > 0,
      source: 'Screenshot of ' + indexPath,
    };
  } catch (error) {
    return { ok: false, image: '', width: 0, height: 0, elements: [], mapped: false, source: '', error: error instanceof Error ? error.message : String(error) };
  } finally {
    try { if (win) win.destroy(); } catch { /* window already closed */ }
  }
});

ipcMain.handle('vortex:save-design', async (_event, markdown) => {
  if (typeof markdown !== 'string' || markdown.length > 200000) return { ok: false, error: 'bad markdown' };
  try {
    fs.mkdirSync(out, { recursive: true });
    const file = path.join(out, 'DESIGN.md');
    fs.writeFileSync(file, markdown, 'utf8');
    return { ok: true, path: file };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
});

// ---- Gate 6 local compiled-project history. Plain JSON files in <cwd>/.vortex/history. No network. ----
const HISTORY_DIR = path.join(cwd, '.vortex', 'history');
const HISTORY_LIMIT = 50;
const HISTORY_FILE_LIMIT = 2000000;
const HISTORY_LANE_LABEL = 'Built from Vortex rules. No model lane ran.';

function historyStem(id) {
  const text = String(id || '');
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'project';
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return `${slug}-${hash.toString(16).padStart(8, '0')}`;
}
function safeHistoryFile(fileName) {
  return typeof fileName === 'string' && /^[a-z0-9][a-z0-9-]{0,79}\.json$/i.test(fileName) && !fileName.includes('..');
}
function record(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function validHistoryEntry(raw) {
  if (!record(raw) || raw.version !== 1) return false;
  if (typeof raw.id !== 'string' || !raw.id.trim() || raw.id.length > 200) return false;
  if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.length > 120) return false;
  if (typeof raw.idea !== 'string' || raw.idea.length > 2000) return false;
  if (typeof raw.folder !== 'string' || raw.folder.length > 500) return false;
  if (typeof raw.screen !== 'string' || raw.screen.length > 60) return false;
  if (typeof raw.updatedAt !== 'string' || !Number.isFinite(Date.parse(raw.updatedAt))) return false;
  if (!record(raw.answers) || !record(raw.picks) || !record(raw.compiled)) return false;
  const c = raw.compiled;
  if (typeof c.promptMd !== 'string' || c.promptMd.length > 500000 || typeof c.architectureMd !== 'string' || c.architectureMd.length > 500000) return false;
  if (typeof c.designMd !== 'string' || c.designMd.length > 300000 || typeof c.inferenceJson !== 'string' || c.inferenceJson.length > 600000) return false;
  if (typeof c.promptHash !== 'string' || typeof c.architectureHash !== 'string') return false;
  if (!Array.isArray(c.domainPackIds) || !c.domainPackIds.every((id) => typeof id === 'string')) return false;
  if (typeof c.stylePackId !== 'string' || !c.stylePackId.trim()) return false;
  if (typeof c.gatesPassed !== 'number' || !Number.isFinite(c.gatesPassed) || c.gatesPassed < 0 || typeof c.gatesTotal !== 'number' || !Number.isFinite(c.gatesTotal) || c.gatesTotal < 0) return false;
  if (c.laneLabel !== HISTORY_LANE_LABEL) return false;
  return true;
}
function readHistoryEntries() {
  if (!fs.existsSync(HISTORY_DIR)) return [];
  let names = [];
  try { names = fs.readdirSync(HISTORY_DIR).filter((name) => safeHistoryFile(name)).sort(); } catch { return []; }
  const byId = new Map();
  for (const fileName of names) {
    try {
      const text = fs.readFileSync(path.join(HISTORY_DIR, fileName), 'utf8');
      if (text.length > HISTORY_FILE_LIMIT) continue;
      const raw = JSON.parse(text);
      if (!validHistoryEntry(raw)) continue;
      const entry = { ...raw, source: 'disk', fileName };
      const current = byId.get(entry.id);
      if (!current || Date.parse(entry.updatedAt) > Date.parse(current.updatedAt)) byId.set(entry.id, entry);
    } catch { /* skip malformed file */ }
  }
  return [...byId.values()].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, HISTORY_LIMIT);
}

ipcMain.handle('vortex:history-list', async () => {
  try {
    return { ok: true, folder: '.vortex/history', projects: readHistoryEntries() };
  } catch (error) {
    return { ok: false, folder: '.vortex/history', projects: [], error: error instanceof Error ? error.message : String(error) };
  }
});

ipcMain.handle('vortex:history-save', async (_event, entry) => {
  let text = '';
  try { text = JSON.stringify(entry); } catch { return { ok: false, error: 'The project could not be written as JSON.' }; }
  if (text.length > HISTORY_FILE_LIMIT || !validHistoryEntry(entry)) return { ok: false, error: 'The project history entry is not valid.' };
  const fileName = `${historyStem(entry.id)}.json`;
  if (!safeHistoryFile(fileName)) return { ok: false, error: 'The project id cannot make a safe local file name.' };
  try {
    fs.mkdirSync(HISTORY_DIR, { recursive: true });
    const project = { ...entry, source: 'disk', fileName };
    fs.writeFileSync(path.join(HISTORY_DIR, fileName), `${JSON.stringify(project, null, 2)}\n`, 'utf8');
    const entries = readHistoryEntries();
    for (const old of entries.slice(HISTORY_LIMIT)) {
      if (safeHistoryFile(old.fileName)) fs.rmSync(path.join(HISTORY_DIR, old.fileName), { force: true });
    }
    return { ok: true, project: readHistoryEntries().find((item) => item.id === project.id) || project };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
});

ipcMain.handle('vortex:history-read', async (_event, id) => {
  if (typeof id !== 'string' || !id || id.length > 200) return { ok: false, error: 'The project id is not valid.' };
  try {
    const project = readHistoryEntries().find((item) => item.id === id);
    return project ? { ok: true, project } : { ok: false, error: 'That project is not in the local history folder.' };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
});

// ---- Slice 3 build loop bridge. All writes go through build-core.mjs and stay inside the chosen folder. ----
let activeBuild = null; // { controller, sender }
function buildCore() {
  return import('./build-core.mjs');
}
function senderWindow(event) {
  return BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getAllWindows()[0] || null;
}
function checkedProject(projectDir) {
  if (typeof projectDir !== 'string' || !projectDir.trim()) return '';
  const abs = path.resolve(projectDir);
  try {
    if (!fs.statSync(abs).isDirectory()) return '';
  } catch {
    return '';
  }
  return abs;
}

// Lane D: folder step. Native picker, create new folder, and honest checks (exists, writable, file count).
function countFilesIn(dir, budget = { left: 4000 }) {
  let total = 0;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return 0; }
  for (const entry of entries) {
    if (budget.left <= 0) break;
    if (entry.name === '.vortex' || entry.name === 'node_modules' || entry.name === '.git') continue;
    if (entry.isDirectory()) total += countFilesIn(path.join(dir, entry.name), budget);
    else { total += 1; budget.left -= 1; }
  }
  return total;
}

function folderStatus(dir) {
  if (typeof dir !== 'string' || !dir.trim()) {
    return { ok: false, path: '', exists: false, writable: false, dirty: false, fileCount: 0, slug: '', error: 'No folder chosen yet.' };
  }
  const abs = path.resolve(dir);
  let exists = false;
  let isDir = false;
  try { const st = fs.statSync(abs); exists = true; isDir = st.isDirectory(); } catch { /* missing */ }
  if (!exists) return { ok: false, path: abs, exists: false, writable: false, dirty: false, fileCount: 0, slug: path.basename(abs), error: 'This folder does not exist yet.' };
  if (!isDir) return { ok: false, path: abs, exists: true, writable: false, dirty: false, fileCount: 0, slug: path.basename(abs), error: 'This path is a file, not a folder.' };
  let writable = false;
  try { fs.accessSync(abs, fs.constants.W_OK); writable = true; } catch { writable = false; }
  const fileCount = countFilesIn(abs);
  return { ok: true, path: abs, exists: true, writable, dirty: fileCount > 0, fileCount, slug: path.basename(abs) };
}

ipcMain.handle('vortex:folder-check', async (_event, dir) => folderStatus(dir));

ipcMain.handle('vortex:folder-choose', async (event) => {
  const win = senderWindow(event);
  const result = win ? await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }) : await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
  if (result.canceled || !result.filePaths?.length) return { ...folderStatus(''), cancelled: true };
  return folderStatus(result.filePaths[0]);
});

ipcMain.handle('vortex:folder-create', async (_event, request) => {
  const name = String(request?.name || '').trim();
  if (!name || /[\\/:*?"<>|]/.test(name) || name === '.' || name === '..') {
    return { ok: false, path: '', exists: false, writable: false, dirty: false, fileCount: 0, slug: '', error: 'Type a folder name with letters or numbers only.' };
  }
  const parent = request?.parentDir ? path.resolve(String(request.parentDir)) : cwd;
  const target = path.join(parent, name);
  if (!target.startsWith(parent + path.sep)) return { ok: false, path: '', exists: false, writable: false, dirty: false, fileCount: 0, slug: '', error: 'The new folder must stay inside the chosen place.' };
  try { fs.mkdirSync(target, { recursive: true }); } catch (error) { return { ok: false, path: target, exists: false, writable: false, dirty: false, fileCount: 0, slug: name, error: error instanceof Error ? error.message : String(error) }; }
  return folderStatus(target);
});

// Lane D: sign in opens the provider's own login flow in a visible terminal. Vortex never collects credentials.
const PROVIDER_SIGNIN = { codex: 'codex login', claude: 'claude login', opencode: 'opencode auth login', freebuff: 'freebuff login' };

function openVisibleTerminal(command) {
  if (process.platform === 'win32') {
    spawn('cmd.exe', ['/c', 'start', '""', 'cmd.exe', '/k', command], { detached: true, stdio: 'ignore', shell: true }).unref();
    return true;
  }
  if (process.platform === 'darwin') {
    spawn('osascript', ['-e', `tell application "Terminal" to do script "${command}"`, '-e', 'tell application "Terminal" to activate'], { detached: true, stdio: 'ignore' }).unref();
    return true;
  }
  const candidates = [
    ['x-terminal-emulator', ['-e', 'sh', '-c', `${command}; exec sh`]],
    ['gnome-terminal', ['--', 'sh', '-c', `${command}; exec sh`]],
    ['konsole', ['-e', 'sh', '-c', `${command}; exec sh`]],
    ['xfce4-terminal', ['-e', `sh -c "${command}; exec sh"`]],
    ['xterm', ['-e', 'sh', '-c', `${command}; exec sh`]],
  ];
  for (const [bin, args] of candidates) {
    const found = spawnSync('which', [bin], { encoding: 'utf8' });
    if (found.status !== 0) continue;
    try {
      spawn(bin, args, { detached: true, stdio: 'ignore' }).unref();
      return true;
    } catch { /* try the next terminal */ }
  }
  return false;
}

ipcMain.handle('vortex:provider-signin', async (_event, id) => {
  const command = PROVIDER_SIGNIN[String(id || '')];
  if (!command) return { ok: false, message: 'Unknown provider. Vortex only opens the four listed provider sign-in flows.' };
  const opened = openVisibleTerminal(command);
  if (!opened) return { ok: false, command, message: `No visible terminal could be opened here. Run this yourself in a terminal: ${command}` };
  return { ok: true, command, message: `Opened a terminal and ran "${command}". Finish signing in there, then press Check again. Vortex never sees your credentials.` };
});

ipcMain.handle('vortex:build-lanes', async (_event, customCommand) => {
  const core = await buildCore();
  return { ok: true, lanes: core.detectLanes(typeof customCommand === 'string' ? customCommand : '') };
});

ipcMain.handle('vortex:build-start', async (event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, refused: true, message: 'Choose an existing project folder first. Vortex did not write anything.' };
  if (request?.folderConfirmed !== true) return { ok: false, refused: true, message: 'Show the folder and get one yes first. Vortex did not write anything.' };
  if (activeBuild) return { ok: false, refused: true, message: 'A build is already running. Stop it first.' };
  const controller = new AbortController();
  activeBuild = { controller, sender: event.sender };
  const win = senderWindow(event);
  const onEvent = (payload) => {
    if (!win || win.isDestroyed()) return;
    try { win.webContents.send('vortex:build-event', payload); } catch { /* window closed */ }
  };
  try {
    const result = await core.runBuild({
      projectDir, lane: String(request?.lane || 'opencode'), customCommand: String(request?.customCommand || ''),
      ctx: request?.ctx || {}, onEvent, signal: controller.signal, delayMs: request?.delayMs,
      edit: request?.edit && typeof request.edit === 'object' ? request.edit : null,
    });
    return result;
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error) };
  } finally {
    if (activeBuild && activeBuild.controller === controller) activeBuild = null;
  }
});

ipcMain.handle('vortex:build-stop', async () => {
  if (!activeBuild) return { ok: true, stopped: false };
  activeBuild.controller.abort();
  return { ok: true, stopped: true };
});

ipcMain.handle('vortex:snapshot-restore', async (_event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, restored: 0, removed: 0, verified: 0, mismatches: [], error: 'No project folder chosen.' };
  try {
    return core.restoreSnapshot(projectDir, String(request?.turn || ''));
  } catch (error) {
    return { ok: false, restored: 0, removed: 0, verified: 0, mismatches: [], error: error instanceof Error ? error.message : String(error) };
  }
});

ipcMain.handle('vortex:history', async (_event, projectDir) => {
  const core = await buildCore();
  const dir = checkedProject(projectDir);
  if (!dir) return { ok: false, turns: [] };
  return { ok: true, turns: core.readHistory(dir), snapshots: core.listSnapshots(dir) };
});

ipcMain.handle('vortex:export', async (_event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, error: 'No project folder chosen.' };
  try {
    return core.exportForTool({ projectDir, tool: String(request?.tool || 'codex'), ctx: request?.ctx || {} });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
});

ipcMain.handle('vortex:finished', async (_event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, files: [], history: [], projectDir: '', lane: 'stub', nextCommand: '', nextCommandLabel: '' };
  return core.finishedSummary({ projectDir, lane: String(request?.lane || 'stub') });
});

ipcMain.handle('vortex:read-design', async (_event, projectDir) => {
  const core = await buildCore();
  const dir = checkedProject(projectDir);
  if (!dir) return { ok: false, content: '', path: '.vortex/DESIGN.md' };
  const file = core.inside(dir, '.vortex/DESIGN.md');
  try {
    return { ok: true, content: fs.readFileSync(file, 'utf8'), path: '.vortex/DESIGN.md' };
  } catch {
    return { ok: false, content: '', path: '.vortex/DESIGN.md' };
  }
});

// ---- Slice 4 ending, next moves and edit turn bridge. Reads only inside the chosen folder. ----
ipcMain.handle('vortex:agents', async (_event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, error: 'No project folder chosen.', board: null };
  try {
    const board = core.deriveAgentBoard({ projectDir, ctx: request?.ctx || {}, active: String(request?.active || '') });
    return { ok: board.ok, board, error: board.error };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), board: null };
  }
});

ipcMain.handle('vortex:next-moves', async (_event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, moves: [], error: 'No project folder chosen.' };
  try {
    return core.nextMoves({ projectDir, ctx: request?.ctx || {} });
  } catch (error) {
    return { ok: false, moves: [], error: error instanceof Error ? error.message : String(error) };
  }
});

ipcMain.handle('vortex:queue-move', async (_event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, error: 'No project folder chosen.' };
  try {
    return core.queueNextMove(projectDir, request?.move);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
});

ipcMain.handle('vortex:edit-compose', async (_event, request) => {
  const core = await buildCore();
  const projectDir = checkedProject(request?.projectDir);
  if (!projectDir) return { ok: false, error: 'No project folder chosen.', parts: [], selected: [], deltas: [], prompt: '', linter: null, path: '.vortex/SENT.md' };
  try {
    return core.composeSentPrompt({
      projectDir, dump: String(request?.dump || ''),
      selectedIds: Array.isArray(request?.selectedIds) ? request.selectedIds : [],
      reactions: request?.reactions && typeof request.reactions === 'object' ? request.reactions : {},
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), parts: [], selected: [], deltas: [], prompt: '', linter: null, path: '.vortex/SENT.md' };
  }
});

ipcMain.handle('vortex:read-sent', async (_event, projectDir) => {
  const core = await buildCore();
  const dir = checkedProject(projectDir);
  if (!dir) return { ok: false, path: '.vortex/SENT.md', content: '', linter: null };
  try {
    return core.readSentPrompt(dir);
  } catch {
    return { ok: false, path: '.vortex/SENT.md', content: '', linter: null };
  }
});

ipcMain.on('vortex:cancel', () => {
  markCancelled();
  for (const win of BrowserWindow.getAllWindows()) win.close();
  app.quit();
});

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: screenshotMode ? shotWidth : 1440,
    height: screenshotMode ? shotHeight : 900,
    useContentSize: true,
    minWidth: 360,
    minHeight: 560,
    title: 'Vortex',
    backgroundColor: '#0b0b10',
    show: true,
    autoHideMenuBar: true,
    icon: path.join(ROOT, 'src-tauri', 'icons', '128x128.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: [contextArgument()],
    },
  });

  win.webContents.on('did-fail-load', (_event, code, description) => {
    console.error(`Vortex window failed to load dist/index.html: ${code} ${description}`);
    if (screenshotMode) app.exit(1);
  });

  win.on('closed', () => {
    markCancelled();
  });

  try {
    await win.loadFile(path.join(ROOT, 'dist', 'index.html'), shotScreen ? { query: { screen: shotScreen, demo: '1' } } : undefined);
  } catch (error) {
    console.error(`Vortex window could not load the built UI: ${error instanceof Error ? error.message : String(error)}`);
    app.exit(1);
    return;
  }

  if (!screenshotMode) return;

  try {
    // Headless ozone can clamp the first window size; set the exact proof size before capture.
    win.setContentSize(shotWidth, shotHeight);
    await new Promise((resolve) => setTimeout(resolve, 300));
    await win.webContents.executeJavaScript(
      `(async () => { await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 3000))]); await new Promise((resolve) => setTimeout(resolve, 600)); return true; })()`,
    );
    const image = await win.webContents.capturePage();
    fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
    fs.writeFileSync(screenshotPath, image.toPNG());
    const bounds = win.getContentBounds();
    console.log(`Vortex window screenshot: ${screenshotPath} (${bounds.width}x${bounds.height}, ${SHELL})`);
    app.exit(0);
  } catch (error) {
    console.error(`Vortex window screenshot failed: ${error instanceof Error ? error.message : String(error)}`);
    app.exit(1);
  }
});

app.on('before-quit', () => {
  markCancelled();
});

app.on('window-all-closed', () => {
  app.quit();
});
