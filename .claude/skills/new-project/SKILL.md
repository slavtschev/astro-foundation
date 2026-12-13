---
name: new-project
description: Initialise a website repository created from the Astro Foundation template. Sets the site identity, enables the chosen optional integrations (Sanity, Netlify Forms, on-demand rendering), fills PROJECT.md and verifies the baseline build. Re-run with "add <integration>" to enable an integration later.
argument-hint: "[project-name] | add sanity|forms|ssr"
disable-model-invocation: true
allowed-tools:
  - Bash(npm install)
  - Bash(npm install *)
  - Bash(npm run *)
  - Bash(git status *)
  - Bash(git add *)
  - Bash(git commit *)
---

# /new-project

Turn a fresh copy of the template into a configured project, or add an integration to an existing one. Arguments: `$ARGUMENTS`

## Inputs

- Optional project name, or `add <integration>`, from the arguments.
- The answers to the setup questions in step 1.
- `design/HANDOFF.md`, if it already exists, to prefill the answers.

## Before you start

1. Confirm this is a Foundation repo: `package.json` has a `foundation.version` field. If not, stop and explain.
2. Detect the mode. If `src/site.config.ts` still contains `TODO(project)`, this is an **initial setup**. If not and the arguments start with `add`, this is **add an integration**. Otherwise ask what the user wants.
3. Run `git status`. If there are uncommitted changes, ask before continuing.
4. Check that the Node.js version satisfies `.nvmrc`. If `node_modules/` is missing, run `npm install`.

## Initial setup

1. **Ask once, all questions together** (use the question tool if available). Prefill from `HANDOFF.md` §1, §4 and §11 when present:
   - Project name. Derive a kebab-case slug for `package.json`.
   - Production URL, or "not known yet".
   - Language and locale, e.g. `en` / `en_US`.
   - Client or owner, and one line on the site's purpose.
   - Integrations: Sanity (yes / no / later) · Netlify Forms (yes / no) · on-demand rendering (default no; only if a named feature needs it).
   - Design viewports, if known. Default: mobile 390×844, desktop 1440×900.
2. **Identity.**
   - `package.json`: set `name`. Keep `foundation.version` and the scripts unchanged.
   - `src/site.config.ts`: `name`, `url` (if unknown, keep `https://example.com` and record it as open), `lang`, `locale`, `defaultTitle`, `titleTemplate`, `description` (from the handoff, otherwise `TODO(content)`). Keep `indexable: false`; it is switched on at launch by `/pre-deploy launch`.
   - `PROJECT.md`: fill Overview and Integrations. Add the framework version and today's date.
   - `README.md`: replace the first section ("About this template") with a short project introduction. Keep the rest.
3. **Integrations.** For each chosen integration, follow "Enabling integrations" below. Leave `extras/` untouched for integrations not chosen.
4. **Design inputs.** Make sure `design/source/`, `design/reference/` and `design/assets/` exist. If `design/qa-targets.json` is missing, leave it missing; `/design-handoff` creates it.
5. **Browser for QA.** Run `npm run qa:install` once. It downloads Chromium for Playwright, about 150 MB. Tell the user before it starts.
6. **Verify.**
   - `npm run verify` passes.
   - `npm run qa:smoke` passes.
   - `npm run qa:selftest` passes.
   Fix any failure caused by your edits. If a failure comes from the framework itself, log it in `FRAMEWORK_FEEDBACK.md` and tell the user.
7. **Commit** with the message `chore: initialise <name> from Astro Foundation v<version>`. Do not push.

## Enabling integrations

The same steps apply to initial setup and to `add <integration>`.

- **sanity**: follow `docs/sanity.md` → "Enable Sanity" exactly. That covers copying `extras/sanity/src/*` into `src/`, the packages, the env schema fields in `astro.config.ts` and the `.env.example` entries. Never ask for, write or print tokens or project secrets. Tell the user which variables to set locally (`.env`) and in Netlify.
- **forms**: keep `src/scripts/form.ts`. Add to `PROJECT.md` that Netlify form detection must be enabled once in the Netlify UI (Forms → Enable form detection) and that the next deploy registers the forms.
- **ssr**: only with a named reason, which you record in `PROJECT.md`. Follow `docs/netlify.md` → "On-demand rendering".

After enabling an integration, run `npm run verify`, update `PROJECT.md` → Integrations, and commit with `feat: enable <integration>`.

## Outputs

- A configured repository with one commit.
- A summary for the user:
  - the choices made;
  - open items, such as an unknown URL;
  - the manual steps: push to GitHub; in Netlify, import the repository (build settings come from `netlify.toml`), add environment variables and, if forms are used, enable form detection; for Sanity, create the project in Sanity;
  - the next step: run `/design-handoff`, or place the handoff files in `design/`.

## Quality checks

- [ ] No `TODO(project)` left in `package.json`, `src/site.config.ts` or the Overview of `PROJECT.md`, except fields recorded as open.
- [ ] `npm run verify`, `npm run qa:smoke` and `npm run qa:selftest` pass.
- [ ] No secrets in any file. `.env` is not committed and holds no real values written by you.
- [ ] Only the chosen integrations are enabled. `extras/` is unchanged otherwise.
- [ ] `PROJECT.md` reflects every choice.
