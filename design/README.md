# design/

Design inputs for this project. Project-owned: framework updates never touch this folder.

| Path | Content | Created by |
|---|---|---|
| `HANDOFF.md` | The implementation spec (template: `.claude/skills/design-handoff/handoff-template.md`) | `/design-handoff` |
| `qa-targets.json` | Viewports, sections, tolerances and checks for QA (format: `docs/visual-qa.md` §4) | `/design-handoff` |
| `source/` | The approved design export. HTML/CSS preferred, with its local assets | Designer |
| `reference/` | Approved full-page screenshots, one per page and viewport | Designer, or `npm run qa:references` |
| `assets/` | Inbox for supplied assets (images, logos, icons, fonts). `/build-page` moves them to their final place | Designer |

## Naming

- Page and section ids: kebab-case, as in HANDOFF §2 and §5 (`home`, `case-study`, `hero`, `client-logos`).
- References: `{page-id}--{viewport-id}.png`, e.g. `home--mobile.png`, `home--desktop.png`.
- Reference width = viewport width (1x). 2x or 3x exports are downscaled automatically. Any other width is rejected.
- Assets: keep the original file names. HANDOFF §8 maps each one to its destination.

## Rules

- Everything here is the approved state. Change it only together with a handoff version and a Change log entry.
- References are never edited to make QA pass.
- Large source files (PSD, AI, video masters) don't belong in the repository. Keep them in the design archive.
