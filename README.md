# agents-ui

Ink TUI replacement for Claude Code's native `claude agents` dashboard.

It stays compatible with native Claude Code jobs by reading `~/.claude/jobs/<short-id>/state.json`, then adds the dashboard features missing from the native view: live `@file` completion, live `/command` completion, and local meta screens.

## Install

```bash
bun install
bun link
agents-ui
```

For development:

```bash
bun run dev
```

## Usage

- `haut/bas` selects a session.
- `Enter` on a session runs `claude --resume <sessionId>` with full TTY handoff.
- Type a prompt and press `Enter` to create a background job and stay in the dashboard.
- `Enter` on an existing job resumes it with full TTY handoff, then returns here when Claude exits.
- `@file` opens fuzzy file completion and inserts an absolute path.
- `/status`, `/mcp`, `/agents`, `/help` run locally from the parent dashboard.
- `Ctrl+X` asks for confirmation, then removes the selected native job folder.
- `Esc` returns from meta screens.
- `?` opens the help sheet.
- `q` quits from the dashboard.

## Verification

```bash
bun run typecheck
bun test
bun run build
```

## Native Compatibility

`agents-ui` reads Claude Code's native job folders:

```text
~/.claude/jobs/<short-id>/state.json
~/.claude/jobs/<short-id>/timeline.jsonl
```

Observed states are rendered like the native dashboard:

- `blocked` -> `Needs input`
- `working` -> `Working`
- `idle` -> `Completed`

Background jobs are launched through the installed `claude` binary in non-interactive persistent mode. Session handoff is delegated to `claude --resume`. There is no custom REPL implementation.

## Screenshots

### Dashboard

![Dashboard](docs/screenshots/dashboard.svg)

### Status

![Status screen](docs/screenshots/status.svg)

### Help

![Help screen](docs/screenshots/help.svg)

## License

MIT
