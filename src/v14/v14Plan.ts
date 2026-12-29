export interface StreamDelta {
  added: number;
  removed: number;
  changed: boolean;
}

export function streamDelta(before: string, after: string): StreamDelta {
  const a = before.split(/\r?\n/);
  const b = after.split(/\r?\n/);
  const counts = new Map<string, number>();
  for (const line of a) counts.set(line, (counts.get(line) ?? 0) - 1);
  for (const line of b) counts.set(line, (counts.get(line) ?? 0) + 1);
  let added = 0;
  let removed = 0;
  for (const value of counts.values()) {
    if (value > 0) added += value;
    if (value < 0) removed += -value;
  }
  return { added, removed, changed: added > 0 || removed > 0 };
}

export function buildSpecText(input: { title: string; idea: string; prompt: string; designMd: string; architectureMd: string }): string {
  return [
    `# VORTEX-SPEC: ${input.title || 'Untitled build'}`,
    '',
    '## Idea',
    input.idea,
    '',
    '## Developer prompt',
    input.prompt,
    '',
    '## Design file',
    input.designMd,
    '',
    '## Architecture',
    input.architectureMd,
    '',
  ].join('\n');
}
