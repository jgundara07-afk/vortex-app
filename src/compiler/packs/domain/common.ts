// Shared pack helpers. Packs are deterministic, versioned knowledge in the repo.
import type { DecisionNode, Evidence, NodeSource, Signal } from '../../types.ts';

export interface PackContext {
  signals: Signal[];
  answers: import('../../types.ts').RawAnswer[];
  timebox: string;
  skill: string;
  subjects: string[];
  additive: boolean;
  noPunishment: boolean;
  noFiller: boolean;
  sharing: boolean;
  localSave: boolean;
  responsiveBrowser: boolean;
  pixel: boolean;
  workingTitle: string;
  promoteConsulting?: boolean;
  /** Explicit ban on payments: the booking pack drops payment steps instead of overriding the ban. */
  banPayments?: boolean;
  /** True for one-hour or one-day builds, so pilot packs can use their smaller variant. */
  shortTimebox?: boolean;
}

export function evidenceFor(signals: Signal[], prefix: string, kind?: Signal['kind']): Evidence | null {
  const found = signals.find((s) => s.normalized.startsWith(prefix) && (!kind || s.kind === kind));
  return found?.evidence[0] ?? null;
}

export interface NodeDraft {
  id: string;
  kind: DecisionNode['kind'];
  label: string;
  value: string;
  source: NodeSource;
  packRule?: string;
  evidence?: Evidence | null;
  confidence?: DecisionNode['confidence'];
  affects?: string[];
  editable?: boolean;
  status?: DecisionNode['status'];
  echo?: boolean;
  dependsOn?: string[];
}

export function node(draft: NodeDraft): DecisionNode {
  return {
    id: draft.id,
    kind: draft.kind,
    label: draft.label,
    value: draft.value,
    source: draft.source,
    evidence: draft.evidence ? [draft.evidence] : [],
    packRule: draft.packRule,
    confidence: draft.confidence ?? 'high',
    affects: draft.affects ?? [],
    editable: draft.editable ?? false,
    status: draft.status ?? 'accepted',
    echo: draft.echo,
    dependsOn: draft.dependsOn,
  };
}

export function titleCase(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'vortex-project';
}
