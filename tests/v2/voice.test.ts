import { describe, expect, it } from 'vitest';
import { cleanupTranscript, getSpeechRecognitionCtor, mergeTranscript, supportsVoice, voiceErrorNote } from '../../src/v2/voice.ts';

describe('voice dictation helpers: editable transcript and paste fallback', () => {
  it('cleans a messy spoken transcript but keeps the speaker words', () => {
    const raw = 'so, um, i want to build a booking page for my barber shop. uh, clients should, you know, pick a time and i get a text.';
    expect(cleanupTranscript(raw)).toBe('So, I want to build a booking page for my barber shop. Clients should pick a time and I get a text.');
  });

  it('puts spoken words after the text already in the field and leaves that text alone', () => {
    expect(mergeTranscript('', 'um, a weekly meal planner for two')).toBe('A weekly meal planner for two');
    expect(mergeTranscript('a weekly meal planner', 'uh, for two people, you know, with a shopping list')).toBe('a weekly meal planner for two people, with a shopping list');
    expect(mergeTranscript('Build a barber booking app.', 'and, uh, a reminder text')).toBe('Build a barber booking app. And a reminder text');
    expect(cleanupTranscript('i want, uh, my clients to get a text')).toBe('I want my clients to get a text');
    expect(mergeTranscript('Keep my words', 'um, uh,')).toBe('Keep my words');
    expect(mergeTranscript('Keep my words', 'I want a simple list')).toBe('Keep my words I want a simple list');
  });

  it('gives a plain note for each mic problem and tells when the paste fallback should stay open', () => {
    for (const error of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported', 'something-else']) {
      const plain = voiceErrorNote(error);
      expect(plain.blocked).toBe(true);
      expect(plain.note).toMatch(/paste your words/i);
      expect(plain.note).not.toMatch(/speech|API|error|code/i);
    }
    const quiet = voiceErrorNote('no-speech');
    expect(quiet.blocked).toBe(false);
    expect(quiet.note).toMatch(/did not hear/i);
    expect(voiceErrorNote('aborted').note).toBe('');
  });

  it('reports no mic support in a plain Node test environment and disables browser speech recognition', () => {
    expect(supportsVoice()).toBe(false);
    const scope = globalThis as unknown as { window?: unknown };
    const before = scope.window;
    scope.window = { SpeechRecognition: class FakeRecognition {}, webkitSpeechRecognition: class FakeRecognition {} };
    expect(getSpeechRecognitionCtor()).toBeNull();
    expect(supportsVoice()).toBe(false);
    if (before === undefined) delete scope.window;
    else scope.window = before;
  });
});
