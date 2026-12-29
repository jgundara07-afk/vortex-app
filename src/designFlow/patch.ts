// Compiler patch for the design flow: every selected aesthetic trait, reference role, motion,
// five-color value, template name, lock, reject and custom value. Pure; no DOM and no React.
import type { CompileInput, DesignLibrarySelection } from '../compiler/types.ts';
import type { PaletteColors, PaletteRole } from '../designLibrary/slice4Palettes.ts';
import type { AppliedPalette } from '../v2/paletteTypes.ts';
import {
  FINE_TUNE_CATEGORIES,
  aestheticById,
  imageryById,
  type CategoryChoice,
} from './data.ts';
import { motionById, motionCompilerTokens } from './motions.ts';
import { HARMONY_MODES, PRIMARY_ROLES, type PrimaryRole } from './colors.ts';
import { buildAllCurrentOptions } from '../designLibrary/current.ts';

export interface DesignFlowPatch {
  librarySelections: DesignLibrarySelection[];
  referenceSelections: Array<{ id: string; role: string }>;
  palette: AppliedPalette;
  customComposition: NonNullable<CompileInput['customComposition']>;
}

export interface FlowState {
  selectedAestheticId: string;
  rejectedAesthetics: string[];
  likedAesthetics: string[];
  lessAesthetics: string[];
  referenceRole: 'base' | 'accent' | 'reject';
  imageryId: string;
  colors: PaletteColors;
  lockedRoles: PrimaryRole[];
  harmonyMode: (typeof HARMONY_MODES)[number]['id'];
  motionId: string;
  motionIntensity: number;
  motionLocked: boolean;
  lockedAesthetics?: string[];
  motionRejected: string[];
  motionLiked: string[];
  motionLess: string[];
  reducedMotion: boolean;
  categoryPicks: Record<string, string>;
  categoryCustom: Record<string, string>;
  categoryLocks: string[];
  categoryBans: Record<string, string[]>;
  excludedTraits: string[];
  templateName: string;
  colorSource: 'preset' | 'custom' | 'describe' | 'extract' | 'template' | 'harmony' | 'aesthetic';
  colorSourceLabel: string;
  /** The idea this flow belongs to. A different idea starts fresh, so motion returns to calm fade. */
  ideaKey?: string;
}

export const STORAGE_KEY = 'vortex.designFlow.v1';

function starterState(recommendedId: string): FlowState {
  const card = aestheticById(recommendedId);
  return {
    selectedAestheticId: card.id,
    rejectedAesthetics: [],
    likedAesthetics: [],
    lessAesthetics: [],
    referenceRole: 'base',
    imageryId: card.imageryId,
    colors: { ...card.baseColors },
    lockedRoles: [],
    harmonyMode: 'analogous',
    motionId: 'calm-fade',
    motionIntensity: 50,
    motionLocked: false,
    motionRejected: [],
    motionLiked: [],
    motionLess: [],
    reducedMotion: false,
    categoryPicks: { typography: '', layout: '', components: '', material: '', effects: '', sound: '', copyVoice: '', accessibility: '', libraries: '' },
    categoryCustom: {},
    categoryLocks: [],
    categoryBans: {},
    excludedTraits: [],
    templateName: '',
    colorSource: 'aesthetic',
    colorSourceLabel: `${card.name} palette`,
  };
}

export function loadState(recommendedId: string, ideaKey?: string): FlowState {
  const base = starterState(recommendedId);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...base, ...(ideaKey ? { ideaKey } : {}) };
    const saved = JSON.parse(raw) as Partial<FlowState>;
    if (!saved || typeof saved !== 'object') return { ...base, ...(ideaKey ? { ideaKey } : {}) };
    // A new idea starts fresh: it keeps the calm fade default motion instead of the last idea's motion.
    if (ideaKey && saved.ideaKey && saved.ideaKey !== ideaKey) return { ...base, ideaKey };
    return {
      ...base,
      ...saved,
      ...(ideaKey ? { ideaKey } : {}),
      colors: { ...base.colors, ...(saved.colors ?? {}) },
      categoryPicks: { ...base.categoryPicks, ...(saved.categoryPicks ?? {}) },
      categoryCustom: { ...(saved.categoryCustom ?? {}) },
      categoryBans: { ...(saved.categoryBans ?? {}) },
      lockedRoles: Array.isArray(saved.lockedRoles) ? saved.lockedRoles.filter((role) => PRIMARY_ROLES.some((item) => item.role === role)) : [],
      selectedAestheticId: aestheticById(saved.selectedAestheticId ?? base.selectedAestheticId).id,
    };
  } catch {
    return base;
  }
}

export const PREVIEW_STATES = [
  { id: 'default', label: 'Ready' },
  { id: 'empty', label: 'Empty' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Error' },
  { id: 'success', label: 'Success' },
] as const;

export type PreviewState = (typeof PREVIEW_STATES)[number]['id'];

export const ALL_OPTIONS = buildAllCurrentOptions();

export function optionFor(id: string): CategoryChoice | undefined {
  const found = ALL_OPTIONS.find((item) => item.id === id);
  if (!found) return undefined;
  return { id: found.id, name: found.name, category: found.category, trait: found.distinctTrait, plainEffect: found.plainEffect, tokens: found.tokens ?? [] };
}


export function buildPatch(state: FlowState): DesignFlowPatch {
  const card = aestheticById(state.selectedAestheticId);
  const motion = motionById(state.motionId);
  const imagery = imageryById(state.imageryId);
  const librarySelections: DesignLibrarySelection[] = [];
  librarySelections.push({ id: card.canonicalOptionId, name: card.name, category: 'aesthetics', trait: card.traitToAdapt, locked: true });
  librarySelections.push({
    id: motion.libraryOptionId,
    name: motion.name,
    category: 'motion',
    trait: `${motion.name} at ${state.motionIntensity}%${state.reducedMotion ? ' (reduced motion equivalent)' : ''}: ${motionCompilerTokens(motion, state.motionIntensity, state.reducedMotion).join('; ')}. Used for ${motion.whereUsed}. Banned: ${motion.banned}.`,
    locked: true,
    overrideTokens: motionCompilerTokens(motion, state.motionIntensity, state.reducedMotion),
  });
  for (const category of FINE_TUNE_CATEGORIES) {
    const id = state.categoryPicks[category.key];
    if (!id) continue;
    const option = optionFor(id);
    if (!option) continue;
    librarySelections.push({ id: option.id, name: option.name, category: option.category, trait: option.trait, locked: state.categoryLocks.includes(category.key) });
  }
  const referenceSelections = [{ id: card.referenceId, role: state.referenceRole === 'reject' ? 'reject' : state.referenceRole }];
  const customValues: Array<{ axis: string; value: string; provenance: string }> = [
    { axis: 'aesthetic-world', value: `${card.name} (from real reference ${card.referenceId}, ${card.sourceFamily}, ${card.rightsTier === 'exportable' ? 'open licence, exportable' : 'inspiration only, never exported'})`, provenance: 'reference-led' },
    { axis: 'motion', value: `${motion.name} at ${state.motionIntensity}%${state.reducedMotion ? ', reduced motion equivalent' : ''}`, provenance: 'user-edit' },
    { axis: 'imagery', value: `${imagery.name} (${imagery.id}; ${imagery.licence})`, provenance: 'user-edit' },
    { axis: 'palette-provenance', value: `${state.colorSourceLabel}${state.templateName ? ` template "${state.templateName}"` : ''}; locked roles: ${state.lockedRoles.join(', ') || 'none'}`, provenance: state.colorSource === 'preset' ? 'preset' : state.colorSource === 'template' ? 'custom' : 'user-edit' },
  ];
  const lockedRolesText = state.lockedRoles.join(', ') || 'none';
  customValues.push({ axis: 'palette-locks', value: lockedRolesText, provenance: 'user-edit' });
  for (const [role, hex] of Object.entries(state.colors)) customValues.push({ axis: `colour-${role}`, value: hex, provenance: state.colorSource === 'aesthetic' || state.colorSource === 'preset' ? 'preset' : 'user-edit' });
  if (state.templateName) customValues.push({ axis: 'color-template', value: `"${state.templateName}"`, provenance: 'custom' });
  const customText = Object.values(state.categoryCustom).filter(Boolean);
  for (const [category, text] of Object.entries(state.categoryCustom)) {
    if (text && text.trim()) customValues.push({ axis: category, value: text.trim(), provenance: 'custom' });
  }
  for (const [category, bans] of Object.entries(state.categoryBans)) {
    if (bans.length) customValues.push({ axis: `${category}-ban`, value: bans.join(' | '), provenance: 'user-edit' });
  }
  if (state.excludedTraits.length) customValues.push({ axis: 'reject', value: state.excludedTraits.join(' | '), provenance: 'user-edit' });
  for (const category of FINE_TUNE_CATEGORIES) {
    const pick = state.categoryPicks[category.key];
    const option = pick ? optionFor(pick) : undefined;
    if (option) customValues.push({ axis: category.key, value: `${option.name} (${option.id})${state.categoryLocks.includes(category.key) ? ' [locked]' : ''}`, provenance: state.categoryLocks.includes(category.key) ? 'user-edit' : 'library' });
  }
  const influences = [
    { name: card.name, weight: 0.65 },
    { name: motion.name, weight: 0.2 },
    { name: state.templateName || 'Five-color scheme', weight: 0.15 },
  ];
  const crafted = state.lockedRoles.length > 0 || state.templateName.length > 0 || state.categoryLocks.length > 0 || customText.length > 0 || state.excludedTraits.length > 0 || state.rejectedAesthetics.length > 0 || state.motionRejected.length > 0;
  const rejectedChoices = [
    ...state.rejectedAesthetics.map((id) => aestheticById(id).name),
    ...state.motionRejected.map((id) => motionById(id).name),
    ...state.excludedTraits,
  ].filter((name, index, list) => name && list.indexOf(name) === index);
  const customComposition: NonNullable<CompileInput['customComposition']> = {
    origin: 'reference-led',
    creationPath: crafted ? 'reference-led + hand-edited' : 'reference-led',
    influences,
    referenceTraitAssignments: [{ referenceId: card.referenceId, role: state.referenceRole, fields: state.referenceRole === 'accent' ? ['colour'] : state.referenceRole === 'reject' ? ['reject'] : ['colour', 'layout', 'mood'] }],
    customValues,
    ...(rejectedChoices.length ? { rejectedChoices } : {}),
    closestStartingPoint: `${card.name} is a starting point only; the selection is composed, not forced to a preset.`,
    novelComposition: crafted,
    ...(state.templateName ? { customAestheticId: `yours-template:${state.templateName}` } : {}),
    provenance: [
      'design-flow',
      `reference:${card.referenceId}:${state.referenceRole}`,
      `motion:${motion.id}:${state.reducedMotion ? 'reduced' : 'full'}`,
      `palette:${state.colorSource}`,
      ...(state.templateName ? [`template:${state.templateName}`] : []),
    ],
  };
  const paletteMode = state.colorSource === 'preset' ? 'preset' : state.colorSource === 'aesthetic' ? 'preset' : state.colorSource === 'template' ? 'custom' : state.colorSource === 'harmony' ? 'harmony' : state.colorSource === 'describe' ? 'describe' : state.colorSource === 'extract' ? 'extract' : 'custom';
  const palette: AppliedPalette = {
    colors: { ...state.colors },
    label: state.templateName ? `${state.templateName} (Yours)` : state.colorSourceLabel,
    mode: paletteMode,
    harmony: state.colorSource === 'harmony' ? state.harmonyMode : undefined,
    lockedRoles: state.lockedRoles as PaletteRole[],
  };
  return { librarySelections, referenceSelections, palette, customComposition };
}

