// Gate 4 dogfood: run the deterministic compiler (model lane off) on two real projects.
// All facts below come from the Galaxy repo at 908c548 and the read-only vault notes.
// Nothing is written to the Galaxy repo or the vault. No fixture project data is invented.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFlow, parseDump } from '../src/compiler/index.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'dogfood');

const BRIEFS = [
  {
    key: 'galaxy',
    title: 'Galaxy Music Library',
    lane: 'off',
    sources: [
      'repo jgundara07-afk/galaxy-music-library at 908c548f3cba1bae140ab350d4b409800a3862d8 (read-only clone)',
      'galaxy-music-library README.md (version 0.2.0, What it does, beta limits matrix)',
      'galaxy-music-library docs/DESIGN.md (Cosmic Plum tokens, Inter Variable + IBM Plex Mono)',
      'galaxy-music-library package.json (Tauri 2, React 19, Vite 7, Node backend scripts)',
      'galaxy-music-library server/db.mjs (SQLite migrations through v9-research-provenance)',
      'galaxy-music-library src/lib/playerStore.ts, src/lib/audioEngine.ts (10-band EQ, crossfade, ReplayGain, gapless, Media Session)',
      'vault Freebuff messages/Galaxy/GALAXY-QUICK-DELTA.md, GALAXY-V3-MOAT.md, GALAXY-PASS2.md (tokens, schema v9, MCP scope)',
      'vault Freebuff messages/Galaxy/GALAXY-FINALIZE-V2.md (design tokens and feature list)',
    ],
    note: 'The task text said Electron shell. The real repo uses Tauri 2 (README, src-tauri, package.json), so this brief records Tauri 2 and states that Electron is not the shell. Mobile PWA is a cached library preview only. Nothing in the repo was changed.',
    dump: [
      'Galaxy Music Library is a private, local-first Windows desktop music library for the music you own, plus YouTube videos and playlists you have permission to save.',
      'Who it is for: one person who owns local music files on a Windows PC; no accounts, no sharing, no social feed, no telemetry, and no cloud sync.',
      'It should import local audio files or a folder and dedupe by SHA-256 content hash; play with a WebAudio 10-band equalizer, equal-power crossfade, ReplayGain and gapless; handle OS media keys through Media Session; look up MusicBrainz metadata and LRCLIB synced lyrics; and run a local MCP server over stdio and 127.0.0.1 HTTP.',
      'Look: Cosmic Plum dark starfield; ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52; Inter Variable for UI and IBM Plex Mono for labels; 8 px controls and 12 px panels.',
      'Done when the app imports local audio, plays albums with speakers EQ, crossfade, gapless and media keys, edits metadata with provenance, and proves MCP edit rollback; Windows install and real speakers are not proven yet (Linux/headless only).',
      'Never add accounts, streaming subscriptions, a public download service, a social feed, recommendations, telemetry, cloud sync, fake lossless claims, or auto-delete.',
      'Existing beta app, version 0.2.0, on GitHub; Tauri 2 desktop shell with bundled Node 24 runtime and SQLite; mobile PWA is a cached library preview only; Electron is not the shell; no new build timebox stated.',
    ].join(' '),
    answers: {
      idea: 'a private, local-first Windows desktop music library for the music you own, plus YouTube videos and playlists you have permission to save',
      who: 'one person who owns local music files on a Windows PC; no accounts, no sharing, no social feed, no telemetry, no cloud sync',
      features: 'Import local audio or a folder; dedupe by SHA-256 content hash; play with WebAudio 10-band EQ, equal-power crossfade, ReplayGain and gapless; OS media keys through Media Session; MusicBrainz metadata lookup and LRCLIB synced lyrics; local MCP server over stdio and 127.0.0.1 HTTP; stats from counted plays; Markdown vault notes.',
      look: 'Cosmic Plum: dark starfield background; ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52; Inter Variable for UI and IBM Plex Mono for labels; 8 px controls and 12 px panels.',
      success: 'On Windows, import local audio, play albums with speakers EQ, crossfade, gapless and media keys, edit metadata with provenance, and prove MCP edit rollback; Windows install and real speakers are not proven yet (Linux/headless only).',
      antiVision: 'No accounts, no streaming subscriptions, no public download service, no social feed, no recommendations, no telemetry, no cloud sync, no fake lossless claims, no auto-delete.',
      skill: 'Existing beta app, version 0.2.0, on GitHub',
      time: 'existing repo; no new build timebox stated',
      anythingElseSpecific: 'Tauri 2 desktop shell with bundled Node 24 runtime and SQLite; mobile PWA is a cached library preview only; Electron is not the shell.',
    },
    name: { value: 'Galaxy Music Library', status: 'explicit' },
    paletteInput: {
      mode: 'custom-hex',
      value: 'ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52',
    },
  },
  {
    key: 'avalanche',
    title: 'Avalanche Visual Prototype',
    lane: 'off',
    sources: [
      'vault 00-INBOX/Avalanche Aesthetic.md (Dec 3 direction: goggles/visor mountain, plume, max 3 UI colors, solid blocks)',
      'vault 02-PROJECTS-QUESTS/Avalanche Positioning.md (locked 2026-12-23 positioning and anti-volume-cannon contrast)',
      'vault 02-PROJECTS-QUESTS/Avalanche Writer Skill.md (writer rules, human approval before send, four-agent roles)',
      'vault 02-PROJECTS-QUESTS/Avalanche Four Agent Framework.md (research, writer, inbox/sending, planning)',
      'vault 02-PROJECTS-QUESTS/Avalanche/People Notes.md and Writing Audit 2026-12-23.md (voice context, user zero)',
      'vault Freebuff messages/Avalanche Visual Prototype/PROMPT.md (prototype brief, two views, definition of done)',
    ],
    note: 'Avalanche has no GitHub repo and no shipped code. Notes are enough for a real brief, but all product UI is a prototype. No user counts, revenue, email volume or performance numbers are stated in the notes, so none are invented here. The visual identity is a brief direction, not a finished palette.',
    dump: [
      'Avalanche is a precision tool for individuals to make cold outreach as easy as possible to track and send out.',
      'Who it is for: individuals doing cold outreach; Jatin is user zero.',
      'It should show a campaign board with a campaign list and detail panel, a next-action queue, reply and status states, sourced research briefs, a writer with voice rules and human approval before send, sending and deliverability tracking, and follow-up planning so nothing is forgotten.',
      'Look: product UI is simple and intuitive with a maximum of three UI colors, solid blocks and clear boundaries; the marketing hero is black-ink, weathered-print, low-resolution graphic energy with a goggles mark and mountain reflected in the visor.',
      'Done when a visual browser prototype shows the marketing hero plus product UI with working campaign select, next-action check-off, status filter, progress updates, keyboard access, mobile responsive and reduced motion.',
      'Never add volume cannons, 200k emails/mo, side domains, autopilot, invented metrics, Google Docs cold templates, AI-slop emails, sending without human approval or invented personalization.',
      'Existing prototype brief, no repo yet; no build timebox stated; static site, minimal dependencies, no backend, no paid anything, no external assets or trackers.',
      'Optional snowboarder mini-game is only a backlog idea, not MVP.',
    ].join(' '),
    answers: {
      idea: 'a precision tool for individuals to make cold outreach as easy as possible to track and send out',
      who: 'individuals doing cold outreach; Jatin is user zero',
      features: 'Campaign board with campaign list and detail panel; next-action queue; reply/status states; research briefs with sourced facts; writer with voice rules and human approval before send; sending and deliverability tracking; follow-up planning so nothing is forgotten.',
      look: 'Product UI: simple and intuitive, maximum three UI colors, solid blocks, clear boundaries, campaigns and next actions organize the screen. Marketing hero: black-ink, weathered-print, low-resolution graphic energy, goggles mark with mountain reflected in visor, snow plume mark.',
      success: 'A visual browser prototype: marketing hero plus product UI with working campaign select, next-action check-off, status filter, progress updates, keyboard access, mobile responsive, reduced motion.',
      antiVision: 'No volume cannons: no 200k emails/mo, no side domains, no autopilot, no invented metrics; no Google Docs with cold templates; no AI-slop emails; no sending without human approval; no invented personalization.',
      skill: 'Prototype brief, no repo yet',
      time: 'design prototype; no build timebox stated',
      anythingElseSpecific: 'Static site, minimal dependencies, no backend, no paid anything, no external assets or trackers. Optional snowboarder mini-game is only a backlog idea, not MVP.',
    },
    name: { value: 'Avalanche', status: 'explicit' },
  },
];

const lines = [];
for (const brief of BRIEFS) {
  const dir = join(OUT, brief.key);
  mkdirSync(dir, { recursive: true });
  const dumpParse = parseDump(brief.dump);
  const input = {
    idea: brief.answers.idea,
    answers: brief.answers,
    name: brief.name,
    ...(brief.paletteInput ? { paletteInput: brief.paletteInput } : {}),
  };
  const result = compileFlow(input); // model lane off: deterministic only
  const { graph, lint } = result;
  if (graph.fidelity.modelLane !== 'off' || graph.fidelity.label !== 'Built from Vortex rules. No model lane ran.') {
    throw new Error(`${brief.key}: unexpected lane label ${graph.fidelity.label}`);
  }
  writeFileSync(join(dir, 'ARCHITECTURE.md'), graph.outputs.architectureMd);
  writeFileSync(join(dir, 'DESIGN.md'), graph.outputs.designMd);
  writeFileSync(join(dir, 'VORTEX-PROMPT.md'), graph.outputs.promptMd);
  writeFileSync(join(dir, 'INFERENCE.json'), graph.outputs.inferenceJson);
  writeFileSync(join(dir, 'BRIEF.json'), JSON.stringify({
    project: brief.title,
    lane: 'off',
    laneLabel: graph.fidelity.label,
    sources: brief.sources,
    note: brief.note,
    dump: brief.dump,
    dumpFills: dumpParse.fills.map((f) => ({ answerId: f.answerId, quote: f.quote, rule: f.rule })),
    dumpRemaining: dumpParse.remainingIds,
    answers: brief.answers,
    name: brief.name,
    paletteInput: brief.paletteInput ?? null,
  }, null, 2) + '\n');
  const gateJson = {
    project: brief.title,
    lane: 'off',
    laneLabel: graph.fidelity.label,
    pass: lint.pass,
    passed: lint.passed,
    total: lint.checks.length,
    blockingFailures: lint.blockingFailures,
    domainPackIds: graph.domainPackIds,
    domain: graph.classification.domain,
    shape: graph.classification.shape,
    confidence: graph.classification.confidence,
    genericFallback: graph.classification.genericFallback,
    fallbackLabel: graph.classification.fallbackLabel,
    stylePackIds: graph.stylePackIds,
    designPackId: graph.design.packId,
    scaling: graph.scaling.label,
    name: graph.name,
    hashes: { promptHash: graph.outputs.promptHash, architectureHash: graph.outputs.architectureHash },
    checks: lint.checks,
  };
  writeFileSync(join(dir, 'GATES.json'), JSON.stringify(gateJson, null, 2) + '\n');
  const gateMd = [
    `# Gate results: ${brief.title}`,
    '',
    `Lane: off. Label: ${graph.fidelity.label}`,
    `Result: ${lint.pass ? 'PASS' : 'FAIL'} ${lint.passed}/${lint.checks.length} gates`,
    `Domain pack: ${graph.domainPackIds.join(', ')} (classified ${graph.classification.domain} / ${graph.classification.shape}, fallback=${graph.classification.genericFallback})`,
    `Style: ${graph.design.packId} (${graph.stylePackIds.join(', ')})`,
    `Scaling: ${graph.scaling.label}`,
    `Name: ${graph.name.value} (${graph.name.provenance})`,
    `Hashes: prompt ${graph.outputs.promptHash}; architecture ${graph.outputs.architectureHash}`,
    '',
    ...lint.checks.map((c) => `- ${c.pass ? 'PASS' : 'FAIL'} **${c.id}**: ${c.detail}`),
    '',
  ].join('\n');
  writeFileSync(join(dir, 'GATES.md'), gateMd);
  lines.push(`${brief.key}: ${lint.pass ? 'PASS' : 'FAIL'} ${lint.passed}/${lint.checks.length} | domain=${graph.domainPackIds[0]} (${graph.classification.domain}/${graph.classification.shape}) | style=${graph.design.packId} | scaling=${graph.scaling.label} | dumpFills=${dumpParse.fills.length}`);
  for (const c of lint.checks) if (!c.pass) lines.push(`  FAIL ${c.id}: ${c.detail}`);
}
console.log(lines.join('\n'));
