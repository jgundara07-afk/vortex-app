// Local reusable templates: custom palettes and custom aesthetics saved by the user.
// Labeled "Yours" everywhere. Never counted in canonical counts. Stored in this browser only.
import { PALETTE_ROLES, type PaletteColors, type PaletteRole } from '../designLibrary/slice4Palettes.ts';

export interface PaletteTemplate {
  id: string;
  name: string;
  colors: PaletteColors;
  createdAt: string;
  version: number;
  lockedRoles?: string[];
}

const PALETTE_KEY = 'vortex.paletteTemplates.v1';
const AESTHETIC_KEY = 'vortex.aestheticTemplates.v1';
const DEFAULT_COLORS: PaletteColors = {
  ground: '#F4EFE6',
  surface: '#FFFDF8',
  ink: '#2A2520',
  soft: '#6B6058',
  accent: '#3F6B5E',
  line: '#D8D2C6',
};

function readList<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, list: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage full or blocked: the list still works for this session.
  }
}

export function paletteTemplateId(name: string): string {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'palette';
  return `yours-palette:${slug}:${Date.now().toString(36)}`;
}

export function loadPaletteTemplates(): PaletteTemplate[] {
  return readList<PaletteTemplate>(PALETTE_KEY).filter((item) => item && typeof item.id === 'string' && item.colors);
}

export function savePaletteTemplate(input: { name: string; colors: PaletteColors; lockedRoles?: string[] }): PaletteTemplate {
  const name = input.name.trim() || 'My palette';
  const colors = { ...DEFAULT_COLORS, ...input.colors };
  const list = loadPaletteTemplates();
  const existing = list.find((item) => item.name.toLowerCase() === name.toLowerCase());
  const next: PaletteTemplate = existing
    ? { ...existing, name, colors, lockedRoles: input.lockedRoles, version: existing.version + 1 }
    : { id: paletteTemplateId(name), name, colors, createdAt: new Date().toISOString(), version: 1, lockedRoles: input.lockedRoles };
  writeList(PALETTE_KEY, [...list.filter((item) => item.id !== next.id), next]);
  return next;
}

export function renamePaletteTemplate(id: string, name: string): PaletteTemplate[] {
  const clean = name.trim();
  if (!clean) return loadPaletteTemplates();
  const list = loadPaletteTemplates().map((item) => (item.id === id ? { ...item, name: clean } : item));
  writeList(PALETTE_KEY, list);
  return list;
}

export function duplicatePaletteTemplate(id: string): PaletteTemplate[] {
  const list = loadPaletteTemplates();
  const source = list.find((item) => item.id === id);
  if (!source) return list;
  const copy: PaletteTemplate = { ...source, id: paletteTemplateId(`${source.name} copy`), name: `${source.name} copy`, createdAt: new Date().toISOString(), version: 1 };
  const next = [...list, copy];
  writeList(PALETTE_KEY, next);
  return next;
}

export function deletePaletteTemplate(id: string): PaletteTemplate[] {
  const next = loadPaletteTemplates().filter((item) => item.id !== id);
  writeList(PALETTE_KEY, next);
  return next;
}

/** Token export: CSS custom properties and a JSON record. */
export function exportPaletteTemplateTokens(template: PaletteTemplate): { css: string; json: string } {
  const lines = PALETTE_ROLES.map((role: PaletteRole) => `  --color-${role}: ${template.colors[role]};`);
  const css = `:root {\n${lines.join('\n')}\n}\n`;
  const json = JSON.stringify(
    {
      name: template.name,
      version: template.version,
      label: 'Yours',
      countedInCanonicalPalettes: false,
      colors: PALETTE_ROLES.reduce<Record<string, string>>((acc, role) => {
        acc[role] = template.colors[role];
        return acc;
      }, {}),
    },
    null,
    2,
  ) + '\n';
  return { css, json };
}

export function loadAestheticTemplates<T>(): T[] {
  return readList<T>(AESTHETIC_KEY);
}

export function saveAestheticTemplates<T>(list: T[]): void {
  writeList(AESTHETIC_KEY, list);
}

export { DEFAULT_COLORS };
