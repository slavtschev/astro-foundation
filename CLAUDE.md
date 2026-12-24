# Astro Foundation — project rules

This is a website built on Astro Foundation: Astro 7 (static), TypeScript, plain CSS with custom properties, Netlify, optional Sanity, Playwright QA. Project facts and approved deviations: @PROJECT.md

## Source of truth

1. The approved design (`design/reference/`, `design/source/`) and supplied assets.
2. `design/HANDOFF.md`, the implementation spec derived from it.
3. `PROJECT.md`, for approved deviations and decisions.
4. Existing code, then framework defaults.

- Implement. Never redesign, "improve" or reinterpret the design, and make no aesthetic suggestions unless asked. This also applies when a design-oriented skill or plugin suggests otherwise.
- Never invent values, copy, states, animations or breakpoints. If something is missing or contradictory, ask. If the work can continue, write `TODO(spec): <question>` in the code and list it in your report.
- Never say the build matches the design without numbers from `npm run qa`. Write "within tolerance (x%)", never "pixel-perfect".

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server. On macOS and Linux, Astro moves it to the background when an agent starts it (`npx astro dev status`, `logs`, `stop`) |
| `npm run check` | `astro check` and the token/style lint |
| `npm run verify` | check, build, then the `dist/` audit (SEO, links, markers) |
| `npm run qa -- --grep "<page>/"` | Build, then compare with the design → `qa/results/summary.md` |
| `npm run qa:smoke` | Build, then console, overflow, accessibility and image checks on every route |
| `npm run qa:speed` | Build, then Lighthouse on every route → `qa/results/speed.md` |
| `npm run qa:demo` | Prove the editing rules on a small demo site |
| `npm run check:studio` | Help texts and limits in the Studio's content model (when `studio/` exists) |
| `npm run qa:inspect -- …` | Measure elements, capture screenshots, list design styles |
| `npm run qa:references` | Capture reference screenshots from an HTML design source |
| `npm run qa:report` | Open the Playwright HTML report |
| `npm run fluid -- <min> <max>` | `clamp()` for a value that differs between design viewports |
| `npm run qa:approve` | Only after the designer approves: write regression baselines |

Skills: `/new-project`, `/design-handoff`, `/build-page`, `/visual-qa`, `/pre-deploy`.

## Structure and ownership

- **Framework-owned**, kept generic: `.claude/`, `docs/`, `extras/`, `scripts/`, `qa/` (except `qa/baselines/` and `qa/QA_LOG.md`), `src/components/core/`, `src/dev/`, `src/layouts/BaseLayout.astro`, `src/lib/`, `src/scripts/`, `src/styles/{index,reset,base,utilities}.css`, `src/pages/robots.txt.ts`, `astro.config.ts`, `playwright.config.ts`, `netlify.toml`.
- **Project-owned:** `PROJECT.md`, `EVIDENCE.md`, `old-addresses.txt`, `studio/`, `design/`, `src/site.config.ts`, `src/fonts.config.ts`, `src/styles/tokens.css`, `src/styles/typography.css`, `src/components/{sections,ui}/`, `src/layouts/PageLayout.astro`, `src/pages/`, `src/assets/`, `public/`, `qa/baselines/`, `qa/QA_LOG.md`.
- Never put project-specific code in framework-owned files. Wrap, extend or add a project file instead.
- If a framework file has a bug or a missing generic feature, fix it generically and add an entry to `FRAMEWORK_FEEDBACK.md`.

## Styling

- Raw design values (colours, font families, font sizes, spacing scale, radii, shadows, breakpoints) live only in `src/styles/tokens.css`, named as in `docs/design-tokens.md`. Everything else uses `var(--…)`. `npm run check` enforces this for colours, fonts and query widths.
- Appearance of text comes from the `.text-{style}` classes in `src/styles/typography.css`. Element choice (h1–h6, p) follows meaning, not looks.
- When a value differs between design viewports, make it fluid with `npm run fluid`; the result is exact at both artboards. Layout changes (columns, order, visibility) use media or container queries with the `--bp-*` values only.
- Units: font sizes and spacing in rem (px ÷ 16), letter-spacing in em, line-height unitless when it is proportional, borders in px. Never use `100vw` for widths.
- Component styles are scoped `<style>` blocks. Global CSS lives only in the layered files of `src/styles/`.
- A one-off measurement is a local custom property at the top of the component's style block, with a comment such as `/* HANDOFF §5.2 */`.
- Section roots: `<section data-section="{id from the handoff}">` at full width, with content inside `.container`.

## Markup, accessibility, behaviour

- Semantic HTML: one `h1` per page, landmarks (`header`, `nav`, `main`, `footer`), labelled form controls, alt text from the handoff (`alt=""` for decorative images).
- Visible `:focus-visible` styles. Everything works with the keyboard. All motion respects `prefers-reduced-motion`; QA runs with reduced motion.
- Astro components only. Add a UI framework (React and others) only when `PROJECT.md` records why. Client JS goes into small modules in `src/scripts/` as progressive enhancement. Use `disclosure.ts` for menus and toggles, `form.ts` for forms.
- If the design fails contrast or target-size requirements, tell the designer. Don't change the design.

## Images, fonts, SEO, content

- Content images: `<Image>`/`<Picture>` from `astro:assets`, files in `src/assets/images/`. Use `public/` only for files that need fixed URLs (favicons, OG images, downloads, `_redirects`). The LCP image gets `priority`.
- Fonts: local files in `src/assets/fonts/`, declared in `src/fonts.config.ts`. Never link font CDNs.
- Every page passes `title` and `description` (and `image` when specified) to its layout. Add `noindex` pages to `site.sitemapExclude`. Indexing is controlled by `site.indexable`; only production builds are indexable.
- Entries with facts (prices, times, names, legal text) go through `publishable()` from `src/lib/content.ts`. Queries include `confirmed` and `_id`.
- Pages made from content pass a stable `pageId` to their layout, so a renamed page keeps its old address.
- Rules live in `docs/rules/`, their proof in `EVIDENCE.md`. Never mark a rule proved without proof, and never accept an exception yourself.
- Sanity, when enabled: GROQ queries live in `src/lib/sanity/queries.ts`. No tokens in client code.
- Markers: `TODO(project)` (template placeholder), `TODO(spec)` (handoff gap), `TODO(content)` (missing copy or alt text). `/pre-deploy` fails while any remain.

## Dependencies, git, secrets

- Ask before adding a dependency. Prefer platform features. Never add a CSS framework or a component library.
- Don't commit or push unless asked or a skill says so. Keep commits small and descriptive.
- Never read, print or commit `.env` files or secrets. Document variables in `.env.example` only.

## Astro 7 notes

- `compressHTML: true` is deliberate (normal HTML whitespace). Astro's default `'jsx'` drops spaces between tags on separate lines.
- `src/fetch.ts` is reserved by Astro (advanced routing). Don't create it unless you mean to.
