// Vortex desktop fallback shell (Electron). This is used only when the Tauri binary is not built.
// It loads the built React UI from dist/index.html in a real app window. No localhost server.
const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const { spawnSync } = require('node:child_process');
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
