// Screenshot the changed plan screen with the golden learning-game answers (fixture input, deterministic compiler).
import { chromium } from '../node_modules/@playwright/test/index.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'shots', 'compiler-slice2');
mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:3000/';
const idea = 'a video game that can teach me anything really easily and fun.';
const text = {
  1: 'me and other students who have a hard time studying hard things.',
  2: 'get me excited and happy to play, make it easy to study in small segments, reward good results without penalizing bad ones, purely additive not subtractive, think Krillion as the perfect example.',
  3: 'simple, pixel art, Super Nintendo or Sega Genesis peak.',
  4: 'teaches anything easily and fun, looks appealing and aesthetic, shareable with friends, catchy theme or idea.',
  5: 'no filler.',
  8: 'studying data science, AI engineering, consulting, and chromatic music theory; browser on desktop and phone; data saved on this device to start.',
};
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const [w, h] of [[1440, 900], [375, 812]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  await page.click('#s6-new-idea');
  await page.waitForTimeout(150);
  await page.fill('#v2-idea', idea);
  await page.click('#s2-start');
  await page.waitForSelector('.s0-question');
  for (let i = 0; i < 9; i += 1) {
    if (i === 6) await page.click('.s0-choice:has-text("Beginner")');
    else if (i === 7) await page.click('.s0-choice:has-text("one day")');
    else if (i > 0) await page.fill('#s2-answer', text[i]);
    await page.click('.s0-question .s0-actions .s0-btn--primary');
    await page.waitForTimeout(90);
  }
  await page.waitForSelector('.s0-card .s0-actions .s0-btn--primary');
  await page.click('.s0-card .s0-actions .s0-btn--primary');
  await page.waitForSelector('.s0-styles');
  await page.click('.s0-title-row .s0-btn--primary');
  await page.waitForSelector('.s0-score');
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/${w}-01-plan-top.png` });
  await page.screenshot({ path: `${OUT}/${w}-02-plan-full.png`, fullPage: true });
  const comp = await page.$('h3.s0-sub:has-text("Compiled plan")');
  if (comp) {
    await comp.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/${w}-03-plan-compiled.png` });
  }
  const textCheck = await page.evaluate(() => document.body.innerText);
  console.log(w, 'compiled plan shown:', textCheck.includes('Compiled plan'), 'gates:', /Compiler check: \d+ of \d+ gates passed/.exec(textCheck)?.[0], 'assumed section:', textCheck.includes('Assumed by Vortex (editable)'), 'title:', /Your plan is ready/.test(textCheck));
  await context.close();
}
await browser.close();
