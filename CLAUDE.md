# CLAUDE.md — agents-ui

Voir `AGENTS.md` pour le brief complet, la stack, les conventions et la structure.

## Spécificités Claude Code

- Le projet **manipule** `~/.claude/jobs/<short-id>/state.json` (filesystem du daemon Claude Code natif). Toute modification du schéma doit être validée contre la version courante de Claude Code (`claude --version`).
- Le projet **spawne** le binaire `claude` via `execa`. Toujours utiliser `stdio: 'inherit'` pour le handover TTY (Phase 3).
- Skills utiles pendant le dev :
  - `/agentic-tool-system` — patterns pour définir tools dans un agent
  - `/agentic-streaming` — patterns streaming si on parse `timeline.jsonl`
  - `/agentic-context-management` — patterns context window

## Pendant le développement

- Le plan d'exécution est dans `ROADMAP.md` (6 phases)
- Suivre l'ordre des phases, ne pas mélanger
- Acceptance criteria de chaque phase = critère de complétion (pas de "presque fini")
- Si bloqué : lire `~/.claude/jobs/<id>/state.json` d'une session existante pour comprendre le format réel

## Tests

`bun test` couvre :
- `jobs-parser.ts` : parsing de `state.json` réels (fixtures depuis `~/.claude/jobs/`)
- `completion.ts` : autocomplete `@file` et `/command`
- `claude-spawn.ts` : assertions sur les arguments passés à `execa`

Pas de tests unitaires de composants Ink (rendu visuel = revue manuelle).

## Reste : voir AGENTS.md
