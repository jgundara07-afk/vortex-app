import { REFERENCES } from '../content/references.ts';
import type { ReferenceDef } from '../content/references.ts';

export const REFERENCE_IDS = REFERENCES.map((ref) => ref.id);

export function referenceById(id: string): ReferenceDef {
  return REFERENCES.find((ref) => ref.id === id) ?? REFERENCES[0];
}

export interface LiveTokens {
  referenceId: string;
  name: string;
  accentFrom: string | null;
  ground: string;
  surface: string;
  ink: string;
  soft: string;
  accent: string;
  line: string;
  radius: number;
  spacing: number;
  buttonHeight: number;
  displayPx: number;
  titlePx: number;
  phoneDisplayPx: number;
  bodyPx: number;
  phoneBodyPx: number;
  typeDisplay: string;
  typeText: string;
  typeLabel: string;
  grain: string;
  textureRule: string;
  never: string[];
}

/**
 * Resolves the picked reference into live tokens.
 * "Accent from" mixes one accent from a second reference without changing anything else.
 */
export function resolveTokens(referenceId: string, accentFrom: string | null = null): LiveTokens {
  const base = referenceById(referenceId);
  const accent = accentFrom && accentFrom !== base.id ? referenceById(accentFrom) : null;
  return {
    referenceId: base.id,
    name: base.name,
    accentFrom: accent ? accent.id : null,
    ground: base.palette.ground,
    surface: base.palette.surface,
    ink: base.palette.ink,
    soft: base.palette.soft,
    accent: accent ? accent.palette.accent : base.palette.accent,
    line: base.palette.line,
    radius: base.shape.radius,
    spacing: base.shape.base,
    buttonHeight: base.shape.buttonHeight,
    displayPx: base.type.displayPx,
    titlePx: base.type.titlePx,
    phoneDisplayPx: base.type.phoneDisplayPx,
    bodyPx: base.type.bodyPx,
    phoneBodyPx: base.type.phoneBodyPx,
    typeDisplay: base.type.display,
    typeText: base.type.text,
    typeLabel: base.type.label,
    grain: base.grain,
    textureRule: base.textureRule,
    never: base.never,
  };
}

/** A short list of what the build must never look like. */
export function tokenFences(tokens: LiveTokens): string[] {
  return [
    `Use only these colours: ground ${tokens.ground}, surface ${tokens.surface}, ink ${tokens.ink}, soft ${tokens.soft}, accent ${tokens.accent}, line ${tokens.line}.`,
    `Headlines ${tokens.displayPx}px (${tokens.phoneDisplayPx}px on a phone), body ${tokens.bodyPx}px (${tokens.phoneBodyPx}px on a phone).`,
    `${tokens.radius}px corners, ${tokens.spacing}px spacing base, buttons ${tokens.buttonHeight}px tall.`,
    tokens.textureRule,
    ...tokens.never.map((rule) => `Never: ${rule}.`),
    'Never: gradients, glow, glass blur, emoji icons.',
  ];
}

/** One-line summary for the Look screen when tokens change live. */
export function tokenSummary(tokens: LiveTokens): string {
  const accentLine = tokens.accentFrom ? `accent from ${referenceById(tokens.accentFrom).name}` : 'own accent';
  return `${tokens.name} · ${accentLine} · ${tokens.accent}`;
}
