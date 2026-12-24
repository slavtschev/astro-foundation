# Project checklist

One copy per project. Tick as you go, or ask Claude Code to report the status.

## Setup
- [ ] New repository created from the template on GitHub (Use this template), cloned
- [ ] `/new-project` run: identity, integrations, `PROJECT.md`, first commit
- [ ] Profile in `PROJECT.md`: all eight questions answered, or marked open
- [ ] `EVIDENCE.md` has a row for every rule that applies (`docs/rules/`)
- [ ] If a client edits: what they edit, how often, and the hosting plan are in the offer (EDIT-1, EDIT-7)
- [ ] If there is an old site: its addresses are in `old-addresses.txt`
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
- [ ] CMS: entries go through `publishable()`, pages pass `pageId`, `npm run check:studio` passes

## QA
- [ ] Calibration logged in `qa/QA_LOG.md`
- [ ] `/visual-qa`: every section PASS at every viewport, or the differences are accepted by the designer and logged
- [ ] `npm run qa:smoke` passes. Accessibility exceptions approved and listed
- [ ] `npm run qa:speed` passes. The slowest page is noted
- [ ] Shortest and longest entry checked for each content type, then deleted (EDIT-3)
- [ ] Manual checks done: states, menu, animations, iOS Safari, Android, forms on a deploy preview
- [ ] Designer sign-off. `npm run qa:approve`. Baselines committed

## Release
- [ ] `/pre-deploy`: no FAIL items, USER items confirmed
- [ ] Pull request → deploy preview checked → merged to `main`

## Launch (first public release)
- [ ] `/pre-deploy launch`: `site.url` is the production domain, `site.indexable: true`
- [ ] Custom domain and HTTPS in Netlify. Redirects from an old site, if any
- [ ] Every line in `old-addresses.txt` leads to a page (`check-dist --strict`)
- [ ] A publish by the client goes live, and a broken build alerts the named person (EDIT-6)
- [ ] Privacy notice and consent (forms, analytics) as agreed
- [ ] After launch: `robots.txt` and `sitemap-index.xml` on the live domain, a test form submission received
- [ ] After the live domain is checked: `site.launchedOn` set to that date, in a small follow-up change
- [ ] After that: one test page renamed and one removed, both old addresses opened on the live site (EDIT-8)

## Handover
- [ ] Guide in the client's language, one page per job, with the date of the next technical check
- [ ] The client does every job alone while you watch, and restores an earlier version (EDIT-9)
- [ ] One month after launch: Netlify's usage page checked against the sum in the Profile (EDIT-7)

## End of support
- [ ] Built from a fresh clone, and one change published (EDIT-10)
- [ ] The failed-deploy alert goes to the client. They know the check date and who to ask

## After the project
- [ ] Framework findings in `FRAMEWORK_FEEDBACK.md` ported to the template, with the best texts and checklists (`maintaining.md` §2)
