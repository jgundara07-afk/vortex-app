import { CATEGORIES, LIBRARY, type Category, type HarvestedCard } from './library.ts';
import { cardLearnedReason, cardLearnedScore, type SkillOptState } from './skillopt.ts';
import { tasteCardMatch, type TasteProfile } from './taste.ts';
import { teamCardMatch, type TeamStandards } from './team.ts';

export interface RankedCard {
  card: HarvestedCard;
  score: number;
  reasons: string[];
  rank: number;
  learned?: number;
  learnedReason?: string;
  taste?: number;
  tasteReason?: string;
  sharedBy?: string;
}

/** Taste fit adds a small nudge. Intent (category, tags, words) always outranks taste. */
const TASTE_WEIGHT = 1;
/** Taste can never add more than this many points, so a booking idea never loses to a commerce card on taste. */
const TASTE_CAP = 2;
/** Category intent bonus for every word or function that matches the idea category. */
const INTENT_CATEGORY_WEIGHT = 8;

const STOP = new Set(
  'a,an,the,and,or,for,to,of,in,on,with,my,me,i,we,it,is,are,be,that,this,so,they,their,them,from,at,by,as,into,about,have,has,need,want,build,make,create,app,application,website,site,page,small,simple,using,use,can,should,would,like,just,one,some,new,people,user,users,someone,thing,things,get,also,very,more,most,all,any,not,no,without'.split(','),
);

function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((word) => word.length >= 3 && !STOP.has(word));
}

function forms(word: string): string[] {
  const out = new Set([word]);
  if (word.endsWith('s')) out.add(word.slice(0, -1));
  else out.add(`${word}s`);
  if (word.endsWith('ing')) out.add(word.slice(0, -3));
  if (word.endsWith('ed')) out.add(word.slice(0, -2));
  return [...out];
}

const CATEGORY_HINTS: Record<Category, RegExp> = {
  landing: /\b(landing|homepage|marketing|launch|waitlist|promo|hero|brand site)\b/,
  dashboard: /\b(dashboard|analytics|admin|metrics|track|stats?|report|chart|monitor|crm|internal|back office|spreadsheet|table)\b/,
  booking: /\b(book a|book an|booking|bookings|appointment|appointments|schedule|scheduling|calendar|salon|barber|reservation|reserve|slot|clinic|session|chair)\b/,
  commerce: /\b(shop|store|ecommerce|sell|selling|product|products|checkout|cart|pay|payment|payments|deposit|order|orders|inventory|marketplace|price|pricing|subscription|merch)\b/,
  social: /\b(social|feed|post|posts|community|chat|message|messages|messaging|forum|friends|follow|followers|discussion|group|share|sharing|profile|dating|book club|book clubs|bookclub)\b/,
  music: /\b(music|song|songs|track|tracks|album|albums|playlist|audio|band|artist|artists|beat|beats|sample|samples|podcast|dj|player|listen|listening|stream|streaming)\b/,
  game: /\b(game|games|gaming|play|player|level|levels|score|scores|quest|arcade|puzzle|tournament|leaderboard|rpg|multiplayer|esports)\b/,
  portfolio: /\b(portfolio|gallery|showcase|designer|creative|moodboard|inspiration|art|artwork|photography|photographer|case study|work|resume|freelance)\b/,
  tool: /\b(tool|tools|cli|terminal|command|developer|code|coding|editor|note|notes|project|projects|task|tasks|issue|issues|api|agent|ai|automation|productivity|docs|documentation|deploy|database|git)\b/,
  mobile: /\b(mobile|ios|android|phones?|flight|flights|fitness|running|workout|travel|trip|bank|banking|budget|wellness|habit|habits|learning|lessons|ride|delivery|camera|photo)\b/,
};

const FUNCTION_CATEGORIES: Record<string, Category[]> = {
  capture: ['tool', 'booking'],
  accounts: ['dashboard', 'social'],
  payments: ['commerce', 'booking'],
  bookings: ['booking', 'mobile'],
  search: ['dashboard', 'commerce', 'tool'],
  uploads: ['portfolio', 'social'],
  notifications: ['booking', 'social'],
  admin: ['dashboard', 'tool'],
  share: ['social', 'portfolio'],
  offline: ['tool', 'mobile'],
  reports: ['dashboard'],
  pdf: ['dashboard', 'tool'],
  cli: ['tool'],
  rsvp: ['social', 'booking'],
  game: ['game'],
  timer: ['tool', 'mobile'],
  quiz: ['game'],
  lending: ['commerce', 'booking'],
  calc: ['commerce', 'dashboard'],
  seating: ['booking'],
  due: ['dashboard', 'booking'],
  ai: ['tool'],
  portfolio: ['portfolio', 'landing'],
  music: ['music', 'social'],
  mobile: ['mobile'],
};

function luma(hex: string): number {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  if (Number.isNaN(n)) return 128;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Ranks the whole library for one idea. The same library gives a booking idea different cards than a music idea. */
export function rankLibrary(
  raw: string,
  functions: string[] = [],
  cards: HarvestedCard[] = LIBRARY,
  learning?: SkillOptState | null,
  taste?: TasteProfile | null,
  team?: TeamStandards | null,
): RankedCard[] {
  const text = raw.toLowerCase();
  const ideaCategory = guessCategory(raw);
  const ideaWords = new Set(words(raw));
  const ideaForms = new Set<string>();
  ideaWords.forEach((word) => forms(word).forEach((form) => ideaForms.add(form)));

  const categoryScore = new Map<Category, number>();
  const categoryReason = new Map<Category, string>();
  CATEGORIES.forEach((category) => {
    if (CATEGORY_HINTS[category].test(text)) {
      categoryScore.set(category, (categoryScore.get(category) ?? 0) + INTENT_CATEGORY_WEIGHT);
      categoryReason.set(category, `${category} words in idea`);
    }
  });
  functions.forEach((id) => {
    (FUNCTION_CATEGORIES[id] ?? []).forEach((category) => {
      categoryScore.set(category, (categoryScore.get(category) ?? 0) + 4);
      if (!categoryReason.has(category)) categoryReason.set(category, `fits ${id} need`);
    });
  });

  const darkIdea = /\b(dark|night|black)\b/.test(text);
  const lightIdea = /\b(light|paper|warm|white|bright)\b/.test(text);

  const scored = cards.map((card, index) => {
    const reasons: string[] = [];
    let score = categoryScore.get(card.category as Category) ?? 0;
    if (score > 0) reasons.push(categoryReason.get(card.category as Category) ?? `${card.category} fit`);

    if (text.includes(card.name.toLowerCase())) {
      score += 8;
      reasons.unshift(`name: ${card.name}`);
    }

    const tagHits: string[] = [];
    card.tags.forEach((tag) => {
      const tagForms = [tag, ...forms(tag)];
      if (tag.includes(' ')) {
        if (text.includes(tag)) tagHits.push(tag);
      } else if (tagForms.some((form) => ideaWords.has(form) || ideaForms.has(form))) {
        tagHits.push(tag);
      }
    });
    if (tagHits.length > 0) {
      score += tagHits.length * 3;
      reasons.push(`tag ${tagHits.slice(0, 2).join(', ')}`);
    }

    const fieldWords = new Set([
      ...words(card.why),
      ...words(card.layout),
      ...words(card.components),
      ...words(card.stack),
      ...words(card.category),
    ]);
    let fieldHits = 0;
    ideaWords.forEach((word) => {
      if (fieldWords.has(word) || forms(word).some((form) => fieldWords.has(form))) fieldHits += 1;
    });
    if (fieldHits > 0) score += Math.min(6, fieldHits) * 0.8;

    const groundLuma = luma(card.tokens.ground);
    if (darkIdea && groundLuma < 90) score += 1.5;
    if (lightIdea && groundLuma > 175) score += 1.5;

    const learned = learning ? cardLearnedScore(learning, card.id, ideaCategory) : 0;
    const learnedReason = learning ? cardLearnedReason(learning, card.id, ideaCategory) : '';
    const tasteMatch = taste ? tasteCardMatch(card, taste, ideaCategory) : { score: 0, reason: '' };
    const tasteReason = tasteMatch.reason;
    const teamMatch = team ? teamCardMatch(card, team) : { score: 0, sharedBy: '', reason: '' };
    const sharedReason = teamMatch.sharedBy ? `shared from ${teamMatch.sharedBy}` : '';
    const baseReasons = reasons.slice(0, 2);
    const allReasons = [sharedReason, tasteReason, learnedReason, ...baseReasons].filter(Boolean).slice(0, 2);
    return {
      card,
      score: Math.round((score + learned + Math.min(tasteMatch.score * TASTE_WEIGHT, TASTE_CAP) + teamMatch.score) * 10) / 10,
      reasons: allReasons,
      rank: index,
      learned,
      learnedReason,
      taste: Math.min(tasteMatch.score * TASTE_WEIGHT, TASTE_CAP),
      tasteReason,
      sharedBy: teamMatch.sharedBy || undefined,
    };
  });

  scored.sort((a, b) => b.score - a.score || a.rank - b.rank);
  return scored.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

/** Deterministic default order before an idea is typed: library category order from the seed. */
export function defaultLibraryOrder(cards: HarvestedCard[] = LIBRARY): RankedCard[] {
  return cards.map((card, index) => ({ card, score: 0, reasons: [card.category], rank: index + 1 }));
}

/** Category that fits a phrase, used for live GitHub supplements. */
export function guessCategory(text: string): Category {
  const lower = text.toLowerCase();
  let best: Category = 'tool';
  let bestHits = 0;
  CATEGORIES.forEach((category) => {
    const hits = (lower.match(CATEGORY_HINTS[category]) ?? []).length;
    if (hits > bestHits) {
      best = category;
      bestHits = hits;
    }
  });
  return best;
}

/** Short search phrase for live supplements: the idea's strongest words. */
export function searchPhrase(raw: string): string {
  const seen = new Set<string>();
  const list: string[] = [];
  words(raw).forEach((word) => {
    if (seen.has(word)) return;
    seen.add(word);
    list.push(word);
    if (list.length >= 5) return;
  });
  return list.slice(0, 5).join(' ');
}
