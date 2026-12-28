// Gate 2 turn 1 fixture proof: deterministic compiler only, no model lane.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFlow, parseDump, mergeDumpIntoAnswers, buildSignalReadback, buildDirections, proAxesFor, buildStylePack } from '../src/compiler/index.ts';
import { HELD_OUT, MUSIC_PICKS } from '../tests/compiler-slice2.fixtures.ts';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'compiler-gate2');
mkdirSync(out, { recursive: true });
const GOLDEN = { idea: 'a video game that can teach me anything really easily and fun.', answers: { idea: 'a video game that can teach me anything really easily and fun.', build: 'a video game that can teach me anything really easily and fun.', who: 'me and other students who have a hard time studying hard things.', features: 'get me excited and happy to play, make it easy to study in small segments, reward good results without penalizing bad ones, purely additive not subtractive, think Krillion as the perfect example.', look: 'simple, pixel art, Super Nintendo or Sega Genesis peak.', success: 'teaches anything easily and fun, looks appealing and aesthetic, shareable with friends, catchy theme or idea.', antiVision: 'no filler.', skill: 'Beginner.', time: 'one day.', name: '', anythingElseSpecific: 'studying data science, AI engineering, consulting, and chromatic music theory; browser on desktop and phone; data saved on this device to start.' }, picks: { cardId: 'c1', paletteId: 'galaxy-night', fontId: 'space-grotesk', materialId: 'star-depth', compositionId: 'center', motionId: 'standard', tasteIds: [] } };
const MULTI = { idea: 'a team task board where 500 people sign in and upload files with realtime comments', answers: { idea: 'a team task board where 500 people sign in and upload files with realtime comments', who: 'our team of 500 people across three offices', features: 'Create tasks, assign owners, upload attachments, comment in realtime, filter by project and see an activity feed.', look: 'minimal utility, calm and clear', success: 'Fifty people use it at the same time and every task change appears for everyone within two seconds.', antiVision: 'No ads, no tracking.', skill: 'Builder', time: 'one day', anythingElseSpecific: 'Every person has an account; data is shared per workspace.' } };
const SINGLE = { idea: 'a private reading tracker for my own books', answers: { idea: 'a private reading tracker for my own books', who: 'Me, one reader on my own laptop', features: 'Add books, log pages read each day, keep notes and quotes, show a finished shelf and reading streak.', look: 'minimal utility, paper and ink, calm', success: 'I log a book and three reading sessions, reload and nothing is lost.', antiVision: 'No accounts, no social feed, no cloud sync.', skill: 'Beginner', time: 'one day', anythingElseSpecific: 'Saved on this device only, no login.' } };
const DUMP = `Build me a small team board for our 500-person studio, everyone signs in and uploads screenshots with realtime comments. Think https://example.com/board and reference shot-board.png.
Who it is for: our team of 500 people.
It should let people create tasks, upload files and comment in realtime.
Look: minimal utility, calm and clear.
Done when fifty people use it at once and changes show in two seconds.
Never add ads. I am a Builder. Time is one day.`;
const lines = [];
const run = (name, input) => {
  const { graph, lint } = compileFlow(input);
  const pass = lint.checks.filter((c) => c.pass).length;
  lines.push(`${name}: ${lint.pass ? 'PASS' : 'FAIL'} ${pass}/${lint.checks.length} gates; scaling=${graph.scaling.label}; style=${graph.design.packId}; domain=${graph.classification.domainPackIds[0]}; shape=${graph.classification.shape}`);
  for (const c of lint.checks) if (!c.pass) lines.push(`  FAILED ${c.id}: ${c.detail}`);
  writeFileSync(join(out, `${name}.prompt.md`), graph.outputs.promptMd);
  writeFileSync(join(out, `${name}.inference.json`), graph.outputs.inferenceJson);
  return { graph, lint };
};
const golden = run('golden-learning-game', GOLDEN);
const heldout = run('heldout-music-vinyl', { ...HELD_OUT.find((f) => f.id === 'heldout-music-vinyl').input, picks: MUSIC_PICKS });
const nonsoftware = run('non-software-cinema', HELD_OUT.find((f) => f.id === 'heldout-non-software-cinema').input);
const multi = run('multi-user-team-board', MULTI);
const single = run('single-user-reading-tracker', SINGLE);
const parsed = parseDump(DUMP);
lines.push(`dump: ${parsed.fills.length} fills, links=${parsed.links.length}, imageNotes=${parsed.imageNotes.length}, every quote exact=${parsed.fills.every((f) => DUMP.includes(f.quote))}`);
const merged = mergeDumpIntoAnswers(MULTI.answers, parsed);
const m2 = compileFlow({ ...MULTI, answers: { ...MULTI.answers, ...merged.answers } });
const board = buildSignalReadback(m2.graph, parsed);
lines.push(`readback: understood=${board.understood.length}, assumed=${board.assumed.length}, unknown=${board.unknown.length}, dump line who=${board.understood.find((l) => l.id === 'answer.who')?.provenance}`);
const dir = buildDirections(golden.graph).directions;
lines.push(`directions: ${dir.length}; packs=${dir.map((d) => d.stylePackId).join(',')}; recommended=${dir.filter((d) => d.recommended).map((d) => d.stylePackId + ' (' + d.reason + ')').join('; ')}`);
lines.push(`directions non-software: ${buildDirections(nonsoftware.graph).directions.length} (${buildDirections(nonsoftware.graph).hiddenReason})`);
const custom = compileFlow({ ...SINGLE, paletteInput: { mode: 'custom-hex', value: '#102A2E #F4EFE6 #E4572E #FFC857' } });
const desc = compileFlow({ ...SINGLE, paletteInput: { mode: 'describe', value: 'warm cream background, charcoal text, coral button' } });
const px = []; for (let i = 0; i < 40; i++) px.push(16, 42, 46, 255); for (let i = 0; i < 25; i++) px.push(244, 239, 230, 255); for (let i = 0; i < 10; i++) px.push(228, 87, 46, 255);
const ext = compileFlow({ ...SINGLE, paletteInput: { mode: 'extract', value: px, imageName: 'fixture.png' } });
for (const [name, r] of [['custom-hex', custom], ['describe', desc], ['extract', ext]]) lines.push(`palette ${name}: ${r.lint.checks.find((c) => c.id === 'palette-provenance').pass ? 'PASS' : 'FAIL'} ${r.graph.design.tokens.map((t, i) => `${t.name}=${t.hex}[${r.graph.design.paletteProvenance[i]?.provenance}]`).join(' ')}`);
const proMin = proAxesFor(buildStylePack('minimal-utility'));
const proPix = proAxesFor(buildStylePack('pixel-16bit'));
lines.push(`pro minimal-utility: axes=${proMin.axes.map((a) => a.id).join(',')}; hidden=${proMin.hidden.length}`);
lines.push(`pro pixel-16bit: axes=${proPix.axes.map((a) => a.id).join(',')}; hidden=${proPix.hidden.length}`);
for (const [name, r] of [['golden-learning-game', golden], ['heldout-music-vinyl', heldout], ['non-software-cinema', nonsoftware], ['multi-user-team-board', multi], ['single-user-reading-tracker', single]]) {
  const scale = r.lint.checks.find((c) => c.id === 'scaling-label');
  lines.push(`fixture ${name}: scaling-label ${scale ? (scale.pass ? 'PASS' : 'FAIL') + ' — ' + scale.detail : 'N/A (redirect branch, label single-user: ' + r.graph.scaling.label + ')'}`);
}
const text = lines.join('\n') + '\n';
writeFileSync(join(out, 'gate-results.txt'), text);
console.log(text);
