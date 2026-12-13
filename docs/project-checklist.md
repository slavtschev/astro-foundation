# Project checklist

One copy per project. Tick as you go, or ask Claude Code to report the status.

## Setup
- [ ] New repository created from the template on GitHub (Use this template), cloned
- [ ] `/new-project` run: identity, integrations, `PROJECT.md`, first commit
- [ ] Pushed to GitHub. Netlify project imported from the repository
- [ ] Environment variables set in Netlify (if any). Form detection enabled (if forms)

## Design handoff
- [ ] Design approved (version and date recorded)
- [ ] Design export in `design/source/`, assets and fonts in `design/assets/`, licences checked
- [ ] `/design-handoff` run, giving `design/HANDOFF.md` and `design/qa-targets.json`
- [ ] References in `design/reference/` (`npm run qa:references` for HTML designs), checked visually
- [ ] Open questions answered. No blocking questions left. Handoff status: approved

## Build
- [ ] `/build-page foundation`: fonts, tokens, text styles, header and footer. `/dev/tokens` matches HANDOFF §3
- [ ] `/build-page <page>` for every page in HANDOFF §2
- [ ] SEO title, description and OG image per page
- [ ] Forms, CMS content and interactions per HANDOFF §9–§11

## QA
- [ ] Calibration logged in `qa/QA_LOG.md`
- [ ] `/visual-qa`: every section PASS at every viewport, or the differences are accepted by the designer and logged
- [ ] `npm run qa:smoke` passes. Accessibility exceptions approved and listed
- [ ] Manual checks done: states, menu, animations, iOS Safari, Android, forms on a deploy preview
- [ ] Designer sign-off. `npm run qa:approve`. Baselines committed

## Release
- [ ] `/pre-deploy`: no FAIL items, USER items confirmed
- [ ] Pull request → deploy preview checked → merged to `main`

## Launch (first public release)
- [ ] `/pre-deploy launch`: `site.url` is the production domain, `site.indexable: true`
- [ ] Custom domain and HTTPS in Netlify. Redirects from an old site, if any
- [ ] Privacy notice and consent (forms, analytics) as agreed
- [ ] After launch: `robots.txt` and `sitemap-index.xml` on the live domain, a test form submission received

## After the project
- [ ] Framework findings in `FRAMEWORK_FEEDBACK.md` ported to the template (`maintaining.md` §2)
