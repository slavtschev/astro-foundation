# Design handoff — procedure

How an approved design becomes `design/HANDOFF.md` and `design/qa-targets.json`, the two files that drive building and QA.

- Template: `.claude/skills/design-handoff/handoff-template.md`
- QA targets format: `.claude/skills/design-handoff/qa-targets.example.json` (fields explained in `visual-qa.md`)
- Skill: `/design-handoff`. The same skill works in Claude chat and in Claude Code.

## 1. When

- A design (or a set of pages) is approved and is about to be built.
- An approved design changes. Update the handoff; never patch the code directly from a new screenshot.

## 2. Prepare the inputs

| Input | Rule |
|---|---|
| Design source | HTML/CSS export preferred. It gives exact values and lets QA capture references automatically. Figma works through the Figma connector. PNG/PDF works, but values are measured (±2px). |
| Design viewports | One artboard per viewport, typically mobile 390 and desktop 1440. Also state the frame height (e.g. 844 and 900) when the design uses viewport-height units. |
| Breakpoints | State where the layout switches (e.g. "desktop layout from 1024px"). Unstated breakpoints become open questions. |
| States | Design hover, focus and error states for interactive elements, or decide to leave them for later. |
| Reference images | Full-page PNG per page and viewport, at 1x (width = artboard width), named `{page-id}--{viewport-id}.png`. Not needed for HTML sources: `npm run qa:references` captures them. |
| Assets | Original files (SVG for logos and icons; the largest available raster images), with licence information. |
| Fonts | Webfont files (woff2) and their licence. For open fonts, the family name is enough. |
| Content model | For content a client edits: every field with its limit, and the shortest and the longest real entry. Draw the design with both (`docs/rules/editing.md`, EDIT-3). |
| Notes | Interactions, CMS needs, forms (fields, messages, where submissions go), SEO titles and descriptions. |

### Designing in Claude, for exact handoffs

- Ask for the design HTML to use CSS custom properties for colours, type and spacing. They map almost one-to-one onto tokens.
- Use a small, consistent set of text styles and spacing values. Every one-off value becomes a token or a question.
- Structure each page as top-level `<section>` elements, one per design section, in order.
- Keep real copy in the design. Placeholder text becomes `TODO(content)`.

## 3. Option A — in Claude chat (where the design is)

1. Add the `design-handoff` skill to Claude (the `design-handoff.skill` package).
2. In the chat with the approved design, ask: *"Use the design-handoff skill to create the handoff for this approved design."* Attach the assets list and your notes.
3. Download `HANDOFF.md` and `qa-targets.json`, and put them in `design/` in the project.
4. Put the design export in `design/source/` and the assets in `design/assets/`.
5. In Claude Code: for HTML sources, run `npm run qa:references`. Otherwise put your PNG exports in `design/reference/`.

## 4. Option B — in Claude Code

1. Put the export in `design/source/`, the assets in `design/assets/`, and image references (if any) in `design/reference/`.
2. Run `/design-handoff`. Claude Code extracts values with `npm run qa:inspect -- --inventory`, writes both files and captures references.

## 5. Review and approve (designer)

- [ ] The page and section list matches the design, and the section ids make sense to you.
- [ ] Token values match your design system. Nothing was "rounded".
- [ ] Every `[assumed]` value is listed in Open questions. Answer them in the Answer column.
- [ ] Observations for the designer: decide on each one. Changes go into the design first, then into the handoff.
- [ ] The reference images show the approved state.
- [ ] Set `Status: approved` and the approval date in the meta table. Commit `design/`.

Building starts when there are no unanswered blocking questions.

## 6. Updating a handoff after design changes

1. Update the design first, then ask Claude to update the handoff. Increase the handoff version and add a Change log row naming the affected sections.
2. Refresh the references: run `npm run qa:references`, or replace the PNGs.
3. Run `/build-page <page> <changed-sections>`, then `/visual-qa <page>`.
4. Once the result is approved, run `npm run qa:approve` to refresh the regression baselines.

## 7. What the handoff never contains

- Visual "improvements", alternative proposals or best-practice changes. Those go under Observations for the designer.
- Values that are not in the design. They become `[assumed]` and open questions.
- Implementation code. The handoff says what, the framework says how.
