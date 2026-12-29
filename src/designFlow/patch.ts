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
import { softwareById, type SoftwareReference } from './software.ts';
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
  /** Two equal paths. From scratch never forces a preset world or reference. */
  fromScratch: boolean;
  /** True once the user picks a world by hand; a scratch start begins false. */
  scratchWorldChosen: boolean;
  /** Separate design-lane (software/interface) reference, combinable with the inspiration card. */
  designReferenceId: string;
  designReferenceRole: 'base' | 'accent' | 'reject' | 'blank';
  /** True once the user picked or changed the main software reference by hand. */
  softwareChosen?: boolean;
  softwareLocked?: boolean;
  softwareRejected?: string[];
  rejectedAesthetics: string[];
  likedAesthetics: string[];
  lessAesthetics: string[];
  referenceRole: 'base' | 'accent' | 'reject' | 'blank';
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
/** The main suggestion is a recovered software reference. It never sets colours or mood. */
export const DESIGN_REFERENCE_DEFAULT = 'software:apple-music';

/** Choose the main software reference. Keeps palette, typography, material, motion, locks and supplements. */
export function chooseSoftwareState(prev: FlowState, next: SoftwareReference): FlowState {
  return { ...prev, designReferenceId: next.id, designReferenceRole: 'base', softwareChosen: true, softwareRejected: (prev.softwareRejected ?? []).filter((id) => id !== next.id) };
}

/** Choose the software reference role: base, accent, or reject. Never touches colours or other axes. */
export function setSoftwareRoleState(prev: FlowState, id: string, role: 'base' | 'accent' | 'reject' | 'blank'): FlowState {
  const item = softwareById(id);
  if (role === 'reject') return { ...prev, softwareRejected: [...new Set([...(prev.softwareRejected ?? []), item.id])], excludedTraits: [...new Set([...prev.excludedTraits, item.name])] };
  return { ...prev, designReferenceId: item.id, designReferenceRole: role, softwareChosen: true, softwareRejected: (prev.softwareRejected ?? []).filter((x) => x !== item.id) };
}

/** Choosing a style keeps its style traits only. It never overwrites a palette the user owns. */
export function chooseAestheticState(prev: FlowState, nextCard: { id: string; name: string; baseColors: PaletteColors; imageryId: string }): FlowState {
  const previousCard = aestheticById(prev.selectedAestheticId);
  const paletteUntouched = prev.colorSource === 'aesthetic' && prev.lockedRoles.length === 0 && !prev.templateName && !prev.fromScratch;
  return {
    ...prev,
    selectedAestheticId: nextCard.id,
    scratchWorldChosen: true,
    rejectedAesthetics: prev.rejectedAesthetics.filter((id) => id !== nextCard.id),
    imageryId: prev.imageryId === previousCard.imageryId || paletteUntouched ? nextCard.imageryId : prev.imageryId,
    ...(paletteUntouched ? { colors: { ...nextCard.baseColors }, colorSource: 'aesthetic' as const, colorSourceLabel: `${nextCard.name} palette` } : {}),
  };
}

/** From scratch: no preset world is selected or compiled, but every lock, reject and custom value stays. */
export function startScratchState(prev: FlowState): FlowState {
  return {
    ...prev,
    fromScratch: true,
    scratchWorldChosen: false,
    referenceRole: prev.referenceRole === 'base' ? 'blank' : prev.referenceRole,
    designReferenceRole: 'blank',
    softwareChosen: false,
    colorSource: prev.colorSource === 'aesthetic' ? 'custom' : prev.colorSource,
    colorSourceLabel: prev.colorSource === 'aesthetic' ? 'Carried over colors, edit freely' : prev.colorSourceLabel,
  };
}

/** Back to the recommended path without losing any selection, lock, reject or custom value. */
export function useRecommendedState(prev: FlowState, recommendedId: string, topSoftwareId?: string): FlowState {
  const card = aestheticById(recommendedId);
  return {
    ...prev,
    fromScratch: false,
    scratchWorldChosen: true,
    selectedAestheticId: prev.scratchWorldChosen ? prev.selectedAestheticId : card.id,
    referenceRole: prev.referenceRole === 'blank' ? 'base' : prev.referenceRole,
    designReferenceRole: prev.designReferenceRole === 'blank' ? 'base' : prev.designReferenceRole,
    designReferenceId: !prev.softwareChosen && topSoftwareId ? topSoftwareId : prev.designReferenceId,
  };
}

/** Optional starting template: take the recommended five colours, but keep locked roles. */
export function applyRecommendedColors(prev: FlowState, card: { name: string; baseColors: PaletteColors }): FlowState {
  const colors = { ...card.baseColors };
  for (const role of prev.lockedRoles) colors[role] = prev.colors[role];
  return { ...prev, colors, colorSource: 'aesthetic', colorSourceLabel: `${card.name} colors (recommended)`, templateName: '' };
}

function starterState(recommendedId: string): FlowState {
  const card = aestheticById(recommendedId);
  return {
    selectedAestheticId: card.id,
    fromScratch: false,
    scratchWorldChosen: true,
    designReferenceId: '',
    designReferenceRole: 'base',
    softwareChosen: false,
    softwareLocked: false,
    softwareRejected: [],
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
      fromScratch: Boolean(saved.fromScratch),
      scratchWorldChosen: saved.scratchWorldChosen !== false,
      designReferenceId: typeof saved.designReferenceId === 'string' && saved.designReferenceId.startsWith('software:') ? saved.designReferenceId : base.designReferenceId,
      designReferenceRole: saved.designReferenceRole ?? base.designReferenceRole,
      softwareChosen: Boolean(saved.softwareChosen),
      softwareLocked: Boolean(saved.softwareLocked),
      softwareRejected: Array.isArray(saved.softwareRejected) ? saved.softwareRejected : [],
      referenceRole: saved.referenceRole ?? base.referenceRole,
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
  const designRef = softwareById(state.designReferenceId);
  const softwareActive = state.designReferenceRole !== 'blank' && (!state.fromScratch || state.softwareChosen || state.scratchWorldChosen);
  const presetWorld = !state.fromScratch || state.scratchWorldChosen;
  const librarySelections: DesignLibrarySelection[] = [];
  // From scratch compiles no preset aesthetic unless the user picks one by hand.
  if (presetWorld) librarySelections.push({ id: card.canonicalOptionId, name: card.name, category: 'aesthetics', trait: card.traitToAdapt, locked: true });
  librarySelections.push({
    id: motion.libraryOptionId,
    name: motion.name,
    category: 'motion',
    trait: `${motion.name} at ${state.motionIntensity}%${state.reducedMotion ? ' (reduced motion equivalent)' : ''}: ${motionCompilerTokens(motion, state.motionIntensity, state.reducedMotion).join('; ')}. Used for ${motion.whereUsed}. Motion only: type, layout, material and colours stay as chosen. Banned: ${motion.banned}.`,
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
  // Reference lanes stay apart. Base takes style/interface traits only, never colour.
  const refAssignments: Array<{ referenceId: string; role: string; fields: string[] }> = [];
  const referenceSelections: Array<{ id: string; role: string }> = [];
  const laneTraits = (laneCard: typeof card) => laneCard.lane === 'design'
    ? ['layout', 'navigation', 'density', 'components', 'interaction', 'motion feel']
    : ['mood', 'texture', 'composition', 'brushwork', 'type feel', 'material feel'];
  if (presetWorld && state.referenceRole !== 'blank') {
    const fields = state.referenceRole === 'reject' ? ['reject'] : state.referenceRole === 'accent' ? (card.lane === 'design' ? ['component shape'] : ['colour as accent only']) : laneTraits(card);
    referenceSelections.push({ id: card.referenceId, role: state.referenceRole });
    refAssignments.push({ referenceId: card.referenceId, role: state.referenceRole, fields });
  }
  if (softwareActive) {
    const fields = state.designReferenceRole === 'reject' ? ['reject'] : state.designReferenceRole === 'accent' ? ['component shape'] : ['layout', 'navigation', 'density', 'components'];
    referenceSelections.push({ id: designRef.referenceId, role: state.designReferenceRole });
    refAssignments.push({ referenceId: designRef.referenceId, role: state.designReferenceRole, fields });
  }
  const paletteUserOwned = state.colorSource !== 'aesthetic' || state.lockedRoles.length > 0 || Boolean(state.templateName) || state.fromScratch;
  const customValues: Array<{ axis: string; value: string; provenance: string }> = [
    { axis: 'software-main', value: softwareActive ? `${designRef.name} (${designRef.referenceId}; ${designRef.company}; ${designRef.widthLabel}; inspiration only, exportable false). Character: ${designRef.traitRole}. Source: software main suggestion.` : 'None chosen. No software reference is forced in from-scratch.', provenance: softwareActive ? 'software-main' : 'user-edit' },
    { axis: 'aesthetic-world', value: presetWorld ? `${card.name} (from real reference ${card.referenceId}, ${card.sourceFamily}, ${card.rightsTier === 'exportable' ? 'open licence, exportable' : 'inspiration only, never exported'})` : 'From scratch: no preset world chosen; every part picked by the user', provenance: presetWorld ? 'reference-led' : 'user-edit' },
    { axis: 'style-traits', value: presetWorld && state.referenceRole !== 'blank' ? `${card.name}: style traits only, no colours. Source: artistic supplement.` : 'None chosen. The supplement is optional.', provenance: presetWorld && state.referenceRole !== 'blank' ? 'supplement' : 'user-edit' },
    { axis: 'specific-choices', value: `Source: user choices. Colours: ${state.colorSourceLabel}; motion: ${motion.name}; picture: ${imagery.name}; type/layout/material/effects: ${FINE_TUNE_CATEGORIES.filter((c) => state.categoryPicks[c.key] || state.categoryCustom[c.key]).map((c) => c.label).join(', ') || 'defaults or blank'}.`, provenance: 'user-edit' },
    { axis: 'motion', value: `${motion.name} at ${state.motionIntensity}%${state.reducedMotion ? ', reduced motion equivalent' : ''}. Motion only.`, provenance: 'user-edit' },
    { axis: 'imagery', value: `${imagery.name} (${imagery.id}; ${imagery.licence})`, provenance: 'user-edit' },
    { axis: 'palette-provenance', value: `${state.colorSourceLabel}${state.templateName ? ` template \"${state.templateName}\"` : ''}; locked roles: ${state.lockedRoles.join(', ') || 'none'}; ${paletteUserOwned ? 'colours are the user\'s own, style adds none' : 'optional recommended starting template, not forced'}`, provenance: state.colorSource === 'preset' ? 'preset' : state.colorSource === 'template' ? 'custom' : 'user-edit' },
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
  const supplementActive = presetWorld && state.referenceRole !== 'blank';
  const influences = softwareActive
    ? [{ name: designRef.name, weight: 0.4 }, ...(supplementActive ? [{ name: card.name, weight: 0.25 }] : []), { name: motion.name, weight: 0.2 }, { name: state.templateName || 'Five-color scheme', weight: supplementActive ? 0.15 : 0.4 }]
    : state.fromScratch && !state.scratchWorldChosen
      ? [{ name: 'Your own choices from scratch', weight: 0.65 }, { name: motion.name, weight: 0.2 }, { name: state.templateName || 'Your colour scheme', weight: 0.15 }]
      : [{ name: card.name, weight: 0.65 }, { name: motion.name, weight: 0.2 }, { name: state.templateName || 'Five-color scheme', weight: 0.15 }];
  const crafted = state.fromScratch || state.lockedRoles.length > 0 || state.templateName.length > 0 || state.categoryLocks.length > 0 || customText.length > 0 || state.excludedTraits.length > 0 || state.rejectedAesthetics.length > 0 || state.motionRejected.length > 0;
  const rejectedChoices = [
    ...(state.softwareRejected ?? []).map((id) => softwareById(id).name),
    ...state.rejectedAesthetics.map((id) => aestheticById(id).name),
    ...state.motionRejected.map((id) => motionById(id).name),
    ...state.excludedTraits,
  ].filter((name, index, list) => name && list.indexOf(name) === index);
  const customComposition: NonNullable<CompileInput['customComposition']> = {
    origin: state.fromScratch ? 'from-scratch' : 'reference-led',
    creationPath: state.fromScratch ? (crafted ? 'from-scratch + hand-edited' : 'from-scratch') : crafted ? 'reference-led + hand-edited' : 'reference-led',
    influences,
    referenceTraitAssignments: refAssignments,
    customValues,
    ...(rejectedChoices.length ? { rejectedChoices } : {}),
    closestStartingPoint: presetWorld
      ? `${card.name} is a closest starting point only; style traits only, colours and other parts stay as chosen.`
      : 'No preset: composed from your own choices. Nothing was snapped to a preset.',
    novelComposition: crafted || !presetWorld,
    ...(state.templateName ? { customAestheticId: `yours-template:${state.templateName}` } : {}),
    provenance: [
      'design-flow',
      `path:${state.fromScratch ? 'from-scratch' : 'recommended'}`,
      ...(softwareActive ? [`software-main:${designRef.slug}:${state.designReferenceRole}`] : []),
      ...(supplementActive ? [`artistic-supplement:${card.id}:${state.referenceRole}`] : []),
      ...(referenceSelections.map((refSel) => `reference:${refSel.id}:${refSel.role}`)),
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

