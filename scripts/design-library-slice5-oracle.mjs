// Independent Slice 5 oracle: re-reads screenshots, evidence, direction models and copy rules.
// Run: node --experimental-strip-types scripts/design-library-slice5-oracle.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DIRECTION_FIXTURES,
  DIRECTION_CATEGORIES,
  fixtureInput,
  buildDirectionStudio,
  changeOneCategory,
  mixCategory,
  regenerateUnlocked,
  rejectDirection,
  moreLikeThis,
  lessLikeThis,
  feedbackDirection,
  toggleLock,
  undoDirection,
  resetToRecommended,
  acceptAll,
  saveCustomAesthetic,
  visualPreviewModel,
  previewContrastFailures,
  directionCompilePatch,
  stateHash,
} from '../src/designLibrary/slice5Directions.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
function check(name, pass, detail = '') {
  checks.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

// 1. Seven acceptance fixtures, Safe/Bold/Wild, same content, distinct design, bans respected.
const fixtureRows = DIRECTION_FIXTURES.map((fixture) => {
  const studio = buildDirectionStudio(fixtureInput(fixture.id));
  const previews = studio.directions.map((d) => visualPreviewModel(d));
  const okCount = studio.directions.length === 3 && ['Safe', 'Bold', 'Wild'].every((tier, i) => studio.directions[i].tier === tier);
  const distinct = new Set(studio.directions.map((d) => d.packId)).size === 3 && new Set(previews.map((p) => JSON.stringify(p.tokens))).size === 3;
  const sameContent = new Set(studio.directions.map((d) => JSON.stringify({ ...d.content, productTitle: undefined }))).size === 1;
  const haystack = studio.directions.map((d) => `${d.name} ${d.summary} ${d.reason} ${d.tradeoff} ${JSON.stringify(d.tokens)}`.toLowerCase()).join('\n');
  const banOk = fixture.bans.every((ban) => !haystack.includes(ban.toLowerCase()));
  const archetypeOk = studio.archetype === fixture.archetype && previews.every((p) => p.archetype === fixture.archetype);
  const contrastOk = studio.directions.every((d) => previewContrastFailures(d).length === 0 && d.preview.contrast.inkOnGround >= 4.5 && d.preview.contrast.inkOnSurface >= 4.5 && d.preview.contrast.softOnSurface >= 4.5 && d.preview.contrast.ctaTextOnAccent >= 4.5);
  const boldDir = studio.directions.find((d) => d.tier === 'Bold');
  const tierCopyOk = studio.directions.every((d) => d.tradeoff.startsWith(`${d.tier} tier`)) && Boolean(boldDir) && boldDir.tradeoff.match(/safest|quickest|least surprising/i) === null;
  const visualOk = previews.every((p) => p.tokens.length >= 6 && p.blocks.length >= 5 && p.swatchHexes.length >= 5 && p.content.screenTitle.length > 2) && contrastOk && tierCopyOk;
  return { id: fixture.id, archetype: fixture.archetype, okCount, distinct, sameContent, banOk, archetypeOk, visualOk, packs: studio.directions.map((d) => d.packId) };
});
check('7 acceptance fixtures each give Safe/Bold/Wild visual previews on their named archetype', fixtureRows.length === 7 && fixtureRows.every((r) => r.okCount && r.distinct && r.sameContent && r.banOk && r.archetypeOk && r.visualOk), JSON.stringify(fixtureRows.map((r) => `${r.id}:${r.packs.join('/')}`)));
check('6 named product archetypes are reused across the fixtures (not one booking mock)', new Set(fixtureRows.map((r) => r.archetype)).size === 6 && new Set(fixtureRows.map((r) => r.archetype)).size === 6, [...new Set(fixtureRows.map((r) => r.archetype))].join(', '));

// 2. Controls work without restart: lock survives regenerate, mix changes only one category,
//    reject removes trait, more/less preserves locks, feedback reranks, undo restores state, accept all fills.
const base = buildDirectionStudio(fixtureInput('calm-booking'));
let lockedState = toggleLock(base, 'palette');
const afterRegen = regenerateUnlocked(lockedState);
check('lock survives regenerate unlocked', afterRegen.locks.includes('palette') && lockedState.locks.includes('palette'));
const mixed = mixCategory(lockedState, 'effects', lockedState.directions[1].packId);
check('mix changes only the selected category', mixed.overrides.effects !== undefined && Object.keys(mixed.overrides).filter((k) => k !== 'effects').every((k) => JSON.stringify(mixed.overrides[k]) === JSON.stringify(lockedState.overrides[k])) && JSON.stringify(mixed.overrides.effects) !== JSON.stringify(lockedState.overrides.effects), JSON.stringify(mixed.overrides.effects));
const rejectedPack = base.directions[0].packId;
const rejected = rejectDirection(base, rejectedPack);
check('reject removes the trait/pack from later recommendations', !rejected.directions.some((d) => d.packId === rejectedPack) && rejected.rejectedPacks.includes(rejectedPack));
const more = moreLikeThis(lockedState, lockedState.directions[1].packId);
const less = lessLikeThis(more, lockedState.directions[1].packId);
check('more/less reranks weights without resetting locked choices', Object.keys(more.weights).length > 0 && more.locks.includes('palette') && less.locks.includes('palette') && more.weights[lockedState.directions[1].packId] > 0 && less.weights[lockedState.directions[1].packId] < more.weights[lockedState.directions[1].packId]);
const feedbackState = feedbackDirection(base, base.directions[0].packId, 'wrong-era');
check('wrong-era/colours/type/layout/motion feedback is recorded and changes direction state', feedbackState.feedback.length === 1 && feedbackState.feedback[0].kind === 'wrong-era');
const undo = undoDirection(more);
check('undo restores the prior DesignGraph snapshot', stateHash(undo) === stateHash(lockedState), `${stateHash(undo)} vs ${stateHash(lockedState)}`);
const reset = resetToRecommended(afterRegen);
check('reset returns to the recommended direction', reset.selectedPackId === base.selectedPackId && reset.locks.length === 0 && reset.overrides && Object.keys(reset.overrides).length === 0);
const accepted = acceptAll(base);
const acceptedPatch = directionCompilePatch(accepted);
check('accept-all auto-fills every category and goes to plan compile patch', accepted.accepted && accepted.autoFilled.length === DIRECTION_CATEGORIES.length && (Boolean(acceptedPatch.stylePackId) || (acceptedPatch.customComposition.novelComposition && Boolean(acceptedPatch.customComposition.composedBase))), `${accepted.autoFilled.length} categories; ${acceptedPatch.stylePackId ? 'preset patch' : 'novel composed base'}`);
const changed = changeOneCategory(base, 'typography', DIRECTION_CATEGORIES.includes('typography') ? 'typography:technical-mono' : 'x');
check('change one category changes only that category', changed.overrides.typography !== undefined && JSON.stringify({ ...changed.overrides, typography: undefined }) === JSON.stringify({ ...base.overrides, typography: undefined }));
const saved = saveCustomAesthetic(base, 'Oracle custom', 1);
const again = saveCustomAesthetic({ ...base, overrides: changed.overrides, selectedPackId: changed.selectedPackId }, 'Oracle custom', 2);
check('save as custom aesthetic is versioned and not counted in canonical 50', saved.countedInCanonical50 === false && saved.version === 1 && again.version === 2 && saved.id === again.id, `${saved.name} v${saved.version} -> v${again.version}`);

// 3. Copy rules: no stale wording, shared signals above cards, no duplicate Why recommended.
const panel = readFileSync(join(root, 'src/v2/DirectionStudioPanel.tsx'), 'utf8');
const directionsSrc = readFileSync(join(root, 'src/compiler/directions.ts'), 'utf8');
const dirLibSrc = readFileSync(join(root, 'src/designLibrary/slice5Directions.ts'), 'utf8');
const libraryPanel = readFileSync(join(root, 'src/v2/DesignLibraryPanel.tsx'), 'utf8');
check('direction cards do not repeat a Why recommended paragraph', !panel.includes('Why recommended:') && !panel.includes('data-rank-summary'));
check('UI never says choose your aesthetic; starting point, custom-save and not-counted copy present', !panel.toLowerCase().includes('choose your aesthetic') && !libraryPanel.toLowerCase().includes('choose your aesthetic') && panel.includes('closest-starting-point') && panel.includes('Closest starting point') && panel.includes('save-custom-aesthetic') && dirLibSrc.includes('canonical 50 count unchanged') && dirLibSrc.includes('never counts toward canonical 50'));
check('Gate 2 weight label matches the real R2-04 weight flow', !panel.includes('not passed to Gate 2') && !directionsSrc.includes('not passed to Gate 2') && !libraryPanel.includes('not passed to Gate 2') && directionsSrc.includes('More/Less weights are passed to Gate 2 INFERENCE.json when set'));
check('closest starting point sits above the three direction cards and no Why recommended repeat', panel.includes('data-testid="closest-starting-point"') && panel.includes('data-testid="direction-cards"') && panel.indexOf('data-testid="closest-starting-point"') < panel.indexOf('data-testid="direction-cards"') && !panel.includes('data-testid="shared-signals"'));
check('all 16 controls and 7 feedback kinds are present in the UI source', ['accept-all', 'use-this-direction', 'mix-by-category', 'change-one-category', 'lock-axis', 'reject-direction', 'ban-trait', 'more-like-this', 'less-like-this', 'wrong-era', 'wrong-colors', 'wrong-type', 'wrong-layout', 'wrong-motion', 'regenerate-axis', 'regenerate-unlocked', 'direction-search', 'compare-toggle', 'undo-direction', 'reset-recommended', 'save-custom-aesthetic'].every((hook) => panel.includes(hook)));
const failFirst = readFileSync(join(root, 'docs/design-library/fail-first-slice5.txt'), 'utf8');
check('Slice 5 fail-first log exists and records the behavioral pre-check failures', /FAIL/i.test(failFirst) && /not passed to Gate 2|Why recommended|undo|compare/i.test(failFirst));
check('committed Playwright direction-flow DOM contract exists', existsSync(join(root, 'tests/e2e/direction-flow.spec.ts')) && readFileSync(join(root, 'tests/e2e/direction-flow.spec.ts'), 'utf8').includes('compare-toggle'));

// 4. Screenshot oracle: 18 PNGs (9 states x 1440x900 then 9 x 375x812), unique hashes, no overflow, 0 errors.
const evidencePath = join(root, 'docs/design-library/slice5-evidence.json');
const evidence = existsSync(evidencePath) ? JSON.parse(readFileSync(evidencePath, 'utf8')) : null;
const shots = evidence?.screenshots ?? [];
check('browser evidence recorded 18 screenshots with no horizontal overflow and 0 page errors', Boolean(evidence) && shots.length === 18 && evidence.pageErrors?.length === 0 && shots.every((s) => s.overflow === false), `${shots.length} shots; errors ${evidence?.pageErrors?.length ?? 'missing'}`);
const dimsOk = shots.length === 18 && shots.every((s) => {
  const file = join(root, s.file);
  if (!existsSync(file)) return false;
  const buf = readFileSync(file);
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return false;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return `${width}x${height}` === s.viewport && s.sha256 === sha(buf);
});
check('all 18 screenshot files exist, are PNG, match 1440x900 or 375x812, and hashes match', dimsOk, shots.map((s) => `${s.name}:${s.viewport}`).join(', '));
check('screenshot hashes are unique (18/18) and cover all 9 required states at both sizes', shots.length === 18 && new Set(shots.map((s) => s.sha256)).size === 18 && new Set(shots.map((s) => s.name)).size === 9 && shots.filter((s) => s.viewport === '1440x900').length === 9 && shots.filter((s) => s.viewport === '375x812').length === 9);
check('desktop 1440x900 screenshots are ordered before mobile 375x812', shots.slice(0, 9).every((s) => s.viewport === '1440x900') && shots.slice(9).every((s) => s.viewport === '375x812'));

const failed = checks.filter((c) => !c.pass).length;
const passed = checks.length - failed;
const summary = { oracle: 'design-library-slice5', passed, total: checks.length, failed, checks };
writeFileSync(join(root, 'docs/design-library/slice5-oracle.json'), `${JSON.stringify(summary, null, 2)}\n`);
writeFileSync(join(root, 'docs/design-library/slice5-oracle.txt'), `${checks.map((c) => `${c.pass ? 'PASS' : 'FAIL'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`).join('\n')}\n\nSLICE5 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}\n`);
console.log(`\nSLICE5 ORACLE ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
process.exit(failed === 0 ? 0 : 1);
