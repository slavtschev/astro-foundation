---
name: new-project
description: Initialise a website repository created from the Astro Foundation template. Sets the site identity, asks the eight project profile questions, lists the rules that apply in EVIDENCE.md, enables the chosen optional integrations (Sanity, Studio, Netlify Forms, on-demand rendering) and verifies the baseline build. Re-run with "add <integration>" to enable an integration later, or with "profile" to update the answers.
argument-hint: "[project-name] | profile | add sanity|studio|forms|ssr"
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

- Optional project name, `profile`, or `add <integration>`, from the arguments.
- The answers to the setup questions in step 1.
- `design/HANDOFF.md`, if it already exists, to prefill the answers.

## Before you start

1. Confirm this is a Foundation repo: `package.json` has a `foundation.version` field. If not, stop and explain.
2. Detect the mode. If `src/site.config.ts` still contains `TODO(project)`, this is an **initial setup**. If not and the arguments start with `add`, this is **add an integration**. If the argument is `profile`, do only "The project profile" below. Otherwise ask what the user wants.
3. Run `git status`. If there are uncommitted changes, ask before continuing.
4. Check that the Node.js version satisfies `.nvmrc`. If `node_modules/` is missing, run `npm install`.

## Initial setup

1. **Ask once, all questions together** (use the question tool if available). Prefill from `HANDOFF.md` §1, §4 and §11 when present:
   - Project name. Derive a kebab-case slug for `package.json`.
   - Production URL, or "not known yet".
   - Language and locale, e.g. `en` / `en_US`.
   - Client or owner, and one line on the site's purpose.
   - The eight questions from "The project profile" below, with the usual answers prefilled.
   - Integrations, suggested from the answers: Sanity (yes / no / later) · Studio in `studio/` (yes when a client edits in Sanity) · Netlify Forms (yes / no) · on-demand rendering (default no; only if a named feature needs it).
   - Design viewports, if known. Default: mobile 390×844, desktop 1440×900.
2. **Identity.**
   - `package.json`: set `name`. Keep `foundation.version` and the scripts unchanged.
   - `src/site.config.ts`: `name`, `url` (if unknown, keep `https://example.com` and record it as open), `lang`, `locale`, `defaultTitle`, `titleTemplate`, `description` (from the handoff, otherwise `TODO(content)`). Keep `indexable: false`; it is switched on at launch by `/pre-deploy launch`.
   - `PROJECT.md`: fill Overview, Profile and Integrations. Add the framework version and today's date.
   - `EVIDENCE.md`: add the rules that apply.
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

## The project profile

Ask all eight together. Show the usual answer, so the user only has to change what differs. Record "open" for anything unknown, and never fill a gap with a guess.

| # | Question | Usual answer | What the answer decides |
|---|---|---|---|
| 1 | What should the site change, and how will we know? | Always ask | Content priorities, statistics, the review after launch |
| 2 | Who edits what, how often, on which device and browser? | Always ask | The editing rules (`docs/rules/editing.md`), Sanity, Studio, the hosting plan |
| 3 | One language or two, now or later? | One | A second language is not built in yet. Record it and tell the user |
| 4 | What exists already: site, domain, email, photos? | Always ask | An old site needs `old-addresses.txt`: one old path per line |
| 5 | What does it collect or sell? | Always ask | Forms, consent, privacy notice. Selling belongs in Shopify: stop and say so |
| 6 | Which market and sector? | Always ask | Legal texts and the accessibility duty. Tell the user to confirm these with a lawyer |
| 7 | Whose accounts, on which plans, and who pays? | The client's, and they pay | Domain, hosting and CMS plan |
| 8 | Who looks after it, and until when? | The developer for six months, then the client | Support end date, guide, the check before leaving |

Then:

1. Write the answers in `PROJECT.md` → Profile, one short line each.
2. If a client edits, work out the hosting cost: publishes a month × 15 credits, against the monthly credits of the plan. Write the sum in the Profile. If it uses more than two thirds of the plan, say so and name the next plan up. Check the current prices first (`docs/rules/editing.md` → Facts).
3. Read `docs/rules/README.md` and every rules file whose "Apply when" matches. Add one row to `EVIDENCE.md` for each rule: id, what must be true, due by, status `open`.
4. For a rule whose state is **missing**, tell the user now. They either accept an exception or plan the work.
5. When run as `profile` on an existing project, keep every proved row. Add new rules, and list rules that no longer apply instead of deleting them.

## Enabling integrations

The same steps apply to initial setup and to `add <integration>`.

- **sanity**: follow `docs/sanity.md` → "Enable Sanity" exactly. That covers copying `extras/sanity/src/*` into `src/`, the packages, the env schema fields in `astro.config.ts` and the `.env.example` entries. Never ask for, write or print tokens or project secrets. Tell the user which variables to set locally (`.env`) and in Netlify.
- **studio**: needs Sanity. Follow `docs/sanity.md` → "Studio". Copy `extras/sanity/studio/` to `studio/`, replace the example types with the project's content model, and write titles and help texts in the editor's language. Run `npm install` inside `studio/`, then `npm run check:studio`. The user logs in and deploys the Studio.
- **forms**: keep `src/scripts/form.ts`. Add to `PROJECT.md` that Netlify form detection must be enabled once in the Netlify UI (Forms → Enable form detection) and that the next deploy registers the forms.
- **ssr**: only with a named reason, which you record in `PROJECT.md`. Follow `docs/netlify.md` → "On-demand rendering".

After enabling an integration, run `npm run verify`, update `PROJECT.md` → Integrations, and commit with `feat: enable <integration>`.

## Outputs

- A configured repository with one commit.
- A summary for the user:
  - the choices made, and the profile answers still open;
  - the rules that apply, and any that can't be met yet;
  - open items, such as an unknown URL;
  - the manual steps: push to GitHub; in Netlify, import the repository (build settings come from `netlify.toml`), add environment variables and, if forms are used, enable form detection; for Sanity, create the project in Sanity;
  - the next step: run `/design-handoff`, or place the handoff files in `design/`.

## Quality checks

- [ ] No `TODO(project)` left in `package.json`, `src/site.config.ts` or the Overview of `PROJECT.md`, except fields recorded as open.
- [ ] `npm run verify`, `npm run qa:smoke` and `npm run qa:selftest` pass.
- [ ] No secrets in any file. `.env` is not committed and holds no real values written by you.
- [ ] Only the chosen integrations are enabled. `extras/` is unchanged otherwise.
- [ ] `PROJECT.md` reflects every choice. All eight profile questions have an answer or say "open".
- [ ] `EVIDENCE.md` has one row for every rule that applies, and nothing is marked proved without proof.
