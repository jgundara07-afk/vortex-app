// Gate 4 dogfood fixes and artifact checks. Deterministic compiler only; no model lane.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileFlow, parseCustomHexes } from '../src/compiler/index.ts';

const GALAXY_HEX = 'ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52';

const GALAXY = {
  idea: 'a private, local-first Windows desktop music library for the music you own',
  name: { value: 'Galaxy Music Library', status: 'explicit' as const },
  answers: {
    idea: 'a private, local-first Windows desktop music library for the music you own',
    who: 'one person who owns local music files on a Windows PC; no accounts, no cloud sync',
    features: 'Import local audio or a folder; dedupe by SHA-256 content hash; play with WebAudio 10-band EQ, equal-power crossfade, ReplayGain and gapless; OS media keys through Media Session; MusicBrainz metadata lookup and LRCLIB synced lyrics; local MCP server over stdio and 127.0.0.1 HTTP; Markdown vault notes.',
    look: 'Cosmic Plum: dark starfield; ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52; Inter Variable for UI and IBM Plex Mono for labels.',
    success: 'On Windows, import local audio, play albums with speakers EQ, crossfade, gapless and media keys, edit metadata with provenance, and prove MCP edit rollback; Windows install and real speakers are not proven yet (Linux/headless only).',
    antiVision: 'No accounts, no streaming subscriptions, no telemetry, no cloud sync, no fake lossless claims, no auto-delete.',
    skill: 'Existing beta app, version 0.2.0, on GitHub',
    time: 'existing repo; no new build timebox stated',
    anythingElseSpecific: 'Tauri 2 desktop shell with bundled Node 24 runtime and SQLite; mobile PWA is a cached library preview only; Electron is not the shell.',
  },
  paletteInput: { mode: 'custom-hex' as const, value: GALAXY_HEX },
};

const AVALANCHE = {
  idea: 'a precision tool for individuals to make cold outreach as easy as possible to track and send out',
  name: { value: 'Avalanche', status: 'explicit' as const },
  answers: {
    idea: 'a precision tool for individuals to make cold outreach as easy as possible to track and send out',
    who: 'individuals doing cold outreach; Jatin is user zero',
    features: 'Campaign board with campaign list and detail panel; next-action queue; reply/status states; research briefs with sourced facts; writer with voice rules and human approval before send; sending and deliverability tracking.',
    look: 'Product UI: simple and intuitive, maximum three UI colors, solid blocks, clear boundaries. Marketing hero: black-ink, weathered-print, low-resolution graphic energy.',
    success: 'A visual browser prototype: marketing hero plus product UI with working campaign select, next-action check-off, status filter and progress updates.',
    antiVision: 'No volume cannons, no 200k emails/mo, no invented metrics; no sending without human approval; no invented personalization.',
    skill: 'Prototype brief, no repo yet',
    time: 'design prototype; no build timebox stated',
    anythingElseSpecific: 'Static site, no backend, no external assets or trackers. Optional snowboarder mini-game is only a backlog idea, not MVP.',
  },
};

describe('Gate 4 dogfood fixes', () => {
  it('named custom hex roles keep dark ground and light ink instead of guessing by lightness', () => {
    const design = parseCustomHexes(GALAXY_HEX);
    expect(design.packId).toBe('default-clean');
    const hex = (name: string) => design.tokens.find((t) => t.name === name)?.hex;
    expect(hex('ground')).toBe('#120E1E');
    expect(hex('surface')).toBe('#1B1530');
    expect(hex('ink')).toBe('#F4F0FF');
    expect(hex('soft')).toBe('#A99BC7');
    expect(hex('accent')).toBe('#7B2D8E');
    expect(hex('line')).toBe('#332A52');
    expect(hex('raised')).toBe('#241B42');
    expect(hex('bright')).toBe('#A855F7');
    expect(hex('glow')).toBe('#C9A7EB');
    const prov = design.paletteProvenance ?? [];
    expect(prov).toHaveLength(design.tokens.length);
    expect(prov.every((p) => p.provenance === 'explicit')).toBe(true);
  });

  it('custom palette on default-clean keeps the pack and passes style-obedience', () => {
    const { graph, lint } = compileFlow({ ...GALAXY, paletteInput: { mode: 'custom-hex', value: '#102A2E #F4EFE6 #E4572E' } });
    expect(graph.stylePackIds).toEqual(['default-clean']);
    expect(graph.design.packId).toBe('default-clean');
    expect(lint.checks.find((c) => c.id === 'style-obedience')?.pass).toBe(true);
    expect(lint.pass).toBe(true);
  });

  it('explicit Inter and IBM Plex Mono override the default type and do not leave stale pack copy', () => {
    const { graph } = compileFlow(GALAXY);
    expect(graph.design.packId).toBe('default-clean');
    expect(graph.design.typography.map((t) => t.font)).toContain('Inter Variable');
    expect(graph.design.typography.map((t) => t.font)).toContain('IBM Plex Mono');
    expect(graph.design.typography.some((t) => t.font === 'Space Grotesk')).toBe(false);
    expect(graph.outputs.designMd).not.toContain('Space Grotesk');
    expect(graph.outputs.designMd).not.toContain('Galaxy Night palette');
    expect(graph.outputs.designMd).toContain('Inter Variable');
    expect(graph.nodes.some((n) => n.id === 'design.typography' && n.source === 'explicit')).toBe(true);
  });

  it('desktop Galaxy brief uses Tauri 2, Node 24 and SQLite instead of the browser-only pack default', () => {
    const { graph, lint } = compileFlow(GALAXY);
    const prompt = graph.outputs.promptMd;
    expect(lint.pass).toBe(true);
    expect(graph.domainPackIds).toEqual(['music-library']);
    expect(prompt).toContain('Runtime: Windows desktop app: Tauri 2 shell (Rust) with a bundled Node 24 local API and SQLite');
    expect(prompt).toContain('Node.js 24 local API + built-in node:sqlite');
    expect(prompt).toContain('npm run tauri:build');
    expect(prompt).toContain('Media Session');
    expect(prompt).toContain('10-band');
    expect(prompt).toContain('schema v9');
    expect(prompt).not.toContain('Browser static site');
    expect(prompt).not.toContain('read-only MCP endpoint');
    expect(prompt).not.toContain('write requests return 405');
    expect(prompt).toContain('src-tauri/src/main.rs');
    expect(prompt).not.toContain('src/screens/Library.tsx');
  });

  it('classification ignores anti-vision bans and backlog sentences', () => {
    const { graph, lint } = compileFlow(AVALANCHE);
    expect(graph.classification.domain).not.toBe('commerce-store');
    expect(graph.classification.domain).not.toBe('learning-game');
    expect(graph.classification.domain).not.toBe('dashboard-analytics');
    expect(graph.domainPackIds).toEqual(['campaign-outreach']);
    expect(graph.classification.domain).toBe('campaign-outreach');
    expect(graph.classification.shape).toBe('tracker');
    expect(graph.classification.genericFallback).toBe(false);
    expect(graph.domainPackIds).not.toContain('generic-web-app');
    expect(graph.design.packId).toBe('avalanche-ink');
    expect(graph.design.tokens).toHaveLength(3);
    expect(graph.design.maxUiColors).toBe(3);
    expect(graph.outputs.promptMd).not.toContain('no domain specificity claimed');
    expect(lint.pass).toBe(true);
  });

  it('writes both real dogfood artifact sets with four compiled outputs and lane off', () => {
    const root = join(process.cwd(), 'docs', 'dogfood');
    for (const key of ['galaxy', 'avalanche']) {
      for (const file of ['ARCHITECTURE.md', 'DESIGN.md', 'VORTEX-PROMPT.md', 'INFERENCE.json', 'BRIEF.json', 'GATES.md', 'GATES.json']) {
        expect(existsSync(join(root, key, file))).toBe(true);
      }
      const inference = JSON.parse(readFileSync(join(root, key, 'INFERENCE.json'), 'utf8'));
      expect(inference.fidelity.modelLane).toBe('off');
      expect(inference.fidelity.label).toBe('Built from Vortex rules. No model lane ran.');
      const gates = JSON.parse(readFileSync(join(root, key, 'GATES.json'), 'utf8'));
      expect(gates.lane).toBe('off');
      expect(gates.pass).toBe(true);
      expect(gates.total).toBe(gates.passed);
    }
    const galaxyPrompt = readFileSync(join(root, 'galaxy', 'VORTEX-PROMPT.md'), 'utf8');
    expect(galaxyPrompt).toContain('Tauri 2');
    expect(galaxyPrompt).toContain('SQLite');
    const galaxyInference = JSON.parse(readFileSync(join(root, 'galaxy', 'INFERENCE.json'), 'utf8'));
    expect(galaxyInference.architectureHash).toBe(JSON.parse(readFileSync(join(root, 'galaxy', 'GATES.json'), 'utf8')).hashes.architectureHash);
    const galaxyArch = readFileSync(join(root, 'galaxy', 'ARCHITECTURE.md'), 'utf8');
    expect(galaxyArch).toContain('Tauri 2');
    expect(galaxyArch).toContain('#120E1E');
  });
});
