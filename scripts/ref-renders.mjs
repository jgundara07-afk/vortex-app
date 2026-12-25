// Renders one real style-board image per design reference card into public/refs/<id>.png.
// These are renders of local HTML, not screenshots of live products.
// Usage: node scripts/ref-renders.mjs
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { V2_CARDS } from '../src/v2/refcards.ts';

const OUT = resolve('public/refs');
await mkdir(OUT, { recursive: true });

const FONT_LINK =
  '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">';

function shell(card, body, extra = '') {
  const p = card.palette;
  return `<!doctype html><html><head><meta charset="utf-8">${FONT_LINK}<style>
  *{box-sizing:border-box}html,body{margin:0;width:640px;height:400px;overflow:hidden}
  body{background:${p.ground};color:${p.ink};font-family:${card.type.text.includes('Archivo') ? "'Archivo', system-ui, sans-serif" : card.type.display.includes('Fraunces') ? "'Archivo', system-ui, sans-serif" : "'Archivo', system-ui, sans-serif"};-webkit-font-smoothing:antialiased}
  .mono{font-family:'IBM Plex Mono', ui-monospace, monospace;text-transform:uppercase;letter-spacing:.09em;font-size:11px;color:${p.soft}}
  .serif{font-family:'Fraunces', Georgia, serif}
  ${extra}</style></head><body>${body}</body></html>`;
}

const boards = {
  'quiet-paper': (c) => shell(c, `
    <div style="height:100%;padding:34px 44px;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(circle at 20% 10%, #fffdf8 0%, ${c.palette.ground} 60%)">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="mono" style="color:${c.palette.soft}">PAPER · NOTES</span>
        <span class="mono" style="color:${c.palette.soft}">TODAY</span>
      </div>
      <div style="max-width:470px">
        <div class="serif" style="font-size:44px;line-height:1.04;letter-spacing:-.02em;font-weight:600;color:${c.palette.ink}">A quiet place for the things you keep.</div>
        <p style="margin:14px 0 0;font-size:15px;line-height:1.5;color:${c.palette.soft}">Write one short note. It stays on this page until you close it.</p>
      </div>
      <div style="display:flex;gap:12px;align-items:center">
        <div style="height:44px;padding:0 20px;border-radius:${c.shape.radius}px;background:${c.palette.ink};color:${c.palette.ground};display:flex;align-items:center;font-size:14px;font-weight:600">Start a note</div>
        <div style="height:44px;flex:1;max-width:260px;border:1px solid ${c.palette.line};border-radius:${c.shape.radius}px;background:${c.palette.surface};display:flex;align-items:center;padding:0 14px;font-size:13px;color:${c.palette.soft}">Today, 9:14</div>
        <div style="width:8px;height:8px;border-radius:50%;background:${c.palette.accent}"></div>
      </div>
    </div>`, `.serif{font-family:'Fraunces', Georgia, serif}`),

  'swiss-grid': (c) => shell(c, `
    <div style="height:100%;display:grid;grid-template-columns:64px 1fr;border-left:8px solid ${c.palette.accent}">
      <div style="border-right:1px solid ${c.palette.line};padding:20px 0;display:flex;flex-direction:column;align-items:center;gap:8px">
        <div style="width:18px;height:18px;background:${c.palette.ink}"></div>
        <span class="mono" style="writing-mode:vertical-rl;letter-spacing:.14em;color:${c.palette.soft}">REGISTER 04</span>
      </div>
      <div style="padding:26px 30px;display:flex;flex-direction:column">
        <div style="display:flex;justify-content:space-between;border-bottom:1px solid ${c.palette.ink};padding-bottom:10px">
          <span class="mono" style="color:${c.palette.ink}">LEDGER</span><span class="mono" style="color:${c.palette.soft}">JAN 2026</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:18px">
          <div style="font-size:58px;font-weight:600;letter-spacing:-.04em;line-height:.9">£1,240</div>
          <div style="height:38px;padding:0 16px;background:${c.palette.ink};color:${c.palette.surface};display:flex;align-items:center;font-size:13px;font-weight:600">Add entry</div>
        </div>
        <div style="margin-top:18px;border-top:1px solid ${c.palette.line}">
          ${['Paper stock||£84.00', 'Ink refill||£32.50', 'Postage||£18.20'].map((row, i) => {
            const [name, price] = row.split('||');
            return `<div style="display:grid;grid-template-columns:36px 1fr auto;gap:10px;padding:10px 0;border-bottom:1px solid ${c.palette.line};font-size:13px"><span class="mono" style="color:${c.palette.soft}">0${i + 1}</span><span>${name}</span><span class="mono" style="color:${c.palette.ink}">${price}</span></div>`;
          }).join('')}
        </div>
      </div>
    </div>`),

  'warm-ledger': (c) => shell(c, `
    <div style="height:100%;padding:26px 34px;display:flex;flex-direction:column;gap:14px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="mono" style="color:${c.palette.soft}">GOOD MORNING</div>
          <div style="font-size:22px;font-weight:600;margin-top:2px">Sam's shop</div>
        </div>
        <div style="width:36px;height:36px;border-radius:50%;background:${c.palette.accent};opacity:.85"></div>
      </div>
      <div style="background:${c.palette.ink};border-radius:${c.shape.radius + 4}px;padding:18px 20px;color:${c.palette.ground};display:flex;justify-content:space-between;align-items:flex-end">
        <div>
          <div class="mono" style="color:${c.palette.ground};opacity:.75">THIS MONTH</div>
          <div style="font-size:38px;font-weight:600;letter-spacing:-.02em;line-height:1.05">£1,240.50</div>
        </div>
        <div style="height:38px;padding:0 16px;border-radius:${c.shape.radius}px;background:${c.palette.accent};color:${c.palette.ink};display:flex;align-items:center;font-size:13px;font-weight:600">Add receipt</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        ${[['Rent', '£620.00'], ['Stock', '£284.00']].map(([a, b]) => `<div style="background:${c.palette.surface};border:1px solid ${c.palette.line};border-radius:${c.shape.radius}px;padding:10px 12px;display:flex;justify-content:space-between;font-size:13px"><span style="color:${c.palette.soft}">${a}</span><span style="font-weight:600">${b}</span></div>`).join('')}
      </div>
    </div>`),

  'night-instrument': (c) => shell(c, `
    <div style="height:100%;padding:24px 30px;display:flex;flex-direction:column;gap:12px;background:${c.palette.ground}">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="mono" style="color:${c.palette.soft}">COMMAND · PROJECTS</span>
        <span class="mono" style="color:${c.palette.accent}">READY</span>
      </div>
      <div style="height:46px;border:1px solid ${c.palette.line};border-radius:${c.shape.radius}px;background:${c.palette.surface};display:flex;align-items:center;padding:0 14px;gap:10px">
        <span style="width:8px;height:8px;border:1px solid ${c.palette.accent}"></span>
        <span style="font-size:15px;color:${c.palette.ink}">Open a project</span>
        <span style="margin-left:auto" class="mono">ENTER</span>
      </div>
      <div style="border:1px solid ${c.palette.line};border-radius:${c.shape.radius}px;overflow:hidden">
        ${['Field notes   · 2 min ago', 'Kitchen rework  · yesterday', 'Receipts 2026   · 12 Jan'].map((row, i) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:11px 14px;font-size:13px;background:${i === 0 ? c.palette.surface : 'transparent'};border-bottom:1px solid ${c.palette.line}"><span>${row.split('  · ')[0]}</span><span class="mono" style="color:${c.palette.soft}">${row.split('  · ')[1]}</span></div>`).join('')}
      </div>
      <div style="margin-top:auto;display:flex;align-items:center;gap:10px">
        <div style="height:42px;padding:0 18px;border-radius:${c.shape.radius}px;background:${c.palette.accent};color:#0e0e12;display:flex;align-items:center;font-size:14px;font-weight:600">Run command</div>
        <span class="mono" style="color:${c.palette.soft}">3 ACTIONS · 0 WARNINGS</span>
      </div>
    </div>`),

  'field-console': (c) => shell(c, `
    <div style="height:100%;padding:22px 28px;display:flex;flex-direction:column;gap:12px;background:${c.palette.ground}">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ${c.palette.line};padding-bottom:9px">
        <span class="mono" style="color:${c.palette.ink}">UNIT 02 · FIELD</span><span class="mono" style="color:${c.palette.accent}">● ON</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
        ${[['SPEED', '042'], ['DEPTH', '7.5'], ['LEVEL', '−12']].map(([a, b]) => `<div style="background:${c.palette.surface};border:1px solid ${c.palette.line};padding:10px 12px"><div class="mono" style="font-size:9px;color:${c.palette.soft}">${a}</div><div style="font-family:'Archivo';font-size:28px;font-weight:700;letter-spacing:-.02em;line-height:1.1;margin-top:2px">${b}</div></div>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;flex:1">
        <div style="background:${c.palette.surface};border:1px solid ${c.palette.line};padding:12px;display:flex;flex-direction:column;justify-content:space-between">
          <span class="mono" style="font-size:9px;color:${c.palette.soft}">TRACK 01</span>
          <div style="display:flex;align-items:flex-end;gap:4px;height:56px">${[40, 66, 28, 82, 54, 74, 32, 62].map((h) => `<span style="flex:1;height:${h}%;background:${c.palette.accent};opacity:.82"></span>`).join('')}</div>
          <span class="mono" style="font-size:9px;color:${c.palette.soft}">REC 00:42</span>
        </div>
        <div style="background:${c.palette.surface};border:1px solid ${c.palette.line};padding:12px;display:flex;flex-direction:column;justify-content:space-between">
          <span class="mono" style="font-size:9px;color:${c.palette.soft}">INPUT</span>
          <div style="height:34px;border:1px solid ${c.palette.line};background:${c.palette.ground};display:flex;align-items:center;padding:0 9px;font-family:'IBM Plex Mono';font-size:11px;color:${c.palette.ink}">noteclip "ship it"</div>
          <div style="height:34px;background:${c.palette.accent};color:#11130a;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700">SAVE</div>
        </div>
      </div>
    </div>`),

  'gallery-press': (c) => shell(c, `
    <div style="height:100%;padding:28px 34px;display:grid;grid-template-columns:1.1fr .9fr;gap:26px;align-items:stretch">
      <div style="display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <span class="mono" style="color:${c.palette.soft}">ISSUE 03 · FIELD NOTES</span>
          <div class="serif" style="font-size:52px;line-height:.96;letter-spacing:-.025em;font-weight:600;margin-top:12px">Slow rooms,<br>loud work.</div>
          <p style="font-size:14px;line-height:1.5;color:${c.palette.soft};margin:14px 0 0;max-width:250px">A short read on the spaces where people do their best thinking.</p>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          <div style="height:44px;padding:0 18px;background:${c.palette.accent};color:#fff;display:flex;align-items:center;font-size:13px;font-weight:600">Read the issue</div>
          <span class="mono" style="color:${c.palette.soft}">12 MIN</span>
        </div>
      </div>
      <div style="background:${c.palette.surface};border:1px solid ${c.palette.line};position:relative;overflow:hidden">
        <div style="position:absolute;left:24px;top:30px;width:150px;height:190px;background:${c.palette.ink}"></div>
        <div style="position:absolute;left:92px;top:86px;width:130px;height:150px;background:${c.palette.accent}"></div>
        <div style="position:absolute;left:44px;bottom:26px;width:180px;height:44px;background:${c.palette.surface};border:1px solid ${c.palette.line}"></div>
        <span class="mono" style="position:absolute;right:14px;top:16px;color:${c.palette.soft}">FIG. 02</span>
      </div>
    </div>`, `.serif{font-family:'Fraunces', Georgia, serif}`),
};

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 });
for (const card of V2_CARDS) {
  const html = boards[card.id](card);
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(OUT, `${card.id}.png`), type: 'png' });
  console.log(`rendered ${card.id}.png`);
}
await browser.close();
