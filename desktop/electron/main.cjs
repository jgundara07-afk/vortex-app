// Vortex desktop fallback shell (Electron). This is used only when the Tauri binary is not built.
// It loads the built React UI from dist/index.html in a real app window. No localhost server.
const { app, BrowserWindow, Menu, ipcMain } = require('electron');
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
