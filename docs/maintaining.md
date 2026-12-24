# Maintaining and improving the framework

## 1. Versions

- The template repository (`astro-foundation`) is versioned with git tags: `v1.0.0`, `v1.1.0`, …
  - **Major:** breaking changes to contracts (token contract, `qa-targets.json` format, handoff sections, file ownership).
  - **Minor:** new features, new skills, new helpers.
  - **Patch:** fixes.
- `package.json` → `foundation.version` records the framework version. In a project, it says which version the project currently follows.
- `CHANGELOG.md` lists every version with installed package versions and upgrade notes.

## 2. Improving the framework from projects

1. While building a project, Claude Code fixes framework bugs generically and adds an entry to the project's `FRAMEWORK_FEEDBACK.md`: what, why, which files.
2. From time to time, open the template repository in Claude Code and port the entries: *"Port the FRAMEWORK_FEEDBACK.md entries from <project> into the framework, generically. Bump the version and update CHANGELOG.md."*
3. Run the framework checks: `npm run verify`, `npm run qa:selftest`, `npm run qa:smoke`, `npm run qa:demo`.
4. Tag the new version.

The last task of every project is to hand its best parts back: scripts and components, but also texts, help texts, checklists and guide pages. Remove client and project names first.

Good candidates: a repeated manual step (→ a script or a skill step), a recurring QA false positive (→ stabilisation), a missing generic helper, an unclear skill instruction.

### Adding a rule

Follow `docs/rules/README.md` → "Writing a new rule". In short: only after a real project needed it, only if someone can prove it, and as a script when it must hold every time. Add it to its file with a new id, to the index if the file is new, and to `CHANGELOG.md`. Existing projects get it with `/new-project profile`.

## 3. Updating an existing project to a new framework version

Framework-owned files can be replaced. Project-owned files are never overwritten. The list is in `architecture.md` §3 and `CLAUDE.md`.

```bash
git remote add foundation https://github.com/<you>/astro-foundation.git   # once
git fetch foundation --tags
git switch -c chore/foundation-v1.1.0
git diff v1.0.0 v1.1.0 --stat              # what changed in the framework
```

Then ask Claude Code: *"Update this project from Astro Foundation v1.0.0 to v1.1.0. Replace the framework-owned paths with their v1.1.0 versions, merge package.json scripts and dependencies, merge astro.config.ts manually, keep every project-owned file, follow the upgrade notes in CHANGELOG.md, and run verify, qa:smoke and qa:regression."*

For single paths:

```bash
git checkout v1.1.0 -- .claude/skills docs qa/run.mjs   # example
```

Regression baselines (`npm run qa:regression`) show whether an update changed anything visible.

**From v1.0.0 to v1.1.0:** a site that is already live sets `site.launchedOn` to its launch date before the first v1.1.0 build. The other steps are in `CHANGELOG.md` → 1.1.0.

## 4. Dependency updates

| What | How | When |
|---|---|---|
| Astro and integrations | `npx @astrojs/upgrade`, then read the upgrade guide for major versions | Monthly, or when needed |
| Other packages | `npm outdated`, then update within the major | Monthly |
| Playwright browsers | `npm run qa:install` after updating `@playwright/test` | With every Playwright update |
| Studio | `npm update` in `studio/`, then `npm run check` there | With the site, at least yearly |
| TypeScript | Stay within the range supported by `@astrojs/check` | When `@astrojs/check` supports a new major |
| Node.js | Change `.nvmrc` to the next LTS when Netlify supports it | Yearly |

After any update: `npm run verify`, `npm run qa:selftest`, `npm run qa:demo`, `npm run qa:regression`. Record the versions in `CHANGELOG.md`.

A Playwright or browser update can shift rendering slightly. If the regression tests show only noise, re-approve the baselines with the designer's agreement.

## 5. Keeping the Claude Code layer healthy

- `CLAUDE.md` stays short (under 200 lines; it's about 80). New permanent rules go there only if they apply to every session. Procedures go into skills.
- If rules start to apply only to certain files, move them into path-scoped rules in `.claude/rules/` (`paths:` frontmatter), which load only when matching files are touched.
- Run `/doctor prompt-audit` in Claude Code now and then. It reports outdated or conflicting instructions across `CLAUDE.md`, rules and skills.
- Skills stay under 500 lines. Put reference material in files next to `SKILL.md`.
- `design-handoff` must stay portable: only `name` and `description` in its frontmatter (Claude chat rejects Claude Code-only fields), no `!` command injection.
- After changing `design-handoff`, re-package it for Claude chat: zip the `design-handoff/` folder (with `SKILL.md` at its top level) as `design-handoff.skill` and add it to Claude again.

## 6. Adding a new skill

1. Check whether a built-in Claude Code skill (`/verify`, `/run`, `/code-review`, `/debug`, `/simplify`) or an existing skill already covers it.
2. Create `.claude/skills/<name>/SKILL.md` with `name`, a `description` that states what it does and when to use it, and optionally `argument-hint`. Use `disable-model-invocation: true` for side effects.
3. Structure: purpose, inputs, procedure, outputs, quality checks, like the existing five.
4. Reference repo scripts instead of embedding long code.
5. Add it to `CLAUDE.md` → Skills, `README.md` and `architecture.md` §11. Bump the minor version.

## 7. When to grow the architecture

| Signal | Step |
|---|---|
| Several people contribute | GitHub Actions running `npm run verify` and `npm run qa:smoke` on pull requests |
| Many projects need the same skill update | Package the skills as a Claude Code plugin in their own repository, so updates reach every project without copying |
| Projects need interactive widgets | Add one UI framework integration as an opt-in extra, like Sanity |
| Multilingual sites | An i18n extra: routing, `hreflang` in the SEO component, per-locale content |
