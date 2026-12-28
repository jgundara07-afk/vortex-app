import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  LOCAL_VOICE_LABEL,
  LOCAL_VOICE_UNAVAILABLE,
  getLocalSpeechStatus,
  requestLocalMicrophone,
  stopStream,
  supportsVoice,
  transcribeWithBridge,
  type LocalSpeechBridge,
} from '../../src/v2/localVoice.ts';

function fakeStream() {
  let stopped = 0;
  const stream = {
    getTracks: () => [{ stop: () => { stopped += 1; } }],
  } as unknown as MediaStream;
  return { stream, stopped: () => stopped };
}

describe('Gate 6 voice: local-only speech interface and typed fallback', () => {
  it('labels the path as local and reports no model without a desktop bridge', async () => {
    expect(LOCAL_VOICE_LABEL).toContain('Audio stays on this computer');
    expect(LOCAL_VOICE_LABEL).toContain('No cloud speech service');
    expect(LOCAL_VOICE_LABEL).toContain('no keys');
    expect(supportsVoice()).toBe(false);
    const status = await getLocalSpeechStatus(null);
    expect(status.available).toBe(false);
    expect(status.engine).toBe('none');
    expect(status.detail).toBe(LOCAL_VOICE_UNAVAILABLE);
  });

  it('accepts an available local bridge and safe-fails a broken status call', async () => {
    const ready: LocalSpeechBridge = {
      status: async () => ({ available: true, engine: 'local-whisper', detail: 'Local model ready on this computer.' }),
    };
    const status = await getLocalSpeechStatus(ready);
    expect(status.available).toBe(true);
    expect(status.engine).toBe('local-whisper');
    expect(status.detail).toBe('Local model ready on this computer.');

    const unavailable: LocalSpeechBridge = { status: async () => ({ available: false, engine: 'none', detail: 'No model folder found.' }) };
    expect((await getLocalSpeechStatus(unavailable)).detail).toBe('No model folder found.');

    const broken: LocalSpeechBridge = { status: async () => { throw new Error('offline'); } };
    const brokenStatus = await getLocalSpeechStatus(broken);
    expect(brokenStatus.available).toBe(false);
    expect(brokenStatus.detail).toMatch(/Type or paste your words instead/i);
  });

  it('requests microphone permission only through the explicit helper and maps errors to plain notes', async () => {
    const missing = await requestLocalMicrophone({ mediaDevices: null });
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.error).toBe('unavailable');
      expect(missing.note).toMatch(/Type or paste your words instead/i);
    }

    const denied = await requestLocalMicrophone({
      mediaDevices: { getUserMedia: async () => { throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); } },
    });
    expect(denied.ok).toBe(false);
    if (!denied.ok) {
      expect(denied.error).toBe('denied');
      expect(denied.note).toBe('Microphone permission was not allowed. Type or paste your words instead.');
    }

    const notFound = await requestLocalMicrophone({
      mediaDevices: { getUserMedia: async () => { throw Object.assign(new Error('no'), { name: 'NotFoundError' }); } },
    });
    expect(notFound.ok).toBe(false);
    if (!notFound.ok) expect(notFound.note).toContain('No microphone was found');

    const fake = fakeStream();
    const ok = await requestLocalMicrophone({ mediaDevices: { getUserMedia: async () => fake.stream } });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      stopStream(ok.stream);
      expect(fake.stopped()).toBe(1);
    }
    stopStream(null);
  });

  it('sends recorded audio only through a local bridge and never invents a transcript', async () => {
    expect((await transcribeWithBridge(null, 'AAAA', 'audio/webm')).ok).toBe(false);
    const noTranscribe: LocalSpeechBridge = { status: async () => ({ available: false, engine: 'none', detail: '' }) };
    expect((await transcribeWithBridge(noTranscribe, 'AAAA', 'audio/webm')).error).toBe(LOCAL_VOICE_UNAVAILABLE);
    expect((await transcribeWithBridge({ ...noTranscribe, transcribe: async () => ({ ok: true, text: 'hello' }) }, '', 'audio/webm')).ok).toBe(false);
    expect((await transcribeWithBridge({ ...noTranscribe, transcribe: async () => ({ ok: false, error: 'model failed' }) }, 'AAAA', 'audio/webm')).error).toBe('model failed');
    expect((await transcribeWithBridge({ ...noTranscribe, transcribe: async () => ({ ok: true, text: '   ' }) }, 'AAAA', 'audio/webm')).ok).toBe(false);
    const good = await transcribeWithBridge({ ...noTranscribe, transcribe: async () => ({ ok: true, text: 'a local transcript' }) }, 'AAAA', 'audio/webm');
    expect(good).toEqual({ ok: true, text: 'a local transcript' });
  });

  it('has no cloud speech or network path in the active voice code', () => {
    const root = process.cwd();
    const local = readFileSync(join(root, 'src', 'v2', 'localVoice.ts'), 'utf8');
    const activeUi = readFileSync(join(root, 'src', 'v2', 'Voice.tsx'), 'utf8');
    const legacy = readFileSync(join(root, 'src', 'v2', 'voice.ts'), 'utf8');
    expect(local).not.toMatch(/\bfetch\s*\(|https?:\/\/|new\s+SpeechRecognition|webkitSpeechRecognition|getSpeechRecognitionCtor|api[_-]?key|Authorization/i);
    expect(activeUi).not.toMatch(/webkitSpeechRecognition|new\s+SpeechRecognition|SpeechRecognition\s*\(|\bfetch\s*\(|https?:\/\//);
    expect(activeUi).toContain('voice-local-label');
    expect(activeUi).toContain('voice-permission');
    expect(activeUi).toContain('voice-fallback');
    expect(activeUi).toContain('Typing and paste always work');
    // Legacy browser recognition is disabled so old code cannot reach a cloud speech service.
    const ctor = legacy.match(/export function getSpeechRecognitionCtor[\s\S]*?\n}/)?.[0] ?? '';
    expect(ctor).toContain('return null;');
    expect(ctor).not.toContain('webkitSpeechRecognition;');
  });
});
