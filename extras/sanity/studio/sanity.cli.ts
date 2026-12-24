import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? '',
    dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  },
  // The Studio lives inside the Astro repository. Without this, a fresh clone can fail on the
  // site's own tsconfig.json, which extends a package installed only for the site.
  vite: (config) => ({ ...config, resolve: { ...config.resolve, tsconfigPaths: false } }),
});
