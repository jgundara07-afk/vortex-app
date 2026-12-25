import type { DesignFence, ReferenceId } from '../types';

export interface ReferencePalette {
  ground: string;
  surface: string;
  ink: string;
  soft: string;
  accent: string;
  line: string;
}

export interface ReferenceSource {
  label: string;
  url: string;
}

export interface ReferenceDef {
  id: ReferenceId;
  name: string;
  /** A plain "in the spirit of" line for the chooser card. */
  closeTo: string;
  line: string;
  goodFor: string;
  tone: string;
  feel: string;
  /** Real product pages a person can open right now. No paid service or model call is used. */
  sources: ReferenceSource[];
  palette: ReferencePalette;
  type: {
    display: string;
    text: string;
    label: string;
    displayPx: number;
    titlePx: number;
    bodyPx: number;
    smallPx: number;
    labelPx: number;
    phoneDisplayPx: number;
    phoneBodyPx: number;
  };
  shape: {
    radius: number;
    base: number;
    margin: number;
    sectionGap: number;
    fieldGap: number;
    buttonHeight: number;
  };
  button: string[];
  grain: string;
  textureRule: string;
  never: string[];
}

export const REFERENCES: ReferenceDef[] = [
  {
    id: 'quiet-paper',
    name: 'Quiet paper',
    closeTo: "Claude's paper",
    line: 'Warm paper, serif headlines, one clay accent.',
    goodFor: 'Anything read close up: journals, planners and client portals.',
    tone: 'calm and plain',
    feel: 'Calm, literary, confident.',
    sources: [{ label: 'Claude', url: 'https://claude.ai' }],
    palette: {
      ground: '#F5EFE2',
      surface: '#FFFDF8',
      ink: '#23211D',
      soft: '#5C574E',
      accent: '#C96F4A',
      line: '#DCD3C2',
    },
    type: {
      display: 'Fraunces 600 for headlines',
      text: 'Inter 400 for text',
      label: 'IBM Plex Mono 500 for small labels',
      displayPx: 40,
      titlePx: 28,
      bodyPx: 18,
      smallPx: 14,
      labelPx: 12,
      phoneDisplayPx: 32,
      phoneBodyPx: 17,
    },
    shape: { radius: 6, base: 8, margin: 24, sectionGap: 64, fieldGap: 16, buttonHeight: 44 },
    button: ['44px tall, 6px corners.', 'Solid ink fill, paper text, 1px ink border.', 'One solid button per screen.'],
    grain: '4% warm paper grain, still.',
    textureRule:
      'Very slight warm paper grain at 4%. Keep it still and turn it off when someone asks for reduced motion.',
    never: ['pure white', 'cold blue', 'heavy drop shadows'],
  },
  {
    id: 'swiss-grid',
    name: 'Swiss grid',
    closeTo: "Linear and Stripe's docs",
    line: 'Chalk white, black ink, signal red, strict columns.',
    goodFor: 'Tools with lots of numbers or lists: dashboards, registers and admin.',
    tone: 'short and exact',
    feel: 'Exact, quick, no decoration.',
    sources: [
      { label: 'Linear', url: 'https://linear.app' },
      { label: 'Stripe docs', url: 'https://docs.stripe.com' },
    ],
    palette: {
      ground: '#FAFAF7',
      surface: '#FFFFFF',
      ink: '#111111',
      soft: '#575757',
      accent: '#D4462F',
      line: '#DCDAD4',
    },
    type: {
      display: 'Inter 600 for headlines with tight tracking',
      text: 'Inter 400 for text',
      label: 'IBM Plex Mono 500 for small labels',
      displayPx: 40,
      titlePx: 28,
      bodyPx: 18,
      smallPx: 14,
      labelPx: 12,
      phoneDisplayPx: 32,
      phoneBodyPx: 17,
    },
    shape: { radius: 0, base: 4, margin: 24, sectionGap: 56, fieldGap: 16, buttonHeight: 44 },
    button: ['44px tall, square corners.', 'Solid black fill, white text.', 'One solid button per screen.'],
    grain: 'No grain. Flat matte surface.',
    textureRule: 'No grain. Keep surfaces flat and matte.',
    never: ['rounded cards', 'drop shadows', 'more than one accent colour'],
  },
  {
    id: 'warm-ledger',
    name: 'Warm ledger',
    closeTo: 'Monzo and Wise',
    line: 'Cream paper, pine ink, brass accent, rounded fields.',
    goodFor: 'Money, bookings and everyday services people check on a phone.',
    tone: 'friendly and plain',
    feel: 'Friendly, steady, plain-spoken.',
    sources: [
      { label: 'Monzo', url: 'https://monzo.com' },
      { label: 'Wise', url: 'https://wise.com' },
    ],
    palette: {
      ground: '#F6F1E6',
      surface: '#FFFCF4',
      ink: '#1F3A2E',
      soft: '#52635A',
      accent: '#C58B2A',
      line: '#DED5C2',
    },
    type: {
      display: 'Fraunces 500 for headlines',
      text: 'Inter 400 for text',
      label: 'IBM Plex Mono 500 for small labels',
      displayPx: 38,
      titlePx: 26,
      bodyPx: 18,
      smallPx: 14,
      labelPx: 12,
      phoneDisplayPx: 30,
      phoneBodyPx: 17,
    },
    shape: { radius: 10, base: 4, margin: 20, sectionGap: 56, fieldGap: 16, buttonHeight: 48 },
    button: ['48px tall, 10px corners.', 'Solid pine fill, cream text.', 'One solid button per screen.'],
    grain: '3% paper grain, still.',
    textureRule:
      'Very slight paper grain at 3%. Keep it still and turn it off when someone asks for reduced motion.',
    never: ['neon colours', 'sharp corners', 'more than two typefaces'],
  },
  {
    id: 'night-instrument',
    name: 'Night instrument',
    closeTo: 'Raycast',
    line: 'Near-black field, warm white ink, amber signal, mono labels.',
    goodFor: 'Focused tools used at night: editors, monitors and consoles.',
    tone: 'quiet and exact',
    feel: 'Quiet, focused, instrument-like.',
    sources: [{ label: 'Raycast', url: 'https://www.raycast.com' }],
    palette: {
      ground: '#101014',
      surface: '#191920',
      ink: '#F2F0EA',
      soft: '#A7A5AE',
      accent: '#F2B65A',
      line: '#2B2B34',
    },
    type: {
      display: 'Inter 600 for headlines with tight tracking',
      text: 'Inter 400 for text',
      label: 'IBM Plex Mono 500 for small labels',
      displayPx: 38,
      titlePx: 26,
      bodyPx: 17,
      smallPx: 13,
      labelPx: 12,
      phoneDisplayPx: 30,
      phoneBodyPx: 16,
    },
    shape: { radius: 4, base: 4, margin: 24, sectionGap: 56, fieldGap: 16, buttonHeight: 44 },
    button: ['44px tall, 4px corners.', 'Solid amber fill, black text.', 'One solid button per screen.'],
    grain: '2% fine film grain, still.',
    textureRule:
      'Very slight fine grain at 2%. Keep it still and turn it off when someone asks for reduced motion.',
    never: ['glow effects', 'purple-blue gradients', 'pure black'],
  },
];

export function getReference(id: ReferenceId | null): ReferenceDef {
  return REFERENCES.find((ref) => ref.id === id) ?? REFERENCES[0];
}

/** The required and banned rules a build must keep for a chosen reference. */
export function referenceFences(ref: ReferenceDef): DesignFence[] {
  const fences: DesignFence[] = [
    { id: 'palette', kind: 'required', rule: `Use only these colours: ${Object.values(ref.palette).join(', ')}.` },
    {
      id: 'type',
      kind: 'required',
      rule: `Headlines ${ref.type.displayPx}px (${ref.type.phoneDisplayPx}px on a phone), body ${ref.type.bodyPx}px (${ref.type.phoneBodyPx}px on a phone).`,
    },
    {
      id: 'shape',
      kind: 'required',
      rule: `${ref.shape.radius}px corners, ${ref.shape.base}px spacing base, buttons ${ref.shape.buttonHeight}px tall.`,
    },
    { id: 'texture', kind: 'required', rule: ref.textureRule },
  ];
  [...ref.never, 'gradient glows', 'glass blur', 'emoji icons'].forEach((rule, index) => {
    fences.push({ id: `ban-${index}`, kind: 'banned', rule });
  });
  return fences;
}

/** Suggests one reference from the words in the idea. The person still decides. */
export function suggestReference(text: string): ReferenceId {
  const t = text.toLowerCase();
  if (/swiss|grid|linear|stripe|dashboard|admin|table|register|analytics|spreadsheet/.test(t)) return 'swiss-grid';
  if (/night|dark|raycast|instrument|console|editor|developer|terminal|code/.test(t)) return 'night-instrument';
  if (/barber|book|booking|shop|store|payment|money|expense|invoice|ledger|bank|budget|finance/.test(t)) {
    return 'warm-ledger';
  }
  return 'quiet-paper';
}
