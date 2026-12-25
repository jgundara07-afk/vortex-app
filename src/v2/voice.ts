/**
 * V9 voice input helpers. Browser recognition is optional, local only and never required for typing.
 * No audio is stored and no voice choice changes taste or ranking.
 */
export const VOICE_HIDDEN_KEY = 'vortex.voice.hidden';
export const VOICE_USED_KEY = 'vortex.voice.used';

export interface VoiceRecognitionAlternative {
  transcript: string;
  confidence?: number;
}

export interface VoiceRecognitionResult {
  isFinal: boolean;
  0: VoiceRecognitionAlternative;
  length: number;
}

export interface VoiceRecognitionResultList {
  length: number;
  [index: number]: VoiceRecognitionResult;
}

export interface VoiceRecognitionEvent extends Event {
  resultIndex: number;
  results: VoiceRecognitionResultList;
}

export interface VoiceRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

export interface VoiceRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: VoiceRecognitionEvent) => void) | null;
  onerror: ((event: VoiceRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export type VoiceRecognitionCtor = new () => VoiceRecognitionLike;

export function getSpeechRecognitionCtor(): VoiceRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as {
    SpeechRecognition?: VoiceRecognitionCtor;
    webkitSpeechRecognition?: VoiceRecognitionCtor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string, value: boolean): void {
  try {
    if (value) window.localStorage.setItem(key, '1');
    else window.localStorage.removeItem(key);
  } catch {
    // Local storage can be blocked. The in-memory state still applies for this session.
  }
}

export function readVoiceHidden(): boolean {
  if (typeof window === 'undefined') return false;
  return readFlag(VOICE_HIDDEN_KEY);
}

export function readVoiceUsed(): boolean {
  if (typeof window === 'undefined') return false;
  return readFlag(VOICE_USED_KEY);
}

export function saveVoiceHidden(): void {
  if (typeof window !== 'undefined') writeFlag(VOICE_HIDDEN_KEY, true);
}

export function saveVoiceUsed(): void {
  if (typeof window !== 'undefined') writeFlag(VOICE_USED_KEY, true);
}

const FILLER_WORDS = /\b(?:um+|uh+|er+m?|ah+|h+m+|mm+|you know)\b/gi;

/**
 * Small transcript cleanup: remove clear filler words, tidy spaces and punctuation, and fix casing.
 * It keeps the speaker's words and never rewrites meaning.
 */
export function cleanupTranscript(input: string): string {
  let text = String(input ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  let previous = '';
  while (previous !== text) {
    previous = text;
    text = text.replace(FILLER_WORDS, ' ');
  }
  text = text
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;])(?:\s*[,;])+/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,;:]+/, '')
    .trim();
  if (!text || !/[A-Za-z0-9]/.test(text)) return '';
  text = text.replace(/^([^A-Za-z0-9]*)([a-z])/, (_match, prefix: string, letter: string) => `${prefix}${letter.toUpperCase()}`);
  text = text.replace(/\bi\b/g, 'I');
  return text;
}
