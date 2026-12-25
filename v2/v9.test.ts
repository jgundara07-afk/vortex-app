import { describe, expect, it } from 'vitest';
import { cleanupTranscript, getSpeechRecognitionCtor, readVoiceHidden, readVoiceUsed, saveVoiceHidden, saveVoiceUsed } from '../../src/v2/voice.ts';

describe('v9 voice input: transcript cleanup and local choice helpers', () => {
  it('strips clear filler words, fixes casing and keeps the speaker words', () => {
    const raw = 'um, uh, so i want to build a booking page for my barber shop, you know, for clients.';
    expect(cleanupTranscript(raw)).toBe('So I want to build a booking page for my barber shop, for clients.');
    expect(cleanupTranscript('  UH   i need a simple shop  ')).toBe('I need a simple shop');
    expect(cleanupTranscript('hmm ... um ...')).toBe('');
    expect(cleanupTranscript('')).toBe('');
    expect(cleanupTranscript('uh')).toBe('');
  });

  it('does not remove filler fragments inside real words and does not rewrite meaning', () => {
    const raw = 'A music app with playlists for independent artists and their bands.';
    expect(cleanupTranscript(raw)).toBe(raw);
    expect(cleanupTranscript('um, a cooking timer that helps my mother.')).toBe('A cooking timer that helps my mother.');
    expect(cleanupTranscript('A shower timer for my brother.')).toBe('A shower timer for my brother.');
  });

  it('reads and writes the local voice choice safely when browser storage is missing', () => {
    expect(getSpeechRecognitionCtor()).toBe(null);
    expect(readVoiceHidden()).toBe(false);
    expect(readVoiceUsed()).toBe(false);
    saveVoiceUsed();
    saveVoiceHidden();
    expect(readVoiceUsed()).toBe(false);
    expect(readVoiceHidden()).toBe(false);
  });
});
