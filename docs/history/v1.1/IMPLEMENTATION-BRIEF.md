# Implementation brief: Astro Foundation v1.1.0

For Claude Code. Written 24 December 2026 against v1.0.0 (commit `c938349`), Astro 7.5, Sanity 7.1, Lighthouse 13.9 and Node.js 24.

You are extending the master repository of Astro Foundation. Read this whole document, `docs/architecture.md`, `docs/maintaining.md` and `CLAUDE.md` before changing anything. Then read `_handoff/files/docs/rules/`, because the rules are the reason for everything below.

## 0. Rules for this build

1. **Work on the branch `build/v1.1`.** Commit after each phase with the message in §4. Don't push, deploy or tag.
2. **The files in `_handoff/files/` are the specification.** Copy them as they are. If one contains a factual error, fix only that part and list it in the report.
3. **The files in `_handoff/reference/` are tested prototypes.** Keep their behaviour. Improve their form where the repository's standard asks for it.
4. **Check current official docs** before using an API from Astro, Sanity, Netlify or Lighthouse. If something changed, keep the behaviour described here and record the deviation.
5. **No accounts or credentials.** No Sanity, Netlify or GitHub login, no deploys, no tokens. Everything here can be tested locally.
6. **One new dependency is approved:** `lighthouse` (13.x, dev). The Studio starter has its own `package.json`. Ask before adding anything else.
7. **Don't run the project skills** in this repository.
8. **Existing projects must be able to upgrade.** Keep v1.0.0 behaviour for a site that uses none of the new features. New fields are optional.
9. Ask the user only when a decision is missing from this brief. Otherwise choose the simplest option that fits the docs, and record it.

## 1. Outcome

A client can edit their own site safely, and the repository can prove it. v1.1.0 adds:

| # | Part | Rule |
|---|---|---|
| A | A rules folder, a project profile and an evidence file | all |
| B | Unconfirmed content that can't reach visitors | EDIT-4 |
| C | Old addresses that keep working | EDIT-8 |
| D | A speed test on every page | none yet |
| E | A Studio starter with help texts and limits | EDIT-1, EDIT-2 |
| F | A demo test that proves B, C and E without any account | all of the above |

**Not in v1.1.0**, even if it looks easy: previews of unpublished drafts, a second language, monitoring, forms changes, automatic updates of existing sites, a script for EDIT-3, CI workflows.

## 2. Specifications

### A. Rules, profile and evidence

Copy from `_handoff/files/`:

| File | Owner | Note |
|---|---|---|
| `docs/rules/README.md`, `docs/rules/editing.md` | framework | new |
| `PROJECT.md` | project | replaces the v1.0.0 template |
| `EVIDENCE.md` | project | new |
| `.claude/skills/new-project/SKILL.md`, `.claude/skills/pre-deploy/SKILL.md` | framework | replace the v1.0.0 versions |

### B. Unconfirmed content

Reference: `content.ts` → `src/lib/content.ts`.

- `SiteConfig` gets `launchedOn?: string | null` (`YYYY-MM-DD`), the day the live domain was checked. The template's `src/site.config.ts` sets it to `null`, next to `indexable`.
- `contentMode()` follows from what already exists. `isIndexable()` false → `draft`. True without `launchedOn` → `launch`. True with it → `live`.
- `publishable(entries, label)` returns everything in `draft`, throws with a list in `launch`, and leaves unconfirmed entries out in `live` with one line in the build log. Only `confirmed === true` counts.
- `unconfirmed(entry)` returns a `data-unconfirmed` attribute. `src/styles/utilities.css` gives `[data-unconfirmed]` a dashed outline in `currentColor`. No colour literal and no text.
- It works for any source: Sanity documents, content collections or JSON.
- `check-dist` counts pages that contain `data-unconfirmed`. Warning by default. Error with `--strict`, and always an error in indexable mode.

### C. Old addresses

Reference: `addresses.mjs` → `scripts/addresses.mjs`, added to the integrations in `astro.config.ts`.

- `BaseLayout` gets an optional `pageId` prop, rendered as `<meta name="page-id">`. Pages made from content pass a stable id, such as the Sanity `_id`.
- Every indexable build writes `dist/addresses.json`: current addresses with their ids, and gone ones.
- After launch, a production build reads the same file from the live site. A renamed page redirects to its new address, matched by id. A removed page redirects to its nearest existing parent. Redirects from earlier builds are carried forward. A page that comes back loses its redirect.
- A 404 for the list means "first time", so it starts a new list. Any other failure stops the build, and the current site stays online.
- Rules from `public/_redirects` stay first in the file.
- Local builds don't use the network. `ADDRESSES_URL` overrides the source for tests.
- **Known limits, to document:** after a Netlify rollback, changes made since the restored deploy are missing from the list. The file is public, so it shows old addresses. `noindex` pages are left out of it.

**An old site that is being replaced.** Optional, project-owned `old-addresses.txt` in the repository root: one path per line, `#` for comments. `check-dist` tests each line:

- it exists in `dist/`, or a rule in `dist/_redirects` matches it, including `*` at the end of a path;
- following the rules ends at a page that exists, within five steps;
- compare percent-encoded paths, and ignore a trailing slash and a query string.

An old address without a destination is a warning, and an error with `--strict`. An external destination counts as resolved.

### D. Speed test

Reference: `speed.mjs` → `qa/speed.mjs`. Script `qa:speed`: build, then Lighthouse on every route in `dist/`. Accepts `--no-build` and route arguments, like the other QA commands.

- Floors: performance 90, accessibility, best practices and SEO 100. A project can change them with an optional `speed` object in `design/qa-targets.json`, which `loadTargets()` validates.
- `is-crawlable` is skipped, because pages are `noindex` until launch.
- A page below the performance floor runs three times, and the middle run counts.
- Report in `qa/results/speed.md`: one row per page with the four scores, LCP, CLS and blocking time, slowest first, and the failed audits of each page below a floor.
- Use Playwright's Chromium. The prototype was tested with desktop Chrome only, so check this first. If the headless shell doesn't work with Lighthouse, use Playwright's full Chromium and update `qa:install`.
- Expect about five seconds a page. Say so in `docs/visual-qa.md`. The test isn't part of `verify` or the Netlify build.

### E. Studio starter

Reference: `studio/` → `extras/sanity/studio/`, and `check-schema.mjs` → `scripts/check-schema.mjs`. `/new-project add studio` copies the starter to `studio/`, which is then project-owned.

- The starter shows the patterns to copy: a single settings page, a content type with limits and help texts, prices beside lengths, a photo with its description, a `confirmed` switch, and lists of what still needs work.
- `check-schema.mjs` fails on a field without a help text or a limit, and warns about parallel lists of plain values. Fields with a fixed list of options need no limit.
- Root script `check:studio` runs it on `studio/src/schemaTypes/index.ts`. Without `studio/`, or without its packages installed, it says so and exits 0. With `--strict`, missing packages are an error.
- The starter's `build` and `deploy` scripts run the check first.
- **Exclude `studio` in the root `tsconfig.json` and `.prettierignore`.** Without that, `astro check` reports errors from the Studio and the Netlify build fails. Confirmed in the prototype: 37 errors.
- Commit a `package-lock.json` in the starter. Add `studio/dist` and `studio/.sanity` to `.gitignore`.
- The project id comes from `SANITY_STUDIO_PROJECT_ID`. Document it in `.env.example` as a commented line. It is not a secret.

### F. Demo test

`npm run qa:demo` → `qa/demo.mjs`, with fixtures in `qa/fixtures/demo/`. It follows the idea of `qa:selftest`: prove that the mechanism works and that it catches failures.

Build a small site from the framework files plus fixture pages, in `qa/.cache/demo/`. It has a list page, one page per entry and three entries in a JSON file, one of them unconfirmed. Serve the "live" address list from a local server. Never touch the real `src/`. Check these cases:

| # | Case | Expected |
|---|---|---|
| 1 | Before launch | Build passes. All three entries are there, and one is marked |
| 2 | Launch day, one entry unconfirmed | Build fails and names the entry |
| 3 | After launch, one entry unconfirmed | Build passes. The entry has no page and isn't in the list |
| 4 | One entry renamed, one removed | Two redirects: to the new address, and to the parent page |
| 5 | The same build again | Both redirects are still there |
| 6 | The rename reversed | The old address is a page again, and the other one redirects to it |
| 7 | The address list can't be reached | Build fails with a readable message |
| 8 | An old address without a destination | `check-dist --strict` fails and names it |
| 9 | The Studio starter | `check-schema` passes |
| 10 | A type with a missing help text, a missing limit and two parallel lists | `check-schema` fails with two errors and one warning |

Case 9 needs the starter's packages. Run `npm ci` for it inside `qa/.cache/demo/`, or skip it with a clear message under `--skip-studio`.

## 3. Documentation changes

Keep each change short, and match the tone of the file.

| File | Change |
|---|---|
| `CLAUDE.md` | Commands: add `qa:speed`, `qa:demo`, `check:studio`. Ownership: `EVIDENCE.md`, `old-addresses.txt` and `studio/` are project-owned. Content: entries with facts go through `publishable()`, pages made from content pass `pageId`, and Claude never marks a rule proved without proof. Stay under 150 lines |
| `docs/architecture.md` | §3 and §4: new files and owners. §5: contracts for the profile, evidence and address list. §6: one row per new decision. §12: drafts preview as "planned". §14: notes for v1.1.0 |
| `docs/sanity.md` | §3 "Studio": the starter, `check:studio`, the user's login and deploy. §4: **derive the content model from real content, before design**. The current text says the opposite. The handoff then maps fields to sections. Add limits, rows for facts that belong together, and `confirmed`. §5: `confirmed` and `_id` in every query |
| `docs/netlify.md` | §2: generated redirects. §6: the cost of a publish, and an alert for a failed deploy. Options: Netlify's email on Pro and Enterprise, or a deploy notification by HTTP request to an automation service the client already uses. Prove it by breaking a build |
| `docs/project-checklist.md` | Profile and evidence at setup, old addresses, `qa:speed`, the `launchedOn` step after launch, handover and end of support with EDIT-9 and EDIT-10 |
| `docs/visual-qa.md` | `qa:speed`, and the test entries from EDIT-3 |
| `docs/maintaining.md` | §2: the last task of every project is to hand its best parts back, including texts and checklists. How to add a rule. §3: upgrading from v1.0.0 |
| `docs/design-handoff.md`, `handoff-template.md` | §11 CMS: list each field with its limit, and name the shortest and longest case. Keep the skill portable |
| `README.md`, `CHANGELOG.md` | Version, commands, installed versions, upgrade notes |

**Upgrade notes for v1.0.0 projects:** `launchedOn` is optional. A site that is already live sets it to its launch date before the first v1.1.0 build, or that build runs in `launch` mode. `/new-project profile` adds the profile and the evidence file.

## 4. Phases

| # | Phase | Commit |
|---|---|---|
| 1 | Baseline: `npm ci`, `verify`, `qa:smoke`, `qa:selftest` pass on v1.0.0. Then copy the files from A | `docs: rules, project profile and evidence` |
| 2 | B, with its `check-dist` part | `feat: hold back unconfirmed content` |
| 3 | C, with its `check-dist` part | `feat: keep old addresses working` |
| 4 | D | `feat: speed test on every page` |
| 5 | E | `feat: Studio starter with a content model check` |
| 6 | F | `test: demo site for editing rules` |
| 7 | §3, the version in `package.json` (`version` and `foundation.version`), and `CHANGELOG.md` | `docs: v1.1.0` |
| 8 | All of §5 in a fresh clone. Move the brief and the start page to `docs/history/v1.1/`, and delete the rest of `_handoff/` | `chore: release Astro Foundation v1.1.0` |

## 5. Acceptance criteria

Each one needs a command and its result in the report.

1. `npm run verify`, `qa:smoke` and `qa:selftest` pass, as they did on v1.0.0.
2. `npm run qa:demo` passes all ten cases.
3. Each case can fail. Break the mechanism behind cases 2, 4, 7 and 10 on purpose, show that the test catches it, then restore the code.
4. A v1.0.0 `src/site.config.ts` without `launchedOn` still builds and type-checks.
5. `npm run qa:speed` passes on the template with Playwright's Chromium and writes its report. With one floor set to 101 it fails and names the page.
6. In a scratch copy with the starter in `studio/`: `npm run verify` passes at the root, and in `studio/` the check, `sanity schema validate` and `sanity build` pass with a placeholder project id.
7. `npm run check:studio` exits 0 with a clear message when there is no `studio/`.
8. Local builds make no network requests, with `launchedOn` set.
9. `CLAUDE.md` has fewer than 150 lines. Both changed skills have valid frontmatter. `design-handoff` still has only `name` and `description`.
10. No client or project names from outside the framework appear in the repository. `git grep` for `TODO(` shows only the markers that the template is meant to have.
11. A walk through `/new-project` on paper, using an invented studio with one client editor and an old site, gives a complete Profile and ten rows in `EVIDENCE.md`. Don't commit it.

## 6. Build report

End with:

- a table of §5 with the command, the result and pass or fail;
- every deviation from this brief, with its reason;
- installed versions;
- what the user has to do: review, make the repository private if it should be, merge, tag `v1.1.0`;
- anything you noticed that belongs in v1.2, in at most five lines.
