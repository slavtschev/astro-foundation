# Design tokens

How design decisions become code. The framework fixes the file, the names, the units and the formulas. Every value comes from the project's approved design (HANDOFF §3–§4).

## 1. Files

| File | Owner | Contains |
|---|---|---|
| `src/styles/tokens.css` | project | Every raw design value, as custom properties on `:root` in `@layer tokens` |
| `src/styles/typography.css` | project | One `.text-{style}` class per text style, built only from tokens |
| `src/fonts.config.ts` | project | Font families for the Astro Fonts API |
| `src/styles/base.css`, `utilities.css` | framework | Element defaults and five layout helpers. They use only contract tokens |

## 2. Naming grammar

`--{category}-{name}[-{variant}]`, kebab-case. Names describe the role, never the value (`--color-accent`, not `--color-orange`).

| Category | Pattern | Examples |
|---|---|---|
| Colour roles | `--color-{role}` | `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-accent`, `--color-border`, `--color-focus` |
| Palette (only if the design has one) | `--palette-{name}-{step}` | `--palette-sand-100` |
| Font roles | `--font-{role}` | `--font-body: var(--ff-brand-sans);` |
| Fonts API variables | `--ff-{family-slug}` | `--ff-brand-sans`. Defined by Astro from `fonts.config.ts`; never set in `tokens.css` |
| Text styles | `--text-{style}-{size\|leading\|tracking\|weight\|family\|transform}` | `--text-h1-size`, `--text-body-leading` |
| Spacing scale | `--space-{step}` | `--space-xs` … `--space-3xl`, using the design's steps |
| Spacing roles | `--space-{role}` | `--space-section`, `--space-stack` |
| Layout | `--container-{name}`, `--page-margin`, `--grid-columns`, `--grid-gutter` | `--container-max`, `--container-narrow` |
| Breakpoints | `--bp-{name}` | `--bp-md: 768px;` |
| Shape | `--radius-{name}`, `--border-{name}` | `--radius-card`, `--border-hairline` |
| Effects | `--shadow-{name}`, `--opacity-{name}`, `--blur-{name}` | `--shadow-raised` |
| Motion | `--duration-{name}`, `--ease-{name}` | `--duration-fast`, `--ease-out` |
| Layers | `--z-{name}` | `--z-header` |

## 3. Contract tokens

Every project defines these ten, because `base.css` and `utilities.css` depend on them:

| Token | Meaning |
|---|---|
| `--color-bg` | Page background |
| `--color-text` | Default text colour |
| `--color-focus` | Focus ring colour (ask the designer if it isn't designed) |
| `--font-body` | Default font stack |
| `--text-body-size`, `--text-body-leading` | Default text size and line height |
| `--container-max` | Maximum **content** width, without page margins. Use a very large value (e.g. `999rem`) if the design has no maximum |
| `--page-margin` | Horizontal page padding (usually fluid) |
| `--grid-columns`, `--grid-gutter` | Columns and column gap of `.grid` |

Optional tokens that framework files read with fallbacks: `--focus-ring-width` (2px), `--focus-ring-offset` (2px), `--scroll-offset` (0, set it to the sticky header height), `--flow-space` (1em).

## 4. Units

| Value | Unit | Conversion |
|---|---|---|
| Font size, spacing, sizes, radii | rem | px ÷ 16 (`24px` → `1.5rem`) |
| Letter-spacing | em | tracking px ÷ font size px; a Figma percentage ÷ 100 (`-2%` → `-0.02em`) |
| Line height | unitless | line height px ÷ font size px, when the ratio is the same at every viewport. Otherwise a fluid rem value |
| Borders, hairlines | px | as designed |
| Breakpoints | px | as stated by the designer |
| Durations | ms | as designed |

Write enough decimals to be exact (`1.1`, `0.0313em`). Never round to a "nicer" value.

## 5. Fluid values

When a value differs between design viewports, it interpolates linearly between the two artboards. It is exact at both and clamped outside them.

```bash
npm run fluid -- 40 72
# clamp(2.5rem, 1.7571rem + 3.0476vw, 4.5rem)
# /* 40px @390 → 72px @1440 */
```

- The design widths come from `design/qa-targets.json` (smallest and largest viewport). Override them with `--from 390 --to 1440`.
- Decreasing values (larger on mobile) work the same way.
- **Three artboards** (e.g. 390 / 834 / 1440): generate two clamps, 390→834 and 834→1440, and switch at the middle artboard's breakpoint.
- Paste the output with its comment, so reviewers see the source values:

```css
--text-h1-size: clamp(2.5rem, 1.7571rem + 3.0476vw, 4.5rem); /* 40px @390 → 72px @1440 */
```

The formula: `slope = (max − min) ÷ (to − from)`, `intercept = min − slope × from`, value = `intercept (rem) + slope × 100 vw`. Using rem for the intercept keeps text responsive to the user's font-size setting.

## 6. Breakpoints

- CSS variables can't be used inside `@media`, so breakpoints are defined twice on purpose: as `--bp-*` tokens (documentation, and JS via `getComputedStyle`) and as literal values in queries. `npm run check` fails if a query width isn't a `--bp-*` value.
- Only breakpoints that are designed or stated by the designer. A missing breakpoint is an open question.
- Use media queries for page layout and container queries (`.cq` on the parent) for components that appear at different widths.

```css
@media (width >= 1024px) {   /* --bp-lg */
  .hero { grid-template-columns: repeat(2, 1fr); }
}
```

## 7. Text styles

One class per HANDOFF §3.3 row. Semantics and appearance are independent: `<h2 class="text-h1">` is fine when the design calls for it.

```css
@layer typography {
  .text-h1 {
    font-family: var(--text-h1-family, var(--font-display));
    font-size: var(--text-h1-size);
    line-height: var(--text-h1-leading);
    letter-spacing: var(--text-h1-tracking, normal);
    font-weight: var(--text-h1-weight, 400);
    text-transform: var(--text-h1-transform, none);
  }
}
```

## 8. Example

Example values only. Every project uses its own.

```css
@layer tokens {
  :root {
    /* Contract */
    --color-bg: #f7f5f2;
    --color-text: #161616;
    --color-focus: #2b59c3;
    --font-body: var(--ff-brand-sans);
    --text-body-size: clamp(1rem, 0.9536rem + 0.1905vw, 1.125rem); /* 16px @390 → 18px @1440 */
    --text-body-leading: 1.5;
    --container-max: 80rem;
    --page-margin: clamp(1.25rem, -0.1429rem + 5.7143vw, 5rem);   /* 20px @390 → 80px @1440 */
    --grid-columns: 4;
    --grid-gutter: clamp(1rem, 0.8143rem + 0.7619vw, 1.5rem);     /* 16px @390 → 24px @1440 */

    /* Text styles */
    --text-h1-size: clamp(2.5rem, 1.7571rem + 3.0476vw, 4.5rem);   /* 40px @390 → 72px @1440 */
    --text-h1-leading: 1.1;
    --text-h1-tracking: -0.02em;
    --text-h1-weight: 500;

    /* Breakpoints */
    --bp-lg: 1024px;
  }

  @media (width >= 1024px) { :root { --grid-columns: 12; } } /* --bp-lg */
}
```

## 9. Rules

- Raw values only in `tokens.css`. `npm run check` enforces this for colours, font families, font sizes and query widths. Spacing literals are allowed only as named local properties with a HANDOFF reference.
- A value used once by one component can stay a local custom property: `--hero-offset: 4.5rem; /* HANDOFF §5.1 */`. A value used twice becomes a token.
- Add a token only when it exists in the design. Otherwise it is a question for the designer.
- Check the tokens visually at `/dev/tokens` (dev server only) against the HANDOFF tables before building pages.
- SVG icons use `currentColor`, so their colour comes from tokens.
