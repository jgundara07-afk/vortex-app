import type { HarvestedCard } from './library.ts';

/**
 * Local taste memory. Pure browser-safe helpers plus the seed profile.
 * The profile lives in .vortex/taste.md on this machine only. No network, no keys.
 */
export interface TasteLine {
  text: string;
  source: string;
}

export interface TasteProfile {
  lines: TasteLine[];
}

export const TASTE_LIMIT = 40;
export const TASTE_FILE = '.vortex/taste.md';

export const SEED_TASTE: TasteLine[] = [
  { text: 'Dark interfaces only. He dislikes light and mixed themes.', source: 'seed' },
  { text: 'Deep purple accent, used sparingly. Near-black ground, never pure black ink on white.', source: 'seed' },
  { text: 'Small uppercase mono labels. Archivo for text, IBM Plex Mono for labels.', source: 'seed' },
  { text: 'Speed and clarity over decoration. Raycast speed, Vercel clarity.', source: 'seed' },
  { text: 'No emoji in any UI. No em dashes in copy. No dots or bullet separators in short lines.', source: 'seed' },
  { text: 'No AI slop: no fake metrics, no placeholder copy, no invented testimonials, no stock-photo people, no logo misuse.', source: 'seed' },
  { text: 'Real company logos, used fairly to name the company, never to imply endorsement.', source: 'seed' },
  { text: 'Simple English, short sentences, active voice.', source: 'seed' },
  { text: 'Music and audio ideas are his main use case.', source: 'seed' },
  { text: 'Builds with React, Vite or Next, Tailwind, shadcn/ui and Motion.', source: 'seed' },
];

const SOURCE_PATTERN = /^(?:seed|you told me on \d{4}-\d{2}-\d{2})$/;

export function seedTasteProfile(): TasteProfile {
  return { lines: SEED_TASTE.map((line) => ({ ...line })) };
}

export function emptyTasteProfile(): TasteProfile {
  return { lines: [] };
}

export function tasteToday(date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function normalizeTasteText(input: string): string {
  return input
    .replace(/\r?\n+/g, ' ')
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-*]\s+/, '')
    .slice(0, 180)
    .trim();
}

export function normalizeTasteProfile(input: unknown): TasteProfile {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const rawLines = Array.isArray(source.lines) ? source.lines : [];
  const lines: TasteLine[] = [];
  rawLines.slice(0, TASTE_LIMIT).forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const entry = item as Record<string, unknown>;
    if (typeof entry.text !== 'string') return;
    const text = normalizeTasteText(entry.text);
    if (!text) return;
    const rawSource = typeof entry.source === 'string' && SOURCE_PATTERN.test(entry.source) ? entry.source : 'seed';
    lines.push({ text, source: rawSource });
  });
  return { lines };
}

export function formatTasteMarkdown(profile: TasteProfile): string {
  const header = ['# Taste profile', '', 'One line per preference. The text in parentheses says where it came from.', ''];
  const body = profile.lines.slice(0, TASTE_LIMIT).map((line) => `${line.text} (${line.source})`);
  if (body.length === 0) body.push('No taste lines yet.');
  return [...header, ...body].join('\n') + '\n';
}

export function parseTasteMarkdown(text: string): TasteProfile {
  const lines: TasteLine[] = [];
  text.split(/\r?\n/).forEach((rawLine) => {
    if (lines.length >= TASTE_LIMIT) return;
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('>') || line.startsWith('_')) return;
    const match = /^(.*?)\s*\((seed|you told me on \d{4}-\d{2}-\d{2})\)\s*$/.exec(line);
    if (!match) return;
    const value = normalizeTasteText(match[1]);
    if (!value) return;
    lines.push({ text: value, source: match[2] });
  });
  return { lines };
}

export interface TasteAddResult {
  profile: TasteProfile;
  added: boolean;
  reason: 'added' | 'empty' | 'duplicate' | 'full';
  full: boolean;
}

export function addTasteLine(profile: TasteProfile, rawText: string, source: string = `you told me on ${tasteToday()}`): TasteAddResult {
  const text = normalizeTasteText(rawText);
  const full = profile.lines.length >= TASTE_LIMIT;
  if (!text) return { profile, added: false, reason: 'empty', full };
  if (full) return { profile, added: false, reason: 'full', full: true };
  if (profile.lines.some((line) => line.text.toLowerCase() === text.toLowerCase())) {
    return { profile, added: false, reason: 'duplicate', full: false };
  }
  const safeSource = SOURCE_PATTERN.test(source) ? source : `you told me on ${tasteToday()}`;
  return { profile: { lines: [...profile.lines, { text, source: safeSource }] }, added: true, reason: 'added', full: false };
}

export interface TasteRemoveResult {
  profile: TasteProfile;
  removed: boolean;
}

export function removeTasteLine(profile: TasteProfile, index: number): TasteRemoveResult {
  if (!Number.isInteger(index) || index < 0 || index >= profile.lines.length) return { profile, removed: false };
  return { profile: { lines: profile.lines.filter((_, position) => position !== index) }, removed: true };
}

function profileText(profile: TasteProfile): string {
  return profile.lines.map((line) => line.text).join(' ').toLowerCase();
}

export function tasteToneLine(profile: TasteProfile): string {
  const hit = profile.lines.find((line) => /\b(tone|voice|simple english|short sentences|active voice)\b/i.test(line.text));
  return hit?.text ?? '';
}

export function tasteStackLine(profile: TasteProfile): string {
  const hit = profile.lines.find((line) => /\b(react|vite|next\.?js|tailwind|shadcn|motion)\b/i.test(line.text));
  return hit?.text ?? '';
}

export function tasteAcceptanceLines(profile: TasteProfile): string[] {
  const lines = profile.lines.map((line) => line.text);
  const out: string[] = [];
  if (lines.some((line) => /\bemoji\b/i.test(line))) out.push('No emoji in UI copy.');
  if (lines.some((line) => /\bem dash/i.test(line))) out.push('No em dashes in copy.');
  if (lines.some((line) => /\b(fake metrics|invented facts|placeholder copy)\b/i.test(line))) out.push('No fake metrics or invented numbers.');
  if (lines.some((line) => /\bdots or bullet separators\b/i.test(line))) out.push('No dots or bullet separators in short lines.');
  const tone = tasteToneLine(profile);
  if (tone) out.push(`Tone: ${tone}`);
  return out;
}

/** Returns a proposed taste line when a summary edit changes tone, style or constraints. */
export function tasteOfferLine(field: string, before: string, after: string): string {
  const candidate = normalizeTasteText(after);
  if (!candidate || candidate.toLowerCase() === normalizeTasteText(before).toLowerCase()) return '';
  if (field === 'name') return '';
  const signal =
    /\b(tone|style|voice|calm|quiet|bold|minimal|dense|simple english|short sentences|active voice|emoji|em dash|dash|purple|dark|light|font|mono|archivo|round|rounded|corner|square|motion|animation|speed|clarity|no\s+[a-z]+|never\s+[a-z]+|always\s+[a-z]+|constraint)\b/i;
  if (!signal.test(candidate)) return '';
  return candidate;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function rgbOf(hex: string): Rgb {
  const cleaned = hex.replace('#', '').slice(0, 6);
  const n = parseInt(cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned, 16);
  if (Number.isNaN(n)) return { r: 128, g: 128, b: 128 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function luma(hex: string): number {
  const { r, g, b } = rgbOf(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isPurpleAccent(hex: string): boolean {
  const { r, g, b } = rgbOf(hex);
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const delta = max - min;
  if (delta < 0.05) return false;
  const lightness = (max + min) / 2;
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  if (saturation < 0.2 || lightness < 0.12 || lightness > 0.88) return false;
  let hue = 0;
  if (delta !== 0) {
    if (max === r / 255) hue = 60 * (((g / 255 - b / 255) / delta) % 6);
    else if (max === g / 255) hue = 60 * ((b / 255 - r / 255) / delta + 2);
    else hue = 60 * ((r / 255 - g / 255) / delta + 4);
  }
  if (hue < 0) hue += 360;
  return hue >= 245 && hue <= 315;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface TasteCardMatch {
  score: number;
  reason: string;
}

/** Adds a small taste score to a card and names the reason. Reads only profile lines. */
export function tasteCardMatch(card: HarvestedCard, profile: TasteProfile, ideaCategory?: string): TasteCardMatch {
  if (profile.lines.length === 0) return { score: 0, reason: '' };
  const text = profileText(profile);
  const dark = /\bdark\b/.test(text) && !/(no dark|not dark|avoid dark|dislike dark|hate dark|light interfaces only)/.test(text);
  const dislikesLight = /(dislikes?|hate|avoid|no)\b[^.\n]*\blight\b/.test(text) || /\blight and mixed\b/.test(text);
  const purple = /\bpurple\b/.test(text);
  const mono = /\b(mono labels|plex mono|uppercase mono)\b/.test(text);
  const archivo = /\barchivo\b/.test(text);
  const music = /\bmusic\b/.test(text) && (/\baudio\b/.test(text) || /\bmain use case\b/.test(text));

  let score = 0;
  const reasons: string[] = [];
  const groundLuma = luma(card.tokens.ground);
  if (dark) {
    if (groundLuma < 90) {
      score += 4;
      reasons.push('dark ground fits your taste');
    } else if (groundLuma > 175 && dislikesLight) {
      score -= 8;
    }
  }
  if (purple && isPurpleAccent(card.tokens.accent)) {
    score += 3;
    reasons.push('purple accent fits your taste');
  }
  if (mono && /mono/i.test(card.tokens.fontLabel ?? '')) {
    score += 2;
    reasons.push('mono labels fit your taste');
  }
  if (archivo && /archivo/i.test(`${card.tokens.fontDisplay} ${card.tokens.fontText} ${card.tokens.fontLabel}`)) {
    score += 1;
    reasons.push('Archivo text fits your taste');
  }
  const lowerName = card.name.toLowerCase();
  if (lowerName.length >= 3 && new RegExp(`\\b${escapeRegex(lowerName)}\\b`).test(text)) {
    score += 3;
    reasons.push(`${card.name} is named in your taste`);
  }
  if (music && ideaCategory === 'music' && card.category === 'music') {
    score += 2;
    reasons.push('music use case fits your taste');
  }
  return { score, reason: reasons[0] ?? '' };
}
