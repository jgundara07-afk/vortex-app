// Manual proof command for V14 slice 5: clean install path in a fresh temp home.
// clone, install, link, doctor, install adapters, open the window.
// Needs a display (Linux: run under Xvfb). Writes proof/slice5-install.txt.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PROOF = join(ROOT, 'proof', 'slice5-install.txt');
const lines = [];
const log = (line = '') => { lines.push(line); console.log(line); };
const flush = () => writeFileSync(PROOF, `${lines.join('\n')}\n`, 'utf8');

const base = mkdtempSync(join(tmpdir(), 'vortex-clean-install-'));
const home = join(base, 'home');
const prefix = join(base, 'npm-global');
const cache = join(base, 'npm-cache');
const buildDir = join(base, 'my-first-build');
[home, prefix, cache, buildDir].forEach((dir) => mkdirSync(dir, { recursive: true }));
const port = 9337;
const env = {
  ...process.env,
  HOME: home,
  USERPROFILE: home,
  npm_config_prefix: prefix,
  npm_config_cache: cache,
  PATH: `${join(prefix, 'bin')}:${process.env.PATH}`,
  VORTEX_DESKTOP_NO_SANDBOX: '1',
  VORTEX_DESKTOP_DEBUG_PORT: String(port),
};
delete env.VORTEX_APP_BIN;
delete env.VORTEX_TAURI_BIN;

function run(cmd, args, cwd, { trim = 0, allowFail = false } = {}) {
  log(`$ ${cmd} ${args.join(' ')}`.trim());
  const result = spawnSync(cmd, args, { cwd, env, encoding: 'utf8', timeout: 280000 });
  let out = `${result.stdout || ''}${result.stderr || ''}`.trim();
  if (trim > 0) out = out.split('\n').slice(-trim).join('\n');
  if (out) log(out);
  log(`(exit ${result.status})`);
  log('');
  flush();
  if (result.status !== 0 && !allowFail) throw new Error(`command failed: ${cmd} ${args.join(' ')}`);
  return result;
}

log('V14 SLICE 5 — CLEAN INSTALL IN A FRESH TEMP HOME');
log(`date: ${new Date().toISOString()}`);
log(`platform: ${process.platform} ${process.arch}`);
log(`node: ${process.version}`);
log(`fresh home: ${home}`);
log(`fresh build folder: ${buildDir}`);
log('');

const repo = join(base, 'vortex-app');
run('git', ['clone', '--depth', '1', 'https://github.com/jgundara07-afk/vortex-app.git', repo], base);
run('npm', ['install', '--no-audit', '--no-fund'], repo, { trim: 6 });
run('npm', ['link'], repo, { trim: 4 });
// npm 11 on this VM skips lifecycle scripts, so run the two postinstall steps the Windows install runs on its own.
if (!existsSync(join(repo, 'dist', 'index.html'))) {
  log('note: npm skipped the postinstall build on this machine, so run: npm run build');
  run('npm', ['run', 'build'], repo, { trim: 4 });
}
if (!existsSync(join(repo, 'node_modules', 'electron', 'dist', 'electron'))) {
  log('note: npm skipped the electron postinstall on this machine, so run: node node_modules/electron/install.js');
  run('node', ['node_modules/electron/install.js'], repo, { trim: 4 });
}

const version = run('vortex', ['--version'], buildDir);
const versionOk = (version.stdout || '').trim() === '14.0.0';
log(`version check: ${versionOk ? 'PASS' : 'FAIL'} (got ${(version.stdout || '').trim()})`);
log('');

const before = run('vortex', ['doctor'], buildDir);
log(`doctor rows before adapters: PASS=${(before.stdout.match(/^PASS/gm) || []).length} MISSING=${(before.stdout.match(/^MISSING/gm) || []).length} BLOCKED=${(before.stdout.match(/^BLOCKED/gm) || []).length}`);
log('');

run('vortex', ['install', '--all', '--yes'], buildDir);
const after = run('vortex', ['doctor'], buildDir);
log(`doctor rows after adapters: PASS=${(after.stdout.match(/^PASS/gm) || []).length} MISSING=${(after.stdout.match(/^MISSING/gm) || []).length} BLOCKED=${(after.stdout.match(/^BLOCKED/gm) || []).length}`);
log('');

// Open the real window through the CLI, then read the page through the debug port.
log('$ vortex "a private galaxy music library"');
const cli = spawn('vortex', ['a private galaxy music library'], { cwd: buildDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let cliOut = '';
cli.stdout.on('data', (chunk) => { cliOut += chunk; });
cli.stderr.on('data', (chunk) => { cliOut += chunk; });
await new Promise((resolveClose) => {
  const timer = setTimeout(resolveClose, 20000);
  cli.on('close', () => { clearTimeout(timer); resolveClose(); });
});
log(cliOut.trim());
log(`(CLI exit ${cli.exitCode ?? 'returned after launch'})`);
log('');

let page = null;
const started = Date.now();
while (Date.now() - started < 30000 && !page) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`);
    const list = await res.json();
    page = list.find((entry) => entry.type === 'page' && String(entry.url).includes('index.html')) || null;
  } catch { /* window still starting */ }
  if (!page) await new Promise((r) => setTimeout(r, 500));
}
if (!page) {
  log('WINDOW CHECK: FAIL (window did not answer on the debug port)');
  flush();
  process.exit(1);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolveOpen, rejectOpen) => { ws.onopen = resolveOpen; ws.onerror = () => rejectOpen(new Error('debug socket failed')); });
let seq = 0;
const waiting = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(String(event.data));
  if (waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
};
const send = (method, params = {}) => new Promise((resolveMsg) => { const id = ++seq; waiting.set(id, resolveMsg); ws.send(JSON.stringify({ id, method, params })); });
await send('Runtime.enable');
const evaluated = await send('Runtime.evaluate', {
  expression: `JSON.stringify({ title: document.title, url: location.href, wordmark: document.querySelector('.v2-wordmark')?.textContent || '', screen: document.querySelector('.v2-app')?.getAttribute('data-screen') || '', idea: document.querySelector('#v2-idea')?.value || '', shell: document.body.innerText.includes('Electron') })`,
  returnByValue: true,
});
const info = JSON.parse(evaluated.result.result.value);
log('WINDOW CHECK');
log(`url: ${info.url}`);
log(`title: ${info.title}`);
log(`wordmark: ${info.wordmark}`);
log(`screen: ${info.screen}`);
log(`idea prefilled: ${info.idea}`);
log(`window opened through the CLI: ${info.wordmark === 'VORTEX' && info.idea === 'a private galaxy music library' ? 'PASS' : 'FAIL'}`);
// Browser.close closes the debug socket before it replies, so send it without waiting for an answer.
ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close', params: {} }));
await new Promise((r) => setTimeout(r, 500));
try { ws.close(); } catch { /* already closed */ }
log('');

const ok = versionOk && info.wordmark === 'VORTEX' && info.idea === 'a private galaxy music library' && !/^BLOCKED/m.test(before.stdout) && !/^BLOCKED/m.test(after.stdout) && existsSync(join(repo, 'dist', 'index.html')) && existsSync(join(repo, 'node_modules', 'electron', 'dist', 'electron'));
log(ok ? 'SLICE 5 CLEAN INSTALL PASS' : 'SLICE 5 CLEAN INSTALL FAIL');
flush();
process.exit(ok ? 0 : 1);
