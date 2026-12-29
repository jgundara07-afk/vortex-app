// Slice 6 (D2-10): every Pro axis independently editable with preview, search, lock, reset,
// compatibility warnings and conflict repair. Choices compile through library selections so
// unselected options stay out of DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md and INFERENCE.json.
import type { CategoryId, DesignOption } from './schema.ts';
import type { CompileInput, DesignGraph, DesignLibrarySelection } from '../compiler/types.ts';
import { applyLockedLibrarySelections } from '../compiler/libraryCompile.ts';
import { buildAllCurrentOptions } from './current.ts';

export const PRO_AXES = [
  { id: 'aesthetic', label: 'Aesthetic', category: 'aesthetics' },
  { id: 'references', label: 'References', category: 'references' },
  { id: 'palette', label: 'Palette', category: 'palettes' },
  { id: 'typography', label: 'Typography', category: 'typography' },
  { id: 'layout', label: 'Layout', category: 'layouts' },
  { id: 'components', label: 'Components', category: 'components' },
  { id: 'imagery', label: 'Imagery & icons', category: 'imagery' },
  { id: 'material', label: 'Material', category: 'materials' },
  { id: 'motion', label: 'Motion', category: 'motion' },
  { id: 'effects', label: 'Effects', category: 'effects' },
  { id: 'sound', label: 'Sound', category: 'sound' },
  { id: 'copyVoice', label: 'Copy voice', category: 'copyVoices' },
  { id: 'accessibility', label: 'Accessibility', category: 'accessibility' },
  { id: 'libraries', label: 'Libraries', category: 'libraries' },
] as const;

export type ProAxisId = (typeof PRO_AXES)[number]['id'];

export interface ProAxisChoice {
  axis: ProAxisId;
  optionId: string;
  name: string;
  category: CategoryId;
  trait: string;
  tokens: string[];
  provenance: 'default' | 'edited' | 'custom';
  locked: boolean;
}

export interface ProConflict {
  id: string;
  axes: ProAxisId[];
  topic: string;
  winner: string;
  loser: string;
  repair: string;
  repairAxis?: ProAxisId;
  repairOptionId?: string;
  resolved: boolean;
  lockedBlocked?: boolean;
}

export interface ProAxesState {
  choices: Record<ProAxisId, ProAxisChoice>;
  warnings: ProConflict[];
  history: Array<Record<ProAxisId, ProAxisChoice>>;
  bans: string[];
  lastNote: string;
}

const ARCHETYPE_BY_AXIS: Record<ProAxisId, string> = {
  aesthetic: 'game-quest-map',
  references: 'music-library-player',
  palette: 'booking-flow',
  typography: 'finance-dashboard',
  layout: 'finance-dashboard',
  components: 'booking-flow',
  imagery: 'children-learning',
  material: 'analog-synth-tool',
  motion: 'game-quest-map',
  effects: 'music-library-player',
  sound: 'music-library-player',
  copyVoice: 'children-learning',
  accessibility: 'booking-flow',
  libraries: 'finance-dashboard',
};

let optionsCache: DesignOption[] | null = null;
function allOptions(): DesignOption[] {
  if (!optionsCache) optionsCache = buildAllCurrentOptions();
  return optionsCache;
}

export function proAxisOptions(axis: ProAxisId, query = ''): DesignOption[] {
  const def = PRO_AXES.find((item) => item.id === axis)!;
  const q = query.trim().toLowerCase();
  const list = allOptions().filter((option) => option.category === def.category);
  if (!q) return list;
  return list.filter((option) => `${option.id} ${option.name} ${option.plainEffect} ${option.tokens.join(' ')} ${option.distinctTrait}`.toLowerCase().includes(q));
}

export function defaultOptionForAxis(axis: ProAxisId): DesignOption {
  const list = proAxisOptions(axis);
  if (list.length === 0) throw new Error(`No library options for Pro axis ${axis}`);
  return list[0]!;
}

function choiceFromOption(axis: ProAxisId, option: DesignOption, provenance: ProAxisChoice['provenance'], locked = false): ProAxisChoice {
  return {
    axis,
    optionId: option.id,
    name: option.name,
    category: option.category,
    trait: option.distinctTrait,
    tokens: [...option.tokens],
    provenance,
    locked,
  };
}

function warn(id: string, topic: string, winner: string, loser: string, repair: string, axes: ProAxisId[], repairAxis?: ProAxisId, repairOptionId?: string, lockedBlocked = false): ProConflict {
  return { id, topic, winner, loser, repair, axes, repairAxis, repairOptionId, resolved: false, ...(lockedBlocked ? { lockedBlocked: true } : {}) };
}

function textOf(axis: ProAxisId, choice: ProAxisChoice): string {
  const option = allOptions().find((item) => item.id === choice.optionId);
  return `${choice.name} ${choice.trait} ${choice.tokens.join(' ')} ${option?.compatibility.geometry ?? ''} ${option?.compatibility.texture ?? ''} ${option?.compatibility.density ?? ''} ${option?.compatibility.mood ?? ''}`.toLowerCase();
}

/** Compatibility warnings across chosen Pro axes. Never silently drops a locked pick. */
export function detectProConflicts(state: Pick<ProAxesState, 'choices' | 'bans'>): ProConflict[] {
  const conflicts: ProConflict[] = [];
  const c = state.choices;
  const aesthetic = textOf('aesthetic', c.aesthetic);
  const material = textOf('material', c.material);
  const palette = textOf('palette', c.palette);
  const typography = textOf('typography', c.typography);
  const layout = textOf('layout', c.layout);
  const motion = textOf('motion', c.motion);
  const imagery = textOf('imagery', c.imagery);
  const effects = textOf('effects', c.effects);

  // 1. Hard pixel geometry with glass / blur material.
  if (/pixel|hard|8px|sprite/.test(aesthetic) && /glass|blur|frost|soft glow/.test(material)) {
    const materialLocked = c.material.locked;
    const aestheticLocked = c.aesthetic.locked;
    const fixMaterial = proAxisOptions('material').find((option) => !/glass|blur|frost|soft glow/.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()));
    const fixAesthetic = proAxisOptions('aesthetic').find((option) => !/pixel|hard|8px|sprite/.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()));
    if (!materialLocked && fixMaterial) conflicts.push(warn('pixel-glass-material', 'Pixel geometry clashes with glass material', c.material.name, c.aesthetic.name, `Replace material with ${fixMaterial.name}; the locked axis is preserved.`, ['aesthetic', 'material'], 'material', fixMaterial.id));
    else if (!aestheticLocked && fixAesthetic) conflicts.push(warn('pixel-glass-material', 'Pixel geometry clashes with glass material', c.material.name, c.aesthetic.name, `Replace aesthetic with ${fixAesthetic.name}; the locked material is preserved.`, ['aesthetic', 'material'], 'aesthetic', fixAesthetic.id));
    else conflicts.push(warn('pixel-glass-material', 'Pixel geometry clashes with glass material', c.material.name, c.aesthetic.name, 'Both axes are locked. Unlock material or aesthetic to run the repair.', ['aesthetic', 'material'], undefined, undefined, true));
  }

  // 2. Limited / red-black-beige aesthetics with neon or purple palette tokens.
  if (/red, black|limited-palette|three-colour|three colour|max 3/.test(`${aesthetic} ${palette}`) && /purple|violet|neon|magenta/.test(palette)) {
    const paletteLocked = c.palette.locked;
    const aestheticLocked = c.aesthetic.locked;
    const fixPalette = proAxisOptions('palette').find((option) => !/purple|violet|neon|magenta/.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()));
    const fixAesthetic = proAxisOptions('aesthetic').find((option) => !/red, black|limited-palette|three-colour|three colour|max 3/.test(`${option.name} ${option.tokens.join(' ')} ${option.conflicts.bans.join(' ')}`.toLowerCase()));
    if (!paletteLocked && fixPalette) conflicts.push(warn('limited-neon-palette', 'Limited or red-black-beige identity rejects neon palette', c.palette.name, c.aesthetic.name, `Replace palette with ${fixPalette.name}; the locked axis is preserved.`, ['aesthetic', 'palette'], 'palette', fixPalette.id));
    else if (!aestheticLocked && fixAesthetic) conflicts.push(warn('limited-neon-palette', 'Limited or red-black-beige identity rejects neon palette', c.palette.name, c.aesthetic.name, `Replace aesthetic with ${fixAesthetic.name}; the locked palette is preserved.`, ['aesthetic', 'palette'], 'aesthetic', fixAesthetic.id));
    else conflicts.push(warn('limited-neon-palette', 'Limited or red-black-beige identity rejects neon palette', c.palette.name, c.aesthetic.name, 'Both axes are locked. Unlock palette or aesthetic to run the repair.', ['aesthetic', 'palette'], undefined, undefined, true));
  }

  // 3. Dense finance layout with playful rounded display typography.
  const playfulType = /playful|comic|script|rounded|trebuchet|cooper|chalkboard|kids|children/i.test(c.typography.name);
  if (/dense|table|terminal|ledger|grid/.test(layout) && playfulType) {
    const typographyLocked = c.typography.locked;
    const layoutLocked = c.layout.locked;
    const fixTypography = proAxisOptions('typography').find((option) => /mono|sans|grotesk|neutral|serif|georgia/i.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()) && !/playful|comic|script|rounded|trebuchet|cooper|chalkboard|kids|children/i.test(option.name));
    const fixLayout = proAxisOptions('layout').find((option) => !/dense|table|terminal|ledger/.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()));
    if (!typographyLocked && fixTypography) conflicts.push(warn('dense-playful-type', 'Dense layout needs neutral, legible type', c.typography.name, c.layout.name, `Replace typography with ${fixTypography.name}; the locked axis is preserved.`, ['layout', 'typography'], 'typography', fixTypography.id));
    else if (!layoutLocked && fixLayout) conflicts.push(warn('dense-playful-type', 'Dense layout needs neutral, legible type', c.typography.name, c.layout.name, `Replace layout with ${fixLayout.name}; the locked axis is preserved.`, ['layout', 'typography'], 'layout', fixLayout.id));
    else conflicts.push(warn('dense-playful-type', 'Dense layout needs neutral, legible type', c.typography.name, c.layout.name, 'Both axes are locked. Unlock typography or layout to run the repair.', ['layout', 'typography'], undefined, undefined, true));
  }

  // 4. Heavy looping motion with calm / reduced-motion-first effects.
  if (/loop|bounce|spring|parallax|heavy/.test(`${motion} ${effects}`) && /static|reduced motion|calm|no motion/.test(`${motion} ${effects}`) && /loop|bounce|parallax/.test(motion)) {
    const motionLocked = c.motion.locked;
    const fixMotion = proAxisOptions('motion').find((option) => !/loop|bounce|parallax/.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()));
    if (!motionLocked && fixMotion) conflicts.push(warn('heavy-motion-calm-effects', 'Heavy looping motion conflicts with a calm effects stance', c.motion.name, c.effects.name, `Replace motion with ${fixMotion.name}; the locked axis is preserved.`, ['motion', 'effects'], 'motion', fixMotion.id));
    else conflicts.push(warn('heavy-motion-calm-effects', 'Heavy looping motion conflicts with a calm effects stance', c.motion.name, c.effects.name, 'Motion is locked. Unlock motion to run the repair.', ['motion', 'effects'], undefined, undefined, true));
  }

  // 5. Photo-real imagery in a pixel-art aesthetic, or pixel art in a clean editorial aesthetic.
  if (/pixel|16-bit|sprite/.test(aesthetic) && /photo|documentary|still|halftone|cinematic/.test(imagery) && !/pixel/.test(imagery)) {
    const imageryLocked = c.imagery.locked;
    const aestheticLocked = c.aesthetic.locked;
    const fixImagery = proAxisOptions('imagery').find((option) => /pixel|sprite|tile|dither/.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()));
    const fixAesthetic = proAxisOptions('aesthetic').find((option) => !/pixel|16-bit|sprite/.test(`${option.name} ${option.tokens.join(' ')}`.toLowerCase()));
    if (!imageryLocked && fixImagery) conflicts.push(warn('pixel-photo-imagery', 'Pixel aesthetic clashes with photographic imagery', c.imagery.name, c.aesthetic.name, `Replace imagery with ${fixImagery.name}; the locked axis is preserved.`, ['aesthetic', 'imagery'], 'imagery', fixImagery.id));
    else if (!aestheticLocked && fixAesthetic) conflicts.push(warn('pixel-photo-imagery', 'Pixel aesthetic clashes with photographic imagery', c.imagery.name, c.aesthetic.name, `Replace aesthetic with ${fixAesthetic.name}; the locked axis is preserved.`, ['aesthetic', 'imagery'], 'aesthetic', fixAesthetic.id));
    else conflicts.push(warn('pixel-photo-imagery', 'Pixel aesthetic clashes with photographic imagery', c.imagery.name, c.aesthetic.name, 'Both axes are locked. Unlock imagery or aesthetic to run the repair.', ['aesthetic', 'imagery'], undefined, undefined, true));
  }

  // 6. Hard user bans: any chosen option that names a banned trait in its name/trait.
  for (const axis of PRO_AXES.map((item) => item.id)) {
    const hay = `${c[axis].name} ${c[axis].trait}`.toLowerCase();
    for (const ban of state.bans) {
      const term = ban.trim().toLowerCase();
      if (term.length < 3 || !hay.includes(term)) continue;
      const alt = proAxisOptions(axis).find((option) => !`${option.name} ${option.distinctTrait}`.toLowerCase().includes(term));
      conflicts.push(warn(`ban:${axis}:${term}`, `Banned trait "${term}" appears in ${c[axis].name}`, 'ban', c[axis].name, alt ? `Replace ${c[axis].name} with ${alt.name} to respect the ban.` : 'Unlock and pick a non-banned option.', [axis], c[axis].locked ? undefined : axis, c[axis].locked ? undefined : alt?.id, c[axis].locked));
    }
  }
  return conflicts;
}

function cloneChoices(choices: Record<ProAxisId, ProAxisChoice>): Record<ProAxisId, ProAxisChoice> {
  return Object.fromEntries(PRO_AXES.map((axis) => [axis.id, { ...choices[axis.id], tokens: [...choices[axis.id].tokens] }])) as Record<ProAxisId, ProAxisChoice>;
}

export function createProAxesState(initial: Partial<Record<ProAxisId, string>> = {}, bans: string[] = []): ProAxesState {
  const choices = {} as Record<ProAxisId, ProAxisChoice>;
  for (const axis of PRO_AXES) {
    const requested = initial[axis.id] ? proAxisOptions(axis.id).find((option) => option.id === initial[axis.id]) : undefined;
    choices[axis.id] = requested ? choiceFromOption(axis.id, requested, 'edited') : choiceFromOption(axis.id, defaultOptionForAxis(axis.id), 'default');
  }
  const state: ProAxesState = { choices, warnings: [], history: [], bans: [...bans], lastNote: 'Pro axes ready. Every axis can be edited, searched, locked and reset on its own.' };
  state.warnings = detectProConflicts(state);
  return state;
}

export function setProAxis(state: ProAxesState, axis: ProAxisId, optionId: string): ProAxesState {
  const option = proAxisOptions(axis).find((item) => item.id === optionId);
  if (!option) return { ...state, lastNote: `${axis}: option ${optionId} is not in the current library; selection unchanged.` };
  const choices = cloneChoices(state.choices);
  choices[axis] = { ...choiceFromOption(axis, option, 'edited'), locked: state.choices[axis].locked };
  const next: ProAxesState = { ...state, choices, history: [...state.history, cloneChoices(state.choices)], lastNote: `${axis} set to ${option.name}.` };
  next.warnings = detectProConflicts(next);
  return next;
}

export function toggleProLock(state: ProAxesState, axis: ProAxisId): ProAxesState {
  const choices = cloneChoices(state.choices);
  choices[axis] = { ...choices[axis], locked: !choices[axis].locked };
  const next = { ...state, choices, history: [...state.history, cloneChoices(state.choices)], lastNote: `${axis} ${choices[axis].locked ? 'locked' : 'unlocked'}.` };
  next.warnings = detectProConflicts(next);
  return next;
}

export function resetProAxis(state: ProAxesState, axis: ProAxisId): ProAxesState {
  if (state.choices[axis].locked) return { ...state, lastNote: `${axis} is locked; unlock it before resetting.` };
  const choices = cloneChoices(state.choices);
  choices[axis] = { ...choiceFromOption(axis, defaultOptionForAxis(axis), 'default'), locked: false };
  const next = { ...state, choices, history: [...state.history, cloneChoices(state.choices)], lastNote: `${axis} reset to ${choices[axis].name}.` };
  next.warnings = detectProConflicts(next);
  return next;
}

export function resetAllProAxes(state: ProAxesState): ProAxesState {
  const choices = cloneChoices(state.choices);
  for (const axis of PRO_AXES) {
    if (choices[axis.id].locked) continue;
    choices[axis.id] = { ...choiceFromOption(axis.id, defaultOptionForAxis(axis.id), 'default'), locked: false };
  }
  const next = { ...state, choices, history: [...state.history, cloneChoices(state.choices)], lastNote: 'Unlocked Pro axes reset; locked axes preserved.' };
  next.warnings = detectProConflicts(next);
  return next;
}

export function addProBan(state: ProAxesState, term: string): ProAxesState {
  const clean = term.trim().toLowerCase();
  if (!clean) return state;
  const next = { ...state, bans: state.bans.includes(clean) ? state.bans : [...state.bans, clean], lastNote: `Banned trait: ${clean}.` };
  next.warnings = detectProConflicts(next);
  return next;
}

export function undoProAxes(state: ProAxesState): ProAxesState {
  const prior = state.history[state.history.length - 1];
  if (!prior) return state;
  const next = { ...state, choices: prior, history: state.history.slice(0, -1), lastNote: 'Undid the last Pro axis change.' };
  next.warnings = detectProConflicts(next);
  return next;
}

/** Repair one conflict by switching the unlocked loser axis; locked axes never change. */
export function repairProConflict(state: ProAxesState, conflictId: string): ProAxesState {
  const conflict = state.warnings.find((item) => item.id === conflictId);
  if (!conflict) return state;
  if (!conflict.repairAxis || !conflict.repairOptionId) {
    const next = { ...state, lastNote: `${conflict.topic}: ${conflict.repair}` };
    next.warnings = detectProConflicts(next);
    return next;
  }
  const option = proAxisOptions(conflict.repairAxis).find((item) => item.id === conflict.repairOptionId);
  if (!option) return { ...state, lastNote: `No repair option available for ${conflict.topic}.` };
  const choices = cloneChoices(state.choices);
  choices[conflict.repairAxis] = { ...choiceFromOption(conflict.repairAxis, option, 'edited'), locked: state.choices[conflict.repairAxis].locked };
  const next = { ...state, choices, history: [...state.history, cloneChoices(state.choices)], lastNote: `Repaired "${conflict.topic}" by setting ${conflict.repairAxis} to ${option.name}.` };
  next.warnings = detectProConflicts(next);
  return next;
}

/** Compiler input selections: all chosen axes are applied, no unselected option is named. */
export function proAxesSelections(state: ProAxesState): DesignLibrarySelection[] {
  return PRO_AXES.map((axis) => {
    const choice = state.choices[axis.id];
    return { id: choice.optionId, name: choice.name, category: choice.category, trait: choice.trait, locked: true };
  });
}

export function proAxesCompileInput(input: CompileInput, state: ProAxesState): CompileInput {
  const existing = (input.librarySelections ?? []).filter((item) => !proAxesSelections(state).some((pick) => pick.category === item.category));
  return { ...input, librarySelections: [...existing, ...proAxesSelections(state)] };
}

/** Apply all Pro selections to an already compiled graph (pure). */
export function applyProAxesToDesign(design: DesignGraph, state: ProAxesState): { design: DesignGraph; applied: ReturnType<typeof applyLockedLibrarySelections>['applied']; conflicts: ReturnType<typeof applyLockedLibrarySelections>['conflicts'] } {
  return applyLockedLibrarySelections(design, proAxesSelections(state));
}

export interface ProAxisPreviewModel {
  axis: ProAxisId;
  optionId: string;
  name: string;
  archetype: string;
  tokens: string[];
  swatches: string[];
  visual: { background: string; surface: string; ink: string; accent: string; fontFamily: string; borderWidth: number; radius: number; texture: string };
  content: { productTitle: string; screenTitle: string; prompt: string; items: string[]; cta: string };
}

function hexTokens(choice: ProAxisChoice): string[] {
  return choice.tokens.flatMap((token) => token.match(/#[0-9a-fA-F]{6}/g) ?? []);
}

export function proAxisPreview(state: ProAxesState, axis: ProAxisId): ProAxisPreviewModel {
  const choice = state.choices[axis];
  const hexes = hexTokens(choice);
  const palette = hexTokens(state.choices.palette);
  const pool = hexes.length ? hexes : palette;
  const background = pool[0] ?? '#F5EFE6';
  const surface = pool[1] ?? '#FFFDF8';
  const ink = pool[2] ?? '#1E1B18';
  const accent = pool[3] ?? '#3F6B5E';
  const pixels = /pixel|retro|8px/.test(`${choice.name} ${choice.tokens.join(' ')}`.toLowerCase());
  const terminal = /mono|terminal|ledger|dense/.test(`${state.choices.typography.name} ${state.choices.layout.name} ${choice.name}`.toLowerCase());
  const tiny = /mini|compact|chip|badge|icon|key|avatar/.test(`${choice.name}`.toLowerCase());
  const content = {
    productTitle: 'Chair & Comb',
    screenTitle: 'Same product content on every preview',
    prompt: `Preview of ${choice.name}`,
    items: ['Pick a service', 'See open times', 'Book a slot', 'Confirmation'],
    cta: 'Book now',
  };
  return {
    axis,
    optionId: choice.optionId,
    name: choice.name,
    archetype: ARCHETYPE_BY_AXIS[axis],
    tokens: [...choice.tokens],
    swatches: pool.slice(0, 6),
    visual: {
      background,
      surface,
      ink,
      accent,
      fontFamily: pixels ? 'ui-monospace, monospace' : terminal ? 'ui-monospace, SFMono-Regular, monospace' : 'system-ui, sans-serif',
      borderWidth: pixels || /brutal|hard|blueprint/.test(choice.name.toLowerCase()) ? 2 : 1,
      radius: pixels || /brutal|hard/.test(choice.name.toLowerCase()) ? 0 : tiny ? 6 : 12,
      texture: /texture|grain|paper|halftone|riso|clay|ink/.test(`${choice.name} ${choice.tokens.join(' ')}`.toLowerCase()) ? 'textured' : 'flat',
    },
    content,
  };
}

/** Agreement check across four docs, INFERENCE, tokens and reference pack for selected axes. */
export function proAgreementReport(compiled: { design: DesignGraph; outputs: Record<string, string> }, state: ProAxesState): { pass: boolean; failures: string[] } {
  const failures: string[] = [];
  const docs = ['designMd', 'architectureMd', 'promptMd', 'inferenceJson'] as const;
  const selections = proAxesSelections(state);
  const inference = (() => { try { return JSON.parse(compiled.outputs.inferenceJson || '{}') as Record<string, unknown>; } catch { return {}; } })();
  for (const selection of selections) {
    for (const doc of docs) {
      const text = compiled.outputs[doc] ?? '';
      if (!text.includes(selection.name) && !text.includes(selection.id)) failures.push(`${doc} missing selected axis ${selection.category}: ${selection.name}`);
    }
  }
  // Tokens agreement: palette hex tokens named in DESIGN.md must match INFERENCE.json tokens.
  const inferenceTokens = Array.isArray(inference.tokens) ? (inference.tokens as Array<{ name: string; hex: string }>) : [];
  for (const token of compiled.design.tokens) {
    const found = inferenceTokens.find((item) => item.name === token.name);
    if (!found || found.hex.toLowerCase() !== token.hex.toLowerCase()) failures.push(`INFERENCE tokens disagree with design token ${token.name}`);
    if (!(compiled.outputs.designMd ?? '').toLowerCase().includes(token.hex.toLowerCase())) failures.push(`DESIGN.md missing token ${token.name} ${token.hex}`);
  }
  // Reference pack agreement: every selected reference id is present in INFERENCE referenceSelections and docs.
  const inferenceRefs = Array.isArray(inference.referenceSelections) ? (inference.referenceSelections as Array<{ id: string }>) : [];
  for (const ref of compiled.design.referenceSelections ?? []) {
    if (!inferenceRefs.some((item) => item.id === ref.id)) failures.push(`INFERENCE references missing ${ref.id}`);
    for (const doc of docs) if (!(compiled.outputs[doc] ?? '').includes(ref.id) && !(compiled.outputs[doc] ?? '').includes(ref.name)) failures.push(`${doc} missing reference ${ref.id}`);
  }
  return { pass: failures.length === 0, failures };
}

export { PRO_AXES as PRO_AXES_LIST };
