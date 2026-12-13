---
name: visual-qa
description: Compare the built site with the approved design references using the repo's Playwright QA system. Captures screenshots at the design viewports, measures differences per section, corrects implementation errors in small verified iterations, runs the responsive and accessibility sweep, and logs results in qa/QA_LOG.md. Use after building or changing a page, when asked whether the site matches the design, or before designer sign-off.
argument-hint: "[page-id] [section-id] [--viewport <id>] | calibrate | approve"
---

# /visual-qa

Measure, fix and re-measure. Arguments: `$ARGUMENTS`

## Truthfulness rules

- Report numbers: diff ratio, height difference, failed style checks. Write "within tolerance (0.8% ≤ 2%)", never "pixel-perfect" or "matches exactly".
- Screenshots cannot verify hover or focus states, animation timing or real devices. List those as manual checks.
- Never edit the references, `qa-targets.json` tolerances, masks or checks to make a failure disappear. Changing them needs the designer's approval and an entry in `qa/QA_LOG.md`.

## Inputs

- Scope from the arguments. Default: all pages.
- `design/qa-targets.json`, `design/reference/`, `design/HANDOFF.md` (§12 and the values), the history in `qa/QA_LOG.md`.

## Preconditions

1. References exist for the scope: `design/reference/{page}--{viewport}.png`. If missing and the design source is HTML, run `npm run qa:references`. Otherwise ask the designer for exports.
2. The Playwright browser is installed. If not, run `npm run qa:install` once.
3. Tolerances are calibrated: `qa/QA_LOG.md` has a "Calibration" entry. If not, run calibration first.

## Calibrate (first run, or `calibrate`)

1. Pick the simplest section that is implemented and that the designer considers correct, for example a plain text section.
2. Run `npm run qa:calibrate -- --grep "<page-id>/<section-id>"`. Calibration mode sets the allowed difference to zero, so `summary.md` shows the exact diff ratio of every comparison. Record the ratios at every viewport. That is the noise floor of this setup, which depends on the design tool, font rendering and the operating system.
3. Propose `maxDiffRatio` at about 1.5× the noise floor, and at least 0.01. Write it to `qa-targets.json` only after the designer agrees. Log it under "Calibration".

## Correction loop

1. **Run.** `npm run qa -- --grep "<page-id>/"` for a page, `--grep "<page-id>/<section-id>"` for one section, plus `--project=fidelity-<viewport-id>` for one viewport. No `--grep` runs everything. Test titles are `{page}/{section}`, `{page}/page` (full page) and `{page}/checks` (style checks).
2. **Read** `qa/results/summary.md`. It lists every comparison, worst first: status, diff ratio, section height difference, failed style checks and image paths. PASS rows show no ratio, because Playwright measures only comparisons that exceed the tolerance; the exact ratios of passing sections come from calibration mode.
3. **Look.** For each DIFF, open its diff, actual and expected images. Name each discrepancy concretely: the element, the property, the direction and the approximate size.
4. **Measure before fixing.** Run `npm run qa:inspect -- --url <route> --viewport <id> --selector "<css selector>"` on the build. Compare it with the HANDOFF value, and for HTML designs with the same selector on the design (`--source <page-id>`). Write down expected, actual and the difference.
5. **Classify** each discrepancy:
   - **A, implementation error:** fix it.
   - **B, token error:** fix `tokens.css`. It affects many places, so re-run all pages afterwards.
   - **C, spec gap or contradiction:** ask the designer and record it. Don't guess.
   - **D, rendering noise** (antialiasing, subpixel text, image compression, font hinting): accept it and note it.
   - **E, asset or content difference** (wrong crop, wrong copy, missing image): fix it, or flag it if the asset is missing.
6. **Fix** the cause at the right level: token, then component, then page. One cause per iteration. Never nudge with magic numbers to make pixels match. Find the real value.
7. **Re-run** the same scope and compare the numbers before and after. Keep a change only if it improves the target and doesn't make another comparison worse.
8. **Stop rule per section:** PASS within tolerance, or three iterations without improvement. Then escalate to the user with images, measurements and your hypothesis.

## Responsive and accessibility sweep

1. Run `npm run qa:smoke`. It covers console errors, failed requests, horizontal overflow at each sweep width (320–1920), broken images, missing alt attributes and axe WCAG 2.2 AA violations.
2. For widths without a reference (e.g. 768, 1024), capture `npm run qa:inspect -- --url <route> --viewport-width <w> --screenshot qa/results/<page>-<w>.png` and check for breakage: overlaps, clipped text, awkward wrapping. Without a reference you are checking that nothing breaks, not that it matches.
3. Report axe colour-contrast or target-size failures to the designer. They are design decisions. Accepted exceptions go into `qa-targets.json` → `a11yExceptions`, with a reason and an approver.

## Log and report

1. Add an entry to `qa/QA_LOG.md` using the template in `docs/visual-qa.md`: date, commit, scope, a before/after table, discrepancies with their class, accepted noise, open items, manual checks.
2. Report to the user: a status table per page, section and viewport, with numbers; what changed; what needs their decision; and `npm run qa:report` to open the visual report (it has a diff slider).

## Approve (designer sign-off)

Only after the designer explicitly approves:
1. Run `npm run qa:approve`. It writes regression baselines of the approved build to `qa/baselines/`.
2. Add a QA_LOG entry "Approved", with the approver and the date.
3. Commit the baselines and the log.

From then on, `npm run qa:regression` detects unintended visual changes.

## Quality checks

- [ ] Every claim in the report is backed by `summary.md` numbers or measurement output.
- [ ] The viewports covered are listed, and so are the ones not covered.
- [ ] References, tolerances, masks and checks are unchanged, or the designer approved the change and it is logged.
- [ ] After any token change, a full `npm run qa` ran with no new failures.
- [ ] The QA_LOG entry is written.
