import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/site.config';
import { fonts } from './src/fonts.config';

export default defineConfig({
  site: site.url,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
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
  integrations: [sitemap()],
  vite: {
    // Vite 8 minifies CSS with Lightning CSS. Keep prefixes for the supported browsers.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
  },
});
