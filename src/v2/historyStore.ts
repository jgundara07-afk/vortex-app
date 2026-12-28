// Node-only local history folder. Used by the Vite preview server and tests.
// Stored under <root>/.vortex/history as plain JSON files. No account, no network.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  HISTORY_FOLDER,
  HISTORY_FILE_LIMIT,
  HISTORY_LIST_LIMIT,
  historyFileName,
  isSafeHistoryFileName,
  parseHistoryProject,
  type HistoryProject,
} from './localHistory.ts';

export function historyDir(root = process.cwd()): string {
  return resolve(root, HISTORY_FOLDER);
}

/** Read every valid history file; malformed files are skipped, never shown as live. */
export function listHistoryProjects(root = process.cwd()): HistoryProject[] {
  const dir = historyDir(root);
  if (!existsSync(dir)) return [];
  const byId = new Map<string, HistoryProject>();
  let names: string[] = [];
  try {
    names = readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
  } catch {
    return [];
  }
  for (const fileName of names) {
    if (!isSafeHistoryFileName(fileName)) continue;
    let text = '';
    try {
      text = readFileSync(join(dir, fileName), 'utf8');
    } catch {
      continue;
    }
    if (text.length > HISTORY_FILE_LIMIT) continue;
    const parsed = parseHistoryProject(text, 'disk', fileName);
    if (!parsed.ok) continue;
    const project = parsed.project;
    const current = byId.get(project.id);
    if (!current || Date.parse(project.updatedAt) > Date.parse(current.updatedAt)) byId.set(project.id, project);
  }
  return [...byId.values()].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, HISTORY_LIST_LIMIT);
}

export function readHistoryProject(root: string, id: string): HistoryProject | null {
  return listHistoryProjects(root).find((entry) => entry.id === id) ?? null;
}

export interface SaveHistoryResult {
  ok: boolean;
  project?: HistoryProject;
  error?: string;
}

/** Validate and save one entry to the local history folder, then prune the oldest beyond the limit. */
export function saveHistoryProject(root: string, input: unknown): SaveHistoryResult {
  let text = '';
  try {
    text = JSON.stringify(input);
  } catch {
    return { ok: false, error: 'The project could not be written as JSON.' };
  }
  if (text.length > HISTORY_FILE_LIMIT) return { ok: false, error: 'The project is too large for a local history entry.' };
  const parsed = parseHistoryProject(text, 'disk');
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const fileName = historyFileName(parsed.project.id);
  if (!isSafeHistoryFileName(fileName)) return { ok: false, error: 'The project id cannot make a safe local file name.' };
  const dir = historyDir(root);
  try {
    mkdirSync(dir, { recursive: true });
    const project: HistoryProject = { ...parsed.project, source: 'disk', fileName };
    writeFileSync(join(dir, fileName), `${JSON.stringify(project, null, 2)}\n`, 'utf8');
    const entries = listHistoryProjects(root);
    for (const old of entries.slice(HISTORY_LIST_LIMIT)) {
      if (old.fileName && isSafeHistoryFileName(old.fileName)) rmSync(join(dir, old.fileName), { force: true });
    }
    return { ok: true, project: listHistoryProjects(root).find((entry) => entry.id === project.id) ?? project };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
