// R2-05 locked-axis compiler. A locked pick replaces its default role, merges by a named
// rule, or records a conflict in readback with a revert path. Unselected options never leak.
import type { ConflictRecord, DesignGraph, DesignLibrarySelection, LockedAxisApplication, LockedCopyVoice } from './types.ts';
import type { DesignOption } from '../designLibrary/schema.ts';
import { findOption, typographySpecimen } from '../designLibrary/slice2.ts';
import { buildPaletteOptions } from '../designLibrary/slice4Palettes.ts';
import { buildReferenceOptions } from '../designLibrary/slice3References.ts';
import { buildSlice6Options } from '../designLibrary/slice6Library.ts';

/** Find any current library option (Slice 2 plus palette, reference and Slice 6 records). */
function findAnyOption(id: string): DesignOption | undefined {
  return findOption(id)
    ?? buildPaletteOptions().find((option) => option.id === id)
    ?? buildReferenceOptions().find((option) => option.id === id)
    ?? buildSlice6Options().find((option) => option.id === id);
}

const CATEGORY_LABEL: Record<string, string> = {
  typography: 'typography',
  layouts: 'layout',
  materials: 'material',
  motion: 'motion',
  effects: 'effects',
  sound: 'sound',
  copyVoices: 'copy voice',
  accessibility: 'accessibility',
  libraries: 'library card',
};

function tokenValue(option: DesignOption, key: string): string {
  const match = option.tokens.find((token) => new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`, 'i').test(token));
  return match ? match.replace(/^[^:]+:\s*/, '').trim() : '';
}

function tokensOf(option: DesignOption): string {
  return option.tokens.join('; ');
}

function copyVoiceOf(option: DesignOption): LockedCopyVoice {
  const maxWordsToken = tokenValue(option, 'max words');
  return {
    id: option.id,
    name: option.name,
    headline: tokenValue(option, 'headline') || option.plainEffect,
    button: tokenValue(option, 'button') || 'Continue',
    error: tokenValue(option, 'error') || 'Something went wrong. Try again.',
    maxWords: Number(maxWordsToken.match(/\d+/)?.[0] ?? 12),
    rules: tokenValue(option, 'rules') || option.distinctTrait,
    source: 'locked-library',
  };
}

/** Apply locked library selections to a compiled design. Pure; returns a new design. */
export function applyLockedLibrarySelections(
  design: DesignGraph,
  selections: DesignLibrarySelection[],
): { design: DesignGraph; applied: LockedAxisApplication[]; conflicts: ConflictRecord[] } {
  const applied: LockedAxisApplication[] = [];
  const conflicts: ConflictRecord[] = [];
  const locked = selections.filter((item) => item && item.locked && typeof item.id === 'string');
  const byAxis = new Map<string, DesignLibrarySelection>();
  let next: DesignGraph = {
    ...design,
    typography: [...design.typography],
    layout: [...design.layout],
    material: [...design.material],
    motion: [...design.motion],
    effects: [...design.effects],
    sound: [...design.sound],
    accessibility: [...design.accessibility],
    librarySelections: [...(design.librarySelections ?? [])],
    provenance: [...design.provenance],
    conflicts: [...design.conflicts],
  };

  for (const selection of locked) {
    const option = findAnyOption(selection.id);
    if (!option) {
      conflicts.push({
        id: `locked-axis:${selection.category}:${selection.id}:unknown`,
        topic: `Locked ${CATEGORY_LABEL[selection.category] ?? selection.category} pick is not in the current library`,
        winner: 'library-revert',
        loser: selection.id,
        resolution: `Revert: ${selection.name || selection.id} is not a known library option, so the compiled default stays in place. Remove the lock and pick again.`,
        resolved: true,
      });
      continue;
    }
    const category = option.category;
    const displayName = selection.name?.trim() || option.name;
    const axis = CATEGORY_LABEL[category] ?? category;
    const prior = byAxis.get(category);
    let mode: LockedAxisApplication['mode'] = category === 'libraries' ? 'merge' : 'replace';
    let rule = `replace:locked-${axis}`;

    if (prior && prior.id !== option.id) {
      mode = 'conflict';
      rule = `conflict:winner-replaces-loser(${prior.id})`;
      conflicts.push({
        id: `locked-axis:${category}:${prior.id}:${option.id}`,
        topic: `Two locked ${axis} picks fight for the same axis: ${prior.name} versus ${displayName}`,
        winner: `${option.id} (${displayName})`,
        loser: `${prior.id} (${prior.name})`,
        resolution: `Winner replaces loser: ${displayName} is the newer locked pick and now controls the ${axis} axis. Revert by unlocking ${displayName}, which restores ${prior.name}.`,
        resolved: true,
      });
    }
    byAxis.set(category, { id: option.id, name: displayName, category, trait: option.distinctTrait, locked: true });
    applied.push({ category, id: option.id, name: displayName, mode, rule });

    if (category === 'typography') {
      const specimen = typographySpecimen(option.id);
      if (specimen) {
        next = {
          ...next,
          typography: [
            { role: 'Display', font: specimen.displayFont, licence: specimen.licence, usage: `Display headings at ${specimen.displaySizePx}px/1.08 with letter-spacing ${specimen.letterSpacing}.`, fallback: specimen.displayStack },
            { role: 'Body', font: specimen.bodyFont, licence: specimen.licence, usage: `Body copy at ${specimen.bodySizePx}px/${specimen.lineHeight}; numeric: ${specimen.numeric}.`, fallback: specimen.bodyStack },
            { role: 'Label', font: specimen.labelFont, licence: specimen.licence, usage: `Labels and counts at ${specimen.labelSizePx}px/1.2 with letter-spacing ${specimen.letterSpacing}.`, fallback: specimen.labelStack },
          ],
        };
        rule = 'replace:typography-specimen';
      } else {
        rule = `replace:typography-trait(${option.id})`;
        next = {
          ...next,
          typography: [
            { role: 'Display', font: option.name, licence: option.rights.licence, usage: option.distinctTrait, fallback: 'system-ui, sans-serif' },
            ...next.typography.slice(1),
          ],
        };
      }
    } else if (category === 'layouts') {
      const structure = tokenValue(option, 'structure');
      const grid = tokenValue(option, 'grid-template-columns');
      next = {
        ...next,
        layout: [`${option.name}: ${option.plainEffect}`, `${structure || 'structure'}: ${tokensOf(option)}${grid ? ` | columns: ${grid}` : ''}`],
      };
    } else if (category === 'materials') {
      next = {
        ...next,
        material: [`${option.name}: ${option.distinctTrait}`, ...option.tokens],
      };
    } else if (category === 'motion') {
      const override = selection.overrideTokens?.length ? selection.overrideTokens : null;
      const pickToken = (key: string) => (override ? override.find((line) => line.toLowerCase().startsWith(`${key.toLowerCase()}:`))?.slice(line_of(key)).trim() ?? '' : tokenValue(option, key));
      function line_of(key: string) { return key.length + 1; }
      const duration = pickToken('duration');
      const easing = pickToken('easing');
      const property = pickToken('property');
      const reduced = pickToken('reduced-motion');
      next = {
        ...next,
        motion: [`${displayName}: ${duration || '0ms'} ${easing || 'linear'} on ${property || 'all'}; reduced-motion: ${reduced || 'none'}. ${option.distinctTrait}`, ...(override ?? option.tokens)],
      };
    } else if (category === 'effects') {
      next = {
        ...next,
        effects: [`${option.name}: ${option.plainEffect}`, ...option.tokens],
      };
    } else if (category === 'sound') {
      next = {
        ...next,
        sound: [`${option.name}: ${option.distinctTrait}`, ...option.tokens],
      };
    } else if (category === 'copyVoices') {
      next = {
        ...next,
        copyVoice: copyVoiceOf(option),
      };
    } else if (category === 'accessibility') {
      next = {
        ...next,
        accessibility: [`${option.name}: ${option.accessibility} ${option.distinctTrait}`, ...option.tokens],
      };
    } else if (category === 'libraries') {
      rule = 'merge:library-integration-card';
      const card = { id: option.id, name: option.name, category, trait: option.distinctTrait, locked: true };
      next = {
        ...next,
        librarySelections: [...(next.librarySelections ?? []).filter((item) => item.id !== option.id), card],
        provenance: [...next.provenance.filter((item) => item.id !== option.id), { id: option.id, label: category, source: 'user-edit' as const, detail: option.name }],
      };
    } else if (category === 'palettes') {
      rule = 'replace:palette-tokens';
      const pairs = option.tokens.flatMap((token) => {
        const match = token.match(/^([a-z]+):\s*(#[0-9a-fA-F]{6})$/);
        return match ? [{ name: match[1]!, hex: match[2]!.toUpperCase() }] : [];
      });
      next = {
        ...next,
        paletteName: option.name,
        tokens: next.tokens.map((token) => {
          const pair = pairs.find((item) => item.name === token.name);
          return pair ? { ...token, hex: pair.hex } : token;
        }),
        rendering: [...next.rendering, `Palette selection: ${option.name} (${option.id}) — ${option.distinctTrait}`],
      };
    } else if (category === 'aesthetics') {
      rule = 'replace:aesthetic-direction';
      next = {
        ...next,
        aestheticName: displayName,
        aestheticSummary: option.plainEffect,
        rendering: [...next.rendering, `Aesthetic selection: ${displayName} (${option.id}) — ${option.distinctTrait}`],
      };
    } else if (category === 'references') {
      rule = 'replace:reference-selection';
      const reference = { id: option.id, name: option.name, role: 'selected Pro reference', exportable: option.rights.exportable, rightsClass: option.rights.status };
      next = {
        ...next,
        referenceSelections: [...(next.referenceSelections ?? []).filter((item) => item.id !== option.id), reference],
        rendering: [...next.rendering, `Reference pack selection: ${option.name} (${option.id}; ${option.rights.status}; ${option.rights.exportable ? 'exportable' : 'inspiration only'})`],
      };
    } else if (category === 'components') {
      rule = 'replace:component-recipe';
      next = {
        ...next,
        layout: [...next.layout, `Components: ${option.name} (${option.id}) — ${option.distinctTrait}`],
        rendering: [...next.rendering, `Component recipe: ${option.name} (${option.id})`],
      };
    } else if (category === 'imagery') {
      rule = 'replace:imagery-style';
      next = {
        ...next,
        assetPipeline: [...next.assetPipeline, `Imagery: ${option.name} (${option.id}) — ${option.distinctTrait}`],
        rendering: [...next.rendering, `Imagery style: ${option.name} (${option.id})`],
      };
    } else {
      // Unknown locked category: never append silently; surface a revertable conflict.
      mode = 'conflict';
      rule = `conflict:unsupported-locked-axis(${category})`;
      conflicts.push({
        id: `locked-axis:${category}:${option.id}:unsupported`,
        topic: `Locked ${category} pick cannot be applied automatically`,
        winner: 'library-revert',
        loser: option.id,
        resolution: `Revert: ${option.name} stays visible in selections, but no named merge rule exists for ${category}. Unlock it or add a rule.`,
        resolved: true,
      });
    }
  }

  next = {
    ...next,
    lockedAxes: applied,
    conflicts: [...next.conflicts, ...conflicts],
    provenance: [
      ...next.provenance,
      ...applied.map((item) => ({ id: item.id, label: item.category, source: 'user-edit' as const, detail: `locked axis (${item.mode}): ${item.rule}` })),
    ],
  };
  return { design: next, applied, conflicts };
}

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const item of value) collectStrings(item, out);
  else if (value && typeof value === 'object') for (const item of Object.values(value as Record<string, unknown>)) collectStrings(item, out);
  return out;
}

/** Return any unselected library option id or name that appears in compiled outputs or design state. */
export function unselectedLibraryLeakage(graph: unknown, options: DesignOption[]): string[] {
  const source = graph as { design?: DesignGraph; outputs?: Record<string, string> } | null;
  const selected = new Set<string>();
  for (const item of source?.design?.librarySelections ?? []) selected.add(item.id);
  for (const item of source?.design?.lockedAxes ?? []) selected.add(item.id);
  // Ranking candidates in INFERENCE.json are allowed to name unselected options; only
  // compiled design fields and the four rendered documents are leakage surfaces.
  const { inferenceJson: _inferenceJson, ...documentOutputs } = source?.outputs ?? {};
  const sourceInput = (graph as { sourceInput?: unknown } | null)?.sourceInput;
  const echoTexts = collectStrings(sourceInput ?? {}).map((text) => text.toLowerCase()).filter((text) => text.length >= 4).sort((a, b) => b.length - a.length);
  let haystack = [
    ...collectStrings(documentOutputs),
    ...collectStrings({
      typography: source?.design?.typography,
      layout: source?.design?.layout,
      material: source?.design?.material,
      motion: source?.design?.motion,
      effects: source?.design?.effects,
      sound: source?.design?.sound,
      accessibility: source?.design?.accessibility,
      copyVoice: source?.design?.copyVoice,
      librarySelections: source?.design?.librarySelections,
      lockedAxes: source?.design?.lockedAxes,
    }),
  ].join('\n').toLowerCase();
  // User echo (the brief and answers) can contain an option name as ordinary words.
  for (const echo of echoTexts) haystack = haystack.split(echo).join(' ');
  // Base style-pack prose can share a name with a library option (for example a ruled material).
  const baseState = collectStrings({
    typography: source?.design?.typography,
    layout: source?.design?.layout,
    material: source?.design?.material,
    motion: source?.design?.motion,
    effects: source?.design?.effects,
    sound: source?.design?.sound,
    accessibility: source?.design?.accessibility,
  }).join('\n').toLowerCase();
  const leaks: string[] = [];
  for (const option of options) {
    if (selected.has(option.id)) continue;
    // Shipped style-pack aesthetics are named by the base style pack origin, not by a library pick.
    if (option.category === 'aesthetics' && option.sourceKind === 'style-pack') continue;
    if (option.id.length >= 6 && haystack.includes(option.id.toLowerCase())) leaks.push(`${option.id}: unselected id leaked`);
    const name = option.name.trim();
    const lowerName = name.toLowerCase();
    if (name.length >= 8 && haystack.includes(lowerName) && !baseState.includes(lowerName)) leaks.push(`${option.id}: unselected name "${name}" leaked`);
  }
  return leaks;
}
