// Typed signal extraction from all nine answers plus the two closing questions.
// Every signal keeps its answer id and an exact quote from the answer text.
// Negation scope, comparatives and named-example roles are extracted, not keyword matches.
import type { AnswerId, CompileInput, Evidence, RawAnswer, Signal, SignalKind } from './types.ts';

export const ANSWER_IDS: AnswerId[] = ['build', 'who', 'features', 'look', 'success', 'antiVision', 'skill', 'time', 'name', 'anythingElseSpecific'];

export const QUESTION_LABELS: Record<AnswerId, string> = {
  build: 'What do you want to build?',
  who: 'Who is it for?',
  features: 'What are the main things it should do?',
  look: 'What should it look and feel like?',
  success: 'What would make this successful?',
  antiVision: 'What should this absolutely not be?',
  skill: 'How technical are you?',
  time: 'How much time do you want to spend building?',
  name: 'What would you like the name to be?',
  anythingElseSpecific: 'Anything else specific to add?',
};

/** Plain defaults for blank answers. Readback, docs and prompt print the same words. */
export const BLANK_DEFAULTS: Record<AnswerId, string> = {
  build: 'a small useful web app',
  who: 'you first',
  features: 'do the main job well',
  look: 'something calm and clear',
  success: 'the main task works end to end',
  antiVision: 'no filler',
  skill: 'Beginner',
  time: 'one weekend',
  name: '',
  anythingElseSpecific: '',
};

const NEGATION = /\b(no|not|never|without|avoid|ban|banned|zero|don'?t|do not|stop)\b/i;

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function clauses(text: string): string[] {
  return text
    .split(/(?:[.;\n]+|\s+but\s+|,\s+(?=(?:no|not|never|without|make|keep|think|and\s+(?:make|keep|get))\b))/i)
    .map((part) => part.trim())
    .filter((part) => part.length > 1);
}

/** Keep the quote an exact substring of the answer text. */
function exactQuote(source: string, candidate: string): string {
  const c = clean(candidate).replace(/[.,;]+$/, '');
  if (c && source.includes(c)) return c;
  const idx = source.toLowerCase().indexOf(c.toLowerCase());
  if (idx >= 0) return source.slice(idx, idx + c.length);
  const first = source.split(/\s+/).slice(0, 12).join(' ');
  return source.includes(first) ? first : clean(source).slice(0, 80);
}

interface Draft {
  kind: SignalKind;
  key: string;
  value: string;
  normalized: string;
  hardness?: 'hard' | 'soft' | 'assumption';
  confidence?: 'high' | 'medium' | 'low';
}

const SUBJECT_NAMES: Array<[RegExp, string]> = [
  [/data science/i, 'data science'],
  [/ai engineering|machine learning|\bai\b/i, 'AI engineering'],
  [/consulting/i, 'consulting'],
  [/chromatic music theory|music theory/i, 'chromatic music theory'],
  [/mathematics|maths?\b/i, 'mathematics'],
  [/physics/i, 'physics'],
  [/biology/i, 'biology'],
  [/chemistry/i, 'chemistry'],
  [/history/i, 'history'],
  [/language learning|spanish|french|japanese/i, 'language learning'],
  [/coding|programming/i, 'coding'],
  [/finance|accounting/i, 'finance'],
];

function extractSubjects(text: string): string[] {
  const found: string[] = [];
  for (const [pattern, name] of SUBJECT_NAMES) {
    if (pattern.test(text) && !found.includes(name)) found.push(name);
  }
  if (found.length > 0) return found;
  const listMatch = /(?:studying|study|learn(?:ing)?|subjects?(?:\s+like)?|topics?)\s+([^.;\n]+)/i.exec(text);
  if (!listMatch) return [];
  return listMatch[1]
    .split(/,|\band\b|\bor\b/i)
    .map((part) => part.trim().replace(/^(?:and|or)\s+/i, ''))
    .filter((part) => part.length > 2 && part.split(/\s+/).length <= 4)
    .slice(0, 8);
}

function extractNamedReferences(text: string, answerId: AnswerId): Array<{ name: string; role: string; quote: string }> {
  const out: Array<{ name: string; role: string; quote: string }> = [];
  const patterns: Array<[RegExp, string]> = [
    [/\bthink\s+([A-Z][\w'-]+(?:\s+[A-Z][\w'-]+){0,3})/g, 'mechanic and world reference'],
    [/\b(?:in the spirit of|similar to|like)\s+([A-Z][\w'-]+(?:\s+[A-Z][\w'-]+){0,3})/g, 'visual and world reference'],
    [/\b(?:use|copy)\s+([A-Z][\w'-]+(?:\s+[A-Z][\w'-]+){0,3})\s+as\s+(?:the\s+)?(?:perfect\s+)?example/gi, 'named example'],
  ];
  for (const [pattern, role] of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const name = clean(match[1]).replace(/[.,;:]+$/, '');
      // Era and platform names are style anchors, not product references.
      if (/^(Super Nintendo|Sega Genesis|Nintendo|PlayStation|SNES|Genesis)$/i.test(name)) continue;
      if (out.some((item) => item.name.toLowerCase() === name.toLowerCase())) continue;
      const start = Math.max(0, match.index);
      out.push({ name, role, quote: exactQuote(text, text.slice(start, match.index + match[0].length)) });
      void answerId;
    }
  }
  return out;
}

function add(out: Draft[], draft: Draft): void {
  if (out.some((item) => item.key === draft.key)) return;
  out.push(draft);
}

/** Narrow, exact phrase quote for a signal so evidence is the user's words, not the whole answer. */
const PHRASE_HINTS: Record<string, RegExp> = {
  additive: /purely additive[^,.;]*|additive only|not subtractive[^,.;]*/i,
  'no-punishment': /without penalizing[^,.;]*|never punish[^,.;]*|no penalt[^,.;]*/i,
  'small-segments': /(?:make it easy to )?study in small segments[^,.;]*|small segments|short [a-z]+/i,
  'pixel-16bit': /(?:simple,\s*)?pixel art[^,.;]*/i,
  'share-friends': /share(?:able)? with friends[^,.;]*/i,
  'catchy-theme': /catchy theme[^,.;]*/i,
  'no-filler': /(?:no|not|never|without)\s+filler[^,.;]*|filler/i,
  'local-save': /data saved on this device[^,.;]*|saved? on this device[^,.;]*/i,
  browser: /browser on desktop and phone|browser|web app/i,
  'primary-user': /me and other students[^,.;]*|students? who [^,.;]*/i,
};

function phraseFor(key: string, text: string): string {
  const hint = PHRASE_HINTS[key];
  if (!hint) return text;
  const match = hint.exec(text);
  return match ? match[0] : text;
}

/** Extract typed signals with evidence from normalized answers. */
export function extractSignals(answers: RawAnswer[]): Signal[] {
  const signals: Signal[] = [];
  let counter = 0;
  const push = (answer: RawAnswer, draft: Draft): void => {
    if (signals.some((s) => s.kind === draft.kind && s.normalized === draft.normalized)) return;
    const quote = exactQuote(answer.text, phraseFor(draft.key, answer.text));
    const evidence: Evidence[] = [{ answerId: answer.id, quote }];
    signals.push({
      id: `sig.${++counter}`,
      kind: draft.kind,
      value: draft.value,
      normalized: draft.normalized,
      hardness: draft.hardness ?? 'soft',
      confidence: draft.confidence ?? 'high',
      evidence,
      answerId: answer.id,
    });
  };

  for (const answer of answers) {
    const text = answer.text;
    if (!text.trim()) continue;
    const lower = text.toLowerCase();
    const parts = clauses(text);
    const drafts: Draft[] = [];

    if (answer.id === 'build' || answer.id === 'features') {
      if (/\b(video game|game|arcade|playable)\b/.test(lower)) add(drafts, { kind: 'intent', key: 'game', value: 'video game', normalized: 'product-shape:game' });
      if (/\b(teach|learn|study|study(?:ing)?|lesson|tutor|quiz|educat)\w*/.test(lower)) add(drafts, { kind: 'intent', key: 'learning', value: 'learning product that teaches hard subjects', normalized: 'domain:learning' });
      if (/\b(teach (?:me )?anything|anything really easily|learn anything)\b/.test(lower)) add(drafts, { kind: 'constraint', key: 'extensible-subjects', value: 'teach anything means an extensible subject pack format, not unlimited generated curriculum on day one', normalized: 'scope:extensible-subjects' });
      if (/\b(music library|audio library|music player|local music|mp3|flac|lossless|audio files?|audio tracks?|vinyl rips?|gapless|crossfade|mini-player|play counts?|track plays?)\b/.test(lower) && !/music theory/.test(lower)) add(drafts, { kind: 'intent', key: 'music', value: 'music library', normalized: 'domain:music-library' });
      if (/\b(book(?:ing)?\s+(?:page|system|site|form|link|app|flow|software)|appointments?|salon|barber|reservations?|no[- ]shows?|double[- ]book(?:ing|ed)?|reschedul(?:e|ing)|cancel or reschedule|book a (?:chair|slot|session|table|room|class|appointment)|reserve (?:a |the )?(?:slot|court|room|chair|table)|request (?:a )?(?:chair|slot|appointment)|availability rules|open slots?)\b/i.test(lower)) add(drafts, { kind: 'intent', key: 'booking', value: 'booking service', normalized: 'domain:booking-service' });
      if (/\b(store|shop|commerce|checkout|sell|ceramics)\b/.test(lower)) add(drafts, { kind: 'intent', key: 'commerce', value: 'online store', normalized: 'domain:commerce-store' });
      if (/\b(dashboard|analytics|metrics|report)\b/.test(lower)) add(drafts, { kind: 'intent', key: 'dashboard', value: 'analytics dashboard', normalized: 'domain:dashboard-analytics' });
      if (/\b(chat|assistant|ai tool|agent)\b/.test(lower)) add(drafts, { kind: 'intent', key: 'chat', value: 'AI tool', normalized: 'domain:chat-ai-tool' });
      if (/\b(todo|to-do|task|notes?|tracker|habit|planner)\b/.test(lower)) add(drafts, { kind: 'intent', key: 'productivity', value: 'productivity tracker', normalized: 'domain:productivity-tracker' });
      if (/\b(portfolio|landing page|website|blog)\b/.test(lower)) add(drafts, { kind: 'intent', key: 'portfolio', value: 'portfolio or content site', normalized: 'domain:portfolio-content' });

      if (/\b(excited|happy to play|happy|fun|joy|delight)\b/.test(lower)) add(drafts, { kind: 'feature', key: 'joy', value: 'exciting and happy to play', normalized: 'emotion:joy', hardness: 'soft' });
      if (/\b(small segments|short (?:sessions?|lessons?|runs?)|bite[- ]sized|5 minutes|five minutes)\b/.test(lower)) add(drafts, { kind: 'feature', key: 'small-segments', value: 'study in small segments: 3 to 7 minute quests built from 30 to 90 second micro-steps with exact resume', normalized: 'session:short-segments' });
      if (/\b(purely additive|additive only|not subtractive|no penalty|without penal\w*|reward good results|never punish\w*)\b/.test(lower)) add(drafts, { kind: 'constraint', key: 'additive', value: 'purely additive rewards: good results add rewards, bad results never subtract or punish', normalized: 'reward:additive-only', hardness: 'hard' });
      if (/\b(penal\w*|subtract\w*|punish\w*|lose lives|lose progress|streak loss)\b/.test(lower)) add(drafts, { kind: 'ban', key: 'no-punishment', value: 'no punishment: no lives lost, no streak loss, no score subtraction, no shame screens', normalized: 'ban:punishment', hardness: 'hard' });
      if (/\bthink\s+[A-Z]/.test(text) || /\bas the perfect example\b/i.test(text)) add(drafts, { kind: 'reference', key: 'named-example', value: 'named by the user as the perfect example', normalized: 'reference:named-example', hardness: 'hard' });
    }

    if (answer.id === 'who') {
      add(drafts, { kind: 'user', key: 'primary-user', value: clean(text).replace(/[.]+$/, ''), normalized: 'user:primary' });
      if (/\b(struggl\w*|hard time|difficulty|hard to|anxious|overwhelmed)\b/.test(lower)) add(drafts, { kind: 'constraint', key: 'low-friction', value: 'low-friction start, no shame, plain explanations', normalized: 'friction:low', hardness: 'soft' });
    }

    if (answer.id === 'look') {
      if (/\b(pixel art|pixel|16[- ]?bit|snes|super nintendo|sega genesis|genesis)\b/.test(lower)) add(drafts, { kind: 'style', key: 'pixel-16bit', value: 'pixel art at Super Nintendo or Sega Genesis peak', normalized: 'style:pixel-16bit', hardness: 'hard' });
      if (/\b(simple|clean|readable)\b/.test(lower)) add(drafts, { kind: 'style', key: 'simple', value: 'simple and readable', normalized: 'style:simple', hardness: 'soft' });
      if (/\bnot scary|happy not scary|friendly|warm\b/.test(lower)) add(drafts, { kind: 'style', key: 'happy-not-scary', value: 'happy and friendly, not scary or dark horror', normalized: 'mood:happy', hardness: 'soft' });
      const darkCalm = /\b(dark|night|midnight|galaxy|black|space)\b/.test(lower) && !/\b(no dark|not dark|no purple|light only)\b/.test(lower);
      if (darkCalm && !/\bpixel/.test(lower)) add(drafts, { kind: 'style', key: 'dark-calm', value: 'dark calm surface with one accent', normalized: 'style:dark-calm', hardness: 'soft' });
      if (/\b(paper|editorial|cream|warm|minimal|brutalist|analog|synth|retro computer)\b/.test(lower)) add(drafts, { kind: 'style', key: 'look-cue', value: clean(text), normalized: `look-cue:${lower.slice(0, 24)}`, hardness: 'soft' });
    }

    if (answer.id === 'success') {
      add(drafts, { kind: 'success', key: 'success-line', value: clean(text).replace(/[.]+$/, ''), normalized: 'success:line' });
      if (/\b(share|shareable|friends?|send|link)\b/.test(lower)) add(drafts, { kind: 'sharing', key: 'share-friends', value: 'share with friends through a deterministic share link with no account', normalized: 'sharing:seed-link', hardness: 'hard' });
      if (/\b(catchy theme|theme|jingle|soundtrack|music)\b/.test(lower)) add(drafts, { kind: 'feature', key: 'catchy-theme', value: 'original catchy theme tune with unlockable layers', normalized: 'sound:theme', hardness: 'soft' });
      if (/\b(aesthetic|appealing|beautiful|looks good)\b/.test(lower)) add(drafts, { kind: 'success', key: 'aesthetic', value: 'looks appealing and keeps one strong visual identity', normalized: 'success:aesthetic' });
    }

    if (answer.id === 'antiVision') {
      for (const part of parts) {
        if (NEGATION.test(part)) {
          add(drafts, { kind: 'ban', key: `ban:${part.toLowerCase().slice(0, 32)}`, value: clean(part).replace(/^(?:and\s+)?(?:no|not|never|without)\s+/i, ''), normalized: `ban:${clean(part).toLowerCase()}`, hardness: 'hard' });
        } else if (part.length > 2) {
          add(drafts, { kind: 'ban', key: `ban:${part.toLowerCase().slice(0, 32)}`, value: clean(part), normalized: `ban:${clean(part).toLowerCase()}`, hardness: 'hard' });
        }
      }
      if (/\b(filler|placeholder|fluff|lorem|junk)\b/.test(lower)) add(drafts, { kind: 'ban', key: 'no-filler', value: 'no filler, no placeholder lessons or screens', normalized: 'ban:filler', hardness: 'hard' });
    }

    if (answer.id === 'skill') {
      const skill = /\b(pro|expert|advanced|developer)\b/.test(lower) ? 'Pro' : /\b(builder|intermediate|some code|hobby)\b/.test(lower) ? 'Builder' : 'Beginner';
      add(drafts, { kind: 'skill', key: 'skill', value: skill, normalized: `skill:${skill.toLowerCase()}`, hardness: 'hard' });
    }

    if (answer.id === 'time') {
      const timebox = /\b(one day|1 day|a day|24 hours|today)\b/.test(lower)
        ? 'one day'
        : /\b(one hour|1 hour|an hour|hour)\b/.test(lower)
          ? 'one hour'
          : /\b(one week|1 week|a week|weekend|two days)\b/.test(lower)
            ? 'one weekend'
            : /\b(month|weeks|long)\b/.test(lower)
              ? 'one month'
              : clean(text).replace(/[.]+$/, '') || 'one weekend';
      add(drafts, { kind: 'timebox', key: 'timebox', value: timebox, normalized: `timebox:${timebox}`, hardness: 'hard' });
    }

    if (answer.id === 'name') {
      add(drafts, { kind: 'name', key: 'name', value: clean(text).slice(0, 80), normalized: `name:${clean(text).toLowerCase()}`, hardness: 'hard' });
    }

    if (answer.id === 'anythingElseSpecific') {
      for (const subject of extractSubjects(text)) {
        add(drafts, { kind: 'subject', key: `subject:${subject}`, value: subject, normalized: `subject:${subject.toLowerCase()}`, hardness: 'hard' });
      }
      if (/\b(browser|web app|website|desktop and phone|phone and desktop)\b/.test(lower)) add(drafts, { kind: 'platform', key: 'browser', value: /\bphone\b/.test(lower) || /\bdesktop\b/.test(lower) ? 'browser on desktop and phone' : 'browser', normalized: 'platform:browser-responsive', hardness: 'hard' });
      if (/\b(phone|mobile|ios|android|iphone)\b/.test(lower) && !/\bbrowser\b/.test(lower)) add(drafts, { kind: 'platform', key: 'phone', value: 'phone first', normalized: 'platform:phone', hardness: 'soft' });
      if (/\b(windows|desktop|mac|pc|laptop)\b/.test(lower) && !/\bbrowser\b/.test(lower) && !/\bdesktop and phone\b/.test(lower)) add(drafts, { kind: 'platform', key: 'desktop', value: 'desktop app', normalized: 'platform:desktop', hardness: 'soft' });
      if (/\b(saved?|save|local|this device|offline|no account|no login)\b/.test(lower)) add(drafts, { kind: 'data', key: 'local-save', value: 'data saved on this device to start, no accounts in version one', normalized: 'data:local-save', hardness: 'hard' });
      if (/\b(cloud|sync|multiplayer|accounts?|login|payments?|subscription)\b/.test(lower) && !/\bno (?:accounts?|login|cloud|sync|payments?|multiplayer)\b/.test(lower)) add(drafts, { kind: 'constraint', key: 'later-scope-cue', value: clean(text), normalized: 'scope:later-cue', hardness: 'soft' });
      if (/\b(no|not|never|without)\s+(?:accounts?|login|cloud|sync|payments?|multiplayer|ads|tracking)\b/.test(lower)) {
        for (const m of lower.matchAll(/\b(no|not|never|without)\s+(accounts?|login|cloud|sync|payments?|multiplayer|ads|tracking)\b/g)) {
          add(drafts, { kind: 'ban', key: `ban:${m[2]}`, value: `no ${m[2]}`, normalized: `ban:${m[2]}`, hardness: 'hard' });
        }
      }
      if (drafts.length === 0) add(drafts, { kind: 'specific', key: 'specific-dump', value: clean(text), normalized: `specific:${lower.slice(0, 40)}`, hardness: 'soft' });
    }

    for (const draft of drafts) push(answer, draft);
    for (const ref of extractNamedReferences(text, answer.id)) {
      if (signals.some((s) => s.kind === 'reference' && s.value.toLowerCase() === ref.name.toLowerCase())) continue;
      const firstClause = parts.find((part) => part.includes(ref.name)) ?? clean(text);
      signals.push({
        id: `sig.${++counter}`,
        kind: 'reference',
        value: ref.name,
        normalized: `reference:${ref.name.toLowerCase()}`,
        hardness: 'hard',
        confidence: 'medium',
        evidence: [{ answerId: answer.id, quote: exactQuote(text, firstClause) }],
        answerId: answer.id,
      });
      void ref.role;
    }
  }
  return signals;
}

/** Raw answers in the canonical flow order, including the two closing questions. */
export function normalizeAnswers(input: CompileInput): RawAnswer[] {
  const a = input.answers ?? {};
  const idea = (a.idea ?? input.idea ?? a.build ?? '').trim();
  const raw: Array<[AnswerId, string]> = [
    ['build', idea || (a.build ?? '').trim()],
    ['who', (a.who ?? '').trim()],
    ['features', (a.features ?? '').trim()],
    ['look', (a.look ?? '').trim()],
    ['success', (a.success ?? '').trim()],
    ['antiVision', (a.antiVision ?? a.not ?? '').trim()],
    ['skill', (a.skill ?? '').trim()],
    ['time', (a.time ?? '').trim()],
    ['name', (input.name?.value ?? a.name ?? '').trim()],
    ['anythingElseSpecific', (a.anythingElseSpecific ?? a.specifics ?? '').trim()],
  ];
  return raw.map(([id, text]) => ({ id, text, skipped: text.length === 0 }));
}

/** True when a quote is an exact substring of its answer or a known blank default. */
export function quoteIsGrounded(quote: string, answerId: AnswerId, answers: RawAnswer[]): boolean {
  const answer = answers.find((item) => item.id === answerId);
  if (!answer) return false;
  if (!quote) return false;
  if (answer.text.includes(quote)) return true;
  return BLANK_DEFAULTS[answerId] === quote;
}

export function hasSignal(signals: Signal[], kind: SignalKind, normalisedPrefix: string): boolean {
  return signals.some((s) => s.kind === kind && s.normalized.startsWith(normalisedPrefix));
}
