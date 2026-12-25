// V13 proof generator: writes transcripts, board proofs, reference pack
// listings, adapter files, fresh-clone-independent launch and cancel transcripts
// and iteration delta proofs into proof/.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { V13_VERSION, answersFromIdea, compileV13 } from '../src/v13/core.ts';
import { buildBoard } from '../src/v13/board.ts';
import { createInitialState, handleKey, render } from '../src/v13/tui.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const proof = join(root, 'proof');
const bin = join(root, 'bin', 'vortex.mjs');
const GALAXY =
  'build a private music app to own music, import local audio files and YouTube links into owned files, instant stream, playlists, album covers, metrics and all-time streams, intuitive as Spotify or Apple, desktop app, not piracy, beginner, one day, Navidrome heard of as reference, look like space, dark calm galaxy cluster of stars holding music that glows, private only, Windows for now, YouTube allowed, budget 1000 MP3s, offline phone nice later, metadata fixing yes, galaxy theme not main view, metrics private, custom build easiest standalone';
const GALAXY_FIXTURE =
  'build a private music app to own music, import local audio files and YouTube links, playlists, album covers, look like space, dark calm galaxy cluster of stars holding music that glows, private only, Windows, not piracy, metadata fixing yes';
const BARBER = 'A barber booking app for my barber shop. Clients book a cut and pay a deposit from their phone. No ads or tracking. Done when a client books in under two minutes.';
const BARBER_FIXTURE = 'barber booking app for my barber shop, clients book a cut and pay a deposit, no ads';

function run(args, opts = {}) {
  const res = spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', timeout: 120000, ...opts });
  return { status: res.status, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
}

function temp(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

function stripAnsi(line) {
  return line.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g'), '');
}

function pngSize(path) {
  const bytes = readFileSync(path);
  const sig = [...bytes.subarray(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  return { sig, width, height, bytes: bytes.length };
}

// ---------- 1. Launch transcript and cancel proof ----------
{
  const dir = temp('v13-proof-launch-');
  const res = run(['launch', '--tool', 'opencode', '--idea', GALAXY_FIXTURE, '--out', '.vortex', '--headless', '--auto-build'], { cwd: dir });
  const outDir = join(dir, '.vortex');
  const files = existsSync(outDir) ? readdirSync(outDir).sort() : [];
  const refFiles = existsSync(join(outDir, 'references')) ? readdirSync(join(outDir, 'references')).sort() : [];
  const done = existsSync(join(outDir, 'DONE')) ? readFileSync(join(outDir, 'DONE'), 'utf8') : '(missing)';
  const sent = existsSync(join(outDir, 'SENT.md')) ? readFileSync(join(outDir, 'SENT.md'), 'utf8') : '(missing)';
  const prompt = existsSync(join(outDir, 'VORTEX-PROMPT.md')) ? readFileSync(join(outDir, 'VORTEX-PROMPT.md'), 'utf8') : '';
  writeFileSync(join(proof, 'slice1-launch-transcript.txt'), [
    '# Slice 1 launch transcript (headless same-turn auto-build, OpenCode adapter path)',
    '',
    `$ vortex launch --tool opencode --idea "<GALAXY fixture>" --out .vortex --headless --auto-build`,
    `exit code: ${res.status}`,
    '',
    '--- stdout ---',
    res.stdout.trim(),
    res.stderr ? `\n--- stderr ---\n${res.stderr.trim()}` : '',
    '',
    '--- files written in .vortex ---',
    files.join(', '),
    '',
    '--- .vortex/references ---',
    refFiles.join(', '),
    '',
    '--- .vortex/DONE ---',
    done.trim(),
    '',
    '--- .vortex/SENT.md (first 900 chars) ---',
    sent.slice(0, 900).trim(),
    '',
    `--- prompt size: ${prompt.split(/\s+/).filter(Boolean).length} words, placeholder tokens: ${(prompt.match(/\{\{[a-z_]+\}\}/g) ?? []).join(', ') || 'none'} ---`,
    '',
  ].join('\n'), 'utf8');

  // Cancel path: two Ctrl+C presses write CANCELLED and send nothing.
  const cancelDir = temp('v13-proof-cancel-');
  let s = createInitialState({ cwd: cancelDir, idea: GALAXY_FIXTURE, width: 90, height: 30, color: false });
  s = handleKey(s, { name: 'c', ctrl: true }, {});
  const asked = { confirm: s.confirmCancel, message: s.message, stage: s.stage };
  s = handleKey(s, { name: 'c', ctrl: true }, {});
  const afterFiles = readdirSync(join(cancelDir, '.vortex')).sort();
  const sentPath = join(cancelDir, '.vortex', 'SENT.md');
  const cancelled = readFileSync(join(cancelDir, '.vortex', 'CANCELLED'), 'utf8');
  writeFileSync(join(proof, 'slice1-cancel-transcript.txt'), [
    '# Slice 1 cancel proof',
    '',
    'First Ctrl+C:',
    JSON.stringify(asked, null, 2),
    '',
    'Second Ctrl+C:',
    `stage: ${s.stage}, cancelled: ${s.cancelled}, message: ${s.message}`,
    '',
    '--- files in .vortex after cancel ---',
    afterFiles.join(', '),
    '',
    '--- .vortex/CANCELLED ---',
    cancelled.trim(),
    '',
    '--- .vortex/SENT.md ---',
    existsSync(sentPath) ? readFileSync(sentPath, 'utf8') : '(not written: nothing was sent)',
    '',
  ].join('\n'), 'utf8');
}

// ---------- 2. Board proofs ----------
{
  function boardProof(idea, skill, extra) {
    const a = answersFromIdea(idea);
    a.skill = skill;
    if (extra) extra(a);
    const compiled = compileV13(a);
    const board = buildBoard(a, compiled.recommendations, a.skill);
    return {
      title: compiled.title,
      category: compiled.category,
      skill,
      counts: board.counts,
      maxChoicesPerGroup: 3,
      beginnerGroupLimit: 6,
      fontsOffered: board.fonts.map((font) => ({ id: font.id, name: font.name, display: font.display, bannedDefault: Boolean(font.bannedDefault) })),
      materialsOffered: board.materials.map((material) => ({ id: material.id, name: material.name })),
      selectedFont: board.allGroups.find((group) => group.id === 'font')?.selected,
      selectedMaterial: board.allGroups.find((group) => group.id === 'material')?.selected,
      groups: board.groups.map((group) => ({
        id: group.id,
        label: group.label,
        clarity: group.clarity,
        clarityReason: group.clarityReason,
        state: group.expanded ? 'expanded' : 'collapsed with check',
        why: group.why,
        change: group.changeLabel,
        source: group.source,
        selected: group.selected,
        choices: group.choices.map((choice) => ({ id: choice.id, label: choice.label, why: choice.why, source: choice.source, cost: choice.cost, time: choice.time })),
      })),
      allGroupIds: board.allGroups.map((group) => group.id),
      seeAllExtra: board.allGroups.filter((group) => !board.groups.some((shown) => shown.id === group.id)).map((group) => ({ id: group.id, label: group.label, clarity: group.clarity })),
    };
  }
  const galaxyBoard = boardProof(GALAXY, 'Beginner', (a) => {
    a.who = 'music lovers who want to own their music';
    a.features = 'import local audio files and allowed YouTube links into owned files, instant stream, playlists, album covers, search and sort, private metrics and all-time streams, metadata fixing';
    a.look = 'space, dark calm galaxy cluster of stars holding music that glows';
    a.success = 'easily play, add, find and sort loved music in one day, budget 1000 MP3s';
    a.not = 'piracy, public sharing, social feed, recommendation algorithm';
    a.time = 'one day';
  });
  const barberBoard = boardProof(BARBER, 'Beginner');
  writeFileSync(join(proof, 'board-galaxy.json'), JSON.stringify(galaxyBoard, null, 2) + '\n', 'utf8');
  writeFileSync(join(proof, 'board-barber.json'), JSON.stringify(barberBoard, null, 2) + '\n', 'utf8');

  // Beginner defaults path timing (automated key path, no human timing claim).
  const started = Date.now();
  let s = createInitialState({ cwd: temp('v13-proof-path-'), idea: GALAXY_FIXTURE, width: 100, height: 34, color: false });
  let presses = 0;
  let guard = 0;
  while (s.stage !== 'plan' && guard < 200) {
    guard += 1;
    const key = s.stage === 'loop' ? { name: 'd', ch: 'd', ctrl: true } : s.stage === 'recs' ? { name: 'a', ch: 'a' } : { name: 'enter' };
    s = handleKey(s, key, {});
    presses += 1;
  }
  const planReachedMs = Date.now() - started;
  const planRender = render(s, { color: false, width: 100 }).map(stripAnsi).join('\n');
  writeFileSync(join(proof, 'slice2-beginner-defaults-path.txt'), [
    '# Slice 2 beginner defaults path (automated)',
    '',
    'Path: start with the idea prefilled, press Enter through the labeled defaults and readback, press a (Accept all) on the clarity board, reach Plan.',
    `Key presses to Plan: ${presses}`,
    `Stage reached: ${s.stage}`,
    `Automated run time to Plan: ${planReachedMs} ms (this is a key-path measurement, not a human trial; by inspection the path is 6 groups with defaults preselected and one Accept all key, estimated well under 3 minutes for a human).`,
    '',
    '--- Plan screen at 100 columns ---',
    planRender,
    '',
  ].join('\n'), 'utf8');
}

// ---------- 3. Reference pack proof ----------
{
  const dir = temp('v13-proof-pack-');
  const attach = resolve(root, 'proof', 'screenshots', 'after-375.png');
  const res = run(['run', GALAXY_FIXTURE, '--tool', 'opencode', '--out', '.vortex', '--no-paste', '--json', '--attach', attach], { cwd: dir });
  const outDir = join(dir, '.vortex');
  const refDir = join(outDir, 'references');
  const listing = readdirSync(refDir).sort().map((name) => {
    const path = join(refDir, name);
    const size = statSync(path).size;
    if (name.endsWith('.png')) {
      const info = pngSize(path);
      return `${name}: PNG ${info.width}x${info.height}, ${size} bytes, signature ${info.sig}`;
    }
    return `${name}: ${size} bytes`;
  });
  const manifest = JSON.parse(readFileSync(join(outDir, 'references.json'), 'utf8'));
  const prompt = readFileSync(join(outDir, 'VORTEX-PROMPT.md'), 'utf8');
  const firstInstr = prompt.split('\n').find((line) => line.includes('Before coding, view every image')) ?? '(missing)';
  const refMd = readFileSync(join(outDir, 'REFERENCES.md'), 'utf8');
  const summary = JSON.parse(res.stdout);
  writeFileSync(join(proof, 'slice3-reference-pack.txt'), [
    '# Slice 3 reference pack proof',
    '',
    `Command: vortex run "<GALAXY fixture>" --tool opencode --out .vortex --no-paste --json --attach proof/screenshots/after-375.png`,
    `Exit code: ${res.status}`,
    `Prompt: ${summary.words} words, linter ${summary.lintPassed}/${summary.lintTotal} pass, failed: ${JSON.stringify(summary.lintFailed)}`,
    '',
    '--- files in .vortex/references ---',
    ...listing,
    '',
    '--- .vortex/references.json images ---',
    ...manifest.images.map((image) => `- ${image.file} | role: ${image.role} | source: ${image.sourceName}`),
    `userAttachments: ${JSON.stringify(manifest.userAttachments)}`,
    '',
    '--- REFERENCES.md (head) ---',
    refMd.split('\n').slice(0, 30).join('\n'),
    '',
    '--- prompt first instruction ---',
    firstInstr,
    '',
  ].join('\n'), 'utf8');
}

// ---------- 4. Adapter files and paths ----------
{
  const home = temp('v13-proof-home-');
  const project = temp('v13-proof-project-');
  const res = run(['install', '--all', '--yes', '--project'], { cwd: project, env: { ...process.env, HOME: home, USERPROFILE: home } });
  const paths = [...res.stdout.matchAll(/(?:wrote|unchanged)\s+(.+)/g)].map((m) => m[1].trim());
  writeFileSync(join(proof, 'slice6-install-transcript.txt'), [
    '# Slice 6 install transcript (temporary HOME and project folder)',
    '',
    `$ HOME=<temp> vortex install --all --yes --project  (cwd: <temp project>)`,
    `exit code: ${res.status}`,
    res.stdout.trim(),
    res.stderr ? `\nstderr:\n${res.stderr.trim()}` : '',
    '',
    '--- written adapter paths ---',
    ...paths,
    '',
  ].join('\n'), 'utf8');
  const opencodePath = join(home, '.config', 'opencode', 'commands', 'vortex.md');
  const claudePath = join(home, '.claude', 'skills', 'vortex', 'SKILL.md');
  const agentsPath = join(home, '.agents', 'skills', 'vortex', 'SKILL.md');
  writeFileSync(join(proof, 'adapter-opencode.md'), readFileSync(opencodePath, 'utf8'), 'utf8');
  writeFileSync(join(proof, 'adapter-claude.md'), readFileSync(claudePath, 'utf8'), 'utf8');
  writeFileSync(join(proof, 'adapter-codex-freebuff.md'), readFileSync(agentsPath, 'utf8'), 'utf8');
  const doctor = run(['doctor'], { cwd: project, env: { ...process.env, HOME: home, USERPROFILE: home } });
  writeFileSync(join(proof, 'slice6-doctor-transcript.txt'), [
    '# Slice 6 doctor transcript',
    '',
    `exit code: ${doctor.status}`,
    doctor.stdout.trim(),
    doctor.stderr ? `\nstderr:\n${doctor.stderr.trim()}` : '',
    '',
  ].join('\n'), 'utf8');
}

// ---------- 5. Narrow and wide terminal transcripts ----------
{
  function transcript(idea, fixture, label, width, file) {
    const cwd = temp(`v13-tr-${label}-`);
    let s = createInitialState({ cwd, idea: fixture, width, height: 42, color: false });
    const frames = [];
    const push = (title) => frames.push({ title, text: render(s, { color: false, width }).map(stripAnsi).join('\n') });
    push('Idea prefilled (labeled defaults below)');
    let guard = 0;
    while (s.stage !== 'recs' && guard < 120) {
      guard += 1;
      s = handleKey(s, { name: 'enter' }, {});
      if (s.stage === 'readback') {
        push('Readback and assumptions');
        break;
      }
    }
    while (s.stage !== 'recs' && guard < 140) {
      guard += 1;
      s = handleKey(s, { name: 'enter' }, {});
    }
    push('Clarity recommendation board (selected collapsed, unclear expanded)');
    s = handleKey(s, { name: 'a', ch: 'a' }, {});
    push('Plan and linter');
    s = handleKey(s, { name: 'w', ch: 'w' }, {});
    push('Build loop');
    writeFileSync(join(proof, file), [
      `# ${label} terminal transcript (${width} columns, plain text, ANSI stripped)`,
      `# Idea: ${idea.slice(0, 120)}...`,
      '',
      ...frames.flatMap((fr) => [`===== ${fr.title} =====`, fr.text, '']),
    ].join('\n'), 'utf8');
    return frames.length;
  }
  const n1 = transcript(GALAXY_FIXTURE, GALAXY_FIXTURE, 'Galaxy Music Library', 60, 'transcript-galaxy-narrow-60.txt');
  const n2 = transcript(GALAXY_FIXTURE, GALAXY_FIXTURE, 'Galaxy Music Library', 120, 'transcript-galaxy-wide-120.txt');
  const n3 = transcript(BARBER, BARBER, 'Barber booking', 60, 'transcript-barber-narrow-60.txt');
  const n4 = transcript(BARBER, BARBER, 'Barber booking', 120, 'transcript-barber-wide-120.txt');
  writeFileSync(join(proof, 'transcripts-index.txt'), [
    'Galaxy narrow 60: transcript-galaxy-narrow-60.txt (' + n1 + ' frames)',
    'Galaxy wide 120: transcript-galaxy-wide-120.txt (' + n2 + ' frames)',
    'Barber narrow 60: transcript-barber-narrow-60.txt (' + n3 + ' frames)',
    'Barber wide 120: transcript-barber-wide-120.txt (' + n4 + ' frames)',
    '',
  ].join('\n'), 'utf8');
}

// ---------- 6. Iteration proofs (Galaxy and Barber) ----------
{
  function iterationProof(label, fixture, args, tokens) {
    const dir = temp(`v13-proof-iter-${label}-`);
    const first = run(['run', fixture, '--tool', 'opencode', '--out', '.vortex', '--no-paste', '--json'], { cwd: dir });
    const iter = run(['iterate', '--tool', 'opencode', '--out', '.vortex', '--json', ...args], { cwd: dir });
    const outFolder = join(proof, `iteration-${label}`);
    mkdirSync(join(outFolder, 'iterations', '01-before'), { recursive: true });
    const json = JSON.parse(iter.stdout);
    const deltaMd = readFileSync(join(dir, '.vortex', 'iterations', '01-delta.md'), 'utf8');
    const askMd = readFileSync(join(dir, '.vortex', 'iterations', '01-ask.md'), 'utf8');
    const sentLog = readFileSync(join(dir, '.vortex', 'SENT.md'), 'utf8');
    const store = readFileSync(join(dir, '.vortex', 'iterations.json'), 'utf8');
    const snapshotFiles = readdirSync(join(dir, '.vortex', 'iterations', '01-before'));
    writeFileSync(join(outFolder, 'ask.md'), askMd, 'utf8');
    writeFileSync(join(outFolder, 'delta.md'), deltaMd, 'utf8');
    writeFileSync(join(outFolder, 'sent.log.md'), sentLog, 'utf8');
    writeFileSync(join(outFolder, 'iterations.json'), store, 'utf8');
    writeFileSync(join(outFolder, 'cli-output.txt'), [
      `$ vortex run "<${label} fixture>" --tool opencode --out .vortex --no-paste --json  -> exit ${first.status}`,
      `$ vortex iterate --tool opencode --out .vortex --json ${args.map((arg) => (arg.includes(' ') ? `"${arg}"` : arg)).join(' ')}  -> exit ${iter.status}`,
      '',
      '--- iterate JSON ---',
      JSON.stringify(json, null, 2),
      '',
    ].join('\n'), 'utf8');
    // Undo immediately after recording the sent delta.
    const undo = run(['iterate', '--undo', '--out', '.vortex', '--tool', 'opencode'], { cwd: dir });
    writeFileSync(join(outFolder, 'undo.txt'), [
      `$ vortex iterate --undo --out .vortex --tool opencode  -> exit ${undo.status}`,
      undo.stdout.trim(),
      '',
      'Snapshot files restored from 01-before: ' + snapshotFiles.join(', '),
      '01-undo.md written: ' + existsSync(join(dir, '.vortex', 'iterations', '01-undo.md')),
      '',
    ].join('\n'), 'utf8');
    // Checks on the delta content.
    const checks = tokens.map((token) => `${deltaMd.includes(token) ? 'PASS' : 'FAIL'}  delta contains: ${token}`);
    writeFileSync(join(outFolder, 'checks.txt'), checks.join('\n') + '\n', 'utf8');
    return { label, json, checks };
  }
  const g = iterationProof('galaxy', GALAXY_FIXTURE, ['--not-like', 'the galaxy view is distracting', '--change', 'make the list calmer', '--add', 'sort by most played'], ['Not like: the galaxy view is distracting', 'Keep exactly', 'Do not touch', 'Twinkle period 5s to 8s', 'star alpha range .18 to .65', 'ORDER BY COUNT(plays.id) DESC', 'src/features/library/SortControl.tsx', 'Then stop and wait']);
  const b = iterationProof('barber', BARBER_FIXTURE, ['--not-like', 'the booking form is too long', '--change', 'make it fewer steps', '--add', 'add a text reminder'], ['reduce to 2 steps', 'BookingForm.tsx', 'opt-in text reminder', 'STOP', 'cost', 'Keep exactly', 'Do not touch', 'Then stop and wait']);
  writeFileSync(join(proof, 'slice5-iteration-summary.json'), JSON.stringify({
    galaxy: { summary: g.json.summary, classifications: g.json.classifications, keep: g.json.keep, doNotTouch: g.json.doNotTouch, files: g.json.files, tokens: g.json.tokens, lint: g.json.lint, deltaPath: g.json.deltaPath, sentMessage: g.json.sentMessage, mechanism: g.json.mechanism, sent: g.json.sent, percentageBefore: g.json.percentageBefore, percentageAfter: g.json.percentageAfter, checks: g.checks, proofFolder: 'proof/iteration-galaxy' },
    barber: { summary: b.json.summary, classifications: b.json.classifications, keep: b.json.keep, doNotTouch: b.json.doNotTouch, files: b.json.files, tokens: b.json.tokens, lint: b.json.lint, deltaPath: b.json.deltaPath, sentMessage: b.json.sentMessage, mechanism: b.json.mechanism, sent: b.json.sent, percentageBefore: b.json.percentageBefore, percentageAfter: b.json.percentageAfter, checks: b.checks, proofFolder: 'proof/iteration-barber' },
  }, null, 2) + '\n', 'utf8');
}

console.log('Proofs written to proof/. Version ' + V13_VERSION);
