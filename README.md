# agents-ui

> Enhanced TUI for Claude Code's `claude agents` mode — live `@file` and `/command` autocomplete, plus meta commands (`/status`, `/mcp`, `/agents`) accessible directly from the dashboard.

**Status:** in development. See [ROADMAP.md](./ROADMAP.md) for the full plan and phases.

## Why

The native `claude agents` dashboard is minimal: basic prompt input, no autocomplete, and useful commands like `/status` or `/mcp` are only reachable after entering a session. `agents-ui` fills that gap while remaining 100% compatible with the native filesystem (`~/.claude/jobs/`).

## Features (target)

- **Live `@file` autocomplete** in the dashboard prompt (fuzzy match, respects `.gitignore`)
- **Live `/command` autocomplete** for skills, slash commands, and meta utilities
- **Meta screens** (`/status`, `/mcp`, `/agents`) without entering a session
- **Native compatibility**: sessions appear in both `agents-ui` and `claude agents`

## Stack

Bun · Ink (React for CLI) · TypeScript strict · chokidar · execa · fuzzysort

## Architecture

Reads and writes `~/.claude/jobs/<short-id>/state.json` using Claude Code's native schema, so sessions are visible from both `agents-ui` and `claude agents` natively. Spawns the native `claude` binary via `execa` — no REPL reimplementation.

## Install (TBD)

```bash
# placeholder until Phase 5
bun install
bun link
agents-ui
```

## Roadmap

Six phases, ~5–7 working days. Full plan in [ROADMAP.md](./ROADMAP.md):

0. Setup
1. Dashboard read-only
2. Rich prompt input (`@` / `/` autocomplete)
3. Session actions (enter / submit / stop)
4. Meta commands (`/status`, `/mcp`, `/agents`)
5. Polish + README + license

## Contributing

Single-author project for now. PRs welcome once the MVP lands (end of Phase 5).

## License

MIT
