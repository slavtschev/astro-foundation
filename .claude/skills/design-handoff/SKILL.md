---
name: design-handoff
description: Turn an approved website design (HTML/CSS export, Figma file or screenshots) into the structured design/HANDOFF.md specification and design/qa-targets.json used by the Astro Foundation workflow. Covers tokens, grid, sections, components, assets, interactions, responsive rules and measurable visual acceptance criteria. Use when a design is approved and needs a technical handoff for Claude Code, or when a handoff must be updated after design changes.
---

# Design handoff

Turn an approved design into a measurable implementation spec. The handoff describes the design. It never redesigns it.

## Principles

- **Source of truth:** the approved design and the supplied assets. Not your taste, not common practice.
- **Measurable:** every value has a unit (px for sizes, hex for colours, ms for durations) and a viewport.
- **Provenance on every value:**
  - `[exact]`: read from design code or the design file.
  - `[measured]`: measured from an image, ±2px.
  - `[assumed]`: not in the design. Never implemented silently. Always listed in Open questions.
- **No invention:** missing states, breakpoints, animations or copy become open questions, not proposals.
- **Observations, not changes:** if you notice a problem (failing contrast, inconsistent spacing, tiny tap targets), list it under "Observations for the designer". Keep the design's values.

## Where you are running

- **Claude Code, inside an Astro Foundation repo** (`package.json` has a `foundation` field and `design/` exists): use the repo tools in steps 2 and 11, and write the files into `design/`.
- **Claude chat or anywhere else:** read the design source directly: the HTML/CSS of the design, attached files, or images. Deliver `HANDOFF.md` and `qa-targets.json` as downloadable **files** (Markdown and JSON, not documents), because they go into the repo's `design/` folder. Skip the steps marked [Claude Code] and tell the designer to run `npm run qa:references` in Claude Code afterwards.

## Inputs

- The approved design: an HTML/CSS export (preferred), a Figma file (through the Figma connector when available), or PNG/PDF exports per page and viewport.
- Supplied assets: logos, images, icons, font files, with licence information.
- Designer notes: interactions, CMS needs, forms, SEO copy.
- The existing `design/HANDOFF.md` when updating.

If it is unclear which version is approved, ask before extracting anything.

## Procedure

1. **Inventory.** List the sources, pages, design viewports (artboard width and the frame height used for viewport units), assets and notes. Fill in the meta block of `handoff-template.md`.
2. **Extract values** from each source:
   - HTML/CSS: declared and computed values are `[exact]`. [Claude Code] For each page and artboard, run `npm run qa:inspect -- --file design/source/<file>.html --viewport-width <artboard width> --viewport-height <frame height> --inventory`. It returns computed text styles, colours, radii, shadows, images and top-level section boxes. Add `--selector "<css>"` for details. Once `qa-targets.json` exists, `--source <page-id> --viewport <id>` does the same.
   - Figma: read variables, styles and layout values through the Figma tools. They are `[exact]`.
   - Images: measure carefully and mark `[measured]`. Sample colours from flat areas, never from gradients or antialiased edges.
3. **Tokens (§3).** Group the extracted values into tokens with the naming grammar in `docs/design-tokens.md` (summary below). Include only values that occur in the design. Pair the mobile and desktop values of the same role. Never round to a "nicer" scale.
4. **Grid and layout (§4):** design viewports, breakpoints (only if designed or stated by the designer), container width, page margins, columns, gutters.
5. **Pages and sections (§2, §5).** Give every page and section a kebab-case id that is unique within its page. `page` and `checks` are reserved. These ids become `data-section` attributes, QA test names and reference crop names. Copy text verbatim.
6. **Components (§6).** Only repeated or interactive elements. Record the states that are designed. Undesigned states (hover, focus, error) become open questions.
7. **Typography and spacing rules (§7):** element-to-text-style mapping, link styles, rhythm, wrapping, and behaviour between artboards.
8. **Assets (§8):** every asset with its source file, size, destination path and alt text (or `TODO(content)`). Flag missing, low-resolution or unlicensed assets.
9. **Interactions (§9), responsive behaviour (§10), technical requirements (§11).**
10. **Visual acceptance (§12) and `qa-targets.json`** (format in `qa-targets.example.json`):
    - Viewports must match §4 exactly.
    - Start tolerances at `pixelThreshold 0.2`, `maxDiffRatio 0.02`, `sizePx 2`, `stylePx 1`. They are calibrated later.
    - For HTML sources give a `sourceSelector` for each section. For image sources give a `box` (`y`, `height`) for each section and viewport.
    - Write 3–8 `checks` per page for key elements: h1 and body text metrics, the left edge of content (`box.x`), section padding, primary button size.
11. **[Claude Code] References.** Image exports go into `design/reference/` as `{page}--{viewport}.png`, exported at 1x the artboard width. For HTML sources run `npm run qa:references`: it captures the PNGs and fills in the section boxes. Open every reference image and confirm that it shows the approved design.
12. **Open questions.** List every `[assumed]` value and every gap, mark which ones block building, and add the observations.
13. **Self-review** against the quality checks below, then deliver.

## Token grammar (summary)

`--color-{role}` · `--palette-{name}-{step}` (only if the design has a palette) · `--font-{role}` · `--text-{style}-{size|leading|tracking|weight|family|transform}` · `--space-{step}` and `--space-{role}` · `--container-{name}`, `--page-margin`, `--grid-columns`, `--grid-gutter` · `--bp-{name}` · `--radius-{name}` · `--border-{name}` · `--shadow-{name}` · `--duration-{name}`, `--ease-{name}` · `--z-{name}`.

Contract tokens that every project defines: `--color-bg`, `--color-text`, `--color-focus`, `--font-body`, `--text-body-size`, `--text-body-leading`, `--container-max`, `--page-margin`, `--grid-columns`, `--grid-gutter`. If the design has no focus style, `--color-focus` is an open question.

## Outputs

- `design/HANDOFF.md`, built from [handoff-template.md](handoff-template.md). Keep the section numbers. Write "None" rather than deleting an empty section.
- `design/qa-targets.json`, valid JSON following [qa-targets.example.json](qa-targets.example.json).
- [Claude Code] `design/reference/*.png`.
- A short summary: pages, sections, tokens, the open questions (blocking first), missing assets.

## Quality checks

- [ ] Every value has a unit, a viewport where relevant, and a provenance tag. No "approx" or "~".
- [ ] Every page in §2 has §5 sections, and every section has an entry in `qa-targets.json`. Ids are unique and kebab-case.
- [ ] Every token used in §5–§7 is defined in §3. No token exists without a design value.
- [ ] Copy is verbatim, including punctuation and capitalisation.
- [ ] Every asset referenced in §5/§6 is in §8, and missing files are flagged.
- [ ] `qa-targets.json` parses, and its ids, paths and viewports match §2, §4 and §12.
- [ ] No invented states, animations, breakpoints or content. Gaps are listed in Open questions.
- [ ] No visual changes recommended inside the spec. Observations are listed separately.
