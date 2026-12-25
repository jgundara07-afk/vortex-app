import {
  parseTeamFile,
  type ParsedTeamFile,
  type TeamHardRule,
  type TeamImportPreview,
  type TeamReferenceCard,
  type TeamStackDefault,
  type TeamStandards,
} from './team.ts';

/**
 * Marketplace bundles reuse the vortex-team.json shape plus name and description.
 * Everything stays in local files: no fetch from the internet, no keys, no authors invented here.
 */
export const MARKETPLACE_DIR = 'marketplace';
export const MARKETPLACE_STATE_FILE = '.vortex/marketplace.json';
export const SEED_AUTHOR = 'vortex seed';

export type MarketplaceSource = 'seed' | 'file';

export interface MarketplacePack {
  id: string;
  file: string;
  name: string;
  description: string;
  author: string;
  date: string;
  source: MarketplaceSource;
  content?: string;
  installed?: boolean;
  stackDefaults: TeamStackDefault[];
  referenceCards: TeamReferenceCard[];
  hardRules: TeamHardRule[];
}

export interface InstalledMarketplacePack {
  id: string;
  file?: string;
  name: string;
  description: string;
  author: string;
  date: string;
  source: MarketplaceSource;
  installedAt: string;
  stackDefaults: TeamStackDefault[];
  referenceCards: TeamReferenceCard[];
  hardRules: TeamHardRule[];
}

export interface MarketplaceState {
  installed: InstalledMarketplacePack[];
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

export function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function emptyMarketplaceState(): MarketplaceState {
  return { installed: [] };
}

export function bundleItemCount(team: Pick<TeamStandards, 'stackDefaults' | 'referenceCards' | 'hardRules'>): number {
  return team.stackDefaults.length + team.referenceCards.length + team.hardRules.length;
}

export function previewHasUsableItems(preview: Pick<TeamImportPreview, 'incoming'> | TeamStandards): boolean {
  const incoming = 'incoming' in preview ? preview.incoming : preview;
  return bundleItemCount(incoming) > 0;
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** One plain error line for a file that cannot be read. It always names the pack. */
export function marketplaceParseErrorLine(packName: string, reason: string): string {
  const name = oneLine(packName) || 'bundle';
  const why = oneLine(reason).replace(/\.+$/, '') || 'the file could not be read';
  return oneLine(`Could not open ${name}: ${why}. Nothing was applied.`);
}

/** One plain error line for a bundle with no usable items. It always names the pack. */
export function marketplaceEmptyLine(packName: string): string {
  const name = oneLine(packName) || 'bundle';
  return oneLine(`Could not open ${name}: the bundle has no usable stack defaults, reference cards or hard rules. Nothing was applied.`);
}

export function marketplaceAddsLine(pack: Pick<MarketplacePack, 'stackDefaults' | 'referenceCards' | 'hardRules'>): string {
  const stacks = pack.stackDefaults.length;
  const cards = pack.referenceCards.length;
  const rules = pack.hardRules.length;
  return `Adds ${stacks} stack${stacks === 1 ? '' : 's'}, ${cards} card${cards === 1 ? '' : 's'}, ${rules} rule${rules === 1 ? '' : 's'}`;
}

export function packFromBundleText(
  content: string,
  meta: { id?: string; file?: string; source?: MarketplaceSource; fallbackName?: string; installedAt?: string },
): { ok: true; pack: InstalledMarketplacePack } | { ok: false; line: string } {
  return packFromParsedBundle(parseTeamFile(content), meta);
}

function packFromParsedBundle(
  parsed: ParsedTeamFile | { ok: false; reason: string },
  meta: { id?: string; file?: string; source?: MarketplaceSource; fallbackName?: string; installedAt?: string },
): { ok: true; pack: InstalledMarketplacePack } | { ok: false; line: string } {
  const fallback = cleanText(meta.fallbackName, 80) || cleanText(meta.file ?? '', 80) || 'bundle';
  if (!parsed.ok) return { ok: false, line: marketplaceParseErrorLine(fallback, parsed.reason) };
  const packName = cleanText(parsed.name, 80) || fallback;
  if (!previewHasUsableItems(parsed.team)) return { ok: false, line: marketplaceEmptyLine(packName) };
  const source = meta.source === 'file' ? 'file' : 'seed';
  const id = meta.id || `file-${slug(packName) || 'bundle'}`;
  return {
    ok: true,
    pack: {
      id,
      file: meta.file,
      name: packName,
      description: cleanText(parsed.description, 160),
      author: cleanText(parsed.team.author, 80),
      date: cleanDate(parsed.team.date),
      source,
      installedAt: meta.installedAt || '',
      stackDefaults: parsed.team.stackDefaults.map((entry) => ({ ...entry })),
      referenceCards: parsed.team.referenceCards.map((entry) => ({ ...entry })),
      hardRules: parsed.team.hardRules.map((entry) => ({ ...entry })),
    },
  };
}

export function normalizeInstalledPack(raw: unknown): InstalledMarketplacePack | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  const name = cleanText(source.name, 80);
  if (!name) return null;
  const team = normalizeTeam(source);
  if (!previewHasUsableItems(team)) return null;
  return {
    id: cleanText(source.id, 80) || `file-${slug(name) || 'bundle'}`,
    file: cleanText(source.file, 120) || undefined,
    name,
    description: cleanText(source.description, 160),
    author: cleanText(source.author, 80) || team.author,
    date: cleanDate(source.date) || team.date,
    source: source.source === 'file' ? 'file' : 'seed',
    installedAt: cleanText(source.installedAt, 40),
    stackDefaults: team.stackDefaults,
    referenceCards: team.referenceCards,
    hardRules: team.hardRules,
  };
}

function normalizeTeam(source: Record<string, unknown>): TeamStandards {
  const topAuthor = cleanText(source.author, 80);
  const topDate = cleanDate(source.date);
  const stackDefaults: TeamStackDefault[] = [];
  const cards: TeamReferenceCard[] = [];
  const rules: TeamHardRule[] = [];
  (Array.isArray(source.stackDefaults) ? source.stackDefaults : []).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const raw = entry as Record<string, unknown>;
    const name = cleanText(raw.name, 80);
    const stackId = cleanText(raw.stackId, 40);
    if (!name || !stackId) return;
    stackDefaults.push({ name, stackId, author: cleanText(raw.author, 80) || topAuthor, date: cleanDate(raw.date) || topDate });
  });
  (Array.isArray(source.referenceCards) ? source.referenceCards : []).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const raw = entry as Record<string, unknown>;
    const id = cleanText(raw.id, 80);
    if (!id) return;
    cards.push({ id, name: cleanText(raw.name, 80) || id, author: cleanText(raw.author, 80) || topAuthor, date: cleanDate(raw.date) || topDate });
  });
  (Array.isArray(source.hardRules) ? source.hardRules : []).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const raw = entry as Record<string, unknown>;
    const text = cleanText(raw.text, 160);
    const id = cleanText(raw.id, 80);
    if (!text || !id) return;
    rules.push({ id, text, author: cleanText(raw.author, 80) || topAuthor, date: cleanDate(raw.date) || topDate });
  });
  return { author: topAuthor, date: topDate, stackDefaults, referenceCards: cards, hardRules: rules };
}

export function normalizeMarketplaceState(input: unknown): MarketplaceState {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const seen = new Set<string>();
  const installed: InstalledMarketplacePack[] = [];
  (Array.isArray(source.installed) ? source.installed : []).forEach((entry) => {
    const pack = normalizeInstalledPack(entry);
    if (!pack || seen.has(pack.id)) return;
    seen.add(pack.id);
    installed.push(pack);
  });
  return { installed };
}
