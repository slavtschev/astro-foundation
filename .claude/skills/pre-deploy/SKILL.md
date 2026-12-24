---
name: pre-deploy
description: Check whether the Astro site is ready for a production release or launch on Netlify. Covers a clean install, type check, build, metadata and SEO, links and assets, responsiveness, accessibility, visual approval and regression status, environment variables, Netlify configuration and the rules in EVIDENCE.md. Writes a pass/fail readiness report and never deploys. Use before merging a release to production, before launch, or when asked whether the site is ready.
argument-hint: "[launch]"
---

# /pre-deploy

Prove readiness with evidence. Never deploy. Never change Netlify settings or environment variables. Arguments: `$ARGUMENTS` (`launch` adds the first-launch checks).

## Inputs

- The repository on the branch to be released.
- `PROJECT.md` (profile, integrations, decisions), `EVIDENCE.md`, `design/HANDOFF.md` §11 (SEO, forms, CMS, performance), `qa/QA_LOG.md`.
- Mode: release (default) or `launch`.

## Procedure

Record each item as **PASS**, **FAIL** (with evidence and a fix) or **USER** (needs the user's confirmation or a manual action).

1. **Repository state.** `git status` is clean. Report the branch and whether it is up to date with `main`. Report only; don't change anything.
2. **Clean install and checks.** Run `npm ci`, then `npm run verify:release`: `astro check`, the style lint, the build and the strict `check-dist` audit, where leftover `TODO(…)` markers, unconfirmed content and old addresses that lead nowhere are errors. If `studio/` exists, also run `npm run check:studio`. Read the full output.
3. **Runtime checks.** Run `npm run qa:smoke`: console errors, failed requests, the overflow sweep, broken images, alt attributes, and axe violations not listed in `a11yExceptions`.
4. **Visual status.**
   - Every page in HANDOFF §2 has an "Approved" entry in `qa/QA_LOG.md`. List the pages without one.
   - If `qa/baselines/` contains baseline images, run `npm run qa:regression`. Explain any difference. Never update baselines here.
5. **Metadata** (from the `check-dist` output and the `dist/` HTML):
   - titles present and unique;
   - descriptions present (about 50–160 characters);
   - canonical URLs absolute, on the production origin;
   - `og:image` absolute and the file exists (1200×630 recommended);
   - `lang` set; favicons present; a custom `404.html`;
   - `sitemap-index.xml` and `robots.txt` consistent with `site.indexable`.
6. **Content.**
   - No `TODO(project)`, `TODO(spec)` or `TODO(content)` markers.
   - No lorem ipsum, no `href="#"` placeholders, no test email addresses.
   - Contact details match the handoff.
   - A privacy notice exists if the site has forms or analytics (EU sites).
7. **Assets and performance.**
   - Images in `dist/` larger than 500 KB are flagged.
   - Font files and weights match HANDOFF §3.2.
   - JS shipped per page is listed.
   - The LCP image of each page has `priority`.
   - `npm run qa:speed` passes. Report the slowest page and its scores.
8. **Environment variables.** List every variable from the `env.schema` in `astro.config.ts` and from `.env.example`, with required/optional, context (server or client) and access (public or secret). Ask the user to confirm each is set in Netlify for production and deploy previews: **USER**. Never read `.env` files and never print values.
9. **Netlify configuration.**
   - `netlify.toml` builds with `npm run build` and publishes `dist`.
   - `.nvmrc` sets the Node.js version.
   - Headers and `public/_redirects` are correct.
   - If forms exist, form detection is enabled in the Netlify UI: **USER**.
   - The Netlify adapter is present if and only if some route opts out of prerendering.
   - If Sanity is used, a build hook and a Sanity webhook exist, and a failed deploy alerts a named person: **USER**.
10. **Rules.** Read `EVIDENCE.md` and `docs/rules/`.
    - In release mode, rules due by **verify** must be proved. In `launch` mode, rules due by **launch** as well.
    - A rule still open is **FAIL** if a script proves it, and **USER** if a person does.
    - An exception counts as **PASS** only with a reason and the name of the person who accepted it. Never write an exception or a proof yourself, except for a script you ran in this session.
11. **Launch only (`launch`).**
    - `site.url` is the production domain, and `site.launchedOn` is still `null`.
    - Every profile question in `PROJECT.md` has an answer. None says "open".
    - Ask before switching `site.indexable` to `true`. After switching, rebuild and re-run `check-dist`. The build stops if anything is unconfirmed, and that is intended.
    - The custom domain and HTTPS are configured in Netlify: **USER**.
    - If there was an old site, `old-addresses.txt` lists its pages, and `check-dist` finds a destination for each.
    - Analytics and consent work as agreed: **USER**.
    - Tell the user about the second step. Once the live domain is checked, `site.launchedOn` is set to that date in a small follow-up change. Until then, one unconfirmed entry stops every update.
12. **Report.**
    - Write `qa/results/pre-deploy.md`.
    - In chat, show blocking FAIL items first, then USER items, then a count of PASS items.
    - End with the exact next steps: open a PR → check the Netlify deploy preview → merge to `main` → Netlify deploys to production.

## Outputs

- `qa/results/pre-deploy.md`, the readiness report.
- A chat summary with a clear verdict: **ready**, **ready after the user confirms the USER items**, or **not ready** (with the blocking items).

## Quality checks

- [ ] Nothing was deployed. No Netlify setting, environment variable or secret was touched.
- [ ] Every PASS has evidence: command output, a file or a count.
- [ ] Every rule that is due has a proof, an accepted exception or a line in the report.
- [ ] Automated results and items the user must confirm are kept separate.
- [ ] Regression baselines and references are unchanged.
