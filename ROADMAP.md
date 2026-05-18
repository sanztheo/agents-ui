# agents-ui — Roadmap

## Vision

TUI Ink qui remplace le mode `claude agents` natif de Claude Code, avec deux améliorations clés :

1. **Prompt parent enrichi** — autocomplete `@file` en live (fuzzy fichiers du cwd) + autocomplete `/command` en live (skills + commandes meta)
2. **Commandes meta accessibles depuis le dashboard** — `/status`, `/mcp`, `/agents` exécutables sans rentrer dans une session

## Why

Le mode `claude agents` natif est minimaliste : input basique, zéro autocomplete, et toutes les commandes utiles (`/status`, `/mcp`, etc.) ne sont accessibles qu'après être rentré dans une session. On comble ce gap.

## Stack

| Composant | Choix |
|---|---|
| Runtime | Bun |
| TUI | Ink (React for CLI) |
| FS watch | chokidar |
| Spawn `claude` | execa |
| Fuzzy match | fuzzysort |
| Input prompt | ink-text-input (wrappé) |
| Gitignore filter | ignore |
| Langage | TypeScript strict |

## Stratégie de compatibilité

**Lecture/écriture `~/.claude/jobs/<id>/state.json` au format natif Claude Code.**

Conséquences :
- Nos sessions apparaissent dans `claude agents` natif et vice versa
- Tu peux switcher entre notre dashboard et le natif sans perdre tes jobs
- On dépend du schéma natif (stable : `state`, `detail`, `tempo`, `intent`, `sessionId`, `cwd`, `name`, `createdAt`, `updatedAt`)

## Phases

### Phase 0 — Setup
- `bun init` dans `/Users/sanz/Desktop/agents-ui/`
- Installer deps : ink, react, chokidar, execa, fuzzysort, ink-text-input, ignore, date-fns, @types/react
- Config `tsconfig.json` strict
- Entry point `bin/agents-ui.tsx`
- Script `bun run dev` qui lance le TUI
- **Acceptance** : `bun run dev` ouvre un TUI Ink qui affiche "agents-ui" et quitte sur `q`

### Phase 1 — Dashboard read-only
- Module `lib/jobs-watcher.ts` : watch `~/.claude/jobs/` via chokidar (events add/change/unlink)
- Module `lib/jobs-parser.ts` : lit + valide `state.json` (Zod schema basé sur le format natif observé)
- Composant `<JobList>` : groupe les jobs par état (Needs input / Working / Completed) comme dans le natif
- Format ligne : `nom · détail · age relatif` (avec date-fns)
- Navigation flèches haut/bas pour sélectionner une session
- `q` pour quitter
- **Acceptance** : lancer le TUI affiche en temps réel toutes les sessions présentes dans `~/.claude/jobs/`, identique au rendu du `claude agents` natif (cf. screenshots dans `docs/screenshots/native-agents-view.png` si dispo)

### Phase 2 — Prompt riche (cœur de la valeur ajoutée)
- Composant `<RichPromptInput>` qui détecte les déclencheurs `@` et `/` pendant la frappe
- Sur `@` : ouvrir un dropdown fuzzy file picker en live
  - Source : `git ls-files` si dans un repo, sinon walk récursif du cwd
  - Filtre `.gitignore` via le package `ignore`
  - Fuzzy match via fuzzysort
  - Navigation flèches, Tab/Enter pour insérer
  - À l'insertion : remplacer `@xxx` par le chemin **absolu** dans le buffer
- Sur `/` : ouvrir un dropdown autocomplete pour
  - Commandes meta locales (cf. Phase 4) : `/status`, `/mcp`, `/agents`, `/help`
  - Skills locaux trouvés dans `~/.claude/skills/*/SKILL.md` et `.claude/skills/*/SKILL.md`
  - Commands trouvées dans `~/.claude/commands/*.md`
- Sur Enter : si le prompt commence par une commande meta → exécute localement (Phase 4) ; sinon → spawn une session (Phase 3)
- **Acceptance** : taper `@auth` propose les fichiers contenant "auth", sélectionner un fichier injecte son chemin absolu dans le buffer ; taper `/sta` propose `/status` et l'exécute localement

### Phase 3 — Actions sur sessions
- **Enter** sur une session de la liste → `execa('claude', ['--resume', sessionId], { stdio: 'inherit' })` qui remplace le TUI (handover TTY complet), retour au dashboard à la sortie de la session
- **Submit prompt** (pour un prompt non-meta) → `execa('claude', ['-w', expandedPrompt], { stdio: 'inherit' })` en foreground (option B convenue)
  - L'utilisateur fait `/bg` manuellement dans la session pour la backgrouder
- **Ctrl+X** sur une session → confirmation puis kill (signal au PID daemon associé ou suppression contrôlée du dossier `~/.claude/jobs/<id>/`)
- Préserver les couleurs et l'état terminal au retour
- **Acceptance** : on peut entrer dans une session, en sortir, et le dashboard reprend la main correctement sans corruption d'affichage

### Phase 4 — Commandes meta locales
- `/status` → écran lisant `~/.claude/.claude.json`, `~/.claude/daemon.status.json`, config MCP, version `claude --version`, affichage similaire au screen natif (Settings / Status / Config / Usage / Stats)
- `/mcp` → écran listant les MCP servers configurés et leur état (connected / need auth / pending / failed) via lecture de `~/.claude/mcp-needs-auth-cache.json` et config MCP
- `/agents` → liste des fichiers `~/.claude/agents/*.md` avec preview du frontmatter (description) ; Enter sur un agent affiche son contenu complet
- `/help` → cheat sheet des raccourcis et commandes
- Esc pour revenir au dashboard
- **Acceptance** : exécuter `/status` depuis le prompt parent ouvre un screen affichant version, session ID, cwd, login method, organization, model, MCP servers, setting sources — sans rentrer dans une session Claude

### Phase 5 — Polish
- Couleurs cohérentes avec le natif (jaune `Needs input`, blanc `Working`, gris `Completed`)
- Légende des raccourcis en bas (style natif)
- Cheat sheet `?` qui ouvre une modale d'aide
- README.md : installation, usage, screenshots, license MIT
- `package.json` bin entry pour `bunx agents-ui` ou install global
- **Acceptance** : un utilisateur tiers peut cloner, `bun install && bun link`, et utiliser sans doc supplémentaire

## Décisions actées

- **Stack** : Bun + Ink + TS strict (matche l'existant Anthropic)
- **Compat** : filesystem natif `~/.claude/jobs/`
- **Spawn (Phase 3)** : option B (foreground, `/bg` manuel)
- **Worktree** : on délègue à `claude -w` natif, pas de réimplémentation
- **Test framework** : `bun test` (intégré, zéro config)

## Non-goals (explicitement hors scope)

- Pas de réimplémentation du REPL Claude Code lui-même
- Pas d'UI web ou desktop
- Pas de multi-machine / multi-user / sync cloud
- Pas de DAG / orchestration multi-agent complexe (Phase 1 du natif suffit)
- Pas de billing / tracking tokens (le natif le fait déjà)
- Pas de plugin system custom (skills natifs Claude Code suffisent)

## Risques connus

| Risque | Mitigation |
|---|---|
| Schéma `state.json` change avec une release Claude Code | Versioning explicite + fallback parsing tolérant |
| Conflit d'écriture si natif et notre TUI écrivent en même temps | Lock file ou détection lock daemon natif |
| `claude --resume` casse l'écran terminal au retour | Sauvegarder/restaurer alternate screen buffer manuellement |
| Spawn `claude -w` sans `--bg` direct → user doit faire `/bg` | Documenter clairement dans README + cheat sheet |
