# Prompt à coller dans Codex

```
Full autonomie [$subagent-driven-development](/Users/sanz/.codex/skills/subagent-driven-development/SKILL.md) + taskCreate
prompt "
Implémente le projet décrit dans /Users/sanz/Desktop/agents-ui/ROADMAP.md.

Working directory : /Users/sanz/Desktop/agents-ui/

Suis les phases dans l'ordre 0 → 5. Pour chaque phase :
1. Crée un task via taskCreate avec le nom de la phase
2. Implémente intégralement la phase
3. Vérifie l'acceptance criteria de la phase
4. Marque le task comme done
5. Passe à la phase suivante uniquement quand acceptance OK

Stack imposée (non négociable) :
- Runtime Bun
- TUI Ink (React for CLI)
- TypeScript strict mode
- Compat native via lecture/écriture de ~/.claude/jobs/<id>/state.json

Règles :
- Pas de mocks, pas de placeholders, pas de TODO non résolus
- Pas de scope creep — ne fais que ce que la ROADMAP décrit
- Pour toute décision technique ambiguë : prends l'option la plus simple et avance, ne pose pas de question
- Pas de tests unitaires obsessifs — tests d'intégration sur les modules critiques (jobs-watcher, jobs-parser, rich-prompt-input) suffisent
- Pas de commentaires sauf si le WHY est non-évident
- Pas de références AI dans les commits, pas de Co-Authored-By
- Commits atomiques par phase ou sous-étape claire
- Si une dépendance critique manque, installe-la (cf. liste Stack dans ROADMAP)

Référentiel de schéma natif (à respecter) :
- ~/.claude/jobs/<short-id>/state.json contient au minimum : state, detail, tempo, inFlight, intent, sessionId, daemonShort, cwd, createdAt, updatedAt, template, backend, name
- États observés : 'blocked' (= Needs input), 'working', 'idle'
- timeline.jsonl : un event JSON par ligne avec at, state, detail, text

Acceptance globale : un utilisateur peut lancer `bun run dev`, voir toutes ses sessions Claude natives, lancer une nouvelle session avec @file et /command autocomplete, et exécuter /status /mcp /agents sans rentrer dans une session.

Démarre par la Phase 0.
"
```

## Comment utiliser

1. Ouvre Codex CLI dans n'importe quel dossier
2. Copie-colle le bloc ci-dessus dans le prompt
3. Codex va lire la ROADMAP, créer les tasks, et exécuter en autonomie via subagents
