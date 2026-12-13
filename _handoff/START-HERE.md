# Start here

This folder is the starting point of the **Astro Foundation** master repository. Most of the documentation, the Claude Code rules and the skills are already written. Claude Code builds the rest (code, configs, QA system) from `IMPLEMENTATION-HANDOFF.md`.

## What's in the package

| Deliverable | File |
|---|---|
| A. Architecture specification | `docs/architecture.md` |
| B. Claude Code skills | `.claude/skills/*/SKILL.md` (+ the handoff template and QA example) |
| C. Permanent instructions | `CLAUDE.md`, `PROJECT.md`, `.claude/settings.json` |
| D. Design handoff system | `.claude/skills/design-handoff/handoff-template.md`, `docs/design-handoff.md` |
| E. Visual QA procedure | `docs/visual-qa.md`, `.claude/skills/visual-qa/SKILL.md` |
| F. Technical implementation handoff | `_handoff/IMPLEMENTATION-HANDOFF.md` |
| G. Documentation | `README.md` and `docs/` |

The `.claude` folder is hidden in Finder (`Cmd+Shift+.` shows it).

`design-handoff.skill`, delivered next to this folder, is the same handoff skill packaged for Claude chat, where you design.

## Build the master repository

1. Create an empty private GitHub repository, e.g. `astro-foundation`.
2. Put the contents of this folder into its local clone, hidden files included.
3. Open Claude Code in that folder and paste:

   > Read `_handoff/IMPLEMENTATION-HANDOFF.md` completely, then `docs/architecture.md` and `CLAUDE.md`. Build the Astro Foundation master repository exactly as specified, phase by phase, on the branch `build/v1`, committing after each phase. Keep the provided files unchanged unless the handoff allows a correction. Verify APIs against the current official docs and record every deviation. Don't connect accounts, deploy or push. When everything in §7 passes, give me the build report from §9.

4. Review the build report. Push, merge into `main`, mark the repository as a template in its GitHub settings, and tag `v1.0.0`.
5. Add `design-handoff.skill` to Claude.

## Then, for every website

Create a repository from the template → clone → `/new-project` → design handoff → `/build-page` → `/visual-qa` → `/pre-deploy`. The steps are in `README.md` and `docs/project-checklist.md`.
