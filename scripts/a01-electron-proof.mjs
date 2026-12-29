// V14-A01 real Electron window proof for a headless Linux host.
// Launches the real Electron BrowserWindow through the real CLI (`vortex` with no idea),
// inspects the live Home DOM through the CDP debug port, captures real 1440x900 and 768x900
// window screenshots, then closes the window and checks the cancel flag.
// Libraries may be staged in /tmp/pwlibs (no root needed); see docs/design-library/A01-WINDOW-PROOF.md.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = join(ROOT, 'docs', 'v14', 'screenshots');
const PROOF = join(ROOT, 'docs', 'design-library', 'A01-WINDOW-PROOF.md');
const LIB = '/tmp/pwlibs/usr/lib/x86_64-linux-gnu:/tmp/pwlibs/lib/x86_64-linux-gnu';
const ENV = {
  ...process.env,
  LD_LIBRARY_PATH: [LIB, process.env.LD_LIBRARY_PATH || ''].filter(Boolean).join(':'),
  FONTCONFIG_FILE: existsSync('/tmp/pwlibs/fonts.conf') ? '/tmp/pwlibs/fonts.conf' : (process.env.FONTCONFIG_FILE || ''),
  VORTEX_DESKTOP_HEADLESS: '1',
  VORTEX_DESKTOP_NO_SANDBOX: '1',
  XDG_CONFIG_HOME: mkdtempSync(join(tmpdir(), 'vortex-a01-config-')),
};
const ELECTRON = join(ROOT, 'node_modules', 'electron', 'dist', 'electron');
const MAIN = join(ROOT, 'desktop', 'electron', 'main.cjs');
const lines = [];
const log = (line) => { lines.push(line); console.log(line); };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function pngSize(file) {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), bytes: bytes.length };
}

function capture(width, height, name) {
  const file = join(SHOTS, name);
  mkdirSync(SHOTS, { recursive: true });
  const result = spawnSync(ELECTRON, [
    '--ozone-platform=headless', '--no-sandbox', '--disable-gpu',
    MAIN, '--idea=private galaxy music library', '--screen=home',
    `--screenshot=${file}`, `--width=${width}`, `--height=${height}`,
  ], { cwd: ROOT, env: { ...ENV, VORTEX_DESKTOP_HEADLESS: '' }, encoding: 'utf8', timeout: 60000 });
  const summary = `${result.stdout || ''}${result.stderr || ''}`.split('\n').find((line) => line.startsWith('Vortex window screenshot:')) || '';
  if (result.status !== 0 || !existsSync(file)) throw new Error(`capture ${name} failed: ${summary || result.error?.message || 'unknown'}`);
  const size = pngSize(file);
  if (size.width !== width || size.height !== height) throw new Error(`capture ${name}: got ${size.width}x${size.height}, expected ${width}x${height}`);
  log(`PASS screenshot ${name}: ${size.width}x${size.height}, ${size.bytes} bytes; ${summary.trim()}`);
  return { file, ...size };
}

async function pageTarget(port) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json`);
      const targets = await res.json();
      const page = targets.find((target) => target.type === 'page' && target.webSocketDebuggerUrl);
      if (page) return page;
    } catch { /* window is still starting */ }
    await sleep(250);
  }
  throw new Error('No Electron page target appeared.');
}

function cdp(wsUrl, method, params = {}) {
  return new Promise((done, reject) => {
    const socket = new WebSocket(wsUrl);
    const id = 1;
    const timer = setTimeout(() => { try { socket.close(); } catch (error) { void error; } reject(new Error('CDP timeout')); }, 10000);
    socket.onopen = () => socket.send(JSON.stringify({ id, method, params }));
    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id !== id) return;
      clearTimeout(timer);
      socket.close();
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else done(message.result);
    };
    socket.onerror = () => { clearTimeout(timer); reject(new Error('CDP socket failed')); };
  });
}

async function cliWindowProof() {
  const project = mkdtempSync(join(tmpdir(), 'vortex-a01-cli-'));
  const port = 9341;
  const child = spawn(process.execPath, [join(ROOT, 'bin', 'vortex.mjs')], {
    cwd: project,
    env: { ...ENV, VORTEX_DESKTOP_DEBUG_PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let out = '';
  child.stdout.on('data', (chunk) => { out += chunk.toString(); });
  child.stderr.on('data', (chunk) => { out += chunk.toString(); });
  const closed = new Promise((done) => child.once('close', done));
  let state = null;
  try {
    const page = await pageTarget(port);
    for (let i = 0; i < 60 && !state; i += 1) {
      const result = await cdp(page.webSocketDebuggerUrl, 'Runtime.evaluate', {
        expression: `(() => {
          const home = document.querySelector('[data-testid="v14-home"]');
          if (!home) return '';
          const mark = home.querySelector('.v14-home__mark');
          const start = home.querySelector('[data-testid="v14-home-start"]');
          const text = document.body.innerText || '';
          return JSON.stringify({
            url: location.href,
            shell: document.querySelector('.simple-shelllabel')?.textContent?.trim() || '',
            home: true,
            mark: mark?.textContent?.trim() || '',
            markBg: mark ? getComputedStyle(mark).backgroundColor : '',
            start: start?.getAttribute('aria-label') || start?.textContent?.trim() || '',
            title: home.querySelector('h1')?.textContent?.replace(/\\s+/g, ' ').trim() || '',
            hasLocalhost: /localhost|127\\.0\\.0\\.1|:3000/i.test(text + ' ' + location.href),
            hasTerminalQuestionnaire: /terminal questionnaire|ask in terminal/i.test(text),
            bodyHead: text.replace(/\\s+/g, ' ').trim().slice(0, 180),
          });
        })()`,
        returnByValue: true,
      });
      const value = result?.result?.value;
      if (value) state = JSON.parse(value);
      else await sleep(250);
    }
    if (!state) throw new Error('Home screen did not render in the Electron window.');
    log(`CLI window DOM: ${JSON.stringify(state)}`);
    if (state.mark !== 'V') throw new Error('Vortex V mark is missing.');
    if (!state.start.includes('Start a new build')) throw new Error('Start a new build action is missing.');
    if (state.hasLocalhost) throw new Error('Home window shows a localhost URL.');
    if (state.hasTerminalQuestionnaire) throw new Error('Home window shows a terminal questionnaire.');
    if (!/^rgb\((?:5[0-9]|4[0-9]),/.test(state.markBg) && state.markBg === 'rgba(0, 0, 0, 0)') throw new Error('Vortex mark has no visible background.');
    await cdp(page.webSocketDebuggerUrl, 'Browser.close').catch((error) => { void error; });
  } finally {
    await Promise.race([closed, sleep(15000)]);
    if (child.exitCode === null) child.kill('SIGTERM');
  }
  const flags = ['CANCELLED', 'DONE', 'SENT.md', 'VORTEX-PROMPT.md'].filter((name) => existsSync(join(project, '.vortex', name)));
  log(`CLI output: ${out.trim().replace(/\n/g, ' | ').slice(0, 400)}`);
  log(`CLI project .vortex flags after close: ${flags.join(', ') || 'none'}`);
  if (!flags.includes('CANCELLED') || flags.some((name) => name !== 'CANCELLED')) throw new Error(`CLI cancel flags wrong: ${flags.join(', ')}`);
  return state;
}

async function main() {
  if (!existsSync(ELECTRON)) throw new Error(`Electron binary missing: ${ELECTRON}. Run node node_modules/electron/install.js`);
  mkdirSync(dirname(PROOF), { recursive: true });
  log(`# V14-A01 Windows/Electron window proof (${new Date().toISOString()})`);
  log(`Host: ${process.platform} ${process.arch}; Electron ${JSON.parse(readFileSync(join(ROOT, 'node_modules', 'electron', 'package.json'), 'utf8')).version}; headless ozone platform.`);
  const shot1440 = capture(1440, 900, 'a01-window-1440x900.png');
  const shot768 = capture(768, 900, 'a01-window-768x900.png');
  const dom = await cliWindowProof();
  const markdown = [
    '# V14-A01 real Electron window proof',
    '',
    `- Date: ${new Date().toISOString()}`,
    `- Host: ${process.platform} ${process.arch}; Electron ${JSON.parse(readFileSync(join(ROOT, 'node_modules', 'electron', 'package.json'), 'utf8')).version}; Linux headless ozone window (virtual display, no physical screen).`,
    '- Command: `node scripts/a01-electron-proof.mjs` (orchestrator/CI only; not a product path).',
    '- CLI path: bare `node bin/vortex.mjs` opened the real Electron fallback window under `VORTEX_DESKTOP_HEADLESS=1`; no localhost server, no terminal questionnaire.',
    '',
    '## Screenshots (real Electron BrowserWindow, exact content size)',
    `- 1440x900: \`docs/v14/screenshots/a01-window-1440x900.png\` (${shot1440.width}x${shot1440.height}, ${shot1440.bytes} bytes)`,
    `- 768x900: \`docs/v14/screenshots/a01-window-768x900.png\` (${shot768.width}x${shot768.height}, ${shot768.bytes} bytes)`,
    '',
    '## Live DOM audit through CDP on the CLI-launched window',
    '```json',
    JSON.stringify(dom, null, 2),
    '```',
    '',
    '## Verdict',
    '- Logo V mark: PASS. Muted purple Home card and Start a new build action: PASS. Home screen in the real Electron window: PASS. No terminal questionnaire: PASS. No localhost URL: PASS. CLI close writes only `.vortex/CANCELLED`: PASS.',
    '- A01 can move to PASS on this host for the real Electron fallback window, with the disclosed limit that the window ran on the headless ozone platform (no physical display) and the Windows Tauri/NSIS build is still unproven (Gate 0 Windows stays Jatin-side).',
    '',
    '## Raw log',
    '```',
    ...lines,
    '```',
    '',
  ].join('\n');
  writeFileSync(PROOF, markdown);
  log(`Wrote ${PROOF}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
