# Netlify

Static by default. Netlify builds every push: production from `main`, a deploy preview for each pull request.

## 1. First deploy (the user, once per project)

1. Push the repository to GitHub.
2. In Netlify, import the repository as a new project. The build settings come from `netlify.toml` (`npm run build`, publish `dist`). The Node.js version comes from `.nvmrc`.
3. Add the environment variables listed in `.env.example` that the project uses (e.g. Sanity), for production and deploy previews.
4. If the site has forms, enable form detection once in the Netlify UI (Forms → Enable form detection), then redeploy.
5. Add the custom domain and HTTPS at launch.

No Netlify CLI, tokens or credentials are needed in the repository.

## 2. `netlify.toml` (framework-owned)

| Setting | Value | Why |
|---|---|---|
| `build.command` | `npm run build` | Runs `astro check` then `astro build`, so type errors block deploys |
| `build.publish` | `dist` | Astro's static output |
| `/_astro/*` cache | `public, max-age=31536000, immutable` | Hashed CSS, JS, fonts and images never change |
| Security headers | `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` | Safe defaults for static sites. A Content-Security-Policy is project-specific (embeds, analytics) |

Project-specific redirects go in `public/_redirects`, so `netlify.toml` stays framework-owned:

```
/old-about   /about/   301
```

### Generated redirects

Every indexable build writes `dist/addresses.json`, the list of public addresses. A production build reads the list from the live site first, and adds a redirect to `dist/_redirects` for every page that is gone since: to the new address if the page was renamed (matched by `pageId`), to the nearest parent page if it was removed. Your own rules stay first, and Netlify uses the first match.

- If the live list can't be read after launch, the build stops and the current site stays online. Try again.
- After a Netlify rollback, changes made since the restored deploy are missing from the list. Add those redirects by hand in `public/_redirects`.
- The file is public, so it shows old addresses. `noindex` pages are left out of it.
- When this site replaces an old one, list the old addresses in `old-addresses.txt`, one path per line. `check-dist` tests that each one leads to a page. It reads `_redirects` only, not `netlify.toml`.

## 3. Deploy contexts and indexing

| Context | When | Indexing |
|---|---|---|
| `production` | Push to `main` | Only if `site.indexable` is `true` (switched at launch by `/pre-deploy launch`) |
| `deploy-preview` | A pull request | Never. The framework emits `noindex`, and Netlify adds `X-Robots-Tag: noindex` |
| `branch-deploy` | Other branches, if enabled | Never |

Netlify sets `CONTEXT` during the build. The framework reads it through `astro:env` (`CONTEXT` in `astro.config.ts`). Don't set it yourself.

## 4. Environment variables

- Declared in `astro.config.ts` → `env.schema` (type-safe through `astro:env`) and documented in `.env.example`.
- Locally: `.env`, never committed. In Netlify: the project's environment variables, set per context if they differ.
- `context: 'server'` variables are only available at build time (and in on-demand routes). Secrets (`access: 'secret'`) never reach the browser.

## 5. Forms

Netlify detects `<form data-netlify="true">` in the built HTML of prerendered pages. See `components-and-patterns.md` §6 for the markup, and HANDOFF §11 for fields and messages. Submissions are filtered by Akismet. A missing test submission is usually in the Spam list.

## 6. Content updates from Sanity

Static sites rebuild when content changes:
1. In Netlify, create a build hook for the production branch.
2. In Sanity, create a webhook that calls that URL when published documents change.

Both are done by the user in the respective dashboards. The hook URL is a secret: keep it out of the repository.

**What a publish costs.** On the credit-based plans, each production deploy costs 15 credits, and the free plan has 300 a month. That is at most 20 publishes, and traffic uses credits too. Write the sum in `PROJECT.md` → Profile (EDIT-7). Check the current numbers first: <https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/>.

**An alert for a failed deploy (EDIT-6).** A failed build leaves the old site online, so nobody notices. Set up one of these in Netlify under the project's deploy notifications, for the event "Deploy failed":

- an email, on the Pro and Enterprise plans;
- an HTTP POST request to an automation service the client already uses, which then sends the message.

Prove it: break a build on purpose, and let the named person confirm that the alert arrived. Then repair the build.

## 7. On-demand rendering (only when needed)

Use it only for a named need: personalised responses, form handling with your own server code, preview of draft content. Record the reason in `PROJECT.md`.

| Change | How |
|---|---|
| Add the adapter | `npx astro add netlify` (adds `@astrojs/netlify` and the `adapter` in `astro.config.ts`) |
| Choose routes | Keep `output: 'static'` and add `export const prerender = false` to the on-demand routes. Use `output: 'server'` only if most routes are dynamic |
| Secrets | `envField.string({ context: 'server', access: 'secret' })`, read at runtime |
| Images | With the adapter, `<Image>` uses Netlify Image CDN by default. Set `imageCDN: false` in the adapter options to keep build-time optimisation |
| Forms on on-demand routes | They are not detected. Add `public/__forms.html`, a hidden copy of each form with the same field names, and submit with `fetch('/__forms.html', …)` (set `data-endpoint="/__forms.html"` for `form.ts`) |
| Middleware at the edge | Adapter option `middlewareMode: 'edge'` (check the adapter docs) |
| QA | Fidelity and smoke tests run against prerendered pages. Test on-demand routes on a deploy preview |
| `netlify.toml` | Unchanged. The adapter writes the functions during the build |

Check the current `@astrojs/netlify` docs for option names before enabling.

## 8. Troubleshooting

| Problem | Check |
|---|---|
| Build fails on Netlify but not locally | Node version (`.nvmrc`), missing environment variables, `npm ci` with an outdated lockfile |
| Type errors block the deploy | Run `npm run check` locally and fix them. Don't remove `astro check` from the build |
| Form submissions missing | Form detection enabled? Redeployed since? Check the Spam list |
| Site indexed too early | `site.indexable` must stay `false` until launch |
| "Not confirmed yet, so the site can't launch" | Confirm the entries it lists. If the site is already live, set `site.launchedOn` to its launch date |
| "Can't read …/addresses.json" | The live site didn't answer. Check it, then retry the deploy |
