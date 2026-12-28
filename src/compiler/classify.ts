// Multi-label domain and product-shape classification (delta 3.2 and 13).
// Domain outranks taste and the generic catalogue. A domain without a shipped pack
// gets the honest generic fallback label, never fake domain specificity.
import type { Classification, ClassificationLabel, Confidence, RawAnswer, Signal } from './types.ts';
import { hasSignal } from './signals.ts';

export const SHIPPED_DOMAIN_PACKS = ['learning-game', 'generic-web-app'] as const;
export const SHIPPED_STYLE_PACKS = ['pixel-16bit', 'default-clean'] as const;

const DOMAIN_RULES: Array<{ id: string; patterns: RegExp[]; negatives?: RegExp[] }> = [
  { id: 'learning-game', patterns: [/\bteach|learn|study|study\w*|lesson|tutor|educat\w*|quiz\w*\b/i, /\b(game|playable|arcade|quest|level)\b/i] },
  { id: 'music-library', patterns: [/\b(music library|playlist|album|songs?|mp3|lossless|audio files?|play counts?)\b/i], negatives: [/\bteach|learning game\b/i] },
  { id: 'booking-service', patterns: [/\b(book(?:ing)?|appointment|salon|barber|reservation|availability|no-show)\b/i] },
  { id: 'commerce-store', patterns: [/\b(store|shop|commerce|checkout|cart|sell|ceramics|products?)\b/i] },
  { id: 'dashboard-analytics', patterns: [/\b(dashboard|analytics|metrics|chart|sales report|kpi)\b/i] },
  { id: 'social-community', patterns: [/\b(social app|community|forum|feed|book club|friends feed)\b/i] },
  { id: 'creative-editor', patterns: [/\b(editor|drawing|cad|photo editor|design tool|paint)\b/i] },
  { id: 'productivity-tracker', patterns: [/\b(todo|to-do|task|notes?|habit|tracker|planner|journal)\b/i] },
  { id: 'media-player', patterns: [/\b(player|video player|podcast|streaming)\b/i] },
  { id: 'developer-tool', patterns: [/\b(cli|developer tool|api client|dev tool|compiler|debugger)\b/i] },
  { id: 'portfolio-content', patterns: [/\b(portfolio|landing page|website|blog|magazine)\b/i] },
  { id: 'simulation', patterns: [/\b(simulation|simulator|sandbox|physics)\b/i] },
  { id: 'finance', patterns: [/\b(finance|budget|invoice|expense|accounting)\b/i] },
  { id: 'health-fitness', patterns: [/\b(fitness|workout|health|meal planner|recipe)\b/i] },
  { id: 'chat-ai-tool', patterns: [/\b(chatbot|chat app|ai assistant|ai tool|mcp)\b/i] },
];

const SHAPE_RULES: Array<{ id: string; patterns: RegExp[] }> = [
  { id: 'game', patterns: [/\b(video game|game|playable|arcade|quest)\b/i] },
  { id: 'player', patterns: [/\b(player|play music|play tracks|playlist)\b/i] },
  { id: 'storefront', patterns: [/\b(store|shop|checkout|cart|products?)\b/i] },
  { id: 'dashboard', patterns: [/\b(dashboard|analytics|metrics|report)\b/i] },
  { id: 'editor', patterns: [/\b(editor|drawing|paint|design tool)\b/i] },
  { id: 'feed', patterns: [/\b(feed|social|community|forum)\b/i] },
  { id: 'tracker', patterns: [/\b(tracker|todo|to-do|habit|planner|budget|fitness)\b/i] },
  { id: 'workflow', patterns: [/\b(booking|schedule|workflow|approval|pipeline)\b/i] },
  { id: 'generator', patterns: [/\b(generator|generate|writer|summarizer)\b/i] },
  { id: 'companion', patterns: [/\b(companion|coach|assistant|buddy)\b/i] },
  { id: 'crud-app', patterns: [/\b(manage|catalog|catalogue|list|records?|crud)\b/i] },
];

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

export function classify(answers: RawAnswer[], signals: Signal[]): Classification {
  const fullText = answers.filter((a) => a.id !== 'name').map((a) => a.text).join('. ');
  const labels: ClassificationLabel[] = [];
  for (const rule of DOMAIN_RULES) {
    const score = scoreOf(rule.patterns, fullText, rule.negatives);
    if (score > 0) labels.push({ id: rule.id, score, confidence: tier(score), packShipped: (SHIPPED_DOMAIN_PACKS as readonly string[]).includes(rule.id) });
  }
  const learningCue = hasSignal(signals, 'intent', 'domain:learning') && hasSignal(signals, 'intent', 'product-shape:game');
  if (learningCue) {
    const existing = labels.find((label) => label.id === 'learning-game');
    if (existing) {
      existing.score = Math.max(existing.score, 3);
      existing.confidence = 'high';
    } else {
      labels.push({ id: 'learning-game', score: 3, confidence: 'high', packShipped: true });
    }
  }
  labels.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const top = labels[0];
  const domain = top?.id ?? 'generic-web-app';
  const topScore = top?.score ?? 0;

  const shapeLabels = SHAPE_RULES.map((rule) => ({ id: rule.id, score: scoreOf(rule.patterns, fullText) })).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const learningShape = domain === 'learning-game' ? 'game' : shapeLabels[0]?.id ?? 'crud-app';

  const stylePixel = hasSignal(signals, 'style', 'style:pixel-16bit');
  const stylePackIds = stylePixel ? ['pixel-16bit'] : ['default-clean'];

  const shippedTop = top && top.packShipped ? top.id : null;
  const domainPackIds = [shippedTop ?? 'generic-web-app'];
  const genericFallback = shippedTop === null;
  const fallbackLabel = genericFallback
    ? `generic-web-app pack (honest fallback): ${domain === 'generic-web-app' ? 'no specific domain pack matched' : `the ${domain} domain pack is not shipped yet`}`
    : `${domainPackIds[0]} pack, deterministic, no model lane`;

  const alternatives: ClassificationLabel[] = labels.slice(0, 4).map((label) => ({ ...label }));
  if (alternatives.length === 0) alternatives.push({ id: 'generic-web-app', score: 0, confidence: 'low', packShipped: true });

  return {
    domain,
    shape: learningShape,
    confidence: topScore >= 3 ? 'high' : topScore >= 2 ? 'medium' : 'low',
    alternatives,
    domainPackIds,
    stylePackIds,
    genericFallback,
    fallbackLabel,
  };
}
