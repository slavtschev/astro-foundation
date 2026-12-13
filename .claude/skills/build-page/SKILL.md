---
name: build-page
description: Implement a page, sections or components of the website exactly as specified in design/HANDOFF.md and the approved references, using project tokens and the framework conventions, without redesigning anything. The first run implements the design foundation (fonts, tokens, text styles, global header/footer). Use when asked to build, implement or update a page, section or component from the handoff.
argument-hint: "<page-id> [section-id ...] | foundation"
---

# /build-page

Implement, don't interpret. Arguments: `$ARGUMENTS`

When the handoff and the reference image disagree, the approved reference wins. Note the conflict and ask the designer to correct the handoff.

## Inputs

- A page id from HANDOFF §2 (e.g. `home`) plus optional section ids, or `foundation`.
- `design/HANDOFF.md`, `design/qa-targets.json`, `design/reference/`, `design/source/`, and supplied files in `design/assets/`.
- `PROJECT.md` for approved deviations.

## Step 0 — Readiness

1. Read the HANDOFF meta, §2, the §5 entries for the scope, and the related §6–§11 parts.
2. If an open question marked blocking touches the scope, stop and ask. List the questions.
3. If `src/styles/tokens.css` still contains `TODO(project)`, or lacks tokens this scope needs, do the foundation first.

## Foundation (first run, or when called with `foundation`)

1. **Fonts.** If §3.2 lists only system fonts, skip the Fonts API: write the stack into the role token (`--font-body: Arial, Helvetica, sans-serif;`) and go to step 2. Otherwise move the font files from `design/assets/` to `src/assets/fonts/` with `git mv`. Add the families to `src/fonts.config.ts` (local provider, only the weights and styles listed in §3.2). Name each Fonts API variable `--ff-{family-slug}`, e.g. `--ff-brand-sans`. Add each one to `site.fonts` in `src/site.config.ts`, with `preload: true` only for families used above the fold. Then map the roles in `tokens.css`, e.g. `--font-body: var(--ff-brand-sans);`.
2. **Tokens.** Write `src/styles/tokens.css` from §3 and §4, following `docs/design-tokens.md`:
   - keep all ten contract tokens;
   - write a `--bp-*` token for each breakpoint;
   - when a value differs between design viewports, generate it with `npm run fluid -- <mobile-px> <desktop-px>` and paste the output with its comment;
   - convert sizes to rem (px ÷ 16) and letter-spacing to em.
3. **Text styles.** In `src/styles/typography.css`, create one `.text-{style}` class per §3.3 row. The classes use tokens only.
4. **Global elements.** If the header and footer are specified, build them as components in `src/components/sections/` and compose them in `src/layouts/PageLayout.astro`.
5. **Check the tokens.** Start the dev server with `npm run dev` (Astro runs it in the background for agents). Run `npm run qa:inspect -- --url /dev/tokens --screenshot qa/results/tokens.png`, open the screenshot, and compare every value with the §3 tables.
6. Run `npm run check`.

## Page procedure

1. **Plan, briefly, in chat:**
   - which sections and components will be created;
   - which existing components will be reused (only where §6 names the same component);
   - which assets will be moved;
   - which interactions are involved;
   - any expected `TODO(spec)`.
2. **Assets.** Move them from `design/assets/` to the destinations in §8 with `git mv`:
   - content images → `src/assets/images/`;
   - files that need a fixed URL (favicons, OG images, downloads) → `public/`.
3. **Markup.**
   - Semantic HTML: one `h1`, landmarks, headings in order.
   - Each section root is `<section data-section="{section-id}">` at full width, with content inside `.container`. Section order matches §2.
   - Copy is verbatim from the handoff. Add, shorten or rephrase nothing.
4. **Styles.**
   - One scoped `<style>` block per component, using tokens only.
   - Text appearance comes from the `.text-{style}` classes.
   - Layout follows §4, §5 and §10 with grid or flexbox. Responsive changes use the `--bp-*` values, or container queries for components that appear at different widths.
   - A one-off measurement becomes a local custom property at the top of the style block, with a reference comment: `--hero-offset: 4.5rem; /* HANDOFF §5.1 */`.
   - Never add a token that is not in the handoff. If the design needs one, add it to `tokens.css` and record the question for the designer.
5. **Images.** Use `<Image>` / `<Picture>` from `astro:assets`, with alt text from §8 (`alt=""` for decorative images). Give the LCP image `priority`. Set `sizes` to match the layout. Use `<Picture>` with media sources when §10 specifies art direction.
6. **Interactions.** Follow §9. CSS first. Use JS only through `src/scripts/` modules: `disclosure.ts` for menus and toggles, `form.ts` for forms. Every motion respects `prefers-reduced-motion`.
7. **SEO.** Pass title, description and OG image from §11 to the layout. Add `noindex` pages to `site.sitemapExclude`.
8. **Content source.** If Sanity is enabled and §11 maps the section to CMS content, fetch it through `src/lib/sanity/` with the queries in `queries.ts`. Otherwise keep the content static in the component.
9. **Self-check.**
   - Run `npm run check`.
   - Run `npm run qa -- --grep "<page-id>/"` and read `qa/results/summary.md`.
   - Fix obvious implementation errors: a missing section, a wrong token, a wrong text style. Stop after at most three QA runs for this page. The full correction loop belongs to `/visual-qa`.

## Outputs

- The page and its components, assets in place, and `PROJECT.md` updated when the designer approved a deviation.
- A report:
  - what was built;
  - the QA numbers per section and viewport from `summary.md`;
  - the remaining discrepancies;
  - every `TODO(spec)` and `TODO(content)` left in code;
  - questions for the designer;
  - a recommendation to run `/visual-qa <page-id>`.

## Quality checks

- [ ] `npm run check` passes: no literal colours, font families or font sizes outside `tokens.css`, and no unknown media query widths.
- [ ] Every §5 section of the scope exists with the matching `data-section` id, in order.
- [ ] Copy matches the handoff exactly (spot-check headings and buttons).
- [ ] No invented content, states, animations or breakpoints. Gaps are marked `TODO(spec)` and reported.
- [ ] Everything interactive works with the keyboard and shows a visible focus.
- [ ] QA ran, and its numbers are in the report. Never say "matches the design" without them.
