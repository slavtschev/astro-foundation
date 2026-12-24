# Architecture — Astro Foundation

Status: v1.1, December 2026. Versions checked against the official docs on 24 Dec 2026: Astro 7.5, Vite 8, Playwright 1.66, Lighthouse 13.9, Sanity 7.1, Node.js 24 LTS, TypeScript 6.

## 1. Purpose

Astro Foundation is a reusable engineering base for websites that are designed in Claude and built by Claude Code. It standardises **how** an approved design is implemented, checked and deployed. It never decides **what** the design looks like.

| Standardised in every project | Free in every project |
|---|---|
| Folder structure, configs, npm scripts | Layout, composition, page structure |
| Token architecture: one file, a naming grammar, units, the fluid formula | Token values: colours, type, spacing, radii, motion |
| Base layout, SEO, image and font pipelines | Header, footer and navigation appearance |
| Functional helpers: disclosure toggles, form enhancement, active-link state | Every visual component |
| Handoff format, QA procedure, pre-deploy checks | Interactions and animation design |

Main problems it addresses, and how:

| Problem | Answer |
|---|---|
| Repetitive setup | GitHub template plus `/new-project` (identity, integrations, verification) |
| Inconsistent implementations | `CLAUDE.md` rules, the token contract, ownership boundaries, `npm run check` |
| Visual differences from the design | Measurable handoff, `data-section` contract, Playwright fidelity tests, a correction loop with numbers |

## 2. Workflow

```mermaid
flowchart LR
  A["Design in Claude"] -->|approved| B["/design-handoff"]
  B --> C["design/HANDOFF.md<br/>design/qa-targets.json<br/>design/reference/*.png"]
  C --> D["/build-page"]
  D --> E["/visual-qa"]
  E -->|discrepancies| D
  E -->|designer sign-off| F["/pre-deploy"]
  F --> G["PR → Netlify deploy preview → merge → production"]
```

Once per project: GitHub **Use this template** → clone → open Claude Code → `/new-project`.

`/design-handoff` can run in Claude chat, next to the design, or in Claude Code when the design export is inside the repo. The other skills run in Claude Code.

## 3. Repository structure

`[F]` = framework-owned: generic, updated from the template. `[P]` = project-owned: never overwritten by framework updates.

```
astro-foundation/
├── CLAUDE.md                    [F] permanent rules for Claude Code (imports PROJECT.md)
├── PROJECT.md                   [P] project facts, profile and approved deviations
├── EVIDENCE.md                  [P] the rules that apply to this project, and their proof
├── old-addresses.txt            [P] optional: addresses of the site this one replaces
├── README.md                    [P] project readme (starts as the framework readme)
├── CHANGELOG.md                 [F] framework versions
├── FRAMEWORK_FEEDBACK.md        [P] framework improvements found during the project
├── .claude/
│   ├── settings.json            [F] shared permissions
│   └── skills/                  [F] new-project, design-handoff, build-page, visual-qa, pre-deploy
├── design/                      [P] design inputs
│   ├── README.md                [F] folder conventions
│   ├── HANDOFF.md               [P] implementation spec (created by /design-handoff)
│   ├── qa-targets.json          [P] machine-readable QA targets (created by /design-handoff)
│   ├── source/                  [P] approved design export (HTML preferred)
│   ├── reference/               [P] approved reference screenshots
│   └── assets/                  [P] inbox for supplied assets (emptied by /build-page)
├── docs/                        [F] framework documentation; rules/ holds the rules
├── extras/sanity/               [F] opt-in Sanity module (copied into src/ when enabled) and Studio starter
├── studio/                      [P] optional: the Sanity Studio, copied from the starter
├── public/                      [P] files served as-is (favicons, OG images, _redirects)
├── qa/                          [F] Playwright QA system (baselines/ and QA_LOG.md are [P])
├── scripts/                     [F] fluid, lint-styles, check-dist, check-schema, addresses, redirects (.mjs)
├── src/
│   ├── site.config.ts           [P] site identity, SEO defaults, indexing switch
│   ├── fonts.config.ts          [P] font families for the Astro Fonts API
│   ├── assets/                  [P] images, fonts, icons processed by Astro
│   ├── components/core/         [F] SEO.astro (and Sanity components when enabled)
│   ├── components/sections/     [P] page sections
│   ├── components/ui/           [P] repeated UI components
│   ├── dev/                     [F] dev-only pages (tokens preview) and their integration
│   ├── layouts/BaseLayout.astro [F] document shell: head, SEO, fonts, skip link
│   ├── layouts/PageLayout.astro [P] project shell: header, main, footer
│   ├── lib/                     [F] seo, url, navigation, content helpers (sanity/ when enabled)
│   ├── pages/                   [P] routes (robots.txt.ts is [F])
│   ├── scripts/                 [F] disclosure.ts, form.ts (client-side enhancement)
│   └── styles/                  index, reset, base, utilities [F] · tokens, typography [P]
├── astro.config.ts              [F] framework config; projects add adapters or env fields
├── playwright.config.ts         [F]
├── netlify.toml                 [F] project redirects go in public/_redirects
├── package.json                 mixed: scripts [F], dependencies [P]
└── tsconfig.json, .nvmrc, .gitignore, .env.example, .prettierrc
```

The full file list with the purpose of each file is in the implementation handoff (`docs/history/implementation-handoff-v1.md` after the build).

## 4. Ownership model

The split between framework-owned and project-owned files does three jobs:

1. **Consistency.** Framework files stay generic, so every project behaves the same way.
2. **Safe updates.** Framework improvements can be pulled into an existing project by replacing framework-owned paths, with no risk to the design work (see `maintaining.md`).
3. **Continuous improvement.** When a project needs a framework change, Claude Code makes it generically and logs it in `FRAMEWORK_FEEDBACK.md`, so it can be ported back to the template.

Rules are framework-owned and generic (`docs/rules/`). Which of them apply, and the proof, is project-owned (`EVIDENCE.md`).

Rule: project-specific code never goes into framework-owned files. Extend instead: wrap a component, add a project component, or add a project token.

## 5. Contracts between the pieces

These are the agreements that let independent steps fit together.

| Contract | Defined in | Produced by | Used by |
|---|---|---|---|
| `design/HANDOFF.md`, sections §1–§12 | `.claude/skills/design-handoff/handoff-template.md` | `/design-handoff` | `/build-page`, `/visual-qa`, `/pre-deploy` |
| Page ids and section ids (kebab-case) | Handoff §2 and §5 | `/design-handoff` | `data-section` attributes, `qa-targets.json`, test titles, reference file names |
| `design/qa-targets.json` | `docs/visual-qa.md` | `/design-handoff`; `npm run qa:references` fills section boxes | QA setup, specs and reporter; `npm run fluid` reads design widths from it |
| `design/reference/{page}--{viewport}.png` | `design/README.md` | Designer export or `npm run qa:references` | QA setup (crops per section) |
| Token grammar and contract tokens | `docs/design-tokens.md` | `/build-page` (foundation step) | `base.css`, `utilities.css`, `lint-styles.mjs`, `/dev/tokens` |
| `qa/results/summary.md` | `docs/visual-qa.md` | QA reporter | `/visual-qa`, `/build-page`, `/pre-deploy` |
| `TODO(project)`, `TODO(spec)`, `TODO(content)` markers | `CLAUDE.md` | Template, `/build-page` | `/new-project`, `/pre-deploy`, `check-dist.mjs` |
| `PROJECT.md` | Template | `/new-project`, design decisions | Imported by `CLAUDE.md` into every session |
| Profile (eight answers in `PROJECT.md`) | `.claude/skills/new-project/SKILL.md` | `/new-project` | Decides which rules apply; `/pre-deploy launch` |
| `EVIDENCE.md`, one row per rule | `docs/rules/README.md` | `/new-project`; whoever proves a rule | `/pre-deploy` |
| `dist/addresses.json`: `{ version, current, gone }`, path → page id or null | `scripts/addresses.mjs` | Every indexable build | The next production build, which reads it from the live site |
| `site.launchedOn` with `site.indexable` | `src/lib/content.ts` | `/pre-deploy launch`, then a follow-up change | `publishable()`, `scripts/addresses.mjs` |

## 6. Technical decisions

| Area | Decision | Why | Rejected |
|---|---|---|---|
| Rendering | Static output. On-demand rendering only through the Netlify adapter when a feature needs it | Fastest, simplest, cheapest hosting | Server output by default |
| Language | TypeScript for site code. Plain ESM (`.mjs` with `// @ts-check`) for Node tooling | Tooling runs with no TS loader and no flags | ts-node or tsx dependency |
| Styling | Plain CSS, custom properties, cascade layers, scoped component styles | No design opinions, no build step, native features | Tailwind (ships a default design system and class drift), CSS-in-JS, Sass |
| Tokens | One `tokens.css`, a naming grammar, ten contract tokens | One place for raw values, easy to review against the handoff | JSON token pipelines such as Style Dictionary: an extra build for one platform |
| Fluid values | `clamp()` generated by `npm run fluid`, exact at both design widths | Matches both artboards exactly, interpolates in between | Hand-written clamps, which caused arithmetic drift |
| HTML whitespace | `compressHTML: true` | Astro 7's default `'jsx'` drops spaces between tags on separate lines. Markup ported from an HTML design would lose visible spaces | Astro default |
| CSS output | `vite.build.cssTarget` set to the supported browsers | Vite 8 minifies with Lightning CSS. Without a target, prefixes for older browsers may be stripped | Default `esnext` |
| Fonts | Astro Fonts API with local files in `src/assets/fonts` | Self-hosted (privacy, GDPR), preloads, optimised fallbacks | Font CDNs |
| Images | `astro:assets` with `image.layout: 'constrained'` by default | Automatic `srcset`/`sizes`, build-time optimisation | Manual `srcset`, image CDN on static builds |
| SEO | Own `SEO.astro` plus `@astrojs/sitemap` | Small, fully controlled, no extra dependency | SEO component packages |
| Indexing | `site.indexable` plus Netlify `CONTEXT` drive robots meta and `robots.txt` | Unfinished sites and deploy previews are never indexed by accident | Manual noindex per page |
| Client JS | No UI framework. Small progressive-enhancement modules | Most marketing sites need none. Fewer dependencies | React or Vue islands by default |
| Unconfirmed content | `publishable()` decides from `indexable` and `launchedOn`: shown and marked, build stops, or left out | One place, any content source. Only `confirmed: true` counts, so a forgotten field fails on launch day | A filter in each query, which is easy to forget |
| Old addresses | The live site publishes its address list, and the next build compares itself with it | No database, no account, no commit back to the repository | A list kept by hand, a redirects type in the CMS |
| Speed test | Lighthouse with Playwright's Chromium, one page at a time, on request | Same browser as the other QA. The scores depend on the machine, so it doesn't block deploys | Lighthouse CI (server or accounts), a Netlify plugin |
| Content model check | `check-schema.mjs` runs the schema files and records the validation rules they call | Works on the real schema without a Sanity login | Reading the source text, a lint plugin |
| Forms | Netlify Forms plus native constraint validation, enhanced by `form.ts` | No backend, works without JS | Third-party form services |
| CMS | Optional Sanity through `@sanity/client`, `@sanity/image-url`, `astro-portabletext` | `@sanity/astro` declares React, Sanity Studio and styled-components as required peers, which npm installs. Switch to it only for an embedded Studio or Visual Editing | Sanity on by default |
| Hosting | Netlify Git integration. Deploy previews per PR | No CLI deploys, no credentials in the repo | Manual deploys |
| Visual QA | Playwright `toHaveScreenshot`, clipped to the reference size, against the production build served by `qa/serve.mjs`. Chromium only | Standard tool Claude Code knows well, an HTML report with a diff slider at no extra cost, deterministic output | SaaS visual testing (accounts, cost), a custom pixel pipeline (more code, no report UI), the dev server (Astro 7 backgrounds it for agents, and dev CSS differs from production) |
| Accessibility checks | `@axe-core/playwright` in the smoke tests | Automated WCAG checks on every route | Manual-only checks |
| Formatting | Prettier with `prettier-plugin-astro`. No ESLint | Stable diffs between Claude sessions. `astro check` and `lint-styles` cover the real risks | Full lint stack |
| Node.js | 24 LTS through `.nvmrc` | Astro 7.5 requires 22.23.4 or later. Node 24 is LTS until April 2028 | Node 26, newer but less proven on build images |
| TypeScript | 6.x | `@astrojs/check` 0.9 accepts TypeScript `^5 \|\| ^6`, not 7 | TypeScript 7 |

## 7. CSS architecture

```
src/styles/index.css   declares the layer order, then imports:
  @layer reset         reset.css       [F] neutral reset, reduced-motion safety net
  @layer tokens        tokens.css      [P] all raw design values
  @layer base          base.css        [F] element defaults from contract tokens only
  @layer typography    typography.css  [P] .text-{style} classes from tokens
  @layer layout        (reserved)
  @layer utilities     utilities.css   [F] .container .grid .flow .cq .visually-hidden
component <style>      scoped and unlayered: wins over all global layers
```

Unstyled elements inherit the body text style. Headings have no default size or margin. All appearance is explicit, so nothing from browser defaults leaks into the result.

## 8. Design tokens

Summary only. Details are in `design-tokens.md`.

- `src/styles/tokens.css` is the only place for raw design values. `npm run check` enforces this for colours, font families, font sizes and media query widths.
- Names follow `--{category}-{name}`, for example `--color-text`, `--text-h1-size`, `--space-section`, `--bp-lg`.
- Ten contract tokens must exist because `base.css` and `utilities.css` use them.
- A value that differs between design viewports is fluid. Layout changes happen at breakpoints taken from the `--bp-*` tokens.

## 9. Content, rendering and deployment

- **Static content** lives in pages and components. Local collections (Markdown, JSON) use Astro content collections when a project needs them.
- **Sanity**, when enabled, is fetched at build time with GROQ. Publishing in Sanity triggers a Netlify build hook. Studio runs as a separate app.
- **Netlify** builds `npm run build` (type check plus build) and publishes `dist/`. Deploy previews carry Netlify's `X-Robots-Tag: noindex`. The framework also emits `noindex` for any non-production context.
- **On-demand rendering**: add `@astrojs/netlify` and opt routes out of prerendering. The changes are listed in `netlify.md`.

## 10. Visual QA architecture

```
design/reference/*.png ─┐
design/qa-targets.json ─┼─ qa/setup.ts ─► qa/.cache/reference/{page}--{section}--{viewport}.png
                        │                 (normalised to 1x, cropped per section)
astro build ─► dist/ ─► qa/serve.mjs ─► Playwright (Chromium, design viewports, reduced motion)
                                           ├─ fidelity.spec.ts   design vs build, per section and page
                                           ├─ smoke.spec.ts      console, overflow sweep, axe, images
                                           └─ regression.spec.ts build vs approved baselines
                                        ─► qa/reporter.ts ─► qa/results/summary.md (+ HTML report)
```

The QA system reports numbers: the ratio of differing pixels, section height differences and computed-style checks. It never claims pixel-perfect accuracy. Tolerances are calibrated per project, because image exports from other tools and font rendering differences across operating systems create a noise floor. See `visual-qa.md`.

## 11. Claude Code layer

| Piece | Role |
|---|---|
| `CLAUDE.md` | Permanent rules, under 150 lines (the official guidance is under 200). Imports `PROJECT.md` |
| `PROJECT.md` | Short project facts and decisions, loaded in every session |
| `.claude/skills/` | Multi-step procedures, loaded only when used |
| `.claude/settings.json` | Allows routine npm scripts without prompts. Blocks reading `.env` files. Asks before approving baselines |

### Skill evaluation

| Skill | Verdict | Adjustment |
|---|---|---|
| `/new-project` | Keep | User-invoked only (`disable-model-invocation: true`). Re-runnable with `add sanity\|forms\|ssr`. Does not create the GitHub repo or connect Netlify; it lists those manual steps |
| `/design-handoff` | Keep, made portable | Uses only standard frontmatter, so the same skill works in Claude chat (where designs are made) and in Claude Code. Writes `qa-targets.json` next to `HANDOFF.md` |
| `/build-page` | Keep, absorbs "foundation" | The first run implements tokens, fonts and global elements. Each run ends with one scoped QA pass |
| `/visual-qa` | Keep | Includes the responsive sweep and designer approval of regression baselines. Uses repo scripts, not ad-hoc code |
| `/pre-deploy` | Keep | Read-only. Never deploys. Has a `launch` mode for the indexing switch and domain checks |

Not added, because Claude Code or the platform already covers them: deploying (Netlify Git integration), commits and PRs (built-in git and `gh`), generic verification (built-in `/verify`, `/run`), code review (`/code-review`), debugging (`/debug`), instruction hygiene (`/doctor prompt-audit`). A framework-upgrade skill can come later if upgrades become frequent; until then `maintaining.md` documents the procedure.

## 12. Deliberately not included

| Not included | Add when |
|---|---|
| Visual component library (buttons, cards, heroes) | Never in the framework. Projects design their own |
| CSS framework or utility classes beyond five layout helpers | Never |
| React, Vue or Svelte | A project needs a complex interactive widget. Record why in `PROJECT.md` |
| Preview of unpublished drafts (EDIT-5) | Planned as a step of its own. It needs pages rendered on request |
| View transitions | A design specifies page transitions |
| i18n routing | A project needs several languages |
| CI workflows (GitHub Actions) | Several people contribute. Netlify deploy previews already build every PR |
| Unit test framework | The framework gains logic that is complex enough to need it |
| Analytics or consent tooling | A client asks for it. EU consent rules apply |

## 13. Versions and upgrades

Exact versions are chosen at build time and recorded in `CHANGELOG.md`. Upgrade paths (`npx @astrojs/upgrade`, Playwright browsers, framework updates in existing projects) are in `maintaining.md`.

## 14. Implementation notes (v1.0.0)

Deviations from the implementation handoff and corrections to provided files, each with its reason.

### Build and configuration

| Change | Reason |
|---|---|
| `build.inlineStylesheets: 'never'` in `astro.config.ts` | Astro inlines small stylesheets by default, so the placeholder page shipped no CSS file. AC-2 requires exactly one CSS file |
| `fonts.config.ts` is typed `NonNullable<AstroUserConfig<never, never, LocalProvider[]>['fonts']>` | The plain `AstroUserConfig['fonts']` resolves `options` to `undefined`, so a local family with `options.variants` failed `astro check`. The provider-aware type accepts valid variants and still rejects unknown options |
| The skip link uses the `.visually-hidden` utility, with `z-index: var(--z-skip-link, 1000)` when focused | Reuses the one hiding pattern instead of a second copy in the scoped style; the token is optional |
| `disclosure.ts` with `data-close-at` closes again when the query stops matching | Without it, a panel opened above the breakpoint stays open and unreachable after resizing down |

### Tooling

| Change | Reason |
|---|---|
| `check-dist`: the description length warning is skipped when the description contains `TODO(` | The marker is already reported. AC-1 requires that `verify` shows only marker warnings on the template |
| `check-dist`: a missing `og:image` is a warning in indexable mode and info otherwise | Share previews matter only once the site is public; the template has no image |
| `check-dist`: indexable mode accepts `noindex` on pages that are not in the sitemap | A `.mjs` script cannot import `site.config.ts`. The sitemap integration already applies `sitemapExclude`, so sitemap membership is the same list |
| `check-dist`: a `dist/` file copied unchanged from `public/` is reported once, as the `public/` file | Found in the dry run: the placeholder favicon was reported twice |
| `.prettierignore` also lists `qa/fixtures` and `.claude` | The self-test build fixture must stay byte-identical to the design fixture, and provided files are not reformatted |

### QA system

| Change | Reason |
|---|---|
| `qa/serve.mjs` accepts port `0` (a free port) and reports the port it bound | `references` and `inspect` start their own servers next to a running QA server |
| `qa/setup.ts` does nothing when `QA_MODE` is smoke, regression or approve | Those modes don't use references, and a stale `qa-targets.json` must not break them |
| Smoke counts HTTP responses ≥ 400 as failed requests | Playwright's `requestfailed` fires only for network errors, not for a 404 |
| Reporter: "Expected an image W by H" maps to DIFF, noted "height differs as well" when the height check also failed | Playwright rejects images of different sizes without a pixel count, so the message has no ratio. It is still a visual difference. SIZE remains for a height-check failure whose pixels pass |
| Reporter: local time in titles, totals listed PASS first, duplicate runtime annotations removed | Matches the `docs/visual-qa.md` §6 example; Playwright reports runtime annotations on both the test and the result |
| `inspect`: the inventory scans `body` too, lists `header`/`footer` outside `main` as sections, and hides the Astro dev toolbar in screenshots | Found in V12: the page background and the footer were missing from the inventory |
| Self-test: `QA_CACHE=qa/.cache/selftest/cache`, references in `qa/.cache/selftest/reference` | With `QA_CACHE=qa/.cache/selftest` (§8), `<cache>/reference` is both the reference folder and the normalised folder that `setup.ts` recreates, so the references were deleted |
| Self-test fixture: stronger colour changes in the variant (card and footer colours, card gap) | With `pixelThreshold 0.2` (YIQ), the original subtle colour changes were below the per-pixel threshold and passed. The self-test must prove that real differences are caught |
| Self-test: the hero expectation applies at desktop only | The variant changes the h1 only from 1024px; the mobile hero is identical by design |

### Corrections to provided files

| File | Correction |
|---|---|
| `.claude/skills/build-page/SKILL.md` | Foundation step 1 now covers designs that use only system fonts (no files, no Fonts API) |
| `.claude/skills/visual-qa/SKILL.md` | The correction loop explains that PASS rows carry no ratio and that calibration mode gives exact numbers |

### Environment

- Astro 7.5.1 needs Node ≥ 22.23.4. The build machine's default Node was 22.17, so Node 24.24.0 was installed per user in `~/.local/node-24`.
- Astro 7 also moves `astro preview` into the background when an agent runs it, not only `astro dev`. QA is unaffected because it serves `dist/` with `qa/serve.mjs`.
- `npm audit`: 4 moderate findings in `css-what` through `svgo` through `astro` (upstream, build time only).
- npm 11 install-script gating: the optional `fsevents` script is not approved; nothing depends on it.

## 15. Implementation notes (v1.1.0)

Deviations from the implementation brief (`docs/history/v1.1/`), each with its reason.

| Change | Reason |
|---|---|
| `addresses.mjs` reads the live list in every indexable production build, not only once `launchedOn` is set | A page renamed between launch day and the `launchedOn` change would lose its old address |
| Until `launchedOn` is set, a list that can't be read is a warning. Afterwards it stops the build | On launch day the domain may still show the old site, or nothing |
| `addresses.mjs` writes nothing in deploy previews and branch deploys | Every page is `noindex` there, so the list would be empty |
| A list with an unexpected format stops the build, and reading it times out after 20 seconds | A host that answers every address with a page would otherwise fail with an unreadable JSON error |
| `scripts/redirects.mjs` is a file of its own. It also follows placeholders, query rules and forced rules, and leaves out rules with a country, language or role | `check-dist` should judge an address the way Netlify does |
| `check-schema` asks for a help text on fields that are only sometimes hidden | Editors do see them |
| A floor in `speed` may be above 100 | The brief tests the failure with a floor of 101 |
| The demo site has its own small `astro.config.ts`, and `qa:demo` checks separately that the real one uses `addresses(site)` | A project that adds an adapter or required variables would break the demo |
| `qa:demo` keeps the Studio packages in `qa/.cache/demo/studio/` until the lockfile changes | About a minute less on each run |

`npm audit` in the Studio starter reports findings in packages that `sanity` installs. They are upstream and never reach the website.
