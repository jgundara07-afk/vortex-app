// Fresh 1440x900 and 375x812 screenshots for Gate 2 changed screens. Fixture data, deterministic.
import { chromium } from '../node_modules/@playwright/test/index.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'shots', 'compiler-gate2');
mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:3001/';
const IMG = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'shots', 'compiler-slice2', '1440-01-plan-top.png');
const DUMP = `Build me a small team board for our 500-person studio, everyone signs in and uploads screenshots with realtime comments. Think https://example.com/board and reference shot-board.png.
Who it is for: our team of 500 people.
It should let people create tasks, upload files and comment in realtime.
Look: minimal utility, calm and clear.
Done when fifty people use it at once and changes show in two seconds.
Never add ads. I am a Builder. Time is one day.`;
const MULTI_IDEA = 'a team task board where 500 people sign in and upload files with realtime comments';
const SINGLE_IDEA = 'a private reading tracker for my own books';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const shot = async (page, w, name, fullPage = false) => { await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/${w}-${name}.png`, fullPage }); };
for (const [w, h] of [[1440, 900], [375, 812]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await context.newPage();
  // 1. Dump entry with a messy paste and parsed fills with evidence.
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('#s6-new-idea');
  await page.waitForTimeout(150);
  await page.fill('#v2-idea', DUMP);
  await page.waitForSelector('[data-testid="dump-preview"]');
  await shot(page, w, '01-dump-entry');
  const dumpText = await page.evaluate(() => document.body.innerText);
  // 2. Dump-filled question evidence (first question not filled by dump or first filled).
  await page.click('#s2-start');
  await page.waitForSelector('.s0-question');
  await shot(page, w, '02-dump-question');
  // 3. Signal readback with provenance.
  await page.goto(`${BASE}?screen=readback&idea=${encodeURIComponent(MULTI_IDEA)}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="signal-readback"]');
  await shot(page, w, '03-signal-readback');
  const readbackText = await page.evaluate(() => document.body.innerText);
  // 4. Three directions and Pro axes.
  await page.goto(`${BASE}?screen=look&idea=${encodeURIComponent(SINGLE_IDEA)}&pro=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="direction-cards"]');
  await shot(page, w, '04-three-directions');
  const dirText = await page.evaluate(() => document.body.innerText);
  // 5a. Palette custom hex.
  await page.click('[data-palette-method="custom-hex"]');
  await page.fill('#s2-palette-hex', '#102A2E #F4EFE6 #E4572E #FFC857');
  await page.waitForSelector('[data-testid="palette-result"]');
  await shot(page, w, '05-palette-custom-hex');
  // 5b. Palette describe in words.
  await page.click('[data-palette-method="describe"]');
  await page.fill('#s2-palette-describe', 'warm cream background, charcoal text, coral button');
  await page.waitForTimeout(250);
  await shot(page, w, '06-palette-describe');
  // 5c. Palette extract from supplied image (local decode only).
  await page.click('[data-palette-method="extract"]');
  await page.setInputFiles('#s2-palette-image', IMG);
  await page.waitForTimeout(600);
  await shot(page, w, '07-palette-extract');
  // 6. Pro axes panel visible after scrolling.
  const pro = await page.$('[data-testid="pro-axes"]');
  if (pro) await pro.scrollIntoViewIfNeeded();
  await shot(page, w, '08-pro-axes');
  const proText = await page.evaluate(() => document.body.innerText);
  console.log(w, 'dumpFills:', /answers already found in your paste \(\d+ of 9\)/.exec(dumpText)?.[0], '| readback:', readbackText.includes('Signal readback'), '| directions:', dirText.includes('Three directions'), 'recommended:', dirText.includes('Recommended'), '| pro:', proText.includes('Hidden, not implemented by this pack:'), '| palette:', proText.includes('Palette, three ways'));
  await context.close();
}
await browser.close();
