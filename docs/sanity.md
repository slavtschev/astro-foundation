# Sanity (optional CMS)

The base project works without Sanity. Enable it only when a client edits content themselves, or when content is large and structured.

## 1. How it fits

- Content is fetched with GROQ at **build time**. Pages stay static.
- Publishing in Sanity triggers a Netlify build hook, and the site rebuilds (`netlify.md` §6).
- Sanity Studio is a separate app, in a `studio/` folder or its own repository, deployed by the user with `npx sanity deploy`. The website doesn't bundle React or the Studio.
- The module uses `@sanity/client`, `@sanity/image-url`, `astro-portabletext` and `groq`. It does **not** use `@sanity/astro`, which declares React, the Sanity Studio package and styled-components as required peers that npm installs. Switch to `@sanity/astro` only if you need an embedded Studio or Visual Editing (§8).

## 2. Enable Sanity

`/new-project add sanity` performs these steps. They are also the manual procedure.

1. Install the packages:
   ```bash
   npm install @sanity/client @sanity/image-url astro-portabletext groq
   ```
2. Copy the module into the site:
   - `extras/sanity/src/lib/sanity/` → `src/lib/sanity/`
   - `extras/sanity/src/components/core/SanityImage.astro` and `PortableText.astro` → `src/components/core/`
3. Set `apiVersion` in `src/lib/sanity/client.ts` to today's date (`YYYY-MM-DD`). It pins the API behaviour.
4. Add the variables to `env.schema` in `astro.config.ts`:
   ```ts
   SANITY_PROJECT_ID: envField.string({ context: 'server', access: 'public' }),
   SANITY_DATASET: envField.string({ context: 'server', access: 'public', default: 'production' }),
   SANITY_API_READ_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
   ```
5. Uncomment the Sanity block in `.env.example`.
6. Update `PROJECT.md` → Integrations: `Sanity: yes`.
7. The user creates the Sanity project, puts `SANITY_PROJECT_ID` (and `SANITY_DATASET`) in `.env`, and adds the same variables in Netlify.
8. Run `npm run verify`.

A public dataset needs no token. Use `SANITY_API_READ_TOKEN` only for a private dataset, and never in client code or `PUBLIC_` variables.

## 3. Studio

`/new-project add studio` performs steps 1–3. They are also the manual procedure.

1. Copy the starter: `extras/sanity/studio/` → `studio/`. From then on it's project-owned. Run `npm install` in it.
2. Replace the example types with the project's content model (§4). Write titles and help texts in the editor's language. Update `CONFIRMABLE` in `src/structure.ts` and `singletons` in `sanity.config.ts`.
3. Run `npm run check:studio` in the root. It fails on a field without a help text or a limit, and warns about parallel lists.
4. The user puts `SANITY_STUDIO_PROJECT_ID` in `studio/.env`. It isn't a secret: it ends up in the Studio's public JavaScript, like every `SANITY_STUDIO_` variable.
5. The user logs in (`npx sanity login`) and runs `npm run deploy` in `studio/`. The check runs first. The Studio is served on `*.sanity.studio`.

- `studio/` has its own `package.json`. Netlify builds only the website, and the root type check and Prettier skip the folder.
- Schema files import each other with the `.ts` ending, because Node.js runs them directly for the check.
- CORS origins are needed only for browser-side requests. Build-time fetching needs none.

## 4. Content model

Derive it from real content, before the design: collect the client's actual texts, prices and photos, and model those. The design is then drawn with the shortest and the longest entry (EDIT-3), and HANDOFF §11 maps the fields to sections.

- One document type per repeated entity (project, post, team member), one singleton per global area (site settings, navigation, footer).
- Model meaning, not appearance: `headline`, `intro`, `image`, never `bigTitle` or `leftColumn`.
- Use the page builder pattern (an array of section objects) only when editors really compose pages. A fixed design usually needs fixed fields per page.
- Every field has a help text and a limit (EDIT-2). The limit comes from the longest real entry, with some room.
- Facts that belong together share a row: length and price, name and role. Two parallel lists slip out of step as soon as one entry is missed.
- Every type that holds facts has a `confirmed` switch, off by default (EDIT-4).
- Images: enable `hotspot` so the designed crops and focal points hold. Make `alt` a required field.
- References for relationships, resolved in GROQ with `->`.

## 5. Fetching

Every query for entries asks for `_id` and `confirmed`. Without `confirmed`, `publishable()` treats the entry as unconfirmed.

```ts
// src/lib/sanity/queries.ts
import { defineQuery } from 'groq';
export type Project = { _id: string; confirmed?: boolean | null; slug: string; title: string; intro?: string };
export const PROJECTS_QUERY = defineQuery(`*[_type == "project" && defined(slug.current)] | order(date desc){
  _id, confirmed, title, "slug": slug.current, intro,
  image{ ..., asset->{ _id, metadata { dimensions, lqip } } }
}`);
```

```astro
---
import { fetchQuery } from '../lib/sanity/client';
import { PROJECTS_QUERY, type Project } from '../lib/sanity/queries';
import { publishable, unconfirmed } from '../lib/content';
const projects = publishable(await fetchQuery<Project[]>(PROJECTS_QUERY, {}, 'projects'), (p) => p.title);
---
<ul>{projects.map((project) => <li {...unconfirmed(project)}>{project.title}</li>)}</ul>
```

Dynamic routes: `getStaticPaths()` runs in its own scope, so import queries from `queries.ts` rather than defining constants in the page frontmatter.

```astro
---
// src/pages/work/[slug].astro
import { fetchQuery } from '../../lib/sanity/client';
import { PROJECTS_QUERY, type Project } from '../../lib/sanity/queries';
import { publishable } from '../../lib/content';
import PageLayout from '../../layouts/PageLayout.astro';
export async function getStaticPaths() {
  const projects = publishable(await fetchQuery<Project[]>(PROJECTS_QUERY, {}, 'projects'), (p) => p.title);
  return projects.map((project) => ({ params: { slug: project.slug }, props: { project } }));
}
const { project } = Astro.props;
---
<PageLayout title={project.title} pageId={project._id}>…</PageLayout>
```

`publishable()` belongs in `getStaticPaths()` as well as in the list. Otherwise an unconfirmed entry is missing from the list but still has a page.

- `useCdn: false` and `perspective: 'published'` (set in `client.ts`): builds get fresh, published content.
- A failed query fails the build with the query label in the error. That's intended: no half-empty deploys.

## 6. Images and rich text

```astro
---
import SanityImage from '../components/core/SanityImage.astro';
import PortableText from '../components/core/PortableText.astro';
---
<SanityImage image={project.image} alt={project.image.alt} sizes="(width >= 1024px) 50vw, 100vw" priority />
<PortableText value={project.body} />
```

- `SanityImage` builds `srcset` from Sanity's image CDN (`auto=format`, crop and hotspot respected) and sets `width` and `height` from the asset metadata, so the layout doesn't shift. Query `asset->{ metadata { dimensions } }`.
- Sanity images are served by Sanity's CDN and are not reprocessed by Astro.
- `PortableText` renders blocks with default HTML. Pass `components` for custom block types and marks, styled with the project's text styles.
- QA: compare CMS pages with content that matches the design copy, or mask the dynamic regions (`visual-qa.md` §11).

## 7. Types (optional)

Sanity TypeGen generates TypeScript types from the Studio schema and the `defineQuery` strings. Run it from the Studio and write the output into the site (for example `src/lib/sanity/sanity.types.ts`). Follow the current Sanity TypeGen docs for the configuration file.

## 8. Later: previews and Visual Editing

Live preview and click-to-edit need on-demand rendering (`netlify.md` §7), a viewer token held server-side, and usually `@sanity/astro` with its Visual Editing setup. Plan this as a separate step, and record the decision in `PROJECT.md`.

## 9. Removing Sanity

Delete `src/lib/sanity/`, the two components and the `SANITY_*` entries in `astro.config.ts` and `.env.example`. Uninstall the four packages. Update `PROJECT.md`. Replace the fetched content with static content.
