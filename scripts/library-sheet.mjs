// Contact sheets of harvested library cards for visual QA. Writes /tmp/library-sheet-N.png.
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { HARVESTED } from '../src/v2/library.generated.ts';

const perSheet = 24;
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
for (let i = 0; i < HARVESTED.length; i += perSheet) {
  const chunk = HARVESTED.slice(i, i + perSheet);
  const html = `<!doctype html><html><body style="margin:0;background:#0b0b10;color:#f2f0ea;font-family:system-ui;padding:16px">
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      ${chunk
        .map(
          (card) => `<div style="background:#14141c;border:1px solid #262633;border-radius:4px;overflow:hidden">
            <img src="${pathToFileURL(resolve('public/library', `${card.id}.jpg`)).href}" style="display:block;width:100%;height:220px;object-fit:cover;object-position:top center">
            <div style="padding:6px 8px;font-size:13px"><b>${card.name}</b> <span style="color:#a7a5ae">· ${card.category} · ${Math.round(card.bytes / 1024)}KB</span></div>
          </div>`,
        )
        .join('')}
    </div></body></html>`;
  const htmlFile = `/tmp/library-sheet-${Math.floor(i / perSheet) + 1}.html`;
  await writeFile(htmlFile, html);
  await page.goto(pathToFileURL(htmlFile).href, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const file = `/tmp/library-sheet-${Math.floor(i / perSheet) + 1}.png`;
  await page.screenshot({ path: file, fullPage: true });
  console.log(file, chunk.length);
}
await browser.close();
