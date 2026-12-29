/** Demo data for the V14-A10 labelled stub-run screen. No live agent, model or project folder is used. */
export const STUB_CHECKS = [
  { id: 'idea', label: 'Idea read back', done: true },
  { id: 'questions', label: 'Questions answered', done: true },
  { id: 'readback', label: 'Readback re-ranked', done: true },
  { id: 'look', label: 'Look locked', done: true },
  { id: 'plan', label: 'Plan compiled', done: true },
  { id: 'folder', label: 'Folder snapshot taken', done: true },
  { id: 'screen', label: 'First screen written', done: true },
  { id: 'checkpoint', label: 'Checkpoint still accepted', done: false },
  { id: 'mobile', label: 'Phone screen checked', done: false },
  { id: 'handoff', label: 'Handoff prompt exported', done: false },
] as const;

export const STUB_STAGES = [
  { id: 'lead', name: 'Lead', role: 'Orchestrator', state: 'active' },
  { id: 'plan', name: 'Plan', role: 'Scope and checks', state: 'done' },
  { id: 'design', name: 'Design', role: 'Tokens and layout', state: 'done' },
  { id: 'build', name: 'Build', role: 'Writes files', state: 'done' },
  { id: 'qa', name: 'QA', role: 'Checks the result', state: 'waiting' },
] as const;

export const STUB_LOG = [
  'Read the idea and prompt. Demo fixture only.',
  'Captured 9 answers and re-ranked the readback.',
  'Locked the look tokens from the design library.',
  'Compiled the plan and wrote .vortex/VORTEX-PROMPT.md.',
  'Snapshot turn-001 taken before any file was written.',
  'Stub wrote index.html, styles.css, app.js and check.mjs in the demo folder.',
  'Paused at the 1440 x 900 checkpoint. Waiting for you to accept or send one line back.',
  'Blocked: QA waits for the checkpoint decision before it can check the phone screen.',
] as const;

export function stubRunPercent(): { done: number; total: number; percent: number; openPercent: number } {
  const done = STUB_CHECKS.filter((check) => check.done).length;
  const total = STUB_CHECKS.length;
  const percent = Math.round((done / total) * 100);
  return { done, total, percent, openPercent: 100 - percent };
}
