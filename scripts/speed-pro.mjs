// Keyboard-only Pro path timing: first keypress to copied prompt.
// Usage: node scripts/speed-pro.mjs  (dev server must be running on :3000)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

if (existsSync('/tmp/pwlibs/usr/lib/x86_64-linux-gnu')) {
  process.env.LD_LIBRARY_PATH = ['/tmp/pwlibs/usr/lib/x86_64-linux-gnu', '/tmp/pwlibs/lib/x86_64-linux-gnu', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  if (existsSync('/tmp/pwlibs/fonts.conf')) process.env.FONTCONFIG_FILE = '/tmp/pwlibs/fonts.conf';
}

const IDEA =
  'booking page for my one-chair barber shop Chair & Comb, clients book a cut and pay a deposit on their phone, the barber gets a reminder, no ads, done when a client books and pays in under two minutes';

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:3000' });
const page = await context.newPage();
await page.goto('http://127.0.0.1:3000/');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.locator('#v3-raw').waitFor();
if (!(await page.evaluate(() => document.activeElement?.id === 'v3-raw'))) throw new Error('Idea box is not focused on load');

const steps = [];
let last = 0;
const mark = async (label, check) => {
  await check();
  const now = performance.now();
  steps.push({ label, ms: Math.round(now - last) });
  last = now;
};

const t0 = performance.now();
last = t0;
await page.keyboard.type(IDEA, { delay: 0 });
await mark('Type the idea (first keypress to last letter)', async () => {
  if ((await page.locator('#v3-raw').inputValue()).length !== IDEA.length) throw new Error('Idea not typed');
});
await page.keyboard.press('Control+Enter');
await mark('Read it back (Ctrl+Enter)', async () => page.locator('.v3-confirm').waitFor());
await page.keyboard.press('Control+Enter');
await mark('Confirm four lines (Ctrl+Enter)', async () => page.locator('h1', { hasText: 'What does it do?' }).waitFor());
await page.keyboard.press('Control+k');
await page.locator('.v3-cmd__input').waitFor();
await page.keyboard.type('Switch depth');
await page.keyboard.press('Enter');
await mark('Switch to Pro depth (Ctrl+K, type, Enter)', async () => {
  if ((await page.locator('.v3-app').getAttribute('data-depth')) !== 'pro') throw new Error('Depth not Pro');
});
await page.keyboard.press('Control+Enter');
await mark('Shape to Look (Ctrl+Enter)', async () => page.locator('h1', { hasText: 'Pick the look.' }).waitFor());
await page.keyboard.press('Control+Enter');
await mark('Look to Decide (Ctrl+Enter)', async () => page.locator('h1', { hasText: 'Decide the rest.' }).waitFor());
await page.keyboard.press('Control+Enter');
await mark('Keep suggested answers (Ctrl+Enter)', async () => {
  await page.locator('.v3-lintbar .v3-tag').first().filter({ hasText: '0 open' }).waitFor();
});
await page.keyboard.press('Control+Enter');
await mark('Decide to Ship (Ctrl+Enter)', async () => page.locator('h1', { hasText: 'Ship it.' }).waitFor());
await page.keyboard.press('Control+Enter');
await mark('Copy the prompt (Ctrl+Enter)', async () => page.locator('.v3-sr[role="status"]').filter({ hasText: 'Copied prompt for' }).waitFor());
const total = Math.round(performance.now() - t0);
const copied = await page.evaluate(() => navigator.clipboard.readText());
if (!copied.includes('## Part 12 — Delivery and response format')) throw new Error('Clipboard does not hold the prompt');

await browser.close();

const result = {
  date: new Date().toISOString().slice(0, 10),
  path: 'Pro depth, keyboard only, first keypress to copied prompt',
  idea: IDEA,
  totalMs: total,
  totalSeconds: Number((total / 1000).toFixed(2)),
  underThreeMinutes: total < 180_000,
  copiedChars: copied.length,
  steps,
};
mkdirSync('qa-quality', { recursive: true });
writeFileSync('qa-quality/speed-pro.json', `${JSON.stringify(result, null, 2)}\n`);
console.log('SPEED — Pro path, keyboard only');
console.log('step                                      ms');
for (const step of steps) console.log(`${step.label.padEnd(42)} ${String(step.ms).padStart(5)}`);
console.log(`${'TOTAL (first keypress → copied prompt)'.padEnd(42)} ${String(total).padStart(5)}  (${(total / 1000).toFixed(2)}s)`);
console.log(`Copied prompt: ${copied.length} characters. Target under 180s: ${total < 180_000 ? 'PASS' : 'FAIL'}`);
process.exit(total < 180_000 ? 0 : 1);
