// Local compiled-project history. Browser-safe helpers only: no Node imports, no network.
// A saved entry is one compiled project snapshot (answers, picks and the four compiled outputs)
// so Home can list past projects from local disk and reopen one without an account or cloud.
import type { Answers, DesignPicks } from './designEngine.ts';
import type { RecentProject } from './projects.ts';

export const HISTORY_VERSION = 1;
export const HISTORY_FOLDER = '.vortex/history';
export const HISTORY_LANE_LABEL = 'Built from Vortex rules. No model lane ran.';
export const HISTORY_FILE_LIMIT = 2_000_000;
export const HISTORY_LIST_LIMIT = 50;
export const HISTORY_TEXT_LIMITS = { promptMd: 500_000, architectureMd: 500_000, designMd: 300_000, inferenceJson: 600_000 } as const;

export interface HistoryCompiledSnapshot {
  promptMd: string;
  architectureMd: string;
  designMd: string;
  inferenceJson: string;
  promptHash: string;
  architectureHash: string;
  domainPackIds: string[];
  stylePackId: string;
  gatesPassed: number;
  gatesTotal: number;
  laneLabel: string;
}

export interface HistoryProject {
  version: 1;
  id: string;
  name: string;
  idea: string;
  folder: string;
  screen: string;
  answers: Answers;
  picks: DesignPicks;
  updatedAt: string;
  source: 'disk' | 'file';
  fileName?: string;
  compiled: HistoryCompiledSnapshot;
}

export interface HistoryCompileSource {
  graph: {
    fidelity: { label: string };
    outputs: { promptMd: string; architectureMd: string; designMd: string; inferenceJson: string; promptHash: string; architectureHash: string };
    domainPackIds: string[];
    stylePackIds: string[];
    design: { packId: string };
  };
  lint: { passed: number; total: number };
}

export type HistoryParseResult = { ok: true; project: HistoryProject } | { ok: false; error: string };

/** Small stable hash so an id with slashes, spaces or colons still maps to one safe file name. */
function fnv1a(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function safeHistoryStem(id: string): string {
  const slug = String(id ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'project';
  return `${slug}-${fnv1a(String(id ?? ''))}`;
}

export function historyFileName(id: string): string {
  return `${safeHistoryStem(id)}.json`;
}

/** True only for one plain .json file name, never a path. */
export function isSafeHistoryFileName(fileName: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,79}\.json$/i.test(fileName) && !fileName.includes('..');
}

export function buildHistoryProject(
  project: Pick<RecentProject, 'id' | 'name' | 'idea' | 'folder' | 'screen' | 'answers' | 'picks'> & { updatedAt?: string },
  compiled: HistoryCompileSource,
  now = new Date().toISOString(),
): HistoryProject {
  const domainPackIds = Array.isArray(compiled.graph.domainPackIds) ? [...compiled.graph.domainPackIds] : [];
  const stylePackId = compiled.graph.design.packId || compiled.graph.stylePackIds?.[0] || 'default-clean';
  const entry: HistoryProject = {
    version: HISTORY_VERSION,
    id: String(project.id),
    name: String(project.name || project.idea || 'New idea').slice(0, 120),
    idea: String(project.idea || '').slice(0, 2000),
    folder: String(project.folder || '').slice(0, 500),
    screen: String(project.screen || 'readback'),
    answers: project.answers,
    picks: project.picks,
    updatedAt: project.updatedAt || now,
    source: 'file',
    compiled: {
      promptMd: String(compiled.graph.outputs.promptMd ?? ''),
      architectureMd: String(compiled.graph.outputs.architectureMd ?? ''),
      designMd: String(compiled.graph.outputs.designMd ?? ''),
      inferenceJson: String(compiled.graph.outputs.inferenceJson ?? ''),
      promptHash: String(compiled.graph.outputs.promptHash ?? ''),
      architectureHash: String(compiled.graph.outputs.architectureHash ?? ''),
      domainPackIds,
      stylePackId,
      gatesPassed: Number(compiled.lint.passed) || 0,
      gatesTotal: Number(compiled.lint.total) || 0,
      laneLabel: HISTORY_LANE_LABEL,
    },
  };
  return entry;
}

function hasControlChar(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function textWithin(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit;
}

/** Validate one local history file. Rejects bad JSON, wrong versions, path-like names and foreign labels. */
export function parseHistoryProject(text: string, source: 'disk' | 'file' = 'file', suppliedFileName?: string): HistoryParseResult {
  const input = typeof text === 'string' ? text : '';
  if (!input.trim()) return { ok: false, error: 'The file is empty.' };
  if (input.length > HISTORY_FILE_LIMIT) return { ok: false, error: 'The file is too large for a local history entry.' };
  let raw: unknown;
  try {
    raw = JSON.parse(input);
  } catch {
    return { ok: false, error: 'This is not a valid JSON project file.' };
  }
  if (!isRecord(raw)) return { ok: false, error: 'This project file must contain one JSON object.' };
  if (raw.version !== HISTORY_VERSION) return { ok: false, error: 'This project file uses an unsupported history version.' };
  if (typeof raw.id !== 'string' || !raw.id.trim() || raw.id.length > 200 || hasControlChar(raw.id)) return { ok: false, error: 'The project file has no valid id.' };
  if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.length > 120) return { ok: false, error: 'The project file has no valid name.' };
  if (typeof raw.idea !== 'string' || raw.idea.length > 2000) return { ok: false, error: 'The project file has no valid idea.' };
  if (typeof raw.folder !== 'string' || raw.folder.length > 500) return { ok: false, error: 'The project folder field is not valid.' };
  if (typeof raw.screen !== 'string' || raw.screen.length > 60) return { ok: false, error: 'The project screen field is not valid.' };
  if (typeof raw.updatedAt !== 'string' || !Number.isFinite(Date.parse(raw.updatedAt))) return { ok: false, error: 'The project file has no valid update time.' };
  if (!isRecord(raw.answers) || !isRecord(raw.picks)) return { ok: false, error: 'The project file is missing its saved answers or design picks.' };
  if (!isRecord(raw.compiled)) return { ok: false, error: 'The project file has no compiled outputs.' };
  const compiled = raw.compiled;
  if (!textWithin(compiled.promptMd, HISTORY_TEXT_LIMITS.promptMd) || !textWithin(compiled.architectureMd, HISTORY_TEXT_LIMITS.architectureMd)) return { ok: false, error: 'The compiled prompt or architecture text is missing or too large.' };
  if (!textWithin(compiled.designMd, HISTORY_TEXT_LIMITS.designMd) || !textWithin(compiled.inferenceJson, HISTORY_TEXT_LIMITS.inferenceJson)) return { ok: false, error: 'The compiled design or inference text is missing or too large.' };
  if (typeof compiled.promptHash !== 'string' || typeof compiled.architectureHash !== 'string') return { ok: false, error: 'The compiled hashes are missing.' };
  if (!isStringArray(compiled.domainPackIds) || typeof compiled.stylePackId !== 'string' || !compiled.stylePackId.trim()) return { ok: false, error: 'The compiled pack labels are missing.' };
  if (typeof compiled.gatesPassed !== 'number' || !Number.isFinite(compiled.gatesPassed) || compiled.gatesPassed < 0 || typeof compiled.gatesTotal !== 'number' || !Number.isFinite(compiled.gatesTotal) || compiled.gatesTotal < 0) return { ok: false, error: 'The compiled gate counts are not valid.' };
  if (compiled.laneLabel !== HISTORY_LANE_LABEL) return { ok: false, error: 'The project file is not labelled as deterministic Vortex output with no model lane.' };
  const candidateFileName = suppliedFileName ?? (typeof raw.fileName === 'string' ? raw.fileName : undefined);
  if (candidateFileName !== undefined && !isSafeHistoryFileName(candidateFileName)) return { ok: false, error: 'The project file name is not a plain local .json file name.' };
  if (raw.source !== undefined && raw.source !== 'disk' && raw.source !== 'file') return { ok: false, error: 'The project source label is not valid.' };
  const project: HistoryProject = {
    version: HISTORY_VERSION,
    id: raw.id,
    name: raw.name,
    idea: raw.idea,
    folder: raw.folder,
    screen: raw.screen,
    answers: raw.answers as unknown as Answers,
    picks: raw.picks as unknown as DesignPicks,
    updatedAt: raw.updatedAt,
    source,
    ...(candidateFileName ? { fileName: candidateFileName } : {}),
    compiled: {
      promptMd: compiled.promptMd,
      architectureMd: compiled.architectureMd,
      designMd: compiled.designMd,
      inferenceJson: compiled.inferenceJson,
      promptHash: compiled.promptHash,
      architectureHash: compiled.architectureHash,
      domainPackIds: [...compiled.domainPackIds],
      stylePackId: compiled.stylePackId,
      gatesPassed: compiled.gatesPassed,
      gatesTotal: compiled.gatesTotal,
      laneLabel: HISTORY_LANE_LABEL,
    },
  };
  return { ok: true, project };
}

/** Merge disk and imported entries, keep newest per id, newest first. */
export function mergeHistoryProjects(lists: HistoryProject[][], limit = HISTORY_LIST_LIMIT): HistoryProject[] {
  const byId = new Map<string, HistoryProject>();
  for (const list of lists) {
    for (const entry of list) {
      const current = byId.get(entry.id);
      if (!current || Date.parse(entry.updatedAt) > Date.parse(current.updatedAt)) byId.set(entry.id, entry);
    }
  }
  return [...byId.values()].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, limit);
}
