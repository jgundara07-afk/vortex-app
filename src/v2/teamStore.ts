import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  applyTeamImport,
  buildTeamExport,
  emptyTeamStandards,
  formatTeamJson,
  normalizeTeamStandards,
  previewTeamImport,
  TEAM_EXPORT_FILE,
  type TeamExportSelection,
  type TeamFilePayload,
  type TeamImportPreview,
  type TeamMergeEvent,
  type TeamStandards,
} from './team.ts';

/** The local team file is always under .vortex/ in the project folder. */
export function teamFilePath(root = process.cwd()): string {
  return resolve(root, '.vortex', 'team.json');
}

export function teamExportPath(root = process.cwd()): string {
  return resolve(root, TEAM_EXPORT_FILE);
}

export function saveTeam(team: TeamStandards, file = teamFilePath()): TeamStandards {
  const next = normalizeTeamStandards(team);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, formatTeamJson(next), 'utf8');
  return next;
}

/** Loads .vortex/team.json. A missing file is created with empty lists, author and date. */
export function loadTeam(file = teamFilePath()): TeamStandards {
  try {
    const text = readFileSync(file, 'utf8');
    return normalizeTeamStandards(JSON.parse(text) as unknown);
  } catch {
    return saveTeam(emptyTeamStandards(), file);
  }
}

export function clearTeam(file = teamFilePath()): TeamStandards {
  return saveTeam(emptyTeamStandards(), file);
}

export function previewTeamFromFile(current: TeamStandards, content: string, authorOverride = ''): { ok: true; preview: TeamImportPreview } | { ok: false; reason: string } {
  return previewTeamImport(current, content, authorOverride);
}

export function importTeamFromFile(current: TeamStandards, content: string, authorOverride = '', file = teamFilePath()): { ok: true; team: TeamStandards; events: TeamMergeEvent[]; authorMissing: boolean; warnings: string[] } | { ok: false; reason: string } {
  const result = applyTeamImport(current, content, authorOverride);
  if (!result.ok) return result;
  const saved = saveTeam(result.team, file);
  return { ok: true, team: saved, events: result.events, authorMissing: result.authorMissing, warnings: result.warnings };
}

export function writeTeamExport(selection: TeamExportSelection, root = process.cwd()): { payload: TeamFilePayload; file: string; bytes: number } {
  const payload = buildTeamExport(selection);
  const file = teamExportPath(root);
  writeFileSync(file, formatTeamJson(payload), 'utf8');
  return { payload, file: TEAM_EXPORT_FILE, bytes: formatTeamJson(payload).length };
}
