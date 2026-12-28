/**
 * Point annotate: a circle on the app screenshot becomes a plain note.
 * An element name is used only when a real element box covers the circle.
 * Otherwise the note says plainly that no named part is known there and keeps the circle as a spot.
 */

export interface AppElement {
  role: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AppShot {
  ok: boolean;
  image: string;
  width: number;
  height: number;
  elements: AppElement[];
  /** True when the element boxes come from the app's own page. */
  mapped: boolean;
  source: string;
  error?: string;
}

export interface PartDescription {
  mapped: boolean;
  /** Plain name of the part, e.g. the "Add music" button. Empty when unmapped. */
  label: string;
  /** Plain place on the screen, e.g. "in the top right". */
  spot: string;
}

export interface AnnotateResult extends PartDescription {
  note: string;
}

const ROLE_WORDS: Record<string, string> = {
  button: 'button',
  link: 'link',
  heading: 'heading',
  tab: 'tab',
  search: 'text box',
  textbox: 'text box',
  input: 'text box',
  img: 'picture',
  image: 'picture',
  listitem: 'list item',
};

/** Plain words for a spot on the screen, from 0..1 fractions. */
export function spotWords(x: number, y: number): string {
  const h = x < 0.34 ? 'left' : x > 0.66 ? 'right' : '';
  const v = y < 0.34 ? 'top' : y > 0.66 ? 'bottom' : '';
  if (v && h) return `in the ${v} ${h}`;
  if (v) return `at the ${v}`;
  if (h) return `on the ${h}`;
  return 'in the centre';
}

/** Plain name for a real element. Empty when the element has no real name: no invented names. */
export function elementLabel(element: AppElement | null | undefined): string {
  if (!element) return '';
  const name = String(element.name ?? '').replace(/\s+/g, ' ').trim();
  if (!name) return '';
  const role = ROLE_WORDS[String(element.role ?? '').toLowerCase()] ?? '';
  if (role === 'heading') return `the heading “${name}”`;
  if (role === 'tab') return `the ${name} tab`;
  if (role === 'text box') return `the “${name}” text box`;
  if (role) return `the “${name}” ${role}`;
  return `“${name}”`;
}

function area(element: AppElement): number {
  return Math.max(0, element.w) * Math.max(0, element.h);
}

/** The real element under a point in image pixels. A small 10px slack covers a circle drawn a little off. */
export function elementAt(elements: AppElement[], px: number, py: number, slack = 10): AppElement | null {
  let best: AppElement | null = null;
  for (const element of elements) {
    if (px >= element.x && px <= element.x + element.w && py >= element.y && py <= element.y + element.h) {
      if (!best || area(element) < area(best)) best = element;
    }
  }
  if (best) return best;
  for (const element of elements) {
    if (px >= element.x - slack && px <= element.x + element.w + slack && py >= element.y - slack && py <= element.y + element.h + slack) {
      if (!best || area(element) < area(best)) best = element;
    }
  }
  return best;
}

/** Describes what is under a circle at 0..1 fractions of the screenshot. */
export function describePart(shot: AppShot | null, fx: number, fy: number): PartDescription {
  const spot = spotWords(fx, fy);
  if (!shot || !shot.ok || !shot.mapped) return { mapped: false, label: '', spot };
  const hit = elementAt(shot.elements, fx * shot.width, fy * shot.height);
  const label = elementLabel(hit);
  if (!label) return { mapped: false, label: '', spot };
  return { mapped: true, label, spot };
}

/** Builds the plain note for one circle. The person's words are kept as written. */
export function noteForMark(shot: AppShot | null, fx: number, fy: number, words: string): AnnotateResult {
  const part = describePart(shot, fx, fy);
  const said = String(words ?? '').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
  let note: string;
  if (part.mapped) {
    note = said ? `Change ${part.label} (${part.spot}): ${said}.` : `Look at ${part.label} (${part.spot}).`;
  } else if (said) {
    note = `At the spot ${part.spot} (no named part is known there): ${said}.`;
  } else {
    note = `Look at the spot ${part.spot} (no named part is known there).`;
  }
  return { ...part, note };
}

/** Plain words for the person under the screenshot after a click. */
export function circledPlain(part: PartDescription): string {
  if (part.mapped) return `You circled ${part.label} (${part.spot}).`;
  return `You circled the spot ${part.spot}. Vortex could not match this spot to a named part on this screen, so this note keeps the circle as a place on the screen.`;
}

/** True when a click on the image should start a new circle. */
export function clampFraction(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}
