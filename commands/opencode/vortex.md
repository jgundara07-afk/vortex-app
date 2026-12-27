---
description: Open the Vortex app window for a rough idea, then build from the finished prompt
---

!`vortex launch --tool opencode --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md`

The command above opens the standalone Vortex desktop app window with the idea filled in. No localhost page is used. If `vortex` is not found, run `vortex doctor` and stop.

When the window closes:

- If the command printed `Vortex cancelled` or `.vortex/CANCELLED` exists, report cancelled and do nothing.
- If `.vortex/DONE` exists, read `.vortex/VORTEX-PROMPT.md` in full, plus `.vortex/REFERENCES.md` and `.vortex/VORTEX-SPEC.md`. Do not compress or summarize the prompt.

Follow that prompt exactly: build the first working version, do not add features outside Scope, run every acceptance command, take the screenshot or terminal checkpoint, report percentage, blocked and decision needed, then stop and wait.
