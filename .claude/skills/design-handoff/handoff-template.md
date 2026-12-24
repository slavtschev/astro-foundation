# Design handoff — {Project name}

<!--
How to fill this template
- Keep every numbered section. Write "None" when a section does not apply.
- Sizes in px as designed (the build converts them to rem). Colours in hex, or the source format for alpha (rgba/oklch).
- Tag every value: [exact] from design code or file · [measured] from an image, ±2px · [assumed] not in the design, so also list it in Open questions.
- Write "m / d" pairs for mobile / desktop values. Add columns if the design has more viewports.
- Ids are kebab-case and unique within their page. Section ids become data-section attributes and QA test names.
-->

| Meta | |
|---|---|
| Handoff version | 1.0 |
| Date | YYYY-MM-DD |
| Design source | e.g. design/source/home.html (Claude design, version 3) |
| Approved by / on | Name, YYYY-MM-DD |
| Extraction method | html · figma · image |
| Status | draft · approved |

## 1. Project overview

- **Site purpose and audience:**
- **Scope (pages in this handoff):**
- **Out of scope:**
- **Languages / locale:** e.g. en / en_US
- **Integrations:** Sanity yes/no · Netlify Forms yes/no · other
- **Brand notes that affect implementation** (not design opinions):

## 2. Page inventory

| Page id | Route | SEO title | Layout | Sections, in order | References | Status |
|---|---|---|---|---|---|---|
| home | `/` | | PageLayout | hero, services, contact | home--mobile.png, home--desktop.png | ready |

## 3. Design tokens

### 3.1 Colour

| Token | Value | Used for | Provenance |
|---|---|---|---|
| `--color-bg` | #FFFFFF | page background | [exact] |
| `--color-text` | | body text | |
| `--color-focus` | | focus ring | [assumed] if not designed |

### 3.2 Font families

| Token | Family | Source and licence | Weights / styles used | Files supplied | Fallback |
|---|---|---|---|---|---|
| `--font-body` | | e.g. licensed webfont, files in design/assets/fonts | 400, 400 italic, 600 | yes/no | sans-serif |

### 3.3 Text styles

| Style | Family | Size m / d | Line height m / d | Tracking | Weight | Transform | Used for | Provenance |
|---|---|---|---|---|---|---|---|---|
| body | `--font-body` | 16 / 18 | 24 / 28 | 0 | 400 | none | paragraphs | |
| h1 | | | | | | | | |

### 3.4 Spacing

| Token | m / d | Used for | Provenance |
|---|---|---|---|
| `--space-section` | 64 / 120 | vertical padding of sections | |

### 3.5 Shape and effects

| Token | Value | Used for | Provenance |
|---|---|---|---|
| `--radius-card` | | | |
| `--shadow-card` | | | |
| `--border-hairline` | 1px | | |

### 3.6 Motion

| Token | Value | Used for | Provenance |
|---|---|---|---|
| `--duration-fast` | | | |
| `--ease-standard` | | | |

## 4. Grid and layout

| Viewport id | Artboard width | Frame height (for vh units) | Columns | Gutter | Page margin | Content max width |
|---|---|---|---|---|---|---|
| mobile | 390 | 844 | 4 | 16 | 20 | — |
| desktop | 1440 | 900 | 12 | 24 | 80 | 1280 |

- **Breakpoints** (only designed or stated ones): `--bp-lg: 1024px` layout switches from mobile to desktop arrangement · or "not specified" (an open question)
- **Behaviour between artboards:** typography and spacing interpolate (fluid) · layout switches at breakpoints
- **Behaviour below the smallest and above the largest artboard:** e.g. content stays centred at max width
- **Layers (z-index):** e.g. header 10, menu overlay 20

## 5. Section specifications

<!-- Repeat per page, then per section in page order. -->

### 5.1 home / hero

- **Purpose:**
- **Content (verbatim):** headline, body, labels, link targets
- **Layout m / d:** grid placement (columns spanned), alignment, order
- **Measurements m / d:** padding, gaps, element sizes, image aspect ratios
- **Text styles:** headline `h1`, intro `body-lg`
- **Components:** e.g. `button-primary` (§6.1)
- **Assets:** e.g. `hero-image` (§8)
- **Interactions:** e.g. `int-hero-reveal` (§9) or none
- **Responsive behaviour:** see §10, or the specifics here
- **Accessibility notes:** heading level, landmark, decorative images
- **Open questions:** refer to the numbers in Open questions

## 6. Component specifications

### 6.1 button-primary

- **Anatomy:** label, optional icon
- **Variants and sizes:**
- **States:** default · hover · focus-visible · active · disabled (mark undesigned states [assumed] and list them in Open questions)
- **Measurements m / d:** height, padding, radius, icon size, gap
- **Tokens used:**
- **Behaviour:** element (`<a>` or `<button>`), target
- **Accessibility:** accessible name, keyboard behaviour
- **Used in:** sections

## 7. Typography and spacing rules

- **Element to text style mapping:** h1 → `h1`, h2 → `h2`, paragraphs → `body`, …
- **Links:** colour, underline, hover/focus treatment
- **Lists, quotes, captions:**
- **Paragraph and stack spacing:**
- **Line length limits:** e.g. intro max 640px
- **Wrapping:** e.g. headlines balanced (only if visible in the design)

## 8. Asset inventory

| Asset id | Supplied file | Type | Intrinsic size | Display size m / d | Used in | Destination | Alt text | Treatment | Licence | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| hero-image | design/assets/hero.jpg | jpg | 3000×2000 | 390×260 / 720×480 | home/hero | src/assets/images/hero.jpg | "…" | cover, focal point centre | client | ok |

## 9. Interactions and animations

| Id | Element | Trigger | What changes | Duration | Easing | Delay | Reduced motion | Provenance |
|---|---|---|---|---|---|---|---|---|
| int-menu | mobile menu | tap on menu button | panel opens | | | | instant | |

## 10. Responsive behaviour

| Section | Mobile | Between artboards | Desktop | Notes |
|---|---|---|---|---|
| home/hero | image above text | fluid type and spacing | image right, 6/6 columns | switch at `--bp-lg` |

- **Hidden or reordered elements:**
- **Image art direction** (different crops per viewport):
- **Smallest supported width:** 320px. Behaviour:

## 11. Technical requirements

- **SEO per page:** title, description, OG image (1200×630) per page id
- **Forms:** fields (name, type, required), validation messages (verbatim), success and error states, destination (Netlify Forms), spam protection
- **CMS (if Sanity):** which content is editable, and each field with its limit and the section it fills. Name the shortest and the longest case the design was drawn with.

| Type | Field | Limit | Section | Shortest case | Longest case |
|---|---|---|---|---|---|
| service | name | 48 characters | services/list | "Massage" | 48 characters, two lines on mobile |

- **Embeds, analytics, consent:**
- **Performance:** the LCP element per page, font files budget
- **Accessibility target:** WCAG 2.2 AA. Known exceptions approved by the designer:
- **Browser support:** Baseline widely available (last ~3 years of evergreen browsers)

## 12. Visual acceptance criteria

- **Viewports and references:** see §2 and `design/qa-targets.json`
- **Tolerances:** pixelThreshold 0.2 · maxDiffRatio 0.02 · sizePx 2 · stylePx 1 (calibrated noise floor: see qa/QA_LOG.md)
- **Compared sections:** every §5 section at every viewport, unless excluded here with a reason
- **Measurable checks** (mirrored in `qa-targets.json` → `checks`):

| Page | Viewport | Selector | Property | Expected |
|---|---|---|---|---|
| home | desktop | `[data-section='hero'] h1` | font-size | 72px |

- **Not covered by screenshots, checked manually:** hover and focus states, animations, real-device checks (iOS Safari)
- **Sign-off:** the designer reviews summary.md and the HTML report, then approves in writing. The approval is recorded in qa/QA_LOG.md

## Open questions

| # | Ref | Question | Blocking? | Owner | Answer |
|---|---|---|---|---|---|
| 1 | §3.1 | No focus style designed. Use `--color-text` outline 2px? | no | designer | |

## Observations for the designer

<!-- Issues noticed in the design (contrast, consistency, tap targets). The values in this spec stay as designed. -->

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | | Initial handoff |
