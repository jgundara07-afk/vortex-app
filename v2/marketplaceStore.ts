import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { MARKETPLACE_DIR, MARKETPLACE_STATE_FILE, emptyMarketplaceState, normalizeMarketplaceState, packFromBundleText, type InstalledMarketplacePack, type MarketplacePack, type MarketplaceSource, type MarketplaceState } from './marketplace.ts';
import { authorLabel, type TeamHardRule, type TeamReferenceCard, type TeamStackDefault, type TeamStandards } from './team.ts';
import { loadTeam, saveTeam, teamFilePath } from './teamStore.ts';

/** Marketplace seeds live in the repo marketplace/ folder. Installed pack notes live under .vortex/. */
export function marketplaceDir(root = process.cwd()): string {
  return resolve(root, MARKETPLACE_DIR);
}

export function marketplaceStatePath(root = process.cwd()): string {
  return resolve(root, MARKETPLACE_STATE_FILE);
}

export function loadMarketplaceState(file = marketplaceStatePath()): MarketplaceState {
  try {
    return normalizeMarketplaceState(JSON.parse(readFileSync(file, 'utf8')) as unknown);
  } catch {
    return emptyMarketplaceState();
  }
}

export function saveMarketplaceState(state: MarketplaceState, file = marketplaceStatePath()): MarketplaceState {
  const next = normalizeMarketplaceState(state);
  if (next.installed.length === 0) {
    rmSync(file, { force: true });
    return next;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}

/** Reads every seed bundle with the same parser as vortex-team.json. No network. */
export function listSeedPacks(root = process.cwd()): MarketplacePack[] {
  const dir = marketplaceDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((file) => {
      const content = readFileSync(resolve(dir, file), 'utf8');
      const stem = file.replace(/\.json$/i, '');
      const result = packFromBundleText(content, { id: `seed-${stem}`, file, source: 'seed', fallbackName: stem });
      if (!result.ok) throw new Error(`${file}: ${result.line}`);
      return { ...result.pack, content } as MarketplacePack;
    });
}

export interface MarketplaceListing {
  packs: MarketplacePack[];
  installed: InstalledMarketplacePack[];
  custom: InstalledMarketplacePack[];
}

export function listMarketplace(root = process.cwd()): MarketplaceListing {
  const state = loadMarketplaceState(marketplaceStatePath(root));
  const installedIds = new Set(state.installed.map((pack) => pack.id));
  const packs = listSeedPacks(root).map((pack) => ({ ...pack, installed: installedIds.has(pack.id) }));
  const seedIds = new Set(packs.map((pack) => pack.id));
  return {
    packs,
    installed: state.installed,
    custom: state.installed.filter((pack) => !seedIds.has(pack.id)),
  };
}

export interface RecordInstalledInput {
  content: string;
  fallbackName?: string;
  source?: MarketplaceSource;
  file?: string;
  id?: string;
  authorOverride?: string;
}

/**
 * Records a pack only after the same team import path saved it.
 * Items are stored with the author shown in the share lines.
 */
export function recordInstalledPack(
  input: RecordInstalledInput,
  root = process.cwd(),
): { ok: true; pack: InstalledMarketplacePack; installed: InstalledMarketplacePack[] } | { ok: false; line: string } {
  const result = packFromBundleText(input.content, {
    id: input.id,
    file: input.file,
    source: input.source ?? 'seed',
    fallbackName: input.fallbackName,
    installedAt: new Date().toISOString(),
  });
  if (!result.ok) return result;
  const team = loadTeam(teamFilePath(root));
  const override = (input.authorOverride ?? '').trim();
  const author = override || result.pack.author;
  if (!author) return { ok: false, line: `Could not install ${result.pack.name}: add an author name first. Nothing was applied.` };
  const date = result.pack.date || team.date || '';
  const withAuthor = <T extends { author: string; date: string }>(entry: T): T => ({
    ...entry,
    author: override || entry.author || author,
    date: entry.date || date,
  });
  const pack: InstalledMarketplacePack = {
    ...result.pack,
    author,
    date,
    stackDefaults: result.pack.stackDefaults.map(withAuthor),
    referenceCards: result.pack.referenceCards.map(withAuthor),
    hardRules: result.pack.hardRules.map(withAuthor),
  };
  const stateFile = marketplaceStatePath(root);
  const state = loadMarketplaceState(stateFile);
  const installed = [...state.installed.filter((entry) => entry.id !== pack.id), pack];
  const saved = saveMarketplaceState({ installed }, stateFile);
  return { ok: true, pack, installed: saved.installed };
}

export function clearInstalledPacks(root = process.cwd()): MarketplaceState {
  return saveMarketplaceState(emptyMarketplaceState(), marketplaceStatePath(root));
}

function sameAuthor(a: string, b: string): boolean {
  return authorLabel(a).toLowerCase() === authorLabel(b).toLowerCase();
}

function sameStack(teamEntry: TeamStackDefault, packEntry: TeamStackDefault): boolean {
  return (
    teamEntry.name.toLowerCase() === packEntry.name.toLowerCase() &&
    teamEntry.stackId === packEntry.stackId &&
    sameAuthor(teamEntry.author, packEntry.author)
  );
}

function sameCard(teamEntry: TeamReferenceCard, packEntry: TeamReferenceCard): boolean {
  return teamEntry.id === packEntry.id && sameAuthor(teamEntry.author, packEntry.author);
}

function sameRule(teamEntry: TeamHardRule, packEntry: TeamHardRule): boolean {
  return (
    teamEntry.id === packEntry.id &&
    teamEntry.text.toLowerCase() === packEntry.text.toLowerCase() &&
    sameAuthor(teamEntry.author, packEntry.author)
  );
}

/**
 * Uninstalls only the chosen pack's items. Items that another installed pack also has,
 * or items another source replaced, stay in .vortex/team.json.
 */
export function uninstallPack(
  packId: string,
  root = process.cwd(),
): { ok: true; team: TeamStandards; installed: InstalledMarketplacePack[] } | { ok: false; line: string } {
  const stateFile = marketplaceStatePath(root);
  const state = loadMarketplaceState(stateFile);
  const pack = state.installed.find((entry) => entry.id === packId);
  if (!pack) return { ok: false, line: `Could not uninstall ${packId}: that pack is not installed.` };
  const teamFile = teamFilePath(root);
  const current = loadTeam(teamFile);
  const remaining = state.installed.filter((entry) => entry.id !== packId);

  const stackDefaults = current.stackDefaults.filter((entry) => {
    const owned = pack.stackDefaults.find((item) => sameStack(entry, item));
    if (!owned) return true;
    const claimedByOther = remaining.some((other) => other.stackDefaults.some((item) => sameStack(entry, item)));
    return claimedByOther;
  });
  const referenceCards = current.referenceCards.filter((entry) => {
    const owned = pack.referenceCards.find((item) => sameCard(entry, item));
    if (!owned) return true;
    const claimedByOther = remaining.some((other) => other.referenceCards.some((item) => item.id === entry.id));
    return claimedByOther;
  });
  const hardRules = current.hardRules.filter((entry) => {
    const owned = pack.hardRules.find((item) => sameRule(entry, item));
    if (!owned) return true;
    const claimedByOther = remaining.some((other) =>
      other.hardRules.some((item) => item.id === entry.id && item.text.toLowerCase() === entry.text.toLowerCase()),
    );
    return claimedByOther;
  });

  const saved = saveTeam({ ...current, stackDefaults, referenceCards, hardRules }, teamFile);
  const savedState = saveMarketplaceState({ installed: remaining }, stateFile);
  return { ok: true, team: saved, installed: savedState.installed };
}
