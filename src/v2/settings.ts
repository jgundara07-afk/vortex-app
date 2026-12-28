/** Settings helpers: plain words for the doctor rows and the local-versus-key state. Never shows a secret. */

export interface RawDoctorRow {
  name: string;
  status: string;
  detail: string;
  fix?: string;
}

export interface PlainDoctorRow {
  name: string;
  status: string;
  detail: string;
  fix: string;
  ok: boolean;
}

export function plainStatus(status: string): string {
  if (status === 'PASS') return 'OK';
  if (status === 'MISSING') return 'NOT SET UP';
  if (status === 'BLOCKED') return 'NEEDS A FIX';
  return status || 'OK';
}

export function plainDoctorName(name: string): string {
  return String(name ?? '')
    .replace(/^CLI lane: ([A-Za-z ]+?) \(.*\)$/, '$1 tool')
    .replace(/^(.+?) adapter \(.*\)$/, '$1 shortcut')
    .replace(/^Design file \(.*\)$/, 'Design file')
    .replace(/^Snapshot folder \(.*\)$/, 'Snapshot folder')
    .replace(/^Library data present$/, 'Reference library')
    .replace(/^Taste file path$/, 'Taste file')
    .replace(/^Model lane or local mode$/, 'AI model (optional)')
    .replace(/^Node 22\.18 or newer$/, 'Node')
    .replace(/^vortex on PATH$/, 'Terminal command')
    .replace(/^Build folder$/, 'Project folder');
}

/** Removes developer prose from doctor text so a beginner reads one plain line. */
export function tidyDoctorText(value: string): string {
  return String(value ?? '')
    .replace(/\s*Auto-push:[\s\S]*$/, '')
    .replace(/\s*Test:[\s\S]*$/, '')
    .replace(/The lane refuses cleanly; the labeled stub lane still works\./, 'You can still build with the built-in starter.')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Hides any secret value that a row could ever carry. Belt and braces: no key is shown in Settings. */
export function secretSafe(value: string, secretValues: string[] = []): string {
  let text = String(value ?? '');
  for (const secret of secretValues) {
    const clean = String(secret ?? '').trim();
    if (clean.length >= 4) text = text.split(clean).join('(not shown)');
  }
  return text.replace(/\b(?:sk|pk|api[_-]?key|key)[-_=:][A-Za-z0-9_-]{8,}\b/gi, '(not shown)');
}

/** Turns real doctor detail into a plain line a beginner reads: no file paths, no PATH, no install commands. */
export function plainDoctorDetail(value: string): string {
  return tidyDoctorText(value)
    .replace(/not written yet at .+$/i, 'Not written yet.')
    .replace(/no snapshot yet at .+$/i, 'No snapshot yet.')
    .replace(/no build turn recorded in .+$/i, 'No build turn yet.')
    .replace(/^.+? \(not created yet; seed taste is used\)$/i, 'Not created yet. Using the starter taste.')
    .replace(/^Will build in .+$/i, 'Your project folder is ready.')
    .replace(/^(\d+) cards loaded with local screenshots in .+$/i, '$1 reference cards are ready.')
    .replace(/is not on (?:the )?PATH\.?/gi, 'is not installed on this computer.')
    .replace(/vortex command not found on (?:the )?PATH\.?/i, 'The terminal command is not set up on this computer yet.')
    .replace(/^not installed\.$/i, 'Not installed yet.')
    .replace(/^Electron fallback window.*$/i, 'Electron fallback window is available. The Tauri window is not built yet.')
    .replace(/^No Tauri window or Electron fallback found, or the built app is missing\.$/i, 'The desktop window is not built yet.');
}

/** Turns real doctor fixes into plain next steps: optional tools stay optional, no terminal commands. */
export function plainDoctorFix(value: string): string {
  return tidyDoctorText(value)
    .replace(/^Run: vortex install .+$/i, 'Optional. Not needed to build. Use the built-in starter instead.')
    .replace(/^Install: npm install -g .+$/i, 'Optional. Not needed to build. Use the built-in starter instead.')
    .replace(/^Install: Install .+$/i, 'Optional. Not needed to build. Use the built-in starter instead.')
    .replace(/^From the vortex-app folder run: npm link\..*$/i, 'Optional. It lets you type the vortex command in a terminal.')
    .replace(/^Open Vortex, finish the plan screen, and it writes \.vortex\/DESIGN\.md\.$/i, 'Open Vortex and finish the plan screen; the design file is saved for you.')
    .replace(/^Run one build turn in Vortex; the snapshot is kept before the lane runs\.$/i, 'Run one build turn in Vortex; a snapshot is saved before the build starts.')
    .replace(/^Run one build turn in Vortex, then run vortex doctor again\.$/i, 'Run one build turn in Vortex, then click Check again.')
    .replace(/^In the vortex-app folder run npm install.*$/i, 'The desktop window is not built yet. Vortex still runs in the browser preview.');
}

export function plainDoctorRow(row: RawDoctorRow, secretValues: string[] = []): PlainDoctorRow {
  const status = plainStatus(String(row.status ?? ''));
  return {
    name: plainDoctorName(String(row.name ?? '')),
    status,
    detail: secretSafe(plainDoctorDetail(String(row.detail ?? '')), secretValues),
    fix: status === 'OK' ? '' : secretSafe(plainDoctorFix(String(row.fix ?? '')), secretValues),
    ok: status === 'OK',
  };
}

export type ModelMode = 'local' | 'key';

/** Reads the local-versus-key state from the real doctor rows. Unknown rows read as local mode. */
export function modelModeOf(rows: RawDoctorRow[]): ModelMode {
  const row = rows.find((item) => /model/i.test(String(item.name ?? '')));
  if (!row) return 'local';
  return /key is set|api[_-]?key is set|model key/i.test(String(row.detail ?? '')) ? 'key' : 'local';
}

/** The plain checks a browser preview can make for real. No invented statuses: only what is true here. */
export function browserDoctorRows(input: { voiceReady: boolean; folder: string }): RawDoctorRow[] {
  return [
    { name: 'AI model (optional)', status: 'PASS', detail: 'Local mode: local rules and library, no key needed.', fix: '' },
    {
      name: 'Voice input',
      status: input.voiceReady ? 'PASS' : 'MISSING',
      detail: input.voiceReady ? 'A local voice bridge is present here. Audio stays on this computer. Typing and paste always work.' : 'Local speech-to-text is not set up here. Typing and paste always work.',
      fix: input.voiceReady ? '' : 'No fix needed. Type or paste your words instead, or install a local speech model later.',
    },
    { name: 'Projects', status: 'PASS', detail: 'Recent projects are saved in this browser on this device.', fix: '' },
    {
      name: 'Project folder',
      status: input.folder ? 'PASS' : 'MISSING',
      detail: input.folder || 'No project folder is open yet.',
      fix: input.folder ? '' : 'Open Vortex from your project folder in the desktop window to build there.',
    },
  ];
}

export function modelStateWords(mode: ModelMode, secretSet: boolean): { title: string; body: string } {
  return {
    title: 'AI model',
    body: mode === 'key' || secretSet
      ? 'A key is saved on this computer. Vortex can use the optional AI model. The key is never shown in the app.'
      : 'Local mode. Vortex uses its own rules and library. No key is needed.',
  };
}
