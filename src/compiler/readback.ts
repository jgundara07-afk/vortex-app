// Plain-language signal readback (Gate 2): understood, assumed and still unknown,
// each line with provenance. Editing a line changes the answer/assumption and recompiles.
import type { DumpParse } from './dump.ts';
import type { DecisionNode, VortexGraph } from './types.ts';

export type ReadbackKind = 'understood' | 'assumed' | 'unknown';

export interface ReadbackLine {
  id: string;
  kind: ReadbackKind;
  label: string;
  value: string;
  provenance: DecisionNode['source'] | 'dump' | 'suggested-accepted' | 'working-title' | 'skipped';
  detail: string;
  quote?: string;
  answerId?: string;
}

export interface SignalReadback {
  understood: ReadbackLine[];
  assumed: ReadbackLine[];
  unknown: ReadbackLine[];
}

const UNKNOWN_LABELS: Array<{ id: string; label: string; hint: string }> = [
  { id: 'name', label: 'Name', hint: 'A working title is used until you name it.' },
  { id: 'price', label: 'Budget or price', hint: 'No budget was stated; a $0 local build is assumed.' },
  { id: 'launch', label: 'Launch date', hint: 'No deadline beyond the timebox was stated.' },
  { id: 'brand', label: 'Brand or account', hint: 'No brand assets or account details were supplied.' },
];

export function buildSignalReadback(graph: VortexGraph, dump?: DumpParse | null): SignalReadback {
  const understood: ReadbackLine[] = [];
  const assumed: ReadbackLine[] = [];
  const unknown: ReadbackLine[] = [];
  const fillFor = (id: string) => dump?.fills.find((f) => f.answerId === id);

  const answerLabels: Array<{ answerId: string; label: string; key?: string }> = [
    { answerId: 'build', label: 'What to build' },
    { answerId: 'who', label: 'Who it is for' },
    { answerId: 'features', label: 'Main things it does' },
    { answerId: 'look', label: 'Look and feel' },
    { answerId: 'success', label: 'Done when' },
    { answerId: 'antiVision', label: 'Absolutely not' },
    { answerId: 'skill', label: 'Technical level' },
    { answerId: 'time', label: 'Timebox' },
    { answerId: 'anythingElseSpecific', label: 'Other specifics' },
  ];
  const fillAlias: Record<string, string> = { build: 'idea', antiVision: 'not', anythingElseSpecific: 'specifics' };
  for (const item of answerLabels) {
    const raw = graph.answers.find((a) => a.id === item.answerId);
    const text = raw?.text?.trim() ?? '';
    if (!text) {
      unknown.push({ id: `answer.${item.answerId}`, kind: 'unknown', label: item.label, value: 'Not answered yet', provenance: 'default', detail: 'No answer given; it stays editable in the assumptions below.', answerId: item.answerId });
      continue;
    }
    const fill = fillFor(fillAlias[item.answerId] ?? item.answerId);
    if (item.answerId === 'anythingElseSpecific') {
      const specificNodes = graph.nodes.filter((n) => n.id.startsWith('specifics.item.'));
      const parked = specificNodes.filter((n) => n.status === 'assumption');
      understood.push({
        id: 'answer.anythingElseSpecific',
        kind: 'understood',
        label: item.label,
        value: specificNodes.length > 0 ? specificNodes.map((entry) => `${entry.label.replace(/^Specific /, '').toLowerCase()}: ${entry.value.split('.')[0]}`).join('; ') : 'Nothing else.',
        provenance: fill ? 'dump' : 'explicit',
        detail: `Transformed into ${specificNodes.length} typed items and ${parked.length} parked assumptions. Raw dump is not echoed in the prompt.`,
        quote: fill?.quote,
        answerId: item.answerId,
      });
      continue;
    }
    understood.push({
      id: `answer.${item.answerId}`,
      kind: 'understood',
      label: item.label,
      value: text,
      provenance: fill ? 'dump' : 'explicit',
      detail: fill ? `Filled from your dump: "${fill.quote}" (${fill.rule}).` : 'From your answer.',
      quote: fill?.quote,
      answerId: item.answerId,
    });
  }

  // Closing name question: explicit or accepted suggestion is understood; skip or working title is an editable unknown.
  if (graph.name.provenance === 'explicit' || graph.name.provenance === 'suggested-accepted') {
    understood.push({
      id: 'answer.name',
      kind: 'understood',
      label: 'Name',
      value: graph.name.value,
      provenance: graph.name.provenance,
      detail: graph.name.provenance === 'suggested-accepted' ? 'Accepted suggestion. It reaches prompt title, title screen, share title and slug.' : 'Chosen name. It reaches prompt title, title screen, share title and slug.',
      answerId: 'name',
    });
  } else {
    unknown.push({
      id: 'name.working-title',
      kind: 'unknown',
      label: 'Name',
      value: graph.name.value,
      provenance: graph.name.provenance,
      detail: 'Working title; the name question was skipped or not set. Edit it in readback or the plan.',
      answerId: 'name',
    });
  }

  // Pack decisions the compiler made: domain, style, scope, bans.
  const packLines: Array<{ id: string; label: string; value: string; provenance: ReadbackLine['provenance']; detail: string }> = [
    { id: 'pack.domain', label: 'Domain pack', value: graph.classification.domainPackIds[0], provenance: 'domain-pack', detail: graph.classification.fallbackLabel },
    { id: 'pack.shape', label: 'Product shape', value: graph.classification.shape, provenance: 'domain-pack', detail: `Confidence: ${graph.classification.confidence}.` },
    { id: 'pack.style', label: 'Style pack', value: graph.design.aestheticName, provenance: graph.design.packId === 'default-clean' ? 'default' : 'style-pack', detail: graph.design.fallbackLabel },
    { id: 'pack.scaling', label: 'Scaling label', value: graph.scaling.label, provenance: 'domain-pack', detail: graph.scaling.reason },
  ];
  for (const line of packLines) understood.push({ ...line, kind: 'understood' });

  // Assumptions: explicit compiler assumption nodes plus key inferred defaults.
  const seen = new Set<string>();
  for (const n of graph.assumptions as DecisionNode[]) {
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    assumed.push({
      id: n.id,
      kind: 'assumed',
      label: n.label,
      value: n.value,
      provenance: n.source === 'user-edit' ? 'user-edit' : n.source,
      detail: n.packRule ? `Pack rule ${n.packRule}. Editable.` : 'Editable assumption; correct it if wrong.',
      quote: n.evidence?.[0]?.quote,
    });
  }
  for (const a of graph.scaling.asks) {
    const id = `scaling.${a.id}`;
    if (seen.has(id)) continue;
    assumed.push({
      id,
      kind: 'assumed',
      label: `Scaling: ${a.question.replace(/\?$/, '')}`,
      value: a.assumed,
      provenance: 'domain-pack',
      detail: `Assumed from ${graph.scaling.label} label (${graph.scaling.reason}). Correct it if wrong before the cost or load test step.`,
    });
  }
  for (const c of graph.conflicts.filter((x) => !x.resolved)) {
    unknown.push({ id: `conflict.${c.id}`, kind: 'unknown', label: 'Open conflict', value: c.question ?? c.topic, provenance: 'default', detail: 'High-impact conflict left open; at most three questions are allowed.' });
  }
  for (const u of UNKNOWN_LABELS) {
    if (u.id === 'name' || seen.has(`unknown.${u.id}`)) continue;
    if (graph.assumptions.some((a) => a.id.includes(u.id))) continue;
    unknown.push({ id: `unknown.${u.id}`, kind: 'unknown', label: u.label, value: 'Not stated', provenance: 'default', detail: u.hint });
  }
  return { understood, assumed, unknown };
}

export function readbackPlainLines(readback: SignalReadback): string[] {
  const tag = (kind: ReadbackKind, provenance: string) => `[${kind}; ${provenance}]`;
  return [
    ...readback.understood.map((l) => `${tag(l.kind, l.provenance)} ${l.label}: ${l.value} — ${l.detail}`),
    ...readback.assumed.map((l) => `${tag(l.kind, l.provenance)} ${l.label}: ${l.value} — ${l.detail}`),
    ...readback.unknown.map((l) => `${tag(l.kind, l.provenance)} ${l.label}: ${l.value} — ${l.detail}`),
  ];
}
