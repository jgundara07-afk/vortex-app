import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/v3/extract.ts';
import { compileV2 } from '../../src/v2/compileV2.ts';
import { inferLocal, sessionFromInfer } from '../../src/v2/infer.ts';
import { LIBRARY } from '../../src/v2/library.ts';
import { lintPrompt } from '../../src/v2/lint.ts';
import { rankLibrary } from '../../src/v2/rank.ts';
import { emptyTasteProfile, formatTasteMarkdown, seedTasteProfile } from '../../src/v2/taste.ts';
import { saveTaste, tasteFilePath } from '../../src/v2/tasteStore.ts';
import {
  applyTeamImport,
  authorLabel,
  buildTeamExport,
  emptyTeamStandards,
  formatTeamJson,
  mergeTeamStandards,
  normalizeTeamStandards,
  parseTeamFile,
  previewTeamImport,
  resolveTeamStack,
  teamCardMatch,
  teamRuleLabel,
  teamStackOptions,
  type TeamExportSelection,
  type TeamStandards,
} from '../../src/v2/team.ts';
import { clearTeam, importTeamFromFile, loadTeam, previewTeamFromFile, saveTeam, teamExportPath, teamFilePath, writeTeamExport } from '../../src/v2/teamStore.ts';

const BARBER = EXAMPLES[0].text;

describe('v8 team standards: local .vortex/team.json and safe export', () => {
  it('creates a plain readable team file with author, date and three lists', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-team-test-'));
    try {
      const file = teamFilePath(dir);
      expect(file).toBe(join(dir, '.vortex', 'team.json'));
      const loaded = loadTeam(file);
      expect(existsSync(file)).toBe(true);
      expect(loaded).toEqual(emptyTeamStandards());
      const text = readFileSync(file, 'utf8');
      const parsed = JSON.parse(text) as Record<string, unknown>;
      expect(Object.keys(parsed).sort()).toEqual(['author', 'date', 'hardRules', 'referenceCards', 'stackDefaults']);
      expect(Array.isArray(parsed.stackDefaults)).toBe(true);
      expect(Array.isArray(parsed.referenceCards)).toBe(true);
      expect(Array.isArray(parsed.hardRules)).toBe(true);
      expect(text.endsWith('\n')).toBe(true);
      expect(text).not.toContain('\u2014');
      expect(loadTeam(file)).toEqual(loaded);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('exports only chosen items and never taste lines, local paths or tokens', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-team-test-'));
    try {
      expect(() => buildTeamExport({ author: '   ' })).toThrow('Add an author name to share.');
      const selection = {
        author: ' Priya ',
        date: '2026-12-25',
        stackDefaults: [
          { name: 'Local web app', stackId: 'hosted-web' },
          { name: 'local web app', stackId: 'local-web' },
          { name: 'Bad stack', stackId: 'not-a-stack' },
        ],
        referenceCards: [{ id: LIBRARY[0].id }, { id: 'missing-card', name: 'Nope' }],
        hardRules: [
          { id: 'no-emoji', text: 'No emoji in any UI.' },
          { id: 'no-emoji', text: 'No emoji in any UI.' },
          { text: 'No gradients in any UI.' },
        ],
        tasteLines: ['Personal taste line that must not leak.'],
        localPath: '/tmp/private/project',
        token: 'sk-secret-token',
      } as unknown as TeamExportSelection;
      const payload = buildTeamExport(selection);
      expect(Object.keys(payload).sort()).toEqual(['author', 'date', 'hardRules', 'referenceCards', 'stackDefaults']);
      expect(payload.author).toBe('Priya');
      expect(payload.date).toBe('2026-12-25');
      expect(payload.stackDefaults).toEqual([{ name: 'Local web app', stackId: 'hosted-web' }]);
      expect(payload.referenceCards).toEqual([{ id: LIBRARY[0].id, name: LIBRARY[0].name }]);
      expect(payload.hardRules).toEqual([
        { id: 'no-emoji', text: 'No emoji in any UI.' },
        { id: 'no-gradient', text: 'No gradients in any UI.' },
      ]);
      const json = formatTeamJson(payload);
      expect(json).not.toContain('Personal taste line');
      expect(json).not.toContain('/tmp/private');
      expect(json).not.toContain('sk-secret-token');
      expect(json).not.toContain('\u2014');

      const written = writeTeamExport(selection, dir);
      expect(written.file).toBe('vortex-team.json');
      expect(endPath(dir, 'vortex-team.json')).toBe(teamExportPath(dir));
      expect(existsSync(teamExportPath(dir))).toBe(true);
      expect(JSON.parse(readFileSync(teamExportPath(dir), 'utf8'))).toEqual(payload);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

function endPath(dir: string, name: string): string {
  return join(dir, name);
}

describe('v8 team standards: preview, merge order and author labels', () => {
  it('previews without changing the file, shows no author and asks on import', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-team-test-'));
    try {
      const file = teamFilePath(dir);
      const current = loadTeam(file);
      const before = readFileSync(file, 'utf8');
      const missingAuthor = formatTeamJson({
        date: '2026-12-25',
        stackDefaults: [{ name: 'Local web app', stackId: 'hosted-web' }],
        referenceCards: [{ id: LIBRARY[0].id, name: LIBRARY[0].name }],
        hardRules: [{ id: 'no-emoji', text: 'No emoji in any UI.' }],
      });
      const preview = previewTeamFromFile(current, missingAuthor);
      expect(preview.ok).toBe(true);
      if (!preview.ok) return;
      expect(preview.preview.authorMissing).toBe(true);
      expect(preview.preview.incoming.author).toBe('');
      expect(authorLabel(preview.preview.incoming.author)).toBe('no author');
      expect(preview.preview.incoming.stackDefaults[0].author).toBe('');
      expect(preview.preview.incoming.referenceCards[0].author).toBe('');
      expect(preview.preview.incoming.hardRules[0].author).toBe('');
      expect(preview.preview.events.find((event) => event.area === 'stack')?.text).toBe('Clash on stack "Local web app". Pack wins over your default.');
      expect(preview.preview.events.find((event) => event.area === 'stack')?.winner).toBe('pack');
      expect(readFileSync(file, 'utf8')).toBe(before);
      expect(loadTeam(file).stackDefaults).toEqual([]);

      const applied = importTeamFromFile(current, missingAuthor, 'Priya', file);
      expect(applied.ok).toBe(true);
      if (!applied.ok) return;
      expect(applied.team.author).toBe('Priya');
      expect(applied.team.date).toBe('2026-12-25');
      expect(applied.team.stackDefaults[0].author).toBe('Priya');
      expect(applied.team.referenceCards[0].author).toBe('Priya');
      expect(applied.team.hardRules[0].author).toBe('Priya');
      expect(applied.events.find((event) => event.area === 'stack')?.text).toContain('from Priya');
      const saved = JSON.parse(readFileSync(file, 'utf8')) as TeamStandards;
      expect(saved.author).toBe('Priya');
      expect(saved.stackDefaults[0].author).toBe('Priya');

      const invalid = previewTeamFromFile(current, '{not json');
      expect(invalid).toEqual({ ok: false, reason: 'This file is not valid JSON.' });
      const warnings = previewTeamFromFile(
        current,
        formatTeamJson({
          author: 'Dev',
          stackDefaults: [{ name: 'Ghost stack', stackId: 'ghost' }],
          referenceCards: [{ id: 'ghost-card', name: 'Ghost card' }],
          hardRules: [],
        }),
      );
      expect(warnings.ok).toBe(true);
      if (!warnings.ok) return;
      expect(warnings.preview.warnings.length).toBe(2);
      const skipped = applyTeamImport(current, formatTeamJson({ author: 'Dev', stackDefaults: [{ name: 'Ghost stack', stackId: 'ghost' }], referenceCards: [], hardRules: [] }));
      expect(skipped.ok).toBe(true);
      if (!skipped.ok) return;
      expect(skipped.team.stackDefaults).toEqual([]);
      expect(skipped.warnings.length).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('applies team beats personal on stacks, adds new stack names, shares cards once and lets later team rules win clashes', () => {
    const maya = buildTeamExport({
      author: 'Maya',
      date: '2026-12-25',
      stackDefaults: [
        { name: 'Local web app', stackId: 'hosted-web' },
        { name: 'Aurora web', stackId: 'local-web' },
      ],
      referenceCards: [{ id: LIBRARY[0].id }],
      hardRules: [
        { id: 'no-emoji', text: 'No emoji in any UI.' },
        { id: 'no-fake-metrics', text: 'No invented numbers.' },
      ],
    });
    const first = applyTeamImport(emptyTeamStandards(), formatTeamJson(maya));
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const teamMaya = first.team;
    expect(teamMaya.author).toBe('Maya');
    expect(teamMaya.date).toBe('2026-12-25');
    const stackClash = first.events.find((event) => event.area === 'stack' && event.name === 'Local web app');
    expect(stackClash).toMatchObject({ kind: 'clash', winner: 'Maya' });
    expect(stackClash?.text).toBe('Clash on stack "Local web app". Stack from Maya wins over your default.');
    expect(first.events.find((event) => event.area === 'stack' && event.name === 'Aurora web')).toMatchObject({ kind: 'added' });
    expect(first.events.find((event) => event.area === 'stack' && event.name === 'Aurora web')?.winner).toBeUndefined();
    expect(first.events.find((event) => event.area === 'card')).toMatchObject({ kind: 'added', author: 'Maya' });
    expect(teamMaya.referenceCards[0].author).toBe('Maya');
    expect(teamMaya.hardRules.map((rule) => rule.author)).toEqual(['Maya', 'Maya']);

    const optionsMaya = teamStackOptions(teamMaya);
    expect(optionsMaya.find((option) => option.id === 'local-web')).toMatchObject({
      name: 'Local web app',
      stackId: 'hosted-web',
      replacedPersonal: true,
      team: { author: 'Maya', stackId: 'hosted-web' },
    });
    const aurora = optionsMaya.find((option) => option.id === 'team-aurora-web');
    expect(aurora).toMatchObject({ name: 'Aurora web', stackId: 'local-web', replacedPersonal: false, team: { author: 'Maya' } });
    const resolvedMaya = resolveTeamStack('local-web', teamMaya);
    expect(resolvedMaya.name).toBe('Local web app');
    expect(resolvedMaya.stackId).toBe('hosted-web');
    expect(resolvedMaya.base.name).toBe('Hosted Next.js app');
    expect(resolvedMaya.replacedPersonal).toBe(true);
    expect(resolvedMaya.team?.author).toBe('Maya');
    const resolvedAurora = resolveTeamStack('team-aurora-web', teamMaya);
    expect(resolvedAurora.name).toBe('Aurora web');
    expect(resolvedAurora.base.name).toBe('Local web app');
    expect(resolvedAurora.replacedPersonal).toBe(false);

    const dev = buildTeamExport({
      author: 'Dev',
      date: '2026-12-26',
      stackDefaults: [
        { name: 'Local web app', stackId: 'local-web' },
        { name: 'Aurora web', stackId: 'hosted-web' },
      ],
      referenceCards: [{ id: LIBRARY[0].id }, { id: LIBRARY[1].id }],
      hardRules: [
        { id: 'no-emoji', text: 'No emoji in any UI.' },
        { id: 'no-fake-metrics', text: 'No fake metrics or invented numbers.' },
        { id: 'no-gradient', text: 'No gradients in any UI.' },
      ],
    });
    const second = applyTeamImport(teamMaya, formatTeamJson(dev));
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const team = second.team;
    expect(team.author).toBe('Dev');
    expect(team.date).toBe('2026-12-26');
    expect(second.events.find((event) => event.area === 'stack' && event.name === 'Local web app')).toMatchObject({
      kind: 'clash',
      winner: 'Dev',
    });
    expect(second.events.find((event) => event.area === 'stack' && event.name === 'Local web app')?.text).toBe('Clash on stack "Local web app". Dev wins over Maya.');
    expect(second.events.find((event) => event.area === 'stack' && event.name === 'Aurora web')).toMatchObject({
      kind: 'clash',
      winner: 'Dev',
    });
    expect(second.events.find((event) => event.area === 'stack' && event.name === 'Aurora web')?.text).toBe('Clash on stack "Aurora web". Dev wins over Maya.');
    const duplicateCard = second.events.find((event) => event.area === 'card' && event.kind === 'duplicate');
    expect(duplicateCard?.text).toContain('already shared from Maya');
    expect(duplicateCard?.text).toContain('Dev copy skipped');
    expect(second.events.find((event) => event.area === 'rule' && event.kind === 'duplicate')?.text).toContain('already from Maya');
    const ruleClash = second.events.find((event) => event.area === 'rule' && event.kind === 'clash');
    expect(ruleClash).toMatchObject({ kind: 'clash', winner: 'Dev' });
    expect(ruleClash?.text).toBe('Clash on rule "no-fake-metrics". Dev wins over Maya.');
    expect(team.referenceCards.length).toBe(2);
    expect(team.referenceCards[0].author).toBe('Maya');
    expect(team.referenceCards[1].author).toBe('Dev');
    expect(team.hardRules).toHaveLength(3);
    expect(team.hardRules.find((rule) => rule.id === 'no-emoji')).toMatchObject({ author: 'Maya', text: 'No emoji in any UI.' });
    expect(team.hardRules.find((rule) => rule.id === 'no-fake-metrics')).toMatchObject({ author: 'Dev', text: 'No fake metrics or invented numbers.' });
    expect(team.hardRules.find((rule) => rule.id === 'no-gradient')).toMatchObject({ author: 'Dev' });
    const resolvedDev = resolveTeamStack('local-web', team);
    expect(resolvedDev.name).toBe('Local web app');
    expect(resolvedDev.stackId).toBe('local-web');
    expect(resolvedDev.replacedPersonal).toBe(true);
    expect(resolvedDev.team?.author).toBe('Dev');
    const resolvedAuroraDev = resolveTeamStack('team-aurora-web', team);
    expect(resolvedAuroraDev.stackId).toBe('hosted-web');
    expect(resolvedAuroraDev.replacedPersonal).toBe(false);
    expect(resolvedAuroraDev.team?.author).toBe('Dev');
  });

  it('ranks shared cards with a team bonus and a reason that names the author', () => {
    const local = inferLocal(BARBER);
    const taste = seedTasteProfile();
    const plain = rankLibrary(BARBER, local.functions, undefined, null, taste);
    const top = plain[0];
    const topCard = LIBRARY.find((entry) => entry.id === top.card.id);
    expect(topCard).toBeTruthy();
    if (!topCard) return;
    const sharedCard = { id: topCard.id, name: topCard.name, author: 'Priya', date: '2026-12-25' };
    const teamOnly: TeamStandards = {
      author: 'Priya',
      date: '2026-12-25',
      stackDefaults: [],
      referenceCards: [sharedCard],
      hardRules: [],
    };
    const sharedMatch = teamCardMatch({ ...top.card }, teamOnly);
    expect(sharedMatch.score).toBe(1.5);
    expect(sharedMatch.sharedBy).toBe('Priya');
    expect(sharedMatch.reason).toBe('shared from Priya');
    const withTeam = rankLibrary(BARBER, local.functions, undefined, null, taste, teamOnly);
    expect(withTeam[0].card.id).toBe(sharedCard.id);
    expect(withTeam[0].sharedBy).toBe('Priya');
    expect(withTeam[0].reasons[0]).toBe('shared from Priya');
    const plainEntry = plain.find((entry) => entry.card.id === sharedCard.id);
    const teamEntry = withTeam.find((entry) => entry.card.id === sharedCard.id);
    expect(teamEntry?.score).toBe(Math.round(((plainEntry?.score ?? 0) + 1.5) * 10) / 10);
    expect(teamEntry?.card.id).toBe(top.card.id);
    expect(withTeam.length).toBe(plain.length);
    expect(withTeam.some((entry) => entry.sharedBy === undefined)).toBe(true);
  });
});

describe('v8 team standards: compiler, linter, team rules and remove path', () => {
  it('uses the team stack default and team hard rules in the compiled prompt and linter', () => {
    const session = sessionFromInfer(BARBER, inferLocal(BARBER));
    const team: TeamStandards = {
      author: 'Priya',
      date: '2026-12-25',
      stackDefaults: [{ name: 'Hosted Next.js app', stackId: 'local-web', author: 'Priya', date: '2026-12-25' }],
      referenceCards: [],
      hardRules: [
        { id: 'no-emoji', text: 'No emoji in any UI.', author: 'Priya', date: '2026-12-25' },
        { id: 'no-gradient', text: 'No gradients in any UI.', author: 'Priya', date: '2026-12-25' },
      ],
    };
    const compiled = compileV2(session, 4, seedTasteProfile(), team);
    expect(compiled.lintChecks).toBe(15);
    expect(compiled.lintPassed).toBe(15);
    expect(compiled.prompt).toContain('Recipe box: Hosted Next.js app - React and Vite in the browser.');
    expect(compiled.prompt).toContain('Team default from Priya: Hosted Next.js app replaces the personal default recipe. Builds with Local web app. Team wins on any clash.');
    expect(compiled.prompt).toContain('- [ ] team rule from Priya: No emoji in any UI.');
    expect(compiled.prompt).toContain('- [ ] team rule from Priya: No gradients in any UI.');
    const baseLint = lintPrompt(compiled.prompt, { cardName: 'Square Appointments', stackName: 'Hosted Next.js app', team });
    expect(baseLint.checks).toBe(15);
    expect(baseLint.failed).toEqual([]);
    const named = baseLint.rules.filter((rule) => rule.name === 'team rule from Priya');
    expect(named).toHaveLength(2);
    expect(named.every((rule) => rule.id.startsWith('team-rule-') && rule.pass)).toBe(true);
    expect(named.every((rule) => rule.detail.includes('No '))).toBe(true);

    const badPrompt = compiled.prompt.replace('## Assumptions', '- Play a track \u{1F3B5}\n- background: linear-gradient(#000, #fff)\n## Assumptions');
    const badLint = lintPrompt(badPrompt, { team });
    const failedTeam = badLint.rules.filter((rule) => rule.name === 'team rule from Priya' && !rule.pass);
    expect(failedTeam).toHaveLength(2);
    expect(failedTeam.map((rule) => rule.id)).toEqual(['team-rule-1-no-emoji', 'team-rule-2-no-gradient']);
    expect(failedTeam[0].detail).toContain('No emoji in any UI.');
    expect(failedTeam[1].detail).toContain('No gradients in any UI.');
    expect(badLint.failed).toEqual(expect.arrayContaining(['team-rule-1-no-emoji', 'team-rule-2-no-gradient']));
    expect(teamRuleLabel('Priya')).toBe('team rule from Priya');
    expect(teamRuleLabel('')).toBe('team rule from no author');

    const emptyPersonal = compileV2(session, 4, emptyTasteProfile(), team);
    expect(emptyPersonal.lintChecks).toBe(15);
    expect(emptyPersonal.prompt).toContain('- [ ] team rule from Priya: No emoji in any UI.');
    expect(lintPrompt(emptyPersonal.prompt, { team }).rules.filter((rule) => rule.name === 'team rule from Priya')).toHaveLength(2);

    const customTeam: TeamStandards = {
      ...team,
      hardRules: [...team.hardRules, { id: 'custom-tabs', text: 'Use tabs for indentation.', author: 'Dev', date: '2026-12-25' }],
    };
    const customLint = lintPrompt(compiled.prompt, { team: customTeam });
    expect(customLint.checks).toBe(16);
    const customRule = customLint.rules.find((rule) => rule.name === 'team rule from Dev');
    expect(customRule?.pass).toBe(true);
    expect(customRule?.detail).toContain('No local match pattern for this rule: Use tabs for indentation.');
  });

  it('names real sources in clash copy and says pack when a pack author is unknown', () => {
    const seedPack = (author: string, ruleText: string): TeamStandards =>
      normalizeTeamStandards({
        author,
        date: '2026-12-25',
        stackDefaults: [{ name: 'Local web app', stackId: 'hosted-web', author, date: '2026-12-25' }],
        referenceCards: [],
        hardRules: [{ id: 'no-gradient', text: ruleText, author, date: '2026-12-25' }],
      });
    const first = mergeTeamStandards(emptyTeamStandards(), seedPack('vortex seed', 'No gradients in any UI.'));
    expect(first.events.find((event) => event.area === 'stack' && event.kind === 'clash')).toMatchObject({
      winner: 'pack',
      text: 'Clash on stack "Local web app". Pack wins over your default.',
    });
    const second = mergeTeamStandards(first.team, seedPack('vortex seed', 'No decorative gradients behind copy.'));
    expect(second.events.find((event) => event.area === 'rule' && event.kind === 'clash')).toMatchObject({
      winner: 'pack',
      text: 'Clash on rule "no-gradient". New pack wins over earlier pack.',
    });
    expect(second.events.filter((event) => event.kind === 'clash').every((event) => !/vortex seed|replaced|Team wins/.test(event.text))).toBe(true);

    const missing = mergeTeamStandards(emptyTeamStandards(), seedPack('', 'No gradients in any UI.'));
    expect(missing.events.find((event) => event.area === 'stack' && event.kind === 'clash')).toMatchObject({
      winner: 'pack',
      text: 'Clash on stack "Local web app". Pack wins over your default.',
    });
    expect(missing.events.find((event) => event.area === 'stack' && event.kind === 'clash')?.text).not.toContain('no author');

    const known = mergeTeamStandards(first.team, seedPack('local bundle', 'No decorative gradients behind copy.'));
    expect(known.events.find((event) => event.area === 'stack' && event.kind === 'clash')).toMatchObject({
      winner: 'local bundle',
      text: 'Clash on stack "Local web app". Local bundle wins over earlier pack.',
    });
    expect(known.events.find((event) => event.area === 'rule' && event.kind === 'clash')).toMatchObject({
      winner: 'local bundle',
      text: 'Clash on rule "no-gradient". Local bundle wins over earlier pack.',
    });
  });

  it('removes only the team file and leaves personal taste and SkillOpt data untouched', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-team-test-'));
    try {
      const file = teamFilePath(dir);
      const payload = buildTeamExport({
        author: 'Priya',
        date: '2026-12-25',
        stackDefaults: [{ name: 'Local web app', stackId: 'hosted-web' }],
        referenceCards: [{ id: LIBRARY[0].id }],
        hardRules: [{ id: 'no-emoji', text: 'No emoji in any UI.' }],
      });
      const loaded = loadTeam(file);
      const imported = importTeamFromFile(loaded, formatTeamJson(payload), '', file);
      expect(imported.ok).toBe(true);
      saveTaste(seedTasteProfile(), tasteFilePath(dir));
      const skilloptFile = join(dir, '.vortex', 'skillopt.json');
      const skilloptText = JSON.stringify({ version: 1, events: [{ type: 'pick', cardId: LIBRARY[0].id }], totalEvents: 1 }, null, 2);
      writeFileSync(skilloptFile, skilloptText, 'utf8');
      const tasteBefore = readFileSync(tasteFilePath(dir), 'utf8');
      expect(tasteBefore).toBe(formatTasteMarkdown(seedTasteProfile()));

      const cleared = clearTeam(file);
      expect(cleared).toEqual(emptyTeamStandards());
      expect(loadTeam(file)).toEqual(emptyTeamStandards());
      expect(readFileSync(tasteFilePath(dir), 'utf8')).toBe(tasteBefore);
      expect(readFileSync(skilloptFile, 'utf8')).toBe(skilloptText);
      const saved = JSON.parse(readFileSync(file, 'utf8')) as TeamStandards;
      expect(saved.stackDefaults).toEqual([]);
      expect(saved.referenceCards).toEqual([]);
      expect(saved.hardRules).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('normalizes saved team files and keeps readable JSON after save', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-team-test-'));
    try {
      const file = teamFilePath(dir);
      const saved = saveTeam({
        author: 'Priya',
        date: '2026-12-25',
        stackDefaults: [{ name: 'Local web app', stackId: 'hosted-web', author: 'Priya', date: '2026-12-25' }],
        referenceCards: [{ id: LIBRARY[0].id, name: LIBRARY[0].name, author: 'Priya', date: '2026-12-25' }],
        hardRules: [{ id: 'no-emoji', text: 'No emoji in any UI.', author: 'Priya', date: '2026-12-25' }],
      }, file);
      expect(saved.author).toBe('Priya');
      expect(normalizeTeamStandards(JSON.parse(readFileSync(file, 'utf8')))).toEqual(saved);
      const parsed = parseTeamFile(readFileSync(file, 'utf8'));
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(parsed.team.author).toBe('Priya');
      const merged = mergeTeamStandards(saved, normalizeTeamStandards(saved));
      expect(merged.team.stackDefaults).toHaveLength(1);
      expect(merged.events.some((event) => event.kind === 'duplicate')).toBe(true);
      const preview = previewTeamImport(saved, readFileSync(file, 'utf8'));
      expect(preview.ok).toBe(true);
      if (preview.ok) expect(preview.preview.currentHasTeam).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
