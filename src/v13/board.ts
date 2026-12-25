// V13 clarity engine (section 18): recommend overall, show selected collapsed,
// expand only unclear or taste-defining groups with max 3 choices.
import { CATEGORY_LABELS, type Category } from '../v2/library.ts';
import type { RankedCard } from '../v2/rank.ts';
import type { Palette, Recommendations, SkillLevel, V13Answers } from './core.ts';

export interface FontChoice {
  id: string;
  name: string;
  display: string;
  text: string;
  label: string;
  why: string;
  source: string;
  specimen: string;
  bannedDefault?: boolean;
}

export interface MaterialChoice {
  id: string;
  name: string;
  why: string;
  recipe: string[];
  source: string;
}

export interface BoardChoice {
  id: string;
  label: string;
  why: string;
  source: string;
  cost: string;
  time: string;
  detail: string;
}

export interface BoardGroup {
  id: string;
  label: string;
  clarity: 'clear' | 'unclear';
  clarityReason: string;
  expanded: boolean;
  selected: string[];
  choices: BoardChoice[];
  why: string;
  source: string;
  changeLabel: string;
}

export interface Board {
  skill: SkillLevel;
  groups: BoardGroup[];
  allGroups: BoardGroup[];
  counts: { shown: number; expanded: number; collapsed: number; choices: number; maxChoices: number };
  fonts: FontChoice[];
  materials: MaterialChoice[];
  palettes: Palette[];
  references: RankedCard[];
}

export const FONT_CHOICES: FontChoice[] = [
  {
    id: 'space-grotesk',
    name: 'Space Grotesk + IBM Plex Mono',
    display: 'Space Grotesk',
    text: 'Space Grotesk',
    label: 'IBM Plex Mono',
    why: 'Geometric display with personality. Mono metadata labels stay small and calm. Fits a dark space mood without the generic default.',
    source: 'Google Fonts, open licence',
    specimen: 'Space Grotesk 32/700  Stellar Library   14/400  Track title   IBM Plex Mono 12/500  TAGS',
  },
  {
    id: 'archivo',
    name: 'Archivo + IBM Plex Mono',
    display: 'Archivo',
    text: 'Archivo',
    label: 'IBM Plex Mono',
    why: 'Tight grotesque built for dense lists and clear headings. Calm for booking and utility screens.',
    source: 'Google Fonts, open licence',
    specimen: 'Archivo 32/700  Chair and Comb   14/400  Book a cut   IBM Plex Mono 12/500  SERVICES',
  },
  {
    id: 'instrument',
    name: 'Instrument Sans + JetBrains Mono',
    display: 'Instrument Sans',
    text: 'Instrument Sans',
    label: 'JetBrains Mono',
    why: 'Warmer editorial text with a precise mono label. Good for gallery and portfolio screens.',
    source: 'Google Fonts, open licence',
    specimen: 'Instrument Sans 32/700  Field Notes   14/400  Open the collection   JetBrains Mono 12/500  INDEX',
  },
  {
    id: 'inter-explicit',
    name: 'Inter + IBM Plex Mono',
    display: 'Inter',
    text: 'Inter',
    label: 'IBM Plex Mono',
    why: 'Generic default. Banned by anti-slop unless you pick it on purpose after seeing the alternatives.',
    source: 'Google Fonts, open licence',
    specimen: 'Inter 32/700  Default Look   14/400  Plain body   IBM Plex Mono 12/500  LABEL',
    bannedDefault: true,
  },
];

export const MATERIAL_CHOICES: MaterialChoice[] = [
  {
    id: 'star-depth',
    name: 'Tactile star depth',
    why: 'Star canvas sits behind solid panels. Varied star size and brightness, slow twinkle, muted nebula only as depth. No constellation lines across text.',
    recipe: [
      'Layers from back to front: ground #120E1E, star canvas (120 stars, radius .6px to 1.8px, alpha .25 to .9, twinkle 3s to 6s), muted nebula glow at 8 percent opacity in one corner, content panels 96 percent solid surface.',
      'Panels stay solid enough for reading: surface #1B1530 at 96 percent over the star layer, 1px line #332A52.',
      'No constellation lines across text. Constellation lines stay out of the content area or are removed.',
      'Album covers sit as tactile objects: 8px shadow, 1px rim light, hover lift 2px in 150ms.',
      'Star canvas pauses when the window is hidden and stops under reduced motion.',
    ],
    source: 'Vortex material recipe',
  },
  {
    id: 'muted-panel',
    name: 'Solid muted panels',
    why: 'Flat dark surfaces with hairline borders. Fast to read, no texture.',
    recipe: ['Flat ground, surface one step lighter, 1px line borders, 8px shadow only on overlays.', 'No gradients, no blur, no canvas layer.'],
    source: 'Vortex material recipe',
  },
  {
    id: 'paper-ledger',
    name: 'Paper ledger',
    why: 'Warm paper surface with ruled rows and crisp ink. Fits booking and list tools.',
    recipe: ['Ground #171126 dark ledger with raised row rules #382E57, 12px radius, no texture image.', 'Row hover raises to surface in 120ms.'],
    source: 'Vortex material recipe',
  },
];

export function fontChoicesFor(category: Category, lookText: string): FontChoice[] {
  const preferred = category === 'music' ? 'space-grotesk' : category === 'booking' ? 'archivo' : 'instrument';
  const lower = lookText.toLowerCase();
  const named = FONT_CHOICES.find((font) => !font.bannedDefault && (lower.includes(font.display.toLowerCase()) || lower.includes(font.text.toLowerCase())));
  const first = FONT_CHOICES.find((font) => font.id === (named?.id ?? preferred)) ?? FONT_CHOICES[0];
  return [first, ...FONT_CHOICES.filter((font) => font.id !== first.id)];
}

export function defaultFontFor(category: Category, lookText: string): FontChoice {
  const lower = lookText.toLowerCase();
  return FONT_CHOICES.find((font) => (lower.includes(font.display.toLowerCase()) || lower.includes(font.text.toLowerCase())) && !font.bannedDefault) ?? fontChoicesFor(category, lookText)[0];
}

export function defaultMaterialFor(category: Category, lookText: string): MaterialChoice {
  const lower = lookText.toLowerCase();
  if (/\b(space|galaxy|star|stars|glow|cosmos|nebula)\b/.test(lower)) return MATERIAL_CHOICES[0];
  if (category === 'booking') return MATERIAL_CHOICES[2];
  return MATERIAL_CHOICES[1];
}

function short(text: string, max = 80): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trim()}...` : clean;
}

export function buildBoard(answers: V13Answers, recs: Recommendations, skill?: SkillLevel): Board {
  const level = skill ?? answers.skill;
  const category = categoryFromRecs(recs);
  const lookText = `${answers.look} ${answers.specifics.look} ${answers.idea}`.toLowerCase();
  const lookProvided = answers.look.trim().length >= 24;
  const fontNamed = FONT_CHOICES.some((font) => lookText.includes(font.display.toLowerCase()));
  const colorNamed = /#[0-9a-f]{3,8}\b|\b(purple|blue|green|gold|red|teal|orange|pink|warm|cool|monochrome)\b/.test(lookText);
  const moodWords = /\b(space|galaxy|star|stars|glow|cosmos|calm|tactile|glass|nebula)\b/.test(lookText);
  const screensClear = ['music', 'booking', 'commerce', 'dashboard'].includes(category);
  const featuresProvided = answers.features.trim().length > 0;
  const successProvided = answers.success.trim().length > 0;

  const fonts = fontChoicesFor(category, lookText).slice(0, 3);
  const materials = MATERIAL_CHOICES.slice(0, 3);
  const defaultFont = defaultFontFor(category, lookText);
  const defaultMaterial = defaultMaterialFor(category, lookText);

  const refChoices: BoardChoice[] = recs.references.slice(0, 3).map((entry) => ({
    id: entry.card.id,
    label: `${entry.card.name} (${entry.card.category})`,
    why: entry.reasons.join('; ') || entry.card.why,
    source: entry.card.url,
    cost: 'Free',
    time: 'adapt at build',
    detail: `Screenshot public${entry.card.image}. Tokens: ground ${entry.card.tokens.ground}, surface ${entry.card.tokens.surface}, ink ${entry.card.tokens.ink}, accent ${entry.card.tokens.accent}, line ${entry.card.tokens.line}.`,
  }));
  const fontChoices: BoardChoice[] = fonts.map((font) => ({
    id: font.id,
    label: font.name,
    why: font.why,
    source: font.source,
    cost: 'Free',
    time: 'included',
    detail: `Specimen: ${font.specimen}`,
  }));
  const colorChoices: BoardChoice[] = recs.color.map((palette) => ({
    id: palette.id,
    label: palette.name,
    why: palette.why,
    source: 'Vortex local palette rules',
    cost: 'Free',
    time: 'included',
    detail: `Ground ${palette.tokens.ground}, surface ${palette.tokens.surface}, raised ${palette.tokens.raised}, ink ${palette.tokens.ink}, soft ${palette.tokens.soft}, accent ${palette.tokens.accent}, line ${palette.tokens.line}. Accent rule: ${palette.accentRule}`,
  }));
  const materialChoices: BoardChoice[] = materials.map((material) => ({
    id: material.id,
    label: material.name,
    why: material.why,
    source: material.source,
    cost: 'Free',
    time: '30 min',
    detail: material.recipe.join(' '),
  }));
  const screenChoices: BoardChoice[] = recs.screens.slice(0, 3).map((screen) => ({
    id: screen.name,
    label: screen.name,
    why: screen.why,
    source: 'Inferred from answers and category',
    cost: 'Free',
    time: 'core build',
    detail: `Primary action and four states are written into the developer prompt.${recs.screens.length > 3 ? ` Plus ${recs.screens.length - 3} more screens in the selected summary.` : ''}`,
  }));
  const featureChoices: BoardChoice[] = (recs.upgrades.length > 0 ? recs.upgrades : recs.inspiration).slice(0, 3).map((item) => ({
    id: item.id,
    label: item.title,
    why: item.why,
    source: item.source,
    cost: item.cost,
    time: item.time,
    detail: item.detail ?? '',
  }));
  const buildChoices: BoardChoice[] = recs.buildPieces.slice(0, 3).map((item) => ({
    id: item.id,
    label: item.title,
    why: item.why,
    source: item.source,
    cost: item.cost,
    time: item.time,
    detail: item.detail ?? '',
  }));
  const successChecks: BoardChoice[] = [
    { id: 'core', label: 'Core task works end to end', why: 'The main journey reaches a visible success state.', source: 'Vortex success rule', cost: 'Free', time: 'included', detail: 'Acceptance checks in the prompt prove it by command or click.' },
    { id: 'states', label: 'Every screen has empty, loading, error and success states', why: 'No dead or blank screens ship.', source: 'Anti-slop block', cost: 'Free', time: 'included', detail: 'Checked by the acceptance tests.' },
    { id: 'visual', label: 'Screenshot passes the visual rubric against the base reference', why: 'A functional pass with a visual fail is not done.', source: 'Vortex visual quality gate', cost: 'Free', time: 'included', detail: '1440 and 375 screenshots scored, maximum 3 visual delta passes.' },
  ];

  const g = (group: BoardGroup) => group;
  const lookGroup = g({
    id: 'look',
    label: 'Look references',
    clarity: lookProvided && recs.references.length > 0 ? 'clear' : 'unclear',
    clarityReason: lookProvided ? 'Your look answer and category pick a clear base reference.' : 'Your look answer is thin, so the visual direction needs a base reference.',
    expanded: !(lookProvided && recs.references.length > 0),
    selected: [refChoices[0]?.id ?? 'raycast'],
    choices: refChoices,
    why: `Base reference ${recs.references[0]?.card.name ?? 'Raycast'}: ${short(recs.references[0]?.card.why ?? 'calm dark layout', 70)}`,
    source: recs.references[0]?.card.url ?? 'vortex.local',
    changeLabel: recs.references.length > 3 ? `See all ${recs.references.length}` : 'Change',
  });
  const fontGroup = g({
    id: 'font',
    label: 'Font',
    clarity: fontNamed ? 'clear' : 'unclear',
    clarityReason: fontNamed ? 'You named a font in your look answer.' : 'Font character is taste-defining and no font was named. Inter is not the default.',
    expanded: !fontNamed,
    selected: [defaultFont.id],
    choices: fontChoices,
    why: `${defaultFont.name}: ${short(defaultFont.why, 80)}`,
    source: defaultFont.source,
    changeLabel: 'Change',
  });
  const colorGroup = g({
    id: 'color',
    label: 'Color',
    clarity: colorNamed ? 'clear' : 'unclear',
    clarityReason: colorNamed ? 'Your answers name a colour or mood that sets the palette.' : 'Palette is taste-defining and no colour was named.',
    expanded: !colorNamed,
    selected: [recs.color[0]?.id ?? 'card'],
    choices: colorChoices,
    why: `${recs.color[0]?.name ?? 'Card palette'}: ${short(recs.color[0]?.why ?? 'dark ground with one accent', 80)}`,
    source: 'Vortex local palette rules',
    changeLabel: 'Change',
  });
  const materialGroup = g({
    id: 'material',
    label: 'Material',
    clarity: moodWords ? 'unclear' : 'clear',
    clarityReason: moodWords ? 'Your look words describe a mood but not the material, light and depth recipe.' : 'Safe flat panel default fits this idea.',
    expanded: moodWords,
    selected: [defaultMaterial.id],
    choices: materialChoices,
    why: `${defaultMaterial.name}: ${short(defaultMaterial.why, 80)}`,
    source: defaultMaterial.source,
    changeLabel: 'Change',
  });
  const screensGroup = g({
    id: 'screens',
    label: 'Screens and flow',
    clarity: screensClear ? 'clear' : 'unclear',
    clarityReason: screensClear ? `The ${CATEGORY_LABELS[category].toLowerCase()} screen map is clear from the idea and category.` : 'Screen map is inferred and worth a look.',
    expanded: !screensClear,
    selected: recs.screens.map((screen) => screen.name),
    choices: screenChoices,
    why: `${recs.screens.map((screen) => screen.name).join(', ')}`,
    source: 'Inferred from answers and category',
    changeLabel: 'Change',
  });
  const featuresGroup = g({
    id: 'features',
    label: 'Features',
    clarity: featuresProvided ? 'clear' : 'unclear',
    clarityReason: featuresProvided ? 'Your main things answer sets the scope.' : 'Scope is inferred from the category and defaults.',
    expanded: !featuresProvided && level !== 'Beginner',
    selected: recs.upgrades.slice(0, 1).map((item) => item.id),
    choices: featureChoices.length > 0 ? featureChoices : recs.inspiration.slice(0, 3).map((item) => ({ id: item.id, label: item.title, why: item.why, source: item.source, cost: item.cost, time: item.time, detail: item.detail ?? '' })),
    why: featuresProvided ? short(answers.features, 90) : `Core ${CATEGORY_LABELS[category].toLowerCase()} defaults; upgrades stay optional.`,
    source: 'Your answers and category rules',
    changeLabel: 'Change',
  });
  const buildGroup = g({
    id: 'build',
    label: 'Build pieces',
    clarity: 'clear',
    clarityReason: 'Proven pieces are selected from the category. Safe default, details available on change.',
    expanded: false,
    selected: recs.buildPieces.map((item) => item.id),
    choices: buildChoices,
    why: `${recs.buildPieces.slice(0, 3).map((item) => item.title).join(', ')}${recs.buildPieces.length > 3 ? ` and ${recs.buildPieces.length - 3} more` : ''}`,
    source: 'Vortex stack library',
    changeLabel: 'Change',
  });
  const stackLine = recs.buildPieces.slice(0, 4).map((item) => item.title).join(', ');
  const stackGroup = g({
    id: 'stack',
    label: 'Stack',
    clarity: 'clear',
    clarityReason: 'Stack line is a safe default behind a collapsed group.',
    expanded: false,
    selected: ['stack'],
    choices: [{ id: 'stack', label: stackLine || 'Curated stack', why: 'Chosen for your skill and time budget.', source: 'Vortex stack library', cost: 'Free unless named', time: 'included', detail: stackLine }],
    why: stackLine,
    source: 'Vortex stack library',
    changeLabel: 'Change',
  });
  const successGroup = g({
    id: 'success',
    label: 'Success checks',
    clarity: successProvided ? 'clear' : 'unclear',
    clarityReason: successProvided ? 'Your success answer sets what done means.' : 'Success was not stated, so the checks are labeled assumptions.',
    expanded: !successProvided,
    selected: ['core', 'states', 'visual'],
    choices: successChecks,
    why: successProvided ? short(answers.success, 90) : 'Core task works, every screen has states, screenshots pass the visual rubric.',
    source: 'Your answers and Vortex quality gate',
    changeLabel: 'Change',
  });

  const allGroups = [lookGroup, fontGroup, colorGroup, materialGroup, screensGroup, featuresGroup, buildGroup, stackGroup, successGroup];
  const shownIds =
    level === 'Beginner'
      ? ['look', 'font', 'color', 'material', 'screens', 'build']
      : level === 'Builder'
        ? ['look', 'font', 'color', 'material', 'screens', 'features', 'build', 'success']
        : allGroups.map((group) => group.id);
  const groups = shownIds.map((id) => allGroups.find((group) => group.id === id)).filter((group): group is BoardGroup => Boolean(group));
  const expanded = groups.filter((group) => group.expanded).length;
  const choices = groups.reduce((sum, group) => sum + Math.min(level === 'Pro' ? 99 : 3, group.choices.length), 0);
  return {
    skill: level,
    groups,
    allGroups,
    counts: { shown: groups.length, expanded, collapsed: groups.length - expanded, choices, maxChoices: level === 'Pro' ? 99 : 3 },
    fonts,
    materials,
    palettes: recs.color,
    references: recs.references,
  };
}

function categoryFromRecs(recs: Recommendations): Category {
  return (recs.references[0]?.card.category as Category) ?? 'tool';
}

export function boardFor(answers: V13Answers, recs: Recommendations, skill?: SkillLevel): Board {
  return buildBoard(answers, recs, skill);
}

/** Visual rubric included in every prompt (section 16 item 7). */
export const VISUAL_RUBRIC = [
  'Score each item 0 to 5 in the final report and give one line of evidence from the 1440 and 375 screenshots. A functional pass with any item below 4 is not done.',
  '1. Focal point: one clear focal point on the main screen; nothing competes with it.',
  '2. Type character: chosen font pairing is used at the stated sizes and weights; no generic default fallback; uppercase micro-label budget kept.',
  '3. Spacing rhythm: spacing follows the scale; rows and cards line up on a grid.',
  '4. Alignment: columns and edges align; album or item column sits next to its title, not stranded across empty space.',
  '5. Clipping and overlap: no clipped button, no icon over placeholder text, no text under 12px.',
  '6. Empty space: empty right side or gaps are intentional, not a stranded table column.',
  '7. Copy clutter: no filler paragraphs, no repeated counts, no banner unless action is required.',
  '8. Material depth: material recipe is visible (solid panels over star depth where chosen); no random lines across text.',
  '9. Background layer: stars or texture have varied size and brightness and feel alive; no flat purple blob.',
  '10. Chrome craft: sidebar, player bar and focus rings match the tokens and reference density.',
].join('\n');

/** Deterministic translation of a simple iteration ask into a specific delta prompt (section 15). */
export interface IterationAsk {
  notLike: string;
  change: string;
  add: string;
  talk: string;
  category: string;
  detail: string;
}

export interface DeltaResult {
  deltaPrompt: string;
  summary: string;
  keep: string[];
  doNotTouch: string[];
  remove: string[];
  add: string[];
  files: string[];
  tokens: string[];
  acceptance: string[];
  pushback: string | null;
  questionOnly: boolean;
  text: string;
}
