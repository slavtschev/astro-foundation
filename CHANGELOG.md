# Changelog

Framework versions of Astro Foundation. Projects record the version they follow in `package.json` → `foundation.version`.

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
