import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './src/schemaTypes/index.ts';
import { structure } from './src/structure.ts';

export default defineConfig({
  name: 'default',
  title: 'TODO(project)',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? '',
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  plugins: [structureTool({ structure })],
  schema: { types: schemaTypes },
  document: {
    // Pages that exist once. They can't be created again, duplicated, deleted or unpublished.
    singletons: ['siteSettings'],
    actions: (previous, context) =>
      context.singleton
        ? previous.filter(({ action }) => action !== 'delete' && action !== 'unpublish')
        : previous,
  },
});
