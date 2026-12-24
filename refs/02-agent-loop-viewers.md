# 02 — Agent-loop and trace viewers

Checked 2026-12-23. Notes only; no vendor assets copied.

---

## Anthropic — How we built our multi-agent research system

- **Source:** https://www.anthropic.com/engineering/multi-agent-research-system (2025-06-13)
- **What it is:** An engineering write-up of a multi-agent research system. It describes an orchestrator-worker pattern: a lead agent coordinates the work and delegates to specialized subagents that work in parallel.
- **What we took:**
  - The hub-and-spoke mental model: one orchestrator in the centre, specialized helpers around it.
  - Helpers have one clear job each.
- **What we rejected:**
  - Token, cost and scaling internals. They are not useful to the person who wrote the answers.
- **Used in Vortex:** The loop map: an Orchestrator node in the centre and five helpers around it (Look, Data, Screens, Words, Checks), one job each.

---

## OpenBox Multi-Agent Sessions

- **Source:** http://docs.openbox.ai/administration/organization/teams/multi-agent-sessions
- **What it is:** A multi-agent session view. The agent graph has one node per agent; edges are handoffs. Animated balls travel along the edge to show direction and timing, the active edge is highlighted, and clicking a node fills a detail pane.
- **What we took:**
  - A packet that travels along the active handoff edge, so work visibly moves.
  - The active edge is brighter than the rest.
  - Node state is shown with the node border.
- **What we rejected:**
  - Pan, zoom and fit controls on the graph.
  - Click-to-inspect detail pane.
- **Used in Vortex:** The packet animation on the loop map (out on the ask, held while the helper works, back on the hand-back) and the brighter ring on the active helper.

---

## Solace Agent Mesh — Monitoring Activity

- **Source:** https://docs.solace.com/Agent-Mesh/Framework/using-agent-mesh/monitoring-activity.htm
- **What it is:** An activity monitor for agent tasks. A flow graph is the central view, with an ordered step list as a companion; each step card shows detail that fits its kind.
- **What we took:**
  - Graph and ordered step list together on one screen.
  - One plain line per step.
- **What we rejected:**
  - Four technical views (raw event stream, Gantt timeline, LLM prompt previews).
  - Millisecond timestamps.
- **Used in Vortex:** The loop screen layout: the map on the left, the step log on the right, one sentence per turn.

---

## LangSmith — View traces

- **Source:** https://docs.langchain.com/langsmith/view-traces
- **What it is:** A trace viewer with several views. The Trajectory view renders each turn as a single block. A Turns view shows a per-turn card; a Details view is the debugging layer with inputs, outputs, timing, token counts and metadata. Subagents appear inline.
- **What we took:**
  - One turn is one readable block.
  - Detail stays out of the default view.
- **What we rejected:**
  - Token counts, run IDs and latency drill-downs.
  - Nested debug panels.
- **Used in Vortex:** Each log entry is one plain-English sentence with a completion percent. No debug detail is shown on the main screen.

---

## OASM AI Studio side panel

- **Source:** https://docs.oasm.io/ai-studio/side-panel
- **What it is:** A side panel that follows a run. It shows the plan, a workflow graph of dispatched subagents, per-subagent outcomes ("done", "partial" or "blocked"), "Waiting for 2 agent(s)" for queued subagents, and a legend that explains each link.
- **What we took:**
  - Plain outcome words.
  - A visible "waiting" state.
  - A tiny legend for what a line and a tick mean.
- **What we rejected:**
  - Multi-tab debug panel.
  - Browser, shell and tool-call lists.
- **Used in Vortex:** Helper states read "Waiting", "Working" and "Done". A two-line legend under the map explains the packet and the ticks.

---

## AgentView

- **Source:** https://github.com/Romiusse/agentview
- **What it is:** A live viewer for coding subagents. It groups agents into phases with progress dots; an orange pulsing dot means an agent is working right now; each agent has one row with its status.
- **What we took:**
  - "Working right now" is explicit and animated.
  - A compact state per helper.
- **What we rejected:**
  - Token totals.
  - Terminal-density rows and session lists.
- **Used in Vortex:** The brighter ring and brass marker on the helper that is working now, and four small ticks under each helper that fill as its turns land.

---

## Patchwork (in "Six interfaces for understanding coding agents")

- **Source:** https://blog.cs2680.com/2026/assignment1/top-designs (2026-10-04)
- **What it is:** A lanes view of agent work. The lead's column records the tasks it assigned and the results it received. A subagent's column starts with its assignment and ends with its result. Repetitive activity is compressed, and failed steps sit under "Steps needing attention".
- **What we took:**
  - Every handoff has an ask and a result.
  - Compress noise instead of listing every action.
  - Put the one thing that needs attention in plain words.
- **What we rejected:**
  - Multi-column timelines.
  - Vertical position as a stand-in for time.
- **Used in Vortex:** Each helper has four log entries: ask, work, hand back, verdict. The Checks helper reports one gap in plain words and the loop routes it back.

---

## Antigravity swarms overview

- **Source:** https://glaforge.dev/posts/2026/11/25/seeing-what-your-coding-agents-are-doing-antigravity-swarms-and-generative-ui
- **What it is:** A write-up of a swarm UI. The Overview tab shows the goal, running tasks, a done count, outcome threads, the roster and a progress timeline; a Board tab shows the chronological conversation.
- **What we took:**
  - Goal, progress and roster visible at a glance.
  - The project name and the "done" line stay on screen.
- **What we rejected:**
  - Swarm-scale thread overviews.
  - Raw transcripts.
- **Used in Vortex:** The loop header shows the project name, "Turn X of Y", the percent and the word band. The roster is the map itself.
