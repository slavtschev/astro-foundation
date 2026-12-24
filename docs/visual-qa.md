# Visual QA — procedure

A repeatable way to compare the build with the approved design, find discrepancies, correct them and prove the result with numbers.

Skill: `/visual-qa`. Commands: `npm run qa`, `qa:calibrate`, `qa:smoke`, `qa:regression`, `qa:approve`, `qa:references`, `qa:inspect`, `qa:report`, `qa:selftest`, `qa:speed`, `qa:demo`.

## 1. What it measures, and what it can't

| Measured automatically | Not measured: manual check |
|---|---|
| Per-section pixel difference against the reference at each design viewport | Hover, focus and active states |
| Section height difference (layout drift) | Animation timing and easing |
| Computed styles of key elements (size, line height, tracking, colour, position) | Real devices, iOS Safari, touch behaviour |
| Horizontal overflow at 320–1920px, console errors, broken images, axe WCAG 2.2 AA | Widths between artboards: only "nothing breaks", not "matches" |

Pixel comparison of a design export against a browser render never reaches zero: font rasterisation, antialiasing, image compression and the operating system all add noise. QA therefore works with calibrated tolerances and reports ratios. It never claims pixel-perfect accuracy.

## 2. How it works

1. `npm run qa` builds the site (`astro build`) and starts `qa/serve.mjs`, a static server that resolves URLs the way Netlify does, on `dist/`.
2. `qa/setup.ts` (Playwright global setup) prepares the references:
   - reads `design/qa-targets.json`;
   - normalises each `design/reference/{page}--{viewport}.png` to 1x;
   - crops one image per section into `qa/.cache/reference/`.
3. `qa/fidelity.spec.ts` runs one Playwright project per design viewport (`fidelity-mobile`, `fidelity-desktop`, …). For every page:
   - **`{page}/page`** compares the full page, clipped to the reference height;
   - **`{page}/{section}`** compares each `[data-section]` element, clipped to the reference crop's size and anchored at the element's top edge;
   - **`{page}/checks`** compares computed styles and box positions from `checks`.
4. Every page is stabilised before capture: reduced motion, animations disabled, fonts loaded, lazy images forced to load, a scroll-through to trigger reveal effects, and `[data-qa-hide]` hidden.
5. `qa/reporter.ts` writes `qa/results/summary.md` and `summary.json`. The Playwright HTML report (`npm run qa:report`) shows each failed comparison with expected, actual, diff and a slider.

The build is compared, not the dev server, because the production CSS (bundled and minified with Lightning CSS) is what visitors get.

## 3. References

- Location: `design/reference/` (or `referenceDir` in `qa-targets.json`). Committed. They are the approved state.
- Naming: `{page-id}--{viewport-id}.png`, e.g. `home--desktop.png`.
- Size: width equals the viewport width (1x). Exports at 2x or 3x are accepted and downscaled automatically. Any other width is an error.
- **HTML design sources:** `npm run qa:references` serves `design/source/` over HTTP, opens each page at every viewport, stabilises it and captures a full-page PNG. It also measures every `sourceSelector` and writes the section `box` values into `qa-targets.json`. Open each PNG afterwards and check it.
- **Image sources (PNG/PDF exports, Figma):** put the exports in place. `/design-handoff` measures the section boxes from the images; those values are `[measured]`.
- References never change without the designer's approval.

## 4. `design/qa-targets.json`

| Field | Meaning |
|---|---|
| `version` | Format version, `1` |
| `viewports` | `{ id: { width, height } }`. Must match HANDOFF §4. `height` matters for viewport-height units |
| `source.type` | `html`, `image` or `figma` |
| `source.pages` | HTML only: `{ pageId: "design/source/<file>.html" }` |
| `referenceDir` | Optional, default `design/reference` |
| `tolerance.pixelThreshold` | Per-pixel colour tolerance, 0–1 (Playwright `threshold`). Default 0.2 |
| `tolerance.maxDiffRatio` | Share of differing pixels allowed per comparison. Start at 0.02, then calibrate |
| `tolerance.sizePx` | Allowed section height difference before the status becomes SIZE. Default 2 |
| `tolerance.stylePx` | Allowed difference for px values in style checks. Default 1 |
| `speed` | Optional. Lowest Lighthouse scores for `qa:speed`: `performance` (default 90), `accessibility`, `best-practices`, `seo` (default 100) |
| `pages[].id`, `path` | Page id from HANDOFF §2 and its route |
| `pages[].viewports` | Optional subset of viewport ids |
| `pages[].sections[].id` | Section id. Must equal the `data-section` value in the build. `page` and `checks` are reserved |
| `pages[].sections[].sourceSelector` | HTML sources: the element in the design file |
| `pages[].sections[].box` | `{ viewportId: { y, height } }` in reference pixels. Filled in by `qa:references` for HTML sources |
| `pages[].checks[]` | `{ viewport, selector, expect }`. `expect` keys are CSS properties (computed values such as `"72px"` or `"rgb(20, 20, 20)"`) or `box.x`, `box.y`, `box.width`, `box.height` (document coordinates, px) |
| `pages[].mask` | Selectors painted over in both screenshots, for dynamic content |
| `a11yExceptions[]` | `{ rule, selector, reason, approvedBy, date }`. Axe violations the designer accepted |

## 5. Running

| Goal | Command |
|---|---|
| Everything | `npm run qa` |
| One page | `npm run qa -- --grep "home/"` |
| One section | `npm run qa -- --grep "home/hero"` |
| One viewport | `npm run qa -- --project=fidelity-desktop` |
| Re-run without rebuilding (no code changed) | `npm run qa -- --no-build --grep "home/"` |
| Exact ratios for calibration | `npm run qa:calibrate -- --grep "home/intro"` |
| Responsive, accessibility and console sweep | `npm run qa:smoke` |
| Speed test | `npm run qa:speed`, or one page: `npm run qa:speed -- --no-build /about/` |
| Visual report | `npm run qa:report` |
| Measure an element in the build | `npm run qa:inspect -- --url /about/ --viewport desktop --selector "h1"` |
| Measure the same element in the design | `npm run qa:inspect -- --source about --viewport desktop --selector "h1"` |
| Style inventory of a design page | `npm run qa:inspect -- --source home --viewport mobile --inventory` |
| Same, before `qa-targets.json` exists | `npm run qa:inspect -- --file design/source/home.html --viewport-width 390 --viewport-height 844 --inventory` |
| Screenshot at any width | `npm run qa:inspect -- --url / --viewport-width 1024 --screenshot qa/results/home-1024.png` |
| Check the QA system itself | `npm run qa:selftest` |

## 6. Reading `qa/results/summary.md`

Statuses:

| Status | Meaning |
|---|---|
| PASS | Diff ratio ≤ `maxDiffRatio` and height difference ≤ `sizePx` |
| DIFF | Diff ratio above `maxDiffRatio` |
| SIZE | Pixels within tolerance, but the section height differs by more than `sizePx` |
| MISSING | No `[data-section="…"]` element in the build |
| NO-REF | No reference or box for this viewport. Skipped |
| ERROR | The page failed to load, or the test crashed |

Format:

```
# QA summary — 2026-12-13 14:02 · commit abc1234
Tolerances: pixelThreshold 0.2 · maxDiffRatio 0.02 · sizePx 2 · stylePx 1
Totals: 14 PASS · 3 DIFF · 1 SIZE · 0 MISSING · 2 NO-REF · 0 ERROR

## Comparisons (worst first)
| Status | Test | Viewport | Diff ratio | Δ height | Images |
|---|---|---|---|---|---|
| DIFF | home/hero | desktop | 6.4% | +36px | diff · actual · expected |

## Style checks
| Status | Page | Viewport | Selector | Property | Expected | Actual |
|---|---|---|---|---|---|---|
| FAIL | home | desktop | [data-section='hero'] h1 | line-height | 79.2px | 88px |
```

Read Δ height first. A section that is taller or shorter shifts everything inside it, so fixing the height often fixes most of its pixel difference.

## 7. Calibration

Do this once per project and machine, and again after changing the design tool, the operating system or the browser version.

1. Take a section that the designer considers correct, ideally plain text and a flat background.
2. Run `npm run qa:calibrate -- --grep "<page-id>/<section-id>"`. Calibration mode allows zero differing pixels, so every comparison reports its exact ratio. The diff ratio of a correct section is the **noise floor**.
3. Set `maxDiffRatio` to about 1.5× the noise floor, and at least 0.01. Only with the designer's agreement.
4. Log it in `qa/QA_LOG.md` under "Calibration".

Typical sources of noise: references exported from a different renderer than Chromium, fonts rendered on macOS vs Linux, and JPEG artefacts.

## 8. The correction loop

1. Run the scope and read `summary.md`.
2. For each DIFF or SIZE, worst first: open the diff, actual and expected images.
3. Measure the suspect elements with `qa:inspect` (build, and design for HTML sources) and compare with the HANDOFF values.
4. Classify:

| Class | Meaning | Action |
|---|---|---|
| A | Implementation error | Fix the component or page |
| B | Token error | Fix `tokens.css`, then re-run everything |
| C | Spec gap or contradiction | Ask the designer and record it. Don't guess |
| D | Rendering noise | Accept it and note it |
| E | Asset or content difference | Fix it, or flag a missing asset |

5. Fix one cause per iteration, at the right level (token, then component, then page). No magic numbers to make pixels match.
6. Re-run the same scope. Keep a change only if it improves the target and causes no new failures.
7. After three iterations without improvement, escalate with images, measurements and a hypothesis.
8. Log the session in `qa/QA_LOG.md`.

## 9. Responsive and accessibility sweep

`npm run qa:smoke` loads every route in `dist/` and checks:

- no console errors, page errors or failed same-origin requests;
- no horizontal overflow at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px. Offending elements are listed with their selector and right edge;
- every image loaded and has an `alt` attribute;
- axe WCAG 2.2 AA. Serious and critical violations fail the test unless they are listed in `a11yExceptions`.

Widths between the artboards have no reference. Check them for breakage only, with `qa:inspect --viewport-width … --screenshot …`.

### Shortest and longest entry (EDIT-3)

For each content type that a client edits, add two entries: one filled to its limits, and one with only the required fields. Leave both unconfirmed, so they show in previews and never on the live site. Run `npm run qa:smoke`, then look at both at every design viewport. Delete them afterwards: unconfirmed entries stop the build on launch day.

### Speed test

`npm run qa:speed` runs Lighthouse on every route in `dist/` with Playwright's Chromium and writes `qa/results/speed.md`: four scores, LCP, CLS and blocking time per page, slowest first, and the failed audits of each page below a floor.

- It takes about five seconds a page, one page after another. It isn't part of `verify` or the Netlify build.
- A page below the performance floor runs three times, and the middle run counts.
- `is-crawlable` is skipped, because pages are `noindex` until launch.
- The scores depend on the machine. Close other heavy programs, and compare runs from the same computer only. The local server doesn't compress files, so the live site is usually a little faster.

## 10. Approval and regression baselines

1. The designer reviews `summary.md` and the HTML report, then approves in writing.
2. Run `npm run qa:approve` (Claude Code asks for confirmation). It captures the approved build into `qa/baselines/`, one baseline per page and viewport. File names include the operating system, because rendering differs across systems.
3. Log "Approved", with the approver and the date, and commit the baselines.
4. Later changes: `npm run qa:regression` fails on any visual change against the approved state. An intended change goes through the loop again and is re-approved.

## 11. Writing QA-friendly code

- Every section root carries `data-section="<id>"`, and ids match the handoff.
- All motion respects `prefers-reduced-motion`. QA runs with reduced motion and expects the final, static state.
- Dynamic or random content (dates, carousels, embeds, live CMS data) gets `data-qa-hide`, or a `mask` entry in `qa-targets.json`.
- CMS-driven pages are compared with content that matches the design copy. Seed it, or mask the regions.
- Don't use viewport-height layouts without stating the frame height in HANDOFF §4.

## 12. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Everything shifted down by N px | A header or section above has a different height | Fix the first section with a non-zero Δ height |
| Text looks bolder or blurrier everywhere | Different font files or weights, or OS rendering | Check `@font-face` weights. Recalibrate on the same OS |
| Blank areas in screenshots | Lazy images not loaded, or a reveal animation not triggered | Use `<Image>` (stabilisation forces loading). Make reveals respect reduced motion |
| "Expected an image … received …" | The clip extends past the end of the page | The page is shorter than the reference. Check the last sections |
| Reference width error | Export not at 1x, 2x or 3x of the viewport width | Re-export at the artboard width |
| Diffs only on one machine | Noise floor differs per OS | Calibrate per machine. Regression baselines are per OS |

## 13. `qa/QA_LOG.md` template

```
## 2026-12-13 — home (mobile, desktop) — commit abc1234
Type: iteration | calibration | approval

| Test | Viewport | Before | After | Status |
|---|---|---|---|---|
| home/hero | desktop | 6.4% / +36px | 0.9% / 0px | PASS |

Discrepancies
- home/hero desktop: h1 line-height 88px, expected 79.2px [A]. Fixed --text-h1-leading.

Accepted noise
- home/services mobile 1.1%: antialiasing on icon edges [D]

Open items and questions
- Focus style for the primary button not designed (HANDOFF open question 4)

Manual checks
- Hover on primary button: not yet checked
```

## 14. Manual checks before sign-off

- [ ] Hover, focus-visible and active states of every interactive component
- [ ] Menu and other disclosures: open, close, Escape, focus return
- [ ] Animations: easing and duration as in HANDOFF §9; reduced-motion behaviour
- [ ] iOS Safari and one Android browser on a real device
- [ ] Forms: validation messages, success and error states (on a deploy preview, because Netlify Forms only works when deployed)
