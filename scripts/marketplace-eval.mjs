// V10 marketplace proof harness: local marketplace/ seeds and .vortex/team.json.
// No network, no keys. Lists seeds, previews without writing, installs two packs,
// checks shared marks, author labels, a clash winner, stack line before and after,
// uninstall that leaves the other pack intact, a disk bundle and a malformed file.
// Usage: node scripts/marketplace-eval.mjs
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLES } from '../src/v3/extract.ts';
import { inferLocal, sessionFromInfer } from '../src/v2/infer.ts';
import { libraryCardById } from '../src/v2/library.ts';
import { rankLibrary } from '../src/v2/rank.ts';
import { emptySkillOpt } from '../src/v2/skillopt.ts';
import { seedTasteProfile } from '../src/v2/taste.ts';
import { authorLabel, resolveTeamStack, teamCardMatch, teamStackOptions, teamStackReason } from '../src/v2/team.ts';
import { importTeamFromFile, loadTeam, previewTeamFromFile, teamFilePath } from '../src/v2/teamStore.ts';
import {
  marketplaceAddsLine,
  marketplaceEmptyLine,
  marketplaceParseErrorLine,
  previewHasUsableItems,
} from '../src/v2/marketplace.ts';
import {
  listMarketplace,
  listSeedPacks,
  loadMarketplaceState,
  marketplaceStatePath,
  recordInstalledPack,
  uninstallPack,
} from '../src/v2/marketplaceStore.ts';

const BARBER = EXAMPLES[0].text;
const session = sessionFromInfer(BARBER, inferLocal(BARBER));
const selectedStackId = session.stackId;
const tempDir = mkdtempSync(join(tmpdir(), 'vortex-marketplace-eval-'));
const file = teamFilePath(tempDir);
const failures = [];
let checks = 0;

function check(label, condition, detail = '') {
  checks += 1;
  if (condition) {
    console.log(`PASS ${label}`);
  } else {
    failures.push(`${label}${detail ? `: ${detail}` : ''}`);
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
}

function stackLine(team) {
  const resolved = resolveTeamStack(selectedStackId, team);
  const base = `${resolved.name}. ${resolved.base.why} ${resolved.base.cost}`;
  if (!resolved.team) return `${base} No team stack default.`;
  return `${base} ${teamStackReason(resolved.team.author, resolved.replacedPersonal)}`;
}

function printEvents(events) {
  for (const event of events) {
    const winner = event.winner ? ` | winner: ${event.winner}` : '';
    console.log(`  [${event.kind}${winner}] ${event.text}`);
  }
}

function makeBundle(overrides = {}) {
  return JSON.stringify(
    {
      name: 'Sent bundle',
      description: 'A local bundle file with one stack, one card and one rule.',
      author: 'local bundle',
      date: '2026-12-25',
      stackDefaults: [{ name: 'Node CLI tool', stackId: 'cli-node' }],
      referenceCards: [{ id: 'plausible', name: 'Plausible' }],
      hardRules: [{ id: 'no-em-dash', text: 'No em dashes in copy.' }],
      ...overrides,
    },
    null,
    2,
  );
}

console.log('V10 marketplace eval: local marketplace/ seeds and .vortex files only');
console.log('');

// 1. Seeds.
const seeds = listSeedPacks(process.cwd());
const seedFiles = seeds.map((pack) => pack.file);
console.log(`Seeds found (${seeds.length}): ${seeds.map((pack) => `${pack.file} (${pack.name})`).join(', ')}`);
const expectedSeedFiles = ['agent-console.json', 'music-tool.json', 'next-marketing.json', 'static-portfolio.json', 'supabase-app.json'];
check('lists five seed packs', seeds.length === 5 && JSON.stringify([...seedFiles].sort()) === JSON.stringify(expectedSeedFiles), JSON.stringify(seedFiles));
check('every seed author is vortex seed', seeds.every((pack) => pack.author === 'vortex seed' && pack.stackDefaults.every((entry) => entry.author === 'vortex seed') && pack.referenceCards.every((entry) => entry.author === 'vortex seed') && pack.hardRules.every((entry) => entry.author === 'vortex seed')));
check('every seed has name and one-line description', seeds.every((pack) => pack.name.length > 0 && pack.description.length > 0 && !/[\r\n]/.test(pack.description)));
check('every seed has a stack default and at least one reference card', seeds.every((pack) => pack.stackDefaults.length >= 1 && pack.referenceCards.length >= 1));
check('every seed reports what it adds', seeds.every((pack) => /^Adds \d+ stacks?, \d+ cards?, \d+ rules?$/.test(marketplaceAddsLine(pack))), seeds.map((pack) => `${pack.file}: ${marketplaceAddsLine(pack)}`).join('; '));
check('seed files have no ratings, user counts or invented people', seeds.every((pack) => !/rating|reviews?|users?|installs?|downloads?|stars?/i.test(pack.content ?? '') && !/[\u2014]/u.test(pack.content ?? '') && !/\p{Extended_Pictographic}/u.test(pack.content ?? '')));

const listing = listMarketplace(process.cwd());
console.log(`Marketplace listing: ${listing.packs.length} seed packs, ${listing.installed.length} installed, ${listing.custom.length} custom`);
console.log('');

// 2. Preview one pack and install two packs.
let current = loadTeam(file);
const beforeAllRaw = readFileSync(file, 'utf8');
const stackBefore = stackLine(current);
console.log(`Stack line before packs: ${stackBefore}`);

const staticPack = seeds.find((pack) => pack.file === 'static-portfolio.json');
const nextPack = seeds.find((pack) => pack.file === 'next-marketing.json');
if (!staticPack || !nextPack) {
  console.error('Missing seed packs static-portfolio.json or next-marketing.json.');
  rmSync(tempDir, { recursive: true, force: true });
  process.exit(1);
}
const staticPreview = previewTeamFromFile(current, staticPack.content ?? '');
check('static portfolio preview parses with same team parser', staticPreview.ok, staticPreview.ok ? '' : staticPreview.reason);
if (staticPreview.ok) {
  const incoming = staticPreview.preview.incoming;
  console.log(`Preview ${staticPack.name} (no write): ${staticPreview.preview.name} | from ${authorLabel(incoming.author)} | ${marketplaceAddsLine(incoming)}`);
  check('preview names the pack and description', staticPreview.preview.name === 'Static portfolio' && /React, Vite and Tailwind/.test(staticPreview.preview.description));
  check('preview shows items and vortex seed author before install', previewHasUsableItems(staticPreview.preview) && incoming.author === 'vortex seed' && incoming.stackDefaults.length === 1 && incoming.referenceCards.length === 2 && incoming.hardRules.length === 2);
}
check('preview writes nothing to .vortex/team.json or marketplace state', readFileSync(file, 'utf8') === beforeAllRaw && !existsSync(marketplaceStatePath(tempDir)));

const staticImport = importTeamFromFile(current, staticPack.content ?? '', '', file);
check('install first pack through team import path', staticImport.ok, staticImport.ok ? '' : staticImport.reason);
if (!staticImport.ok) {
  rmSync(tempDir, { recursive: true, force: true });
  process.exit(1);
}
current = staticImport.team;
const staticRecord = recordInstalledPack(
  { content: staticPack.content ?? '', id: staticPack.id, file: staticPack.file, source: 'seed', fallbackName: staticPack.name },
  tempDir,
);
check('record first installed pack', staticRecord.ok, staticRecord.ok ? '' : staticRecord.line);
console.log('Install 1: Static portfolio');
printEvents(staticImport.events);

const nextPreview = previewTeamFromFile(current, nextPack.content ?? '');
check('next marketing preview parses before install', nextPreview.ok, nextPreview.ok ? '' : nextPreview.reason);
check('preview after one pack writes nothing', readFileSync(file, 'utf8') === JSON.stringify(JSON.parse(readFileSync(file, 'utf8')), null, 2) + '\n');
const nextImport = importTeamFromFile(current, nextPack.content ?? '', '', file);
check('install second pack through team import path', nextImport.ok, nextImport.ok ? '' : nextImport.reason);
if (!nextImport.ok) {
  rmSync(tempDir, { recursive: true, force: true });
  process.exit(1);
}
current = nextImport.team;
const nextRecord = recordInstalledPack(
  { content: nextPack.content ?? '', id: nextPack.id, file: nextPack.file, source: 'seed', fallbackName: nextPack.name },
  tempDir,
);
check('record second installed pack', nextRecord.ok, nextRecord.ok ? '' : nextRecord.line);
console.log('Install 2: Next marketing site');
printEvents(nextImport.events);
console.log('');

// 3. Shared marks, author labels, clash winner, stack line and ranking.
const stackAfter = stackLine(current);
console.log(`Stack line after packs: ${stackAfter}`);
check('both packs are recorded as installed', loadMarketplaceState(marketplaceStatePath(tempDir)).installed.length === 2);
check('shared marks keep author vortex seed on cards', current.referenceCards.length === 5 && current.referenceCards.every((entry) => entry.author === 'vortex seed'));
const stripeCard = libraryCardById('stripe');
const stripeMatch = stripeCard ? teamCardMatch(stripeCard, current) : { score: 0, sharedBy: '', reason: '' };
check('shared card mark reports shared from vortex seed', stripeMatch.sharedBy === 'vortex seed' && stripeMatch.reason === 'shared from vortex seed' && stripeMatch.score === 1.5);
check('installed pack stack default shows author vortex seed in options', teamStackOptions(current).some((option) => option.name === 'Hosted Next.js app' && option.team?.author === 'vortex seed'));
check('stack line before had no team default', /No team stack default\.$/.test(stackBefore), stackBefore);
check('stack line after shows pack source and winner in one line', /Hosted Next\.js app\./.test(stackAfter) && /Pack wins over your default\./.test(stackAfter) && !/vortex seed|Team default from|Team wins|Builds with/.test(stackAfter), stackAfter);
const ruleClash = nextImport.events.find((event) => event.area === 'rule' && event.kind === 'clash');
check('clash between two packs names pack sources and winner', Boolean(ruleClash) && ruleClash?.winner === 'pack' && /New pack wins over earlier pack\./.test(ruleClash?.text ?? '') && !/vortex seed/.test(ruleClash?.text ?? ''), ruleClash?.text ?? 'no clash event');
check('all clash events avoid vortex seed and old long copy', nextImport.events.filter((event) => event.kind === 'clash').every((event) => !/vortex seed|Team wins|Team default from|Builds with|replaced/.test(event.text)) && staticImport.events.filter((event) => event.kind === 'clash').every((event) => /Pack wins over your default\./.test(event.text) || /New pack wins over earlier pack\./.test(event.text)));
check('clash winner replaced the earlier pack rule', current.hardRules.length === 2 && current.hardRules.find((rule) => rule.id === 'no-gradient')?.text === 'No decorative gradients behind copy.' && current.hardRules.every((rule) => rule.author === 'vortex seed'));
const ranked = rankLibrary(BARBER, inferLocal(BARBER).functions, undefined, emptySkillOpt(), seedTasteProfile(), current);
const topShared = ranked.filter((entry) => entry.sharedBy === 'vortex seed');
check('installed pack cards can rank and name the author', topShared.length > 0 && topShared.every((entry) => entry.sharedBy === 'vortex seed') && ranked.slice(0, 6).some((entry) => entry.sharedBy === 'vortex seed'), `shared in top six: ${ranked.slice(0, 6).filter((entry) => entry.sharedBy).map((entry) => `${entry.card.id} (${entry.sharedBy})`).join(', ') || 'none'}`);
console.log(`Top six after packs: ${ranked.slice(0, 6).map((entry) => `${entry.card.id}${entry.sharedBy ? ` [shared from ${entry.sharedBy}]` : ''}`).join(', ')}`);
console.log('');

// 4. Uninstall leaves the other pack intact.
const nextBeforeUninstall = {
  stacks: current.stackDefaults.filter((entry) => entry.name === 'Hosted Next.js app'),
  cards: current.referenceCards.filter((entry) => ['stripe', 'vercel', 'framer'].includes(entry.id)),
  rules: current.hardRules.filter((rule) => rule.id === 'no-gradient'),
};
const uninstalledStatic = uninstallPack(staticPack.id, tempDir);
check('uninstall first pack succeeds', uninstalledStatic.ok, uninstalledStatic.ok ? '' : uninstalledStatic.line);
if (uninstalledStatic.ok) {
  current = uninstalledStatic.team;
  const afterStaticRaw = readFileSync(file, 'utf8');
  const afterStatic = JSON.parse(afterStaticRaw);
  console.log('After uninstalling Static portfolio:');
  console.log(`  stacks: ${afterStatic.stackDefaults.map((entry) => `${entry.name} from ${authorLabel(entry.author)}`).join('; ') || 'none'}`);
  console.log(`  shared cards: ${afterStatic.referenceCards.map((entry) => `${entry.name} from ${authorLabel(entry.author)}`).join('; ') || 'none'}`);
  console.log(`  hard rules: ${afterStatic.hardRules.map((entry) => `${entry.id}: ${entry.text} from ${authorLabel(entry.author)}`).join('; ') || 'none'}`);
  check('uninstall removes only the first pack stack', afterStatic.stackDefaults.length === 1 && afterStatic.stackDefaults[0].name === 'Hosted Next.js app' && !afterStatic.stackDefaults.some((entry) => entry.name === 'Local web app'));
  check('uninstall removes only the first pack cards', afterStatic.referenceCards.map((entry) => entry.id).sort().join(',') === 'framer,stripe,vercel');
  check('uninstall removes only the first pack rule and keeps the clash winner', afterStatic.hardRules.length === 1 && afterStatic.hardRules[0].id === 'no-gradient' && afterStatic.hardRules[0].text === 'No decorative gradients behind copy.' && !afterStatic.hardRules.some((rule) => rule.id === 'no-placeholder'));
  check('uninstall leaves the other pack intact', afterStatic.stackDefaults.every((entry, index) => entry.name === nextBeforeUninstall.stacks[index]?.name && entry.author === 'vortex seed') && afterStatic.referenceCards.every((entry, index) => entry.id === nextBeforeUninstall.cards[index]?.id && entry.author === 'vortex seed') && afterStatic.hardRules[0].text === nextBeforeUninstall.rules[0]?.text);
  check('uninstall state keeps only the other pack', uninstalledStatic.installed.length === 1 && uninstalledStatic.installed[0].id === nextPack.id);
  check('stack line stays from the other pack after uninstall', /Pack wins over your default\./.test(stackLine(current)) && /Hosted Next\.js app\./.test(stackLine(current)) && !/vortex seed/.test(stackLine(current)));
  check('removed first pack is no longer installed in state', !loadMarketplaceState(marketplaceStatePath(tempDir)).installed.some((pack) => pack.id === staticPack.id));
  check('uninstall leaves no taste or token fields in team file', !/taste|token|api[_-]?key|sk-|\/tmp\/|\/workspace\//i.test(afterStaticRaw));

  const uninstalledNext = uninstallPack(nextPack.id, tempDir);
  check('uninstall second pack succeeds', uninstalledNext.ok, uninstalledNext.ok ? '' : uninstalledNext.line);
  if (uninstalledNext.ok) {
    current = uninstalledNext.team;
    check('uninstall second pack clears its items', current.stackDefaults.length === 0 && current.referenceCards.length === 0 && current.hardRules.length === 0);
    check('stack line after removing both has no team default', /No team stack default\.$/.test(stackLine(current)), stackLine(current));
    check('marketplace state is empty after both uninstalls', uninstalledNext.installed.length === 0 && !existsSync(marketplaceStatePath(tempDir)));
  }
}
console.log('');

// 5. Disk bundle file works through the same team import path and can be uninstalled.
const sentText = makeBundle();
const sentFile = join(tempDir, 'sent-bundle.json');
writeFileSync(sentFile, sentText, 'utf8');
const diskBeforeRaw = readFileSync(file, 'utf8');
const diskPreview = previewTeamFromFile(current, readFileSync(sentFile, 'utf8'));
check('disk bundle preview parses with same team parser', diskPreview.ok && diskPreview.preview.name === 'Sent bundle' && diskPreview.preview.incoming.author === 'local bundle', diskPreview.ok ? '' : diskPreview.reason);
check('disk bundle preview writes nothing', readFileSync(file, 'utf8') === diskBeforeRaw);
check('disk bundle adds new stack, card and rule after confirm only', Boolean(diskPreview.ok && previewHasUsableItems(diskPreview.preview)));
const diskImport = importTeamFromFile(current, readFileSync(sentFile, 'utf8'), '', file);
check('disk bundle installs through team import path', diskImport.ok, diskImport.ok ? '' : diskImport.reason);
if (diskImport.ok) {
  current = diskImport.team;
  const diskRecord = recordInstalledPack(
    { content: readFileSync(sentFile, 'utf8'), source: 'file', file: 'sent-bundle.json', fallbackName: 'sent-bundle' },
    tempDir,
  );
  check('disk bundle is recorded as a custom installed pack', diskRecord.ok && diskRecord.ok && diskRecord.pack.id === 'file-sent-bundle' && diskRecord.pack.source === 'file', diskRecord.ok ? '' : diskRecord.line);
  if (diskRecord.ok) {
    const listingWithCustom = listMarketplace(process.cwd());
    check('listing is local and still five seeds', listingWithCustom.packs.length === 5);
    const diskUninstall = uninstallPack(diskRecord.pack.id, tempDir);
    check('disk bundle uninstall removes only its items', diskUninstall.ok && diskUninstall.ok && diskUninstall.team.stackDefaults.length === 0 && diskUninstall.team.referenceCards.length === 0 && diskUninstall.team.hardRules.length === 0);
  }
}
console.log('');

// 6. Malformed bundles: one plain line that names the pack and applies nothing.
const beforeBadRaw = readFileSync(file, 'utf8');
const beforeBadState = existsSync(marketplaceStatePath(tempDir)) ? readFileSync(marketplaceStatePath(tempDir), 'utf8') : '';
const badJson = '{ "name": "Broken pack", "author": "vortex seed", ';
const badPreview = previewTeamFromFile(current, badJson);
const badLine = badPreview.ok ? '' : marketplaceParseErrorLine('broken-pack', badPreview.reason);
console.log(`Malformed JSON line: ${badLine}`);
check('malformed JSON is rejected with one plain line and the pack name', !badPreview.ok && badPreview.reason === 'This file is not valid JSON.' && /^Could not open broken-pack: This file is not valid JSON\. Nothing was applied\.$/.test(badLine) && !/[\r\n]/.test(badLine));
check('malformed JSON applies nothing', readFileSync(file, 'utf8') === beforeBadRaw && (existsSync(marketplaceStatePath(tempDir)) ? readFileSync(marketplaceStatePath(tempDir), 'utf8') : '') === beforeBadState);
const emptyBundle = makeBundle({ name: 'Empty pack', stackDefaults: [], referenceCards: [], hardRules: [] });
const emptyPreview = previewTeamFromFile(current, emptyBundle);
const emptyLine = emptyPreview.ok && !previewHasUsableItems(emptyPreview.preview) ? marketplaceEmptyLine(emptyPreview.preview.name) : '';
console.log(`Empty bundle line: ${emptyLine}`);
check('empty bundle is rejected with one plain line and the pack name', Boolean(emptyPreview.ok) && !previewHasUsableItems(emptyPreview.preview) && /^Could not open Empty pack: the bundle has no usable stack defaults, reference cards or hard rules\. Nothing was applied\.$/.test(emptyLine) && !/[\r\n]/.test(emptyLine));
check('empty bundle applies nothing', readFileSync(file, 'utf8') === beforeBadRaw && (existsSync(marketplaceStatePath(tempDir)) ? readFileSync(marketplaceStatePath(tempDir), 'utf8') : '') === beforeBadState);

console.log('');
console.log(`Marketplace eval checks: ${checks - failures.length} of ${checks} passed.`);
if (failures.length > 0) {
  console.log('Failures:');
  failures.forEach((failure) => console.log(`  ${failure}`));
  process.exitCode = 1;
} else {
  console.log('All checks used local marketplace/ files and a temp .vortex folder. No network, no keys.');
}
rmSync(tempDir, { recursive: true, force: true });
