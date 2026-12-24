# Changelog

Framework versions of Astro Foundation. Projects record the version they follow in `package.json` → `foundation.version`.

## 1.1.0 — 2026-12-24

A client can edit their own site safely, and the repository can prove it.

### Added

- **Rules:** `docs/rules/` with ten editing rules, a project profile in `PROJECT.md`, and `EVIDENCE.md` with the proof. `/new-project` and `/pre-deploy` use them.
- **Unconfirmed content (EDIT-4):** `publishable()` and `unconfirmed()` in `src/lib/content.ts`, `site.launchedOn`, and a `check-dist` test.
- **Old addresses (EDIT-8):** renamed and removed pages redirect without any manual work (`scripts/addresses.mjs`, `pageId` on the layouts). `old-addresses.txt` for a site that is being replaced.
- **Speed test:** `npm run qa:speed`, with floors in `design/qa-targets.json`.
- **Studio starter (EDIT-1, EDIT-2):** `extras/sanity/studio/`, and `npm run check:studio`.
- **Demo test:** `npm run qa:demo`, ten cases that need no account.

### Upgrade from 1.0.0

Nothing changes for a site that uses none of the new features. All new fields are optional.

1. Replace the framework-owned paths, and copy the new files in `scripts/`, `qa/`, `docs/rules/`, `extras/sanity/studio/` and `src/lib/content.ts`.
2. `package.json`: add the scripts `check:studio`, `qa:speed` and `qa:demo`, and the dev dependency `lighthouse`.
3. `astro.config.ts`: import `addresses` from `./scripts/addresses.mjs` and add `addresses(site)` to the integrations.
4. `tsconfig.json`: add `studio` to `exclude`. Also merge `.prettierignore`, `.gitignore` and `.env.example`.
5. **A site that is already live** sets `launchedOn` in `src/site.config.ts` to its launch date before the first v1.1.0 build. Otherwise that build runs in `launch` mode, and one unconfirmed entry stops it. The first build finds no address list and starts one.
6. Run `/new-project profile`. It adds the profile and `EVIDENCE.md`.
7. Run `npm run verify`, `npm run qa:smoke` and `npm run qa:demo`.
8. If you use `design-handoff` in Claude chat, package it again (`docs/maintaining.md` §5): its template changed.

### Installed versions

| Package | Version |
|---|---|
| `astro` | 7.5.1 |
| `@astrojs/sitemap` | 3.7.8 |
| `@astrojs/check` | 0.9.12 |
| `typescript` | 6.0.3 |
| `@playwright/test` | 1.66.0 (Chromium headless shell build 1259) |
| `@axe-core/playwright` | 4.14.1 |
| `lighthouse` | 13.9.1 (new) |
| `sharp` | 0.35.6 |
| `prettier` | 3.10.2 |
| `prettier-plugin-astro` | 1.1.2 |

Studio starter, with its own lockfile: `sanity` 7.1.0, `react` and `react-dom` 19.3.1, `styled-components` 6.7.0, `typescript` 6.0.3, `@types/node` 24.19.5.

Runtime: Node.js 24 (`.nvmrc`), built and verified on 24.24.0.

Deviations from the brief: `docs/architecture.md` §15.

## 1.0.0 — 2026-12-13

Initial release, built from the implementation handoff (`docs/history/implementation-handoff-v1.md`).

### Installed versions

| Package | Version |
|---|---|
| `astro` | 7.5.1 |
| `@astrojs/sitemap` | 3.7.8 |
| `@astrojs/check` | 0.9.12 |
| `typescript` | 6.0.3 |
| `@playwright/test` | 1.66.0 (Chromium headless shell build 1259) |
| `@axe-core/playwright` | 4.14.1 |
| `sharp` | 0.35.6 |
| `prettier` | 3.10.2 |
| `prettier-plugin-astro` | 1.1.2 |

Opt-in, not installed by default; checked with `astro check` in the build (V11): `@sanity/client` 8.18.0, `@sanity/image-url` 2.2.0, `astro-portabletext` 1.0.1, `groq` 7.0.0. On-demand rendering: `@astrojs/netlify` 8.x (8.2.15 at release).

Runtime: Node.js 24 (`.nvmrc`), built and verified on 24.24.0.

### Highlights

- Static Astro 7 site with a neutral starting point: token contract, cascade layers, base and page layouts, SEO with JSON-LD and generated OG images, the Fonts API and the image pipeline.
- Functional helpers without styling: `disclosure.ts` (menus, toggles) and `form.ts` (validation, Netlify Forms).
- Tooling: `npm run fluid` for fluid values, `lint-styles` for the token rules, `check-dist` for the build audit, and a dev-only `/dev/tokens` preview.
- Playwright QA: fidelity per section against design references, style checks, calibration, smoke (console, requests, overflow sweep, images, axe WCAG 2.2 AA), regression baselines, `inspect`, `references` and a self-test that proves the QA catches seeded differences.
- Opt-in Sanity module in `extras/sanity`.
- Claude Code layer: `CLAUDE.md`, the docs and five skills, checked end to end in a dry run.

Implementation notes and every deviation from the handoff: `docs/architecture.md` → "Implementation notes (v1.0.0)".
