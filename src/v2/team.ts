import { STACKS, stackById, type StackRecipe } from '../v3/stacks.ts';
import { LIBRARY, libraryCardById, type HarvestedCard } from './library.ts';
import { tasteToday } from './taste.ts';

/**
 * Team standards: local shared stacks, reference cards and hard rules.
 * Files stay on this machine. No network, no keys, no local paths in exports.
 */
export const TEAM_FILE = '.vortex/team.json';
export const TEAM_EXPORT_FILE = 'vortex-team.json';
export const NO_AUTHOR = 'no author';

export interface TeamStackDefault {
  name: string;
  stackId: string;
  author: string;
  date: string;
}

export interface TeamReferenceCard {
  id: string;
  name: string;
  author: string;
  date: string;
}

export interface TeamHardRule {
  id: string;
  text: string;
  author: string;
  date: string;
}

export interface TeamStandards {
  author: string;
  date: string;
  stackDefaults: TeamStackDefault[];
  referenceCards: TeamReferenceCard[];
  hardRules: TeamHardRule[];
}

export interface TeamFilePayload {
  name?: unknown;
  description?: unknown;
  author?: string;
  date?: string;
  stackDefaults?: Array<{ name?: unknown; stackId?: unknown }>;
  referenceCards?: Array<{ id?: unknown; name?: unknown }>;
  hardRules?: Array<{ id?: unknown; text?: unknown } | string>;
}

export interface TeamRuleChoice {
  id: string;
  text: string;
}

export const TEAM_RULE_LIBRARY: TeamRuleChoice[] = [
  { id: 'no-emoji', text: 'No emoji in any UI.' },
  { id: 'no-em-dash', text: 'No em dashes in copy.' },
  { id: 'no-fake-metrics', text: 'No fake metrics or invented numbers.' },
  { id: 'no-gradient', text: 'No gradients in any UI.' },
  { id: 'no-placeholder', text: 'No placeholder copy.' },
];

export function emptyTeamStandards(): TeamStandards {
  return { author: '', date: '', stackDefaults: [], referenceCards: [], hardRules: [] };
}

export function hasTeamStandards(team: TeamStandards | null | undefined): boolean {
  return Boolean(team && (team.stackDefaults.length > 0 || team.referenceCards.length > 0 || team.hardRules.length > 0));
}

export function authorLabel(author: string | null | undefined): string {
  const text = (author ?? '').trim();
  return text.length > 0 ? text : NO_AUTHOR;
}

/** Real source name for clash copy. Generic or missing pack authors read as "pack". */
export function sourceLabel(author: string | null | undefined): string {
  const text = (author ?? '').trim();
  const generic = text.toLowerCase();
  if (!text || generic === 'vortex seed' || generic === NO_AUTHOR.toLowerCase()) return 'pack';
  return text;
}

/** One short sentence for a stack default that beats the person's own default. */
export function stackClashLine(author: string | null | undefined): string {
  const source = sourceLabel(author);
  return source === 'pack' ? 'Pack wins over your default.' : `Stack from ${source} wins over your default.`;
}

/** One-line stack reason for screen 2 and the screen 3 stack row. */
export function teamStackReason(author: string | null | undefined, replacedPersonal: boolean): string {
  if (replacedPersonal) return stackClashLine(author);
  return `Stack from ${sourceLabel(author)}.`;
}

function capitalSource(value: string): string {
  return value.length > 0 ? `${value[0].toUpperCase()}${value.slice(1)}` : value;
}

/** One short sentence for a source-versus-source stack or rule clash. */
export function sourceClashLine(
  winnerAuthor: string | null | undefined,
  priorAuthor: string | null | undefined,
  noun: 'stack' | 'rule' = 'stack',
): string {
  const winner = sourceLabel(winnerAuthor);
  const prior = sourceLabel(priorAuthor);
  if (winner === 'pack' && prior === 'pack') return 'New pack wins over earlier pack.';
  if (winner === 'pack') return `Pack wins over ${prior}'s ${noun}.`;
  if (prior === 'pack') return `${capitalSource(winner)} wins over earlier pack.`;
  return `${capitalSource(winner)} wins over ${prior}.`;
}

function cleanText(value: unknown, max = 160): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r?\n+/g, ' ')
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
}

function cleanDate(value: unknown): string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : '';
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
}

function cleanStackId(value: unknown): string {
  return typeof value === 'string' && STACKS.some((stack) => stack.id === value) ? value : '';
}

function cleanCardId(value: unknown): string {
  return typeof value === 'string' && Boolean(libraryCardById(value)) ? value : '';
}

export function teamRuleIdFromText(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('gradient')) return 'no-gradient';
  if (lower.includes('emoji')) return 'no-emoji';
  if (lower.includes('em dash')) return 'no-em-dash';
  if (lower.includes('fake metric') || lower.includes('invented number')) return 'no-fake-metrics';
  if (lower.includes('placeholder')) return 'no-placeholder';
  return slug(text) || 'rule';
}

function cleanRuleId(value: unknown, text: string): string {
  const raw = typeof value === 'string' ? slug(value) : '';
  return raw || teamRuleIdFromText(text);
}

function normalizeRuleEntry(entry: unknown, author: string, date: string): TeamHardRule | null {
  if (typeof entry === 'string') {
    const text = cleanText(entry);
    return text ? { id: teamRuleIdFromText(text), text, author, date } : null;
  }
  if (!entry || typeof entry !== 'object') return null;
  const raw = entry as Record<string, unknown>;
  const text = cleanText(raw.text);
  if (!text) return null;
  return {
    id: cleanRuleId(raw.id, text),
    text,
    author: cleanText(raw.author, 80) || author,
    date: cleanDate(raw.date) || date,
  };
}

function normalizeLocal(input: unknown): TeamStandards {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const topAuthor = cleanText(source.author, 80);
  const topDate = cleanDate(source.date);
  const stackDefaults: TeamStackDefault[] = [];
  const rawStacks = Array.isArray(source.stackDefaults) ? source.stackDefaults : [];
  rawStacks.slice(0, 40).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const raw = entry as Record<string, unknown>;
    const name = cleanText(raw.name, 80);
    const stackId = cleanStackId(raw.stackId);
    if (!name || !stackId) return;
    stackDefaults.push({
      name,
      stackId,
      author: cleanText(raw.author, 80) || topAuthor,
      date: cleanDate(raw.date) || topDate,
    });
  });
  const referenceCards: TeamReferenceCard[] = [];
  const rawCards = Array.isArray(source.referenceCards) ? source.referenceCards : [];
  rawCards.slice(0, 80).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const raw = entry as Record<string, unknown>;
    const id = cleanCardId(raw.id);
    if (!id) return;
    const known = libraryCardById(id);
    referenceCards.push({
      id,
      name: known?.name ?? (cleanText(raw.name, 80) || id),
      author: cleanText(raw.author, 80) || topAuthor,
      date: cleanDate(raw.date) || topDate,
    });
  });
  const hardRules: TeamHardRule[] = [];
  const rawRules = Array.isArray(source.hardRules) ? source.hardRules : [];
  rawRules.slice(0, 40).forEach((entry) => {
    const rule = normalizeRuleEntry(entry, topAuthor, topDate);
    if (!rule) return;
    hardRules.push(rule);
  });
  return { author: topAuthor, date: topDate, stackDefaults, referenceCards, hardRules };
}

export function normalizeTeamStandards(input: unknown): TeamStandards {
  return normalizeLocal(input);
}

export interface ParsedTeamFile {
  ok: true;
  payload: TeamFilePayload;
  team: TeamStandards;
  name: string;
  description: string;
  authorMissing: boolean;
  warnings: string[];
}

export type TeamParseResult = ParsedTeamFile | { ok: false; reason: string };

/** Reads an imported vortex-team.json. Entry authors come from the top-level author. */
export function parseTeamFile(text: string): TeamParseResult {
  if (typeof text !== 'string' || text.trim().length === 0) return { ok: false, reason: 'The file is empty.' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'This file is not valid JSON.' };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'This file is not a team standards object.' };
  const payload = raw as TeamFilePayload;
  const source = raw as Record<string, unknown>;
  const author = cleanText(source.author, 80);
  const date = cleanDate(source.date);
  const name = cleanText(source.name, 80);
  const description = cleanText(source.description, 160);
  const authorMissing = author.length === 0;
  const warnings: string[] = [];
  const team = normalizeLocal({ ...source, author, date });
  // Incoming files use one top-level author for every shared line.
  team.stackDefaults = team.stackDefaults.map((entry) => ({ ...entry, author, date }));
  team.referenceCards = team.referenceCards.map((entry) => ({ ...entry, author, date }));
  team.hardRules = team.hardRules.map((entry) => ({ ...entry, author, date }));

  const rawStacks = Array.isArray(payload.stackDefaults) ? payload.stackDefaults : [];
  rawStacks.forEach((entry) => {
    if (entry && typeof entry === 'object' && !cleanStackId(entry.stackId)) {
      const name = cleanText(entry.name, 80) || 'unnamed stack';
      warnings.push(`Stack default "${name}" skipped: unknown stack.`);
    }
  });
  const rawCards = Array.isArray(payload.referenceCards) ? payload.referenceCards : [];
  rawCards.forEach((entry) => {
    if (entry && typeof entry === 'object' && !cleanCardId(entry.id)) {
      warnings.push(`Reference card "${cleanText(entry.id, 80) || 'unknown'}" skipped: not in the local library.`);
    }
  });
  return { ok: true, payload, team, name, description, authorMissing, warnings };
}

export interface TeamMergeEvent {
  kind: 'added' | 'clash' | 'duplicate' | 'skipped';
  area: 'stack' | 'card' | 'rule';
  name: string;
  author: string;
  winner?: string;
  text: string;
}

export interface TeamMergeOptions {
  personalStackNames?: string[];
  libraryCardIds?: string[];
  authorOverride?: string;
}

export interface TeamMergeResult {
  team: TeamStandards;
  events: TeamMergeEvent[];
  incoming: TeamStandards;
}

function cloneTeam(team: TeamStandards): TeamStandards {
  return {
    author: team.author,
    date: team.date,
    stackDefaults: team.stackDefaults.map((entry) => ({ ...entry })),
    referenceCards: team.referenceCards.map((entry) => ({ ...entry })),
    hardRules: team.hardRules.map((entry) => ({ ...entry })),
  };
}

/** Merges one imported file into the local team file. Preview and apply share this. */
export function mergeTeamStandards(existing: TeamStandards, incomingRaw: TeamStandards, options: TeamMergeOptions = {}): TeamMergeResult {
  const personalNames = new Set((options.personalStackNames ?? STACKS.map((stack) => stack.name)).map((name) => name.toLowerCase()));
  const libraryIds = new Set(options.libraryCardIds ?? LIBRARY.map((card) => card.id));
  const override = cleanText(options.authorOverride, 80);
  const incomingAuthor = override || cleanText(incomingRaw.author, 80);
  const incomingDate = cleanDate(incomingRaw.date) || cleanDate(existing.date) || tasteToday();
  const incoming = cloneTeam(incomingRaw);
  incoming.author = incomingAuthor;
  incoming.date = incomingDate;
  incoming.stackDefaults = incoming.stackDefaults.map((entry) => ({
    ...entry,
    author: entry.author || incomingAuthor,
    date: entry.date || incomingDate,
  }));
  incoming.referenceCards = incoming.referenceCards.map((entry) => ({
    ...entry,
    author: entry.author || incomingAuthor,
    date: entry.date || incomingDate,
  }));
  incoming.hardRules = incoming.hardRules.map((entry) => ({
    ...entry,
    author: entry.author || incomingAuthor,
    date: entry.date || incomingDate,
  }));

  const next = cloneTeam(existing);
  next.author = incomingAuthor || existing.author;
  next.date = incomingDate || existing.date;
  const events: TeamMergeEvent[] = [];

  incoming.stackDefaults.forEach((entry) => {
    const author = authorLabel(entry.author);
    if (!cleanStackId(entry.stackId)) {
      events.push({ kind: 'skipped', area: 'stack', name: entry.name, author: entry.author, text: `Stack default "${entry.name}" skipped: unknown stack.` });
      return;
    }
    const lowerName = entry.name.toLowerCase();
    const personal = personalNames.has(lowerName);
    const existingIndex = next.stackDefaults.findIndex((item) => item.name.toLowerCase() === lowerName);
    if (existingIndex >= 0) {
      const prior = next.stackDefaults[existingIndex];
      if (prior.author.toLowerCase() === author.toLowerCase() && prior.stackId === entry.stackId) {
        events.push({ kind: 'duplicate', area: 'stack', name: entry.name, author: entry.author, text: `Team stack "${entry.name}" is already from ${author}.` });
        return;
      }
      next.stackDefaults[existingIndex] = { ...entry, author: entry.author, date: entry.date || incomingDate };
      events.push({
        kind: 'clash',
        area: 'stack',
        name: entry.name,
        author: entry.author,
        winner: sourceLabel(entry.author),
        text: `Clash on stack "${entry.name}". ${sourceClashLine(entry.author, prior.author, 'stack')}`,
      });
      return;
    }
    next.stackDefaults.push({ ...entry, author: entry.author, date: entry.date || incomingDate });
    if (personal) {
      events.push({
        kind: 'clash',
        area: 'stack',
        name: entry.name,
        author: entry.author,
        winner: sourceLabel(entry.author),
        text: `Clash on stack "${entry.name}". ${stackClashLine(entry.author)}`,
      });
    } else {
      events.push({
        kind: 'added',
        area: 'stack',
        name: entry.name,
        author: entry.author,
        text: `Team stack "${entry.name}" added as another option from ${author}.`,
      });
    }
  });

  incoming.referenceCards.forEach((entry) => {
    const author = authorLabel(entry.author);
    if (!libraryIds.has(entry.id)) {
      events.push({ kind: 'skipped', area: 'card', name: entry.name, author: entry.author, text: `Reference card "${entry.name}" skipped: not in the local library.` });
      return;
    }
    const existingCard = next.referenceCards.find((card) => card.id === entry.id);
    if (existingCard) {
      events.push({
        kind: 'duplicate',
        area: 'card',
        name: entry.name,
        author: entry.author,
        text: `Shared card "${entry.name}" is already shared from ${authorLabel(existingCard.author)}. ${author} copy skipped.`,
      });
      return;
    }
    next.referenceCards.push({ ...entry, author: entry.author, date: entry.date || incomingDate });
    events.push({
      kind: 'added',
      area: 'card',
      name: entry.name,
      author: entry.author,
      text: `Shared card "${entry.name}" added to the library as shared from ${author}.`,
    });
  });

  incoming.hardRules.forEach((entry) => {
    const author = authorLabel(entry.author);
    const existingIndex = next.hardRules.findIndex(
      (rule) => rule.id === entry.id || rule.text.toLowerCase() === entry.text.toLowerCase(),
    );
    if (existingIndex >= 0) {
      const prior = next.hardRules[existingIndex];
      if (prior.text.toLowerCase() === entry.text.toLowerCase()) {
        events.push({
          kind: 'duplicate',
          area: 'rule',
          name: entry.text,
          author: entry.author,
          text: `Team rule "${entry.text}" is already from ${authorLabel(prior.author)}. ${author} copy skipped.`,
        });
        return;
      }
      if (prior.id === entry.id) {
        next.hardRules[existingIndex] = { ...entry, author: entry.author, date: entry.date || incomingDate };
        events.push({
          kind: 'clash',
          area: 'rule',
          name: entry.text,
          author: entry.author,
          winner: sourceLabel(entry.author),
          text: `Clash on rule "${entry.id}". ${sourceClashLine(entry.author, prior.author, 'rule')}`,
        });
        return;
      }
    }
    next.hardRules.push({ ...entry, author: entry.author, date: entry.date || incomingDate });
    events.push({
      kind: 'added',
      area: 'rule',
      name: entry.text,
      author: entry.author,
      text: `Team rule "${entry.text}" added from ${author}. Team rules always win over personal.`,
    });
  });

  return { team: next, events, incoming };
}

export interface TeamImportPreview {
  name: string;
  description: string;
  incoming: TeamStandards;
  authorMissing: boolean;
  warnings: string[];
  events: TeamMergeEvent[];
  currentHasTeam: boolean;
}

export function previewTeamImport(existing: TeamStandards, content: string, authorOverride = ''): { ok: true; preview: TeamImportPreview } | { ok: false; reason: string } {
  const parsed = parseTeamFile(content);
  if (!parsed.ok) return parsed;
  const merged = mergeTeamStandards(existing, parsed.team, { authorOverride });
  return {
    ok: true,
    preview: {
      name: parsed.name,
      description: parsed.description,
      incoming: parsed.team,
      authorMissing: parsed.authorMissing,
      warnings: parsed.warnings,
      events: merged.events,
      currentHasTeam: hasTeamStandards(existing),
    },
  };
}

export function applyTeamImport(existing: TeamStandards, content: string, authorOverride = ''): { ok: true; team: TeamStandards; events: TeamMergeEvent[]; incoming: TeamStandards; authorMissing: boolean; warnings: string[] } | { ok: false; reason: string } {
  const parsed = parseTeamFile(content);
  if (!parsed.ok) return parsed;
  const merged = mergeTeamStandards(existing, parsed.team, { authorOverride });
  return { ok: true, team: merged.team, events: merged.events, incoming: parsed.team, authorMissing: parsed.authorMissing, warnings: parsed.warnings };
}

export interface TeamStackOption {
  id: string;
  name: string;
  stackId: string;
  team?: TeamStackDefault;
  replacedPersonal: boolean;
}

/** Personal stack options plus team defaults. Same name replaces the personal default; a new name adds an option. */
export function teamStackOptions(team?: TeamStandards | null): TeamStackOption[] {
  const defaults = team?.stackDefaults ?? [];
  const out: TeamStackOption[] = STACKS.map((stack) => {
    const hit = defaults.find((entry) => entry.name.toLowerCase() === stack.name.toLowerCase());
    if (!hit) return { id: stack.id, name: stack.name, stackId: stack.id, replacedPersonal: false };
    return { id: stack.id, name: stack.name, stackId: hit.stackId, team: hit, replacedPersonal: true };
  });
  defaults.forEach((entry) => {
    if (out.some((option) => option.name.toLowerCase() === entry.name.toLowerCase())) return;
    const base = `team-${slug(entry.name) || 'stack'}`;
    let id = base.slice(0, 40);
    let suffix = 2;
    while (out.some((option) => option.id === id)) {
      id = `${base.slice(0, 36)}-${suffix}`;
      suffix += 1;
    }
    out.push({ id, name: entry.name, stackId: entry.stackId, team: entry, replacedPersonal: false });
  });
  return out;
}

export interface ResolvedTeamStack {
  id: string;
  name: string;
  stackId: string;
  base: StackRecipe;
  team?: TeamStackDefault;
  replacedPersonal: boolean;
}

export function resolveTeamStack(id: string, team?: TeamStandards | null): ResolvedTeamStack {
  const options = teamStackOptions(team);
  const option = options.find((entry) => entry.id === id) ?? options[0];
  const base = stackById(option.stackId);
  return {
    id: option.id,
    name: option.name,
    stackId: base.id,
    base,
    team: option.team,
    replacedPersonal: option.replacedPersonal,
  };
}

export interface TeamExportSelection {
  author: string;
  date?: string;
  stackDefaults?: Array<{ name: string; stackId: string }>;
  referenceCards?: Array<{ id: string; name?: string }>;
  hardRules?: Array<{ id?: string; text: string }>;
}

/** Builds a safe share file: only the chosen items, author and date. No taste lines, paths or tokens. */
export function buildTeamExport(selection: TeamExportSelection): TeamFilePayload {
  const author = cleanText(selection.author, 80);
  if (!author) throw new Error('Add an author name to share.');
  const date = cleanDate(selection.date) || tasteToday();
  const stackDefaults: Array<{ name: string; stackId: string }> = [];
  (selection.stackDefaults ?? []).slice(0, 20).forEach((entry) => {
    const name = cleanText(entry.name, 80);
    const stackId = cleanStackId(entry.stackId);
    if (name && stackId && !stackDefaults.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      stackDefaults.push({ name, stackId });
    }
  });
  const referenceCards: Array<{ id: string; name: string }> = [];
  (selection.referenceCards ?? []).slice(0, 80).forEach((entry) => {
    const id = cleanCardId(entry.id);
    if (id && !referenceCards.some((item) => item.id === id)) {
      referenceCards.push({ id, name: (libraryCardById(id)?.name ?? cleanText(entry.name, 80)) || id });
    }
  });
  const hardRules: Array<{ id: string; text: string }> = [];
  (selection.hardRules ?? []).slice(0, 40).forEach((entry) => {
    const text = cleanText(entry.text);
    if (!text || hardRules.some((item) => item.text.toLowerCase() === text.toLowerCase())) return;
    hardRules.push({ id: cleanRuleId(entry.id, text), text });
  });
  return { author, date, stackDefaults, referenceCards, hardRules };
}

export function formatTeamJson(payload: TeamFilePayload | TeamStandards): string {
  return `${JSON.stringify(payload, null, 2)}\n`;
}

/** Small team score boost: shared cards stay in the ranked pool and are marked with their author. */
export function teamCardMatch(card: HarvestedCard, team?: TeamStandards | null): { score: number; sharedBy: string; reason: string } {
  if (!team) return { score: 0, sharedBy: '', reason: '' };
  const shared = team.referenceCards.find((entry) => entry.id === card.id);
  if (!shared) return { score: 0, sharedBy: '', reason: '' };
  const author = authorLabel(shared.author);
  return { score: 1.5, sharedBy: author, reason: `shared from ${author}` };
}

export function teamRuleLabel(author: string | null | undefined): string {
  return `team rule from ${authorLabel(author)}`;
}
