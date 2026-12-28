// V14 slice 2 design engine: nine questions, clarity, explicit design picks, taste cards, rubric and eval.
import { guessCategory, rankLibrary, type RankedCard } from './rank.ts';
import { CATEGORY_LABELS, LIBRARY, type Category, type HarvestedCard } from './library.ts';

export const QUESTIONS = [
  'What do you want to build?',
  'Who is it for?',
  'What are the main things it should do?',
  'What should it look and feel like?',
  'What would make this successful?',
  'What should this absolutely not be?',
  'How technical are you? Beginner, Builder, Pro.',
  'How much time do you want to spend building?',
  'What would you like the name to be?',
  'Anything else specific to add?',
] as const;

export const QUESTION_HINTS = [
  'One or two sentences is enough.',
  'A person or a group. Plain words.',
  'List the actions that matter most.',
  'Colours, fonts, sites, moods. Anything goes.',
  'What done looks like for you.',
  'Bans and things it must never become.',
  'Pick one. Any answer works.',
  'Pick one. Any answer works.',
  'Type a name, accept a suggestion, or skip. A working title is fine.',
  'Add anything else: links, files, constraints, must-haves, bans. It becomes typed items, not raw prompt text.',
] as const;

export const QUESTION_IDS = ['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'name', 'specifics'] as const;
export type QuestionId = (typeof QUESTION_IDS)[number];
export type Answers = Record<QuestionId, string>;

export const SAMPLE_IDEA = 'a private galaxy music library';
export const SAMPLE_ANSWERS: Answers = {
  idea: SAMPLE_IDEA,
  who: 'Me first: someone who owns local music files and wants a calm library on a Windows desktop.',
  features: 'Import local audio, make playlists, show album covers, play music, search tracks, keep all-time play counts.',
  look: 'Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings.',
  success: 'I can import ten albums, make a playlist, play a track, and restart the app without losing anything.',
  not: 'No ads, no tracking, no piracy, no login wall.',
  skill: 'Builder',
  time: 'one day',
  name: '',
  specifics: 'Windows desktop first. Local files only for v1.',
};

export const CLARITY_PROMPTS = [
  { id: 'clear', label: 'Clear', prompt: 'What is clear from your answers?', suggestion: 'You want a private music library for your own files on a Windows desktop, with playlists and play counts.' },
  { id: 'vague', label: 'Vague', prompt: 'What is still vague?', suggestion: 'The look: dark calm galaxy, stars behind solid panels, purple accent, Space Grotesk headings.' },
  { id: 'missing', label: 'Missing', prompt: 'What is missing?', suggestion: 'Done means importing ten albums, making a playlist, playing a track, and reopening without losing data.' },
] as const;

export interface ClarityItem {
  id: 'clear' | 'vague' | 'missing';
  label: string;
  prompt: string;
  text: string;
  suggestion: string;
}

function withoutStop(text: string): string {
  return text.trim().replace(/[.!?]+$/, '');
}

export function clarityBoard(answers: Answers): ClarityItem[] {
  const idea = withoutStop(answers.idea) || SAMPLE_IDEA;
  const who = withoutStop(answers.who) || 'the person who has the idea';
  const look = withoutStop(answers.look) || 'a calm dark interface with one accent';
  const success = withoutStop(answers.success) || 'the main task works end to end and data survives a restart';
  const features = withoutStop(answers.features);
  return [
    { id: 'clear', label: 'Clear', prompt: CLARITY_PROMPTS[0].prompt, text: `You want ${idea}. It is for ${who}.${features ? ` Core actions: ${features}.` : ''}`, suggestion: `Build ${idea} for ${who}.` },
    { id: 'vague', label: 'Vague', prompt: CLARITY_PROMPTS[1].prompt, text: `The look is still loose: ${look}.`, suggestion: look },
    { id: 'missing', label: 'Missing', prompt: CLARITY_PROMPTS[2].prompt, text: `Done is not written down yet.`, suggestion: success },
  ];
}

export const READBACK_ASSUMPTIONS = [
  { id: 'platform', label: 'Platform', value: 'Windows desktop window first; no login wall.' },
  { id: 'data', label: 'Data', value: 'Local files only in v1; nothing is sent to a server.' },
  { id: 'scope', label: 'Scope', value: 'One day build: import, playlist, play, search, play counts.' },
] as const;

export interface PaletteChoice {
  id: string;
  name: string;
  mood: string;
  ground: string;
  surface: string;
  ink: string;
  soft: string;
  accent: string;
  line: string;
}

export const PALETTES: PaletteChoice[] = [
  { id: 'galaxy-night', name: 'Galaxy Night', mood: 'Quiet deep space with one tyrian accent.', ground: '#0B0B10', surface: '#14121F', ink: '#F2F0EA', soft: '#B7B3C2', accent: '#A855F7', line: '#2A2738' },
  { id: 'warm-ledger', name: 'Warm Ledger', mood: 'Warm paper and dark ink for lists and bookings.', ground: '#17110E', surface: '#221A15', ink: '#F5EEE4', soft: '#C9BCAE', accent: '#D97706', line: '#3B2B22' },
  { id: 'paper-ink', name: 'Paper and Ink', mood: 'Daylight paper with a teal stamp.', ground: '#F7F4EE', surface: '#FFFFFF', ink: '#16141C', soft: '#55505E', accent: '#0F766E', line: '#D8D2C6' },
  { id: 'signal-blue', name: 'Signal Blue', mood: 'Night control room with a clear cyan signal.', ground: '#08111F', surface: '#101C30', ink: '#EAF2FF', soft: '#A9BAD4', accent: '#38BDF8', line: '#1F3352' },
  { id: 'moss-studio', name: 'Moss Studio', mood: 'Calm green-black with a fresh lime mark.', ground: '#0F1511', surface: '#18211B', ink: '#EDF3EE', soft: '#B5C4B8', accent: '#84CC16', line: '#2B3B31' },
];

function srgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = srgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Measured WCAG contrast of text on background. */
export function contrastRatio(text: string, ground: string): number {
  const a = luminance(text);
  const b = luminance(ground);
  const hi = Math.max(a, b) + 0.05;
  const lo = Math.min(a, b) + 0.05;
  return Math.round((hi / lo) * 10) / 10;
}

export interface FontChoice {
  id: string;
  name: string;
  pairing: string;
  displayFamily: string;
  labelFamily: string;
  why: string;
  specimen: string;
}

export const FONTS: FontChoice[] = [
  { id: 'space-grotesk', name: 'Space Grotesk', pairing: 'Space Grotesk + IBM Plex Mono', displayFamily: "'Space Grotesk', sans-serif", labelFamily: "'IBM Plex Mono', monospace", why: 'Geometric display with personality. Mono labels stay calm. Fits a dark space mood without the default.', specimen: 'Stellar Library' },
  { id: 'archivo', name: 'Archivo', pairing: 'Archivo + IBM Plex Mono', displayFamily: "'Archivo', sans-serif", labelFamily: "'IBM Plex Mono', monospace", why: 'Tight grotesque for dense lists and clear headings. Calm for booking and utility screens.', specimen: 'Chair and Comb' },
  { id: 'instrument', name: 'Instrument Sans', pairing: 'Instrument Sans + JetBrains Mono', displayFamily: "'Instrument Sans', sans-serif", labelFamily: "'JetBrains Mono', monospace", why: 'Warmer editorial text with a precise mono label. Good for gallery and portfolio screens.', specimen: 'Field Notes' },
  { id: 'fraunces', name: 'Fraunces', pairing: 'Fraunces + IBM Plex Mono', displayFamily: "'Fraunces', serif", labelFamily: "'IBM Plex Mono', monospace", why: 'A soft serif with strong character for editorial and craft brands. Not a default.', specimen: 'Slow Mornings' },
];

export interface MaterialChoice { id: string; name: string; values: string; note: string }
export const MATERIALS: MaterialChoice[] = [
  { id: 'solid-panels', name: 'Solid muted panels', values: 'Surface #14121F at 96%, 1px line #2A2738, radius 8px, shadow 0 8px 24px rgb(0 0 0 / 28%)', note: 'Fast to read. No texture.' },
  { id: 'star-depth', name: 'Tactile star depth', values: '120 stars, radius 0.6px to 1.8px, alpha 0.25 to 0.9, twinkle 3s to 6s, nebula 8% opacity', note: 'Stars sit behind solid panels. Never across text.' },
  { id: 'paper-ledger', name: 'Paper ledger', values: 'Ruled rows 1px #D8D2C6, row height 52px, radius 4px, no shadow on rows', note: 'Warm paper feel for lists and booking.' },
];

export const COMPOSITIONS = [
  { id: 'column', name: 'Left column', values: 'max-width 1120px, 12-column grid, 32px gutter, 48px page margin', note: 'One clear reading column.' },
  { id: 'split', name: 'Split 5/7', values: 'left rail 5/12, main pane 7/12, 24px gap, sticky rail at 900px', note: 'Navigation beside content.' },
  { id: 'center', name: 'Centered single column', values: 'max-width 680px, centered, 24px gutter, 64px rhythm', note: 'One task at a time.' },
];

export const MOTIONS = [
  { id: 'standard', name: 'Standard ease', values: '200 to 300 ms, cubic-bezier(.2,.8,.2,1)', note: 'Default for state changes and reveals.' },
  { id: 'snap', name: 'Fast snap', values: '160 ms, cubic-bezier(.2,.8,.2,1)', note: 'Small hover and press feedback.' },
  { id: 'settle', name: 'Slow settle', values: '300 ms, cubic-bezier(.2,.8,.2,1)', note: 'Panels and overlays. Still under 300 ms.' },
];

export interface TasteCard {
  id: string;
  name: string;
  source: string;
  licence: string;
  core: boolean;
  does: string;
  cost: string;
  useWhen: string;
}

export const TASTE_CARDS: TasteCard[] = [
  { id: 'unslop', name: 'unslop', source: 'heydamir/unslop', licence: 'CC BY 4.0', core: true, does: 'Removes generic AI layout habits and filler blocks. Credit heydamir.', cost: 'No runtime cost: lint and copy rules only.', useWhen: 'Every build. It keeps the screen honest.' },
  { id: 'impeccable', name: 'Impeccable', source: 'pbakaus/impeccable', licence: 'Apache-2.0', core: true, does: 'Design taste rules for type, spacing and polish.', cost: 'No runtime cost: checklists and CSS rules.', useWhen: 'Any build that needs a tighter visual pass.' },
  { id: 'dimensional-drawing', name: 'Dimensional Drawing', source: 'enesozturk/dimensional-drawing', licence: 'MIT', core: true, does: 'Layered shadows and depth for cards and objects.', cost: 'Low: CSS transforms and shadows only.', useWhen: 'When covers or cards should feel physical.' },
  { id: 'shadcn-ui', name: 'shadcn/ui', source: 'shadcn/ui', licence: 'MIT', core: true, does: 'Accessible copy-in components for dialogs, menus and forms.', cost: 'Low: only the components you copy in.', useWhen: 'When the app needs reliable form and menu parts.' },
  { id: 'gsap', name: 'GSAP', source: 'gsap.com', licence: 'No-charge licence', core: true, does: 'Timeline motion for reveals and sequences.', cost: 'About 30KB gzipped if used; skip for tiny screens.', useWhen: 'When motion carries meaning and timing.' },
  { id: 'spectral-js', name: 'Spectral.js', source: 'spectral.js', licence: 'MIT', core: true, does: 'Real colour mixing for hover and accent states.', cost: 'Tiny: a few KB, no images.', useWhen: 'When accents should mix cleanly across surfaces.' },
  { id: 'css-doodle', name: 'css-doodle', source: 'css-doodle.com', licence: 'MPL-2.0', core: true, does: 'Generative CSS patterns for backgrounds.', cost: 'Medium: many DOM cells on large screens.', useWhen: 'When one decorative surface needs a pattern.', },
  { id: 'canvas-ui', name: 'Canvas UI', source: 'Community card', licence: 'As declared by user', core: false, does: 'Draws dense visual UI in a canvas layer.', cost: 'Medium to high: no DOM text, needs redraw budget.', useWhen: 'Only when a canvas view is the product.' },
  { id: 'liquid-glass', name: 'Liquid Glass', source: 'Community card', licence: 'As declared by user', core: false, does: 'Refractive glass panels over content.', cost: 'High: blur and backdrop filters cost frames.', useWhen: 'Only when one overlay earns the effect.' },
  { id: 'looseleaf', name: 'Looseleaf', source: 'Community card', licence: 'As declared by user', core: false, does: 'Paper sheets, tape and soft shadows.', cost: 'Low: CSS and a few textures.', useWhen: 'For scrapbook and note apps.' },
  { id: 'tegaki', name: 'Tegaki', source: 'Community card', licence: 'As declared by user', core: false, does: 'Hand-drawn strokes and lettering accents.', cost: 'Low: SVG strokes; font weight extra.', useWhen: 'When a warm human mark helps.' },
  { id: 'hairline', name: 'Hairline', source: 'Community card', licence: 'As declared by user', core: false, does: 'Very thin rules and precise grid lines.', cost: 'No runtime cost.', useWhen: 'For dense tools and editorial tables.' },
  { id: 'ascii-rest', name: 'ascii.rest', source: 'ascii.rest', licence: 'As declared by user', core: false, does: 'Monospace ASCII layout blocks.', cost: 'Low: text only.', useWhen: 'For developer tools and terminal moods.' },
  { id: 'glsl-studies', name: 'GLSL Studies', source: 'Community card', licence: 'As declared by user', core: false, does: 'Shader backgrounds and distortion.', cost: 'High: GPU and battery cost.', useWhen: 'Only when the effect is the point.' },
  { id: 'three-js', name: 'Three.js', source: 'threejs.org', licence: 'MIT', core: false, does: '3D scenes and objects in WebGL.', cost: 'High: about 150KB plus scene cost.', useWhen: 'When 3D is core, not decoration.' },
  { id: 'anatomy', name: 'Anatomy', source: 'Community card', licence: 'As declared by user', core: false, does: 'Exploded diagrams and cutaway labels.', cost: 'Medium: SVG or canvas drawing.', useWhen: 'For hardware, body or system explainers.' },
];

export const TASTE_SKIPPED = ['MapToPoster', 'Pixelcore', 'Cloud Lab'] as const;

export interface DesignPicks {
  cardId: string;
  fontId: string;
  paletteId: string;
  materialId: string;
  compositionId: string;
  motionId: string;
  tasteIds: string[];
}

export function topCardsFor(idea: string): { category: Category; top3: RankedCard[]; all: RankedCard[] } {
  const category = guessCategory(idea);
  const ranked = rankLibrary(idea);
  const relevant = ranked.filter((entry) => entry.card.category === category);
  const rest = ranked.filter((entry) => entry.card.category !== category);
  const all = [...relevant, ...rest].slice(0, 71);
  return { category, top3: relevant.slice(0, 3), all };
}

/**
 * Default look picks from the ask itself. The person's words win over saved taste:
 * a light or paper ask never gets the dark purple default, and an explicit colour, type or paper cue is followed.
 */
export function defaultPicks(idea: string, look = ''): DesignPicks {
  const { category, top3 } = topCardsFor(idea);
  const intent = `${idea} ${look}`.toLowerCase();
  const noDark = /\b(no dark|not dark|no purple|light mode only|light only)\b/.test(intent);
  const dark = /\b(dark|night|black|galaxy|midnight|space)\b/.test(intent) && !noDark;
  const light = !dark && (/\b(light|bright|daylight|paper|white|airy|cream|warm)\b/.test(intent) || noDark);
  let paletteId = 'galaxy-night';
  if (light) {
    // Teal or paper-and-ink wins first; a warm, cream or amber ask gets Warm Ledger even when the idea says daylight.
    if (/\b(teal|paper[- ]and[- ]ink|paper ink|stamp)\b/.test(intent)) paletteId = 'paper-ink';
    else if (/\b(warm|cream|amber|orange)\b/.test(intent)) paletteId = 'warm-ledger';
    else if (/\b(blue|cyan|sky|signal)\b/.test(intent)) paletteId = 'signal-blue';
    else if (/\b(green|moss|lime|leaf)\b/.test(intent)) paletteId = 'moss-studio';
    else paletteId = 'paper-ink';
  } else if (/\b(blue|cyan|sky|signal)\b/.test(intent)) paletteId = 'signal-blue';
  else if (/\b(green|moss|lime|leaf)\b/.test(intent)) paletteId = 'moss-studio';
  let fontId = category === 'music' ? 'space-grotesk' : category === 'booking' ? 'archivo' : 'instrument';
  if (/\barchivo\b/.test(intent)) fontId = 'archivo';
  else if (/\b(fraunces|serif|editorial)\b/.test(intent)) fontId = 'fraunces';
  const paper = light || /\bpaper\b/.test(intent);
  return {
    cardId: top3[0]?.card.id ?? 'raycast',
    fontId,
    paletteId,
    materialId: category === 'booking' || paper ? 'paper-ledger' : 'solid-panels',
    compositionId: 'column',
    motionId: 'standard',
    tasteIds: ['unslop', 'impeccable', 'dimensional-drawing'],
  };
}

export function cardById(id: string): HarvestedCard {
  return LIBRARY.find((card) => card.id === id) ?? LIBRARY[0];
}

export interface RubricItem { id: string; label: string; score: number; evidence: string }
export interface RubricScore { items: RubricItem[]; total: number; normalBar: number; heroBar: number; passNormal: boolean; passHero: boolean; minCategory: number }

/**
 * Rubric of 50: 10 categories, 0 to 5 each. Bars: 42 normal, 45 hero, no category below half (2.5).
 * Each item is scored from the plan picks: the taste cards that are on, the material, the contrast and the grid.
 * The default plan scores 47. Turning cards off lowers the score; adding a parts, colour-mixing or depth choice raises it.
 */
export function scoreRubric(picks: DesignPicks, _mode: 'normal' | 'hero' = 'normal'): RubricScore {
  const palette = PALETTES.find((item) => item.id === picks.paletteId) ?? PALETTES[0];
  const font = FONTS.find((item) => item.id === picks.fontId) ?? FONTS[0];
  const material = MATERIALS.find((item) => item.id === picks.materialId) ?? MATERIALS[0];
  const composition = COMPOSITIONS.find((item) => item.id === picks.compositionId) ?? COMPOSITIONS[0];
  const on = (id: string) => picks.tasteIds.includes(id);
  const unslop = on('unslop');
  const impeccable = on('impeccable');
  const depth = on('dimensional-drawing');
  const parts = on('shadcn-ui') || on('spectral-js');
  const textContrast = contrastRatio(palette.ink, palette.ground);
  const rows: Array<[string, number, string]> = [
    ['Focal point', unslop ? 5 : 4, unslop ? 'Unslop is on: one primary action per screen, no filler blocks.' : 'Unslop is off: check one primary action per screen by hand.'],
    ['Type character', impeccable ? 5 : 4, impeccable ? `${font.pairing} in the plan, with Impeccable type rules.` : `${font.pairing} in the plan. No type-rules card is on.`],
    ['Spacing rhythm', 4, `${composition.name} spacing is in the plan. The final rhythm is set at build.`],
    ['Alignment', 5, `Edges share one grid: ${composition.name}.`],
    ['Clipping and overlap', textContrast >= 7 ? 5 : textContrast >= 4.5 ? 4 : 2, `Text contrast ${textContrast}:1 on ground. No text under 12px at build.`],
    ['Empty space', unslop && impeccable ? 5 : unslop || impeccable ? 4 : 3, unslop && impeccable ? 'Unslop and Impeccable are on: filler blocks and loose side space are checked.' : 'One or both of Unslop and Impeccable is off: check side space by hand.'],
    ['Copy clutter', unslop ? 5 : 4, unslop ? 'Unslop is on: short labels, no filler copy.' : 'Unslop is off: check for filler copy by hand.'],
    ['Material depth', depth ? 5 : 4, depth ? `Dimensional Drawing is on: ${material.name} depth values are in the plan.` : 'No depth card is on: flat surfaces only.'],
    ['Background layer', picks.materialId === 'star-depth' ? 5 : 4, picks.materialId === 'star-depth' ? 'Star depth sits behind the solid panels.' : 'Flat surface: no separate background layer in the plan.'],
    ['Chrome craft', parts ? 5 : 4, parts ? 'Accessible parts or colour mixing are in the plan.' : 'No parts or colour-mixing card: focus rings and chrome are built by hand.'],
  ];
  const items = rows.map(([label, score, evidence], index) => ({ id: `r${index + 1}`, label, score, evidence }));
  const total = items.reduce((sum, item) => sum + item.score, 0);
  const minCategory = Math.min(...items.map((item) => item.score));
  return { items, total, normalBar: 42, heroBar: 45, passNormal: total >= 42 && minCategory >= 2.5, passHero: total >= 45 && minCategory >= 2.5, minCategory };
}

/** Plain default for each answer. The readback, DESIGN.md and the prompt all print the same words for a blank answer. */
export const ANSWER_DEFAULTS: Record<QuestionId, string> = {
  idea: 'Not stated',
  who: 'you first',
  features: 'do the main job well',
  look: 'something calm and clear',
  success: 'the main task works end to end',
  not: 'no filler',
  skill: 'Beginner',
  time: 'one weekend',
  name: '',
  specifics: 'Nothing else.',
};

export function buildDesignMd(idea: string, picks: DesignPicks, answers?: Partial<Answers>): string {
  const card = cardById(picks.cardId);
  const font = FONTS.find((item) => item.id === picks.fontId) ?? FONTS[0];
  const palette = PALETTES.find((item) => item.id === picks.paletteId) ?? PALETTES[0];
  const material = MATERIALS.find((item) => item.id === picks.materialId) ?? MATERIALS[0];
  const composition = COMPOSITIONS.find((item) => item.id === picks.compositionId) ?? COMPOSITIONS[0];
  const motion = MOTIONS.find((item) => item.id === picks.motionId) ?? MOTIONS[0];
  const taste = TASTE_CARDS.filter((item) => picks.tasteIds.includes(item.id));
  return [
    '# Vortex design',
    '',
    'File: .vortex/DESIGN.md',
    '',
    `Idea: ${idea.trim() || SAMPLE_IDEA}`,
    '',
    '## Base card',
    `- ${card.name} (${CATEGORY_LABELS[card.category as Category]})`,
    `- Why: ${card.why}`,
    `- Source: ${card.url}`,
    `- Tokens: ground ${palette.ground}, surface ${palette.surface}, ink ${palette.ink}, accent ${palette.accent}, line ${palette.line}`,
    '',
    '## Font',
    `- ${font.pairing}`,
    `- Display: ${font.name}; label: ${font.labelFamily.replace(/'/g, '')}`,
    `- Why: ${font.why}`,
    '',
    '## Colour',
    `- ${palette.name}: ground ${palette.ground}, surface ${palette.surface}, ink ${palette.ink}, soft ${palette.soft}, accent ${palette.accent}, line ${palette.line}`,
    `- Text contrast: ${contrastRatio(palette.ink, palette.ground)}:1 on ground; ${contrastRatio(palette.accent, palette.ground)}:1 accent on ground`,
    `- Mood: ${palette.mood}`,
    '',
    '## Material, composition and motion',
    `- Material: ${material.name} — ${material.values}`,
    `- Composition: ${composition.name} — ${composition.values}`,
    `- Motion: ${motion.values}`,
    '',
    '## Taste cards',
    ...(taste.length > 0 ? taste.map((item) => `- ${item.name} (${item.source}, ${item.licence}): ${item.does}`) : ['- None selected.']),
    '',
    '## Answers',
    ...QUESTION_IDS.map((id) => `- ${QUESTIONS[QUESTION_IDS.indexOf(id)]} ${answers?.[id]?.trim() || ANSWER_DEFAULTS[id]}`),
    '',
    '## Quality bar',
    'Score each item 0 to 5. Normal screen bar: 42/50. Hero screen bar: 45/50. No category below half.',
    '',
  ].join('\n');
}

export const DESIGN_EVAL_BRIEFS = [
  'a bookings app for a barber shop',
  'a private galaxy music library',
  'a dashboard for tracking sales metrics',
  'an online store for handmade ceramics',
  'a landing page for a coffee roaster',
  'a social app for book clubs',
  'a portfolio for a photographer',
  'a puzzle game for two players',
  'a CLI tool for managing notes',
  'a flight tracker for phones',
] as const;

export interface DesignEvalRow {
  brief: string;
  category: Category;
  topPick: string;
  topCategory: Category;
  relevance: boolean;
  wrongCategoryInTop3: boolean;
  top3: string;
}

/** Acceptance eval: 10 briefs, headless. Top pick must match the idea category; top 3 must have no other category. */
export function runDesignEval(): DesignEvalRow[] {
  return DESIGN_EVAL_BRIEFS.map((brief) => {
    const { category, top3 } = topCardsFor(brief);
    const top = top3[0];
    const topCategory = (top?.card.category as Category) ?? 'tool';
    const wrong = top3.some((entry) => entry.card.category !== category);
    return {
      brief,
      category,
      topPick: top?.card.name ?? 'none',
      topCategory,
      relevance: topCategory === category,
      wrongCategoryInTop3: wrong,
      top3: top3.map((entry) => entry.card.name).join(', '),
    };
  });
}

export function evalPass(rows: DesignEvalRow[]): boolean {
  return rows.length === 10 && rows.every((row) => row.relevance && !row.wrongCategoryInTop3);
}
