// The demo site's own config, so it also builds in projects that added adapters or env fields.
import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/site.config';
import { addresses } from './scripts/addresses.mjs';

export default defineConfig({
  site: site.url,
  build: { inlineStylesheets: 'never' },
  compressHTML: true,
  env: {
    schema: {
      CONTEXT: envField.string({ context: 'server', access: 'public', optional: true }),
    },
  },
  integrations: [
    sitemap({ filter: (page) => !new URL(page).pathname.startsWith('/404') }),
    addresses(site),
  ],
});
