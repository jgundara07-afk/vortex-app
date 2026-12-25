import { MUST_HAVES, REVIEW_STEP, STEPS } from '../content/questions';
import { suggestReference } from '../content/references';
import type { Answers, BuildOptions, ReferenceId } from '../types';
import { customId, oneLine } from './spec';
import { answersComplete, isStepValid } from './storage';

export const INTAKE_MAX_CHARS = 20000;

export interface IntakeResult {
  /** True when the text gave at least one usable answer. */
  ok: boolean;
  /** Answers to merge into the current ones. */
  patch: Partial<Answers>;
  /** Human names of the answers that were found, for example "Name". */
  found: string[];
  /** Human names of the answers that still need the person. */
  missing: string[];
  /** First wizard step that still needs an answer, or the review step when complete. */
  nextStep: number;
  complete: boolean;
  /** True when the text was longer than the limit and got cut. */
  truncated: boolean;
}

const STEP_LABELS: Record<string, string> = {
  name: 'Name',
  look: 'Look',
  purpose: 'What it is for',
  audience: 'Who it is for',
  must: 'Must-haves',
  never: 'Never',
  done: 'Done',
};

function stripMarkdown(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/(\*\*|__|`)/g, '')
    .replace(/(^|\s)[*_](\S[^*_\n]*?)[*_](?=\s|[.,;:!?]|$)/g, '$1$2')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanSentence(text: string): string {
  let t = oneLine(text)
    .replace(/^[\s•*–—:-]+/, '')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (!t) return '';
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return t;
}

function stripLeadVerb(text: string): string {
  let t = oneLine(text);
  t = t.replace(
    /^(?:i\s+(?:want|need|would like|'d like)\s+to\s+(?:build|make|create|have)\s+|(?:please\s+)?(?:build|make|create|design)\s+(?:me\s+)?)/i,
    '',
  );
  if (/^(?:a|an|the)\b/i.test(t)) {
    t = t.charAt(0).toUpperCase() + t.slice(1);
  }
  return cleanSentence(t);
}

function truncateWords(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${cut.slice(0, space > max * 0.6 ? space : max).replace(/[,;:.\s]+$/, '')}…`;
}

function findName(raw: string, text: string): string {
  const heading = raw.match(/^#\s+(.+?)\s*$/m);
  if (heading) {
    const cleaned = heading[1]
      .replace(/\s*[—–-]\s*(?:product\s+)?(?:spec|brief|idea|notes?|overview)\s*$/i, '')
      .trim();
    if (cleaned.length >= 2 && !/^(?:brief|idea|project|notes?|spec|overview|untitled)$/i.test(cleaned)) {
      return cleaned.slice(0, 60);
    }
  }
  const called = text.match(
    /\b(?:called|named)\s+[“"'‘]?([A-Za-z0-9][A-Za-z0-9&'’ -]{1,40}?)(?=[”"'’.,!?\n]|\s+(?:is|for|that|which|to)\b|$)/i,
  );
  if (called) {
    const name = cleanSentence(called[1]).replace(/[.,;:!?]+$/, '');
    if (name.length >= 2) return name.slice(0, 60);
  }
  const isA = text.match(/^([A-Z][A-Za-z0-9&'’ -]{1,36}?)\s+(?:is|helps|lets)\s+/m);
  if (isA) return isA[1].trim().slice(0, 60);
  return '';
}

function findLook(lower: string): ReferenceId {
  if (/quiet paper|claude'?s? paper|warm paper|editorial paper/.test(lower)) return 'quiet-paper';
  if (/swiss grid|swiss style|strict columns/.test(lower)) return 'swiss-grid';
  if (/warm ledger|monzo|wise\b|cream paper|pine ink/.test(lower)) return 'warm-ledger';
  if (/night instrument|raycast|near-black|near black/.test(lower)) return 'night-instrument';
  return suggestReference(lower);
}

function labelledValue(text: string, labels: string[]): string {
  const pattern = new RegExp(`^(?:${labels.join('|')})\\s*[:–—-]\\s*(.+)$`, 'im');
  const match = text.match(pattern);
  return match ? oneLine(match[1]).replace(/^[\s•*-]+/, '') : '';
}

function findPurpose(text: string): string {
  const labelled = labelledValue(text, ['purpose', 'what it is for', 'the idea', 'summary', 'the pitch']);
  if (labelled.length >= 12) return truncateWords(stripLeadVerb(labelled), 300);

  const pieces: string[] = [];
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .forEach((line) => {
      line
        .split(/(?<=[.!?])\s+/)
        .map((sentence) => sentence.trim())
        .filter(Boolean)
        .forEach((sentence) => pieces.push(sentence));
    });
  if (pieces.length === 0) return '';

  const noise =
    /^(?:must[- ]haves?|features?|never|done|done looks like|done when|audience|who it is for|users?|build options?|what it (?:is|does)|notes?|constraints?)\b/i;
  const saysNo = /^(?:no|never|without|don'?t|do not)\b/i;
  const clean = (sentence: string) => sentence.replace(/^[\s•*\-–—]+/, '');
  const usable = (sentence: string) => {
    const textOnly = clean(sentence);
    return textOnly.length >= 8 && !noise.test(textOnly) && !saysNo.test(textOnly);
  };
  const firstIndex = pieces.findIndex(usable);
  if (firstIndex === -1) return '';
  const first = clean(pieces[firstIndex]);
  let purpose = stripLeadVerb(first);
  const namedIntro = /\b(?:called|named)\s+[A-Za-z0-9]/i.test(purpose);
  if ((purpose.length < 36 || namedIntro) && pieces.length > firstIndex + 1) {
    const next = pieces[firstIndex + 1];
    if (next && usable(next) && next.length < 160) {
      purpose = `${purpose.replace(/[.!?]?$/, '.')} ${stripLeadVerb(clean(next))}`;
    }
  }
  return truncateWords(purpose, 300);
}

function findAudience(text: string, purpose: string): string {
  const labelled = labelledValue(text, ['audience', 'who it is for', 'users?', 'who']);
  if (labelled.length >= 3) return truncateWords(cleanSentence(labelled), 160);

  const source = purpose || text;
  const match = source.match(
    /\bfor\s+((?:(?:a|an|my|our|the)\s+)?[a-z][^.,;!?\n]{2,80}?)(?=\s+(?:who|that|which|so|to)\b|[.,;!?\n]|$)/i,
  );
  if (!match) return '';
  let who = cleanSentence(match[1])
    .replace(/\s+(?:called|named)\s+.*$/i, '')
    .replace(/[.,;:!?]+$/, '');
  const wasPossessive = /^(?:my|our)\s+/i.test(who);
  who = who.replace(/^(?:my|our)\s+/i, 'A ');
  if (wasPossessive) who = who.replace(/^A\s+(?=[aeiou])/i, 'An ');
  if (who.length < 4) return '';
  return truncateWords(`${who}.`, 160);
}

function findDone(text: string): string {
  const labelled = labelledValue(text, [
    'done',
    'done looks like',
    'done when',
    "it'?s done when",
    'it is done when',
    'success',
    'definition of done',
  ]);
  if (labelled.length >= 8) return truncateWords(cleanSentence(labelled), 300);
  const match = text.match(
    /(?:done when|done looks like|it(?:'s| is) done when|success(?: is)? when|i(?:'ll| will) know it works when)\s*[:\-–—]?\s*([^\n.!?]{8,200}[.!?]?)/i,
  );
  if (match) return truncateWords(cleanSentence(match[1]), 300);
  return '';
}

const MUST_RULES: Array<[string, RegExp]> = [
  ['sign-in', /\bsign[ -]?in\b|\blog[ -]?in\b|\baccounts?\b|\bpasswords?\b|\blogin\b/i],
  ['phone', /\bphones?\b|\bmobile\b|\bon the go\b|\b375\s?px\b/i],
  ['payments', /\bpay(?:ment|ments|ing)?\b|\bcheckout\b|\bstripe\b|\bdeposits?\b|\bcharges?\b/i],
  ['email', /\be-?mails?\b|\bnotifications?\b|\breminders?\b|\bsend updates?\b/i],
  ['saves', /\bsav(?:e|es|ed|ing)\b|\bstor(?:e|es|ed|ing)\b|\brecords?\b|\bdatabase\b|\bpersist(?:ent|s|ed)?\b/i],
  ['search', /\bsearch(?:ing)?\b|\bfind\b|\bfilter(?:ing)?\b/i],
  ['admin', /\badmins?\b|\bback[ -]?office\b|\bdashboard\b|\bmanage\b/i],
  ['offline', /\boffline\b|\bno connection\b|\bwithout (?:an? )?(?:internet|connection)\b/i],
  ['share', /\bshar(?:e|ing)\b|\blink\b/i],
  ['upload', /\buploads?\b|\bphotos?\b|\bimages?\b|\battachments?\b|\bpdfs?\b|\bfiles?\b/i],
];

const NEVER_RULES: Array<[string, RegExp]> = [
  ['no-ads', /\bno ads?\b|\bwithout ads?\b|\bno (?:third[- ]party )?tracking\b|\bno pixels?\b/i],
  ['no-signup', /\bno sign[ -]?up\b|\bwithout (?:a )?sign[ -]?up\b|\bno account needed\b|\btry (?:it )?before\b/i],
  ['no-card', /\bno card details?\b|\bnever store cards?\b|\bdo not store cards?\b|\bdon'?t store cards?\b/i],
  ['no-filler', /\bno (?:filler|hype|fluff)\b|\bno exclamation\b/i],
  ['no-dark', /\bno (?:hidden fees?|dark patterns?)\b/i],
  ['no-email', /\bno (?:spam|unwanted) e?-?mails?\b|\bno e?-?mails? without\b|\bdon'?t e-?mail\b/i],
  ['no-public', /\b(?:nothing|not) public\b|\bprivate by default\b/i],
];

function sectionBullets(raw: string, heading: RegExp): string[] {
  const out: string[] = [];
  let inside = false;
  raw.split(/\r?\n/).forEach((line) => {
    const h = line.match(/^\s*#{1,6}\s+(.+?)\s*$/);
    if (h) {
      inside = heading.test(h[1]);
      return;
    }
    if (!inside) return;
    const bullet = line.match(/^\s*(?:[-*+•]|\d+[.)])\s+(.+?)\s*$/);
    if (bullet) out.push(oneLine(bullet[1]));
  });
  return out;
}

/**
 * Reads a messy idea or a markdown brief into plain answers.
 * Local rules only: no model, no network. Every answer can still be edited in the wizard.
 */
export function parseIntake(raw: string, base: Answers): IntakeResult {
  const truncated = raw.length > INTAKE_MAX_CHARS;
  const clipped = raw.slice(0, INTAKE_MAX_CHARS);
  const text = stripMarkdown(clipped);
  const lower = text.toLowerCase();
  const patch: Partial<Answers> = {};
  const found: string[] = [];

  const name = findName(clipped, text);
  if (name) {
    patch.name = name.slice(0, 60);
    found.push('Name');
  }

  const look = findLook(lower);
  patch.look = look;
  found.push('Look');

  const purpose = findPurpose(text);
  if (purpose.length >= 8) {
    patch.purpose = truncateWords(purpose, 500);
    found.push('What it is for');
  }

  const audience = findAudience(text, purpose);
  if (audience.length >= 4) {
    patch.audience = truncateWords(audience, 400);
    found.push('Who it is for');
  }

  const done = findDone(text);
  if (done.length >= 8) {
    patch.done = truncateWords(done, 500);
    found.push('Done');
  }

  const mustFound: string[] = [];
  const neverFound: string[] = [];
  const addMust = (id: string) => {
    if (!mustFound.includes(id)) mustFound.push(id);
  };
  const negative = /\b(?:no|never|without|not|don'?t|do not)\b/i;
  // Lines that describe the audience, the done line or an outline heading never name a must-have.
  const notAFeature =
    /^(?:audience|who it is for|users?|done|done looks like|done when|it'?s done when|it is done when|success|must[- ]haves?|features?|never)\b/i;

  const sentences = text
    .split(/(?<=[.!?\n])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  sentences.forEach((sentence) => {
    NEVER_RULES.forEach(([id, pattern]) => {
      if (pattern.test(sentence) && !neverFound.includes(id)) neverFound.push(id);
    });
    if (negative.test(sentence) || notAFeature.test(sentence)) return;
    MUST_RULES.forEach(([id, pattern]) => {
      if (pattern.test(sentence)) addMust(id);
    });
  });

  const bullets = sectionBullets(clipped, /must[- ]haves?|features?|requirements?|what it must do/i);
  bullets.forEach((bullet) => {
    let matched = false;
    MUST_RULES.forEach(([id, pattern]) => {
      if (pattern.test(bullet)) {
        addMust(id);
        matched = true;
      }
    });
    NEVER_RULES.forEach(([id, pattern]) => {
      if (pattern.test(bullet) && !neverFound.includes(id)) neverFound.push(id);
      if (pattern.test(bullet)) matched = true;
    });
    if (!matched && bullet.length >= 2 && bullet.length <= 70) {
      addMust(customId(truncateWords(bullet, 80), [...base.mustHaves, ...mustFound]));
    }
  });

  if (mustFound.length > 0) {
    patch.mustHaves = [
      ...MUST_HAVES.map((option) => option.id).filter((id) => mustFound.includes(id)),
      ...mustFound.filter((id) => id.startsWith('custom:')),
    ];
    found.push('Must-haves');
  }
  if (neverFound.length > 0) {
    patch.mustNots = neverFound;
    found.push('Never');
  }

  const build: Partial<BuildOptions> = {};
  if (/\bextra animations?\b|\banimation polish\b/i.test(lower)) build.animations = true;
  if (/\bcareful\b|\bthorough\b|\bsecond critic pass\b/i.test(lower)) build.pace = 'careful';
  else if (/\bfast\b|\bfewer tokens\b|\bcheap\b/i.test(lower)) build.pace = 'fast';
  if (Object.keys(build).length > 0) {
    patch.build = { ...base.build, ...build };
    found.push('Build options');
  }

  const next: Answers = {
    ...base,
    ...patch,
    clarify: { ...base.clarify },
    build: { ...base.build, ...(patch.build ?? {}) },
  };

  const missing: string[] = [];
  let nextStep = REVIEW_STEP;
  [0, 1, 2, 3, 4, 6].forEach((index) => {
    if (isStepValid(index, next)) return;
    const id = STEPS[index].id;
    missing.push(STEP_LABELS[id] ?? STEPS[index].rail);
    if (nextStep === REVIEW_STEP) nextStep = index;
  });
  const complete = answersComplete(next);

  return {
    ok: found.length > 0 && text.length >= 4,
    patch,
    found,
    missing,
    nextStep: complete ? REVIEW_STEP : nextStep,
    complete,
    truncated,
  };
}
