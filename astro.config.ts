import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/site.config';
import { fonts } from './src/fonts.config';
import { normalizePath } from './src/lib/url';
import { devPages } from './src/dev/integration';
import { addresses } from './scripts/addresses.mjs';

// /404/ and /404.html are never in the sitemap, whatever site.sitemapExclude says.
const excluded = new Set(['/404/', '/404.html', ...site.sitemapExclude].map(normalizePath));
const isExcluded = (page: string) => excluded.has(normalizePath(new URL(page).pathname));

export default defineConfig({
  site: site.url,
  trailingSlash: 'ignore',
  // One hashed CSS file per page bundle, cached as immutable by netlify.toml (Astro's 'auto' inlines small CSS).
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Normal HTML whitespace. Astro 7's default 'jsx' drops spaces between tags on separate lines.
  compressHTML: true,
  image: { layout: 'constrained' },
  fonts,
  env: {
    schema: {
      // Set by Netlify at build time: production | deploy-preview | branch-deploy | …
      CONTEXT: envField.string({ context: 'server', access: 'public', optional: true }),
    },
  },
  integrations: [sitemap({ filter: (page) => !isExcluded(page) }), devPages(), addresses(site)],
  vite: {
    // Vite 8 minifies CSS with Lightning CSS. Keep prefixes for the supported browsers.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
  },
});
