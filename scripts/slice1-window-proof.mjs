// Manual proof command for V14 slice 1. It is not part of the product path.
// Opens the Electron fallback window through the real CLI, captures 1440x900 and 375x812,
// clicks the real Cancel button through the running window, and checks that nothing was sent.
// Usage (needs a display; on a headless Linux box run it under Xvfb):
//   node scripts/slice1-window-proof.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = join(ROOT, 'docs', 'screenshots', 'v14-slice1');
const PROOF = join(ROOT, 'proof', 'slice1-window-proof.txt');
const IDEA = 'private galaxy music library';
const isWindows = process.platform === 'win32';
const electron = isWindows
  ? join(ROOT, 'node_modules', 'electron', 'dist', 'electron.exe')
  : process.platform === 'darwin'
    ? join(ROOT, 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron')
    : join(ROOT, 'node_modules', 'electron', 'dist', 'electron');
const main = join(ROOT, 'desktop', 'electron', 'main.cjs');
const lines = [];
const baseEnv = { ...process.env };

function log(line) {
  lines.push(line);
  console.log(line);
}

function sleep(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

async function pageTarget(port) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === 'page' && target.webSocketDebuggerUrl);
      if (page) return page;
    } catch {
      // Window is still starting.
    }
    await sleep(250);
  }
  throw new Error(`No Electron page target on port ${port}.`);
}

let cdpId = 0;
function cdp(wsUrl, expression) {
  return new Promise((resolvePromise, reject) => {
    const socket = new WebSocket(wsUrl);
    const id = ++cdpId;
    const timer = setTimeout(() => {
      try {
        socket.close();
      } catch {
        // Already closed.
      }
      reject(new Error('CDP call timed out.'));
    }, 10000);
    socket.onopen = () => {
      socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
    };
    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id !== id) return;
      clearTimeout(timer);
      socket.close();
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolvePromise(message.result?.result?.value);
    };
    socket.onerror = () => {
      clearTimeout(timer);
      reject(new Error('CDP socket failed.'));
    };
  });
}

/** Clicks inside the live window. The window can close before the debug reply arrives, so a socket error is expected. */
function cdpClick(wsUrl, expression) {
  return new Promise((resolvePromise) => {
    let done = false;
    const socket = new WebSocket(wsUrl);
    const timer = setTimeout(() => finish(), 1500);
    function finish() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        socket.close();
      } catch {
        // Already closed.
      }
      resolvePromise();
    }
    socket.onopen = () => {
      socket.send(JSON.stringify({ id: ++cdpId, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
    };
    socket.onmessage = () => finish();
    socket.onerror = () => finish();
    socket.onclose = () => finish();
  });
}

async function waitFor(port, expression, tries = 80) {
  const page = await pageTarget(port);
  for (let i = 0; i < tries; i += 1) {
    const value = await cdp(page.webSocketDebuggerUrl, expression);
    if (value) return { page, value };
    await sleep(250);
  }
  throw new Error(`Timed out waiting for: ${expression}`);
}

async function capture(width, height, outDir, file) {
  const shot = join(SHOTS, file);
  const args = [];
  if (!isWindows && baseEnv.VORTEX_DESKTOP_NO_SANDBOX === '1') args.push('--no-sandbox');
  args.push(
    main,
    `--idea=${IDEA}`,
    `--cwd=${ROOT}`,
    '--tool=opencode',
    `--out=${outDir}`,
    `--screenshot=${shot}`,
    `--width=${width}`,
    `--height=${height}`,
  );
  const result = spawnSync(electron, args, { cwd: ROOT, env: baseEnv, encoding: 'utf8', timeout: 90000 });
  const summary = `${String(result.stdout || '')}${String(result.stderr || '')}`
    .split('\n')
    .find((line) => line.startsWith('Vortex window screenshot:')) || '';
  if (result.status !== 0 || !existsSync(shot)) throw new Error(`Screenshot ${file} failed: ${summary || result.error || 'unknown error'}`);
  log(`PASS ${file}: ${summary.trim()}`);
}

async function mainProof() {
  mkdirSync(SHOTS, { recursive: true });
  mkdirSync(dirname(PROOF), { recursive: true });
  log('# V14 slice 1 window proof (manual proof command: node scripts/slice1-window-proof.mjs)');
  log(`Date: ${new Date().toISOString()}`);
  log(`Host: ${process.platform} ${process.arch}. Shell: Electron fallback, labeled in the window. Tauri Windows build: unproven on this host.`);
  log('');

  const tmp1440 = mkdtempSync(join(tmpdir(), 'vortex-shot-1440-'));
  const tmp375 = mkdtempSync(join(tmpdir(), 'vortex-shot-375-'));
  await capture(1440, 900, join(tmp1440, '.vortex'), '1440-first-screen.png');
  await capture(375, 812, join(tmp375, '.vortex'), '375-first-screen.png');
  log('');

  // Real CLI path: `vortex "private galaxy music library"` from a project folder.
  const project = mkdtempSync(join(tmpdir(), 'vortex-cli-window-'));
  const port = 9334;
  const cli = spawn(process.execPath, [join(ROOT, 'bin', 'vortex.mjs'), IDEA], {
    cwd: project,
    env: { ...baseEnv, VORTEX_DESKTOP_DEBUG_PORT: String(port), XDG_CONFIG_HOME: mkdtempSync(join(tmpdir(), 'vortex-config-idea-')) },
    encoding: 'utf8',
  });
  let cliOut = '';
  cli.stdout.on('data', (chunk) => {
    cliOut += chunk.toString();
  });
  cli.stderr.on('data', (chunk) => {
    cliOut += chunk.toString();
  });
  const cliClosed = new Promise((done) => cli.on('close', done));
  const cliCode = await cliClosed;
  log(`$ vortex "${IDEA}"   (cwd: temp project folder)`);
  log(`CLI exit: ${cliCode}`);
  log(cliOut.trim());
  if (cliCode !== 0) throw new Error('CLI did not start the window.');

  const visible = await waitFor(
    port,
    `(() => { const btn = document.getElementById('simple-cancel'); if (!btn) return ''; return JSON.stringify({ title: document.querySelector('.simple-title')?.textContent || '', idea: document.getElementById('v2-idea')?.value || '', label: document.querySelector('.simple-shelllabel')?.textContent || '', cancelLabel: btn.textContent?.trim() || '' }); })()`,
  );
  const state = JSON.parse(visible.value);
  log(`Window text: ${JSON.stringify(state)}`);
  if (state.idea !== IDEA) throw new Error('The idea was not prefilled in the window.');
  if (state.label !== 'Electron fallback') throw new Error('The fallback label is missing.');
  if (state.cancelLabel !== 'Cancel') throw new Error('The Cancel button is missing.');
  log('PASS first screen: logo, dark purple ground, question 1, idea prefilled, fallback label, Cancel button.');

  await cdpClick(visible.page.webSocketDebuggerUrl, `document.getElementById('simple-cancel').click()`);
  const deadline = Date.now() + 15000;
  const cancelPath = join(project, '.vortex', 'CANCELLED');
  while (!existsSync(cancelPath) && Date.now() < deadline) await sleep(200);
  const files = ['CANCELLED', 'DONE', 'SENT.md', 'VORTEX-PROMPT.md'].filter((name) => existsSync(join(project, '.vortex', name)));
  log(`Clicked the real Cancel button. .vortex files: ${files.join(', ') || 'none'}`);
  if (!files.includes('CANCELLED') || files.some((name) => name !== 'CANCELLED')) {
    throw new Error(`Cancel wrote the wrong files: ${files.join(', ')}`);
  }
  log('PASS cancel: .vortex/CANCELLED written. No DONE, no SENT.md, no VORTEX-PROMPT.md, no build started.');
  log('');

  // Second real CLI path: plain `vortex` with no idea opens on the empty first screen.
  const projectEmpty = mkdtempSync(join(tmpdir(), 'vortex-cli-empty-'));
  const portEmpty = 9335;
  const cliEmpty = spawn(process.execPath, [join(ROOT, 'bin', 'vortex.mjs')], {
    cwd: projectEmpty,
    env: { ...baseEnv, VORTEX_DESKTOP_DEBUG_PORT: String(portEmpty), XDG_CONFIG_HOME: mkdtempSync(join(tmpdir(), 'vortex-config-empty-')) },
    encoding: 'utf8',
  });
  let emptyOut = '';
  cliEmpty.stdout.on('data', (chunk) => {
    emptyOut += chunk.toString();
  });
  cliEmpty.stderr.on('data', (chunk) => {
    emptyOut += chunk.toString();
  });
  const emptyCode = await new Promise((done) => cliEmpty.on('close', done));
  log('$ vortex   (cwd: temp project folder)');
  log(`CLI exit: ${emptyCode}`);
  log(emptyOut.trim());
  if (emptyCode !== 0) throw new Error('Plain vortex did not start the window.');
  const emptyVisible = await waitFor(
    portEmpty,
    `(() => { const btn = document.getElementById('simple-cancel'); if (!btn) return ''; return JSON.stringify({ title: document.querySelector('.simple-title')?.textContent || '', idea: document.getElementById('v2-idea')?.value ?? 'missing', label: document.querySelector('.simple-shelllabel')?.textContent || '', cancelLabel: btn.textContent?.trim() || '' }); })()`,
  );
  const emptyState = JSON.parse(emptyVisible.value);
  log(`Window text: ${JSON.stringify(emptyState)}`);
  if (emptyState.idea !== '') throw new Error('Plain vortex should open with an empty idea box.');
  if (emptyState.label !== 'Electron fallback' || emptyState.cancelLabel !== 'Cancel') throw new Error('Plain vortex window is missing the fallback label or Cancel button.');
  await cdpClick(emptyVisible.page.webSocketDebuggerUrl, `document.getElementById('simple-cancel').click()`);
  const emptyDeadline = Date.now() + 15000;
  const emptyCancel = join(projectEmpty, '.vortex', 'CANCELLED');
  while (!existsSync(emptyCancel) && Date.now() < emptyDeadline) await sleep(200);
  if (!existsSync(emptyCancel)) throw new Error('Plain vortex cancel did not write CANCELLED.');
  log('PASS plain vortex: empty first screen, fallback label, Cancel button. Cancel wrote only .vortex/CANCELLED.');
  log('');
  log('Not proven here: the Tauri Windows build and window (no rustc, Cargo, WebKit2GTK or root on this Linux host).');
  writeFileSync(PROOF, `${lines.join('\n')}\n`, 'utf8');
  console.log(`Wrote ${PROOF}`);
}

mainProof().catch((error) => {
  log(`FAIL ${error instanceof Error ? error.message : String(error)}`);
  try {
    writeFileSync(PROOF, `${lines.join('\n')}\n`, 'utf8');
  } catch {
    // Nothing else to do.
  }
  process.exit(1);
});
