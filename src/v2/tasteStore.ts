import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  addTasteLine,
  formatTasteMarkdown,
  parseTasteMarkdown,
  removeTasteLine,
  seedTasteProfile,
  tasteToday,
  TASTE_LIMIT,
  type TasteAddResult,
  type TasteProfile,
  type TasteRemoveResult,
} from './taste.ts';

/** The local taste file is always under .vortex/ in the project folder. */
export function tasteFilePath(root = process.cwd()): string {
  return resolve(root, '.vortex', 'taste.md');
}

export function saveTaste(profile: TasteProfile, file = tasteFilePath()): TasteProfile {
  const next: TasteProfile = { lines: profile.lines.slice(0, TASTE_LIMIT).map((line) => ({ ...line })) };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, formatTasteMarkdown(next), 'utf8');
  return next;
}

/** Loads the local Markdown file. A missing file is seeded and written once. */
export function loadTaste(file = tasteFilePath()): TasteProfile {
  try {
    const text = readFileSync(file, 'utf8');
    return parseTasteMarkdown(text);
  } catch {
    const seed = seedTasteProfile();
    return saveTaste(seed, file);
  }
}

export function addTaste(rawText: string, source = `you told me on ${tasteToday()}`, file = tasteFilePath()): TasteAddResult {
  const result = addTasteLine(loadTaste(file), rawText, source);
  if (result.added) saveTaste(result.profile, file);
  return result;
}

export function removeTaste(index: number, file = tasteFilePath()): TasteRemoveResult {
  const result = removeTasteLine(loadTaste(file), index);
  if (result.removed) saveTaste(result.profile, file);
  return result;
}
