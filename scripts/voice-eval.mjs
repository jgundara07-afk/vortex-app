// V9 voice input proof harness. No real microphone is needed.
// Drives the real screen 1 UI with a fake SpeechRecognition object.
// Checks: listening state, live transcript, Stop fills editable idea text, filler cleanup with Undo,
// paste transcript path, unsupported browser state, denied mic state and the hidden-for-good choice.
// Honest results only. Usage: node scripts/voice-eval.mjs  (BASE=http://... default http://127.0.0.1:3001)
import { chromium } from '@playwright/test';
import { cleanupTranscript } from '../src/v2/voice.ts';

const BASE = process.env.BASE || 'http://127.0.0.1:3001';
const RAW = 'um, uh, so i want to book cuts for my barber shop, you know, from a phone';
const CLEANED = cleanupTranscript(RAW);
const PASTE_RAW = 'uh, so i need a recipe box for my family, um, with photos.';
const PASTE_CLEANED = cleanupTranscript(PASTE_RAW);

const checks = [];
function check(label, condition, detail = '') {
  checks.push({ label, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'} ${label}${detail ? ` | ${detail}` : ''}`);
}

function fakeVoiceScript() {
  window.__voiceFake = { instances: [] };
  class FakeSpeechRecognition {
    constructor() {
      this.continuous = false;
      this.interimResults = false;
      this.lang = '';
      this.onstart = null;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      window.__voiceFake.instances.push(this);
    }
    start() {
      if (this.onstart) this.onstart();
    }
    stop() {
      if (this.onend) this.onend();
    }
    abort() {
      if (this.onend) this.onend();
    }
    emit(text, isFinal) {
      const result = { isFinal: Boolean(isFinal), 0: { transcript: text }, length: 1 };
      if (this.onresult) this.onresult({ resultIndex: 0, results: [result] });
    }
    fail(error) {
      if (this.onerror) this.onerror({ error });
      if (this.onend) this.onend();
    }
  }
  window.SpeechRecognition = FakeSpeechRecognition;
  window.webkitSpeechRecognition = FakeSpeechRecognition;
}

function noVoiceScript() {
  try {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true, writable: true });
  } catch {
    window.SpeechRecognition = undefined;
  }
  try {
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true, writable: true });
  } catch {
    window.webkitSpeechRecognition = undefined;
  }
}

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const consoleErrors = [];

async function openVoicePage(tag, mode) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(`${tag}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => consoleErrors.push(`${tag}: ${err.message}`));
  await page.addInitScript(mode === 'fake' ? fakeVoiceScript : noVoiceScript);
  await page.goto(`${BASE}/?voice=${tag}-${Date.now()}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.localStorage.removeItem('vortex.v2.state'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#v2-idea').waitFor({ timeout: 10000 });
  return { context, page };
}

console.log(`V9 voice eval against ${BASE}. Fake speech recognition only. No real microphone.`);
console.log(`Raw transcript: ${RAW}`);
console.log(`Expected cleanup: ${CLEANED}`);
console.log('');

// 1. Supported browser with fake recognition: listening, live transcript, stop, cleanup, undo, editable, no auto-send.
{
  const { context, page } = await openVoicePage('supported', 'fake');
  const initial = await page.evaluate(async () => {
    const tasteReply = await fetch('/api/taste', { cache: 'no-store' });
    const taste = await tasteReply.json();
    const learnReply = await fetch('/api/skillopt', { cache: 'no-store' });
    const learn = await learnReply.json();
    const mic = document.querySelector('#simple-voice-mic');
    const rect = mic?.getBoundingClientRect();
    const box = document.querySelector('#v2-idea')?.getBoundingClientRect();
    return {
      focused: document.activeElement?.id ?? '',
      mic: Boolean(mic),
      micLabel: mic?.getAttribute('aria-label') ?? '',
      micBeside: Boolean(rect && box && (rect.left >= box.right || rect.right <= box.left || Math.abs(rect.top - box.top) < 80)),
      paste: Boolean(document.querySelector('#simple-voice-paste')),
      disclosure: Boolean(document.querySelector('#simple-voice-hide')),
      unsupported: Boolean(document.querySelector('[data-testid="voice-unsupported"]')),
      tasteLines: taste?.taste?.lines?.length ?? -1,
      totalEvents: learn?.state?.totalEvents ?? -1,
      screen: document.querySelector('.simple-main')?.className ?? '',
    };
  });
  check('typing is default and idea input is focused on load', initial.focused === 'v2-idea', `active element: ${initial.focused}`);
  check('mic button and paste link are on screen 1 only area', initial.mic && initial.micLabel === 'Speak your idea' && initial.paste && initial.micBeside && initial.screen.includes('simple-main--idea'));
  check('no disclosure before first use', !initial.disclosure);

  await page.locator('#simple-voice-mic').click();
  await page.locator('[data-testid="voice-live"]').waitFor({ timeout: 5000 });
  const listening = await page.evaluate(() => {
    const live = document.querySelector('[data-testid="voice-live"]');
    const mic = document.querySelector('#simple-voice-mic');
    const fake = window.__voiceFake?.instances?.at(-1);
    return {
      live: live?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      stop: Boolean(document.querySelector('#simple-voice-stop')),
      pressed: mic?.getAttribute('aria-pressed') ?? '',
      disclosure: document.querySelector('[data-testid="voice-disclosure"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      hide: Boolean(document.querySelector('#simple-voice-hide')),
      usedKey: window.localStorage.getItem('vortex.voice.used') ?? '',
      continuous: fake?.continuous,
      interimResults: fake?.interimResults,
      textarea: document.querySelector('#v2-idea')?.value ?? '',
    };
  });
  check('mic starts a clear Listening state with Stop', /Listening/.test(listening.live) && listening.stop && listening.pressed === 'true', `live: "${listening.live}"`);
  check('fake recognition requested interim continuous results', listening.continuous === true && listening.interimResults === true);
  check('first use shows audio path line and Do not use voice again', listening.hide && /browser's speech service may send audio to the browser maker's servers/.test(listening.disclosure) && /Do not use voice again/.test(listening.disclosure) && listening.usedKey === '1');
  check('transcript does not fill the box while listening', listening.textarea === '');

  await page.evaluate((text) => window.__voiceFake.instances.at(-1).emit(text, false), RAW);
  await page.waitForFunction((part) => document.querySelector('[data-testid="voice-live"] p')?.textContent?.includes(part), 'book cuts', { timeout: 5000 });
  const liveText = await page.locator('[data-testid="voice-live"] p').textContent();
  check('live transcript shows while listening', liveText?.includes('book cuts for my barber shop') === true, `live text: "${(liveText ?? '').trim().slice(0, 90)}"`);

  await page.locator('#simple-voice-stop').click();
  await page.locator('[data-testid="voice-cleaned"]').waitFor({ timeout: 5000 });
  const stopped = await page.evaluate(() => ({
    value: document.querySelector('#v2-idea')?.value ?? '',
    cleanedNote: document.querySelector('[data-testid="voice-cleaned"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    undo: Boolean(document.querySelector('#simple-voice-undo')),
    screen: Boolean(document.querySelector('.simple-cards')),
    ideaVisible: Boolean(document.querySelector('#v2-idea')),
    liveGone: !document.querySelector('[data-testid="voice-live"]'),
  }));
  check('Stop puts cleaned transcript into the idea box', stopped.value === CLEANED, `value: "${stopped.value}"`);
  check('filler words are removed and first letter is fixed', stopped.value === CLEANED && !/\b(?:um|uh|you know)\b/i.test(stopped.value) && /^[A-Z]/.test(stopped.value));
  check('Cleaned note appears with Undo', stopped.cleanedNote === 'CleanedUndo' || (stopped.cleanedNote.includes('Cleaned') && stopped.undo && stopped.cleanedNote.includes('Undo')), `note: "${stopped.cleanedNote}"`);
  check('stop never auto-sends and stays on screen 1', stopped.ideaVisible && !stopped.screen && stopped.liveGone);

  await page.locator('#simple-voice-undo').click();
  await page.waitForFunction((raw) => document.querySelector('#v2-idea')?.value === raw, RAW, { timeout: 5000 });
  const undone = await page.evaluate(() => ({
    value: document.querySelector('#v2-idea')?.value ?? '',
    cleanedNote: Boolean(document.querySelector('[data-testid="voice-cleaned"]')),
    screen: Boolean(document.querySelector('.simple-cards')),
  }));
  check('Undo restores the raw transcript without sending', undone.value === RAW && !undone.cleanedNote && !undone.screen, `raw restored: ${undone.value === RAW}`);

  const edited = `${RAW} Extra typed note.`;
  await page.locator('#v2-idea').fill(edited);
  const editable = await page.evaluate(() => ({
    value: document.querySelector('#v2-idea')?.value ?? '',
    disabled: Boolean(document.querySelector('#v2-idea')?.disabled),
    readOnly: Boolean(document.querySelector('#v2-idea')?.readOnly),
    screen: Boolean(document.querySelector('.simple-cards')),
  }));
  check('transcript stays editable before send', editable.value === edited && !editable.disabled && !editable.readOnly && !editable.screen);

  const afterVoice = await page.evaluate(async () => {
    const tasteReply = await fetch('/api/taste', { cache: 'no-store' });
    const taste = await tasteReply.json();
    const learnReply = await fetch('/api/skillopt', { cache: 'no-store' });
    const learn = await learnReply.json();
    return { tasteLines: taste?.taste?.lines?.length ?? -1, totalEvents: learn?.state?.totalEvents ?? -1 };
  });
  check('voice does not change taste or SkillOpt data', afterVoice.tasteLines === initial.tasteLines && afterVoice.totalEvents === initial.totalEvents, `taste ${initial.tasteLines}->${afterVoice.tasteLines}, events ${initial.totalEvents}->${afterVoice.totalEvents}`);

  // 2. Paste a transcript works as the same second path, no mic required.
  await page.locator('#simple-voice-paste').click();
  await page.locator('#simple-voice-paste-input').waitFor({ timeout: 5000 });
  await page.locator('#simple-voice-paste-input').fill(PASTE_RAW);
  await page.locator('#simple-voice-paste-use').click();
  await page.waitForFunction((expected) => document.querySelector('#v2-idea')?.value === expected && Boolean(document.querySelector('#simple-voice-undo')), PASTE_CLEANED, { timeout: 5000 });
  const pasted = await page.evaluate(() => ({
    value: document.querySelector('#v2-idea')?.value ?? '',
    note: document.querySelector('[data-testid="voice-cleaned"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    pasteClosed: !document.querySelector('[data-testid="voice-paste"]'),
    screen: Boolean(document.querySelector('.simple-cards')),
  }));
  check('paste transcript gets the same cleanup, note and no auto-send', pasted.value === PASTE_CLEANED && pasted.note.includes('Cleaned') && pasted.pasteClosed && !pasted.screen, `value: "${pasted.value}"`);
  await page.locator('#simple-voice-undo').click();
  await page.waitForFunction((raw) => document.querySelector('#v2-idea')?.value === raw, PASTE_RAW, { timeout: 5000 });
  check('paste path Undo restores pasted text', (await page.locator('#v2-idea').inputValue()) === PASTE_RAW);

  // 3. Hidden for good: choice is stored locally, survives reload, and the mic stays hidden.
  await page.locator('#simple-voice-hide').click();
  await page.waitForFunction(() => !document.querySelector('#simple-voice-mic'), null, { timeout: 5000 });
  const hidden = await page.evaluate(() => ({
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    disclosure: Boolean(document.querySelector('[data-testid="voice-disclosure"]')),
    key: window.localStorage.getItem('vortex.voice.hidden') ?? '',
    paste: Boolean(document.querySelector('#simple-voice-paste')),
  }));
  check('Do not use voice again hides the mic and stores the choice', !hidden.mic && !hidden.disclosure && hidden.key === '1' && hidden.paste);
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#v2-idea').waitFor({ timeout: 10000 });
  const reloaded = await page.evaluate(() => ({
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    key: window.localStorage.getItem('vortex.voice.hidden') ?? '',
    focused: document.activeElement?.id ?? '',
    paste: Boolean(document.querySelector('#simple-voice-paste')),
  }));
  await page.locator('#v2-idea').fill('A typed idea still works after hiding voice.');
  const typedAfterHidden = await page.locator('#v2-idea').inputValue();
  check('hidden choice lasts after reload and typing still works', !reloaded.mic && reloaded.key === '1' && reloaded.focused === 'v2-idea' && reloaded.paste && typedAfterHidden === 'A typed idea still works after hiding voice.');

  // 4. Voice UI is screen 1 only.
  await page.locator('#simple-continue').click();
  await page.locator('.simple-cards .v2-card').first().waitFor({ timeout: 15000 });
  const screen2Voice = await page.evaluate(() => ({
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    area: Boolean(document.querySelector('[data-testid="voice-area"]')),
    cards: document.querySelectorAll('.simple-cards .v2-card').length,
  }));
  check('voice UI is not on screen 2', !screen2Voice.mic && !screen2Voice.area && screen2Voice.cards === 6);
  await context.close();
}

// 5. Unsupported browser: no SpeechRecognition, no broken button, plain line, typing and paste still work.
{
  const { context, page } = await openVoicePage('unsupported', 'off');
  const state = await page.evaluate(() => ({
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    unsupported: document.querySelector('[data-testid="voice-unsupported"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    paste: Boolean(document.querySelector('#simple-voice-paste')),
    focused: document.activeElement?.id ?? '',
    hasCtor: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
  }));
  await page.locator('#v2-idea').fill('A notes app for a small team.');
  const typed = await page.locator('#v2-idea').inputValue();
  check('unsupported browser hides the mic with one plain line', !state.mic && !state.hasCtor && /Typing works\. The mic is off because this browser has no speech recognition\./.test(state.unsupported), `line: "${state.unsupported}"`);
  check('unsupported browser keeps typing focused and paste available', state.focused === 'v2-idea' && state.paste && typed === 'A notes app for a small team.');
  await page.locator('#simple-voice-paste').click();
  await page.locator('#simple-voice-paste-input').fill(PASTE_RAW);
  await page.locator('#simple-voice-paste-use').click();
  await page.waitForFunction((expected) => document.querySelector('#v2-idea')?.value === expected && Boolean(document.querySelector('#simple-voice-undo')), PASTE_CLEANED, { timeout: 5000 });
  check('paste transcript works with no microphone support', (await page.locator('#v2-idea').inputValue()) === PASTE_CLEANED && Boolean(await page.locator('#simple-voice-undo').count()));
  await context.close();
}

// 6. Denied microphone: plain line, mic off, no transcript, typing still works.
{
  const { context, page } = await openVoicePage('denied', 'fake');
  await page.locator('#simple-voice-mic').click();
  await page.locator('[data-testid="voice-live"]').waitFor({ timeout: 5000 });
  await page.evaluate(() => window.__voiceFake.instances.at(-1).fail('not-allowed'));
  await page.locator('[data-testid="voice-denied"]').waitFor({ timeout: 5000 });
  const denied = await page.evaluate(() => ({
    mic: Boolean(document.querySelector('#simple-voice-mic')),
    line: document.querySelector('[data-testid="voice-denied"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    live: Boolean(document.querySelector('[data-testid="voice-live"]')),
    value: document.querySelector('#v2-idea')?.value ?? '',
    cleaned: Boolean(document.querySelector('[data-testid="voice-cleaned"]')),
    paste: Boolean(document.querySelector('#simple-voice-paste')),
  }));
  await page.locator('#v2-idea').fill('Typing after a denied microphone works.');
  const typed = await page.locator('#v2-idea').inputValue();
  check('denied mic hides the mic with one plain line', !denied.mic && /Typing works\. The mic is off because microphone access was denied\./.test(denied.line), `line: "${denied.line}"`);
  check('denied mic does not fill text or show a broken live state', !denied.live && denied.value === '' && !denied.cleaned && denied.paste);
  check('typing still works after denied mic', typed === 'Typing after a denied microphone works.');
  await context.close();
}

await browser.close();
const failed = checks.filter((item) => !item.ok);
console.log('');
console.log(`Voice eval checks: ${checks.length - failed.length} of ${checks.length} passed.`);
if (consoleErrors.length > 0) {
  console.log(`Console errors: ${consoleErrors.length}`);
  consoleErrors.forEach((line) => console.log(`  ${line}`));
} else {
  console.log('Console errors: 0');
}
if (failed.length > 0) {
  console.log('Failed checks:');
  failed.forEach((item) => console.log(`  ${item.label}${item.detail ? ` | ${item.detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('All checks used a fake recognition object. A real microphone was not tested.');
}
