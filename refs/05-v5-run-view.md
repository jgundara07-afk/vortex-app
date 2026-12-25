# 05 · V5 run view reference notes

Built 2026-12-25, before the V5 code. Scope: the final screen after the prompt is accepted — a run you can watch.

## Public patterns studied

- **Agent run viewers** (Linear agent sessions, Devin, Replit Agent, Cursor background agents, GitHub Actions job graph): one lead/orchestrator node with worker nodes around it, each with a plain state word and an edge that lights while work moves.
- **Change streams** (PR activity feeds, Vercel deployment logs turned into change cards): each row is a file or block, with path, short summary, time and a state (accepted, waiting), not an unfiltered console log.
- **Definition of done** (issue checklists, acceptance criteria panels): a visible list; the percentage is a count of finished items over that list. No animated or invented progress bar.
- **Approval gates** (CI manual approvals, design review handoffs): the run visibly stops, names exactly what it waits on, offers one primary accept and a single note field for send-back.
- **Plain narration** (paired with the graph, not a chat): short sentences for what happened, what is next, and what the person must do, with one ask at a time.

## What V5 takes

- One lead swirl (dark disc, five petals, reads as a violette flower) with four subagents: Plan, Design, Build, QA.
- Real states: idle, working, waiting, done, failed. Edges carry moving packet dots and a pulse on active nodes; no video, no stock art.
- Done list of 10 items wired to the scripted run steps. Percent = `Math.round(done / total * 100)` and moves only when an item flips.
- Changes side stream: file path, `+adds -dels` summary or still dimensions, clock time, agent, status badge ACCEPTED or WAITING, detail and a snippet diff. Checkpoint rows carry an inline still preview.
- Checkpoint stills are drawn as SVG from the real session: product name, goal line, up to four scope items, CTA from selected functions, card tokens and radius, round badge. Caption says plainly it is a local demo still drawn from prompt tokens, not a screenshot of a built app.
- Approval panel labelled WAITING ON YOU: Accept still, one-line note, Send back. Send back adds a rework note change, marks QA failed for one tick, then returns the same checkpoint at round + 1 with the note on the still.
- Narration block: HAPPENED, NEXT, NEEDS FROM YOU, plus the last four step lines. Plain short sentences.
- Honest source line: "Local demo run · scripted from your prompt · no model configured" unless the single `/api/run` adapter returns model narration.

## What V5 avoids

- Fake progress bars, invented token counts or measured-sounding metrics from the scripted demo.
- Logs without file identity, chat bubbles, confetti, neon glow, gradients, stock robot art.
- More than one ask at a time; the checkpoint is the only place the run needs the person.
- A model requirement. Local scripted logic is the floor; model narration is one adapter call that can fail back to local.
