# Components and patterns

How to use the functional foundations. None of these set a visual style. Appearance is always designed per project.

## 1. Page structure

```astro
---
// src/pages/about.astro
import PageLayout from '../layouts/PageLayout.astro';
import AboutHero from '../components/sections/AboutHero.astro';
import heroImage from '../assets/images/about-hero.jpg';
---
<PageLayout title="About" description="Studio, team and approach." image={heroImage}>
  <AboutHero />
</PageLayout>
```

- `BaseLayout` (framework) renders the document: head, SEO, fonts, icons, skip link.
- `PageLayout` (project) adds the header, `<main id="main">` and the footer.
- Each section component's root is `<section data-section="{id}">`, with its content inside `<div class="container">`.

## 2. SEO

`BaseLayout` and `PageLayout` accept every `SEO` prop:

| Prop | Default | Notes |
|---|---|---|
| `title` | `site.defaultTitle` (no template) | With a title: `site.titleTemplate` (`%s · Name`) |
| `description` | `site.description` | Write one per page (HANDOFF §11) |
| `canonical` | current path on `site.url` | Normalised with a trailing slash |
| `image` | `site.ogImage` | An `ImageMetadata` import is rendered at 1200×630 JPG; a string is a `public/` path or a URL |
| `imageAlt` | `site.ogImageAlt` | |
| `type` | `website` | `article` adds the published and modified times |
| `noindex`, `nofollow` | `false` | Also add noindex pages to `site.sitemapExclude` |
| `jsonLd` | none | An object or array, rendered safely as `application/ld+json` |

```astro
<PageLayout
  title="Case study: North Harbour"
  type="article"
  publishedTime="2026-11-02"
  jsonLd={{ '@context': 'https://schema.org', '@type': 'Article', headline: 'Case study: North Harbour' }}
/>
```

Indexing: only production builds of a site with `site.indexable: true` are indexable. Netlify deploy previews and branch deploys always get `noindex, nofollow`. `robots.txt` lists the sitemap only when the site is indexable.

## 3. Images

```astro
---
import { Image, Picture } from 'astro:assets';
import hero from '../../assets/images/hero.jpg';
---
<!-- Content image (constrained layout by default) -->
<Image src={hero} alt="Harbour at dawn" priority />

<!-- Edge to edge -->
<Image src={hero} alt="" layout="full-width" />

<!-- Several formats -->
<Picture src={hero} alt="Harbour at dawn" formats={['avif', 'webp']}
  pictureAttributes={{ class: 'hero-media' }} />
```

- Files in `src/assets/images/` are optimised at build time. Files in `public/` are served as they are.
- `priority` on the LCP image only, usually the first large image on a page.
- Decorative images: `alt=""`.
- For art direction, check the current Astro docs for `<Picture>` media sources, or use a `<picture>` with `<source media>` and `getImage()` results.
- SVG icons and logos: `import Logo from '../../assets/icons/logo.svg'` gives a component (`<Logo />`). Use `fill="currentColor"` in the SVG.

## 4. Fonts

```ts
// src/fonts.config.ts
import { fontProviders } from 'astro/config';
export const fonts = [
  {
    provider: fontProviders.local(),
    name: 'Brand Sans',
    cssVariable: '--ff-brand-sans',
    fallbacks: ['sans-serif'],
    options: {
      variants: [
        { weight: 400, style: 'normal', src: ['./src/assets/fonts/BrandSans-Regular.woff2'] },
        { weight: 600, style: 'normal', src: ['./src/assets/fonts/BrandSans-SemiBold.woff2'] },
      ],
    },
  },
];
```

```ts
// src/site.config.ts (excerpt)
fonts: [{ cssVariable: '--ff-brand-sans', preload: true }],
```

```css
/* src/styles/tokens.css */
--font-body: var(--ff-brand-sans);
```

- Only the weights and styles used in the design (HANDOFF §3.2).
- Preload at most the one or two families used above the fold.
- Files are self-hosted under `/_astro/fonts/`. Never link Google Fonts or other font CDNs: performance, and privacy for EU visitors.
- Check the font licence allows web use (HANDOFF §3.2).

## 5. Navigation

Active state:

```astro
---
import { isActive } from '../../lib/navigation';
const items = [{ label: 'Work', href: '/work/' }, { label: 'About', href: '/about/' }];
---
<nav aria-label="Main">
  <ul role="list">
    {items.map((item) => (
      <li><a href={item.href} aria-current={isActive(item.href, Astro.url) ? 'page' : undefined}>{item.label}</a></li>
    ))}
  </ul>
</nav>
```

Mobile menu with `disclosure.ts`:

```astro
<button type="button" data-disclosure aria-controls="site-menu" aria-expanded="false"
  data-close-at="(width >= 1024px)" data-lock-scroll>
  Menu
</button>
<div id="site-menu" class="menu-panel">
  <!-- nav from above -->
</div>

<script>import '../../scripts/disclosure';</script>
```

- The panel is rendered open. The script closes it on load wherever the toggle button is visible, so the navigation still works without JS.
- Styling hooks: `[data-state="open"]` on the button and the panel, and `html[data-scroll-locked]`.
- Desktop: hide the button and show the panel with a media query (`--bp-*`). `data-close-at` resets the state when crossing the breakpoint.
- Accordions: native `<details>`/`<summary>`. Modals: native `<dialog>` with `showModal()`.

## 6. Forms (Netlify Forms)

```astro
<form name="contact" method="POST" action="/thanks" data-netlify="true"
  netlify-honeypot="bot-field" data-enhance>
  <input type="hidden" name="form-name" value="contact" />
  <p hidden><label>Don't fill this out: <input name="bot-field" /></label></p>

  <label for="contact-email">Email</label>
  <input id="contact-email" name="email" type="email" required autocomplete="email"
    data-msg-required="Please enter your email."
    data-msg-type="Please enter a valid email address." />
  <p id="contact-email-error" class="field-error"></p>

  <button type="submit">Send</button>

  <div data-form-success hidden role="status" tabindex="-1">Thanks, we'll reply within two days.</div>
  <div data-form-error hidden role="alert">Something went wrong. Please try again.</div>
</form>

<script>import '../../scripts/form';</script>
```

- Every message text comes from HANDOFF §11, verbatim.
- `name` is unique per site. `action` is an extensionless success page that exists (`src/pages/thanks.astro`, `noindex`).
- With JS, `form.ts` validates, shows messages, sets `aria-invalid`, and submits in the background with `data-state` = `submitting`, `success` or `error`. Without JS, the browser validates and posts natively.
- Styling hooks: `form[data-state]`, `[aria-invalid="true"]`, `.field-error:empty`.
- Netlify registers forms only from deployed HTML, and only after **form detection is enabled once** in the Netlify UI. Test submissions on a deploy preview.
- Under on-demand rendering, see `netlify.md` (the static skeleton form).

## 7. Content without a CMS

- Small, fixed content: write it in the section component.
- Repeated structured content (projects, posts): use an Astro content collection (`src/content.config.ts` with the `glob()` loader) and Markdown or JSON files in `src/content/`. Check the current Astro docs for the collection API.
- With Sanity: `sanity.md`.

## 8. Client-side behaviour

- CSS first: transitions, `:has()`, `details`, scroll snap.
- Small modules in `src/scripts/`, imported from the component that needs them. Astro bundles them once.
- Progressive enhancement: the page works without JS. JS adds behaviour, never content.
- Every animation respects `prefers-reduced-motion`. QA expects the final, static state when motion is reduced.
