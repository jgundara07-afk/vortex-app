# 03 — Interoperability: where the spec file goes

Checked 2026-12-23 against the official docs linked in each row. Facts only; no claims are made for tools not listed here.

## Verified instruction-file locations

| Tool | File it reads | Where it goes | Official source |
|---|---|---|---|
| Claude Code | `CLAUDE.md` (or `.claude/CLAUDE.md`) | Project root | https://code.claude.com/docs/en/memory |
| OpenAI Codex | `AGENTS.md` (or `AGENTS.override.md`) | Project root; Codex reads from the project root down to the working directory. 32 KiB default cap on project docs. | https://developers.openai.com/codex/guides/agents-md |
| Cursor | `AGENTS.md`, or project rules in `.cursor/rules/*.mdc` | Project root | https://cursor.com/docs/rules , https://cursor.com/help/customization/rules |
| Gemini CLI | `GEMINI.md` | Workspace directory (hierarchical lookup) | https://geminicli.com/docs/cli/gemini-md/ |
| GitHub Copilot | `.github/copilot-instructions.md` | Repository `.github` folder | https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions |
| Any other coding tool | `VORTEX-SPEC.md` | Anywhere the user keeps notes; attach it or paste it into the first message | No automatic loading is claimed. |

Additional facts from the same pages:

- Claude Code's memory page also covers `AGENTS.md` support. We claim only `CLAUDE.md` / `.claude/CLAUDE.md` for Claude Code.
- Cursor's docs also cover `CLAUDE.md`, and Cursor's help page says `AGENTS.md` in the project root is picked up automatically.
- GitHub Copilot also supports `AGENTS.md`, `CLAUDE.md` and `GEMINI.md`; the repository-wide file is `.github/copilot-instructions.md`.
- Codex's fallback filenames are configurable; the default is `AGENTS.md`.

## What we claim in the app

- Vortex writes one plain markdown file. The user chooses the filename: `VORTEX-SPEC.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` or `copilot-instructions.md`.
- For the five tools in the table, the app shows the exact file name and folder from the official docs, with a link to the source.
- For any other tool, the app says: keep `VORTEX-SPEC.md` and attach it or paste it in the first message.
- The five supported names produce the same content. Only the filename changes.
- The footnote states the date checked and that the user should re-check the tool's docs.

## What we do NOT claim

- We do not claim that any unlisted tool reads the file automatically.
- We do not claim that Vortex runs, connects to or controls these tools.
- We do not claim that Vortex has been tested inside each tool. The table records where each tool's own docs say it reads instructions from.
- We do not claim support for tool versions earlier or later than the docs checked on 2026-12-23.
