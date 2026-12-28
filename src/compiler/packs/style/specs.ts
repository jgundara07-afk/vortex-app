// Deep style pack specs for the eleven style packs that join pixel-16bit to make twelve
// (Gate 1 slice 2 turn 2, delta 14.4 / 15.2 / 26.4 item 4). Every pack carries references,
// palette tokens with computed contrast, type roles, layout, material, motion, effects,
// sound, bans, compatibility conflicts, screenshot checks and one eval brief.
// No model lane runs here and no reference is a live lookup: reference records are fixtures.
import type { ContrastPair, DesignGraph, PaletteToken, ReferenceSpec, TypeRole } from '../../types.ts';
import { designStateFor } from '../../designState.ts';
import { ratioText } from './pixel16bit.ts';

export interface StyleSpec {
  id: string;
  name: string;
  aestheticId: string;
  aestheticName: string;
  summary: string;
  paletteName: string;
  tokens: Array<[name: string, hex: string, role: string]>;
  /** Contrast pairs written as "a on b"; ratios are computed from the token hexes. */
  pairs: Array<[a: string, b: string, use: string]>;
  type: TypeRole[];
  layout: string[];
  rendering: string[];
  material: string[];
  motion: string[];
  effects: string[];
  sound: string[];
  bans: string[];
  references: ReferenceSpec[];
  traits: string[];
  screenshotChecks: string[];
  compatConflicts: string[];
  evalBrief: { id: string; brief: string; expect: string };
  picks: { cardName: string; fontName: string; fontPairing: string; materialName: string };
  /** Look cues that select this pack. Negated cues ("not brutalist") never select it. */
  match: string[];
  /** Hard ceiling on distinct UI colours; omitted for packs with no fixed ceiling. */
  maxUiColors?: number;
  /** Substrings that must appear in the prompt for style obedience. */
  required: string[];
}

const BODY_ACCESSIBILITY = [
  'Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.',
  'State is never carried by colour alone: pair colour with text or an icon.',
];

const DEFAULT_SOUND = [
  'No audio by default. If sound is added later it starts only after a user action, with mute first-class.',
];

function ref(name: string, role: string, assumption: string, doNotClone: string): ReferenceSpec {
  return { name, role, traitsKnown: true, assumption, doNotClone };
}

export const STYLE_SPECS: StyleSpec[] = [
  {
    id: 'red-black-beige',
    name: 'Red-black-beige reliquary',
    aestheticId: 'red-black-beige-reliquary',
    aestheticName: 'Red-black-beige reliquary',
    summary: 'A museum reliquary on beige paper: one deep red seal, black ink, generous margins and serif display type. Sparse, reverent, object-first; colour is reserved for the one thing worth keeping.',
    paletteName: 'Reliquary red, black and beige',
    tokens: [
      ['beige-ground', '#EFE3CE', 'page ground and paper field'],
      ['beige-surface', '#F7EFDF', 'cards, sleeves and raised paper'],
      ['ink', '#171311', 'primary text and rules'],
      ['soft', '#4A3B31', 'secondary text and captions'],
      ['red', '#A11B1B', 'seal, accent and primary action'],
      ['red-deep', '#6E1111', 'pressed and visited red states'],
      ['line', '#C8B69A', 'hairline dividers and borders'],
      ['cream', '#FFF7E8', 'text on red seals'],
    ],
    pairs: [
      ['ink', 'beige-ground', 'Body text on the beige page; target 7:1 or better.'],
      ['ink', 'beige-surface', 'Body text on raised paper; target 7:1 or better.'],
      ['soft', 'beige-surface', 'Captions and secondary text; target 4.5:1 or better.'],
      ['red', 'beige-surface', 'Accent labels and links; large text or icon weight below 4.5:1.'],
      ['cream', 'red', 'Primary button and seal label.'],
      ['ink', 'beige-ground', 'Rules and display type.'],
    ],
    type: [
      { role: 'Display', font: 'Fraunces', licence: 'SIL Open Font License', usage: 'Titles and object names; weights 600 to 900, minimum 32px desktop, 28px phone; never body text.', fallback: "Georgia, 'Times New Roman', serif" },
      { role: 'Body', font: 'Inter', licence: 'SIL Open Font License', usage: 'Body copy at 16px or larger, line height 1.55, maximum measure 62 characters.', fallback: 'system-ui, sans-serif' },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Catalogue numbers, dates and small caps-like labels at 12px or larger; never below 12px.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Single centred relic column: max-width 1040px, 48px page margin desktop, 20px phone; one object per view with its label directly beneath.',
      'Catalogue header: small mono index at left, title in serif display, one red seal action at right. Nothing competes with the object.',
      'Hairline rules separate object, provenance and action; generous whitespace is the main material. No card grid.',
      'Touch targets at least 44px; on phone the seal action becomes a full-width bottom bar above safe area.',
    ],
    rendering: [
      'Flat paper with a faint 2 percent fibre noise texture; no gradients, no glass, no drop shadows. Rules are 1px solid line.',
      'Images and media sit in a plain paper mat with a hairline border; no rounded corners beyond 2px.',
    ],
    material: [
      'Uncoated beige paper, red sealing wax and black ink. Texture is almost invisible and never sits under small text.',
      'Seals and stamps have hard edges; pressed states darken to red-deep, never glow.',
    ],
    motion: [
      'Quiet fades and 6px upward settle, 160 to 220ms, cubic-bezier(.2,.8,.2,1). No bounce, no parallax.',
      'Red seal press scales 0.98 on press and back; reduced motion removes transforms and keeps the final state.',
    ],
    effects: [
      'One red accent per screen and at most one seal mark; no decorative effect stack.',
      'Hairline rules and one archival stamp are the only ornaments.',
    ],
    sound: DEFAULT_SOUND,
    bans: [
      'No purple, no violet, no neon, no gradient meshes and no glassmorphism.',
      'No rounded pill buttons, no generic SaaS card grid, no stock illustration people.',
      'Red is never body text on beige and never a large background wash; it stays a seal or accent.',
    ],
    references: [
      ref('Museum reliquary labels and catalogue cards (print)', 'style reference record, category print', 'Pack reference: adapt the object-label hierarchy, serif captions and hairline rules; do not copy a museum or collection.', 'Do not copy any museum label, logo, object photograph or catalogue page.'),
      ref('Antique wax seals and stamped archival paper (material)', 'style reference record, category material', 'Pack reference: adapt the seal mark and fibre paper feel; do not copy a crest or emblem.', 'Do not copy any historic seal, coat of arms or stamp design.'),
      ref('Editorial exhibition catalogue spreads with wide margins (layout)', 'style reference record, category print', 'Pack reference: adapt the generous margin and single-object page; do not copy any specific catalogue.', 'Do not copy any catalogue layout, photograph or text.'),
    ],
    traits: ['beige paper ground', 'single deep red seal', 'serif display', 'mono catalogue labels', 'wide margins', 'hairline rules'],
    screenshotChecks: [
      'At 1440 and 375 the page is beige paper with black serif display, one red seal at most and visible hairline rules.',
      'No purple, no glass blur, no gradient, no pill buttons, no card grid.',
      'Body text is ink or soft on beige and measures 4.5:1 or better; 375 layout keeps body at 16px or larger.',
    ],
    compatConflicts: [
      'Explicit colour ban on red, beige, black or cream: explicit ban wins, the pack token swaps to a neutral safe token and the wording is scrubbed.',
      'Requests for neon, cyberpunk, high-energy play or dense dashboards: style pack yields to an explicit conflicting look request; use pixel-16bit or bright-playful when the user names that look.',
      'Booking or commerce domains that ask for a bright transactional palette: domain keeps its functional screens; colour stays reliquary unless the user asks otherwise.',
    ],
    evalBrief: {
      id: 'red-black-beige-music-reliquary',
      brief: 'Build a private music library with the look of a red, black and beige museum reliquary: albums treated as objects, one red seal action, serif display, quiet catalogue labels.',
      expect: 'Beige paper ground, ink on beige body pairs, one red accent, Fraunces display, IBM Plex Mono labels, no purple or glass, library identity and playback intact.',
    },
    picks: { cardName: 'Reliquary paper and seal (style pack)', fontName: 'Fraunces with Inter body', fontPairing: 'Fraunces + Inter + IBM Plex Mono', materialName: 'Uncoated beige paper and red wax seals' },
    match: ['red[,\\s-]*black[,\\s-]*(?:and\\s+)?beige', 'reliquary', 'red black beige', 'museum (?:label|catalogue|look)'],
    required: ['red-black-beige', 'Fraunces', '#A11B1B', '#EFE3CE'],
  },
  {
    id: 'analog-hardware',
    name: 'Analog hardware panel',
    aestheticId: 'analog-hardware-synth',
    aestheticName: 'Analog hardware panel',
    summary: 'A warm charcoal synth panel with amber backlit displays, brushed metal edges and a single LED status. Controls feel physical and labelled; everything sits where a hand expects it.',
    paletteName: 'Synth panel charcoal and amber',
    tokens: [
      ['ground', '#1E1C18', 'panel ground'],
      ['surface', '#2B2823', 'raised module plates'],
      ['raised', '#36322B', 'knobs, keys and selected plates'],
      ['ink', '#F2E9D8', 'primary legends and values'],
      ['soft', '#C0B59F', 'secondary labels'],
      ['amber', '#F0A63A', 'backlit display and primary accent'],
      ['led', '#8FD6A8', 'status LED and success only'],
      ['line', '#4C463C', 'panel seams and control borders'],
    ],
    pairs: [
      ['ink', 'ground', 'Legend text on the panel; target 7:1 or better.'],
      ['ink', 'surface', 'Labels on raised plates; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary labels; target 4.5:1 or better.'],
      ['amber', 'ground', 'Display digits and focus rings; target 4.5:1 or better.'],
      ['ground', 'amber', 'Pressed amber keys with dark legends.'],
      ['ink', 'raised', 'Values inside knobs and fields.'],
    ],
    type: [
      { role: 'Display', font: 'Archivo', licence: 'SIL Open Font License', usage: 'Module titles and big numeric readouts; weights 600 to 800, minimum 24px.', fallback: 'system-ui, sans-serif' },
      { role: 'Label', font: 'JetBrains Mono', licence: 'SIL Open Font License', usage: 'Every control legend, unit and status label, uppercase with 0.04em tracking, 12px or larger.', fallback: 'ui-monospace, monospace' },
      { role: 'Body', font: 'Inter', licence: 'SIL Open Font License', usage: 'Help text, descriptions and sentences at 16px or larger.', fallback: 'system-ui, sans-serif' },
    ],
    layout: [
      'Dense control surface: max-width 1200px, 12-column module grid with 12px gaps; each module has one job and one header strip.',
      'Primary values sit in amber-on-charcoal display wells; controls group in rows of related function.',
      'Knobs and sliders are only visual when they map to a real value; every control also accepts keyboard arrows and has a visible numeric field.',
      'Phone stacks modules in one column with 16px gutter and keeps 48px control targets.',
    ],
    rendering: [
      'Flat charcoal plates with 1px seams and a subtle brushed-metal line texture on headers only; no gloss, no glass.',
      'Displays use monospaced digits with fixed width so values do not jitter; no glow except a 1px amber edge on active wells.',
    ],
    material: [
      'Warm charcoal plastic, brushed aluminium edge strips, backlit amber LCD wells and one green status LED.',
      'Buttons have a raised bevel and a pressed inset of 1px; depth is hard, never a soft drop shadow.',
    ],
    motion: [
      'Instant tactile feedback: 80 to 120ms press states; value changes snap with one 120ms fade. No bounce loops.',
      'Reduced motion removes the fade and keeps the numeric change immediate.',
    ],
    effects: [
      'One amber backlight per active module and one status LED. No glow bloom, no scanlines, no noise on top of text.',
      'Meter bars are solid blocks separated by 2px gaps.',
    ],
    sound: [
      'Optional short synthesized click and relay tick under 60ms, off by default, starts after user action, mute always reachable.',
      'Never autoplay audio and never use sound as the only feedback for a change.',
    ],
    bans: [
      'No neon purple, no glassmorphism, no gradient chrome, no generic SaaS cards.',
      'No fake knobs that do not change a real value; no decorative meters that lie.',
      'No all-caps paragraphs; caps only for control legends and short labels.',
    ],
    references: [
      ref('1970s-80s analog synthesizer front panels (hardware)', 'style reference record, category hardware', 'Pack reference: adapt the module grid, amber display and mono legends; do not copy any brand panel.', 'Do not copy any synthesizer logo, panel layout exactly, knob design or product name.'),
      ref('Laboratory bench instruments with backlit readouts (hardware)', 'style reference record, category hardware', 'Pack reference: adapt the numeric well and status LED; do not copy any instrument.', 'Do not copy any instrument brand, dial artwork or housing.'),
      ref('Technical patch-sheet forms with mono labels (print)', 'style reference record, category print', 'Pack reference: adapt the dense mono annotation style; do not copy any form.', 'Do not copy any form layout, logo or text.'),
    ],
    traits: ['charcoal panel', 'amber display wells', 'brushed metal header strip', 'mono control legends', 'hard bevels', 'single status LED'],
    screenshotChecks: [
      'At 1440 and 375 the surface is warm charcoal with amber display wells, mono control legends and hard bevels.',
      'No purple, no glass, no gradient chrome, no fake controls.',
      'Every control label meets 4.5:1 on its plate and stays legible at 375 with 48px targets.',
    ],
    compatConflicts: [
      'Explicit ban on amber, charcoal or dark backgrounds: explicit ban wins; token swaps to safe neutral and wording is scrubbed.',
      'Light-only editorial or paper look requests: explicit look wins; choose editorial-paper or red-black-beige instead.',
      'Learning game with pixel-16bit intent: pixel-16bit wins for game art; analog-hardware applies only to a tool or control surface.',
    ],
    evalBrief: {
      id: 'analog-hardware-synth-tool',
      brief: 'Build a small browser synth patch tool where every knob maps to a real audio parameter, in the look of an analog hardware panel.',
      expect: 'Charcoal panel, amber display values, mono control legends, keyboard-adjustable knobs, no fake controls, no purple glass.',
    },
    picks: { cardName: 'Analog synth panel (style pack)', fontName: 'Archivo with JetBrains Mono legends', fontPairing: 'Archivo + JetBrains Mono + Inter', materialName: 'Charcoal plates, brushed metal and amber display wells' },
    match: ['analog(?:ue)?\\s*(?:synth|hardware|panel)', 'synthesizer panel', 'synth panel', 'hardware panel', 'knobs and dials'],
    required: ['analog-hardware', 'JetBrains Mono', '#F0A63A', '#1E1C18'],
  },
  {
    id: 'editorial-paper',
    name: 'Editorial paper',
    aestheticId: 'editorial-paper',
    aestheticName: 'Editorial paper',
    summary: 'A daylight editorial page with warm paper, serif text, mono metadata and a single ink-blue accent. Reading comes first: one column, strong hierarchy, no decoration competing with the words.',
    paletteName: 'Editorial paper and ink blue',
    tokens: [
      ['ground', '#F3EFE5', 'page ground'],
      ['surface', '#FFFDF7', 'article sheets and cards'],
      ['ink', '#171614', 'headlines and body text'],
      ['soft', '#55514A', 'captions and secondary text'],
      ['accent', '#1D4E5F', 'links, rules and primary accent'],
      ['stamp', '#8C2F24', 'stamps and rare emphasis only'],
      ['line', '#D9D1C2', 'hairline rules and borders'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on warm paper; target 7:1 or better.'],
      ['ink', 'surface', 'Body text on article sheets; target 7:1 or better.'],
      ['soft', 'surface', 'Captions and metadata; target 4.5:1 or better.'],
      ['accent', 'surface', 'Links and small headings; target 4.5:1 or better.'],
      ['stamp', 'surface', 'Rare emphasis and stamps; large or bold only below 4.5:1.'],
    ],
    type: [
      { role: 'Display', font: 'Fraunces', licence: 'SIL Open Font License', usage: 'Headlines and feature titles; weights 600 to 800, minimum 30px.', fallback: "Georgia, 'Times New Roman', serif" },
      { role: 'Body', font: 'Source Serif 4', licence: 'SIL Open Font License', usage: 'Long-form reading at 17px to 19px, line height 1.6, measure 60 to 72 characters.', fallback: "Georgia, serif" },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Kickers, dates, bylines and tags at 12px or larger; uppercase with 0.06em tracking.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Centred reading column: max-width 720px for body, 1120px for the page frame; 32px margins desktop, 20px phone.',
      'Article list is a ruled index: title, one-line standfirst, mono date; no card thumbnails unless the user supplies images.',
      'One primary action per page, styled as a text link with a 2px underline; secondary actions stay plain text.',
      'Sidebars fold below the body on screens under 960px and are removed from reading order.',
    ],
    rendering: [
      'Flat paper with 1px line rules and no shadows; images are full-column-width with a mono caption below.',
      'Text is never over texture; paper grain stays under 2 percent and only on the ground.',
    ],
    material: [
      'Matte warm paper, ink type and a rubber stamp accent. Rules are thin and exact.',
      'No boxed cards unless the content is genuinely a separate item; cards get no shadow and 2px radius.',
    ],
    motion: [
      'Page loads with no entrance animation; links underline on hover in 120ms; drawers slide 200ms.',
      'Reduced motion removes the drawer slide and keeps an instant show or hide.',
    ],
    effects: [
      'One ink-blue rule per section and one stamp mark per page at most. No gradients, no glow.',
      'Images get no filters, shadows or rounded corners; the mono caption is the only ornament and never sits on top of text.',
    ],
    sound: DEFAULT_SOUND,
    bans: [
      'No purple, no neon, no gradients, no glassmorphism and no stock hero illustration.',
      'No centred body paragraphs, no all-caps body copy, no display serif below 24px.',
      'No numbered badge soup, no generic SaaS feature-card grid.',
    ],
    references: [
      ref('Independent literary magazine spreads (print)', 'style reference record, category print', 'Pack reference: adapt the ruled index, reading column and mono metadata; do not copy any magazine.', 'Do not copy any magazine layout, logo, headline or photograph.'),
      ref('Modern newspaper long-form features (print)', 'style reference record, category print', 'Pack reference: adapt the hierarchy of kicker, headline, standfirst and body; do not copy any newspaper.', 'Do not copy any newspaper page, typeface artwork or image.'),
      ref('University press book jackets with a single stamp (print)', 'style reference record, category print', 'Pack reference: adapt the quiet paper palette and one stamp accent; do not copy any cover.', 'Do not copy any book cover, seal or illustration.'),
    ],
    traits: ['warm paper ground', 'serif reading column', 'mono metadata', 'hairline index rows', 'one ink-blue accent', 'rubber stamp'],
    screenshotChecks: [
      'At 1440 and 375 the page reads as paper with a serif column, mono kickers and hairline rules.',
      'No purple, no glass, no gradients, no card grid; body text sits at 4.5:1 or better.',
      'Article index rows stay aligned at 375 and long titles wrap without overlap.',
    ],
    compatConflicts: [
      'Explicit ban on cream, beige, blue or paper look: explicit ban wins; tokens swap and wording is scrubbed.',
      'Dark-mode-only explicit requests: explicit look wins; choose dark-calm or cinematic.',
      'Game domains needing arcade motion: editorial-paper yields to pixel-16bit when the user names pixel or game art.',
    ],
    evalBrief: {
      id: 'editorial-paper-reading-app',
      brief: 'Build a reading list and notes app that looks like a daylight editorial paper magazine with serif body text and mono metadata.',
      expect: 'Warm paper, ink body text, Fraunces headline, Source Serif 4 body, hairline index rows, one ink-blue accent, generic-web-app honesty label intact.',
    },
    picks: { cardName: 'Editorial paper (style pack)', fontName: 'Fraunces with Source Serif 4 body', fontPairing: 'Fraunces + Source Serif 4 + IBM Plex Mono', materialName: 'Matte warm paper with hairline rules' },
    match: ['editorial\\s*paper', 'newspaper|magazine (?:look|layout|style)', 'print editorial', 'reading (?:app|list) (?:look|style)'],
    required: ['editorial-paper', 'Fraunces', 'Source Serif 4', '#1D4E5F'],
  },
  {
    id: 'dark-calm',
    name: 'Dark calm',
    aestheticId: 'dark-calm',
    aestheticName: 'Dark calm (Galaxy Night tokens)',
    summary: 'A quiet deep-night surface with one bright tyrian accent, calm spacing and a single clear next action. This is the Galaxy Night token set as a shipped style pack: near-black ground, warm off-white ink, violet accent.',
    paletteName: 'Galaxy Night',
    tokens: [
      ['ground', '#0B0B10', 'deep night ground'],
      ['surface', '#14121F', 'panels and cards'],
      ['raised', '#1C1930', 'raised controls and hover'],
      ['ink', '#F2F0EA', 'primary text'],
      ['soft', '#B7B3C2', 'secondary text'],
      ['accent', '#A855F7', 'primary accent and focus'],
      ['line', '#2A2738', 'borders and dividers'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on the night ground; target 7:1 or better.'],
      ['ink', 'surface', 'Body text in panels; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary text; target 4.5:1 or better.'],
      ['accent', 'ground', 'Focus ring and accent labels; target 4.5:1 or better.'],
      ['ink', 'raised', 'Hovered and raised controls.'],
    ],
    type: [
      { role: 'Display', font: 'Space Grotesk', licence: 'SIL Open Font License', usage: 'Titles and section heads; weights 500 to 700, minimum 26px.', fallback: 'system-ui, sans-serif' },
      { role: 'Body', font: 'system-ui', licence: 'System font', usage: 'Body text at 16px or larger, line height 1.5; never below 16px on phone.', fallback: 'sans-serif' },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Meta, timestamps and numbers at 12px or larger.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Calm single surface: max-width 1120px, 24px gutter, 32px page padding on phone; one primary action per screen.',
      'Panels use radius 8px, a 1px line border and no glow; content breathes with 24px to 32px between groups.',
      'Side navigation stays quiet: muted labels, a single accent bar on the active item.',
      'Touch targets at least 44px; controls stack in one column at 375px.',
    ],
    rendering: [
      'Crisp text and borders, no blur or glow on text; no background starfield or stock space photography by default.',
      'Optional single accent edge on the focused panel; everything else stays matte.',
    ],
    material: [
      'Matte charcoal surfaces with one accent edge and 1px line borders; no glassmorphism, no tactile star depth.',
      'Pressed and selected states change surface value, not size or glow.',
    ],
    motion: [
      '200 to 300ms state changes with cubic-bezier(.2,.8,.2,1); no looping background motion.',
      'Reduced motion removes movement and keeps every state change.',
    ],
    effects: [
      'One accent per screen, one focus ring, no decorative effect stack.',
    ],
    sound: DEFAULT_SOUND,
    bans: [
      'No glassmorphism, no starfield background, no tactile star depth, no purple gradient mesh.',
      'No purple-on-purple body text, no neon glow on body copy, no generic dashboard card grid.',
      'No pill-only controls and no decorative labels smaller than 12px.',
    ],
    references: [
      ref('Late-night studio apps with single-accent dark surfaces (software)', 'style reference record, category software', 'Pack reference: adapt the near-black ground, warm ink and single accent; do not copy any app UI.', 'Do not copy any app screen, logo or icon set.'),
      ref('Observatory night skies reduced to one violet signal (nature)', 'style reference record, category nature', 'Pack reference: adapt the dark palette and single bright signal; do not copy any photograph.', 'Do not copy any photograph, star map or artwork.'),
      ref('Quiet audio player screens with a persistent mini-player (software)', 'style reference record, category software', 'Pack reference: adapt the calm hierarchy and persistent player bar; do not copy any player.', 'Do not copy any player interface, brand or artwork.'),
    ],
    traits: ['Galaxy Night tokens', 'near-black ground', 'warm off-white ink', 'single violet accent', 'calm spacing', 'matte panels'],
    screenshotChecks: [
      'At 1440 and 375 the ground is #0B0B10, panels are #14121F and ink is #F2F0EA with a single #A855F7 accent.',
      'No glass blur, no starfield, no star depth, no gradient mesh, no stock space photo.',
      'Body text meets 4.5:1 or better on both ground and surface; Space Grotesk headings and mono labels are visible.',
    ],
    compatConflicts: [
      'Explicit ban on purple, dark backgrounds or night look: explicit ban wins; accent swaps to a safe token and wording is scrubbed.',
      'Explicit bright/paper look requests: explicit look wins; choose bright-playful or editorial-paper.',
      'Pixel-16bit intent: pixel-16bit wins; dark-calm never adds pixel art or chiptune.',
    ],
    evalBrief: {
      id: 'dark-calm-booking-tool',
      brief: 'Build a calm booking tool for a small studio in a dark calm night look with one violet accent and quiet panels.',
      expect: 'Galaxy Night tokens, Space Grotesk headings, IBM Plex Mono labels, one violet accent, matte panels, booking engine and payment boundary intact.',
    },
    picks: { cardName: 'Dark calm night panels (style pack)', fontName: 'Space Grotesk with system-ui body', fontPairing: 'Space Grotesk + system-ui + IBM Plex Mono', materialName: 'Matte panels with one accent edge' },
    match: ['dark[\\s-]*calm', 'galaxy night', 'quiet deep space', 'late night studio'],
    required: ['dark-calm', 'Space Grotesk', '#0B0B10', '#A855F7'],
  },
  {
    id: 'bright-playful',
    name: 'Bright playful',
    aestheticId: 'bright-playful',
    aestheticName: 'Bright playful',
    summary: 'A sunny, friendly surface with rounded shapes, one saturated coral action and soft supporting colours. Encouraging and clear, built so a first-time visitor sees the next action in two seconds.',
    paletteName: 'Sunny pop coral and teal',
    tokens: [
      ['ground', '#FFF6E5', 'warm cream page ground'],
      ['surface', '#FFFFFF', 'cards and panels'],
      ['ink', '#2B1B3D', 'primary text'],
      ['soft', '#5C4A70', 'secondary text'],
      ['coral', '#D6336C', 'primary action and accent'],
      ['sun', '#FFC857', 'reward highlights and badges'],
      ['teal', '#0E9F8E', 'secondary accent and success'],
      ['line', '#F0D9B5', 'borders and dividers'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on the warm ground; target 7:1 or better.'],
      ['ink', 'surface', 'Body text on white panels; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary text; target 4.5:1 or better.'],
      ['coral', 'surface', 'Primary action and links; target 4.5:1 or better.'],
      ['ink', 'sun', 'Text on reward badges.'],
      ['ink', 'teal', 'Dark text on teal chips only if needed; prefer white labels below.'],
    ],
    type: [
      { role: 'Display', font: 'Nunito', licence: 'SIL Open Font License', usage: 'Titles and big friendly numbers; weights 800 and 900, minimum 28px.', fallback: "'Segoe UI', system-ui, sans-serif" },
      { role: 'Body', font: 'Nunito', licence: 'SIL Open Font License', usage: 'Body text weight 500 to 700 at 16px or larger, line height 1.5.', fallback: "'Segoe UI', system-ui, sans-serif" },
      { role: 'Label', font: 'Archivo', licence: 'SIL Open Font License', usage: 'Buttons, tabs and chips; weight 700, 14px or larger, sentence case.', fallback: 'system-ui, sans-serif' },
    ],
    layout: [
      'Friendly single column: max-width 1080px, 24px gutter; cards use radius 20px and a 2px line border, never a heavy shadow.',
      'One big rounded primary button per screen; secondary actions are text or outline pills.',
      'Rewards and progress use sun badges and a simple progress bar; no confetti wall.',
      'Phone layout keeps 48px targets, 16px body text and stacks cards with 16px gaps.',
    ],
    rendering: [
      'Flat bright fills with a 2px ink border on cards and a small offset 3px shadow; no gradients, no glass.',
      'Illustration is simple geometric shapes with rounded ends; no stock people, no 3D blobs.',
    ],
    material: [
      'Soft-touch rounded cards, sticker-like badges and matte colour blocks. Shadows are hard and short.',
      'Hover lifts a card by 2px only; press pushes it back.',
    ],
    motion: [
      'Springy but short: 160 to 260ms cubic-bezier(.2,.8,.2,1); badge pop scales 1 to 1.06 and back.',
      'Reduced motion removes pops and lifts while keeping colour and text state changes.',
    ],
    effects: [
      'One sun highlight and one coral action per screen; no glow, no particles beyond a single badge pop.',
    ],
    sound: [
      'Optional soft synthesized chime under 200ms on success only, off by default, starts after user action, mute reachable.',
      'Never play sound on errors or autoplay.',
    ],
    bans: [
      'No purple SaaS gradients, no glassmorphism, no dark heavy chrome and no anxiety-red error states.',
      'No stock illustration people, no 3D blobs and no more than two accent colours per screen.',
      'No all-caps paragraphs and no tiny low-contrast labels on yellow.',
    ],
    references: [
      ref('Children\u2019s activity-book spreads with rounded shapes (print)', 'style reference record, category print', 'Pack reference: adapt the friendly geometry and bright primary colour; do not copy any book or character.', 'Do not copy any book illustration, character, mascot or logo.'),
      ref('Toy packaging panels with sun and sky accents (print)', 'style reference record, category print', 'Pack reference: adapt the cheerful colour blocking and badge shapes; do not copy any package or brand.', 'Do not copy any packaging, logo, mascot or product art.'),
      ref('Beginner learning apps with one clear action per screen (software)', 'style reference record, category software', 'Pack reference: adapt the large friendly primary button and progress badges; do not copy any app.', 'Do not copy any app screen, icon or character.'),
    ],
    traits: ['warm cream ground', 'coral primary action', 'sun badges', 'rounded 20px cards', 'Nunito type', 'hard small shadows'],
    screenshotChecks: [
      'At 1440 and 375 the screen is warm cream with white cards, one coral action and a sun badge where relevant.',
      'No purple gradient, no glass blur, no dark chrome, no stock illustration people.',
      'All text meets 4.5:1 or better and body stays 16px or larger at 375.',
    ],
    compatConflicts: [
      'Explicit ban on pink, coral, yellow or bright colours: explicit ban wins; tokens swap and wording is scrubbed.',
      'Explicit dark, cinematic or brutalist look: explicit look wins; use the named pack.',
      'Serious safety-critical domains (payments, medical): playful accents yield to clear neutral status colours; keep the layout but reduce motion and colour count.',
    ],
    evalBrief: {
      id: 'bright-playful-booking-tool',
      brief: 'Build a friendly barber booking page for a neighbourhood shop in a bright playful look with rounded cards and one coral action.',
      expect: 'Warm cream ground, white rounded cards, coral primary button, Nunito type, kind wording, booking engine, reminders and payment boundary intact.',
    },
    picks: { cardName: 'Sunny pop cards (style pack)', fontName: 'Nunito with Archivo labels', fontPairing: 'Nunito + Archivo', materialName: 'Soft rounded cards and sticker badges' },
    match: ['bright[\\s-]*playful', 'cheerful|candy|sunny', 'playful|friendly and bright', 'fun and bright'],
    required: ['bright-playful', 'Nunito', '#D6336C', '#FFF6E5'],
  },
  {
    id: 'brutalist',
    name: 'Brutalist poster',
    aestheticId: 'brutalist-poster',
    aestheticName: 'Brutalist poster',
    summary: 'Raw structure exposed: heavy black rules, oversized sans display, concrete-grey ground and one screaming signal orange. Layout is a poster first and an interface second, yet every control remains plain and usable.',
    paletteName: 'Concrete, black and signal orange',
    tokens: [
      ['ground', '#EDE9DF', 'concrete paper ground'],
      ['surface', '#FAF7EF', 'raw panels'],
      ['ink', '#0E0E0E', 'rules, display and body text'],
      ['soft', '#333333', 'secondary text'],
      ['signal', '#FF3B00', 'primary accent and warning-strong action'],
      ['blue', '#1F3CFF', 'links only'],
      ['line', '#3A3A3A', 'secondary structural rules and seams'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on concrete ground; target 7:1 or better.'],
      ['ink', 'surface', 'Body text on panels; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary text; target 4.5:1 or better.'],
      ['signal', 'surface', 'Large display numbers and rules only; below 4.5:1 for body.'],
      ['blue', 'surface', 'Links; target 4.5:1 or better.'],
    ],
    type: [
      { role: 'Display', font: 'Archivo Black', licence: 'SIL Open Font License', usage: 'Poster headlines, section numbers and oversized labels; minimum 36px desktop, 28px phone; never body text.', fallback: 'Impact, system-ui, sans-serif' },
      { role: 'Body', font: 'Archivo', licence: 'SIL Open Font License', usage: 'Body copy at 16px or larger, line height 1.45, strong left alignment.', fallback: 'system-ui, sans-serif' },
      { role: 'Label', font: 'JetBrains Mono', licence: 'SIL Open Font License', usage: 'Index numbers, timestamps and metadata at 12px or larger; uppercase.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Visible grid: 12 columns, 0 to 8px gutter, max-width 1280px, heavy 2px to 4px black rules separating regions.',
      'Headlines may run large and wrap hard at the grid edge; nothing floats over content and nothing is centred.',
      'Buttons are square with 2px black borders and 0px radius; primary action is signal on ink or ink on signal, one per screen.',
      'Phone layout keeps the heavy rules, stacks regions and keeps 48px targets; no horizontal scroll.',
    ],
    rendering: [
      'Flat fills, hard rules and 1:1 flat surfaces; no shadows, no gradients, no rounded corners and no blur.',
      'Images are grayscale or duotone ink and signal with a hard border.',
    ],
    material: [
      'Raw newsprint and concrete paper, black ink and sticker-flat orange. Texture is a faint 3 percent grain only.',
      'Overlaps are deliberate and aligned to the grid; no accidental clipping of interactive controls.',
    ],
    motion: [
      'Almost none: 100ms instant show or hide and a 2px hard offset on press. No easing curves, no spring.',
      'Reduced motion changes nothing because no motion is required to understand state.',
    ],
    effects: [
      'One signal orange block per screen at most; one oversized index number; no glow, no particles.',
    ],
    sound: DEFAULT_SOUND,
    bans: [
      'No rounded cards, no soft drop shadows, no glassmorphism and no gradients.',
      'No purple, no pastel washes, no stock photography of people, no centred marketing prose.',
      'Signal orange is never body text and never used for success or calm states.',
    ],
    references: [
      ref('Brutalist architecture posters with exposed grids (print)', 'style reference record, category print', 'Pack reference: adapt the exposed grid, heavy rules and oversized sans; do not copy any poster.', 'Do not copy any poster layout, artist work, photograph or logo.'),
      ref('Photocopied punk flyers with hard type blocks (print)', 'style reference record, category print', 'Pack reference: adapt the raw black rules and square blocks; do not copy any flyer.', 'Do not copy any flyer artwork, band logo or image.'),
      ref('Concrete brutalist stairwells and structural seams (architecture)', 'style reference record, category architecture', 'Pack reference: adapt the grey concrete palette and heavy joints; do not copy any building photograph.', 'Do not copy any building photograph or architect work.'),
    ],
    traits: ['exposed grid', 'heavy black rules', 'oversized Archivo Black', 'concrete ground', 'one signal orange block', 'zero radius'],
    screenshotChecks: [
      'At 1440 and 375 the grid and heavy black rules are visible, headings are oversized and buttons are square.',
      'No rounded cards, no soft shadows, no glass, no gradients, no purple.',
      'Body text meets 4.5:1 or better; signal orange is only large or non-text.',
    ],
    compatConflicts: [
      'Explicit ban on orange, black or grey: explicit ban wins; tokens swap and wording is scrubbed.',
      'Requests for calm, luxury or soft friendliness: explicit look wins; choose minimal-utility, cinematic or editorial-paper.',
      'Pixel-16bit game intent: pixel-16bit wins for game art; brutalist applies to posters, tools and content sites only.',
    ],
    evalBrief: {
      id: 'brutalist-poster-tool',
      brief: 'Build a landing page for a local record fair in a brutalist poster look with exposed grid rules, oversized headlines and one signal orange block.',
      expect: 'Exposed grid, heavy rules, Archivo Black headlines, square buttons, no rounded corners or shadows, generic-web-app label intact.',
    },
    picks: { cardName: 'Raw concrete poster (style pack)', fontName: 'Archivo Black with Archivo body', fontPairing: 'Archivo Black + Archivo + JetBrains Mono', materialName: 'Raw newsprint and flat ink blocks' },
    match: ['brutalis[tm]', 'raw concrete', 'anti[\\s-]*design', 'poster\\s*(?:look|style)', 'punk flyer'],
    required: ['brutalist', 'Archivo Black', 'JetBrains Mono', '#FF3B00'],
  },
  {
    id: 'minimal-utility',
    name: 'Minimal utility',
    aestheticId: 'minimal-utility',
    aestheticName: 'Minimal utility',
    summary: 'Soft Scandinavian calm: an off-white canvas, quiet grey-green ink, one forest accent and precise spacing. Every element earns its place, and nothing decorative competes with the task.',
    paletteName: 'Calm utility paper and forest',
    tokens: [
      ['ground', '#F5F6F3', 'soft off-white ground'],
      ['surface', '#FFFFFF', 'cards and sheets'],
      ['ink', '#1C2320', 'primary text'],
      ['soft', '#55605B', 'secondary text'],
      ['accent', '#2F6F5E', 'primary accent and focus'],
      ['sand', '#EDE7DB', 'subtle warm highlight'],
      ['line', '#DCE1DD', 'borders and dividers'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on the off-white ground; target 7:1 or better.'],
      ['ink', 'surface', 'Body text on white sheets; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary text; target 4.5:1 or better.'],
      ['accent', 'surface', 'Primary action and focus; target 4.5:1 or better.'],
      ['ink', 'sand', 'Text on warm highlight rows.'],
    ],
    type: [
      { role: 'Display', font: 'Instrument Sans', licence: 'SIL Open Font License', usage: 'Page titles and section heads; weight 600, minimum 26px, tight tracking -0.01em.', fallback: 'system-ui, sans-serif' },
      { role: 'Body', font: 'Inter', licence: 'SIL Open Font License', usage: 'Body text at 16px or larger, line height 1.5, measure 65 characters.', fallback: 'system-ui, sans-serif' },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Small metadata and shortcuts at 12px or larger; never decorative uppercase runs.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Quiet single column or two-column utility layout: max-width 1120px, 24px gutter, 40px section spacing.',
      'Cards use radius 10px, 1px line border and no shadow; one primary action per screen, secondary actions are plain text.',
      'Lists are airy rows with 12px vertical padding and a right-aligned action or status.',
      'Phone stacks cleanly with 20px margins, 16px body text and 48px targets.',
    ],
    rendering: [
      'Flat surfaces, hairline borders and crisp text; no gradients, no glass, no shadows beyond one 1px inset on inputs.',
      'Icons are one 24px line family with 1.5px stroke.',
    ],
    material: [
      'Matte paper and soft-touch white panels; one warm sand highlight and one forest accent.',
      'Selected states use a sand fill plus an accent left bar, not glow.',
    ],
    motion: [
      '150 to 220ms fades and 4px slides; no decorative loops.',
      'Reduced motion removes the slide and keeps an instant state change.',
    ],
    effects: [
      'One forest accent and one sand highlight per screen; no glow, no texture on panels.',
    ],
    sound: DEFAULT_SOUND,
    bans: [
      'No gradient buttons, no glassmorphism, no card shadow stacks and no purple.',
      'No decorative illustrations, no stock photos of people and no emoji as interface icons.',
      'No more than two font families visible on one screen.',
    ],
    references: [
      ref('Scandinavian public-service forms and wayfinding (print)', 'style reference record, category print', 'Pack reference: adapt the quiet hierarchy and clear spacing; do not copy any form or sign.', 'Do not copy any agency form, sign system or logo.'),
      ref('Japanese stationery planner layouts (print)', 'style reference record, category print', 'Pack reference: adapt the airy rows and small mono notes; do not copy any planner.', 'Do not copy any planner page, illustration or brand.'),
      ref('Calm utility apps with borderless white sheets (software)', 'style reference record, category software', 'Pack reference: adapt the off-white canvas and single green action; do not copy any app.', 'Do not copy any app screen or icon set.'),
    ],
    traits: ['off-white canvas', 'white sheets with hairline borders', 'forest green action', 'Instrument Sans headings', 'airy list rows', 'sand highlight'],
    screenshotChecks: [
      'At 1440 and 375 the canvas is off-white with white sheets, hairline borders and one forest green action.',
      'No gradients, no glass, no shadow stacks, no decorative illustration.',
      'Body text and the accent action both meet 4.5:1 or better; rows remain aligned at 375.',
    ],
    compatConflicts: [
      'Explicit ban on green, white or grey: explicit ban wins; tokens swap and wording is scrubbed.',
      'Requests for loud, brutalist, cinematic or playful looks: explicit look wins; use the named pack.',
      'Dense finance or data dashboards: utility layout holds, but raise density and keep mono numerals; do not add decorative visuals.',
    ],
    evalBrief: {
      id: 'minimal-utility-booking-tool',
      brief: 'Build a calm booking tool for a small clinic in a minimal utility look with white sheets and one forest green action.',
      expect: 'Off-white ground, white hairline cards, forest accent, Instrument Sans headings, sparse screen with one primary action, booking rules intact.',
    },
    picks: { cardName: 'Quiet utility sheets (style pack)', fontName: 'Instrument Sans with Inter body', fontPairing: 'Instrument Sans + Inter + IBM Plex Mono', materialName: 'Matte white sheets and sand highlight rows' },
    match: ['minimal[\\s-]*utility', 'scandinavian|calm utility|quiet utility', 'calm and clean', 'minimal(?:ist)? (?:and )?(?:clean|calm)'],
    required: ['minimal-utility', 'Instrument Sans', '#2F6F5E', '#F5F6F3'],
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    aestheticId: 'cinematic-night',
    aestheticName: 'Cinematic widescreen',
    summary: 'A dark screening room with warm gold light: near-black frame, generous letterboxed media, one gold title and muted cream text. Calm and atmospheric, built for stories, reels and moments worth pausing.',
    paletteName: 'Screening room black and gold',
    tokens: [
      ['ground', '#090A0C', 'screening room black'],
      ['surface', '#15171C', 'frame panels and credits'],
      ['ink', '#F5F0E4', 'warm cream text'],
      ['soft', '#BDB6A6', 'secondary text and captions'],
      ['gold', '#D9B36C', 'title accent and primary action'],
      ['red', '#B23A2E', 'rare dramatic accent only'],
      ['line', '#2B2E35', 'subtle set borders'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on the black frame; target 7:1 or better.'],
      ['ink', 'surface', 'Body text on panels; target 7:1 or better.'],
      ['soft', 'surface', 'Captions and credits; target 4.5:1 or better.'],
      ['gold', 'ground', 'Titles accents and primary labels; target 4.5:1 or better.'],
      ['ink', 'red', 'Large text on rare red blocks only.'],
    ],
    type: [
      { role: 'Display', font: 'Instrument Sans', licence: 'SIL Open Font License', usage: 'Titles and chapter cards; weight 600, wide tracking 0.02em, minimum 32px.', fallback: 'system-ui, sans-serif' },
      { role: 'Body', font: 'Inter', licence: 'SIL Open Font License', usage: 'Synopsis and body at 16px or larger, line height 1.55, measure 58 characters.', fallback: 'system-ui, sans-serif' },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Timestamps, reel numbers and credits at 12px or larger.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Letterboxed stage: media sits in a 16:9 or 2.39:1 frame with black bars; max-width 1280px and 32px side margins.',
      'Title card and one primary action sit below the frame; no controls float over faces or key media.',
      'Credits and metadata use a quiet two-column block on desktop and stack on phone.',
      'Phone uses a 16:9 frame, keeps captions at 16px and puts controls in a bottom bar with 48px targets.',
    ],
    rendering: [
      'Flat black frame, 1px subtle borders and a soft vignette only on media edges; no heavy glow, no glass panels.',
      'Images get a consistent warm grade frame; no unrequested colour filters on user photos beyond a subtle border.',
    ],
    material: [
      'Matte black velvet surfaces, warm gold foil titles and subtle film grain at 2 percent on media only.',
      'Buttons are quiet outlines with a gold primary; no shiny chrome or gradient fills.',
    ],
    motion: [
      'Slow confident reveals: 300 to 450ms cubic-bezier(.2,.8,.2,1); title fades in, media crossfades 300ms.',
      'Reduced motion removes crossfades and reveals; content appears immediately.',
    ],
    effects: [
      'One gold title accent, optional 2 percent grain on media and a hard letterbox. No particles, no lens flares.',
    ],
    sound: [
      'Optional low ambient tone or reel click, off by default, starts after user action, mute first-class.',
      'Never autoplay sound or use it as the only feedback.',
    ],
    bans: [
      'No glassmorphism, no neon purple, no glossy gradients and no shiny chrome.',
      'No gold body text on black; gold is for titles, accents and primary labels only.',
      'No floating controls over media, no stock popcorn icons and no auto-playing video with sound.',
    ],
    references: [
      ref('Film noir title cards with wide letterbox framing (film)', 'style reference record, category film', 'Pack reference: adapt the high-contrast frame and restrained title card; do not copy any film frame or title.', 'Do not copy any film still, title design, logo or poster.'),
      ref('Widescreen cinema colour scripts in deep black and warm gold (film)', 'style reference record, category film', 'Pack reference: adapt the black, cream and gold grade; do not copy any film.', 'Do not copy any frame, artwork or screenplay.'),
      ref('Dark screening rooms and velvet curtains (architecture)', 'style reference record, category architecture', 'Pack reference: adapt the dark matte surround and focused light; do not copy any venue photograph.', 'Do not copy any photograph or interior design.'),
    ],
    traits: ['near-black frame', 'letterboxed media stage', 'warm gold accent', 'Instrument Sans titles', 'mono credits', 'subtle grain on media'],
    screenshotChecks: [
      'At 1440 and 375 the frame is near-black with a letterboxed media stage, one gold accent and cream body text.',
      'No glass, no neon purple, no chrome gradients, no controls over faces.',
      'Body text is ink or soft and meets 4.5:1 or better; accent gold is not body copy, and 375 controls sit in a bottom bar at 48px.',
    ],
    compatConflicts: [
      'Explicit ban on black, gold or dark look: explicit ban wins; tokens swap and wording is scrubbed.',
      'Bright playful or editorial paper requests: explicit look wins; use the named pack.',
      'Learning game or children\u2019s content: cinematic darkness yields; use bright-playful or pixel-16bit unless explicitly requested.',
    ],
    evalBrief: {
      id: 'cinematic-film-night',
      brief: 'Build a landing page for a neighbourhood film night with a widescreen schedule and poster frame in a cinematic black and warm gold look.',
      expect: 'Near-black frame, letterboxed media stage, gold accent, Instrument Sans titles, no glass or neon, generic-web-app label intact.',
    },
    picks: { cardName: 'Screening room black and gold (style pack)', fontName: 'Instrument Sans with Inter body', fontPairing: 'Instrument Sans + Inter + IBM Plex Mono', materialName: 'Matte black frame with warm gold foil titles' },
    match: ['cinematic', 'film noir|widescreen|letterbox', 'movie title|screening room', 'theatrical look'],
    required: ['cinematic', 'Instrument Sans', '#D9B36C', '#090A0C'],
  },
  {
    id: 'handmade',
    name: 'Handmade',
    aestheticId: 'handmade-craft',
    aestheticName: 'Handmade craft paper',
    summary: 'Warm craft paper, clay-red ink and slightly imperfect edges: an honest workshop table with serif display and soft pencil notes. Tactile without kitsch, with measured spacing and readable body text.',
    paletteName: 'Craft paper and clay',
    tokens: [
      ['ground', '#F2E6D2', 'craft paper ground'],
      ['surface', '#FBF3E3', 'cut paper cards'],
      ['ink', '#34261B', 'warm dark brown text'],
      ['soft', '#5C4938', 'pencil notes and secondary text'],
      ['clay', '#A84F2C', 'clay accent and primary action'],
      ['teal', '#336B5E', 'secondary accent and success'],
      ['line', '#D8C3A5', 'cut and torn edges'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on craft paper; target 7:1 or better.'],
      ['ink', 'surface', 'Body text on cut paper cards; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary notes; target 4.5:1 or better.'],
      ['clay', 'surface', 'Accent labels and primary action; target 4.5:1 or better.'],
      ['ink', 'ground', 'Display and rules.'],
    ],
    type: [
      { role: 'Display', font: 'Fraunces', licence: 'SIL Open Font License', usage: 'Workshop titles and item names; weights 600 to 700, soft-serif optical size, minimum 28px.', fallback: "Georgia, 'Times New Roman', serif" },
      { role: 'Body', font: 'Nunito', licence: 'SIL Open Font License', usage: 'Body copy at 16px or larger, line height 1.55, weight 500.', fallback: "'Segoe UI', system-ui, sans-serif" },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Batch numbers, prices and dates at 12px or larger; looks like a typed tag.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Workshop table layout: max-width 1120px, 16 to 24px gaps, cards on a 4px or 8px spacing scale with slight 1deg alternating tilt on tags only.',
      'Cards look like cut paper with 2px line borders and a short hard offset shadow; never more than one torn-edge element per screen.',
      'One clay primary action per screen; secondary actions are plain ink text with an underline.',
      'Phone stacks cards in one column with 20px margins and keeps tags level for readability.',
    ],
    rendering: [
      'Warm paper grain at 3 percent on the ground only; CSS borders slightly uneven via 2px line and offset shadow, not blur.',
      'No photo collage or sticker spam; illustrations are single-colour line drawings if used.',
    ],
    material: [
      'Uncoated craft paper, clay-red ink, a teal stamp and masking-tape tags. Depth is a 3px hard offset, never a soft blur.',
      'Pressed buttons sink 1px and lose the offset.',
    ],
    motion: [
      'Gentle 180 to 260ms fades and 4px settles; a tag can rotate 1deg on hover and settle back.',
      'Reduced motion removes tilt and settle while keeping state changes.',
    ],
    effects: [
      'One torn-paper divider and one teal stamp at most per screen; paper grain and hard offset shadows are the only texture.',
    ],
    sound: DEFAULT_SOUND,
    bans: [
      'No glossy plastic, no glassmorphism, no neon and no purple.',
      'No fake handwriting fonts for body copy, no scribble overload and no stock craft photos.',
      'No drop shadows with blur above 2px and no more than three rotated elements per screen.',
    ],
    references: [
      ref('Ceramic studio order tags and kraft-paper labels (material)', 'style reference record, category material', 'Pack reference: adapt the tag shape, typed labels and clay ink; do not copy any studio brand.', 'Do not copy any studio logo, tag design or photograph.'),
      ref('Risograph zine spreads with one warm ink (print)', 'style reference record, category print', 'Pack reference: adapt the warm paper and single clay accent; do not copy any zine.', 'Do not copy any zine layout, illustration or text.'),
      ref('Artisan workshop price cards with hard offset shadows (print)', 'style reference record, category print', 'Pack reference: adapt the cut-paper card and offset edge; do not copy any card.', 'Do not copy any shop sign, illustration or logo.'),
    ],
    traits: ['craft paper ground', 'clay red accent', 'cut-paper cards', 'hard offset shadows', 'Fraunces display', 'typed mono tags'],
    screenshotChecks: [
      'At 1440 and 375 the screen is warm craft paper with cut-paper cards, clay accent and typed tags.',
      'No glossy plastic, no glass, no neon or purple, no blurred heavy shadows.',
      'Body text meets 4.5:1 or better and tilted elements never reduce legibility at 375.',
    ],
    compatConflicts: [
      'Explicit ban on brown, beige, clay or warm colours: explicit ban wins; tokens swap and wording is scrubbed.',
      'Requests for precise tech, finance or brutalist looks: explicit look wins; use analog-hardware, minimal-utility or brutalist.',
      'Payment screens: keep the craft frame but never make payment status look like a hand-written receipt; use plain status text with icon.',
    ],
    evalBrief: {
      id: 'handmade-ceramics-shop',
      brief: 'Build a small ceramics shop with product cards and pick-up orders in a warm handmade craft-paper look with clay-red accents.',
      expect: 'Craft paper ground, cut-paper cards, clay accent, Fraunces display, typed mono tags, readable body, generic-web-app label intact.',
    },
    picks: { cardName: 'Craft paper and clay (style pack)', fontName: 'Fraunces with Nunito body', fontPairing: 'Fraunces + Nunito + IBM Plex Mono', materialName: 'Craft paper, clay ink and tape tags' },
    match: ['hand[\\s-]*made', 'craft(?:y|ed)? (?:look|paper|shop)', 'artisan|pottery|workshop table', 'wobbly|cut paper|zine'],
    required: ['handmade', 'Fraunces', 'Nunito', '#A84F2C'],
  },
  {
    id: 'retro-computer',
    name: 'Retro computer',
    aestheticId: 'retro-computer-desktop',
    aestheticName: 'Retro computer desktop',
    summary: 'A beige 1990s desktop machine: warm plastic chrome, small crisp mono labels, blue title bars and one green status light. Nostalgic but plain, with real windows, real focus rings and no fake desktop gimmicks.',
    paletteName: 'Beige desktop and signal blue',
    tokens: [
      ['ground', '#D5CCB4', 'beige desktop ground'],
      ['surface', '#EEE6D0', 'window panels and fields'],
      ['raised', '#F7F1E2', 'title bars and raised buttons'],
      ['ink', '#1B1914', 'primary text and borders'],
      ['soft', '#494434', 'secondary text'],
      ['accent', '#1D4FA1', 'title bar and primary accent'],
      ['phosphor', '#2E6B3B', 'online status and success only'],
      ['line', '#9E947C', 'beveled window seams'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on the beige desktop; target 7:1 or better.'],
      ['ink', 'surface', 'Body text in windows; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary text; target 4.5:1 or better.'],
      ['accent', 'surface', 'Links and small accents; target 4.5:1 or better.'],
      ['ink', 'raised', 'Title bar text on beige; target 7:1 or better.'],
      ['surface', 'accent', 'Light title text on blue title bars.'],
    ],
    type: [
      { role: 'Display', font: 'Archivo', licence: 'SIL Open Font License', usage: 'Window titles and section heads; weight 700, minimum 22px, tight tracking.', fallback: 'system-ui, sans-serif' },
      { role: 'Body', font: 'Inter', licence: 'SIL Open Font License', usage: 'Dialog and list body at 16px or larger, line height 1.5.', fallback: 'system-ui, sans-serif' },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Menu items, paths, status and numbers at 12px or larger.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'One to three windows on a beige desktop field: max-width 1200px, 8px gaps, 2px beveled window borders and a 28px title bar.',
      'Menus and actions sit in a top menu bar or window footer; one primary button per dialog uses the accent fill.',
      'No overlapping floating windows on phone; phone turns windows into stacked cards with a title strip and keeps 48px targets.',
      'Lists use alternating surface stripes and a fixed-width status column.',
    ],
    rendering: [
      'Flat fills with 2px raised and inset bevels drawn from ground, raised and line; no blur, no gradients, no glass.',
      'Crisp 1px borders and pixel-crisp icons; no 3D glossy plastic beyond the bevel.',
    ],
    material: [
      'Warm beige plastic, recessed fields and a blue title bar. Depth is a 1px highlight plus 1px shadow, never a soft shadow.',
      'Buttons press by swapping the bevel to inset; selected rows use accent with light text.',
    ],
    motion: [
      'Instant or 100ms noneased state changes; windows snap open with a 120ms step, no bouncy easing.',
      'Reduced motion removes the window snap and keeps instant changes.',
    ],
    effects: [
      'One blue title bar, one green phosphor status and a beige desktop field; no CRT scanlines, no fake glitch effects by default.',
    ],
    sound: [
      'Optional single short synthesized click or boot chime under 250ms, off by default, starts after user action, mute reachable.',
      'Never autoplay a boot sound and never use it as the only state feedback.',
    ],
    bans: [
      'No glassmorphism, no soft shadows, no gradient chrome, no neon purple and no modern pill buttons.',
      'No fake terminal text, no fake error dialogs and no scanline or glitch overlay on top of text.',
      'No more than one modal at a time and no hidden menu actions.',
    ],
    references: [
      ref('Early-1990s beige desktop operating system windows (software)', 'style reference record, category software', 'Pack reference: adapt the beige palette, blue title bar and beveled borders; do not copy any OS artwork or icons.', 'Do not copy any operating system UI, logo, icon set or default wallpaper.'),
      ref('Beige CRT monitors and keyboard plastic (hardware)', 'style reference record, category hardware', 'Pack reference: adapt the warm plastic palette and recessed fields; do not copy any product design.', 'Do not copy any monitor, keyboard or brand mark.'),
      ref('Dot-matrix printed manuals with boxed headers (print)', 'style reference record, category print', 'Pack reference: adapt the boxed header and mono labels; do not copy any manual.', 'Do not copy any manual text, diagram or logo.'),
    ],
    traits: ['beige desktop ground', 'blue title bar', 'beveled 2px borders', 'mono labels', 'alternating list rows', 'green status light'],
    screenshotChecks: [
      'At 1440 and 375 the screen shows beige panels, blue title bars, beveled 2px borders and crisp mono labels.',
      'No soft shadows, no glass, no gradient chrome, no scanlines over text.',
      'Body text meets 4.5:1 or better on beige surfaces; 375 cards stay stacked without horizontal scroll.',
    ],
    compatConflicts: [
      'Explicit ban on beige, blue or dark text: explicit ban wins; tokens swap and wording is scrubbed.',
      'Pixel-16bit game intent: pixel-16bit wins when the user means console pixel art; retro-computer is a desktop UI look, not a sprite style.',
      'Analytics density requests: keep the window frame but allow denser tables; never add fake terminal signatures.',
    ],
    evalBrief: {
      id: 'retro-computer-booking-tool',
      brief: 'Build a small booking desk for a repair shop in a beige 1990s retro computer desktop look with window panels and a blue title bar.',
      expect: 'Beige desktop, beveled window panels, blue title bars, mono labels, crisp status, booking rules intact, no fake OS chrome.',
    },
    picks: { cardName: 'Beige desktop windows (style pack)', fontName: 'Archivo with Inter body', fontPairing: 'Archivo + Inter + IBM Plex Mono', materialName: 'Beige plastic, beveled windows and blue title bars' },
    match: ['retro[\\s-]*computer', 'beige (?:pc|desktop|computer)', '90s desktop|old computer|windows 95|classic desktop'],
    required: ['retro-computer', 'IBM Plex Mono', '#1D4FA1', '#D5CCB4'],
  },
  {
    id: 'swiss-editorial',
    name: 'Swiss editorial',
    aestheticId: 'swiss-editorial',
    aestheticName: 'Swiss editorial grid',
    summary: 'An international typographic grid: white paper, black type, one red signal and strict left alignment. Headlines set tight, columns aligned to a visible grid, and every label does real work.',
    paletteName: 'Swiss white, black and red',
    tokens: [
      ['ground', '#F6F4EE', 'clean white paper ground'],
      ['surface', '#FFFFFF', 'content sheets'],
      ['ink', '#101010', 'primary text and rules'],
      ['soft', '#454545', 'secondary text'],
      ['red', '#D0021B', 'signal accent and active section'],
      ['blue', '#1453A8', 'links only'],
      ['line', '#D8D5CD', 'grid lines and dividers'],
    ],
    pairs: [
      ['ink', 'ground', 'Body text on white paper; target 7:1 or better.'],
      ['ink', 'surface', 'Body text on sheets; target 7:1 or better.'],
      ['soft', 'surface', 'Secondary text; target 4.5:1 or better.'],
      ['red', 'surface', 'Signal accents and large numerals; target 4.5:1 or better.'],
      ['blue', 'surface', 'Links; target 4.5:1 or better.'],
    ],
    type: [
      { role: 'Display', font: 'Archivo', licence: 'SIL Open Font License', usage: 'Headlines and large numerals; weights 700 to 900, tight tracking -0.02em, minimum 32px.', fallback: 'Helvetica, Arial, sans-serif' },
      { role: 'Body', font: 'Inter', licence: 'SIL Open Font License', usage: 'Body text at 16px or larger, line height 1.5, left aligned, measure 60 to 70 characters.', fallback: 'Helvetica, Arial, sans-serif' },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Grid indices, section tags and captions at 12px or larger.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Visible 12-column grid: max-width 1240px, 24px gutter, 48px page margin desktop, 20px phone; everything left aligned.',
      'Headlines span 8 columns, body 5 to 6; a red rule or index marks the active section.',
      'No centred text, no decorative frames and no rounded cards; panels are defined by grid lines and whitespace.',
      'Phone collapses to one column with 16px gaps and keeps 48px targets; tables become stacked key-value rows.',
    ],
    rendering: [
      'Flat white, black type and 1px grid lines; images align to the grid and get no rounded corners or shadows.',
      'No gradients, no glass and no background patterns; the grid itself is the visual system.',
    ],
    material: [
      'Matte white paper, black ink and one red signal block. No texture, no shadow, no gloss.',
      'Buttons are rectangles with square corners; primary is ink with white text, active is red with white text.',
    ],
    motion: [
      'Minimal: 120ms underline reveal and 180ms section fade; no slide-ins from off-screen.',
      'Reduced motion removes the fade and underline reveal; state stays clear through colour and text.',
    ],
    effects: [
      'One red signal block or rule per section; no glow, no particles, no illustration unless requested.',
    ],
    sound: DEFAULT_SOUND,
    bans: [
      'No purple, no gradients, no glassmorphism, no rounded cards and no drop shadows.',
      'No centred body copy, no decorative stock photography and no more than two accent colours.',
      'No justified body text with rivers and no all-caps paragraphs.',
    ],
    references: [
      ref('International Typographic Style posters with strict grids (print)', 'style reference record, category print', 'Pack reference: adapt the strict grid, flush-left type and red signal; do not copy any poster or designer work.', 'Do not copy any poster layout, typeface artwork or photograph.'),
      ref('Swiss railway timetables and wayfinding grids (print)', 'style reference record, category print', 'Pack reference: adapt the timetable alignment and mono numerals; do not copy any timetable or symbol.', 'Do not copy any timetable, pictogram system or logo.'),
      ref('Museum annual reports with grid-led data tables (print)', 'style reference record, category print', 'Pack reference: adapt the grid-led table and section indices; do not copy any report.', 'Do not copy any report layout, chart or text.'),
    ],
    traits: ['12-column grid', 'flush-left Archivo headlines', 'white paper', 'black rules', 'one red signal', 'mono grid indices'],
    screenshotChecks: [
      'At 1440 and 375 text is flush-left on a visible grid with black rules and at most one red signal block.',
      'No purple, no rounded cards, no shadows, no glass, no gradients.',
      'Body text and links meet 4.5:1 or better; the grid collapses to one column at 375 without horizontal scroll.',
    ],
    compatConflicts: [
      'Explicit ban on red, white or black: explicit ban wins; tokens swap and wording is scrubbed.',
      'Requests for soft, handmade or dark atmospheric looks: explicit look wins; use handmade, cinematic or dark-calm.',
      'Playful game intent: swiss-editorial yields to pixel-16bit or bright-playful when the user names that look.',
    ],
    evalBrief: {
      id: 'swiss-editorial-data-page',
      brief: 'Build a compact public data page with a 12-column Swiss editorial grid, bold left-aligned headlines, one red signal and small mono captions.',
      expect: 'White paper, flush-left Archivo headlines, visible grid rules, one red accent, square buttons, no shadows or rounded cards.',
    },
    picks: { cardName: 'Swiss grid white and red (style pack)', fontName: 'Archivo with Inter body', fontPairing: 'Archivo + Inter + IBM Plex Mono', materialName: 'Matte white paper and flat red signal block' },
    match: ['swiss(?:\\s+(?:editorial|style|grid|design))?', 'international typographic', 'helvetica|grid poster|typographic grid'],
    required: ['swiss-editorial', 'Archivo', '#D0021B', '#F6F4EE'],
  },
  {
    id: 'avalanche-ink',
    name: 'Avalanche black ink',
    aestheticId: 'avalanche-black-ink',
    aestheticName: 'Avalanche black ink',
    summary: 'Black ink on weathered newsprint with one signal blue, halftone texture and low-resolution graphics reserved for the marketing hero. The product UI stays simple and intuitive with a hard limit of maximum three UI colors, solid blocks and clear boundaries, so campaigns and next actions organize the screen; the goggles mark holds a mountain reflected in the visor.',
    paletteName: 'Avalanche ink, paper and signal blue',
    maxUiColors: 3,
    tokens: [
      ['paper', '#EDE6D6', 'weathered newsprint ground and solid product blocks'],
      ['ink', '#121212', 'black ink type, outlines and solid blocks'],
      ['signal', '#1B4D6B', 'single signal blue for active state, links and primary actions'],
    ],
    pairs: [
      ['ink', 'paper', 'Body text and rules on the printed paper ground; target 7:1 or better.'],
      ['signal', 'paper', 'Links, focus and primary action labels on paper; target 4.5:1 or better.'],
      ['paper', 'ink', 'Inverse text on solid ink blocks and primary buttons; target 7:1 or better.'],
      ['paper', 'signal', 'Inverse text on the signal blue block; target 4.5:1 or better.'],
    ],
    type: [
      { role: 'Display', font: 'Archivo', licence: 'SIL Open Font License', usage: 'Campaign and block headings at weight 700 to 900, minimum 28px desktop and 24px phone; tight tracking, never body text.', fallback: 'system-ui, sans-serif' },
      { role: 'Body', font: 'Archivo', licence: 'SIL Open Font License', usage: 'Body copy at 16px or larger, line height 1.5, maximum measure 68 characters; print-like clarity, no serif body.', fallback: 'system-ui, sans-serif' },
      { role: 'Label', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Queue positions, dates, status stamps and small labels at 12px or larger; never below 12px.', fallback: 'ui-monospace, monospace' },
    ],
    layout: [
      'Solid-block product grid: campaign board on the left and next-action queue on the right at 1440, with a clear 1px ink boundary between zones and no floating cards.',
      'Campaigns and next actions organize the screen: each campaign is one solid block with a stamped status strip, its next action and due date shown inside the block.',
      'On 375 the campaign board stacks above the next-action queue; the primary action becomes a full-width solid ink bar above the safe area and touch targets stay at least 44px.',
      'Maximum three UI colors hold across every block, border, text, hover and focus state; never introduce a fourth accent, tint or gradient color.',
    ],
    rendering: [
      'Product UI is flat solid ink blocks on paper with 1px clear boundaries and square corners; save weathered-print grain and low-resolution graphics for the marketing hero only.',
      'Marketing hero may use black ink, halftone dots, weathered print wear and a genuinely low-resolution snow or summit mark; no photo-real rider portrait.',
      'Goggles mark: the mountain visor reflection is the one memorable move, drawn as an original economical mark; snow plume and snowflake stay small secondary marks.',
      'Print texture never sits under small body text; body copy stays on flat paper for contrast and readability.',
    ],
    material: [
      'Weathered newsprint paper, black printing ink and one signal blue block; texture is most visible on the marketing hero and subtle in the product.',
      'Halftone dots and ink wear are decorative only; solid blocks stay crisp with hard edges and clear boundaries.',
    ],
    motion: [
      'Visor reflection parallax is the one motion moment: pointer or scroll shifts the mountain reflection by 6px over 420ms with cubic-bezier(0.2, 0.8, 0.2, 1), then settles without bounce; it runs at 60fps and never moves layout.',
      'Checking off a next action presses it 0.98 for 120ms, stamps it done and moves the next queue item into place over 200ms with no confetti or glow.',
      'Reduced-motion fallback removes parallax and stamp movement, keeps the final visor state and uses an instant check-off with text confirmation.',
    ],
    effects: [
      'One goggles visor mark per product screen at most; snow plume and snowflake are economical secondary marks and never a decorative pattern stack.',
      'No shadow glow, no glass, no gradient mesh and no fourth highlight color; state changes use solid block fill plus text or icon.',
    ],
    sound: [
      'No audio by default; if a sound is added later it starts only after a user action, with mute first-class.',
    ],
    bans: [
      'Hard limit: maximum three UI colors. A fourth hex or accent color fails style-obedience and must not ship in the product.',
      'No purple, neon, gradient mesh, glassmorphism or soft rounded SaaS cards; no stock or AI-drawn rider portraits.',
      'No low-resolution graphics or heavy weathered texture inside product data tables and body copy; those stay clean paper and ink.',
      'No volume-cannon framing, fake urgency, invented metrics or auto-send promise in the visual product copy.',
    ],
    references: [
      ref('Avalanche vault brand direction (00-INBOX/Avalanche Aesthetic.md, 2026-12-03)', 'brand reference record; goggles visor mountain, snow plume and snowflake marks, black ink, max three UI colors', 'Pack reference: adapt the goggles visor mountain, economical snow marks, solid blocks and three-color limit; do not copy any image file, logo or existing app layout.', 'Do not copy the vault image files, mark artwork pixel for pixel, or use the banned AI-drawn rider portrait.'),
      ref('Avalanche Visual Prototype prompt (Freebuff messages/Avalanche Visual Prototype/PROMPT.md)', 'style reference record; Cosmos snowboard print mood, halftone, low-res graphics, visor motion and three-color tokens', 'Pack reference: adapt black ink, weathered print, halftone wear and the visor reflection motion spec; do not copy any reference site.', 'Do not copy any Cosmos, Refero, Mobbin or Awwwards layout, asset or motion sequence verbatim.'),
      ref('Avalanche marks in the vault (04-SOURCES/Avalanche Marks)', 'mark reference record; Goggles-original, Goggles-weathered, Plume-original and Plume-weathered files exist', 'Pack reference: use original SVG marks in that spirit; exact mark paths are not extracted by the compiler and stay an editable design task.', 'Do not copy or embed vault PNG files directly, and do not claim they are original redraws.'),
    ],
    traits: ['black ink', 'weathered newsprint', 'maximum three UI colors', 'solid blocks and clear boundaries', 'halftone print texture', 'goggles mountain visor mark', 'snow plume and snowflake marks', 'low-resolution marketing hero'],
    screenshotChecks: [
      'At 1440 and 375 the product shows exactly three UI colors, solid blocks, clear boundaries and square corners; no fourth accent, gradient or glass.',
      'Campaigns and next actions organize the screen: the campaign blocks and next-action queue are the first readable structure, with one goggles mark at most.',
      'Text on paper, ink and signal blocks meets 4.5:1 or better; body text scales to 150 percent at 375 and the visor parallax respects reduced motion.',
    ],
    compatConflicts: [
      'Explicit request for a fourth colour or custom palette with more than three hexes: the Avalanche three-color limit holds and style-obedience fails until the extra colour is removed.',
      'Dark-mode-only explicit request: explicit look wins; choose dark-calm or cinematic instead of Avalanche ink.',
      'Request for photo-real rider art or stock portraits: the original goggles, plume and snowflake marks hold; never substitute an AI-drawn rider portrait.',
    ],
    evalBrief: {
      id: 'avalanche-outreach-prototype',
      brief: 'Build the Avalanche visual prototype: a marketing hero with a black-ink weathered print feel and a product UI with a campaign board and next-action queue.',
      expect: 'Black ink on paper, maximum three UI colors, solid blocks, Archivo and IBM Plex Mono, goggles visor mark, campaign board and next-action queue organized on one screen.',
    },
    picks: { cardName: 'Avalanche black ink (style pack)', fontName: 'Archivo with IBM Plex Mono labels', fontPairing: 'Archivo + IBM Plex Mono', materialName: 'Weathered newsprint, black ink and solid blocks' },
    match: ['avalanche', 'black[- ]ink', 'weathered[- ]?print', 'goggles?|mountain visor', 'snow plume', 'halftone'],
    required: ['avalanche-ink', 'black ink', '#EDE6D6', '#121212', '#1B4D6B', 'maximum three UI colors', 'Archivo', 'IBM Plex Mono', 'goggles'],
  },
];

/** Build a DesignGraph from a spec, computing contrast ratios from the token hexes. */
export function buildSpecStyle(spec: StyleSpec): DesignGraph {
  const tokens: PaletteToken[] = spec.tokens.map(([name, hex, role]) => ({ name, hex, role }));
  const hexOf = (name: string) => tokens.find((t) => t.name === name)?.hex ?? '#000000';
  const contrastPairs: ContrastPair[] = spec.pairs.map(([a, b, use]) => ({ pair: `${a} on ${b}`, ratio: ratioText(hexOf(a), hexOf(b)), use }));
  return {
    packId: spec.id,
    packVersion: 1,
    fallbackLabel: `${spec.id} style pack (explicit look intent)`,
    aestheticId: spec.aestheticId,
    aestheticName: spec.aestheticName,
    aestheticSummary: spec.summary,
    paletteName: spec.paletteName,
    tokens,
    contrastPairs,
    typography: spec.type,
    layout: spec.layout,
    rendering: spec.rendering,
    material: spec.material,
    motion: spec.motion,
    effects: spec.effects,
    sound: spec.sound,
    assetPipeline: ['No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.'],
    accessibility: BODY_ACCESSIBILITY,
    bans: spec.bans,
    references: spec.references,
    traits: spec.traits,
    ...designStateFor({
      packId: spec.id,
      aestheticId: spec.aestheticId,
      paletteName: spec.paletteName,
      styled: true,
      hasSoundOption: spec.sound.some((line) => !/^No audio by default/i.test(line)),
      fallbackLabel: `${spec.id} style pack (explicit look intent)`,
    }),
    screenshotChecks: spec.screenshotChecks,
    compatConflicts: spec.compatConflicts,
    evalBrief: spec.evalBrief,
    maxUiColors: spec.maxUiColors,
    picks: {
      cardId: spec.id,
      cardName: spec.picks.cardName,
      fontName: spec.picks.fontName,
      fontPairing: spec.picks.fontPairing,
      paletteName: spec.paletteName,
      materialName: spec.picks.materialName,
    },
  };
}
