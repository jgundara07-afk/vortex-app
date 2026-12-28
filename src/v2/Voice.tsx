import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Mic } from 'lucide-react';
import { cleanupTranscript, mergeTranscript, saveVoiceUsed } from './voice.ts';
import {
  LOCAL_VOICE_LABEL,
  LOCAL_VOICE_UNAVAILABLE,
  PERMISSION_LABEL,
  getLocalSpeechBridge,
  getLocalSpeechStatus,
  requestLocalMicrophone,
  stopStream,
  transcribeWithBridge,
} from './localVoice.ts';

const READY_NOTE = 'Words are in the field. Check them, then go on when you are ready.';

type VoicePhase = 'idle' | 'permission' | 'listening' | 'processing';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = () => {
        const value = String(reader.result ?? '');
        resolve(value.includes(',') ? value.slice(value.indexOf(',') + 1) : value);
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    } catch {
      resolve('');
    }
  });
}

export interface VoiceDictation {
  phase: VoicePhase;
  note: string;
  fallbackOpen: boolean;
  pasteText: string;
  setPasteText: (text: string) => void;
  toggle: () => void;
  allow: () => void;
  stop: () => void;
  openFallback: () => void;
  closeFallback: () => void;
  closePermission: () => void;
  applyPaste: () => void;
}

/**
 * Local-only dictation into the text field the person is editing.
 * No browser SpeechRecognition and no cloud speech service are used. A local desktop bridge is optional.
 * Typing and paste always work, and the person always checks the words before going on.
 */
export function useVoiceDictation(value: string, onChange: (next: string) => void): VoiceDictation {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [note, setNote] = useState('');
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const aliveRef = useRef(true);
  const valueRef = useRef(value);
  const changeRef = useRef(onChange);
  valueRef.current = value;
  changeRef.current = onChange;

  const releaseStream = useCallback(() => {
    stopStream(streamRef.current);
    streamRef.current = null;
  }, []);

  // Leaving the screen stops the microphone and any recorder. Words already in the field stay.
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.ondataavailable = null;
        recorder.onerror = null;
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          // The recorder may already be stopped.
        }
      }
      recorderRef.current = null;
      releaseStream();
    };
  }, [releaseStream]);

  const openFallback = useCallback(() => {
    setPhase('idle');
    setFallbackOpen(true);
  }, []);

  const closeFallback = useCallback(() => setFallbackOpen(false), []);

  const closePermission = useCallback(() => {
    setPhase('idle');
    setNote('');
  }, []);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      releaseStream();
      setPhase('idle');
      return;
    }
    setPhase('processing');
    setNote('Transcribing locally…');
    try {
      recorder.stop();
    } catch {
      releaseStream();
      recorderRef.current = null;
      setPhase('idle');
      setFallbackOpen(true);
      setNote('The local recorder could not stop. Type or paste your words instead.');
    }
  }, [releaseStream]);

  const allow = useCallback(async () => {
    setPhase('processing');
    setNote('Checking microphone permission…');
    const mic = await requestLocalMicrophone();
    if (!aliveRef.current) {
      if (mic.ok) stopStream(mic.stream);
      return;
    }
    if (!mic.ok) {
      setPhase('idle');
      setFallbackOpen(true);
      setNote(mic.note);
      return;
    }
    streamRef.current = mic.stream;
    const bridge = getLocalSpeechBridge();
    const status = await getLocalSpeechStatus(bridge);
    if (!aliveRef.current) {
      releaseStream();
      return;
    }
    if (!status.available) {
      releaseStream();
      setPhase('idle');
      setFallbackOpen(true);
      setNote(LOCAL_VOICE_UNAVAILABLE);
      return;
    }
    if (!bridge || typeof bridge.transcribe !== 'function' || typeof MediaRecorder === 'undefined') {
      releaseStream();
      setPhase('idle');
      setFallbackOpen(true);
      setNote('This local speech model cannot record in this window. Type or paste your words instead.');
      return;
    }
    try {
      const recorder = new MediaRecorder(mic.stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        recorderRef.current = null;
        releaseStream();
        if (!aliveRef.current) return;
        setPhase('idle');
        setFallbackOpen(true);
        setNote('The local recorder failed. Type or paste your words instead.');
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];
        recorderRef.current = null;
        releaseStream();
        const base64 = await blobToBase64(blob);
        const result = await transcribeWithBridge(bridge, base64, blob.type || 'audio/webm');
        if (!aliveRef.current) return;
        setPhase('idle');
        if (result.ok && result.text) {
          changeRef.current(mergeTranscript(valueRef.current, result.text));
          saveVoiceUsed();
          setNote(READY_NOTE);
        } else {
          setFallbackOpen(true);
          setNote(result.error || 'The local speech model could not transcribe that. Type or paste your words instead.');
        }
      };
      recorder.start();
      setPhase('listening');
      setNote('Recording locally. Press Stop when you are done.');
    } catch {
      recorderRef.current = null;
      releaseStream();
      setPhase('idle');
      setFallbackOpen(true);
      setNote('The local recorder could not start. Type or paste your words instead.');
    }
  }, [releaseStream]);

  const toggle = useCallback(() => {
    if (phase === 'permission') {
      closePermission();
      return;
    }
    if (phase === 'processing') return;
    if (phase === 'listening') {
      stop();
      return;
    }
    setNote('');
    setPhase('permission');
  }, [closePermission, phase, stop]);

  const applyPaste = useCallback(() => {
    const raw = pasteText;
    if (!cleanupTranscript(raw)) {
      setNote('Type or paste your words first, then press Use these words.');
      return;
    }
    changeRef.current(mergeTranscript(valueRef.current, raw));
    saveVoiceUsed();
    setPasteText('');
    setFallbackOpen(false);
    setNote(READY_NOTE);
  }, [pasteText]);

  return { phase, note, fallbackOpen, pasteText, setPasteText, toggle, allow, stop, openFallback, closeFallback, closePermission, applyPaste };
}

interface VoiceFieldProps {
  id: string;
  className: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  ariaLabel?: string;
  /** Enter without Shift moves on. It is ignored while voice is in use. */
  onEnter?: () => void;
  wrapperClassName?: string;
  fieldRef?: RefObject<HTMLTextAreaElement>;
}

/** The dump-first text field: optional local voice, always working typing and paste fallback. */
export function VoiceField({ id, className, value, onChange, placeholder, rows = 3, ariaLabel, onEnter, wrapperClassName = '', fieldRef }: VoiceFieldProps) {
  const voice = useVoiceDictation(value, onChange);
  const listening = voice.phase === 'listening';
  const busy = voice.phase === 'processing';
  const buttonLabel = listening ? 'Stop' : busy ? 'Working…' : voice.phase === 'permission' ? 'Cancel' : 'Speak locally';
  const buttonAria = listening ? 'Stop local voice input' : busy ? 'Local voice is working' : voice.phase === 'permission' ? 'Cancel microphone permission' : 'Speak locally';
  return (
    <>
      <div className={`s0-voice-field ${wrapperClassName}`.trim()}>
        <textarea
          id={id}
          ref={fieldRef}
          className={className}
          value={value}
          rows={rows}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey) return;
            event.preventDefault();
            if (voice.phase !== 'idle') return; // Never advance while permission, recording or transcription is open.
            onEnter?.();
          }}
        />
        <button
          type="button"
          id={`${id}-mic`}
          className={`s0-mic${listening ? ' is-on' : ''}`}
          onClick={voice.toggle}
          disabled={busy}
          aria-pressed={listening}
          aria-expanded={voice.phase === 'permission'}
          aria-label={buttonAria}
        >
          <Mic size={16} strokeWidth={1.6} aria-hidden="true" />
          <span>{buttonLabel}</span>
        </button>
      </div>
      <p className="s0-voice-note s0-voice-local-label" data-testid="voice-local-label">
        {LOCAL_VOICE_LABEL} Typing and paste always work.
      </p>
      {voice.phase === 'permission' && (
        <div className="s0-voice-permission" data-testid="voice-permission">
          <p className="s0-meta">Local voice needs permission</p>
          <p className="s0-voice-note">{PERMISSION_LABEL}</p>
          <div className="s0-voice-fallback__actions">
            <button type="button" id={`${id}-allow`} className="s0-btn s0-btn--ghost s0-btn--sm" onClick={voice.allow}>Allow microphone</button>
            <button type="button" id={`${id}-permission-type`} className="s0-btn s0-btn--text s0-btn--sm" onClick={voice.openFallback}>Type or paste instead</button>
          </div>
        </div>
      )}
      <div className="s0-voice-row">
        {voice.note && <p className="s0-voice-note" role="status" data-testid="voice-note">{voice.note}</p>}
        {!voice.fallbackOpen && (
          <button type="button" id={`${id}-type-instead`} className="s0-btn s0-btn--text s0-btn--sm" onClick={voice.openFallback}>Paste or type instead</button>
        )}
      </div>
      {voice.fallbackOpen && (
        <div className="s0-voice-fallback" data-testid="voice-fallback">
          <label className="s0-meta" htmlFor={`${id}-paste`}>Type or paste your words here</label>
          <textarea
            id={`${id}-paste`}
            className="s0-answer s0-voice-paste"
            rows={2}
            value={voice.pasteText}
            placeholder="Type or paste words you dictated in another app. You can also edit the field above directly."
            onChange={(event) => voice.setPasteText(event.target.value)}
          />
          <div className="s0-voice-fallback__actions">
            <button type="button" id={`${id}-paste-use`} className="s0-btn s0-btn--ghost s0-btn--sm" onClick={voice.applyPaste} disabled={!voice.pasteText.trim()}>Use these words</button>
            <button type="button" id={`${id}-fallback-close`} className="s0-btn s0-btn--text s0-btn--sm" onClick={voice.closeFallback}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
