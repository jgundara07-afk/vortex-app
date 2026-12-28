// Local-only speech-to-text interface for the dump-first fields.
// No cloud speech service, no SpeechRecognition, no keys, no network calls.
// A local model is optional and supplied by a desktop bridge; when it is absent, typing and paste always work.
export const LOCAL_VOICE_LABEL = 'Local speech-to-text. Audio stays on this computer. No cloud speech service, no keys.';
export const LOCAL_VOICE_UNAVAILABLE = 'No local speech model is installed here. Type or paste your words instead.';
export const PERMISSION_LABEL = 'Local voice needs microphone permission. Audio is processed only on this computer. Type or paste instead if you prefer.';
export const LOCAL_VOICE_READY_NOTE = 'Local speech model is ready. Press Allow microphone, speak, then press Stop. Check the words before you go on.';

export interface LocalSpeechStatus {
  available: boolean;
  engine: string;
  detail: string;
}

export interface LocalTranscribeResult {
  ok: boolean;
  text?: string;
  error?: string;
}

export interface LocalSpeechBridge {
  status: () => Promise<LocalSpeechStatus>;
  transcribe?: (input: { audioBase64: string; mimeType: string }) => Promise<LocalTranscribeResult>;
}

type DesktopWithLocalSpeech = Window & {
  vortexDesktop?: {
    localSpeech?: unknown;
  };
};

/** Returns an optional local desktop bridge only. There is no browser or cloud engine here. */
export function getLocalSpeechBridge(): LocalSpeechBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as DesktopWithLocalSpeech).vortexDesktop?.localSpeech;
  if (!candidate || typeof candidate !== 'object') return null;
  const bridge = candidate as Partial<LocalSpeechBridge>;
  if (typeof bridge.status !== 'function') return null;
  return bridge as LocalSpeechBridge;
}

/** True only when a local desktop bridge exists. It does not claim a model is installed. */
export function supportsVoice(): boolean {
  return getLocalSpeechBridge() !== null;
}

export async function getLocalSpeechStatus(bridge: LocalSpeechBridge | null = getLocalSpeechBridge()): Promise<LocalSpeechStatus> {
  if (!bridge) return { available: false, engine: 'none', detail: LOCAL_VOICE_UNAVAILABLE };
  try {
    const status = await bridge.status();
    if (status && status.available === true) {
      return {
        available: true,
        engine: String(status.engine || 'local'),
        detail: String(status.detail || LOCAL_VOICE_READY_NOTE),
      };
    }
    return {
      available: false,
      engine: String(status?.engine || 'none'),
      detail: String(status?.detail || LOCAL_VOICE_UNAVAILABLE),
    };
  } catch {
    return { available: false, engine: 'none', detail: 'The local speech model could not be checked. Type or paste your words instead.' };
  }
}

export interface MicrophoneDevicesLike {
  getUserMedia?: (constraints: { audio: true }) => Promise<MediaStream>;
}

export interface MicrophoneDeps {
  mediaDevices?: MicrophoneDevicesLike | null;
}

export type MicrophoneResult =
  | { ok: true; stream: MediaStream }
  | { ok: false; error: 'denied' | 'unavailable' | 'blocked' | 'other'; note: string };

/** Asks for microphone permission only when called from an explicit user action. */
export async function requestLocalMicrophone(deps?: MicrophoneDeps): Promise<MicrophoneResult> {
  const devices = deps && 'mediaDevices' in deps
    ? deps.mediaDevices
    : (typeof navigator !== 'undefined' ? (navigator.mediaDevices as unknown as MicrophoneDevicesLike | undefined) : undefined);
  if (!devices || typeof devices.getUserMedia !== 'function') {
    return { ok: false, error: 'unavailable', note: 'Microphone access is not available here. Type or paste your words instead.' };
  }
  try {
    const stream = await devices.getUserMedia({ audio: true });
    if (!stream) return { ok: false, error: 'unavailable', note: 'No microphone was found. Type or paste your words instead.' };
    return { ok: true, stream };
  } catch (error) {
    const name = (error as { name?: string } | null)?.name ?? '';
    if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
      return { ok: false, error: 'denied', note: 'Microphone permission was not allowed. Type or paste your words instead.' };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
      return { ok: false, error: 'unavailable', note: 'No microphone was found. Type or paste your words instead.' };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
      return { ok: false, error: 'blocked', note: 'The microphone is busy or blocked. Type or paste your words instead.' };
    }
    return { ok: false, error: 'other', note: 'The microphone could not start. Type or paste your words instead.' };
  }
}

/** Stops every track on a microphone stream. Safe to call with null. */
export function stopStream(stream: { getTracks?: () => Array<{ stop?: () => void }> } | null | undefined): void {
  try {
    const tracks = stream?.getTracks?.() ?? [];
    tracks.forEach((track) => {
      try {
        track.stop?.();
      } catch {
        // The track may already be stopped.
      }
    });
  } catch {
    // Nothing to stop.
  }
}

/** Sends recorded audio only to the local bridge, never to a network endpoint. */
export async function transcribeWithBridge(
  bridge: LocalSpeechBridge | null,
  audioBase64: string,
  mimeType: string,
): Promise<LocalTranscribeResult> {
  if (!bridge || typeof bridge.transcribe !== 'function') {
    return { ok: false, error: LOCAL_VOICE_UNAVAILABLE };
  }
  if (!audioBase64) {
    return { ok: false, error: 'No audio was recorded. Type or paste your words instead.' };
  }
  try {
    const result = await bridge.transcribe({ audioBase64, mimeType });
    if (!result || !result.ok) {
      return { ok: false, error: String(result?.error || 'The local speech model could not transcribe that. Type or paste your words instead.') };
    }
    const text = String(result.text ?? '').trim();
    if (!text) return { ok: false, error: 'The local speech model heard no words. Type or paste your words instead.' };
    return { ok: true, text };
  } catch {
    return { ok: false, error: 'The local speech model could not run. Type or paste your words instead.' };
  }
}
