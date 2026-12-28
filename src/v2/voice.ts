/**
 * Legacy V9 voice helpers kept for old imports.
 * Browser SpeechRecognition is disabled because it may use a cloud speech service.
 * The active VoiceField uses src/v2/localVoice.ts only: local engine or typed/paste fallback.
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

export const VOICE_LANG = 'en-US';

/** True when this browser offers speech recognition. Typing and paste always work either way. */
export function supportsVoice(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface VoiceErrorNote {
  /** Plain words for the person. Empty when nothing needs to be said. */
  note: string;
  /** True when the mic cannot be used, so the paste fallback should stay open. */
  blocked: boolean;
}

/** Plain words for a speech error. No technical terms in front of a beginner. */
export function voiceErrorNote(error: string): VoiceErrorNote {
  switch (String(error || '')) {
    case 'not-allowed':
    case 'service-not-allowed':
      return { note: 'Microphone access is blocked here. Paste your words instead.', blocked: true };
    case 'audio-capture':
      return { note: 'No microphone was found. Paste your words instead.', blocked: true };
    case 'network':
      return { note: 'Voice needs a connection here. Paste your words instead.', blocked: true };
    case 'language-not-supported':
      return { note: 'Voice is not available in this language here. Paste your words instead.', blocked: true };
    case 'aborted':
      return { note: '', blocked: false };
    case 'no-speech':
      return { note: 'I did not hear anything. Try again, or paste your words.', blocked: false };
    default:
      return { note: 'Voice could not start. Paste your words instead.', blocked: true };
  }
}

/**
 * Adds spoken words after the text already in the field. It never changes the words that are there,
 * and it only removes filler words from the new speech. The result is an editable transcript.
 */
export function mergeTranscript(base: string, spoken: string): string {
  const head = String(base ?? '').replace(/\s+$/, '');
  let tail = cleanupTranscript(spoken);
  if (!tail) return head;
  if (!head) return tail;
  // A continuation after an unfinished sentence starts in lower case ("planner for two").
  if (!/[.!?]$/.test(head) && !/^I\b/.test(tail)) tail = `${tail.charAt(0).toLowerCase()}${tail.slice(1)}`;
  return `${head} ${tail}`;
}

export function getSpeechRecognitionCtor(): VoiceRecognitionCtor | null {
  // Browser SpeechRecognition is disabled on purpose: it may send audio to a browser maker's cloud service.
  // Use src/v2/localVoice.ts and the local-only VoiceField instead; typing and paste always work.
  return null;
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
    .replace(/([.!?])\s*,+/g, '$1')
    .replace(/([,;])(?:\s*[,;])+/g, '$1')
    .replace(/\b(should|would|could|can|will|want|wants|need|needs|like|likes|have|to|and|but|or|that|i|we|they|you|please)\s*,\s*/gi, (_match, word: string) => `${word.toLowerCase() === 'i' ? 'I' : word} `)
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,;:]+/, '')
    .trim();
  if (!text || !/[A-Za-z0-9]/.test(text)) return '';
  text = text.replace(/^([^A-Za-z0-9]*)([a-z])/, (_match, prefix: string, letter: string) => `${prefix}${letter.toUpperCase()}`);
  text = text.replace(/([.!?]\s+)([a-z])/g, (_match, gap: string, letter: string) => `${gap}${letter.toUpperCase()}`);
  text = text.replace(/\bi\b/g, 'I');
  return text;
}
