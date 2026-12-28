// Multi-label domain and product-shape classification (delta 3.2 and 13).
// Domain outranks taste and the generic catalogue. Only the pilot packs are shipped:
// learning-game, music-library, booking-service. Any other domain, and any non-software
// idea, gets the honest generic-web-app label with "no domain specificity claimed".
import type { Classification, ClassificationLabel, Confidence, RawAnswer, Signal } from './types.ts';
import { hasSignal } from './signals.ts';
import { chooseStylePack } from './packs/style/index.ts';

export const SHIPPED_DOMAIN_PACKS = ['learning-game', 'music-library', 'booking-service', 'campaign-outreach', 'generic-web-app'] as const;
export const SHIPPED_STYLE_PACKS = ['pixel-16bit', 'red-black-beige', 'analog-hardware', 'editorial-paper', 'dark-calm', 'bright-playful', 'brutalist', 'minimal-utility', 'cinematic', 'handmade', 'retro-computer', 'swiss-editorial', 'avalanche-ink', 'default-clean'] as const;

const DOMAIN_RULES: Array<{ id: string; patterns: RegExp[]; negatives?: RegExp[] }> = [
  { id: 'learning-game', patterns: [/\bteach|learn|study|study\w*|lesson|tutor|educat\w*|quiz\w*\b/i, /\b(game|playable|arcade|quest|level)\b/i] },
  { id: 'music-library', patterns: [/\b(music library|audio library|music player|local music|mp3|flac|lossless|audio files?|audio tracks?|vinyl rips?|play counts?|track plays?|mini-player|gapless|crossfade)\b/i], negatives: [/\bteach|learning game\b|music theory\b/i] },
  { id: 'booking-service', patterns: [/\b(book(?:ing)?\s+(?:page|system|site|form|link|app|flow|software)|appointments?|salon|barber|reservations?|no[- ]shows?|double[- ]book(?:ing|ed)?|reschedul(?:e|ing)|cancel or reschedule|book a (?:chair|slot|session|table|room|class|appointment)|reserve (?:a |the )?(?:slot|court|room|chair|table)|request (?:a )?(?:chair|slot|appointment)|availability rules|open slots?)\b/i], negatives: [/\bteach|learning game\b/i] },
  { id: 'campaign-outreach', patterns: [/\b(cold outreach|outreach campaigns?|campaign board|campaign list|campaign tracker|next[- ]action queue|follow[- ]up (?:planning|planner|queue|sequence)|outreach queue|prospect research|research briefs?|prospect list|send queue|deliverability tracking|suppression list|reply classification|human[- ]approved batches|outreach pipeline)\b/i], negatives: [/\bworksheet|quiz|learning game\b/i] },
  { id: 'commerce-store', patterns: [/\b(store|shop|commerce|checkout|cart|sells?|ceramics|storefront|products? (?:for sale|catalog|catalogue|page|shop|store))\b/i], negatives: [/\bbooking|appointment|barber|salon|reservation\b/i] },
  { id: 'dashboard-analytics', patterns: [/\b(dashboard|analytics|metrics|chart|sales report|kpi)\b/i] },
  { id: 'social-community', patterns: [/\b(social app|community|forum|feed|book club|friends feed)\b/i] },
  { id: 'creative-editor', patterns: [/\b(editor|drawing|cad|photo editor|design tool|paint)\b/i] },
  { id: 'productivity-tracker', patterns: [/\b(todo|to-do|tasks?|notes?|habit|tracker|planner|journal|reading list|book list)\b/i] },
  { id: 'media-player', patterns: [/\b(player|video player|podcast|streaming)\b/i], negatives: [/\bmusic library|flac|tracks?\b/i] },
  { id: 'developer-tool', patterns: [/\b(cli|developer tool|api client|dev tool|compiler|debugger)\b/i] },
  { id: 'portfolio-content', patterns: [/\b(portfolio|landing page|website|blog|magazine)\b/i] },
  { id: 'simulation', patterns: [/\b(simulation|simulator|sandbox|physics)\b/i] },
  { id: 'finance', patterns: [/\b(finance|budget|invoice|expense|accounting)\b/i] },
  { id: 'health-fitness', patterns: [/\b(fitness|workout|health|meal planner|recipe)\b/i] },
  { id: 'chat-ai-tool', patterns: [/\b(chatbot|chat app|ai assistant|ai tool|mcp)\b/i] },
];

const SHAPE_RULES: Array<{ id: string; patterns: RegExp[] }> = [
  { id: 'game', patterns: [/\b(video game|game|playable|arcade|quest)\b/i] },
  { id: 'player', patterns: [/\b(player|play music|play tracks|playlist|playback)\b/i] },
  { id: 'storefront', patterns: [/\b(storefront|store|shop|checkout|cart|products? (?:for sale|catalog|catalogue|listing|grid))\b/i] },
  { id: 'dashboard', patterns: [/\b(dashboard|analytics|metrics|report)\b/i] },
  { id: 'editor', patterns: [/\b(editor|drawing|paint|design tool)\b/i] },
  { id: 'feed', patterns: [/\b(feed|social|community|forum)\b/i] },
  { id: 'tracker', patterns: [/\b(tracker|todo|to-do|habit|planner|budget|fitness|reading list)\b/i] },
  { id: 'workflow', patterns: [/\b(booking|schedule|workflow|approval|pipeline|appointment)\b/i] },
  { id: 'generator', patterns: [/\b(generator|generate|writer|summarizer)\b/i] },
  { id: 'companion', patterns: [/\b(companion|coach|assistant|buddy)\b/i] },
  { id: 'crud-app', patterns: [/\b(manage|catalog|catalogue|list|records?|crud)\b/i] },
];

// Software artifact words. A brief without any of these, and with a real-world activity
// or place, is a non-software idea and gets a redirect block, never a fake app.
const SOFTWARE_WORDS = /\b(app|application|website|web app|web site|site|platform|tool|game|software|system|dashboard|tracker|editor|player|reader|bot|portal|saas|cli|api|service booking|booking system|booking page|online|digital|database|program)\b/i;
// A negated software word ("no software", "no app", "no online form") says the idea is not software.
// Remove negated phrases before the software-word check so a negation cannot invert the result.
const NEGATED_SOFTWARE = /\b(?:no|not|never|without|avoid|do not|don't)\s+(?:a\s+|an\s+|any\s+)?(?:software|apps?|applications?|websites?|web apps?|web sites?|sites?|platforms?|tools?|games?|systems?|dashboards?|trackers?|editors?|players?|readers?|bots?|portals?|saas|cli|apis?|online|digital|databases?|programs?|service booking|booking systems?|booking pages?)\b/gi;
const NON_SOFTWARE_CUES: RegExp[] = [
  /\b(open|start|run|launch|plan|organi[sz]e|host)\s+(a|an|my|our|the)\s+(cinema|film club|film night|cinema night|caf[eé]|restaurant|bakery|bookshop|bookstore|community garden|street party|market stall|supper club|reading group|walking group|repair caf[eé])\b/i,
  /\b(non[- ]software|not (?:a )?software|physical (?:business|product|event)|real[- ]world event)\b/i,
  /\b(plant care|watering rota|watering schedule|street party|neighbourhood cinema|neighborhood cinema|community garden|supper club)\b/i,
];

export function isNonSoftware(fullText: string): boolean {
  const text = fullText.replace(/\s+/g, ' ').trim();
  if (!text) return false;
  const withoutNegatedSoftware = text.replace(NEGATED_SOFTWARE, ' ');
  if (SOFTWARE_WORDS.test(withoutNegatedSoftware)) return false;
  return NON_SOFTWARE_CUES.some((pattern) => pattern.test(text));
}

function scoreOf(rules: RegExp[], text: string, negatives?: RegExp[]): number {
  let score = 0;
  for (const pattern of rules) if (pattern.test(text)) score += 1;
  if (negatives) for (const pattern of negatives) if (pattern.test(text)) score -= 2;
  return score;
}

function tier(score: number): Confidence {
  if (score >= 2) return 'high';
  if (score === 1) return 'medium';
  return 'low';
}

function boost(labels: ClassificationLabel[], id: string, score: number, packShipped: boolean): void {
  const existing = labels.find((label) => label.id === id);
  if (existing) {
    existing.score = Math.max(existing.score, score);
    existing.confidence = score >= 3 ? 'high' : score === 2 ? 'medium' : 'low';
  } else {
    labels.push({ id, score, confidence: score >= 3 ? 'high' : score === 2 ? 'medium' : 'low', packShipped });
  }
}

export function classify(answers: RawAnswer[], signals: Signal[]): Classification {
  // The anti-vision answer lists bans ("no invented metrics") and a backlog sentence is not
  // part of version one; neither must vote for a domain or product shape.
  const fullText = answers
    .filter((a) => a.id !== 'name' && a.id !== 'antiVision')
    .flatMap((a) => a.text.split(/(?<=[.!?])\s+/))
    .filter((sentence) => !/\b(backlog|not mvp|not in (?:the )?mvp|out of scope|deferred|later idea|only for fun|no commitment)\b/i.test(sentence))
    .join('. ');
  const nonSoftware = isNonSoftware(fullText);
  const shapeLabels = SHAPE_RULES.map((rule) => ({ id: rule.id, score: scoreOf(rule.patterns, fullText) })).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  if (nonSoftware) {
    return {
      domain: 'non-software',
      shape: 'non-software',
      confidence: 'high',
      alternatives: [{ id: 'non-software', score: 3, confidence: 'high', packShipped: false }],
      domainPackIds: ['generic-web-app'],
      stylePackIds: fallbackStylePack(signals, answers),
      genericFallback: true,
      fallbackLabel: 'generic-web-app honest fallback (non-software idea): no domain specificity claimed; redirect block, not an app',
    };
  }

  const labels: ClassificationLabel[] = [];
  for (const rule of DOMAIN_RULES) {
    // learning-game needs both a learning cue and a game cue; a classroom tool with no game is not a game pack.
    const score = rule.id === 'learning-game'
      ? (rule.patterns.every((pattern) => pattern.test(fullText)) ? scoreOf(rule.patterns, fullText, rule.negatives) : 0)
      : scoreOf(rule.patterns, fullText, rule.negatives);
    if (score > 0) labels.push({ id: rule.id, score, confidence: tier(score), packShipped: (SHIPPED_DOMAIN_PACKS as readonly string[]).includes(rule.id) });
  }
  const learningCue = hasSignal(signals, 'intent', 'domain:learning') && hasSignal(signals, 'intent', 'product-shape:game');
  if (learningCue && !hasSignal(signals, 'intent', 'domain:music-library')) boost(labels, 'learning-game', 3, true);
  if (hasSignal(signals, 'intent', 'domain:music-library')) boost(labels, 'music-library', 3, true);
  if (hasSignal(signals, 'intent', 'domain:booking-service')) boost(labels, 'booking-service', 3, true);

  labels.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const top = labels[0];
  const domain = top?.id ?? 'generic-web-app';
  const topScore = top?.score ?? 0;

  const DOMAIN_SHAPE: Record<string, string> = { 'learning-game': 'game', 'music-library': 'player', 'booking-service': 'workflow', 'campaign-outreach': 'tracker', 'commerce-store': 'storefront', 'productivity-tracker': 'tracker', 'dashboard-analytics': 'dashboard', 'creative-editor': 'editor', 'social-community': 'feed', 'portfolio-content': 'crud-app', 'media-player': 'player', 'chat-ai-tool': 'companion', 'developer-tool': 'workflow' };
  let shape = shapeLabels[0]?.id ?? 'crud-app';
  if (DOMAIN_SHAPE[domain]) shape = DOMAIN_SHAPE[domain];

  const shippedTop = top && top.packShipped ? top.id : null;
  const domainPackIds = [shippedTop ?? 'generic-web-app'];
  const genericFallback = shippedTop === null;
  const fallbackLabel = genericFallback
    ? `generic-web-app pack (honest fallback): ${domain === 'generic-web-app' ? 'no specific domain pack matched' : `the ${domain} domain pack is not shipped yet`}; no domain specificity claimed`
    : `${domainPackIds[0]} pack, deterministic, no model lane`;

  const alternatives: ClassificationLabel[] = labels.slice(0, 4).map((label) => ({ ...label }));
  if (alternatives.length === 0) alternatives.push({ id: 'generic-web-app', score: 0, confidence: 'low', packShipped: true });

  return {
    domain,
    shape,
    confidence: topScore >= 3 ? 'high' : topScore >= 2 ? 'medium' : 'low',
    alternatives,
    domainPackIds,
    stylePackIds: fallbackStylePack(signals, answers),
    genericFallback,
    fallbackLabel,
  };
}

function fallbackStylePack(signals: Signal[], answers: RawAnswer[]): string[] {
  if (hasSignal(signals, 'style', 'style:pixel-16bit')) return ['pixel-16bit'];
  const chosen = chooseStylePack(answers);
  return [chosen.packId];
}
