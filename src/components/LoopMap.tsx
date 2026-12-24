import { useEffect, useMemo, useState } from 'react';
import { AGENT_IDS, AGENT_NAMES, AGENT_SHORT_WORDS, type LoopPlan, type LoopProgress } from '../engine/loop';
import type { AgentId, LoopTurn } from '../types';

interface Geom {
  w: number;
  h: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  orR: number;
  aR: number;
  labelPx: number;
  agentPx: number;
  statePx: number;
  tickW: number;
  tickGap: number;
  tickH: number;
  packet: number;
  badge: number;
}

const DESKTOP: Geom = {
  w: 760,
  h: 500,
  cx: 380,
  cy: 246,
  rx: 200,
  ry: 172,
  orR: 66,
  aR: 42,
  labelPx: 19,
  agentPx: 14,
  statePx: 11,
  tickW: 7,
  tickGap: 3,
  tickH: 3,
  packet: 12,
  badge: 10,
};

const COMPACT: Geom = {
  w: 360,
  h: 396,
  cx: 180,
  cy: 204,
  rx: 132,
  ry: 130,
  orR: 50,
  aR: 33,
  labelPx: 14,
  agentPx: 11,
  statePx: 0,
  tickW: 5,
  tickGap: 2.5,
  tickH: 2.5,
  packet: 9,
  badge: 8.5,
};

const ANGLES = AGENT_IDS.map((_, index) => ((-90 + (360 / AGENT_IDS.length) * index) * Math.PI) / 180);

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Moves a packet along the active handoff line. Returns progress 0..1. */
function useTravel(key: string, reduced: boolean, duration = 950): number {
  const [t, setT] = useState(reduced || key === 'none' ? 1 : 0);
  useEffect(() => {
    if (reduced || key === 'none') {
      setT(1);
      return;
    }
    setT(0);
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setT(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, reduced, duration]);
  return t;
}

function Badge({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle r={r} fill="var(--pulse)" stroke="var(--bg)" strokeWidth="1.5" />
      <path
        d={`M ${-0.36 * r} ${0.02 * r} l ${0.26 * r} ${0.28 * r} l ${0.5 * r} ${-0.56 * r}`}
        fill="none"
        stroke="var(--on-pulse)"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function LoopMap({
  plan,
  progress,
  reduced,
}: {
  plan: LoopPlan;
  progress: LoopProgress;
  reduced: boolean;
}) {
  const compact = useMediaQuery('(max-width: 720px)');
  const g = compact ? COMPACT : DESKTOP;

  const nodes = useMemo(
    () =>
      AGENT_IDS.map((id, index) => ({
        id,
        x: g.cx + g.rx * Math.cos(ANGLES[index]),
        y: g.cy + g.ry * Math.sin(ANGLES[index]),
      })),
    [g],
  );

  const lastTurn: LoopTurn | null = progress.turnIndex > 0 ? plan.turns[progress.turnIndex - 1] : null;
  const t = useTravel(lastTurn ? String(progress.turnIndex) : 'none', reduced);
  const eased = easeInOut(t);

  const states = nodes.map((node) => {
    const total = plan.agentTotals[node.id];
    const done = progress.agentDone[node.id];
    const isDone = total > 0 && done >= total;
    const isActive = !isDone && progress.activeAgent === node.id && progress.turnIndex > 0;
    return { ...node, total, done, isDone, isActive };
  });

  const oActive =
    progress.turnIndex > 0 &&
    !progress.complete &&
    progress.next !== null &&
    (progress.next.travel === 'at-orchestrator');
  const oWord = progress.complete ? 'DONE' : progress.turnIndex === 0 ? 'READY' : oActive ? 'CHECKING' : 'LEADING';

  let packet: { x: number; y: number; scale: number } | null = null;
  if (lastTurn) {
    const node = nodes.find((n) => n.id === lastTurn.agent) ?? nodes[0];
    const dx = node.x - g.cx;
    const dy = node.y - g.cy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const gap = g.packet * 1.35;
    const nearO = { x: g.cx + ux * (g.orR + gap), y: g.cy + uy * (g.orR + gap) };
    const nearA = { x: node.x - ux * (g.aR + gap), y: node.y - uy * (g.aR + gap) };
    const pulse = 0.9 + 0.35 * Math.sin(Math.PI * eased);
    if (lastTurn.travel === 'o-to-a') {
      packet = {
        x: nearO.x + (nearA.x - nearO.x) * eased,
        y: nearO.y + (nearA.y - nearO.y) * eased,
        scale: 1,
      };
    } else if (lastTurn.travel === 'a-to-o') {
      packet = {
        x: nearA.x + (nearO.x - nearA.x) * eased,
        y: nearA.y + (nearO.y - nearA.y) * eased,
        scale: 1,
      };
    } else if (lastTurn.travel === 'at-agent') {
      packet = { x: nearA.x, y: nearA.y, scale: pulse };
    } else {
      packet = { x: nearO.x, y: nearO.y, scale: pulse };
    }
  }

  const statusWord: Record<AgentId, string> = {
    interviewer: '',
    references: '',
    design: '',
    architect: '',
    spec: '',
    critic: '',
    conflicts: '',
  };
  const label = `Agent loop. Orchestrator in the middle, ${progress.percent} percent done. ${states
    .map((s) => {
      statusWord[s.id] = s.isDone ? 'verified' : s.isActive ? 'working' : 'waiting';
      return `${AGENT_NAMES[s.id]} ${statusWord[s.id]}`;
    })
    .join(', ')}.`;

  const edgeState = (id: AgentId): 'done' | 'active' | 'waiting' => {
    const s = states.find((n) => n.id === id);
    if (!s) return 'waiting';
    if (s.isActive) return 'active';
    if (s.isDone) return 'done';
    return 'waiting';
  };

  const edgeStroke = { done: 'var(--pulse)', active: 'var(--text)', waiting: 'var(--rule-strong)' };
  const edgeWidth = { done: 1.25, active: 1.75, waiting: 1.25 };

  return (
    <svg className="vx-map" viewBox={`0 0 ${g.w} ${g.h}`} role="img" aria-label={label}>
      {/* Orbit guide */}
      <ellipse
        cx={g.cx}
        cy={g.cy}
        rx={g.rx}
        ry={g.ry}
        fill="none"
        stroke="var(--rule)"
        strokeWidth="1"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />

      {/* Handoff lines */}
      {states.map((n) => {
        const dx = n.x - g.cx;
        const dy = n.y - g.cy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const state = edgeState(n.id);
        return (
          <line
            key={`edge-${n.id}`}
            x1={g.cx + ux * g.orR}
            y1={g.cy + uy * g.orR}
            x2={n.x - ux * g.aR}
            y2={n.y - uy * g.aR}
            stroke={edgeStroke[state]}
            strokeWidth={edgeWidth[state]}
          />
        );
      })}

      {/* Helpers */}
      {states.map((n) => {
        const tickY = n.y + g.aR + (g.statePx > 0 ? 12 : 9);
        const ticksWidth = n.total * g.tickW + Math.max(0, n.total - 1) * g.tickGap;
        const tickX = n.x - ticksWidth / 2;
        const words = AGENT_SHORT_WORDS[n.id];
        const lineH = g.agentPx * 1.06;
        const startY = n.y + 1 - ((words.length - 1) * lineH) / 2;
        const fill = n.isActive ? 'var(--on-decision)' : n.isDone ? 'var(--text)' : 'var(--dim)';
        return (
          <g key={n.id}>
            {n.isActive ? (
              <circle
                className="vx-pulse-ring"
                cx={n.x}
                cy={n.y}
                r={g.aR + 5}
                fill="none"
                stroke="var(--pulse)"
                strokeWidth="1.5"
              />
            ) : null}
            <circle
              cx={n.x}
              cy={n.y}
              r={g.aR}
              fill={n.isActive ? 'var(--decision)' : 'var(--well)'}
              stroke={n.isActive ? 'var(--pulse)' : n.isDone ? 'var(--pulse)' : 'var(--rule-strong)'}
              strokeWidth={n.isActive ? 2 : 1.25}
            />
            <text
              x={n.x}
              y={startY}
              textAnchor="middle"
              dominantBaseline="central"
              fill={fill}
              style={{
                fontFamily: 'var(--display)',
                fontWeight: 500,
                fontSize: `${g.agentPx}px`,
                letterSpacing: '-0.01em',
              }}
            >
              {words.map((word, i) => (
                <tspan key={word} x={n.x} y={startY + i * lineH}>
                  {word}
                </tspan>
              ))}
            </text>
            {n.isDone ? <Badge x={n.x + g.aR * 0.72} y={n.y - g.aR * 0.72} r={g.badge} /> : null}
            {Array.from({ length: n.total }).map((_, i) => (
              <rect
                key={i}
                x={tickX + i * (g.tickW + g.tickGap)}
                y={tickY}
                width={g.tickW}
                height={g.tickH}
                rx={0.5}
                fill={
                  i < n.done
                    ? 'var(--pulse)'
                    : n.isActive && i === n.done
                      ? 'var(--text)'
                      : 'var(--rule-strong)'
                }
              />
            ))}
            {g.statePx > 0 ? (
              <text
                x={n.x}
                y={n.y + g.aR + 32}
                textAnchor="middle"
                fill={n.isDone || n.isActive ? 'var(--pulse)' : 'var(--dim)'}
                style={{
                  fontFamily: 'var(--mono)',
                  fontWeight: 500,
                  fontSize: `${g.statePx}px`,
                  letterSpacing: '0.12em',
                }}
              >
                {n.isDone ? 'VERIFIED' : n.isActive ? 'WORKING' : 'WAITING'}
              </text>
            ) : null}
          </g>
        );
      })}

      {/* Orchestrator */}
      <g>
        {oActive ? (
          <circle
            className="vx-pulse-ring"
            cx={g.cx}
            cy={g.cy}
            r={g.orR + 6}
            fill="none"
            stroke="var(--pulse)"
            strokeWidth="1.5"
          />
        ) : null}
        <circle cx={g.cx} cy={g.cy} r={g.orR} fill="var(--text)" stroke="var(--text)" strokeWidth="2" />
        <text
          x={g.cx}
          y={g.cy - (g.statePx > 0 ? 6 : 1)}
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--bg)"
          style={{
            fontFamily: 'var(--display)',
            fontWeight: 500,
            fontSize: `${g.labelPx}px`,
            letterSpacing: '-0.015em',
          }}
        >
          Orchestrator
        </text>
        {g.statePx > 0 ? (
          <text
            x={g.cx}
            y={g.cy + 17}
            textAnchor="middle"
            fill="var(--bg)"
            fillOpacity={0.72}
            style={{
              fontFamily: 'var(--mono)',
              fontWeight: 500,
              fontSize: '11px',
              letterSpacing: '0.12em',
            }}
          >
            {oWord}
          </text>
        ) : null}
        {progress.complete ? <Badge x={g.cx + g.orR * 0.72} y={g.cy - g.orR * 0.72} r={g.badge} /> : null}
      </g>

      {/* Work packet */}
      {packet ? (
        <g transform={`translate(${packet.x} ${packet.y}) scale(${packet.scale})`} aria-hidden="true">
          <rect
            x={-g.packet / 2}
            y={-g.packet / 2}
            width={g.packet}
            height={g.packet}
            rx={2}
            fill="var(--pulse)"
            stroke="var(--bg)"
            strokeWidth="1.6"
          />
        </g>
      ) : null}
    </svg>
  );
}
