# Astro Foundation

## About this template

A reusable engineering foundation for websites designed in Claude and built with Claude Code, on Astro 7, TypeScript and plain CSS, deployed on Netlify, with optional Sanity. This is version 1.1.0. It standardises setup, implementation conventions, visual QA and deployment checks. It contains **no visual design**: every site keeps its own identity, layout, typography and interactions.

> Reuse the engineering, not the design.

*`/new-project` replaces this section with the project's own introduction.*

## Workflow

1. **Design** the site in Claude until it is approved.
2. **Handoff:** `/design-handoff` turns the design into `design/HANDOFF.md` and `design/qa-targets.json`, which hold measurable values, ids and acceptance criteria.
3. **Build:** `/build-page foundation`, then `/build-page <page>` for each page.
4. **Verify:** `/visual-qa` compares the build with the references, fixes discrepancies and logs the numbers.
5. **Ship:** `/pre-deploy` checks readiness. Pull request → Netlify deploy preview → merge → production.

## Requirements

- Node.js 24 (see `.nvmrc`), npm, Git
- GitHub and Netlify accounts. Sanity only if a project uses it
- Claude Code (and Claude chat for design and handoff)

## Start a new website

1. On GitHub, create a new repository from this template (**Use this template**) and clone it.
2. Open Claude Code in the folder and run `/new-project`.
3. Push. In Netlify, import the repository (the build settings come from `netlify.toml`).
4. Put the approved design in `design/` and run `/design-handoff`, or add the handoff files made in Claude chat.
5. Follow `docs/project-checklist.md`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server. The tokens preview is at `/dev/tokens` |
| `npm run build` | Type check and production build (what Netlify runs) |
| `npm run check` | Type check and token/style lint |
| `npm run verify` | check + build + `dist/` audit |
| `npm run fluid -- 40 72` | `clamp()` for a value that differs between design viewports |
| `npm run qa` | Build and compare with the design → `qa/results/summary.md` |
| `npm run qa:smoke` | Build and check every route for console errors, overflow, accessibility, images |
| `npm run qa:speed` | Build and run Lighthouse on every route → `qa/results/speed.md` |
| `npm run qa:demo` | Prove the editing rules on a small demo site |
| `npm run check:studio` | Check the Studio's content model for help texts and limits |
| `npm run qa:report` | Open the visual report |
| `npm run qa:references` | Capture reference screenshots from an HTML design |
| `npm run qa:inspect -- --url / --selector h1` | Measure elements, capture screenshots |
| `npm run qa:approve` | After designer sign-off: save regression baselines |
| `npm run qa:regression` | Detect visual changes against the approved state |

## Repository map

| Path | Purpose |
|---|---|
| `CLAUDE.md`, `PROJECT.md` | Rules for Claude Code, and this project's facts and decisions |
| `EVIDENCE.md` | The rules that apply to this project, and their proof |
| `.claude/skills/` | The five skills |
| `design/` | Design inputs: handoff, QA targets, source, references, assets |
| `src/styles/tokens.css` | The project's design tokens |
| `src/components/sections/`, `ui/` | The project's components |
| `src/layouts/`, `src/components/core/`, `src/lib/`, `src/scripts/` | Framework foundations: layout, SEO, helpers |
| `qa/` | Playwright QA system, the QA log and baselines |
| `extras/sanity/`, `studio/` | Optional Sanity module and Studio starter, and the project's own Studio |
| `docs/` | Documentation |

## Documentation

| Document | Topic |
|---|---|
| `docs/rules/` | What must be true about a finished site, and how to prove it |
| `docs/architecture.md` | Structure, decisions, how the pieces fit |
| `docs/design-handoff.md` | From approved design to handoff |
| `docs/design-tokens.md` | Token grammar, units, fluid values |
| `docs/responsive.md` | Responsive rules and testing |
| `docs/components-and-patterns.md` | Layouts, SEO, images, fonts, navigation, forms |
| `docs/visual-qa.md` | The QA procedure |
| `docs/netlify.md` | Deployment, contexts, on-demand rendering |
| `docs/sanity.md` | Optional CMS |
| `docs/maintaining.md` | Versions, updates, improving the framework |
| `docs/project-checklist.md` | Per-project checklist |
