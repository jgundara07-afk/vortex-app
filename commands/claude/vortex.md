---
description: Turn a rough idea or edit into a Vortex spec and developer prompt
argument-hint: <half-formed idea or edit>
---

!`node bin/vortex.mjs "$ARGUMENTS" --tool claude --out .vortex --stdout`

The command above ran the local Vortex compiler. No model key is used. Its standard output is the developer prompt in this message.

Follow that prompt exactly: build the first working version, do not add features outside Scope, run every command in Part 11, and reply with the four blocks from Part 12.
