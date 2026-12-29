// Motion selector data: nine motion families, each with a playable preview on the product shape,
// plain-English timing, intensity, easing, compiler tokens and an honest reduced-motion equivalent.

export interface MotionFamily {
  id: string;
  name: string;
  whereUsed: string;
  feeling: string;
  durationMin: number;
  durationMax: number;
  easingPlain: string;
  easingCss: string;
  distancePx: number;
  staggerMs: number;
  trigger: string;
  interruption: string;
  reducedReplacement: string;
  reducedDurationMs: number;
  intensityDefault: number;
  libraryOptionId: string;
  tokens: string[];
  allowed: string;
  banned: string;
  proof: string;
}

export const MOTION_FAMILIES: MotionFamily[] = [
  {
    id: 'calm-fade',
    name: 'Calm fade',
    whereUsed: 'Screen entry, list refresh, dialog open',
    feeling: 'Soft and quiet, like a light coming up.',
    durationMin: 180,
    durationMax: 320,
    easingPlain: 'starts gently and settles slowly',
    easingCss: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
    distancePx: 8,
    staggerMs: 40,
    trigger: 'screen mount and list refresh',
    interruption: 'finish current fade, then start the next from current opacity',
    reducedReplacement: 'No motion; swap content instantly with a 1px focus ring change.',
    reducedDurationMs: 0,
    intensityDefault: 45,
    libraryOptionId: 'motion:quick-fade',
    tokens: ['duration: 240ms', 'easing: cubic-bezier(0.22, 0.61, 0.36, 1)', 'distance: 8px', 'stagger: 40ms', 'property: opacity, transform'],
    allowed: 'Screen entry, list items, dialog panels.',
    banned: 'Never loop on idle content; never fade text during typing.',
    proof: 'Screenshot at t=0 and t=240ms plus a reduced-motion run with zero transition frames.',
  },
  {
    id: 'snappy-spring',
    name: 'Snappy spring',
    whereUsed: 'Card selection, toggle, save confirmation',
    feeling: 'Fast and alive, with a small overshoot.',
    durationMin: 180,
    durationMax: 320,
    easingPlain: 'quick start with a small bounce at the end',
    easingCss: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
    distancePx: 12,
    staggerMs: 28,
    trigger: 'click, toggle, confirm',
    interruption: 'retarget from current scale without replaying from zero',
    reducedReplacement: 'Instant state change with a 120ms opacity crossfade, no scale.',
    reducedDurationMs: 120,
    intensityDefault: 65,
    libraryOptionId: 'motion:gentle-spring',
    tokens: ['duration: 240ms', 'easing: cubic-bezier(0.34, 1.4, 0.64, 1)', 'distance: 12px', 'stagger: 28ms', 'property: transform'],
    allowed: 'Card select, toggle, add-to-list confirm.',
    banned: 'Never on scroll; never on more than one card at a time.',
    proof: 'Record scale values at t=60ms and t=240ms; reduced-motion shows crossfade only.',
  },
  {
    id: 'pixel-step',
    name: 'Pixel step',
    whereUsed: 'Menu move, list reorder, dialogue advance',
    feeling: 'Stepped and retro, like frames in a game.',
    durationMin: 160,
    durationMax: 360,
    easingPlain: 'moves in 4 visible stops, no smoothing',
    easingCss: 'steps(4, end)',
    distancePx: 16,
    staggerMs: 0,
    trigger: 'keyboard or click move',
    interruption: 'snap to the next step, never blend between steps',
    reducedReplacement: 'Instant position swap with a static highlight.',
    reducedDurationMs: 0,
    intensityDefault: 55,
    libraryOptionId: 'motion:list-stagger',
    tokens: ['duration: 240ms', 'easing: steps(4, end)', 'distance: 16px', 'stagger: 0ms', 'property: transform'],
    allowed: 'Menu cursor, list reorder, dialogue advance.',
    banned: 'Never on text input or continuous sliders.',
    proof: 'Screenshot mid-step must show a discrete offset; reduced motion shows no offset.',
  },
  {
    id: 'cinematic-drift',
    name: 'Cinematic drift',
    whereUsed: 'Hero image pan, section reveal',
    feeling: 'Slow and wide, like a camera move.',
    durationMin: 520,
    durationMax: 900,
    easingPlain: 'slow start, long settle',
    easingCss: 'cubic-bezier(0.16, 1, 0.3, 1)',
    distancePx: 24,
    staggerMs: 90,
    trigger: 'section enter, hero focus',
    interruption: 'pause and reverse from current position',
    reducedReplacement: 'No drift; the image is already in its final position.',
    reducedDurationMs: 0,
    intensityDefault: 40,
    libraryOptionId: 'motion:slow-settle',
    tokens: ['duration: 700ms', 'easing: cubic-bezier(0.16, 1, 0.3, 1)', 'distance: 24px', 'stagger: 90ms', 'property: transform, opacity'],
    allowed: 'Hero image and section reveal only.',
    banned: 'Never on every card; never autoplay more than one move at a time.',
    proof: 'Two screenshots 300ms apart differ; reduced motion shows identical frames.',
  },
  {
    id: 'tactile-press',
    name: 'Tactile press',
    whereUsed: 'Primary button, key press, row tap',
    feeling: 'Firm and physical, like a key going down.',
    durationMin: 90,
    durationMax: 180,
    easingPlain: 'very fast down, quick release',
    easingCss: 'cubic-bezier(0.2, 0.9, 0.1, 1)',
    distancePx: 2,
    staggerMs: 0,
    trigger: 'press down and release',
    interruption: 'release returns from current depth immediately',
    reducedReplacement: 'Keep the colour change, remove the 2px travel.',
    reducedDurationMs: 80,
    intensityDefault: 50,
    libraryOptionId: 'motion:drag-lift',
    tokens: ['duration: 120ms', 'easing: cubic-bezier(0.2, 0.9, 0.1, 1)', 'distance: 2px', 'stagger: 0ms', 'property: transform'],
    allowed: 'Buttons, keys, tappable rows.',
    banned: 'Never on long text blocks; never move the page.',
    proof: 'Press and hold shows 2px travel; reduced motion shows colour change only.',
  },
  {
    id: 'playful-bounce',
    name: 'Playful bounce',
    whereUsed: 'Empty-state arrival, success check, new item',
    feeling: 'Light and bouncy, like a small celebration.',
    durationMin: 320,
    durationMax: 540,
    easingPlain: 'drops past the target and bounces back twice',
    easingCss: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    distancePx: 18,
    staggerMs: 50,
    trigger: 'new item, success state',
    interruption: 'stop at current position and settle without a new bounce',
    reducedReplacement: 'Instant item appears with no bounce.',
    reducedDurationMs: 0,
    intensityDefault: 70,
    libraryOptionId: 'motion:bounce-in',
    tokens: ['duration: 420ms', 'easing: cubic-bezier(0.34, 1.56, 0.64, 1)', 'distance: 18px', 'stagger: 50ms', 'property: transform'],
    allowed: 'One celebration element at a time: empty state, success check, new item.',
    banned: 'Never on navigation; never on every list row at once.',
    proof: 'Screenshot at overshoot peak shows offset past target; reduced motion shows final state only.',
  },
  {
    id: 'brutal-cut',
    name: 'Brutal cut',
    whereUsed: 'Tab switch, filter change, mode toggle',
    feeling: 'Instant and hard, like a scissors cut.',
    durationMin: 0,
    durationMax: 60,
    easingPlain: 'no easing, switches at once',
    easingCss: 'linear',
    distancePx: 0,
    staggerMs: 0,
    trigger: 'tab, filter, mode change',
    interruption: 'none needed; the new state replaces the old at once',
    reducedReplacement: 'Same as the normal state: instant cut.',
    reducedDurationMs: 0,
    intensityDefault: 30,
    libraryOptionId: 'motion:instant-cut',
    tokens: ['duration: 0ms', 'easing: linear', 'distance: 0px', 'stagger: 0ms', 'property: none'],
    allowed: 'Tab switch, filter change, mode toggle.',
    banned: 'Never remove focus visibility on the new state.',
    proof: 'Before and after screenshots at 0ms show the full switch.',
  },
  {
    id: 'ambient-float',
    name: 'Ambient float',
    whereUsed: 'Now-playing art, loading background',
    feeling: 'Very slow drift that makes the screen feel alive.',
    durationMin: 3600,
    durationMax: 6000,
    easingPlain: 'steady in and out over several seconds',
    easingCss: 'ease-in-out',
    distancePx: 6,
    staggerMs: 0,
    trigger: 'idle on one hero element only',
    interruption: 'pauses while the user scrolls or types',
    reducedReplacement: 'No motion; the art stays still.',
    reducedDurationMs: 0,
    intensityDefault: 35,
    libraryOptionId: 'motion:soft-pulse',
    tokens: ['duration: 4800ms', 'easing: ease-in-out', 'distance: 6px', 'stagger: 0ms', 'property: transform'],
    allowed: 'One hero element: now-playing art, loading background.',
    banned: 'Never while the user reads or types; never behind body text.',
    proof: 'Two screenshots 1s apart differ by a few pixels; reduced motion shows identical frames.',
  },
  {
    id: 'data-pulse',
    name: 'Data pulse',
    whereUsed: 'Progress bar, count update, sync status',
    feeling: 'Measured heartbeat that shows something is changing.',
    durationMin: 600,
    durationMax: 1400,
    easingPlain: 'smooth start and stop, then hold',
    easingCss: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    distancePx: 0,
    staggerMs: 60,
    trigger: 'progress change, sync state, count update',
    interruption: 'continue from current value, never jump back',
    reducedReplacement: 'Value and text change with no pulse.',
    reducedDurationMs: 0,
    intensityDefault: 50,
    libraryOptionId: 'motion:progress-fill',
    tokens: ['duration: 900ms', 'easing: cubic-bezier(0.2, 0.8, 0.2, 1)', 'distance: 0px', 'stagger: 60ms', 'property: width, opacity'],
    allowed: 'Progress bar, counters, sync status.',
    banned: 'Never pulse faster than 600ms; never flash more than twice.',
    proof: 'Progress width changes between two frames; reduced motion changes width at once with no pulse.',
  },
];

export function motionById(id: string): MotionFamily {
  return MOTION_FAMILIES.find((item) => item.id === id) ?? MOTION_FAMILIES[0];
}

export interface MotionSelection {
  id: string;
  intensity: number;
  locked: boolean;
  rejected: boolean;
}

/** Scale the duration with intensity (35 = calm, 100 = full). Locks do not change tokens. */
export function scaledDuration(motion: MotionFamily, intensity: number): number {
  if (motion.durationMax === 0) return 0;
  const t = Math.max(0, Math.min(100, intensity)) / 100;
  return Math.round(motion.durationMin + (motion.durationMax - motion.durationMin) * t);
}

/** Exact compiler tokens for the chosen intensity and reduced-motion flag. */
export function motionCompilerTokens(motion: MotionFamily, intensity: number, reduced: boolean): string[] {
  if (reduced) {
    const lines = [
      `duration: ${motion.reducedDurationMs}ms`,
      'easing: linear',
      'distance: 0px',
      'stagger: 0ms',
      'reduced-motion: true',
      `reduced-replacement: ${motion.reducedReplacement}`,
    ];
    if (motion.reducedDurationMs > 0) lines.push('property: opacity');
    return lines;
  }
  return [
    `duration: ${scaledDuration(motion, intensity)}ms`,
    `easing: ${motion.easingCss}`,
    `distance: ${motion.distancePx}px`,
    `stagger: ${motion.staggerMs}ms`,
    `trigger: ${motion.trigger}`,
    `interruption: ${motion.interruption}`,
    `reduced-motion: ${motion.reducedReplacement}`,
    'property: transform, opacity',
  ];
}

/** One line that must survive into DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md and INFERENCE.json. */
export function motionSummary(motion: MotionFamily, intensity: number, reduced: boolean): string {
  const duration = reduced ? motion.reducedDurationMs : scaledDuration(motion, intensity);
  const easing = reduced ? 'linear' : motion.easingCss;
  const distance = reduced ? 0 : motion.distancePx;
  return `${motion.name}: ${duration}ms ${easing}, distance ${distance}px, stagger ${reduced ? 0 : motion.staggerMs}ms; used for ${motion.whereUsed}; banned: ${motion.banned}; reduced-motion: ${motion.reducedReplacement}`;
}
