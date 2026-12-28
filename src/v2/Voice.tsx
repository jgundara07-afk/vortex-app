import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Mic } from 'lucide-react';
import {
  VOICE_LANG,
  cleanupTranscript,
  getSpeechRecognitionCtor,
  mergeTranscript,
  saveVoiceUsed,
  supportsVoice,
  voiceErrorNote,
  type VoiceRecognitionLike,
} from './voice.ts';

function clearStartTimer(ref: { current: ReturnType<typeof setTimeout> | null }): void {
  if (ref.current !== null) {
    clearTimeout(ref.current);
    ref.current = null;
  }
}

const MIC_UNAVAILABLE_NOTE = 'Mic is not available here. Type your words, or paste words you dictated in another app.';
const READY_NOTE = 'Words are in the field. Check them, then go on when you are ready.';

export interface VoiceDictation {
  supported: boolean;
  listening: boolean;
  note: string;
  fallbackOpen: boolean;
  setFallbackOpen: (open: boolean) => void;
  pasteText: string;
  setPasteText: (text: string) => void;
  toggle: () => void;
  applyPaste: () => void;
}

/**
 * Live dictation into the text field the person is editing.
 * It only ever changes the text in that field. It never presses Start or Next, so the person
 * always reads and fixes the words before they go forward.
 */
export function useVoiceDictation(value: string, onChange: (next: string) => void): VoiceDictation {
  const [supported] = useState<boolean>(() => supportsVoice());
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState('');
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const recRef = useRef<VoiceRecognitionLike | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedRef = useRef(false);
  const baseRef = useRef('');
  const finalRef = useRef('');
  const interimRef = useRef('');
  const valueRef = useRef(value);
  const changeRef = useRef(onChange);
  valueRef.current = value;
  changeRef.current = onChange;


  // No mic in this browser: the paste fallback is shown and stays visible.
  useEffect(() => {
    if (supportsVoice()) return;
    setFallbackOpen(true);
    setNote(MIC_UNAVAILABLE_NOTE);
  }, []);

  // Leaving the screen stops the mic. The words already in the field stay.
  useEffect(() => () => {
    clearStartTimer(timerRef);
    try { recRef.current?.abort?.(); } catch { /* noop */ }
  }, []);

  const stop = useCallback(() => {
    clearStartTimer(timerRef);
    if (!startedRef.current) {
      // The mic never answered. Stop waiting and show the paste fallback.
      try { recRef.current?.abort?.(); } catch { /* noop */ }
      recRef.current = null;
      setListening(false);
      setFallbackOpen(true);
      setNote('Mic stopped. You can type or paste your words instead.');
      return;
    }
    try { recRef.current?.stop(); } catch { /* noop */ }
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setFallbackOpen(true);
      setNote(MIC_UNAVAILABLE_NOTE);
      return;
    }
    try {
      const recognition = new Ctor();
      recRef.current = recognition;
      startedRef.current = false;
      baseRef.current = valueRef.current;
      finalRef.current = '';
      interimRef.current = '';
      recognition.lang = VOICE_LANG;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onstart = () => {
        startedRef.current = true;
        clearStartTimer(timerRef);
        setListening(true);
        setNote('Listening. Speak now. Press Stop when you are done.');
      };
      recognition.onresult = (event) => {
        let settled = '';
        let open = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const piece = event.results[i]?.[0]?.transcript ?? '';
          if (event.results[i]?.isFinal) settled += piece;
          else open += piece;
        }
        finalRef.current = settled;
        interimRef.current = open;
        const head = mergeTranscript(baseRef.current, settled);
        const live = open.trim() ? `${head ? `${head} ` : ''}${open.trim()}` : head;
        changeRef.current(live);
      };
      recognition.onerror = (event) => {
        clearStartTimer(timerRef);
        const plain = voiceErrorNote(event.error);
        if (plain.note) setNote(plain.note);
        if (plain.blocked) {
          // The mic cannot be used here. Stop waiting and keep the paste fallback open.
          try { recRef.current?.abort?.(); } catch { /* noop */ }
          recRef.current = null;
          startedRef.current = false;
          setListening(false);
          setFallbackOpen(true);
        }
      };
      recognition.onend = () => {
        clearStartTimer(timerRef);
        recRef.current = null;
        startedRef.current = false;
        setListening(false);
        const spoken = finalRef.current.trim() || interimRef.current.trim();
        if (spoken) {
          changeRef.current(mergeTranscript(baseRef.current, spoken));
          saveVoiceUsed();
          setNote(READY_NOTE);
        }
        finalRef.current = '';
        interimRef.current = '';
      };
      recognition.start();
      setListening(true);
      setNote('Starting the mic…');
      // If the mic never answers (blocked prompt, no device, no speech service), stop waiting
      // and show the paste fallback instead of leaving the person on a dead button.
      clearStartTimer(timerRef);
      timerRef.current = setTimeout(() => {
        if (startedRef.current) return;
        try { recRef.current?.abort?.(); } catch { /* noop */ }
        recRef.current = null;
        setListening(false);
        setFallbackOpen(true);
        setNote('The mic did not start here. Paste your words instead.');
      }, 8000);
    } catch {
      clearStartTimer(timerRef);
      setListening(false);
      setFallbackOpen(true);
      setNote('Voice could not start. Paste your words instead.');
    }
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return;
    }
    if (!supportsVoice()) {
      setFallbackOpen(true);
      setNote(MIC_UNAVAILABLE_NOTE);
      return;
    }
    start();
  }, [listening, start, stop]);

  const applyPaste = useCallback(() => {
    const raw = pasteText;
    if (!cleanupTranscript(raw)) {
      setNote('Paste your words first, then press Use these words.');
      return;
    }
    changeRef.current(mergeTranscript(valueRef.current, raw));
    saveVoiceUsed();
    setPasteText('');
    setNote(READY_NOTE);
  }, [pasteText]);

  return { supported, listening, note, fallbackOpen, setFallbackOpen, pasteText, setPasteText, toggle, applyPaste };
}

interface VoiceFieldProps {
  id: string;
  className: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  ariaLabel?: string;
  /** Enter without Shift moves on. It is ignored while the mic is listening. */
  onEnter?: () => void;
  wrapperClassName?: string;
  fieldRef?: RefObject<HTMLTextAreaElement>;
}

/** The idea field for question 1: one mic button beside it and a plain paste fallback. */
export function VoiceField({ id, className, value, onChange, placeholder, rows = 3, ariaLabel, onEnter, wrapperClassName = '', fieldRef }: VoiceFieldProps) {
  const voice = useVoiceDictation(value, onChange);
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
            if (voice.listening) return; // Never send while dictating. The person checks the words first.
            onEnter?.();
          }}
        />
        <button
          type="button"
          id={`${id}-mic`}
          className={`s0-mic${voice.listening ? ' is-on' : ''}`}
          onClick={voice.toggle}
          aria-pressed={voice.listening}
          aria-label={voice.listening ? 'Stop voice input' : 'Speak your words'}
        >
          <Mic size={16} strokeWidth={1.6} aria-hidden="true" />
          <span>{voice.listening ? 'Stop' : 'Speak'}</span>
        </button>
      </div>
      <div className="s0-voice-row">
        {voice.note && <p className="s0-voice-note" role="status" data-testid="voice-note">{voice.note}</p>}
        {!voice.fallbackOpen && (
          <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => voice.setFallbackOpen(true)}>Paste instead</button>
        )}
      </div>
      {voice.fallbackOpen && (
        <div className="s0-voice-fallback" data-testid="voice-fallback">
          <label className="s0-meta" htmlFor={`${id}-paste`}>Paste your words here</label>
          <textarea
            id={`${id}-paste`}
            className="s0-answer s0-voice-paste"
            rows={2}
            value={voice.pasteText}
            placeholder="Copy words you dictated in another app, then paste them here."
            onChange={(event) => voice.setPasteText(event.target.value)}
          />
          <div className="s0-voice-fallback__actions">
            <button type="button" id={`${id}-paste-use`} className="s0-btn s0-btn--ghost s0-btn--sm" onClick={voice.applyPaste} disabled={!voice.pasteText.trim()}>Use these words</button>
            {voice.supported && (
              <button type="button" className="s0-btn s0-btn--text s0-btn--sm" onClick={() => voice.setFallbackOpen(false)}>Close</button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

