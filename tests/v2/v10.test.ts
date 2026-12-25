import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTeamFile } from '../../src/v2/team.ts';
import { importTeamFromFile, loadTeam, teamFilePath } from '../../src/v2/teamStore.ts';
import {
  marketplaceAddsLine,
  marketplaceEmptyLine,
  marketplaceParseErrorLine,
  packFromBundleText,
  previewHasUsableItems,
} from '../../src/v2/marketplace.ts';
import {
  listSeedPacks,
  loadMarketplaceState,
  marketplaceStatePath,
  recordInstalledPack,
  uninstallPack,
} from '../../src/v2/marketplaceStore.ts';

describe('v10 marketplace: one bundle parser, local seeds and uninstall', () => {
  it('parses seed packs with the team parser and keeps author vortex seed', () => {
    const seeds = listSeedPacks(process.cwd());
    expect(seeds.map((pack) => pack.file).sort()).toEqual([
      'agent-console.json',
      'music-tool.json',
      'next-marketing.json',
      'static-portfolio.json',
      'supabase-app.json',
    ]);
    for (const pack of seeds) {
      expect(pack.author).toBe('vortex seed');
      expect(pack.name.length).toBeGreaterThan(0);
      expect(pack.description.length).toBeGreaterThan(0);
      expect(pack.stackDefaults.length).toBeGreaterThan(0);
      expect(marketplaceAddsLine(pack)).toMatch(/^Adds \d+ stacks?, \d+ cards?, \d+ rules?$/);
      const parsed = parseTeamFile(pack.content ?? '');
      expect(parsed.ok).toBe(true);
      if (parsed.ok) {
        expect(parsed.name).toBe(pack.name);
        expect(parsed.description).toBe(pack.description);
        expect(parsed.team.author).toBe('vortex seed');
      }
    }
  });

  it('uninstalls only the chosen pack and leaves the other pack items intact', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-marketplace-test-'));
    try {
      const file = teamFilePath(dir);
      const seeds = listSeedPacks(process.cwd());
      const staticPack = seeds.find((pack) => pack.file === 'static-portfolio.json');
      const nextPack = seeds.find((pack) => pack.file === 'next-marketing.json');
      expect(staticPack).toBeTruthy();
      expect(nextPack).toBeTruthy();
      if (!staticPack || !nextPack) return;
      let current = loadTeam(file);
      const first = importTeamFromFile(current, staticPack.content ?? '', '', file);
      expect(first.ok).toBe(true);
      if (!first.ok) return;
      current = first.team;
      expect(recordInstalledPack({ content: staticPack.content ?? '', id: staticPack.id, file: staticPack.file, source: 'seed', fallbackName: staticPack.name }, dir).ok).toBe(true);
      const second = importTeamFromFile(current, nextPack.content ?? '', '', file);
      expect(second.ok).toBe(true);
      if (!second.ok) return;
      current = second.team;
      expect(recordInstalledPack({ content: nextPack.content ?? '', id: nextPack.id, file: nextPack.file, source: 'seed', fallbackName: nextPack.name }, dir).ok).toBe(true);
      expect(current.hardRules.find((rule) => rule.id === 'no-gradient')?.text).toBe('No decorative gradients behind copy.');
      expect(loadMarketplaceState(marketplaceStatePath(dir)).installed).toHaveLength(2);

      const removed = uninstallPack(staticPack.id, dir);
      expect(removed.ok).toBe(true);
      if (!removed.ok) return;
      expect(removed.installed.map((pack) => pack.id)).toEqual([nextPack.id]);
      expect(removed.team.stackDefaults.map((entry) => entry.name)).toEqual(['Hosted Next.js app']);
      expect(removed.team.referenceCards.map((entry) => entry.id)).toEqual(['stripe', 'vercel', 'framer']);
      expect(removed.team.hardRules.map((rule) => rule.text)).toEqual(['No decorative gradients behind copy.']);
      expect(removed.team.referenceCards.every((entry) => entry.author === 'vortex seed')).toBe(true);
      expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(removed.team);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('returns one plain error line with the pack name for malformed or empty bundles', () => {
    expect(packFromBundleText('{ "name": "Broken pack", ', { fallbackName: 'broken-pack' }).ok).toBe(false);
    const bad = packFromBundleText('{ "name": "Broken pack", ', { fallbackName: 'broken-pack' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.line).toBe('Could not open broken-pack: This file is not valid JSON. Nothing was applied.');
      expect(bad.line).not.toMatch(/[\r\n]/);
    }
    const empty = packFromBundleText(
      JSON.stringify({ name: 'Empty pack', author: 'vortex seed', stackDefaults: [], referenceCards: [], hardRules: [] }),
      { fallbackName: 'empty-pack' },
    );
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.line).toBe('Could not open Empty pack: the bundle has no usable stack defaults, reference cards or hard rules. Nothing was applied.');
      expect(empty.line).not.toMatch(/[\r\n]/);
    }
    const parsed = parseTeamFile(JSON.stringify({ name: 'Empty pack', author: 'vortex seed', stackDefaults: [], referenceCards: [], hardRules: [] }));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(previewHasUsableItems(parsed.team)).toBe(false);
      expect(marketplaceEmptyLine(parsed.name)).toContain('Empty pack');
      expect(marketplaceParseErrorLine('broken-pack', 'This file is not valid JSON.')).toContain('broken-pack');
      expect(existsSync(marketplaceStatePath(join(tmpdir(), `vortex-marketplace-absent-${Date.now()}`)))).toBe(false);
    }
  });
});
