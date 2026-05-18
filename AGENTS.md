# agents-ui

TUI Ink qui remplace le mode `claude agents` natif de Claude Code, avec autocomplete `@file` / `/command` en live et commandes meta (`/status`, `/mcp`, `/agents`) accessibles depuis le dashboard parent.

Plan d'exécution complet dans `ROADMAP.md`. Prompt prêt-à-coller pour Codex dans `CODEX_PROMPT.md`.

## Stack

- **Runtime** : Bun
- **TUI** : Ink (React for CLI)
- **Langage** : TypeScript strict
- **FS watch** : chokidar
- **Spawn `claude`** : execa
- **Fuzzy** : fuzzysort
- **Input** : ink-text-input (wrappé)
- **Gitignore** : ignore

## Stratégie de compatibilité

Lecture/écriture de `~/.claude/jobs/<short-id>/state.json` au **format natif Claude Code**. Conséquence : nos sessions et celles de `claude agents` natif coexistent dans le même filesystem.

Schéma minimum de `state.json` (cf. ROADMAP) :
```
state, detail, tempo, inFlight, intent, sessionId,
daemonShort, cwd, createdAt, updatedAt, template, backend, name
```

États observés : `blocked` (= Needs input), `working`, `idle`.

`timeline.jsonl` : 1 event JSON / ligne (`at`, `state`, `detail`, `text`).

## Commandes

```bash
bun install       # deps
bun run dev       # lance le TUI en watch mode
bun run build     # build production
bun test          # tests intégration
bun run typecheck # tsc --noEmit
```

## Conventions de code

- TypeScript strict, `unknown` + Zod sur les entrées externes, jamais `any`
- Named exports, `const`, `===`, `async/await`
- Pas de commentaires sauf si le WHY est non-évident
- Fonctions < 20 lignes, single responsibility
- Early returns plutôt que nesting
- Pas de feature flags ni de shims de backwards-compat — on change le code
- Pas de mocks dans les tests d'intégration des modules critiques

## Structure cible

```
agents-ui/
├── bin/agents-ui.tsx          # entry point
├── src/
│   ├── components/            # Ink components (JobList, RichPromptInput, …)
│   ├── lib/
│   │   ├── jobs-watcher.ts    # chokidar watcher
│   │   ├── jobs-parser.ts     # Zod schema + parse state.json
│   │   ├── claude-spawn.ts    # execa wrappers
│   │   └── completion.ts      # @file et /command autocomplete
│   ├── screens/               # /status, /mcp, /agents screens
│   └── types.ts               # types partagés
├── ROADMAP.md
├── CODEX_PROMPT.md
└── package.json
```

## Non-goals

- Pas de réimplémentation du REPL Claude Code
- Pas d'UI web/desktop
- Pas de DAG / multi-agent orchestration custom
- Pas de billing / tracking tokens (le natif suffit)

## Git

- Commits atomiques par phase ou sous-étape claire
- Pas de référence AI dans les messages, pas de `Co-Authored-By`
- Convention : `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `test:`

## Workflow d'exécution

1. Lire `ROADMAP.md` intégralement
2. Pour chaque phase 0 → 5 : implémenter, vérifier acceptance, commit, passer à la suivante
3. Décisions ambiguës : prendre l'option la plus simple et avancer

Référence : la roadmap est le contrat. Toute déviation doit être justifiée dans le commit ou un fichier `DECISIONS.md` ajouté au repo.
