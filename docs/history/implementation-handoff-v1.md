# Implementation handoff — Astro Foundation v1.0.0

For Claude Code. Written 13 Dec 2026 against Astro 7.5.1, Vite 8, Playwright 1.66.0, Node.js 24 LTS, TypeScript 6.0.

You are building the **master repository** of Astro Foundation in this folder. It will become a GitHub template for every future website. Read this whole document, `docs/architecture.md` and `CLAUDE.md` before changing anything.

## 0. Rules for this build

1. **Provided files stay as they are** (§2). They are the specification. If building shows that a provided file contains a factual error (a command, path or API that cannot work), fix only that part and list the fix in the build report (§9).
2. **Verify APIs against current official docs** before using them: Astro, Playwright, Netlify, Sanity. If an API in this document has changed, use the current equivalent, keep the behaviour described here, and record the deviation.
3. **No external accounts, deploys or credentials.** No `netlify`, `sanity` or `gh` logins, no deploys, no pushes. Installing npm packages and Playwright's Chromium is allowed.
4. **Don't run the project skills** (`/new-project`, `/design-handoff`, `/build-page`, `/visual-qa`, `/pre-deploy`) except in the dry run (§8, V12).
5. `CLAUDE.md` describes projects built from this template. Its code rules (tokens, accessibility, no extra dependencies, no secrets) apply to this build. Its design rules apply only to the dry run.
6. **Keep it small.** Each file does one job. Comments explain why, not what. Target sizes are guidance, not limits.
7. **Work on a branch** `build/v1`. Commit at the end of each phase with the message given in §6. Don't push.
8. **Ask the user only** when blocked by a decision this document doesn't cover. Otherwise choose the simplest option consistent with the docs and record it in the build report.

## 1. Outcome

A repository that:

- builds a static Astro 7 site with an empty, neutral starting point (no visual design);
- contains the token infrastructure, base layout, SEO, image and font pipelines, and the functional helpers;
- contains the Playwright QA system: fidelity, smoke and regression tests, a reporter, inspect, references, calibration and a self-test;
- contains the Claude Code layer (provided) and the opt-in Sanity module;
- passes every acceptance criterion in §7, proven by the procedures in §8.

## 2. Provided files (do not rewrite)

| Path | Content |
|---|---|
| `CLAUDE.md`, `PROJECT.md` | Claude Code rules and the project facts template |
| `README.md`, `CHANGELOG.md`, `FRAMEWORK_FEEDBACK.md` | Readme, changelog (you fill in v1.0.0), feedback log |
| `.claude/settings.json` | Shared permissions |
| `.claude/skills/{new-project,design-handoff,build-page,visual-qa,pre-deploy}/` | The five skills. `design-handoff/` also contains `handoff-template.md` and `qa-targets.example.json` |
| `design/README.md` | Design folder conventions |
| `docs/*.md` | architecture, design-handoff, visual-qa, design-tokens, responsive, components-and-patterns, netlify, sanity, maintaining, project-checklist |
| `_handoff/START-HERE.md`, `_handoff/IMPLEMENTATION-HANDOFF.md` | This package. Moved to `docs/history/` in phase 9 |

Everything else in §4 is yours to create.

## 3. Runtime, versions and dependencies

- Node.js **24 LTS**: `.nvmrc` contains `24`. `package.json` → `engines.node: ">=22.23.4"`, the minimum declared by `astro@7.5.1`.
- Package manager: npm. Commit `package-lock.json`.
- Install the latest version within the major listed below. Record the exact installed versions in `CHANGELOG.md`.

| Package | Major (13 Dec 2026) | Type | Purpose |
|---|---|---|---|
| `astro` | 7.x (7.5.1) | dependency | Framework |
| `@astrojs/sitemap` | 3.x (3.7.8) | dependency | `sitemap-index.xml` |
| `@astrojs/check` | 0.9.x (0.9.12) | dev | `astro check` |
| `typescript` | **6.x** (6.0.3) | dev | The `@astrojs/check` peer range is `^5 \|\| ^6`. Do not install TypeScript 7 |
| `@playwright/test` | 1.x (1.66.0) | dev | QA runner |
| `@axe-core/playwright` | 4.x (4.14.1) | dev | Accessibility checks in smoke tests |
| `sharp` | 0.35.x | dev | Reference normalisation and cropping in `qa/setup.ts`. Astro lists it only as an optional dependency, so declare it explicitly |
| `prettier`, `prettier-plugin-astro` | 3.x, 1.x | dev | Formatting |

Installed only when enabled (`extras/sanity`, see `docs/sanity.md`): `@sanity/client` 8.x, `@sanity/image-url` 2.x (named export `createImageUrlBuilder`; the default export is deprecated), `astro-portabletext` 1.x, `groq` 7.x (`defineQuery`).

Installed only for on-demand rendering: `@astrojs/netlify` 8.x through `npx astro add netlify`.

No other dependencies. Specifically: no CSS framework, no UI framework, no `tsx` or `ts-node`, no `cross-env`, no `pixelmatch` (Playwright compares the images).

## 4. Folder structure

`[P]` = provided. `[F]` = framework-owned, `[J]` = project-owned (the ownership model is in `docs/architecture.md` §4). Create every file not marked `[P]`.

```
.
├── .claude/                         [P]
├── _handoff/                        [P] moved to docs/history/ in phase 9
├── design/
│   ├── README.md                    [P]
│   ├── assets/.gitkeep              [J]
│   ├── reference/.gitkeep           [J]
│   └── source/.gitkeep              [J]
├── docs/                            [P]
├── extras/sanity/
│   ├── README.md                    [F] what the module is, pointer to docs/sanity.md
│   └── src/
│       ├── lib/sanity/client.ts     [F]
│       ├── lib/sanity/image.ts      [F]
│       ├── lib/sanity/queries.ts    [F] example queries only
│       ├── components/core/SanityImage.astro  [F]
│       └── components/core/PortableText.astro [F]
├── public/
│   └── favicon.svg                  [J] neutral placeholder containing the text TODO(project) in a comment
├── qa/
│   ├── QA_LOG.md                    [J] header and the template from docs/visual-qa.md §13
│   ├── baselines/.gitkeep           [J]
│   ├── config.mjs                   [F] shared paths, targets loading, validation
│   ├── serve.mjs                    [F] static server for dist/ and design sources
│   ├── stabilize.mjs                [F] shared page stabilisation
│   ├── run.mjs                      [F] runs build + Playwright per mode
│   ├── setup.ts                     [F] Playwright global setup (references)
│   ├── fidelity.spec.ts             [F]
│   ├── smoke.spec.ts                [F]
│   ├── regression.spec.ts           [F]
│   ├── reporter.ts                  [F]
│   ├── screenshot.css               [F]
│   ├── inspect.mjs                  [F]
│   ├── references.mjs               [F]
│   ├── selftest.mjs                 [F]
│   └── fixtures/selftest/
│       ├── qa-targets.json          [F]
│       ├── design/home.html         [F]
│       ├── build/index.html         [F]
│       └── build-variant/index.html [F]
├── scripts/
│   ├── fluid.mjs                    [F]
│   ├── lint-styles.mjs              [F]
│   └── check-dist.mjs               [F]
├── src/
│   ├── site.config.ts               [J]
│   ├── fonts.config.ts              [J]
│   ├── assets/{images,fonts,icons}/.gitkeep [J]
│   ├── components/core/SEO.astro    [F]
│   ├── components/sections/.gitkeep [J]
│   ├── components/ui/.gitkeep       [J]
│   ├── dev/integration.ts           [F]
│   ├── dev/tokens.astro             [F]
│   ├── layouts/BaseLayout.astro     [F]
│   ├── layouts/PageLayout.astro     [J]
│   ├── lib/types.ts                 [F]
│   ├── lib/url.ts                   [F]
│   ├── lib/seo.ts                   [F]
│   ├── lib/navigation.ts            [F]
│   ├── pages/index.astro            [J]
│   ├── pages/404.astro              [J]
│   ├── pages/robots.txt.ts          [F]
│   ├── scripts/disclosure.ts        [F]
│   ├── scripts/form.ts              [F]
│   └── styles/
│       ├── index.css                [F]
│       ├── reset.css                [F]
│       ├── tokens.css               [J] structure [F], values [J]
│       ├── base.css                 [F]
│       ├── typography.css           [J]
│       └── utilities.css            [F]
├── .env.example                     [F]
├── .gitignore                       [F]
├── .nvmrc                           [F]
├── .prettierrc, .prettierignore     [F]
├── astro.config.ts                  [F]
├── netlify.toml                     [F]
├── package.json                     mixed
├── playwright.config.ts             [F]
└── tsconfig.json                    [F]
```

## 5. File specifications

### 5.1 `package.json`

```json
{
  "name": "astro-foundation",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "foundation": { "version": "1.0.0" },
  "engines": { "node": ">=22.23.4" },
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "check": "astro check && node scripts/lint-styles.mjs",
    "format": "prettier --write .",
    "fluid": "node scripts/fluid.mjs",
    "verify": "npm run check && astro build && node scripts/check-dist.mjs",
    "verify:release": "npm run check && astro build && node scripts/check-dist.mjs --strict",
    "qa": "node qa/run.mjs fidelity",
    "qa:calibrate": "node qa/run.mjs calibrate",
    "qa:smoke": "node qa/run.mjs smoke",
    "qa:regression": "node qa/run.mjs regression",
    "qa:approve": "node qa/run.mjs approve",
    "qa:references": "node qa/references.mjs",
    "qa:inspect": "node qa/inspect.mjs",
    "qa:report": "playwright show-report qa/results/html",
    "qa:selftest": "node qa/selftest.mjs",
    "qa:install": "playwright install chromium"
  }
}
```

Dependencies as in §3.

### 5.2 `tsconfig.json`

Extend `astro/tsconfigs/strict`. Include `.astro/types.d.ts` and `**/*`. Exclude `dist`, `extras`, `qa`, `scripts`, `playwright.config.ts`. Tooling is excluded because Playwright compiles its own TypeScript and the `.mjs` scripts run as they are. `astro check` covers the site code.

### 5.3 `astro.config.ts`

```ts
import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/site.config';
import { fonts } from './src/fonts.config';
import { devPages } from './src/dev/integration';

export default defineConfig({
  site: site.url,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  // Normal HTML whitespace. Astro 7's default 'jsx' drops spaces between tags on separate lines.
  compressHTML: true,
  image: { layout: 'constrained' },
  fonts, // omit the key if Astro rejects an empty array
  env: {
    schema: {
      // Set by Netlify at build time: production | deploy-preview | branch-deploy | …
      CONTEXT: envField.string({ context: 'server', access: 'public', optional: true }),
    },
  },
  integrations: [
    sitemap({ filter: (page) => !isExcluded(page) }), // compare normalised pathnames with site.sitemapExclude
    devPages(),
  ],
  vite: {
    // Vite 8 minifies CSS with Lightning CSS. Keep prefixes for the supported browsers.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
  },
});
```

`isExcluded(page)` normalises both sides with `normalizePath` from `src/lib/url.ts`. `/404/` and `/404.html` are always excluded.

### 5.4 `netlify.toml`

```toml
# Astro Foundation — Netlify configuration (framework-owned).
# Static build. The Node.js version comes from .nvmrc. Project redirects go in public/_redirects.

[build]
  command = "npm run build"
  publish = "dist"

# Hashed assets (CSS, JS, fonts, processed images) never change.
[[headers]]
  for = "/_astro/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    X-Frame-Options = "SAMEORIGIN"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"
```

### 5.5 Dotfiles

- `.nvmrc`: `24`
- `.gitignore`: `node_modules/`, `dist/`, `.astro/`, `.netlify/`, `.env`, `.env.*`, `!.env.example`, `qa/results/`, `qa/.cache/`, `test-results/`, `playwright-report/`, `.DS_Store`
- `.env.example`:
  ```
  # Copy to .env for local development. Never commit .env.
  # Set the same variables in the Netlify project's environment variables.
  # Netlify sets CONTEXT itself (production, deploy-preview, branch-deploy). Don't set it.

  # Sanity (only when enabled, see docs/sanity.md)
  # SANITY_PROJECT_ID=
  # SANITY_DATASET=production
  # SANITY_API_READ_TOKEN=   # only for private datasets or drafts; server-side only
  ```
- `.prettierrc`: plugin `prettier-plugin-astro`, `singleQuote: true`, `printWidth: 100`, the `astro` parser for `*.astro`.
- `.prettierignore`: `dist`, `.astro`, `qa/results`, `qa/.cache`, `qa/baselines`, `design`, `package-lock.json`, `*.md`. Provided Markdown is never reformatted.

### 5.6 Site configuration and types

**`src/lib/types.ts`**: `SiteConfig`:

```ts
export interface SiteConfig {
  name: string;
  url: string;                  // production origin, no trailing slash
  lang: string;                 // <html lang>
  locale: string;               // og:locale, e.g. en_US
  defaultTitle: string;         // home page title, no template
  titleTemplate: string;        // e.g. '%s · Studio Name'
  description: string;
  indexable: boolean;           // false until launch (/pre-deploy launch)
  ogImage?: string;             // public/ path, 1200×630
  ogImageAlt?: string;
  twitterSite?: string;
  themeColor?: string;
  icons: { svg?: string; ico?: string; appleTouch?: string };
  fonts: { cssVariable: string; preload?: boolean }[]; // Fonts API variables used on every page
  labels: { skipLink: string }; // UI strings the framework renders
  sitemapExclude: string[];
}
```

Type `fonts[].cssVariable` so that `<Font cssVariable={…} />` passes `astro check`, for example by deriving it from the `Font` component's props.

**`src/site.config.ts`**: `export const site = { … } satisfies SiteConfig` with:
- `name`, `defaultTitle`: `'TODO(project)'`;
- `url`: `'https://example.com'`;
- `lang`: `'en'`, `locale`: `'en_US'`;
- `titleTemplate`: `'%s · TODO(project)'`;
- `description`: `'TODO(content)'`;
- `indexable`: `false`;
- `icons`: `{ svg: '/favicon.svg' }`;
- `fonts`: `[]`;
- `labels`: `{ skipLink: 'Skip to content' }`;
- `sitemapExclude`: `['/404/']`.

**`src/fonts.config.ts`**: `export const fonts = []`, typed as Astro's `fonts` config type. Include a commented example of a local family, written against the current Fonts API docs. Fonts API variables use the `--ff-{family-slug}` prefix; the roles in `tokens.css` map onto them:

```ts
// {
//   provider: fontProviders.local(),
//   name: 'Brand Sans',
//   cssVariable: '--ff-brand-sans',
//   fallbacks: ['sans-serif'],
//   options: { variants: [
//     { weight: 400, style: 'normal', src: ['./src/assets/fonts/BrandSans-Regular.woff2'] },
//     { weight: 600, style: 'normal', src: ['./src/assets/fonts/BrandSans-SemiBold.woff2'] },
//   ] },
// },
```

### 5.7 Styles

Every layered file wraps all its rules in its own `@layer <name> { … }` block. `index.css` declares the order first, then plain `@import`s. Don't rely on `@import … layer()`.

**`index.css`**: `@layer reset, tokens, base, typography, layout, utilities;`, then imports `reset.css`, `tokens.css`, `base.css`, `typography.css`, `utilities.css`. `BaseLayout` imports it.

**`reset.css`** (`@layer reset`), neutral and opinion-free:
- `box-sizing: border-box` on everything; `text-size-adjust: 100%` (and the `-webkit-` form) on `html`;
- `margin: 0` on `body, h1–h6, p, figure, blockquote, dl, dd, ul, ol`;
- headings: `font-size: inherit; font-weight: inherit`;
- `ul[role='list'], ol[role='list']`: no padding, no list style;
- `img, picture, video, canvas, svg`: `display: block; max-width: 100%`; `img, video`: `height: auto`;
- `input, button, textarea, select`: `font: inherit; color: inherit; letter-spacing: inherit`; `button`: `cursor: pointer`;
- `a`: `color: inherit` (keep the default underline); `table`: `border-collapse: collapse`;
- the reduced-motion safety net: under `prefers-reduced-motion: reduce`, all animations and transitions take 0.01ms and run once, and `scroll-behavior` is `auto`, all `!important`. Comment that it makes QA deterministic, and that a project with designed reduced-motion alternatives may remove it (recorded in `PROJECT.md`).

**`tokens.css`** (`@layer tokens`, on `:root`):
- a header comment: the only place for raw values; the source is HANDOFF §3–§4; the grammar is in `docs/design-tokens.md`; the `npm run fluid` usage; the `--ff-*` note;
- the ten **contract tokens** with neutral defaults, each marked `/* TODO(project) */`:
  `--color-bg: #ffffff`, `--color-text: #111111`, `--color-focus: #1a56db`, `--font-body: system-ui, sans-serif`, `--text-body-size: 1rem`, `--text-body-leading: 1.5`, `--container-max: 75rem`, `--page-margin: 1.25rem`, `--grid-columns: 12`, `--grid-gutter: 1.5rem`;
- empty, commented groups in this order: colour roles and palette, font roles, text styles, spacing, layout, breakpoints (`--bp-*`; queries must use these exact values), shape and effects, motion, layers.

**`base.css`** (`@layer base`). Only contract tokens, plus optional tokens with fallbacks:
- `body`: background `--color-bg`, colour `--color-text`, `font-family: var(--font-body)`, `font-size: var(--text-body-size)`, `line-height: var(--text-body-leading)`;
- `:focus-visible`: `outline: var(--focus-ring-width, 2px) solid var(--color-focus); outline-offset: var(--focus-ring-offset, 2px)`;
- `[id]`: `scroll-margin-top: var(--scroll-offset, 0px)`.

**`typography.css`** (`@layer typography`). Empty, apart from a commented example class:

```css
/* .text-h1 {
  font-family: var(--text-h1-family, var(--font-display));
  font-size: var(--text-h1-size);
  line-height: var(--text-h1-leading);
  letter-spacing: var(--text-h1-tracking, normal);
  font-weight: var(--text-h1-weight, 400);
  text-transform: var(--text-h1-transform, none);
} TODO(project): one class per HANDOFF §3.3 style */
```

**`utilities.css`** (`@layer utilities`). Exactly five helpers, all breakpoint-agnostic:
- `.container`: `width: 100%; max-width: calc(var(--container-max) + 2 * var(--page-margin)); margin-inline: auto; padding-inline: var(--page-margin)`. `--container-max` is the content width, without margins;
- `.grid`: `display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr)); column-gap: var(--grid-gutter)`;
- `.flow > * + *`: `margin-block-start: var(--flow-space, 1em)`;
- `.cq`: `container-type: inline-size`;
- `.visually-hidden`: the standard clip-path pattern, visible again on focus.

### 5.8 Layouts

**`BaseLayout.astro`** [F], about 60 lines.
- Props: everything `SEO.astro` accepts, plus `lang?` (default `site.lang`).
- Head: `charset`; viewport `width=device-width, initial-scale=1`; `<SEO … />`; one `<Font cssVariable preload />` per `site.fonts` entry; icon links only for configured icons; `theme-color` if configured; `<link rel="sitemap" href="/sitemap-index.xml">`; `<slot name="head" />`.
- Body: a skip link to `#main` with the text `site.labels.skipLink`, then `<slot />`.
- The skip link's scoped style: visually hidden until focused, then shown at the top left using `--color-bg` and `--color-text`. No other visual styling.
- Imports `../styles/index.css`.

**`PageLayout.astro`** [J]. Wraps `BaseLayout`, forwards props and the `head` slot, and renders `<main id="main" tabindex="-1"><slot /></main>`. Leave `TODO(project)` comments where the header and footer components go.

### 5.9 URL, SEO and the SEO component

**`src/lib/url.ts`**:
- `normalizePath(p)`: leading slash; trailing slash unless the last segment has a file extension; collapse duplicate slashes;
- `absoluteUrl(input, base)`: return http(s) URLs unchanged, otherwise resolve against `base`.

**`src/lib/seo.ts`**:
- `isIndexable()`: `site.indexable && import.meta.env.PROD && (CONTEXT === undefined || CONTEXT === 'production')`, with `CONTEXT` from `astro:env/server`. So local production builds behave like production (check-dist validates them), and Netlify previews and branch deploys never index.
- `resolveSeo(props, { url, site })`, async:
  - title: `titleTemplate` with `%s` replaced, or `defaultTitle` when no title is passed;
  - description: the prop, otherwise `site.description`;
  - canonical: `absoluteUrl(props.canonical ?? normalizePath(url.pathname), site.url)`;
  - robots: `'noindex, nofollow'` when not indexable; otherwise built from `noindex`/`nofollow`, or `null`;
  - image: `ImageMetadata` goes through `getImage()` at 1200×630, `fit: 'cover'`, `format: 'jpg'`, and becomes absolute with width and height; a string becomes absolute; otherwise `site.ogImage`, otherwise none;
  - OG fields: type, title, description, url, site_name, locale, image (+ width, height, alt), and the article times;
  - Twitter: `summary_large_image` with an image, otherwise `summary`; `twitter:site` if configured;
  - JSON-LD: `JSON.stringify(...)` with every `<` replaced by `<`.

**`SEO.astro`** [F]:
- Props: `title?`, `description?`, `canonical?`, `image?` (`ImageMetadata | string`), `imageAlt?`, `type?` (`'website' | 'article'`, default `website`), `noindex?`, `nofollow?`, `publishedTime?`, `modifiedTime?`, `jsonLd?` (object or array).
- Renders `<title>`, the description, the canonical link, robots (only when not null), the OG and Twitter tags, and the JSON-LD script with `set:html`.
- No visual output.

### 5.10 Pages

- **`index.astro`** [J]: `PageLayout` with no title (so the default title is used) and one placeholder section, `data-section="placeholder"` with `.container`, an `h1` reading `TODO(project)` and one paragraph.
- **`404.astro`** [J]: `PageLayout` with `title="Page not found"` and `noindex`. A placeholder, plus a `TODO(project)` comment: "design the 404 page".
- **`robots.txt.ts`** [F]: `GET` returns `text/plain`. Always `User-agent: *` and `Allow: /`, because crawlers must be able to read the noindex tags. When `isIndexable()` is true, add `Sitemap: <site>/sitemap-index.xml`.

### 5.11 Client modules

Both modules initialise themselves when imported, do nothing when their markup is absent, and add no styles. Components include them with `<script>import '../../scripts/disclosure';</script>`; Astro bundles and deduplicates.

**`src/scripts/disclosure.ts`** [F], about 70 lines.
- Markup: `<button type="button" data-disclosure aria-controls="id" aria-expanded="false">` and a panel `id="id"`. The server renders the panel **without** `hidden`, so it is visible without JS. On init the script closes the panel (`hidden`) unless the button is not displayed (desktop case).
- Toggle on click: `aria-expanded`, the panel's `hidden`, and `data-state="open|closed"` on both elements, as styling hooks.
- Escape closes the panel and returns focus to the button. Clicking a link inside the panel closes it. Optional attributes on the button:
  - `data-close-outside`: close on a click outside the panel;
  - `data-lock-scroll`: set `data-scroll-locked` on `<html>` while open; projects style it;
  - `data-close-at="(width >= 1024px)"`: close and clean up when the media query starts matching.
- No focus trap. Menus are disclosures, not modals; `<dialog>` is the pattern for modals.

**`src/scripts/form.ts`** [F], about 120 lines. Enhances `form[data-enhance]`.
- Sets `novalidate` (JS is present) and keeps the native constraint attributes as the rules.
- Validates a field on blur after its first interaction, and every field on submit.
- Messages come from `data-msg-{validity}` attributes on the field (`data-msg-required`, `data-msg-type`, `data-msg-pattern`, `data-msg-too-short`, `data-msg-too-long`, `data-msg-range-underflow`, `data-msg-range-overflow`), with the browser's `validationMessage` as fallback. Each message is written into the element `#{field-id}-error`. The field gets `aria-invalid="true"` and `aria-describedby` that includes the error id.
- Invalid submit: prevent it, set `data-state="invalid"` on the form, focus the first invalid field.
- Valid submit with `data-netlify` or `data-ajax`: prevent it; set `data-state="submitting"` and disable the submit button; `fetch(form.dataset.endpoint ?? '/', { method: 'POST' })`. The body is `URLSearchParams(new FormData(form))` with `application/x-www-form-urlencoded`, or `FormData` with no content-type header when the form has `enctype="multipart/form-data"`. Make sure `form-name` is in the body.
- On success: `data-state="success"`, reveal `[data-form-success]` (role `status`) and move focus to it. If the form has `data-redirect`, navigate to its `action` instead.
- On failure: `data-state="error"`, reveal `[data-form-error]`, re-enable the button.
- Without JS, the form posts natively to its `action` (an extensionless success page).

### 5.12 `src/lib/navigation.ts`

`isActive(href, current, { exact = false } = {})` compares normalised paths. Exact matches always count; otherwise a section prefix counts (`/work/` matches `/work/project/`), except for `/`. Also export `type NavItem = { label: string; href: string }`.

### 5.13 Dev tools

- **`src/dev/integration.ts`**: `devPages()` returns an integration whose `astro:config:setup` hook calls `injectRoute({ pattern: '/dev/tokens', entrypoint: <tokens.astro> })` only when `command === 'dev'`. The route never exists in builds.
- **`src/dev/tokens.astro`** [F], about 120 lines:
  - imports `tokens.css?raw` and `typography.css?raw` and parses the custom properties and `.text-*` class names;
  - renders, with `BaseLayout` and `noindex`, grouped by grammar prefix: colour swatches (value and name); text style specimens (the class applied, plus its computed size and line height filled in by a small inline script); spacing bars; radii and shadows on sample boxes; breakpoints as a list; everything else as name/value rows;
  - its own styles may use literals, because `lint-styles` ignores `src/dev/`.

### 5.14 `public/favicon.svg`

A neutral square SVG with the comment `<!-- TODO(project): replace favicon -->`.

### 5.15 Scripts

**`scripts/fluid.mjs`**:
- `node scripts/fluid.mjs <minPx> <maxPx> [--from <px>] [--to <px>] [--px]`;
- the default `--from`/`--to` are the smallest and largest viewport widths in `design/qa-targets.json`, otherwise 390 and 1440;
- formula: `slope = (max − min) / (to − from)`; `intercept = min − slope × from`; output `clamp(<lower>, <intercept/16>rem + <slope×100>vw, <upper>)`. Values are in rem (÷16) unless `--px`, rounded to 4 decimals. `lower`/`upper` are the smaller and larger of min and max, so decreasing values also work;
- if min equals max, print the constant;
- print the comment `/* {min}px @{from} → {max}px @{to} */` on the line after the value.

**`scripts/lint-styles.mjs`**:
- scans `src/**/*.css` and the `<style>` blocks and `style="…"` attributes of `src/**/*.astro`;
- excludes `src/styles/tokens.css` and `src/dev/**`;
- rules:
  1. colour literals: `#rgb[a]`, `#rrggbb[aa]`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color()`;
  2. a `font-family` value that doesn't start with `var(` or isn't `inherit`;
  3. a `font-size` value that is a literal length (not `var(`, not `inherit`, not `1em`/`100%`);
  4. width values in `@media`/`@container` queries that are not a `--bp-*` value from `tokens.css`;
- a line containing `/* lint-allow: <reason> */` is skipped;
- output `file:line  rule  snippet`, then a count. Exit code 1 if anything is found;
- zero findings on the template.

**`scripts/check-dist.mjs`**, static analysis of `dist/` without a browser:
- **Required files:** `index.html`, `404.html`, `robots.txt`, `sitemap-index.xml`.
- **Mode:** indexable if `robots.txt` contains a `Sitemap:` line.
- **Per HTML page except 404:**
  - `<html lang>` present;
  - `<title>` non-empty and unique across pages;
  - meta description present (warn outside 50–160 characters);
  - canonical absolute and on the same origin as the sitemap URLs;
  - `og:title`, `og:url` present; `og:image` absolute when present, and the file exists in `dist/` when same-origin (warn when absent);
  - exactly one `<h1>` (warn);
  - every `<img>` has an `alt` attribute (error);
  - internal `href`/`src` values resolve to files in `dist/` with Netlify-style resolution (error);
  - `href="#"` or an empty `href` (warn);
  - `localhost` or `127.0.0.1` anywhere (error);
  - `lorem ipsum` (error);
  - robots meta consistent with the mode: indexable mode → no `noindex` except on `sitemapExclude` pages; non-indexable mode → `noindex` everywhere (error).
- **Markers:** `TODO(` anywhere in `dist/`, `src/` or `public/` is a warning by default and an error with `--strict`.
- **Sizes:** images over 500 KB (warn); the total JS per page (info).
- **Output:** a readable report to stdout and `qa/results/check-dist.md`. Exit code 1 on any error.

### 5.16 QA system

**Shared modules are `.mjs`**, so the Node scripts and the Playwright TypeScript files can both import them.

**`qa/config.mjs`**:
- paths from the environment, with defaults:
  - `QA_TARGETS` (`design/qa-targets.json`)
  - `QA_DIST` (`dist`)
  - `QA_RESULTS` (`qa/results`)
  - `QA_CACHE` (`qa/.cache`)
  - `QA_PORT` (4400)
- `loadTargets()` returns `null` when the file is absent. It validates the file against Appendix A: kebab-case ids, unique ids, the section ids `page` and `checks` reserved, known viewports, paths starting with `/`. Errors are readable and name the field. It applies the default tolerance.
- also: `DEFAULT_VIEWPORTS` (mobile 390×844, desktop 1440×900), `SWEEP_WIDTHS` `[320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]`, `refName(page, viewport, section?)`, `pngSize(path)` (reads the IHDR header), `routesFromDist(dir)`, `calibrating` (`process.env.QA_CALIBRATE === '1'`).

**`qa/serve.mjs`**:
- `startServer({ dir, port, host = '127.0.0.1' })` returns `{ url, close }`; the CLI is `node qa/serve.mjs <dir> <port>`.
- Netlify-like resolution: `/` → `index.html`; `/x/` → `x/index.html`; `/x` → `x/index.html`, then `x.html`, then the file `x`; otherwise `404.html` with status 404.
- Path traversal protection, correct MIME types (html, css, js, mjs, json, svg, png, jpg, webp, avif, gif, ico, woff, woff2, ttf, otf, txt, xml, webmanifest), `Cache-Control: no-store`, HEAD support. About 80 lines.

**`qa/stabilize.mjs`**: `stabilize(page, { hide = [] })`:
1. wait for `load`;
2. inject `[data-qa-hide], <hide selectors> { visibility: hidden !important }`;
3. set `loading="eager"` on lazy images;
4. scroll through the page in viewport-height steps and back to the top, to trigger reveal effects;
5. await `decode()` for every image, ignoring errors;
6. await `document.fonts.ready`;
7. wait two animation frames.

**`qa/run.mjs`**: `node qa/run.mjs <mode> [--no-build] [playwright args…]`.
- Modes and what they run:
  - `fidelity`: `playwright test fidelity`
  - `calibrate`: the same, with `QA_CALIBRATE=1`
  - `smoke`: `playwright test smoke`
  - `regression`: `playwright test regression`
  - `approve`: `playwright test regression --update-snapshots=all`
- Steps:
  1. unless `--no-build`, run `astro build` and stop on failure;
  2. pick a free port and pass it as `QA_PORT`, and pass the mode as `QA_MODE`;
  3. spawn Playwright through `npx`, with `shell: true` on Windows, passing the remaining arguments through;
  4. print where the summary file is;
  5. exit with Playwright's exit code.
- `fidelity`/`calibrate` without `design/qa-targets.json`: print "No design/qa-targets.json yet. Run /design-handoff first." and exit 0.

**`playwright.config.ts`**:
- `testDir: 'qa'`; `outputDir: <results>/artifacts`; `fullyParallel: true`; `retries: 0`.
- `reporter`: `[['list'], ['html', { outputFolder: <results>/html, open: 'never' }], ['./qa/reporter.ts']]`.
- `globalSetup: './qa/setup.ts'`; `updateSnapshots: 'none'` (the CLI overrides it for `approve`).
- `webServer`: `command: node qa/serve.mjs <dist> <port>`, `url: http://127.0.0.1:<port>/`, `reuseExistingServer: false`.
- `use`: `baseURL` from the port, `reducedMotion: 'reduce'`, `colorScheme: 'light'`, `deviceScaleFactor: 1`, Chromium.
- `expect.toHaveScreenshot`: `animations: 'disabled'`, `caret: 'hide'`, `scale: 'css'`, `stylePath: './qa/screenshot.css'`, `threshold: tolerance.pixelThreshold`, `maxDiffPixelRatio: calibrating ? 0 : tolerance.maxDiffRatio` (with `maxDiffPixels: 0` when calibrating).
- Projects, generated from the targets' viewports (or `DEFAULT_VIEWPORTS`):
  - `fidelity-{id}`: `testMatch: /fidelity\.spec\.ts/`, `metadata: { viewport: id }`, the viewport size, `snapshotPathTemplate: <cache>/reference/{arg}{ext}`;
  - `regression-{id}`: `testMatch: /regression\.spec\.ts/`, the same metadata and size, `snapshotPathTemplate: 'qa/baselines/{arg}--{projectName}-{platform}{ext}'`, `expect.toHaveScreenshot.maxDiffPixelRatio: 0.001`;
  - `smoke`: `testMatch: /smoke\.spec\.ts/`, 1440×900.

**`qa/screenshot.css`**: `astro-dev-toolbar, [data-qa-hide] { visibility: hidden !important; }` and `* { caret-color: transparent !important; }`.

**`qa/setup.ts`** (global setup):
1. Load the targets; if absent, return.
2. Recreate `<cache>/reference/`.
3. For each page and viewport, find `<referenceDir>/{page}--{viewport}.png`:
   - width equals the viewport width: use as is;
   - width is an integer multiple: resize to the viewport width with sharp (`lanczos3`);
   - otherwise throw an error naming the file and the expected width.
4. Write the normalised full page as `{page}--{viewport}.png`. Crop each section that has a `box` for this viewport (`left 0`, `top y`, viewport width × `height`; error if outside the image) as `{page}--{section}--{viewport}.png`.
5. Write `manifest.json` listing the crops and the missing references.

**`qa/fidelity.spec.ts`**. Tests are generated per page from the targets. The viewport comes from `testInfo.project.metadata.viewport`. Skip with an annotation `{ type: 'qa:status', description: 'NO-REF' }` when the page doesn't include the viewport or the reference/crop file doesn't exist.
- **`{page}/page`**:
  - load the page and stabilise it;
  - `toHaveScreenshot('{page}--{viewport}.png', { fullPage: true, clip: { x: 0, y: 0, width, height: min(refH, pageH) }, mask })`;
  - annotate `qa:compare` with `{ page, section: null, viewport, refHeight, buildHeight: pageH, deltaHeight }`.
- **`{page}/{section}`**:
  - locate `[data-section="<id>"]`; if absent, fail with the message `section not found: <id>` (status MISSING);
  - measure the document `top` and `height`;
  - `clipH = min(refH, pageH − top)`;
  - `toHaveScreenshot('{page}--{section}--{viewport}.png', { fullPage: true, clip: { x: 0, y: top, width: viewportWidth, height: clipH }, mask })`;
  - then `expect.soft(|height − refH|).toBeLessThanOrEqual(sizePx)`;
  - annotate `qa:compare` with the heights, `top` and the reference box.
- **`{page}/checks`**. For each check of this viewport:
  - read the computed styles of the first match, plus `box.*` from `getBoundingClientRect()` and the scroll offset;
  - compare: px values within `stylePx`; `font-family` by first family, case-insensitively, ignoring quotes; everything else as a whitespace-normalised string;
  - annotate `qa:check` with `{ page, viewport, selector, property, expected, actual, pass }`;
  - `expect.soft(pass, message).toBe(true)`;
  - a selector with no match fails with `no element: <selector>`.
- `mask` comes from the page's `mask` selectors.

**`qa/smoke.spec.ts`**. One test per route from `routesFromDist(dist)`, titled `smoke{route}`, for example `smoke/about/`.
1. Collect console errors, page errors and failed same-origin requests, then load the page and stabilise it.
2. Check that every `img` has an `alt` attribute and `naturalWidth > 0`.
3. Run axe with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`. Remove nodes matching `a11yExceptions` (rule + selector). Serious and critical violations fail (soft); moderate and minor ones are annotations.
4. For each `SWEEP_WIDTHS` width: resize the viewport (height 900); if `scrollWidth > innerWidth + 1`, fail (soft) and list up to five offending elements (a short selector and the right edge).

**`qa/regression.spec.ts`**. One test per route × viewport (`regression{route}`): load, stabilise, `toHaveScreenshot('{slug}.png', { fullPage: true })`, where `/` → `index` and `/a/b/` → `a--b`. If `qa/baselines/` has no PNG files and `QA_MODE` is not `approve`, a single skipped test says "No baselines yet. After designer approval run npm run qa:approve".

**`qa/reporter.ts`**, a Playwright custom reporter:
- Collect per test: title, project, status, errors, annotations and attachments (`*-expected.png`, `*-actual.png`, `*-diff.png`).
- Status for fidelity section and page tests:
  - NO-REF: the skip annotation;
  - MISSING: "section not found";
  - DIFF: a pixel mismatch error. Parse `(\d+) pixels \(ratio …\)`; the ratio is pixels ÷ (clip width × clip height), computed from the annotation;
  - SIZE: the height check failed;
  - PASS: the test passed;
  - otherwise ERROR, with the message.
- Calibration mode: show the exact ratio of every comparison, and the suggestion `maxDiffRatio ≈ max(0.01, 1.5 × max ratio)`.
- Write one file per kind that ran in this run, leaving the others untouched:
  - `summary.md` + `summary.json` for fidelity, in the format of `docs/visual-qa.md` §6 and Appendix B: sorted worst first, image links relative to the results folder, totals, tolerances, the git commit if available;
  - `smoke.md` with failures grouped by route;
  - `regression.md`.

**`qa/inspect.mjs`**:
- Target, one of:
  - `--url <path|url>`;
  - `--source <page-id>`: the design source listed in `source.pages`;
  - `--file <path>`: any local HTML file. `/design-handoff` uses it before `qa-targets.json` exists.
  Design files are served from their folder over HTTP, never opened as `file://`, so local fonts and assets load.
- Base URL for paths: the running dev server from `.astro/dev.json` (check the current file format) if it responds; otherwise `dist/` served temporarily; otherwise an error telling the user to build or start the dev server.
- Viewport: `--viewport <id>` (from the targets or the defaults), or `--viewport-width <px>` with optional `--viewport-height <px>` (default 900). Always stabilise first.
- Modes:
  - `--selector <css>` (with `--all`, up to 20 matches) prints JSON: `{ url, viewport, selector, matches, elements: [{ index, tag, text, box, styles }] }`. `styles` covers the font properties, colour, background, opacity, margins, paddings, gaps, border widths, colours and radii, box-shadow, display, grid template columns, flex direction, justify/align, width/height/max-width, object-fit and position.
  - `--inventory` prints JSON: unique text styles (font family, size, weight, style, line height, letter spacing, transform, colour) with counts and up to three examples `{ text, selector }`; text, background and border colours with counts; radii; shadows; images (src, rendered and natural size, alt); top-level sections (children of `main`, or of `body` when there is no `main`, taller than 40px) with `{ selector, y, height }`.
  - `--screenshot <file>`: a full-page PNG, or an element PNG with `--selector`.

**`qa/references.mjs`**:
- Requires `source.type: 'html'`. For other types, validate the existing reference files (names and sizes) and print the expected names.
- Serve the folder that contains the source files. For each page (or `--page <id>`) and each viewport: load, stabilise, capture the full page to `<referenceDir>/{page}--{viewport}.png`, and measure each `sourceSelector` (document `y`, `height`).
- Write the boxes back into the targets file, keeping the key order and 2-space indentation.
- A selector with no match is an error that names the page, section and selector.
- Print a table: page, viewport, file, size, sections.

**`qa/selftest.mjs`**, which checks the QA system itself:
1. Copy `qa/fixtures/selftest/qa-targets.json` to `qa/.cache/selftest/qa-targets.json`. Set `QA_TARGETS` to the copy, `QA_CACHE=qa/.cache/selftest` and `QA_RESULTS=qa/.cache/selftest/results-*`. References go to `qa/.cache/selftest/reference`.
2. Run `references.mjs`.
3. Run Playwright fidelity with `QA_DIST=qa/fixtures/selftest/build`. Expect every comparison PASS and every check pass.
4. Run it with `QA_DIST=qa/fixtures/selftest/build-variant`. Expect `home/hero`, `home/cards` and `home/footer` to be DIFF or SIZE, `home/checks` to fail on the h1 `font-size`, and `home/page` to be DIFF.
5. Print each expectation with PASS or FAIL. Exit code 1 if any expectation fails.

**Fixtures** in `qa/fixtures/selftest/`:
- `design/home.html`: a self-contained page, inline CSS, system fonts only (`Arial, Helvetica, sans-serif`), no external requests. Three sections, `data-section` = `hero`, `cards`, `footer`. The h1 is 72px at ≥1024px and 40px below.
- `build/index.html`: identical.
- `build-variant/index.html`: the h1 is 64px, the card gap is 48px instead of 32px, and the footer background is a different colour.
- `qa-targets.json`: viewports mobile 390×844 and desktop 1440×900; `source.pages.home`: `qa/fixtures/selftest/design/home.html`; `referenceDir`: `qa/.cache/selftest/reference`; sections with `sourceSelector: "[data-section='hero']"` and so on; one desktop check of the h1 `font-size: 72px`.

**`qa/QA_LOG.md`** [J]: a title, one line of explanation, and the template from `docs/visual-qa.md` §13 inside an HTML comment.

### 5.17 `extras/sanity/`

The files are copied into `src/` when Sanity is enabled (`docs/sanity.md`). They are excluded from `tsconfig` until then.

- **`client.ts`**: `createClient` from `@sanity/client` with `SANITY_PROJECT_ID`, `SANITY_DATASET` and the optional `SANITY_API_READ_TOKEN` from `astro:env/server`; `apiVersion` set to the date Sanity is enabled (a constant with a comment); `useCdn: false`; `perspective: 'published'`. Export `fetchQuery<T>(query, params?, label?)`, which wraps `fetch` and rethrows with the label.
- **`image.ts`**: `createImageUrlBuilder({ projectId, dataset })`. Export `urlFor(source)` and `srcSet(source, widths, { aspectRatio? })`, which uses `auto('format')`, the crop and the hotspot.
- **`queries.ts`**: two example queries with `defineQuery`: a site settings singleton, and a page by slug including image `asset->{ _id, metadata { dimensions, lqip } }`. Comment that projects replace them following HANDOFF §11.
- **`SanityImage.astro`**: props `image`, `alt`, `widths` (default `[320, 640, 960, 1280, 1920]`), `sizes` (default `100vw`), `aspectRatio?`, `priority?`, `class?`. Renders one `<img>` with `src`, `srcset`, `sizes`, `width`/`height` from the asset metadata or the aspect ratio, and `loading`, `decoding` and `fetchpriority` set from `priority`. No styling.
- **`PortableText.astro`**: renders `astro-portabletext`'s `PortableText` with `value`, plus an optional `components` passthrough.
- **`README.md`**: three lines and a pointer to `docs/sanity.md`.

### 5.18 Empty folders

Add `.gitkeep` to `design/assets`, `design/reference`, `design/source`, `src/assets/images`, `src/assets/fonts`, `src/assets/icons`, `src/components/sections`, `src/components/ui` and `qa/baselines`.

## 6. Implementation sequence

| Phase | Work | Checkpoint | Commit message |
|---|---|---|---|
| 0 | Read everything; check Node 24; create the branch `build/v1` | — | — |
| 1 | §5.1–5.5: package.json, tsconfig, astro.config (temporary inline stubs for site, fonts and dev imports), netlify.toml, dotfiles; `npm install` | `npx astro build` works | `chore: scaffold Astro Foundation` |
| 2 | §5.6–5.7: types, site and fonts config, all styles | `npm run check` passes | `feat: token and CSS architecture` |
| 3 | §5.8–5.10: layouts, URL and SEO libs, SEO component, pages, robots | V2, V3 pass | `feat: base layout, SEO and pages` |
| 4 | §5.11–5.12: disclosure, form, navigation | V8 passes | `feat: functional helpers` |
| 5 | §5.13–5.15: dev tokens page, fluid, lint-styles, check-dist | V4, V5, V6 pass | `feat: tooling scripts and tokens preview` |
| 6 | §5.16: the QA system and fixtures; `npm run qa:install` | V9, V10 pass | `feat: Playwright QA system` |
| 7 | §5.17: Sanity extra | V11 passes | `feat: opt-in Sanity module` |
| 8 | All of §8, including the dry run (V12); fix what fails | Every AC passes | `test: verify framework` |
| 9 | §9: CHANGELOG v1.0.0, the implementation notes, move `_handoff/` to `docs/history/` (`IMPLEMENTATION-HANDOFF.md` → `implementation-handoff-v1.md`, `START-HERE.md` → `start-here-v1.md`), final `npm run verify` and `npm run qa:selftest` | Clean tree | `chore: release Astro Foundation v1.0.0` |

## 7. Acceptance criteria

**Build and config**
- AC-1: On Node 24, `npm ci`, `npm run build`, `npm run check` and `npm run verify` succeed with no errors. `verify` shows only the warnings for the template's `TODO` markers.
- AC-2: `dist/` contains `index.html`, `404.html`, `robots.txt` and `sitemap-index.xml`, and no `/dev/` route. The placeholder home page ships **no** JavaScript and one CSS file.
- AC-3: Two inline elements on separate source lines render with a space between them (`compressHTML: true`).
- AC-4: `netlify.toml` parses as TOML; `.nvmrc` is `24`; `package.json` matches §5.1.

**Styles and tokens**
- AC-5: The built CSS declares the layers in the order reset, tokens, base, typography, layout, utilities. `base.css` and `utilities.css` use only contract tokens or tokens with fallbacks.
- AC-6: `/dev/tokens` exists in dev only and shows every token in `tokens.css` and every `.text-*` class.
- AC-7: `lint-styles` reports zero findings on the template, catches each of the four rules on a seeded violation, and honours `lint-allow`.
- AC-8: `npm run fluid -- 40 72` prints `clamp(2.5rem, 1.7571rem + 3.0476vw, 4.5rem)`. The value evaluates to 40px at 390 and 72px at 1440 (±0.01px). Decreasing values and `--from`/`--to` work.

**Layout, SEO, functionality**
- AC-9: With `indexable: false`, every page has `<meta name="robots" content="noindex, nofollow">` and `robots.txt` has no Sitemap line. With `indexable: true`: in a local build, no robots meta (except `noindex` pages) and a Sitemap line; with `CONTEXT=deploy-preview`, noindex again.
- AC-10: Canonical, OG and Twitter tags are absolute and correct. An `ImageMetadata` OG image becomes a 1200×630 JPG. JSON-LD containing `</script>` is escaped.
- AC-11: A local font in `fonts.config.ts` plus `site.fonts` produces `@font-face` rules, a preload link when `preload: true`, and self-hosted files under `/_astro/`.
- AC-12: `<Image>` of a `src/assets` image outputs `srcset` and `sizes`; `priority` sets eager loading, sync decoding and high fetch priority.
- AC-13: The disclosure works with the keyboard: Enter/Space toggle, Escape closes and returns focus; ARIA states are correct; the panel is visible without JS.
- AC-14: The form module shows messages from `data-msg-*`, sets `aria-invalid` and `aria-describedby`, focuses the first invalid field, posts a urlencoded body containing `form-name` and the honeypot, and moves through `data-state` correctly. Without JS, the form posts natively.

**QA system**
- AC-15: `npm run qa:selftest` passes.
- AC-16: Without `design/qa-targets.json`, `npm run qa` prints the "run /design-handoff first" message and exits 0. `npm run qa:smoke` passes on the template. `npm run qa:regression` without baselines reports "No baselines yet" and doesn't fail.
- AC-17: `summary.md` follows `docs/visual-qa.md` §6, and its image links open.
- AC-18: `qa:inspect` works in selector, inventory and screenshot modes against the build, the dev server and an HTML source. `qa:references` captures PNGs, fills in the boxes, and fails clearly on a selector with no match.
- AC-19: A reference exported at 2x is normalised automatically. Any other width fails with a clear message.
- AC-20: `check-dist` catches a seeded missing description, a duplicate title, an image without alt, a broken internal link, a `localhost` URL and a marker (warning, and an error with `--strict`).

**Claude Code layer and docs**
- AC-21: In Claude Code, the five skills appear in the `/` menu. `/new-project` is user-only. The `design-handoff` frontmatter contains only `name` and `description`. `settings.json` is valid. `CLAUDE.md` is under 200 lines and its `@PROJECT.md` import loads.
- AC-22: Every `npm run …` command mentioned in `CLAUDE.md`, the skills and the docs exists in `package.json`. Every path they mention exists in the repository, or is documented as created per project (`design/HANDOFF.md`, `design/qa-targets.json`).
- AC-23: In the dry run (V12), the sample page reaches PASS for every section at both viewports within the default tolerances, and the skills behave as written.
- AC-24: With the Sanity module copied in and its packages installed, `astro check` passes (V11).

## 8. Verification procedures

Run in order. Record the evidence (command, result) for the build report. Scratch changes go on throwaway branches, which are deleted afterwards.

- **V1 — install:** `rm -rf node_modules && npm ci && npm run verify`. (AC-1, AC-4)
- **V2 — output:** inspect `dist/` for the required files and the absence of `/dev/`; count the `<script>` tags on the home page; check the layer order in the built CSS; add a temporary two-line inline test to the home page, build, check the space, revert. (AC-2, AC-3, AC-5)
- **V3 — indexing and SEO:** build with `indexable: false`, then `true`, then `true` with `CONTEXT=deploy-preview npx astro build`; check the robots meta and `robots.txt` each time. On a scratch branch, add a page with an imported OG image and JSON-LD containing `</script>`, and check the output. (AC-9, AC-10)
- **V4 — tokens page:** start the dev server, open `/dev/tokens` with `qa:inspect --screenshot`, check the groups; confirm it is absent from `dist/`. (AC-6)
- **V5 — fluid:** run the AC-8 cases and compute both ends. (AC-8)
- **V6 — lint and dist audit:** on a scratch branch, seed one violation per rule and one per check-dist error; confirm each is reported; revert. (AC-7, AC-20)
- **V7 — fonts and images:** on a scratch branch, install `@fontsource/inter` temporarily, copy one woff2 into `src/assets/fonts/`, configure it, build, check `@font-face`, the preload link and the self-hosted file; add an `<Image>` with and without `priority`; revert and uninstall. (AC-11, AC-12)
- **V8 — helpers:** on a scratch branch, add a test page with a disclosure and a Netlify-style form, and a temporary Playwright spec that checks AC-13 and AC-14. Intercept the POST with `page.route`. Delete both afterwards. (AC-13, AC-14)
- **V9 — QA self-test:** `npm run qa:selftest`. (AC-15)
- **V10 — QA on the template:** `npm run qa`, `npm run qa:smoke`, `npm run qa:regression`; check the messages and exit codes; open `summary.md` from the self-test results and check the links; test a 2x and a wrong-width reference with a scratch targets file. (AC-16, AC-17, AC-19)
- **V11 — Sanity:** on a scratch branch, follow `docs/sanity.md` → "Enable Sanity" with placeholder env values, run `npx astro check`, and do not fetch. Revert. (AC-24)
- **V12 — dry run of the whole workflow:** on a scratch branch:
  1. copy the self-test design to `design/source/home.html`;
  2. run `/design-handoff` (Claude Code mode). It must produce `design/HANDOFF.md` and `design/qa-targets.json` and capture references;
  3. run `/build-page foundation` and `/build-page home`, building the page with tokens and components (not by copying the fixture HTML);
  4. run `/visual-qa home` until every section passes;
  5. run `/pre-deploy` and check that the report is coherent. USER items are expected.
  Record any instruction in a skill or doc that was unclear or wrong, and fix it. Then delete the branch. (AC-18, AC-21, AC-23)
- **V13 — consistency:** grep the provided files and the docs for `npm run [a-z:]+` and compare with `package.json`; grep for repository paths and check they exist. (AC-22)

## 9. Build report and handover

At the end:

1. **`CHANGELOG.md`:** a v1.0.0 entry with the date, the installed versions of every package in §3, and highlights.
2. **`docs/architecture.md`:** add a final section "Implementation notes (v1.0.0)" listing every deviation from this document and from the provided files, each with its reason.
3. **Report in chat:**
   - the verification evidence (V1–V13);
   - the deviations and the corrections to provided files;
   - known limitations;
   - the user's next steps:
     1. push the branch and merge it into `main`;
     2. in the GitHub repository settings, mark the repository as a template;
     3. tag `v1.0.0`;
     4. add `design-handoff.skill` to Claude chat (in the package next to this folder; re-package it from `.claude/skills/design-handoff/` whenever the skill changes);
     5. start the first project from the template.

## Appendix A — `design/qa-targets.json` types

```ts
type ViewportId = string; // kebab-case

interface Targets {
  version: 1;
  viewports: Record<ViewportId, { width: number; height: number }>;
  source?: { type: 'html' | 'image' | 'figma'; pages?: Record<string, string> };
  referenceDir?: string; // default 'design/reference'
  tolerance?: Partial<Tolerance>;
  pages: PageTarget[];
  a11yExceptions?: { rule: string; selector: string; reason: string; approvedBy: string; date: string }[];
}

interface Tolerance {
  pixelThreshold: number; // default 0.2
  maxDiffRatio: number;   // default 0.02
  sizePx: number;         // default 2
  stylePx: number;        // default 1
}

interface PageTarget {
  id: string;             // kebab-case, unique
  path: string;           // starts with '/'
  viewports?: ViewportId[];
  sections: { id: string; sourceSelector?: string; box?: Record<ViewportId, { y: number; height: number }> }[]; // ids 'page' and 'checks' are reserved
  checks?: { viewport: ViewportId; selector: string; expect: Record<string, string> }[]; // CSS properties or box.x|y|width|height
  mask?: string[];
}
```

## Appendix B — `qa/results/summary.json`

```ts
type Status = 'PASS' | 'DIFF' | 'SIZE' | 'MISSING' | 'NO-REF' | 'ERROR';

interface Summary {
  kind: 'fidelity';
  mode: 'normal' | 'calibrate';
  generatedAt: string;
  commit: string | null;
  tolerance: Tolerance;
  totals: Record<Status, number>;
  comparisons: {
    test: string;           // 'home/hero' or 'home/page'
    page: string;
    section: string | null;
    viewport: string;
    status: Status;
    diffRatio: number | null;
    diffPixels: number | null;
    refHeight: number | null;
    buildHeight: number | null;
    deltaHeight: number | null;
    images: { expected?: string; actual?: string; diff?: string }; // relative to the results folder
    message?: string;
  }[];
  checks: { page: string; viewport: string; selector: string; property: string; expected: string; actual: string | null; pass: boolean }[];
  suggestion?: { maxDiffRatio: number }; // calibrate mode only
}
```

## Appendix C — Known risks

| Risk | Handling |
|---|---|
| Astro 7 backgrounds `astro dev` when it detects an agent (macOS/Linux) | QA never uses the dev server: it builds and serves `dist/` with `qa/serve.mjs`. `inspect` reads `.astro/dev.json` only to find a running dev server |
| A Playwright `webServer` serving the wrong folder after a previous run | `run.mjs` picks a free port; `reuseExistingServer: false` |
| Rendering differs across operating systems | Calibration per machine. Regression baselines carry `{platform}` in their names |
| The Fonts API's injected variables override `tokens.css` | Fonts API variables use the `--ff-` prefix; `tokens.css` maps roles onto them |
| TypeScript 7 incompatible with `@astrojs/check` | Pin TypeScript 6 |
| HTML designs that load remote fonts or images | References need network access; capture them on the designer's machine |
| Netlify form detection is off for new sites | A USER item in `/new-project` and `/pre-deploy` |
