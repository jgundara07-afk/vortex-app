---
description: Launch the Vortex terminal app for a rough idea, then read the finished prompt and build at the checkpoint.
---

# Vortex

Vortex is a terminal application. Do not write a spec yourself and do not improvise the interview. The app asks the nine questions, shows recommendations, writes the prompt and runs the linter.
1. In the project folder, run this shell command with the user arguments (keep the quotes):
   `vortex launch --tool opencode --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md`
2. If `vortex` is not found, tell the user to run `vortex doctor` and stop.
3. The launcher opens the full-screen Vortex app. Do not write a spec yourself and do not improvise the interview. When it exits, check `.vortex/DONE`. If `.vortex/CANCELLED` exists, report cancelled and do nothing.
4. If `.vortex/DONE` exists, read `.vortex/VORTEX-PROMPT.md` in full, plus `.vortex/REFERENCES.md` and `.vortex/VORTEX-SPEC.md`. Do not compress, summarize or rewrite the prompt.
5. Build from the prompt. Obey the anti-slop block, run the acceptance commands, take the screenshot or terminal checkpoint, report percentage, blocked and decision needed. Then stop and wait.
6. If the launcher could not wait for the app, tell the user to finish the Vortex window, then check `.vortex/DONE` and read the prompt.
